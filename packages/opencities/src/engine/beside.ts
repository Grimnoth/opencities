import * as THREE from "three";
import { buildCity, type SceneData } from "./build.ts";
import { type Edits, flatten, type Place } from "./data.ts";
import { type Area, blendAt, drawerOf, mapFor, maskGrid, neighborX, ownerOf } from "./area-window.ts";
import { zeroOf } from "./sea.mjs";
import { baseOf, squaresFrom, unpack } from "./pack.ts";
import { bringIn, type Rows, type Spot } from "./squares.ts";
import { lookOf } from "./styles.ts";
import { drivesLeft } from "./traffic.ts";
import { prepare } from "./prepare.ts";
import { type Tiles, tilesFor, type Whole } from "./whole.ts";

export { blendAt, drawerOf, maskGrid, neighborX, ownerOf };

// Only the active map has a traveler. Unlike scenery there is no second
// copy to draw past the border while the next map is still opening.
const traveling = new WeakSet<THREE.Object3D>();
export function addTraveler(scene: THREE.Object3D, ...parts: THREE.Object3D[]) {
  for (const part of parts) part.traverse((o) => traveling.add(o));
  scene.add(...parts);
}

/** A map right next to this one. */
export type Neighbor = Area & { name: string; /** How much graphics memory its shapes take, in megabytes. */ shapes?: number };
type City = Awaited<ReturnType<typeof buildCity>>;
type Eye = { x: number; z: number; angle: number; half: number };

/** How many neighbors are drawn at once, so a phone never holds more than this one and three more. A place can have any number. */
export const MOST = 3;
/** The most graphics memory that this map and the neighbors drawn with it may take for shapes, in megabytes, by the sizes that the site worked out ahead of time. The limit is 250. Someone who walks adds up to 21 MB on a computer, such as paving and street furniture, so that stays free. */
export const ROOM = 220;
/** What one that someone reaches may take when there is no room left, in megabytes: its ground and the blocks around them. */
const SOME = 30;
/** How far the view must move before other squares of a neighbor may be nearest, in meters. */
const MOVED = 150;
/** How much closer another neighbor must be to take the place of one that is already here, in meters, so two never keep taking turns. */
const STAY = 400;
/** How close a neighbor that takes more than the memory left must be before it comes, in meters. Someone who goes there still finds the blocks around them, and nobody far away pays for it. */
const REACHED = 300;
/** How much of a neighbor must fit into the memory left before it comes. */
const LEAST = 0.5;
/** How long the view must want the same neighbors before one is let go, in milliseconds, so turning around doesn't load the same maps again and again. */
const CALM = 700;
/** How far the view must be in a neighbor before that one comes first, in meters, so moving along a border changes nothing. */
const PAST = 100;

