import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { railFragment, railVertex, trainFragment, trainVertex, wireFragment, wireVertex } from "./rail-shaders.ts";
import { footingOf, platformOf } from "./footing.ts";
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
  /** Seconds after which the timetable repeats. */
  period: number;
  cars: Record<string, Coach>;
  /** The cars of each train from front to back. One written with a minus runs backward. */
  trains: Record<string, { cars: string[]; speed: number }>;
  /** Tracks, each with what kind it is before its line: 0 for one with wires, 1 for one without. On a bridge they are 2 and 3, and 4 and 5 where no posts may stand under it, such as over a street. 6 lies on one of the `viaducts`. */
  tracks: number[][];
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
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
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
/** Triangles collected for one square of the map. */
export class Corners {
  position: number[] = []; normal: number[] = []; about: number[] = []; index: number[] = [];
  private corner(p: Point, n: [number, number, number], u: number, v: number, kind: number) { this.position.push(p.x, p.y, p.z); this.normal.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0); return this.about.push(u, v, kind) / 3 - 1; }
  add(p: Point, n: [number, number, number], u: number, v: number, kind: number) { this.index.push(this.corner(p, n, u, v, kind)); }
  quad(a: Point, b: Point, c: Point, d: Point, n: [number, number, number], u: [number, number, number, number], v: [number, number, number, number], kind: number) {
    const [i, j, k, l] = [a, b, c, d].map((p, q) => this.corner(p, n, u[q], v[q], kind));
    this.index.push(i, j, k, i, k, l);
  }
  /** Four corners of a round face, each with its own direction. */
  round(p: Point[], n: [number, number, number][], u: number[], v: number[], kind: number) {
    const [i, j, k, l] = p.map((q, m) => this.corner(q, n[m], u[m], v[m], kind));
    this.index.push(i, j, k, i, k, l);
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(this.normal), 4, true));
    g.setAttribute("aAbout", new THREE.Float32BufferAttribute(this.about, 3));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
}
/** What a corner belongs to, for the shader. */
const BED = 0, SLOPE = 1, STEEL = 2, STONE = 3, EDGE = 4, LINE = 5, ROOF = 6, PAINTED = 7;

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

