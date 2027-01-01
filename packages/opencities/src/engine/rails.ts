import * as THREE from "three";
import type { SceneData } from "./build.ts";
import { letGo } from "./corners.ts";
import { APART, BASIN, cuttings, darkness, dim, type Edge, LIGHT, openGround, sunken } from "./cuttings.ts";
import type { Deck, Ground } from "./hills.ts";
import { overheadOf } from "./overhead.ts";
import { type Look, type System, trackLook } from "./rail-kinds.mjs";
import { railFragment, railVertex, trainFragment, trainVertex, wireFragment, wireVertex } from "./rail-shaders.ts";
import { footingOf } from "./footing.ts";
import type { Lifts } from "./gondolas.ts";
import type { Mover } from "./explore/carry.ts";
import { type Crossing, gatesOf } from "./gates.ts";
import { timeline, type Way } from "./timetable.ts";
import { drawViaducts, type Viaduct } from "./viaducts.ts";

/** One car of a train. `long` is its length in meters. `paint` is the color of its sides, of the band over its windows, of its lowest part and of its roof. Its `doors` can have a color of their own, and a line of the color `low` can run along its bottom. The front of a car with a `nose` narrows over that many meters, and can have a color of its own, `front`. */
export type Coach = { long: number; paint: [string, string, string, string]; low?: string; doors?: string; front?: string; nose?: number; look?: "loco" | "wagon" };
/** The railways of a place, in `rails.json`. Lines are [east, north, up] for each point, in decimeters from the place's center and its zero height, each written as the change from the point before. */
export type Rails = {
  /** Aerial lifts: the OpenStreetMap way, and its supports as [east, north, 1 for a station] in meters. A fourth number is how high the rope is over the ground there. A station with one is inside a building that the map has, and gets no hall of its own. On a `shuttle`, so many cabins on each rope go back and forth. On the others, cabins go around, `group` of them in a row. `holds` is how many people fit in a cabin, and `speed` is in meters a second. */
  gondolas?: { id: number; points: [east: number, north: number, station: 0 | 1, up?: number][]; shuttle?: number; group?: number; holds?: number; speed?: number; paint?: string }[];
  /** The command that made the file, which may write it again. One that a script of its own made has none. */
  made?: string;
  /** Tracks side by side already share their heights, so the commands don't raise them a second time. */
  leveled?: true;
  /** Seconds after which the timetable repeats. */
  period: number;
  cars: Record<string, Coach>;
  /** The cars of each train from front to back. One written with a minus runs backward. */
  trains: Record<string, { cars: string[]; speed: number }>;
  /** Tracks, each with what kind it is before its line: 0 for one with wires, 1 for one without. On a bridge they are 2 and 3, and 4 and 5 where no posts may stand under it, such as over a street. 6 lies on one of the `viaducts`, and 7 in the paving of a street. 8 and 9, with wires and without, lie under a street or in the first meters of a tunnel. Tracks on the ground that lie below it are in a cutting with walls. */
  tracks: number[][];
  /** What the map says about the tracks, such as the gauge, and which of these each track is, in the order of `tracks`. `rail-kinds.mjs` says how each looks. */
  systems?: System[];
  of?: number[];
  /** Viaducts that carry several tracks, with their columns and stations. */
  viaducts?: Viaduct[];
  platforms: number[][];
  /** Flat roofs over platforms. */
  roofs?: number[][];
  /** Posts that hold the wires: [east, north, up] like a line, then which way the track goes, in degrees from the east. */
  masts?: number[];
  /** Ways that trains take. `hidden` lists the stretches in tunnels. */
  routes: (Way & { name: string; line: number[]; hidden: [from: number, to: number][] })[];
  /** A train on a route, and when it sets out. */
  trips: [route: number, train: string, start: number][];
};
/** What a place has without tracks of its own. */
const NONE: Rails = { period: 600, cars: {}, trains: {}, tracks: [], platforms: [], routes: [], trips: [] };
/** Puts the aerial lifts of `lifts.json` beside the tracks. Either can be missing, and `lifts.json` wins where both have a line, as in Santiago. */
export function withLifts(rails: Rails | null, file: Lifts | null, [lat, lon]: [lat: number, lon: number]): Rails {
  const own = new Set(file?.lifts.map((l) => l.id)), wide = 111320 * Math.cos((lat * Math.PI) / 180);
  return { ...(rails ?? NONE), gondolas: [...(rails?.gondolas ?? []).filter((l) => !own.has(l.id)), ...(file?.lifts ?? []).map((l) => ({ ...l, points: l.points.map(([a, o, station, up]): [number, number, 0 | 1, number?] => [(o - lon) * wide, (a - lat) * 111320, station, up]) }))] };
}
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform>; small?: boolean };
export type Point = { x: number; y: number; z: number };

const GAP = 0.6, SQUARE = 2400;
/** Half the width of the bed under a track, in meters. */
export const HALF = 1.9;
/** The points of a packed line, as [x, up, z] in the scene. */
export function lineOf(line: number[], from = 0): Point[] {
  const out: Point[] = [];
  let x = 0, y = 0, z = 0;
  for (let i = from; i + 2 < line.length; i += 3) out.push({ x: (x += line[i]) / 10, z: -(y += line[i + 1]) / 10, y: (z += line[i + 2]) / 10 });
  return out;
}

/** How thick a platform is where nothing is under it. */
const THICK = 1.4;
/** Whether a track lies on the ground or in it, not on a bridge. */
export const onGround = (kind: number) => kind < 2 || kind >= ROOFED;
/** How many of the last corners a new one is compared with. */
const RECENT = 20;
/** How far across a corner is, in 256ths of a meter, and what it belongs to, in hundredths, are kept in two bytes each. `rail-shaders.ts` turns them back. */
export const FINE = { across: 256, what: 100 };
const whole = (v: number) => Math.max(-32767, Math.min(32767, Math.round(v)));
/** London has over a million corners. Leave less spare room once a square has thousands. */
const grow = (size: number) => size < 4096 ? size * 2 : Math.ceil(size * 1.25);
/** Triangles collected for one square of the map. */
export class Corners {
  private corners = 0; private many = 0; private place = new Float32Array(192); private facing = new Int8Array(256); private about = new Int16Array(128); private along = new Float32Array(64); private rises: Float32Array | null = null; private index = new Uint32Array(384);
  get empty() { return !this.many; }
  private corner(p: Point, n: [number, number, number], u: number, v: number, kind: number, rise = 0) {
    const x = Math.fround(p.x), y = Math.fround(p.y), z = Math.fround(p.z), t = Math.fround(v), across = whole(u * FINE.across), what = whole(kind * FINE.what), nx = Math.round(n[0] * 127), ny = Math.round(n[1] * 127), nz = Math.round(n[2] * 127);
    // The next piece of a strip begins where the last one ended, so it takes the corners that are there already.
    for (let j = this.corners - 1, end = Math.max(0, this.corners - RECENT); j >= end; j--) {
      const q = j * 3, m = j * 4;
      if (this.place[q] === x && this.place[q + 2] === z && this.place[q + 1] === y && this.along[j] === t && this.about[j * 2] === across && this.about[j * 2 + 1] === what && this.facing[m] === nx && this.facing[m + 1] === ny && this.facing[m + 2] === nz && (this.rises?.[j] ?? 0) === Math.fround(rise)) return j;
    }
    const i = this.corners++, a = i * 3, b = i * 4;
    if (a === this.place.length) { const size = grow(i), place = new Float32Array(size * 3), about = new Int16Array(size * 2), along = new Float32Array(size), facing = new Int8Array(size * 4); place.set(this.place); about.set(this.about); along.set(this.along); facing.set(this.facing); this.place = place; this.about = about; this.along = along; this.facing = facing; }
    const { place, about, along, facing } = this;
    place[a] = p.x; place[a + 1] = p.y; place[a + 2] = p.z; about[i * 2] = across; about[i * 2 + 1] = what; along[i] = v;
    if (rise && !this.rises) this.rises = new Float32Array(place.length / 3);
    if (this.rises) { if (i >= this.rises.length) { const more = new Float32Array(place.length / 3); more.set(this.rises); this.rises = more; } this.rises[i] = rise; }
    facing[b] = Math.round(n[0] * 127); facing[b + 1] = Math.round(n[1] * 127); facing[b + 2] = Math.round(n[2] * 127);
    return i;
  }
  private side(i: number, j: number, k: number) {
    if (this.many + 3 > this.index.length) { const more = new Uint32Array(grow(this.index.length)); more.set(this.index); this.index = more; }
    this.index[this.many++] = i; this.index[this.many++] = j; this.index[this.many++] = k;
  }
  private open: number[] = [];
  /** One corner of a triangle. Every third one closes it. */
  add(p: Point, n: [number, number, number], u: number, v: number, kind: number) { this.open.push(this.corner(p, n, u, v, kind)); if (this.open.length === 3) { this.side(this.open[0], this.open[1], this.open[2]); this.open.length = 0; } }
  /** `rise` is how high the corners of a tunnel's walls are over its rails. Nothing else has any. */
  quad(a: Point, b: Point, c: Point, d: Point, n: [number, number, number], u: [number, number, number, number], v: [number, number, number, number], kind: number | [number, number, number, number], rise?: number[]) {
    const at = (p: Point, m: number) => this.corner(p, n, u[m], v[m], typeof kind === "number" ? kind : kind[m], rise?.[m]), i = at(a, 0), j = at(b, 1), k = at(c, 2), l = at(d, 3);
    this.side(i, j, k); this.side(i, k, l);
  }
  /** Four corners of a round face, each with its own direction. */
  round(p: Point[], n: [number, number, number][], u: number[], v: number[], kind: number) {
    const [i, j, k, l] = p.map((q, m) => this.corner(q, n[m], u[m], v[m], kind));
    this.side(i, j, k); this.side(i, k, l);
  }
  done() {
    const g = new THREE.BufferGeometry(), n = this.corners, index = this.index.subarray(0, this.many);
    g.setAttribute("position", new THREE.BufferAttribute(this.place.slice(0, n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.facing.slice(0, n * 4), 4, true));
    g.setAttribute("aAbout", new THREE.BufferAttribute(this.about.slice(0, n * 2), 2)); g.setAttribute("aAlong", new THREE.BufferAttribute(this.along.slice(0, n), 1));
    if (this.rises) { const rise = new Float32Array(n); rise.set(this.rises.subarray(0, n)); g.setAttribute("aRise", new THREE.BufferAttribute(rise, 1)); }
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(index) : index.slice(), 1));
    g.computeBoundingSphere();
    return g;
  }
}
/** What a corner belongs to, for the shader. */
/** A track in the paving of a street. It lies this far above the ground, and follows it every so many meters. */
export const STREET = 7, PROUD = 0.07;
const STRIDE = 6;
/** From here on, the number is how the track looks, in the shader's list. */
const TRACK = 20;
/** Tracks under a street or in a tunnel. */
export const ROOFED = 8;
/** Added to that number: only the rails, or only the ties. */
const RAILS = 100, TIES = 200;
const SLOPE = 1, STEEL = 2, STONE = 3, EDGE = 4, LINE = 5, ROOF = 6, PAINTED = 7, COVER = 16, CONTACT = 17, WALL = 15;
/** A platform fascia is STONE with the drop in aAbout.x and a negative aAlong.
 * Leave fractions of the material number free for lighting. */