/** Which neighbors to have open: the closest ones in view. `away` is the distance to each, null where it isn't in view, or below zero where the view is in it. One that is here stays until its place is needed. `sizes` says how much memory each takes, and `room` how much is left for all of them. The closest one also comes when it is too large, but only once the view is almost there, or someone who goes there would find nothing. */
export function closest(away: (number | null)[], here: boolean[], { most = MOST, sizes = [], room = Infinity, least = 1 }: { most?: number; sizes?: number[]; room?: number; /** How much of one that isn't here yet must fit, as a share of its size. */ least?: number } = {}) {
  const size = (i: number) => sizes[i] ?? 0, order: [far: number, i: number][] = away.flatMap((d, i): [number, number][] => (d === null ? [] : [[d < 0 ? d : Math.max(0, d - (here[i] ? STAY : 0)), i]])).sort((a, b) => a[0] - b[0] || Number(here[b[1]]) - Number(here[a[1]]));
  const wanted: number[] = [], leave: number[] = [];
  let used = 0;
  for (const [far, i] of order) {
    // One that fits only in part takes all that is left.
    const some = !here[i] && used + size(i) > room && used + size(i) * least <= room;
    if (wanted.length < most && (used + size(i) <= room || some || (!wanted.length && far <= REACHED))) { wanted.push(i); used += some && (wanted.length > 1 || far > REACHED) ? room - used : size(i); }
  }
  const spare = here.flatMap((h, i) => (h && !wanted.includes(i) ? [i] : [])).sort((a, b) => (away[b] ?? Infinity) - (away[a] ?? Infinity) || 0);
  let count = wanted.length + spare.length;
  for (const i of spare) used += size(i);
  for (const i of spare) if (count > most || used > room) { leave.push(i); count--; used -= size(i); }
  return { wanted, leave };
}
/** The most memory that each neighbor may take. Where they don't all fit, the first one to come leaves what the others need, or a third of the room if they need more. */
export function sharesOf(sizes: number[], room: number) {
  const all = sizes.reduce((a, b) => a + b, 0);
  return all <= room ? sizes : sizes.map((s) => Math.min(s, Math.max(room - (all - s), (room * 2) / 3, s * LEAST)));
}
/** The squares of a neighbor that fit into `room` megabytes, nearest first, and the ones that have to wait. Its ground and streets always come, and take what `size` says beyond its squares. */
export function fitting(all: Spot[], drawn: Spot[], size: number, room: number, far: (s: Spot) => number) {
  const now: Spot[] = [], later: Spot[] = [];
  let used = size - all.reduce((sum, s) => sum + (s.mb ?? 0), 0);
  for (const s of [...drawn].sort((a, b) => far(a) - far(b))) if (!later.length && used + (s.mb ?? 0) <= room + 0.01) { now.push(s); used += s.mb ?? 0; } else later.push(s);
  return { now, later, used };
}
/** What `fitting` changes after the view has moved. A square that is `here` stays until others are clearly closer, so moving back and forth changes nothing. */
export function refit(all: Spot[], drawn: Spot[], here: Spot[], size: number, room: number, far: (s: Spot) => number) {
  const { now, used } = fitting(all, drawn, size, room, (s) => far(s) - (here.includes(s) ? STAY : 0));
  return { add: now.filter((s) => !here.includes(s)), drop: here.filter((s) => !now.includes(s)), used };
}
/** How far each map draws past the line, as a share of a square of the mask, which is one to three meters. `builder/meet.mjs` gives both maps the same ground there, so this only covers hairline cracks. Any wider, and the two grounds would show through each other in patches. */
export const OVERLAP = 0.03;
/** The same for the lower of two grounds that are more than APART meters from each other, as beside a railway, which keeps the ground it lies on. It goes on under the higher one, or people below would see a hole. The higher one ends at the line, or it would bury the street below. */
export const WIDER = 0.175;
const APART = 0.25;
/** Whether another map draws a spot, in meters from the middle of the open map. `strip` is how far each map draws past the line.
 * The mask's own part says which map a spot belongs to. Where its fourth number isn't zero, a house may stand on the line that only one map has, and that map draws it whole: a second part under the mask says which tile shows how far each spot is from such houses, and the tiles come under that. See whole.ts. */