/** Builds the tracks, platforms and trains of a place. `rest` lets the page answer between the steps. */
export async function buildRails(data: Rails, ground: Ground, skin: Skin, rest: () => Promise<void>) {
  const group = new THREE.Group(), squares = new Map<string, { bed: Corners; over: Corners }>(), disposable: { dispose(): void }[] = [];
  const squareAt = (p: Point) => { const key = `${Math.floor(p.x / SQUARE)},${Math.floor(p.z / SQUARE)}`; let s = squares.get(key); if (!s) squares.set(key, (s = { bed: new Corners(), over: new Corners() })); return s; };
  const box = (c: Corners, p: Point, dx: number, dz: number, along: number, over: number, low: number, high: number, kind: number) => {
    const at = (i: number, j: number, y: number): Point => ({ x: p.x + dx * i * along - dz * j * over, y, z: p.z + dz * i * along + dx * j * over }), round = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    round.forEach(([i, j], k) => { const [m, n] = round[(k + 1) % 4], out: [number, number, number] = [(dx * (i + m) - dz * (j + n)) / 2, 0, (dz * (i + m) + dx * (j + n)) / 2]; c.quad(at(i, j, low), at(m, n, low), at(m, n, high), at(i, j, high), out, [0, 0, 0, 0], [0, 0, 0, 0], kind); });
    c.quad(at(-1, -1, high), at(1, -1, high), at(1, 1, high), at(-1, 1, high), [0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0], kind);
  };
  const wires: number[] = [];
  let count = 0;
  for (const track of data.tracks) {
    if (++count % 60 === 0) await rest();
    const line = lineOf(track, 1), carried = track[0] === 6, bridge = track[0] > 1 && !carried, posted = track[0] < 4;
    let gone = 0, post = 9;
    const sides = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
    const beside = (i: number, off: number, down: number): Point => ({ x: line[i].x + sides[i][0] * off, y: line[i].y - down, z: line[i].z + sides[i][1] * off });
    /** Where the slope beside the track meets the ground. */
    const foot = (i: number, way: number): Point => { let drop = Math.max(0.3, line[i].y - ground(line[i].x, line[i].z)); for (let k = 0; k < 2; k++) { const p = beside(i, way * (HALF + drop * 1.5), 0); drop = Math.max(0.3, Math.min(14, line[i].y - ground(p.x, p.z) + 0.3)); } return beside(i, way * (HALF + drop * 1.5), drop); };
    const feet = bridge || carried ? [] : line.map((_, i) => [foot(i, -1), foot(i, 1)]);
    for (let i = 0; i + 1 < line.length; i++) {
      const long = Math.hypot(line[i + 1].x - line[i].x, line[i + 1].z - line[i].z), { bed, over } = squareAt(line[i]), v: [number, number, number, number] = [gone, gone, gone + long, gone + long];
      bed.quad(beside(i, -HALF, 0.2), beside(i, HALF, 0.2), beside(i + 1, HALF, 0.2), beside(i + 1, -HALF, 0.2), [0, 1, 0], [-HALF, HALF, HALF, -HALF], v, BED);
      over.quad(beside(i, -1.35, 0), beside(i, 1.35, 0), beside(i + 1, 1.35, 0), beside(i + 1, -1.35, 0), [0, 1, 0], [-1.35, 1.35, 1.35, -1.35], v, BED);
      if (!carried) for (const way of [-1, 1]) {
        const out: [number, number, number] = [sides[i][0] * way, 0, sides[i][1] * way];
        if (bridge) {
          const a = beside(i, way * 2.3, -0.1), b = beside(i + 1, way * 2.3, -0.1), c = beside(i + 1, way * 2.3, 1.5), d = beside(i, way * 2.3, 1.5);
          bed.quad(a, b, c, d, out, [0, 0, 1, 1], v, STEEL);
          bed.quad(beside(i, way * HALF, -0.1), beside(i + 1, way * HALF, -0.1), b, a, [0, 1, 0], [0, 0, 0, 0], v, STEEL);
        } else {
          const h = [line[i].y - feet[i][way < 0 ? 0 : 1].y, line[i + 1].y - feet[i + 1][way < 0 ? 0 : 1].y];
          bed.quad(beside(i, way * HALF, 0.2), beside(i + 1, way * HALF, 0.2), feet[i + 1][way < 0 ? 0 : 1], feet[i][way < 0 ? 0 : 1], [out[0] * 0.55, 0.83, out[2] * 0.55], [0, 0, h[1], h[0]], v, SLOPE);
        }
      }
      if (bridge) {
        bed.quad(beside(i, -2.3, 1.5), beside(i, 2.3, 1.5), beside(i + 1, 2.3, 1.5), beside(i + 1, -2.3, 1.5), [0, -1, 0], [0, 0, 0, 0], v, STEEL);
        if (posted) for (; post < gone + long; post += 18) { const t = (post - gone) / long, p = { x: line[i].x + (line[i + 1].x - line[i].x) * t, y: line[i].y + (line[i + 1].y - line[i].y) * t, z: line[i].z + (line[i + 1].z - line[i].z) * t }, low = ground(p.x, p.z); if (p.y - low > 6.5 || (p.y - low > 3 && line.length > 2)) box(bed, p, sides[i][1], -sides[i][0], 0.8, 2, low - 1, p.y - 1.5, STONE); }
      }
      if (![1, 3, 5, 6].includes(track[0])) wires.push(line[i].x, line[i].y + 5.7, line[i].z, line[i + 1].x, line[i + 1].y + 5.7, line[i + 1].z);
      gone += long;
    }
  }
  await rest();
  const viaducts = data.viaducts?.length ? drawViaducts(data.viaducts.map((v) => ({ ...v, path: lineOf(v.line) })), ground, squareAt) : null;
  await rest();
  const footing = footingOf(data);
  for (const flat of data.platforms) {
    if (++count % 60 === 0) await rest();
    const { ring, faces } = platformOf(flat), { bed } = squareAt(ring[0]), k = THREE.ShapeUtils.area(ring.map((p) => new THREE.Vector2(p.x, p.z))) < 0 ? -1 : 1, down = (p: Point, by: number): Point => ({ ...p, y: p.y - by });
    for (const t of faces) for (const i of t) bed.add(ring[i], [0, 1, 0], 0, 0, EDGE);
    let hollow = false;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = Math.hypot(b.x - a.x, b.z - a.z) || 1, out: [number, number, number] = [((b.z - a.z) / long) * k, 0, (-(b.x - a.x) / long) * k], n = Math.ceil(long / 8);
      // The sides go down to the ground or the bank. Beside a bridge they are as thick as the bridge, and stand on posts of their own.
      const at = Array.from({ length: n + 1 }, (_, j): Point => ({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n, z: a.z + ((b.z - a.z) * j) / n })), deep = at.map((p) => Math.max(THICK, p.y - Math.max(ground(p.x, p.z), footing.bank(p.x, p.z)) + 0.3));
      const sides = at.slice(1).map((q, j) => { const p = at[j]; return footing.beside((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2) ?? 0; });
      if (deep.every((d) => d === THICK)) bed.quad(a, b, down(b, THICK), down(a, THICK), out, [0, 0, 1, 1], [0, 0, 0, 0], STONE);
      else sides.forEach((kind, j) => {
        const [p, q] = [at[j], at[j + 1]], held = kind > 1;
        bed.quad(p, q, down(q, held ? THICK : deep[j + 1]), down(p, held ? THICK : deep[j]), out, [0, 0, 1, 1], [0, 0, 0, 0], STONE);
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
  const uniforms = { ...skin.uniforms }, bedPaint = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // Rails and sleepers are painted over the stones. Where tracks cross, neither hides the other.
  const overPaint = new THREE.ShaderMaterial({ defines: { ...skin.defines, OVER: 1 }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  disposable.push(bedPaint, overPaint);
  for (const { bed, over } of squares.values()) {
    for (const [c, paint, order] of [[bed, bedPaint, 7], [over, overPaint, 8]] as const) { const g = c.done(), mesh = new THREE.Mesh(g, paint); mesh.renderOrder = order; disposable.push(g); group.add(mesh); }
    // The numbers are on the graphics card now, so the lists can go.
    for (const c of [bed, over]) c.position = c.normal = c.about = c.index = [];
    await rest();
  }
  squares.clear();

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
  const list = data.masts ?? [], posts = new THREE.InstancedMesh(mastShape.done(), new THREE.ShaderMaterial({ defines: { ...skin.defines, MANY: 1 }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide }), list.length / 4);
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
  await rest();

  // Trains. All cars of one kind are drawn together.
  const ways = data.routes.map((r) => { const line = lineOf(r.line), at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z)); return { ...r, line, at, scale: at[at.length - 1] / r.long }; });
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
  const meshes: Record<string, THREE.InstancedMesh> = {}, LOOKS = { coach: 0, loco: 1, wagon: 2 };
  for (const [kind, n] of Object.entries(many)) {
    const car = data.cars[kind], shape = carShape(car);
    const paint = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: trainVertex, fragmentShader: trainFragment, uniforms: { ...skin.uniforms, uPaints: { value: [...car.paint, car.low ?? car.paint[2], car.front ?? car.paint[0], car.doors ?? car.paint[1]].map((c) => new THREE.Color(c)) }, uCar: { value: new THREE.Vector4(car.long / 2, car.nose ?? 0, LOOKS[car.look ?? "coach"], (car.low ? 1 : 0) + (car.front ? 2 : 0)) } }, side: THREE.DoubleSide });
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
    return out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  };
  const fore = new THREE.Vector3(), aft = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), matrix = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const lifts = data.gondolas?.length ? (await import("./gondolas.ts")).gondolas(data.gondolas, ground, skin) : null;
  if (lifts) { group.add(lifts.group); disposable.push(lifts); }
  let clock = 0, crossings: Crossing[] = [];
  /** The stretch of each way that trains take up now, with the 90 m in front of them, in meters along its line. */
  const busy: [from: number, to: number][][] = ways.map(() => []);
  /** Where the trains are, by their names, with their middle cars' spots. */
  const seen: { name: string; x: number; y: number; z: number; heading: number }[] = [];
  const place = () => {
    lifts?.move(clock);
    const next: Record<string, number> = {};
    seen.length = 0;
    for (const b of busy) b.length = 0;
    for (const r of running) {
      const t = (((clock - r.start) % r.round) + r.round) % r.round, away = t > r.time.total, front = away ? 0 : r.time.at(t);
      if (!away) { const last = r.cars[r.cars.length - 1]; busy[r.index].push([(front - last.behind - last.long / 2 - 4) * r.way.scale, (front + 90) * r.way.scale]); }
      r.cars.forEach((car, i) => {
        const mesh = meshes[car.kind], n = (next[car.kind] = (next[car.kind] ?? -1) + 1), s = front - car.behind, reach = car.long * 0.34;
        if (away || s - car.long / 2 < -0.7 || s + car.long / 2 > r.way.long + 0.7 || r.way.hidden.some(([a, b]) => s - car.long / 2 > a + 4 && s + car.long / 2 < b - 4)) { mesh.setMatrixAt(n, none); car.mover.y = -1e4; return; }
        spot(r.way, s + reach, fore); spot(r.way, s - reach, aft);
        z.subVectors(fore, aft).normalize();
        if (car.back) z.negate();
        x.crossVectors(up, z).normalize(); y.crossVectors(z, x);
        fore.add(aft).multiplyScalar(0.5);
        fore.y += 0.12;
        mesh.setMatrixAt(n, matrix.makeBasis(x, y, z).setPosition(fore));
        const { mover } = car, flat = Math.hypot(z.x, z.z) || 1;
        mover.x = fore.x; mover.y = fore.y; mover.z = fore.z; mover.sin = z.x / flat; mover.cos = z.z / flat; mover.pitch = Math.atan2(z.y, flat);
        if (i === r.cars.length >> 1) seen.push({ name: r.way.name, x: fore.x, y: fore.y, z: fore.z, heading: Math.atan2(z.x, -z.z) });
      });
    }
    for (const c of crossings) c.shut = c.trains.some(([way, at]) => busy[way].some(([from, to]) => at > from && at < to));
    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
  };
  place();
  return {
    group,
    trains: seen,
    /** What people can stand on. */
    footing,
    /** What moves under people who stand on it: the cars of trains, and the cabins of aerial lifts. */
    movers: lifts ? [...movers, ...lifts.movers] : movers,
    /** Finds where streets cross the tracks. The answer says for each street where its cars wait, and changes as trains pass. Null when none does. */
    cross(streets: { points: THREE.Vector2[]; heights?: number[] }[]) { const found = gatesOf(streets, ways, ground); crossings = found.crossings; place(); return crossings.length ? found.gates : null; },
    /** Moves every train on. */
    update(dt: number) { if (dt) { clock += dt; place(); } },
    /** Seconds since the timetable began. Films set it, so each take shows the same trains. */
    clock: (to?: number) => { if (to !== undefined) { clock = to; place(); } return clock; },
    /** Leaves out what is too small to see from far away. */
    follow(distance: number) {
      posts.visible = wire.visible = distance < 1600;
      if (bars) bars.visible = distance < 1600;
      if (lifts) lifts.group.visible = distance < 2600;
    },
    dispose() { group.removeFromParent(); for (const d of disposable) d.dispose(); },
  };
}