const FASCIA: [number, number, number, number] = [-1, -1, -1, -1];

/** Take the width at each corner so the polished path bends with the platform.
 * Only the short coordinate needs to fit the packed field. */
function paving(ring: Point[]) {
  let dx = 1, dz = 0, longest = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], x = b.x - a.x, z = b.z - a.z, length = x * x + z * z;
    if (length > longest) { dx = x; dz = z; longest = length; }
  }
  const length = Math.sqrt(longest) || 1;
  dx /= length; dz /= length;
  const frame = ring.map((p) => ({ across: p.z * dx - p.x * dz, along: p.x * dx + p.z * dz }));
  // Straight slabs need only one center. Bound the cross-section search on
  // exceptionally large station outlines too.
  if (frame.length <= 4 || frame.length > 128) {
    let left = Infinity, right = -Infinity;
    for (const p of frame) { left = Math.min(left, p.across); right = Math.max(right, p.across); }
    for (const p of frame) p.across -= (left + right) / 2;
    return frame;
  }
  return frame.map(({ across, along }) => {
    let left = across, right = across;
    for (let i = 0; i < frame.length; i++) {
      const a = frame[i], b = frame[(i + 1) % frame.length];
      if (along < Math.min(a.along, b.along) || along > Math.max(a.along, b.along) || a.along === b.along) continue;
      const x = a.across + (b.across - a.across) * ((along - a.along) / (b.along - a.along));
      left = Math.min(left, x); right = Math.max(right, x);
    }
    return { across: across - (left + right) / 2, along };
  });
}

/** The outline of a car from below one side, over the roof, to below the other: half its width, and meters above the rails. */
const SHELL: [number, number][] = [[1.28, 0.35], [1.38, 0.7], [1.43, 1.3], [1.43, 2.7], [1.36, 3.15], [1.17, 3.53], [0.85, 3.78], [0.4, 3.9]];
/** Rounds the light over faces that meet at less than 35 degrees, and keeps the sharper edges. */
function soften(g: THREE.BufferGeometry) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, near = new Map<string, number[]>(), out = new Float32Array(p.count * 3), key = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1000)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i), list = near.get(k); if (list) list.push(i); else near.set(k, [i]); }
  for (let i = 0; i < p.count; i++) {
    let x = 0, y = 0, z = 0;
    for (const j of near.get(key(i))!) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > 0.82) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); }
    const l = Math.hypot(x, y, z) || 1;
    out.set([x / l, y / l, z / l], i * 3);
  }
  g.setAttribute("normal", new THREE.BufferAttribute(out, 3));
}
/** How much narrower and lower a car is so many meters behind its front. The nose gets smaller toward its tip, slowly at first. */
function narrowed(nose: number, behind: number) {
  const left = Math.max(0, Math.min(1, behind / (nose || 1))), t = nose ? 1 - (1 - left) ** 2.2 : 1, deep = nose > 3 ? 0.34 : 0.72, wide = nose > 3 ? 0.42 : 0.86;
  return { wide: wide + (1 - wide) * t, deep: deep + (1 - deep) * t };
}
/** A car that faces +z, with its middle at 0 and the top of the rails at height 0. */
export function carShape({ long, nose = 0, look }: Coach) {
  const half = long / 2, position: number[] = [];
  const cut = (z: number): [number, number, number][] => {
    const { wide, deep } = narrowed(nose, half - z);
    const side = SHELL.map(([w, y]): [number, number, number] => [w * wide, look === "wagon" ? Math.min(y, 3.3) : 0.35 + (y - 0.35) * deep, z]);
    return [...side, ...side.map(([x, y, q]): [number, number, number] => [-x, y, q]).reverse()];
  };
  const at = [-half, ...(nose ? [0, 0.16, 0.32, 0.5, 0.68, 0.84, 0.94, 1].map((t) => half - nose * (1 - t)) : [half])], rings = at.map(cut), n = rings[0].length;
  const tri = (...p: number[][]) => position.push(...p.flat());
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n, [a, b, c, d] = [rings[i][k], rings[i][m], rings[i + 1][m], rings[i + 1][k]]; tri(a, b, c); tri(a, c, d); }
  for (const [ring, front] of [[rings[0], false], [rings.at(-1)!, true]] as const) for (let k = 1; k + 1 < n; k++) if (front) tri(ring[0], ring[k], ring[k + 1]); else tri(ring[0], ring[k + 1], ring[k]);
  // Two bogies, so the car doesn't float, and a bow on the roof of a locomotive.
  const box = (w: number, y0: number, y1: number, z: number, d: number) => { const g = new THREE.BoxGeometry(w * 2, y1 - y0, d * 2).translate(0, (y0 + y1) / 2, z).toNonIndexed(); position.push(...g.attributes.position.array); g.dispose(); };
  for (const z of [-1, 1]) box(1.05, 0, 0.5, z * (half - Math.min(4.4, half * 0.42) - nose * 0.25), 1.6);
  if (look === "loco") for (const z of [-1, 1]) { box(0.55, 3.9, 4.15, z * half * 0.5, 0.9); box(0.8, 4.75, 4.82, z * half * 0.5, 0.12); box(0.04, 4.1, 4.8, z * half * 0.5, 0.35); }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  soften(g);
  return g;
}

/** How high the roof of a car is over the rails, by the meters ahead of its middle and to its side. Null beside the roof. It is the top of `carShape`, and goes halfway over the gap to the next car. */
export function carTop({ long, nose = 0, look }: Coach, ahead: number, side: number) {
  const half = long / 2, off = Math.abs(side);
  if (Math.abs(ahead) > half + GAP / 2 + 0.05) return null;
  const { wide, deep } = narrowed(nose, half - ahead), up = (y: number) => (look === "wagon" ? Math.min(y, 3.3) : 0.35 + (y - 0.35) * deep);
  if (off > SHELL[3][0] * wide) return null;
  for (let i = SHELL.length - 1; i > 3; i--) {
    const [w, y] = SHELL[i], [v, low] = SHELL[i - 1];
    if (off <= w * wide) return up(y);
    if (off <= v * wide) { const t = (off / wide - w) / (v - w); return up(y) + (up(low) - up(y)) * t; }
  }
  return up(SHELL[3][1]);
}

/** How high the wire hangs over the rails, and how high its posts are, with the thickness of a road above them. */
const WIRE = 5.7, POST = 7.4 + 2.6, WIRE_DROP = 40;

/** The posts of the wires that have room to stand. None goes up through a road over the tracks, however the place was made. */
export function standing(masts: number[], overhead: ReturnType<typeof overheadOf>) {
  const list: number[] = [], at = [0, 0, 0], last = [0, 0, 0];
  for (let i = 0; i + 3 < masts.length; i += 4) {
    for (let j = 0; j < 3; j++) at[j] += masts[i + j];
    // Halfway along the arm, which reaches from the post back over the track.
    const turn = (masts[i + 3] * Math.PI) / 180, x = at[0] / 10 + 2 * Math.sin(turn), z = -at[1] / 10 + 2 * Math.cos(turn);
    if (overhead(x, at[2] / 10, z, 2) < POST) continue;
    list.push(at[0] - last[0], at[1] - last[1], at[2] - last[2], masts[i + 3]);
    last.splice(0, 3, ...at);
  }
  return list;
}