const LINE = /* glsl */ `
  uniform sampler2D uCutMap; uniform vec4 uCutBox, uCutMine, uCutTiles; uniform float uCutOn;
  bool pastLine(vec2 spot, float strip) {
    vec2 at = (spot - uCutBox.xy) / uCutBox.zw * uCutTiles.xy;
    vec4 who = vec4(0.0);
    vec2 all = vec2(textureSize(uCutMap, 0)), on = clamp(at, vec2(0.5), uCutTiles.xy - 0.5);
    if (at.x >= 0.0 && at.y >= 0.0 && at.x <= uCutTiles.x && at.y <= uCutTiles.y) {
      who = texture2D(uCutMap, on / all);
      if (who.a > 0.2) {
        vec2 square = min(floor(at), uCutTiles.xy - 1.0);
        vec4 tile = floor(texelFetch(uCutMap, ivec2(square) + ivec2(0, int(uCutTiles.y)), 0) * 255.0 + 0.5);
        if (tile.b > 0.0) {
          vec4 deep = texture2D(uCutMap, (tile.rg * (uCutTiles.z + 1.0) + vec2(0.0, 2.0 * uCutTiles.y) + (at - square) * uCutTiles.z + 0.5) / all), others = deep * (1.0 - uCutMine);
          float own = dot(deep, uCutMine), other = max(max(others.r, others.g), max(others.b, others.a));
          if (own > 0.49 && own >= other) return false;
          if (other > 0.51) return true;
        }
      }
    }
    float past = uCutMine.a > 0.5 ? max(who.r, max(who.g, who.b)) - 0.5 : 0.5 - dot(who.rgb, uCutMine.rgb);
    // Where the two grounds don't meet, the lower one goes on past the line.
    if (strip > 0.0 && past >= strip && past <= ${WIDER}) {
      float wide = (texture2D(uCutMap, (on + vec2(0.0, uCutTiles.y)) / all).a * 255.0 - 128.0) / 127.0;
      strip = mix(strip, ${WIDER}, clamp(uCutMine.a > 0.5 ? wide : -wide, 0.0, 1.0));
    }
    return uCutMine.a > 0.5 ? past > strip : past >= strip;
  }
`;
/** A tree stands on one map, the one that draws the ground at its foot, and that map draws all of it. Cut at the border like the ground, half of it would be missing, because the other map often doesn't have the same tree. */
export const WHOLE = /* glsl */ `
  ${LINE}
  uniform vec2 uCutFrom;
  bool elsewhere(vec2 foot) { return uCutOn > 0.5 && pastLine(foot + uCutFrom, 0.0); }
`;
const MAIN = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/;
/** Teaches a shader to leave out what another map draws. */
export function leaveOut(shader: { vertexShader: string; fragmentShader: string }) {
  if (/attribute\s+vec4\s+aTree\b/.test(shader.vertexShader)) shader.vertexShader = `${shader.vertexShader.replace(MAIN, "void wholeTree() {")}\n${WHOLE}\nvoid main() { if (elsewhere(aTree.xy)) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); else wholeTree(); }`;
  else shader.fragmentShader = shader.fragmentShader.replace(MAIN, `${UNCUT}\nvoid main() { cutOut();`);
}
/** People stand on the highest ground that they see. `shares` says how much of a spot belongs to each neighbor, as the mask blends it, and `wide` whether this map goes on past the line (1) or its neighbor (-1). Has to match `cutOut`. */
export function standing(own: number, shares: [share: number, height: () => number][], wide = 0) {
  const past = (w: number) => OVERLAP + (WIDER - OVERLAP) * Math.max(0, Math.min(1, w));
  let up = Math.max(0, ...shares.map(([share]) => share)) <= 0.5 + past(wide) ? own : -Infinity;
  for (const [share, height] of shares) if (share > 0.5 - past(-wide)) up = Math.max(up, height());
  return Number.isFinite(up) ? up : own;
}
type Height = (x: number, z: number) => number;
/** How much higher one ground is than another where they are the farthest from each other, or 0 where that is hardly anything. It looks along one side of a square of the mask, given by its middle and how far it runs east and south, and in the strip that the lower one fills. */
export function apart(one: Height, other: Height, x: number, z: number, [east, south]: [number, number]) {
  let most = 0;
  for (const t of [-0.4, 0, 0.4]) for (const s of [-WIDER, 0, WIDER]) { const u = x + t * east + s * south, v = z + t * south + s * east, d = one(u, v) - other(u, v); if (Math.abs(d) > Math.abs(most)) most = d; }
  return Math.abs(most) > APART ? most : 0;
}
const UNCUT = /* glsl */ `
  ${LINE}
  uniform mat4 uCutView; uniform vec3 uCutEye; uniform vec2 uCutSize;
  void cutOut() {
    if (uCutOn < 0.5) return;
    vec4 far = uCutView * vec4(gl_FragCoord.xy / uCutSize * 2.0 - 1.0, gl_FragCoord.z * 2.0 - 1.0, 1.0);
    if (pastLine(uCutEye.xz + far.xz / far.w, ${OVERLAP})) discard;
  }
`;