/** Builds the tracks, platforms and trains of a place. `rest` lets the page answer between the steps. */
export async function buildRails(data: Rails, ground: Ground, skin: Skin, rest: () => Promise<void>, country = "", land: { color: string; paint?: Record<string, THREE.IUniform>; flat?: boolean } = { color: "#b8ad9c" }, map?: { id?: string; center: [number, number]; roads: SceneData["roads"]; decks?: SceneData["decks"]; closed?: () => boolean }) {
  const group = new THREE.Group(), squares = new Map<string, { bed: Corners; over: Corners; walls: Corners }>(), disposable: { dispose(): void }[] = [];
  const chicago = map?.id === "us/chicago" ? await (await import("./chicago-trains.ts")).chicagoRailway(data, ground, map.center, map.roads, rest, map.closed) : null;
  if (chicago === undefined) return null;
  let lights: ReturnType<typeof import("./crossing-lights.ts").crossingLights> | undefined;
  if (chicago) {
    group.add(chicago.buffers.group, chicago.signals.group, chicago.platforms.group);
    disposable.push(chicago.buffers, chicago.signals, chicago.platforms);
    await rest();
    data = chicago.paved;
  }
  const squareAt = (p: Point) => { const key = `${Math.floor(p.x / SQUARE)},${Math.floor(p.z / SQUARE)}`; let s = squares.get(key); if (!s) squares.set(key, (s = { bed: new Corners(), over: new Corners(), walls: new Corners() })); return s; };
  const box = (c: Corners, p: Point, dx: number, dz: number, along: number, over: number, low: number, high: number, kind: number) => {
    const at = (i: number, j: number, y: number): Point => ({ x: p.x + dx * i * along - dz * j * over, y, z: p.z + dz * i * along + dx * j * over }), round = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    round.forEach(([i, j], k) => { const [m, n] = round[(k + 1) % 4], out: [number, number, number] = [(dx * (i + m) - dz * (j + n)) / 2, 0, (dz * (i + m) + dx * (j + n)) / 2]; c.quad(at(i, j, low), at(m, n, low), at(m, n, high), at(i, j, high), out, [0, 0, 0, 0], [0, 0, 0, 0], kind); });
    c.quad(at(-1, -1, high), at(1, -1, high), at(1, 1, high), at(-1, 1, high), [0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0], kind);
  };
  const wires: number[] = [], overhead = overheadOf(map?.decks as Deck[] | undefined);
  /** The wire over a piece of track, as high over its ends as `first` and `last` say. Under a road too low for it, it is left out, so it never lies on the road. */
  const hang = (a: Point, b: Point, first: number, last: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 6)), at = (t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
    const high = (t: number) => first + (last - first) * t;
    let from = 0;
    const end = (to: number) => { if (to > from) { const [p, q] = [at(from / n), at(to / n)]; wires.push(p.x, p.y + high(from / n), p.z, q.x, q.y + high(to / n), q.z); } };
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); if (overhead(p.x, p.y, p.z, 3) < high((i + 0.5) / n) + 0.3) { end(i); from = i + 1; } }
    end(n);
  };
  /** Rails in a street follow the ground, as the street does. */
  const pave = (line: Point[], look: number) => {
    const path: Point[] = [];
    line.forEach((b, i) => {
      const a = line[Math.max(0, i - 1)], n = i ? Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STRIDE)) : 1;
      for (let k = 1; k <= n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; path.push({ x, y: ground(x, z) + PROUD, z }); }
    });
    const sides = path.map((_, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
    const beside = (i: number, off: number): Point => { const x = path[i].x + sides[i][0] * off, z = path[i].z + sides[i][1] * off; return { x, y: ground(x, z) + PROUD, z }; };
    let gone = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const long = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
      squareAt(path[i]).over.quad(beside(i, -1.35), beside(i, 1.35), beside(i + 1, 1.35), beside(i + 1, -1.35), [0, 1, 0], [-1.35, 1.35, 1.35, -1.35], [gone, gone, gone + long, gone + long], look);
      gone += long;
    }
  };
  const looks: Look[] = [], known = new Map<string, number>();
  /** The number of a track's look, for the shader. */
  const lookOf = (i: number) => {
    const kind = data.tracks[i][0], key = `${data.of?.[i]} ${kind > 1 && kind < STREET} ${kind === STREET}`, had = known.get(key);
    if (had !== undefined) return had;
    const look = trackLook(data.systems?.[data.of?.[i] ?? -1], country, { bridge: kind > 1 && kind < STREET, street: kind === STREET }), same = looks.findIndex((l) => JSON.stringify(l) === JSON.stringify(look)), at = same < 0 ? looks.push(look) - 1 : same;
    known.set(key, at);
    return at;
  };
  /** All tracks but those in streets, by the squares they pass, and the most room that two beside each other share. */
  const crossing = new Map<number, number[]>(), ROOM = 16, WIDE = 1.25, SHARED = 6.4;
  const cell = (i: number, j: number) => i * 65536 + j;
  // One record per segment: track, distance along it and both ends. Keep double
  // precision for decisions at switches, and only offsets in the grid.
  let pieces = new Float64Array(data.tracks.reduce((n, t) => n + (t[0] === STREET ? 0 : Math.max(0, (t.length - 4) / 3)), 0) * 8), used = 0;
  for (const [track, t] of data.tracks.entries()) {
    if (track % 200 === 199) await rest();
    const line = t[0] === STREET ? [] : lineOf(t, 1); let from = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], long = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(long / 8);
      pieces.set([track, from, a.x, a.y, a.z, b.x, b.y, b.z], used);
      let last = NaN;
      for (let k = 0; k <= n; k++) {
        const key = cell(Math.floor((a.x + ((b.x - a.x) * k) / n) / ROOM), Math.floor((a.z + ((b.z - a.z) * k) / n) / ROOM));
        if (key === last) continue;
        last = key;
        const list = crossing.get(key);
        if (list) list.push(used); else crossing.set(key, [used]);
      }
      used += 8; from += long;
    }
  }
  /** Calls `use` with every other track's nearest spot around one, until it answers true. */
  const others = (own: number, x: number, z: number, off: number, use: (dx: number, dz: number, y: number, low: boolean, u: number, w: number, piece: number, t: number) => boolean | void) => {
    for (let i = Math.floor((x - off) / ROOM); i <= Math.floor((x + off) / ROOM); i++) for (let j = Math.floor((z - off) / ROOM); j <= Math.floor((z + off) / ROOM); j++) for (const piece of crossing.get(cell(i, j)) ?? []) {
      const track = pieces[piece]; if (track === own) continue;
      const ax = pieces[piece + 2], ay = pieces[piece + 3], az = pieces[piece + 4], u = pieces[piece + 5] - ax, w = pieces[piece + 7] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * w) / (u * u + w * w || 1))), dx = ax + u * t - x, dz = az + w * t - z;
      if (dx * dx + dz * dz < off * off && use(dx, dz, ay + (pieces[piece + 6] - ay) * t, onGround(data.tracks[track][0]), u, w, piece, t)) return true;
    }
    return false;
  };
  /** Whether another track passes over a spot beside one with a rail that feeds its trains. */
  const crossed = (own: number, x: number, y: number, z: number) => others(own, x, z, WIDE, (_, __, up) => Math.abs(up - y) < 2);
  /** On whose ties each track lies at its ends. Of two branches side by side only one can lie on the other, or neither has any. */
  const rests = new Map<number, Set<number>>();
  /** How far a track that branches off lies on the ties of the one it leaves, from its `end`: the points along it, each with the other track, how far along that one it is, which way that one goes, and how far to its side. */
  const joined = (own: number, line: Point[], end: 0 | 1) => {
    const path = end ? [...line].reverse() : line, [p, q] = path, long = Math.hypot(q.x - p.x, q.z - p.z) || 1, first = [(q.x - p.x) / long, (q.z - p.z) / long], ways: number[][] = [], met: number[] = [], seen = new Set<number>();
    // A piece can come up in two squares, and must not count as a track that goes on.
    others(own, p.x, p.z, 0.3, (_, __, y, ___, u, w, piece, t) => { if (Math.abs(y - p.y) > 0.6 || seen.has(piece)) return; seen.add(piece); const l = Math.hypot(u, w) || 1, at = t * l; if (at < l - 0.3) { ways.push([u / l, w / l]); met.push(pieces[piece]); } if (at > 0.3) { ways.push([-u / l, -w / l]); met.push(pieces[piece]); } });
    if (ways.length < 2) return [];
    // A track that ends beside one that goes on is a branch. Where all of them end, the two that go on straightest are the main track.
    let best = 1, own2 = false; const all = [first, ...ways]; all.forEach((a, i) => all.forEach((b, j) => { if (j <= i) return; const k = a[0] * b[0] + a[1] * b[1]; if (k < best) { best = k; own2 = i === 0; } }));
    if (own2 && new Set(met).size === met.length) return [];
    const out: { gone: number; p: Point; look: number; along: number; dir: number[]; off: number; on: number }[] = [], tie = looks[lookOf(own)].tie; let gone = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 2.5));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n, at: Point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }; let near = 9, on = -1, found: (typeof out)[number] | null = null;
        others(own, at.x, at.z, 2.7, (dx, dz, y, _, u, w, piece, s) => { const long = Math.hypot(u, w) || 1, off = (-dx * -w + -dz * u) / long, far = Math.abs(off); if (Math.abs(y - at.y) > 0.15 || Math.abs((b.x - a.x) * u + (b.z - a.z) * w) < 0.9 * l * long || Math.hypot(dx, dz) > far + 0.4 || far >= near || !met.includes(pieces[piece]) || rests.get(pieces[piece])?.has(own)) return; const look = lookOf(pieces[piece]); if (far > tie + looks[look].tie) return; near = far; on = pieces[piece]; found = { gone: gone + l * t, p: at, look, along: pieces[piece + 1] + s * long, dir: [u / long, w / long], off, on: pieces[piece] }; });
        if (!found) return out;
        out.push(found); rests.set(own, (rests.get(own) ?? new Set()).add(on));
      }
      gone += l;
    }
    return out;
  };
  /** How far the bed reaches on both sides of a track on the ground, and how much higher its edge is there. Beside another track the two share one bed, and each has its half of it. In a cutting nothing stands between them. */
  const edgesAt = (mine: number, p: Point, side: number[]): [Edge, Edge] => {
    const roofed = data.tracks[mine][0] >= ROOFED, sunk = sunken(ground, p, side) > 0, most = sunk ? BASIN : SHARED, beside = [most, most];
    /** The nearest track on each side of a spot that can share its bed: how far away it is, how much higher, which one, and where. */
    type Next = { far: number; by: number; track: number; at: Point };
    const next = (own: number, p: Point) => {
      const found: (Next | null)[] = [null, null];
      others(own, p.x, p.z, most, (dx, dz, y, low, u, w, piece) => {
        const off = dx * side[0] + dz * side[1], k = off < 0 ? 0 : 1, far = Math.abs(off);
        if (!low || far <= 0.25) return;
        if (own === mine) beside[k] = Math.min(beside[k], far);
        if (far >= (found[k]?.far ?? most) || Math.abs(dz * side[0] - dx * side[1]) >= 1 || Math.abs(y - p.y) >= 1 || Math.abs(u * side[0] + w * side[1]) >= 0.35 * Math.hypot(u, w)) return;
        if (sunk && roofed !== data.tracks[pieces[piece]][0] >= ROOFED || far >= SHARED && ground(p.x + dx, p.z + dz) <= y - 0.2) return;
        found[k] = { far, by: y - p.y, track: pieces[piece], at: { x: p.x + dx, y, z: p.z + dz } };
      });
      return found;
    };
    return next(mine, p).map((n, k): Edge => {
      // In a cutting the other track has to reach as far as this one, or there would be a hole between them.
      const back = n && sunk ? next(n.track, n.at)[1 - k] : n;
      return n && back && Math.abs(back.far - n.far) < 0.7 ? { wide: Math.max(1.2, n.far / 2) + 0.15, up: Math.abs(n.by) < 0.25 ? 0 : n.by / 2, shared: true } : { wide: sunk ? Math.max(1.5, Math.min(APART, beside[k] / 2)) : HALF, up: 0, shared: false };
    }) as [Edge, Edge];
  };
  /** A line with points where the room beside it changes. */
  const beds = (own: number, line: Point[], roofed: boolean) => {
    const out: Point[] = [], edges: [Edge, Edge][] = [];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], long = Math.hypot(b.x - a.x, b.z - a.z) || 1, side = [-(b.z - a.z) / long, (b.x - a.x) / long], n = Math.max(1, Math.ceil(long / 5));
      const at = Array.from({ length: n + 1 }, (_, k): Point => { const t = k / n; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }; }), room = at.map((p) => edgesAt(own, p, side)), open = at.map((p) => roofed || sunken(ground, p, side) > 0);
      if (!i) { out.push(a); edges.push(room[0]); }
      let from = 0;
      const fits = (to: number) => { for (let k = from; k <= to + 1; k++) if (open[k]) return false; for (let k = from + 1; k < to; k++) for (const s of [0, 1]) { const [p, q, r] = [room[from][s], room[k][s], room[to][s]], t = (k - from) / (to - from); if (p.shared !== q.shared || q.shared !== r.shared || Math.abs(p.wide + (r.wide - p.wide) * t - q.wide) > 0.3 || Math.abs(p.up + (r.up - p.up) * t - q.up) > 0.1) return false; } return true; };
      for (let k = 1; k <= n; k++) if (k === n || !fits(k + 1)) { out.push(k === n ? b : at[k]); edges.push(room[k]); from = k; }
    }
    return { line: out, edges };
  };
  // Where tracks end, and whether more go on there in the open or under a roof.
  const met = new Map<string, { open: boolean; roofed: number }>(), spotOf = (p: Point) => `${Math.round(p.x * 10)} ${Math.round(p.z * 10)}`;
  for (const t of data.tracks) { const line = lineOf(t, 1); for (const p of [line[0], line[line.length - 1]]) { const m = met.get(spotOf(p)) ?? { open: false, roofed: 0 }; if (t[0] >= ROOFED) m.roofed++; else m.open = true; met.set(spotOf(p), m); } }
  /** Whether each end of a track under a roof is a way in. */
  const mouthsOf = (line: Point[]): [boolean, boolean] => { const [a, b] = [line[0], line[line.length - 1]].map((p) => met.get(spotOf(p))!); return [a.open || a.roofed < 2, b.open]; };
  const dug = cuttings(ground, (p) => squareAt(p).walls, land.flat);
  const cover = chicago?.cover;
  /** The ends of every track, where it lies on the ties of another, and how long it is. Found first, because where two tracks cross each has to know where the other has ties. */
  type Span = [from: number, to: number];
  // Keep the switch samples packed until their track is drawn, not thousands
  // of points, direction arrays and boxed distances across every yield.
  const packEnd = (list: ReturnType<typeof joined>) => {
    if (!list.length) return null;
    const end = new Float64Array(list.length * 10);
    list.forEach(({ gone, p, look, along, dir, off, on }, i) =>
      end.set([gone, p.x, p.y, p.z, look, along, dir[0], dir[1], off, on], i * 10));
    return end;
  };
  const unpackEnd = (end: Float64Array | null): ReturnType<typeof joined> => {
    const list = [];
    if (end) for (let i = 0; i < end.length; i += 10) {
      list.push({ gone: end[i], p: { x: end[i + 1], y: end[i + 2], z: end[i + 3] }, look: end[i + 4],
        along: end[i + 5], dir: [end[i + 6], end[i + 7]], off: end[i + 8], on: end[i + 9] });
    }
    return list;
  };
  const laidOut: { ends: ReturnType<typeof packEnd>[]; whole: number; first: number; clear: number; carries: Span[]; under: Span[]; near: Span[] }[] = [];
  for (const [i, track] of data.tracks.entries()) {
    if (i % 60 === 59) await rest();
    const line = track[0] === STREET ? [] : lineOf(track, 1), whole = line.reduce((l, p, i) => (i ? l + Math.hypot(p.x - line[i - 1].x, p.z - line[i - 1].z) : 0), 0), ends = line.length ? [joined(i, line, 0), joined(i, line, 1)] : [[], []], [first, last] = ends.map((e) => e.at(-1)?.gone ?? 0);
    laidOut.push({ ends: ends.map(packEnd), whole, first, clear: Math.max(first, whole - last), carries: [], under: [], near: [] });
  }
  rests.clear();
  for (const { ends } of laidOut) for (const end of ends) {
    const list = unpackEnd(end);
    for (let i = 0; i + 1 < list.length; i++) { const [a, b] = [list[i], list[i + 1]]; if (a.on === b.on) laidOut[a.on].carries.push([Math.min(a.along, b.along), Math.max(a.along, b.along)]); }
  }
  const inside = (list: Span[], at: number) => list.some(([from, to]) => at >= from && at <= to);
  /** Where other tracks cross a piece of this one, which starts so many meters along: `under` is where the ties of the other one carry both, and `near` is where the ties of one reach the rails of the other. The longer track keeps its ties. */
  const cross = (own: number, a: Point, b: Point, gone: number) => {
    const me = laidOut[own], long = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / long, dz = (b.z - a.z) / long, seen = new Set<number>(), n = Math.ceil(long / 8);
    let last = NaN;
    for (let k = 0; k <= n; k++) {
      const i = Math.floor((a.x + ((b.x - a.x) * k) / n) / ROOM), j = Math.floor((a.z + ((b.z - a.z) * k) / n) / ROOM), key = cell(i, j); if (key === last) continue; last = key;
      for (const piece of crossing.get(key) ?? []) {
        if (pieces[piece] === own || seen.has(piece)) continue; seen.add(piece);
        const c = { x: pieces[piece + 2], y: pieces[piece + 3], z: pieces[piece + 4] }, d = { x: pieces[piece + 5], y: pieces[piece + 6], z: pieces[piece + 7] };
        const l = Math.hypot(d.x - c.x, d.z - c.z) || 1, u = (d.x - c.x) / l, w = (d.z - c.z) / l, off = (a.x - c.x) * -w + (a.z - c.z) * u, turn = dx * -w + dz * u, end = off + turn * long;
        // Tracks beside each other never come this close, so most are left out here.
        if (Math.min(Math.abs(off), Math.abs(end)) > 2.7 && off * end > 0) continue;
        const s = (a.x - c.x) * u + (a.z - c.z) * w, go = dx * u + dz * w, within = (reach: number): [number, number] => {
          let from = 0, to = long;
          for (const [at, by, low, high] of [[off, turn, -reach, reach], [s, go, 0, l]]) { if (Math.abs(by) < 1e-6) { if (at < low || at > high) return [0, 0]; continue; } const p = (low - at) / by, q = (high - at) / by; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); }
          return [from, to];
        }, wide = within(2.7);
        if (wide[1] - wide[0] < 0.05) continue;
        /** Whether the other track has ties beside a spot of this one, at the same height. */
        const it = laidOut[pieces[piece]], whole = (at: number) => { const there = pieces[piece + 1] + s + go * at; return Math.abs(a.y + ((b.y - a.y) * at) / long - c.y - ((d.y - c.y) * (s + go * at)) / l) < 0.15 && there >= it.first && there <= it.clear && !inside(it.under, there); };
        if (whole((wide[0] + wide[1]) / 2)) me.near.push([gone + wide[0], gone + wide[1]]);
        if (it.whole < me.whole || (it.whole === me.whole && pieces[piece] > own) ) continue;
        // Only where the other one still has ties, and no third track lies on the ones of this.
        const on = within(1.2), steps = Math.ceil((on[1] - on[0]) / 0.5), step = (on[1] - on[0]) / steps; let from = -1;
        for (let m = 0; m <= steps; m++) { const at = on[0] + (m + 0.5) * step, free = m < steps && whole(at) && !inside(me.carries, gone + at); if (free && from < 0) from = on[0] + m * step; if (!free && from >= 0) { me.under.push([gone + from, gone + on[0] + m * step]); from = -1; } }
      }
    }
  };
  // The longest track comes first, so each knows where the ones before it have given up their ties.
  let sorted = 0;
  for (const i of [...laidOut.keys()].sort((a, b) => laidOut[b].whole - laidOut[a].whole || a - b)) {
    if (++sorted % 100 === 0) await rest();
    if (data.tracks[i][0] === STREET) continue;
    const line = lineOf(data.tracks[i], 1); let gone = 0;
    for (let k = 0; k + 1 < line.length; k++) { cross(i, line[k], line[k + 1], gone); gone += Math.hypot(line[k + 1].x - line[k].x, line[k + 1].z - line[k].z); }
    for (const list of [laidOut[i].under, laidOut[i].near]) list.sort((p, q) => p[0] - q[0]);
  }
  /** Whether a track on a bridge goes on from the end of another one. */
  const bridged = (own: number, p: Point) => others(own, p.x, p.z, 0.3, (_, __, y, low) => !low && Math.abs(y - p.y) < 1);
  /** The rails at switches, which go over all the ties. */
  // The ties must all come first. Store the quads in drawing order, with
  // two shades (one at each end) for rails under a roof.
  const later: Corners[] = [];
  let strips = new Float64Array(0);
  const strip = (over: Corners, a: Point, b: Point, c: Point, d: Point, from: number, to: number, kind: number | [number, number, number, number]) =>
    over.quad(a, b, c, d, [0, 1, 0], [-1.35, 1.35, 1.35, -1.35], [from, from, to, to], kind);
  // A long stretch through a crowded yard costs much more than a short siding.
  let since = performance.now();
  for (const [index, track] of data.tracks.entries()) {
    if (performance.now() - since > 12) { await rest(); since = performance.now(); }
    const own = lookOf(index), BED = TRACK + own, { half, third, tires } = looks[own];
    if (track[0] === STREET) { pave(lineOf(track, 1), BED); continue; }
    const carried = track[0] === 6, roofed = track[0] >= ROOFED, bridge = track[0] > 1 && !carried && !roofed, posted = track[0] < 4, laid = onGround(track[0]) ? beds(index, lineOf(track, 1), roofed) : null, line = laid?.line ?? lineOf(track, 1);
    let gone = 0, post = 9;
    const { ends: packed, whole, under: held, near } = laidOut[index], ends = packed.map(unpackEnd), joint = ends.map((e) => e.at(-1)?.gone ?? 0), clear = Math.max(joint[0], whole - joint[1]);
    delete laidOut[index];
    // At a switch the ties of the main track are long enough to carry both.
    // A short crossover lies on ties all the way, so each end has its part of them.
    if (joint[0] + joint[1] > whole) ends.forEach((list, k) => { const to = Math.max(whole / 2, whole - joint[1 - k]), last = list.findIndex((e) => e.gone >= to); if (last < 1) return; const a = list[last - 1], b = list[last], t = (to - a.gone) / (b.gone - a.gone || 1), mix = (u: number, v: number) => u + (v - u) * t; list.length = last; list.push({ ...a, gone: to, p: { x: mix(a.p.x, b.p.x), y: mix(a.p.y, b.p.y), z: mix(a.p.z, b.p.z) }, along: mix(a.along, b.along), off: mix(a.off, b.off) }); });
    for (const list of ends) for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i]; let b = list[i + 1];
      // Where the main track is in two pieces, the ties go on from the first one.
      if (a.look !== b.look || Math.abs(b.along - a.along) > 4 || a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] < 0.9 || a.off * b.off < 0) { const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z; b = { ...b, dir: a.dir, along: a.along + dx * a.dir[0] + dz * a.dir[1], off: a.off - dx * a.dir[1] + dz * a.dir[0] }; }
      const way = Math.sign(b.off || a.off) || 1, own2 = looks[a.look].tie - 0.02;
      const at = (e: typeof a, off: number): Point => ({ x: e.p.x + e.dir[1] * (e.off - off), y: e.p.y, z: e.p.z - e.dir[0] * (e.off - off) }), out = [a, b].map((e) => way * Math.max(own2, way * e.off + looks[own].tie));
      squareAt(a.p).over.quad(at(a, way * own2), at(a, out[0]), at(b, out[1]), at(b, way * own2), [0, 1, 0], [way * own2, out[0], out[1], way * own2], [a.along, a.along, b.along, b.along], TRACK + a.look + TIES);
    }
    // Wires come down to pass under a roof.
    const [low, high] = [line[0], line[line.length - 1]].map((p) => (met.get(spotOf(p))?.roofed ?? 0) > 0);
    const toMouth = (at: number) => Math.min(low ? at : Infinity, high ? whole - at : Infinity);
    const hung = (at: number) => (roofed ? 4.4 : WIRE - 1.3 * Math.max(0, 1 - toMouth(at) / WIRE_DROP));
    const sides = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
    const beside = (i: number, off: number, down: number): Point => ({ x: line[i].x + sides[i][0] * off, y: line[i].y - down, z: line[i].z + sides[i][1] * off });
    /** Where the bed ends beside the track. */
    const edge = (i: number, way: number): Point => { const e = laid?.edges[i][way < 0 ? 0 : 1]; return e ? beside(i, way * e.wide, 0.2 - e.up) : beside(i, way * HALF, 0.2); };
    /** Where the slope beside the track meets the ground. */
    const foot = (i: number, way: number): Point => { if (laid!.edges[i][way < 0 ? 0 : 1].shared) return edge(i, way); let drop = Math.max(0.3, line[i].y - ground(line[i].x, line[i].z)); for (let k = 0; k < 2; k++) { const p = beside(i, way * (HALF + drop * 1.5), 0); drop = Math.max(0.3, Math.min(14, line[i].y - ground(p.x, p.z) + 0.3)); } return beside(i, way * (HALF + drop * 1.5), drop); };
    const feet = bridge || carried ? [] : line.map((_, i) => [foot(i, -1), foot(i, 1)]);
    const under = laid ? line.map((p, i) => sunken(ground, p, sides[i])) : [], mouths = roofed ? mouthsOf(line) : undefined, dark = mouths ? darkness(line, mouths) : [];
    if (roofed && cover?.leads.includes(track)) {
      if (track === cover.leads[0]) dug.add({ ...cover.piece, gravel: BED });
    } else if (cover?.approaches?.includes(track) && cover.approach) {
      if (track === cover.approaches[0]) dug.add({ ...cover.approach, gravel: BED });
    } else if (roofed || under.some((d) => d > 0)) dug.add({ line, edges: laid!.edges, sides, mouths, dark, gravel: BED });
    for (let i = 0; i + 1 < line.length; i++) {
      const long = Math.hypot(line[i + 1].x - line[i].x, line[i + 1].z - line[i].z), { bed, over } = squareAt(line[i]), v: [number, number, number, number] = [gone, gone, gone + long, gone + long], shade = (kind: number): number | [number, number, number, number] => (mouths ? [dim(kind, dark[i]), dim(kind, dark[i]), dim(kind, dark[i + 1]), dim(kind, dark[i + 1])] : kind);
      // Where the next track lies a little higher or lower, the bed slopes over to it past the ends of the ties.
      const rim = [0, 1].map((s) => [i, i + 1].map((j) => { const e = laid?.edges[j][s]; return { wide: e?.wide ?? HALF, up: e?.up ?? 0 }; })), bent = rim.map((r) => r.some((e) => Math.abs(e.up) > 0.04)), reach = (s: number, j: number) => (bent[s] ? 1.2 : rim[s][j].wide);
      bed.quad(beside(i, -reach(0, 0), 0.2), beside(i, reach(1, 0), 0.2), beside(i + 1, reach(1, 1), 0.2), beside(i + 1, -reach(0, 1), 0.2), [0, 1, 0], [-reach(0, 0), reach(1, 0), reach(1, 1), -reach(0, 1)], v, shade(BED));
      for (const s of [0, 1]) if (bent[s]) { const way = s ? 1 : -1; bed.quad(beside(i, way * 1.2, 0.2), edge(i, way), edge(i + 1, way), beside(i + 1, way * 1.2, 0.2), [0, 1, 0], [1.2, rim[s][0].wide, rim[s][1].wide, 1.2], v, shade(BED)); }
      const lay = (from: number, to: number, only: number) => {
        if (to - from < 0.01) return;
        const at = (off: number, d: number): Point => { const a = beside(i, off, 0), b = beside(i + 1, off, 0), t = (d - v[0]) / (long || 1); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }; };
        const a = at(-1.35, from), b = at(1.35, from), c = at(1.35, to), d = at(-1.35, to), kind = shade(BED + only);
        if (only !== RAILS) return strip(over, a, b, c, d, from, to, kind);
        const offset = later.length * 16;
        if (offset === strips.length) {
          const more = new Float64Array(offset ? offset * 2 : 1024);
          more.set(strips); strips = more;
        }
        strips.set([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z, from, to,
          typeof kind === "number" ? kind : kind[0], typeof kind === "number" ? kind : kind[2]], offset);
        later.push(over);
      };
      const start = Math.max(gone, joint[0]), stop = Math.min(gone + long, clear); let done = start;
      for (const [from, to] of held) if (to > start && from < stop) { lay(done, Math.min(stop, from), 0); done = Math.max(done, to); }
      lay(done, stop, 0);
      // The rails of both go over the ties of both.
      let bare = start; for (const [from, to] of near) if (to > start && from < stop) { const p = Math.max(bare, from), q = Math.min(stop, to); lay(p, q, RAILS); bare = Math.max(bare, q); }
      if (gone < joint[0]) lay(v[0], Math.min(gone + long, joint[0]), RAILS);
      if (gone + long > clear) lay(Math.max(gone, clear), v[2], RAILS);
      /** A bar along the track: how far from its middle, how wide, and its height over the rails. */
      const bar = (off: number, wide: number, low: number, high: number, kind: number, from = 0, to = 1) => {
        const at = (k: number, t: number, up: number): Point => { const a = beside(i, off + k * wide / 2, -up), b = beside(i + 1, off + k * wide / 2, -up); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }; };
        bed.quad(at(-1, from, high), at(1, from, high), at(1, to, high), at(-1, to, high), [0, 1, 0], [0, 0, 0, 0], v, shade(kind));
        for (const k of [-1, 1]) bed.quad(at(k, from, low), at(k, to, low), at(k, to, high), at(k, from, high), [sides[i][0] * k, 0, sides[i][1] * k], [0, 0, 0, 0], v, shade(kind));
      };
      // The rail that feeds the trains stops where another track crosses it, as at switches. A short crossover has none.
      if (third && !(joint[0] && joint[1] && whole < 250)) {
        const n = Math.ceil(long / 4), off = half + 0.52, free = Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n, a = beside(i, off, 0), b = beside(i + 1, off, 0); return !crossed(index, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t); });
        for (let k = 0; k < n; k++) if (free[k]) { const from = k; while (free[k + 1]) k++; if ((k + 1 - from) * (long / n) < Math.min(long, 10) - 0.01) continue; bar(off, third === 1 ? 0.24 : 0.09, -0.12, third === 1 ? 0.2 : 0.08, third === 1 ? COVER : CONTACT, from / n, (k + 1) / n); }
      }
      if (tires === 1) for (const k of [-1, 1]) bar(k * 1.4, 0.1, 0.02, 0.24, CONTACT);
      if (!carried) for (const way of [-1, 1]) {
        const out: [number, number, number] = [sides[i][0] * way, 0, sides[i][1] * way];
        if (bridge) {
          // Several tracks can share one bridge. No girder stands where another track runs, only at the bridge's own sides.
          const n = Math.ceil(long / 3), at = (off: number, down: number, t: number): Point => { const p = beside(i, off, down), q = beside(i + 1, off, down); return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t }; };
          const free = Array.from({ length: n }, (_, k) => { const p = at(way * 2.3, 0, (k + 0.5) / n); return !others(index, p.x, p.z, 2.4, (_, __, up) => Math.abs(up - p.y) < 0.6); });
          for (let k = 0; k < n; k++) if (free[k]) {
            const from = k / n; while (free[k + 1]) k++; const to = (k + 1) / n; if ((to - from) * long < Math.min(long, 7) - 0.01) continue; const a = at(way * 2.3, -0.1, from), b = at(way * 2.3, -0.1, to), w: typeof v = [gone + long * from, gone + long * from, gone + long * to, gone + long * to];
            bed.quad(a, b, at(way * 2.3, 1.5, to), at(way * 2.3, 1.5, from), out, [0, 0, 1, 1], w, STEEL);
            bed.quad(at(way * HALF, -0.1, from), at(way * HALF, -0.1, to), b, a, [0, 1, 0], [0, 0, 0, 0], w, STEEL);
          }
        } else {
          const s = way < 0 ? 0 : 1; if (roofed || under[i] > 0 || under[i + 1] > 0 || (laid!.edges[i][s].shared && laid!.edges[i + 1][s].shared)) continue;
          const h = [i, i + 1].map((j) => (laid!.edges[j][s].shared ? 0 : line[j].y - feet[j][s].y - 0.2)), end = h.map((d) => (d ? 1 : 0));
          // Where a bridge begins, a wall holds the bank.
          for (const [j, a] of [[i, -1], [i + 1, 1]] as const) if (h[j - i] > 0.6 && (a < 0 ? !i : j === line.length - 1) && bridged(index, line[j])) {
            const face: [number, number, number] = [-sides[j][1] * -a, 0, sides[j][0] * -a], top = beside(j, way * (HALF + 0.5), 0.25), low = { ...top, y: feet[j][s].y - 0.3 }, mid = beside(j, 0, 0.25), far = { ...feet[j][s], y: low.y };
            const most = HALF + 0.5, wide = Math.hypot(far.x - mid.x, far.z - mid.z), deep = (p: Point) => mid.y - p.y;
            bed.quad({ ...mid, y: low.y }, low, top, mid, face, [0, most, most, 0], [deep(low), deep(low), 0, 0], WALL); bed.quad(low, far, feet[j][s], top, face, [most, wide, wide, most], [deep(low), deep(low), deep(feet[j][s]), 0], WALL);
          }
          const up = (j: number): [number, number, number] => [sides[j][0] * way * 0.55, 0.83, sides[j][1] * way * 0.55], a = up(i), b = up(i + 1);
          bed.round([edge(i, way), edge(i + 1, way), feet[i + 1][s], feet[i][s]], [a, b, b, a], [0, 0, h[1], h[0]], [0, 0, end[1], end[0]], SLOPE);
        }
      }
      if (bridge) {
        bed.quad(beside(i, -2.3, 1.5), beside(i, 2.3, 1.5), beside(i + 1, 2.3, 1.5), beside(i + 1, -2.3, 1.5), [0, -1, 0], [0, 0, 0, 0], v, STEEL);
        if (posted) for (; post < gone + long; post += 18) { const t = (post - gone) / long, p = { x: line[i].x + (line[i + 1].x - line[i].x) * t, y: line[i].y + (line[i + 1].y - line[i].y) * t, z: line[i].z + (line[i + 1].z - line[i].z) * t }, low = ground(p.x, p.z); if (p.y - low > 6.5 || (p.y - low > 3 && line.length > 2)) box(bed, p, sides[i][1], -sides[i][0], 0.8, 2, low - 1, p.y - 1.5, STONE); }
      }
      if (![1, 3, 5, 6, 9].includes(track[0])) hang(line[i], line[i + 1], hung(gone), hung(gone + long));
      // In a paired cutting the usual posts would be buried. Carry the
      // contact wire from the outside wall where it starts down to the bore.
      if (track[0] === 0 && under[i] > 0.7 && laid && i > 0 &&
        toMouth(gone) >= WIRE_DROP - long / 2 && toMouth(gone) < WIRE_DROP + long / 2) {
        const [a, b] = laid.edges[i];
        if (a.shared !== b.shared && overhead(line[i].x, line[i].y, line[i].z, 3) >= POST) {
          const off = a.shared ? b.wide : -a.wide, height = line[i].y + hung(gone);
          if (Math.abs(off) >= 2) {
            const base = beside(i, off, 0), [u, v] = sides[i];
            box(bed, base, u, v, 0.08, 0.08, base.y, height + 0.4, STEEL);
            box(bed, beside(i, off / 2, 0), u, v, Math.abs(off) / 2 + 0.1, 0.06, height, height + 0.1, STEEL);
          }
        }
      }
      gone += long;
    }
  }
  crossing.clear();
  pieces = new Float64Array(0);
  met.clear();
  laidOut.length = 0;
  const pointAt = (i: number) => ({ x: strips[i], y: strips[i + 1], z: strips[i + 2] });
  for (const [index, over] of later.entries()) {
    if (performance.now() - since > 12) { await rest(); since = performance.now(); }
    const i = index * 16, a = strips[i + 14], b = strips[i + 15];
    strip(over, pointAt(i), pointAt(i + 3), pointAt(i + 6), pointAt(i + 9), strips[i + 12], strips[i + 13], [a, a, b, b]);
  }
  strips = new Float64Array(0);
  later.length = 0;
  await rest();
  const viaducts = data.viaducts?.length ? drawViaducts(data.viaducts.map((v) => ({ ...v, path: lineOf(v.line) })), ground, squareAt) : null;
  await rest();
  since = performance.now();
  const footing = footingOf(data, ground);
  for (let index = 0; index < data.platforms.length; index++) {
    if (performance.now() - since > 12) { await rest(); since = performance.now(); }
    const { ring, faces } = footing.platform(index), { bed } = squareAt(ring[0]), k = THREE.ShapeUtils.area(ring.map((p) => new THREE.Vector2(p.x, p.z))) < 0 ? -1 : 1, down = (p: Point, by: number): Point => ({ ...p, y: p.y - by });
    if (footing.below(index)) for (const [a, b, c] of faces) {
      dug.platform(ring[a], ring[b], ring[c], footing.covered);
      if (performance.now() - since > 12) { await rest(); since = performance.now(); }
    }
    const pavingAt = paving(ring);
    for (const t of faces) for (const i of t) bed.add(ring[i], [0, 1, 0], pavingAt[i].across, pavingAt[i].along, EDGE);
    let hollow = false;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = Math.hypot(b.x - a.x, b.z - a.z) || 1, out: [number, number, number] = [((b.z - a.z) / long) * k, 0, (-(b.x - a.x) / long) * k], n = Math.ceil(long / 8);
      if (footing.below(index)) dug.platformWall(a, b, out, footing);
      // The sides go down to the ground or the bank. Beside a bridge they are as thick as the bridge, and stand on posts of their own.
      const at = Array.from({ length: n + 1 }, (_, j): Point => ({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n, z: a.z + ((b.z - a.z) * j) / n })), deep = at.map((p) => Math.max(THICK, p.y - Math.max(ground(p.x, p.z), footing.bank(p.x, p.z)) + 0.3));
      const sides = at.slice(1).map((q, j) => { const p = at[j]; return footing.beside((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2) ?? 0; });
      if (deep.every((d) => d === THICK)) bed.quad(a, b, down(b, THICK), down(a, THICK), out, [0, 0, THICK, THICK], FASCIA, STONE);
      else sides.forEach((kind, j) => {
        const [p, q] = [at[j], at[j + 1]], held = kind > 1;
        const left = held ? THICK : deep[j], right = held ? THICK : deep[j + 1];
        bed.quad(p, q, down(q, right), down(p, left), out, [0, 0, right, left], FASCIA, STONE);
        if (!held) return;
        hollow = true;
        const low = ground(p.x, p.z);
        if (kind < 4 && j % 2 && p.y - low > 3) box(bed, { x: p.x - out[0] * 0.7, y: 0, z: p.z - out[2] * 0.7 }, out[2], -out[0], 0.35, 0.35, low - 1, p.y - THICK, STONE);
      });
    });
    if (hollow) for (const t of faces) for (const i of t) bed.add(down(ring[i], THICK), [0, -1, 0], 0, 0, STONE);
  }
  // A yellow line a step from every long edge keeps people away from the trains.
  for (const flat of data.platforms) {
    const ring = lineOf(flat), { over } = squareAt(ring[0]), k = THREE.ShapeUtils.area(ring.map((p) => new THREE.Vector2(p.x, p.z))) < 0 ? 1 : -1;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = Math.hypot(b.x - a.x, b.z - a.z), nx = ((b.z - a.z) / l) * k, nz = (-(b.x - a.x) / l) * k;
      if (l < 9) return;
      const off = (p: Point, d: number): Point => ({ x: p.x + nx * d, y: p.y + 0.02, z: p.z + nz * d });
      over.quad(off(a, 0.95), off(b, 0.95), off(b, 1.2), off(a, 1.2), [0, 1, 0], [0, 0, 1, 1], [0, 0, 0, 0], LINE);
    });
  }
  for (const flat of data.roofs ?? []) {
    const ring = lineOf(flat), { bed } = squareAt(ring[0]), shape = ring.map((p) => new THREE.Vector2(p.x, p.z)), out = THREE.ShapeUtils.area(shape) < 0 ? -1 : 1, thick = 0.4;
    for (const t of THREE.ShapeUtils.triangulateShape(shape, [])) { for (const i of t) bed.add(ring[i], [0, 1, 0], 0, 0, ROOF); for (const i of t) bed.add({ ...ring[i], y: ring[i].y - thick }, [0, -1, 0], 0, 0, ROOF); }
    let far = 0, a = ring[0], b = ring[0];
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; if (l > far) { far = l; a = p; b = q; } bed.quad(p, q, { ...q, y: q.y - thick }, { ...p, y: p.y - thick }, [((q.z - p.z) / l) * out, 0, (-(q.x - p.x) / l) * out], [0, 0, 1, 1], [0, 0, 0, 0], ROOF); });
    // Columns stand halfway across, along the longest side.
    const dx = (b.x - a.x) / far, dz = (b.z - a.z) / far, across = ring.map((p) => (p.x - a.x) * -dz + (p.z - a.z) * dx), middle = (Math.min(...across) + Math.max(...across)) / 2, posts = Math.max(1, Math.round(far / 12));
    for (let i = 0; i < posts; i++) { const s = ((i + 0.5) * far) / posts; box(bed, { x: a.x + dx * s - dz * middle, y: 0, z: a.z + dz * s + dx * middle }, dx, dz, 0.16, 0.16, a.y - 4, a.y - thick, STEEL); }
  }
  await rest();
  await dug.finish(rest, footing.platformAt);
  footing.clearCache();
  // Each look takes two rows of four numbers.
  const table = looks.length ? looks.flatMap((l) => [new THREE.Vector4(l.half, l.inner, l.tie, l.every), new THREE.Vector4(l.bed, l.middle, l.tires, 0)]) : [new THREE.Vector4(), new THREE.Vector4()];
  skin = { ...skin, defines: { ...skin.defines, LOOKS: table.length } };
  const uniforms = { ...skin.uniforms, uLooks: { value: table }, uLand: { value: new THREE.Color(land.color) }, ...land.paint }, bedPaint = new THREE.ShaderMaterial({ defines: { ...skin.defines, MANY: 1, ...(skin.small && { LIGHT_CAST: 1 }), ...(land.paint && { PAINTED: 1 }) }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // The walls of cuttings and tunnels are drawn exactly where they are. Moved forward like the beds, a wall seen from its edge would show through the ground.
  const wallPaint = bedPaint.clone(); wallPaint.uniforms = uniforms; wallPaint.polygonOffset = false;
  // Rails and sleepers are painted over the stones. Where tracks cross, neither hides the other.
  const overPaint = new THREE.ShaderMaterial({ defines: { ...skin.defines, OVER: 1 }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  disposable.push(bedPaint, wallPaint, overPaint);
  /** What can come in later pictures than the beds, one group after another. */
  const overs: THREE.Object3D[] = [], inTurn = [overs];
  // A bed is drawn as posts are, though there is only one of each, so the graphics chip needs one program for both.
  const once = (g: THREE.BufferGeometry, paint: THREE.Material) => { const mesh = new THREE.InstancedMesh(g, paint, 1); disposable.push(mesh); return mesh; };
  for (const [key, { bed, over, walls }] of squares) {
    for (const [c, paint, order] of [[bed, bedPaint, 7], [walls, wallPaint, 7], [over, overPaint, 8]] as const) {
      if (c.empty) continue;
      // Picking a train needs the opaque surfaces between it and the camera.
      const g = chicago && c !== over ? c.done() : letGo(c.done()), mesh = c === over ? new THREE.Mesh(g, paint) : once(g, paint);
      mesh.renderOrder = order; disposable.push(g); group.add(mesh);
      if (c === over) overs.push(mesh);
    }
    squares.delete(key);
    await rest();
  }
  if (dug.lids.length) {
    const openings = openGround(dug.lids, Boolean(land.flat));
    for (const m of openings) { group.add(m); disposable.push(m.geometry, m.material); }
    // Warm one program per turn without changing depth or hiding footpaths until both stencil passes can run.
    const [found, gone, floor] = openings;
    const activate = () => {
      found.material.stencilWrite = !!gone.parent;
      if (floor) floor.material.depthWrite = !!gone.parent;
    };
    gone.addEventListener("removed", activate);
    gone.addEventListener("added", activate);
    inTurn.unshift(...openings.sort((a, b) => a.renderOrder - b.renderOrder).map((m) => [m]));
  }

  // Posts and wires, for people who come close.
  const wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.ShaderMaterial({ vertexShader: wireVertex, fragmentShader: wireFragment, uniforms, transparent: true, depthWrite: false }));
  wires.length = 0;
  wire.frustumCulled = false; wire.renderOrder = 12;
  disposable.push(wire.geometry, wire.material);
  group.add(wire);
  const mastShape = new Corners(), origin = { x: 0, y: 0, z: 0 };
  // Along +x. The post stands to the right of the track, and its arm reaches back over it.
  box(mastShape, { ...origin, z: 3 }, 1, 0, 0.13, 0.13, -1.5, 7.4, STEEL);
  for (const [y, z, w] of [[6.9, 1.4, 1.6], [6.0, 1.7, 1.3]]) box(mastShape, { ...origin, z }, 1, 0, 0.05, w, y, y + 0.1, STEEL);
  const list = standing(data.masts ?? [], overhead), posts = new THREE.InstancedMesh(mastShape.done(), new THREE.ShaderMaterial({ defines: { ...bedPaint.defines }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide }), list.length / 4);
  const seat = new THREE.Object3D();
  for (let i = 0, x = 0, y = 0, z = 0; i < list.length; i += 4) { seat.position.set((x += list[i]) / 10, (z += list[i + 2]) / 10, -(y += list[i + 1]) / 10); seat.rotation.set(0, (list[i + 3] * Math.PI) / 180, 0); seat.updateMatrix(); posts.setMatrixAt(i / 4, seat.matrix); }
  posts.frustumCulled = false; posts.renderOrder = 11;
  disposable.push(posts.geometry, posts.material as THREE.Material, posts);
  if (list.length) group.add(posts);
  // The iron bars of viaducts, all of one shape.
  let bars: THREE.InstancedMesh | null = null;
  if (viaducts?.bars.length) {
    const shape = new Corners(); box(shape, { x: 0.5, y: 0, z: 0 }, 1, 0, 0.5, 0.5, -0.5, 0.5, PAINTED);
    bars = new THREE.InstancedMesh(shape.done(), posts.material, viaducts.bars.length); viaducts.bars.forEach((m, i) => bars!.setMatrixAt(i, m));
    bars.frustumCulled = false; bars.renderOrder = 11; disposable.push(bars.geometry, bars); group.add(bars);
  }
  inTurn.push([wire, ...(list.length ? [posts] : []), ...(bars ? [bars] : [])]);
  await rest();

  // Trains. All cars of one kind are drawn together.
  const ways = data.routes.map((r) => {
    const line = lineOf(r.line), at = [0];
    for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
    return { ...r, line, at, scale: at[at.length - 1] / r.long, support: chicago?.paved.supports(line, at, 0.12) };
  });
  await rest();
  type Running = { index: number; way: (typeof ways)[number]; cars: { kind: string; behind: number; long: number; back: boolean; mover: Mover }[]; time: ReturnType<typeof timeline>; start: number; round: number };
  /** Every car, for people who stand on it. One that is out of sight lies far below the map. */
  const movers: Mover[] = [], moverOf = (car: Coach) => { const m: Mover = { x: 0, y: -1e4, z: 0, sin: 0, cos: 1, pitch: 0, long: car.long / 2, wide: SHELL[3][0], top: (ahead, side) => carTop(car, ahead, side) }; movers.push(m); return m; };
  const running: Running[] = [], many: Record<string, number> = {};
  for (const [route, name, start] of data.trips) {
    let behind = 0;
    const cars = data.trains[name].cars.map((c) => { const back = c.startsWith("-"), kind = back ? c.slice(1) : c, long = data.cars[kind].long, middle = behind + long / 2; behind += long + GAP; return { kind, behind: middle, long, back }; });
    const time = timeline(data.routes[route], behind, data.trains[name].speed), rounds = Math.ceil(time.total / data.period);
    for (let k = 0; k < rounds; k++) { running.push({ index: route, way: ways[route], cars: cars.map((c) => ({ ...c, mover: moverOf(data.cars[c.kind]) })), time, start: start + k * data.period, round: rounds * data.period }); for (const c of cars) many[c.kind] = (many[c.kind] ?? 0) + 1; }
  }
  await rest();
  const meshes: Record<string, THREE.InstancedMesh> = {}, LOOKS = { coach: 0, loco: 1, wagon: 2 };
  const tunnels: Record<string, THREE.InstancedBufferAttribute> = {};
  for (const { way, cars } of running) if (way.hidden.length) for (const { kind } of cars) {
    tunnels[kind] ??= new THREE.InstancedBufferAttribute(new Float32Array(many[kind] * 2), 2).setUsage(THREE.DynamicDrawUsage);
  }
  // Liveries can share the hull and its smoothed normals, but never another train's door openings.
  const bodies = new Map<string, THREE.BufferGeometry>();
  since = performance.now();
  for (const [kind, n] of Object.entries(many)) {
    if (performance.now() - since > 12) { await rest(); since = performance.now(); }
    const original = data.cars[kind], car = chicago?.coach(kind, original) ?? original;
    const key = `${car.long}/${car.nose ?? 0}/${car.look ?? "coach"}`, body = bodies.get(key);
    const shape = body ? new THREE.BufferGeometry().setAttribute("position", body.attributes.position).setAttribute("normal", body.attributes.normal) : carShape(car);
    if (!body) bodies.set(key, shape);
    const cta = car !== original;
    if (cta) chicago?.doors.add(kind, shape, n, car.long);
    const paint = new THREE.ShaderMaterial({ defines: cta ? { ...skin.defines, TRAIN_DOORS: 1, CTA: 1 } : skin.defines, vertexShader: trainVertex, fragmentShader: trainFragment, uniforms: { ...skin.uniforms, ...(cta && { uRoute: { value: new THREE.Color(original.paint[1]) } }), uPaints: { value: [...car.paint, car.low ?? car.paint[2], car.front ?? car.paint[0], car.doors ?? car.paint[1]].map((c) => new THREE.Color(c)) }, uCar: { value: new THREE.Vector4(car.long / 2, car.nose ?? 0, LOOKS[car.look ?? "coach"], (car.low ? 1 : 0) + (car.front ? 2 : 0)) } }, side: THREE.DoubleSide });
    if (tunnels[kind]) {
      shape.setAttribute("aTunnel", tunnels[kind]);
      paint.defines = { ...paint.defines, TUNNEL_LIGHT: LIGHT.toFixed(1) };
    }
    const mesh = new THREE.InstancedMesh(shape, paint, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.renderOrder = 11;
    meshes[kind] = mesh; group.add(mesh); disposable.push(shape, paint, mesh);
  }
  /** A spot along a way. The trains before and after its ends are out of sight. */
  const spot = (way: Running["way"], s: number, out: THREE.Vector3) => {
    const { at, line } = way, q = s * way.scale;
    let lo = 0, hi = at.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= q) lo = m; else hi = m; }
    const t = (q - at[lo]) / (at[hi] - at[lo] || 1), a = line[lo], b = line[hi];
    return out.set(a.x + (b.x - a.x) * t, way.support?.(q) ?? (a.y + (b.y - a.y) * t + 0.12), a.z + (b.z - a.z) * t);
  };
  const fore = new THREE.Vector3(), aft = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), matrix = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const lifts = data.gondolas?.length ? (await import("./gondolas.ts")).gondolas(data.gondolas, ground, skin) : null;
  const coaches = Object.values(meshes);
  inTurn.push(coaches);
  if (chicago) inTurn.push([chicago.buffers.group], [chicago.signals.group], [chicago.platforms.group]);
  const pickable = chicago ? running.flatMap((r) => r.cars.map(({ kind, mover }) => ({ name: r.way.name, mover, shape: meshes[kind].geometry.attributes.position }))) : [];
  if (lifts) { group.add(lifts.group); disposable.push(lifts); inTurn.push([lifts.group]); }
  let clock = 0, liftClock = 0, crossings: Crossing[] = [];
  /** The stretch of each way that trains take up now, with the 90 m in front of them, in meters along its line. */
  const busy: [from: number, to: number][][] = ways.map(() => []);
  /** Where the trains are, by their names, with their middle cars' spots. */
  const seen: { name: string; x: number; y: number; z: number; heading: number }[] = [];
  const place = () => {
    const next: Record<string, number> = {};
    seen.length = 0;
    for (const b of busy) b.length = 0;
    for (const r of running) {
      const t = (((clock - r.start) % r.round) + r.round) % r.round, away = t > r.time.total, front = away ? 0 : r.time.at(t);
      const wait = chicago && !away ? r.time.waitAt(t) : undefined;
      if (!away) { const last = r.cars[r.cars.length - 1]; busy[r.index].push([(front - last.behind - last.long / 2 - 4) * r.way.scale, (front + 90) * r.way.scale]); }
      r.cars.forEach((car, i) => {
        const mesh = meshes[car.kind], n = (next[car.kind] = (next[car.kind] ?? -1) + 1), s = front - car.behind, reach = car.long * 0.34;
        const half = car.long / 2, span = r.way.hidden.find(([a, b]) => s + half > a && s - half < b);
        if (away || s - half < -0.7 || s + half > r.way.long + 0.7 || (span && s - half >= span[0] + LIGHT && s + half <= span[1] - LIGHT)) { mesh.setMatrixAt(n, none); car.mover.y = -1e4; return; }
        // Distances into the bore increasing along local +z and -z. The shader
        // clips the divergent part of the route without losing the lit tail.
        if (tunnels[car.kind]) {
          const enter = span ? s - span[0] : 0, leave = span ? span[1] - s : 0;
          tunnels[car.kind].setXY(n, car.back ? leave : enter, car.back ? enter : leave);
        }
        spot(r.way, s + reach, fore); spot(r.way, s - reach, aft);
        z.subVectors(fore, aft).normalize();
        if (car.back) z.negate();
        x.crossVectors(up, z).normalize(); y.crossVectors(z, x);
        fore.add(aft).multiplyScalar(0.5);
        mesh.setMatrixAt(n, matrix.makeBasis(x, y, z).setPosition(fore));
        chicago?.doors.set(car.kind, n, matrix, t, wait);
        const { mover } = car, flat = Math.hypot(z.x, z.z) || 1;
        mover.x = fore.x; mover.y = fore.y; mover.z = fore.z; mover.sin = z.x / flat; mover.cos = z.z / flat; mover.pitch = Math.atan2(z.y, flat);
        if (i === r.cars.length >> 1) seen.push({ name: r.way.name, x: fore.x, y: fore.y, z: fore.z, heading: Math.atan2(z.x, -z.z) });
      });
    }
    for (const c of crossings) c.shut = c.trains.some(([way, at]) => busy[way].some(([from, to]) => at > from && at < to));
    lights?.update(clock);
    chicago?.signals.update(busy);
    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
    for (const depth of Object.values(tunnels)) depth.needsUpdate = true;
  };
  lifts?.move(liftClock);
  place();
  await rest();
  return {
    group,
    /** Everything but the beds, in the groups that can come one after another. Ask once the crossings are known, because their lights are one of them. */
    get inTurn() { return [...inTurn, ...(lights ? [[lights.group]] : [])].filter((parts) => parts.length); },
    trains: seen,
    pickTrain: (ray: THREE.Ray) => coaches[0]?.parent === group ? chicago?.pickTrain(ray, pickable) : undefined,
    /** What people can stand on. */
    footing,
    /** What moves under people who stand on it: the cars of trains, and the cabins of aerial lifts. */
    movers: lifts ? [...movers, ...lifts.movers] : movers,
    /** Finds where streets cross the tracks. The answer says for each street where its cars wait, and changes as trains pass. Null when none does. */
    cross(streets: { points: THREE.Vector2[]; heights?: number[] }[]) {
      const found = gatesOf(chicago ? streets.concat(chicago.streets) : streets, ways, ground);
      crossings = found.crossings;
      if (chicago && map) {
        lights?.dispose();
        lights = chicago.crossingLights(crossings, map.center, { period: data.period, running, uniforms: skin.uniforms });
        group.add(lights.group);
        found.gates.length = streets.length;
      }
      place();
      return found.gates.some((g) => g.length) ? found.gates : null;
    },
    /** Moves every train on. */
    update(dt: number, rate = 1) {
      if (!dt) return;
      if (lifts) lifts.move(liftClock += dt);
      if (rate) { clock += dt * rate; place(); }
    },
    /** Seconds since the timetable began. Films set it, so each take shows the same trains. */
    clock: (to?: number) => { if (to !== undefined) { clock = liftClock = to; lifts?.move(to); place(); } return clock; },
    /** Leaves out what is too small to see from far away. */
    follow(distance: number) {
      posts.visible = wire.visible = distance < 1600;
      if (bars) bars.visible = distance < 1600;
      if (chicago) chicago.buffers.group.visible = chicago.signals.group.visible = chicago.platforms.group.visible = distance < 800;
      if (lights) lights.group.visible = distance < 800;
      if (lifts) lifts.group.visible = distance < 2600;
    },
    dispose() { group.removeFromParent(); lights?.dispose(); for (const d of disposable) d.dispose(); },
  };
}