/** What `city.square` and `city.small` built, to take it away again. */
type Parts = Parameters<City["takeAway"]>[0];
/** Draws the cities next to this one in the same picture, so a map has no end where another one begins. Each spot is drawn by one city only. */
export function besides({ place, low, ground, renderer, base, get, rest, gone, eye, wake, credit, sky, clock, day: opened = null }: {
  /** The time of the year it opens in, or null for today. */ day?: string | null;
  /** The open map's own, so lights that cross from one map to the next move as one. */
  clock: City["clock"];
  sky: City["pictures"]["uniforms"];
  place: Place & { beside: Neighbor[]; shapes?: number };
  /** How high the lowest ground is above the sea. */
  low: number;
  /** The open map's own ground. */
  ground: (x: number, z: number) => number;
  renderer: THREE.WebGLRenderer;
  base: string;
  get: <T>(url: string, fallback?: T) => Promise<T>;
  rest: () => Promise<void>;
  gone: () => boolean;
  eye: () => Eye;
  wake: () => void;
  credit: (sources: Place["sources"]) => void;
}) {
  const near = place.beside, areas: Area[] = [{ id: place.id, center: place.center, reach: place.reach, border: place.border, link: place.link, preferred: place.preferred }, ...near];
  const wide = 111320 * Math.cos((place.center[0] * Math.PI) / 180), flat = flatten(place.center);
  const latLon = (x: number, z: number): [number, number] => [place.center[0] - z / 111320, place.center[1] + x / wide];
  const boxes = near.map((a) => { const [x, y] = flat(a.center); return { x: x / 2, z: -y / 2, reach: a.reach }; });
  const grid = maskGrid(place.center, boxes), { x0, z0, dx, dz, cols, rows } = grid;
  const whose = new Uint8Array(cols * rows), /** Squares on a line where the two grounds don't meet: 1 where this map is the lower one, and -1 where a neighbor is. */ loose = new Int8Array(cols * rows);
  /** The houses on the line that one map draws whole, once they are here. */
  let tiles: Tiles | null = null;
  const owned = near.map(() => new THREE.Box3());
  const shared = {
    uCutMap: { value: null as THREE.Texture | null }, uCutBox: { value: new THREE.Vector4(x0, z0, cols * dx, rows * dz) }, uCutTiles: { value: new THREE.Vector4(cols, rows, 1, 1) },
    uCutView: { value: new THREE.Matrix4() }, uCutEye: { value: new THREE.Vector3() }, uCutSize: { value: new THREE.Vector2(1, 1) }, uCutOn: { value: 0 },
  };
  /** Its color on the mask, and how far its middle is from this map's. */
  type Own = { mine: { value: THREE.Vector4 }; from: { value: THREE.Vector2 } };
  type Open = { /** Which of the mask's colors is its own. */ slot: number; own: Own; city: City; x: number; z: number; y: number; stop: () => void; /** Keeps the nearest squares that fit into `most` megabytes, where not all of them do. False when it still takes more. */ fit: (most: number) => boolean };
  const open: (Open | null)[] = near.map(() => null), asked = near.map(() => 0), tries = near.map(() => 0), mine: Own = { mine: { value: new THREE.Vector4(0, 0, 0, 1) }, from: { value: new THREE.Vector2() } };
  const seen = new WeakSet<THREE.Material>();
  /** Every surface learns to leave out what another city draws. */
  const teach = (scene: THREE.Object3D, own: Own) => scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m || traveling.has(o)) return;
    for (const material of [m].flat()) {
      if (seen.has(material)) continue;
      seen.add(material);
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, shared, { uCutMine: own.mine, uCutFrom: own.from });
        leaveOut(shader);
      };
      material.customProgramCacheKey = () => "cut";
      material.needsUpdate = true;
    }
  });
  let street = false, closed = false, ready = false, help = false, time: Parameters<City["setTime"]>[0] | null = null, weather: Parameters<City["setWeather"]> = [null], day = opened;
  let calm = { key: "", since: 0 }, again: ReturnType<typeof setTimeout> | undefined;
  const over = () => closed || gone();
  const sizes = near.map((a) => a.shapes ?? 0), room = ROOM - (place.shapes ?? 0), shares = sharesOf(sizes, room), /** What each one that is here or on its way takes. */ held = near.map(() => 0);
  /** The neighbor that draws a spot and everything close to it, or -1. */
  const around = (x: number, z: number) => {
    const [who, ...others] = [[0, 0], [PAST, 0], [-PAST, 0], [0, PAST], [0, -PAST]].map(([a, b]) => {
      const i = Math.floor((x + a - x0) / dx), j = Math.floor((z + b - z0) / dz);
      return i < 0 || j < 0 || i >= cols || j >= rows ? 0 : whose[j * cols + i];
    });
    return others.every((o) => o === who) ? who - 1 : -1;
  };
  /** Whether a neighbor can come now, next to those that are here or on their way. While one of them is `waiting` to leave, it holds on for its whole share. */
  const fits = (i: number, waiting: boolean) => { const others = near.flatMap((_, k) => (open[k] || asked[k] ? [k] : [])); return !others.length || (others.length < MOST && left(i) >= (waiting ? shares[i] : Math.min(shares[i], sizes[i] * LEAST))); };
  /** How much memory the others leave for a neighbor. */
  const left = (i: number) => room - held.reduce((sum, h, k) => (k !== i && (open[k] || asked[k]) ? sum + h : sum), 0);
  /** How much a neighbor may take now. */
  const mostFor = (i: number) => Math.min(shares[i], Math.max(SOME, left(i)));
  /** Whether a neighbor draws anything in a square of its own map. This map or another one covers the rest, so it never loads those. */
  const draws = (i: number, { box }: Spot) => {
    if (!ready) return true;
    const { x, z } = boxes[i], a = Math.max(0, Math.floor((x + box[0] / 2 - x0) / dx) - 2), b = Math.min(cols - 1, Math.floor((x + box[2] / 2 - x0) / dx) + 2), c = Math.max(0, Math.floor((z - box[3] / 2 - z0) / dz) - 2), d = Math.min(rows - 1, Math.floor((z - box[1] / 2 - z0) / dz) + 2);
    for (let j = c; j <= d; j++) for (let k = a; k <= b; k++) if (whose[j * cols + k] === i + 1) return true;
    return false;
  };

  /** Works out who draws what, a few rows at a time. */
  const map = (async () => {
    let since = performance.now();
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dz, who = drawerOf(areas, latLon(x, z));
        if (who) { whose[j * cols + i] = who; owned[who - 1].expandByPoint(new THREE.Vector3(x, 0, z)); }
      }
      if (performance.now() - since > 6) { await rest(); if (over()) return; since = performance.now(); }
    }
    for (const b of owned) if (!b.isEmpty()) b.max.y = 150;
    ready = true;
    wake();
    if (!place.whole) return;
    // The view goes on without them until they are here.
    const whole = await get<Whole>(`${base}/${place.id}/whole.json`).catch(() => null);
    if (!whole || over()) return;
    const made = await tilesFor(whole, areas.map((a) => a.id), { x0, z0, dx, dz, cols, rows }, rest);
    if (over() || !made.at.size) return;
    tiles = made;
    wake();
  });

  const load = async (i: number, limit: number) => {
    const area = near[i], folder = `${base}/${area.id}`, { x, z } = boxes[i], quit = () => over() || open[i] !== null;
    const theirPlace = await get<Place>(`${folder}/place.json`), plan = theirPlace.squares;
    if (!plan) throw new Error(`${area.id} has no squares.`);
    const large = theirPlace.files ?? folder, files = `${large}/squares/${plan.made}`, data = unpack(await get<SceneData>(`${files}/${baseOf(plan)}.json`));
    const square = squaresFrom(plan.spots, (name) => get<Rows>(`${files}/${name}.json`));
    await rest();
    if (quit()) return;
    const from = (a: [number, number]): [number, number] => { const [e, n] = flatten(theirPlace.center)(a); return [e / 2, n / 2]; }, { near: close, mid } = theirPlace.photoSpots ?? {};
    const looked = [close, mid, theirPlace.view?.at, theirPlace.walk?.at].flatMap((a) => (a ? [from(a)] : [])).map(([e, n]): [number, number] => [e, -n]);
    const city = await buildCity(data, lookOf(theirPlace), { latitude: theirPlace.center[0], zero: zeroOf(data.hills, theirPlace), base: large, photos: theirPlace.photos, spots: { ...(close && { near: from(close) }), ...(mid && { mid: from(mid) }) }, ...(theirPlace.photoSpots && looked.length && { focus: looked }), style: theirPlace.style, country: theirPlace.id.split("/")[0], left: drivesLeft(theirPlace.id), ...(theirPlace.lit && { lights: theirPlace.center, again: wake }), ...(theirPlace.merry && { christmas: theirPlace.center, merry: theirPlace.merry }), ...(theirPlace.clock && { hours: `${folder}/hours.json` }), blossoms: theirPlace.blossoms, day, first: true, stream: plan.stream === true }, rest);
    if (quit()) return city.dispose();
    let shown = false;
    const drawn = plan.spots.filter((s) => draws(i, s)), farFrom = (at: { x: number; z: number }) => ({ box }: Spot) => Math.hypot((box[0] + box[2]) / 4 - (at.x - x), -(box[1] + box[3]) / 4 - (at.z - z));
    let at = eye(), most = limit;
    const { now, used } = fitting(plan.spots, drawn, sizes[i], most, farFrom(at));
    held[i] = Math.max(0, used);
    /** What stands in each square that is here. */
    const standing = new Map<Spot, { kept: Parts; rows: Rows; away?: () => void }>(), partsOf = (rows: Rows) => [...standing.values()].find((s) => s.rows === rows)?.kept;
    const bring = (spots: Spot[], first: (() => void)[] = []) => bringIn({
      spots, first, gone: over,
      load: async (key) => { for (let n = 0; ; n++) try { return await square(key); } catch (e) { if (n > 1 || over()) throw e; await new Promise((r) => setTimeout(r, 1500)); } },
      steps: (spot, rows) => {
        const own: { kept: Parts; rows: Rows; away?: () => void } = { kept: [], rows };
        standing.set(spot, own);
        return plan.stream ? [() => { own.away = city.mountSquare(spot, rows, shown).dispose; if (shown) wake(); }] : [...city.square(spot, rows, shown, false, own.kept), () => { if (shown) wake(); }];
      },
      small: (rows, small) => [...city.small(rows, small, shown, false, partsOf(rows)), () => { if (shown) wake(); }],
      eye: () => { const e = eye(); return { ...e, x: e.x - x, z: e.z - z }; },
    }), coming = bring(now, city.first());
    let more: typeof coming | undefined, busy = true;
    await coming.opening;
    if (quit()) { coming.stop(); return city.dispose(); }
    city.setHelp(help); if (time) city.setTime(time); city.setWeather(...weather); city.setDay(day);
    for (let n = 0; n < 3; n++) city.settle(1);
    await city.load(renderer, wake, rest);
    if (quit()) { coming.stop(); return city.dispose(); }
    shown = true;
    const slot = Array.from({ length: MOST }, (_, s) => s).find((s) => !open.some((o) => o?.slot === s)) ?? 0, own: Own = { mine: { value: new THREE.Vector4(Number(slot === 0), Number(slot === 1), Number(slot === 2), 0) }, from: { value: new THREE.Vector2(x, z) } };
    Object.assign(city.sky.material.uniforms, sky);
    teach(city.scene, own);
    // The programs are ready before the first picture that needs them.
    await prepare(renderer, city.scene, new THREE.PerspectiveCamera(), null, quit);
    if (quit()) { coming.stop(); return city.dispose(); }
    city.clock.value = clock.value;
    const here: Open = open[i] = {
      slot, own, city, x, z, y: zeroOf(data.hills, theirPlace) - low, stop: () => { coming.stop(); more?.stop(); },
      fit: (room) => {
        const e = eye();
        if (busy || (Math.hypot(e.x - at.x, e.z - at.z) < MOVED && Math.abs(room - most) < 1)) return busy || held[i] <= room;
        at = e; most = room;
        const { add, drop, used } = refit(plan.spots, drawn, [...standing.keys()], sizes[i], most, farFrom(at));
        held[i] = Math.max(0, used);
        for (const spot of drop) { const { kept, rows, away } = standing.get(spot)!; standing.delete(spot); city.takeAway(kept, [rows]); away?.(); }
        if (add.length) { busy = true; void (more = bring(add)).whole.then(whole); } else if (drop.length) { city.shade(); wake(); }
        return held[i] <= room;
      },
    }, whole = () => { busy = false; if (!over() && open[i] === here) { city.shade(); wake(); } };
    credit(theirPlace.sources);
    void coming.whole.then(whole);
    wake();
  };
  /** Opens the map of a neighbor, once. After a failure it waits before it tries again, and one that waited for its room can come. */
  const want = (i: number) => {
    if (over() || asked[i] || open[i] || performance.now() < tries[i]) return;
    asked[i] = 1;
    // Until its files say more, it takes as much as it may.
    held[i] = mostFor(i);
    load(i, held[i]).catch(() => { tries[i] = performance.now() + 10_000; }).finally(() => { asked[i] = 0; if (!over()) wake(); });
  };
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), shifted = new THREE.PerspectiveCamera(), turned = new THREE.Matrix4();
  const each = (f: (o: Open) => void) => { for (const o of open) if (o) f(o); };
  const close = (i: number) => { const o = open[i]; if (!o) return; o.stop(); o.city.dispose(); open[i] = null; };
  const drop = (keep?: string) => open.forEach((_, i) => { if (near[i].id !== keep) close(i); });

  return {
    start: map,
    near,
    traffic(id: string) { return open[near.findIndex((a) => a.id === id)]?.city.trafficState; },
    resumeTraffic(id: string, previous: City["trafficState"]) {
      open[near.findIndex((a) => a.id === id)]?.city.resumeTraffic(previous);
    },
    /** The neighbor a spot belongs to, or null where it is this city's own. */
    owner(x: number, z: number) { const who = ownerOf(areas, latLon(x, z)); return who ? near[who - 1] : null; },
    /** Whether someone who roams to a spot is still on this map there. */
    keeps: (x: number, z: number) => mapFor(areas, areas[0], latLon(x, z)) === place.id,
    /** How far a spot is inside what the neighbors cover, or null where this map ends. */
    covers: (x: number, z: number) => boxes.some((b) => Math.max(Math.abs(x - b.x), Math.abs(z - b.z)) <= b.reach),
    /** The nearest spot on a neighbor's map. */
    clamp(x: number, z: number): [number, number][] { return boxes.map((b) => [Math.max(b.x - b.reach, Math.min(b.x + b.reach, x)), Math.max(b.z - b.reach, Math.min(b.z + b.reach, z))]); },
    /** The ground of whichever city is there. */
    ground(x: number, z: number) {
      const who = drawerOf(areas, latLon(x, z)), o = who ? open[who - 1] : null;
      return o ? o.city.ground(x - o.x, z - o.z) + o.y : null;
    },
    /** The ground that someone who roams stands on: the one they see, which near a border can be the other map's. `own` is this map's height there. */
    under(x: number, z: number, own: number) {
      if (!ready || !open.some(Boolean)) return own;
      const share = near.map(() => 0);
      let wide = 0;
      for (const [at, part] of blendAt(grid, x, z)) {
        const who = whose[at];
        wide += loose[at] * part;
        if (who && open[who - 1]) share[who - 1] += part;
      }
      return share.some(Boolean) ? standing(own, share.map((s, k) => [s, () => heightOn(k + 1, x, z)]), wide) : own;
    },
    /** Loads the closest neighbors in view, and lets go of others when their place is needed. */
    look(camera: THREE.PerspectiveCamera, at: THREE.Vector3, far: number) {
      if (!ready) return;
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const inside = around(at.x, at.z);
      const away = owned.map((b, i) => { if (b.isEmpty() || (!open[i] && performance.now() < tries[i])) return null; if (i === inside) return -1; const d = b.distanceToPoint(at); return d < far && frustum.intersectsBox(b) ? d : null; });
      const takes = near.map((_, i) => (open[i] || asked[i] ? held[i] : shares[i])), { wanted, leave } = closest(away, takes.map((_, i) => !!open[i] || !!asked[i]), { sizes: takes, room, least: LEAST });
      // One that is still on its way can't be let go, so its place is free a little later.
      const key = wanted.slice().sort((a, b) => a - b).join(), now = performance.now();
      if (key !== calm.key) calm = { key, since: now };
      if (leave.length) {
        if (now - calm.since < CALM) { clearTimeout(again); again = setTimeout(wake, CALM); }
        else {
          // One in view first lets go of its far squares, and leaves only if that isn't enough.
          let free = room - wanted.reduce((sum, i) => sum + takes[i], 0), count = near.filter((_, i) => open[i] || asked[i] || wanted.includes(i)).length;
          for (const i of leave) if (away[i] !== null && count <= MOST && free >= shares[i] * LEAST && open[i]?.fit(free)) free -= held[i]; else { close(i); count--; }
        }
      }
      for (const i of wanted) if (open[i]) open[i]!.fit(mostFor(i)); else if (!asked[i] && fits(i, leave.length > 0)) want(i);
    },
    /** Whether every neighbor in view is there. */
    settled: () => ready && !asked.some(Boolean),
    teach: (scene: THREE.Object3D) => teach(scene, mine),
    step(settle: number, dt: number, roaming = false) {
      street = roaming;
      each(({ city }) => { city.close(street); city.settle(settle); city.update(dt); });
    },
    /** Draws this city and the ones next to it. */
    render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, look: THREE.Vector3, distance: number, far: number, scale: number, trafficUrl?: string) {
      teach(scene, mine);
      if (!ready || !open.some(Boolean)) return renderer.render(scene, camera);
      turned.extractRotation(camera.matrixWorld);
      shared.uCutView.value.multiplyMatrices(turned, camera.projectionMatrixInverse);
      shared.uCutEye.value.copy(camera.position);
      renderer.getDrawingBufferSize(shared.uCutSize.value);
      // A neighbor that is still on its way leaves its part to this city.
      mine.mine.value.set(0, 0, 0, 1);
      shared.uCutOn.value = 1;
      cutFor();
      renderer.render(scene, camera);
      renderer.autoClear = false;
      open.forEach((o, i) => {
        if (!o) return;
        teach(o.city.scene, o.own);
        o.city.far.value = far; o.city.scale.value = scale;
        shifted.copy(camera, false);
        const x = neighborX(look.x, o.x, place.center[0], near[i].center[0]);
        shifted.position.set(camera.position.x - look.x + x, camera.position.y - o.y, camera.position.z - o.z);
        shifted.updateMatrixWorld();
        o.own.from.value.set(camera.position.x - shifted.position.x, o.z);
        o.city.follow(shifted.position, new THREE.Vector3(x, look.y - o.y, look.z - o.z), distance);
        o.city.showTraffic(shifted, trafficUrl);
        renderer.clearStencil();
        o.city.breathe(sky);
        o.city.before(renderer);
        renderer.render(o.city.scene, shifted);
      });
      renderer.autoClear = true;
      shared.uCutOn.value = 0;
      each(({ city }) => city.play(renderer));
    },
    setHelp(on: boolean) { help = on; each(({ city }) => city.setHelp(on)); },
    setTime(t: Parameters<City["setTime"]>[0]) { time = t; each(({ city }) => city.setTime(t)); },
    setDay(d: string | null) { day = d; each(({ city }) => city.setDay(d)); },
    setWeather(...w: Parameters<City["setWeather"]>) { weather = w; each(({ city }) => city.setWeather(...w)); },
    restore() { each(({ city }) => city.restore(renderer, wake)); },
    /** Keep just the other side of the crossing warm, including the view looking back. */
    park(keep?: string) {
      drop(keep);
      const i = near.findIndex((a) => a.id === keep);
      if (i >= 0 && open.filter((o, k) => o || asked[k]).length < MOST) want(i);
    },
    dispose() { closed = true; clearTimeout(again); drop(); shared.uCutMap.value?.dispose(); },
  };

  /** How high a spot of this map is on the map of a neighbor, counted from 1, or on this one, which is 0. */
  function heightOn(who: number, x: number, z: number) {
    const o = who ? open[who - 1] : null;
    return o ? o.city.ground(neighborX(x, o.x, place.center[0], near[who - 1].center[0]), z - o.z) + o.y : ground(x, z);
  }
  /** Leaves out only the neighbors that are here, each in its own color, and marks where their ground doesn't meet the next one's. */
  function cutFor() {
    const slots = open.map((o) => o?.slot ?? -1), key = `${slots.join()} ${!!tiles}`, old = shared.uCutMap.value as THREE.DataTexture | null;
    if (old?.userData.key === key) return;
    // The mask is on top, then which tile each square has and whether the two grounds meet there, then the tiles in rows.
    const side = tiles ? tiles.dots + 1 : 1, count = tiles?.at.size ?? 0, line = Math.max(1, Math.floor(cols / side), Math.ceil(count / Math.floor((4096 - 2 * rows) / side)));
    const wide = tiles ? Math.max(cols, line * side) : cols, high = 2 * rows + Math.ceil(count / line) * side;
    let t = old;
    if (!t || t.image.width !== wide || t.image.height !== high) {
      old?.dispose();
      t = new THREE.DataTexture(new Uint8Array(wide * high * 4), wide, high);
      t.minFilter = t.magFilter = THREE.LinearFilter;
      shared.uCutMap.value = t;
      shared.uCutTiles.value.set(cols, rows, side - 1, line);
    }
    t.userData.key = key;
    const d = t.image.data as Uint8Array;
    d.fill(0);
    whose.forEach((who, i) => { const o = who ? open[who - 1] : null; if (o) d[(Math.floor(i / cols) * wide + (i % cols)) * 4 + o.slot] = 255; });
    if (tiles) {
      const of = tiles.of(slots);
      for (const [square, n] of tiles.at) {
        const k = Math.floor(square / cols) * wide + (square % cols), x = n % line, y = Math.floor(n / line);
        d[k * 4 + 3] = 255;
        d.set([x, y, 1], (k + rows * wide) * 4);
        for (let q = 0; q < side; q++) d.set(of.subarray((n * side + q) * side * 4, (n * side + q + 1) * side * 4), ((2 * rows + y * side + q) * wide + x * side) * 4);
      }
    }
    const drawn = (i: number) => (open[whose[i] - 1] ? whose[i] : 0), check = (a: number, b: number, x: number, z: number, side: [number, number]) => {
      const p = drawn(a), q = drawn(b);
      if (p === q) return;
      const more = apart((u, v) => heightOn(p, u, v), (u, v) => heightOn(q, u, v), x, z, side);
      if (more) loose[a] = loose[b] = p && q ? -1 : (p ? more > 0 : more < 0) ? 1 : -1;
    };
    loose.fill(0);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const at = j * cols + i, x = x0 + i * dx, z = z0 + j * dz;
      if (i + 1 < cols && whose[at] !== whose[at + 1]) check(at, at + 1, x + dx, z + dz / 2, [0, dz]);
      if (j + 1 < rows && whose[at] !== whose[at + cols]) check(at, at + cols, x + dx / 2, z + dz, [dx, 0]);
    }
    loose.forEach((l, i) => { d[((Math.floor(i / cols) + rows) * wide + (i % cols)) * 4 + 3] = 128 + l * 127; });
    t.needsUpdate = true;
  }
}
