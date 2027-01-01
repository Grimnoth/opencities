// Takes trees out of the lanes. A laser scan finds the top of a crown, and a crown often leans over the street, so the trunk drawn under it would stand among the cars.

import { unpack } from "../engine/garden-kinds.mjs";
import { laneCenter } from "../engine/traffic.ts";
import { tallOf } from "../engine/tree-shapes.mjs";
import { project } from "./geo.mjs";

const CELL = 40;
/** How far past the edge of the road a trunk stands, and how far one may move, in half meters. */
const VERGE = 2, FAR = 14;
/** Where to look for room when the nearest edge has none: 16 directions, from close by to `FAR`. */
const AROUND = Array.from({ length: FAR / 2 }, (_, i) => i * 2 + 2).flatMap((far) => Array.from({ length: 16 }, (_, i) => [far * Math.cos((i * Math.PI) / 8), far * Math.sin((i * Math.PI) / 8)]));
/** How far a trunk stays from the middle of a car's lane, in meters. */
const CAR = 1.5;
/** About how far a crown reaches from its trunk, in half meters for each meter of the tree's height. */
const CROWN = 0.7;

/** How far a spot is inside a road, and the way out of it. */
const within = ({ w, ax, ay, bx, by }, x, y) => {
  const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)), u = x - ax - dx * t, v = y - ay - dy * t, d = Math.hypot(u, v), l = Math.sqrt(long);
  return { deep: w - d, out: d > 0.01 ? [u / d, v / d] : [-dy / l, dx / l] };
};

/** Moves each tree that stands in a lane to the nearest edge of that road, or to the nearest spot with room. That can also be the strip between two roads that lie side by side, clear of the cars on both: many boulevards have a row of trees there, and our roads are too wide to leave it open. A tree that finds no room within 7 m, because of roads, buildings, water or a bridge that its crown would go through, is left out. Everything is in half meters, and `trees`, `roads`, `decks`, `buildings` and `water` are as in `scene.json`, with a `ring` for each building and each water.
 *  `ground` gives the height of the ground in meters, so that a tree may stand under a bridge that is taller than the tree. */
export function keepOffRoads(trees, roads, decks, buildings, { water = [], ground } = {}) {
  const cells = new Map(), add = (box, item) => { for (let x = Math.floor(box[0] / CELL); x <= Math.floor(box[2] / CELL); x++) for (let y = Math.floor(box[1] / CELL); y <= Math.floor(box[3] / CELL); y++) { const k = `${x},${y}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(item); } };
  // A road's number is its width in meters, so it is also half its width in half meters.
  for (const [lines, stride] of [[roads, 2], [decks, 3]]) for (const [w, ...l] of lines) for (let i = 0; i + stride + 1 < l.length; i += stride) {
    const [ax, ay, bx, by] = [l[i], l[i + 1], l[i + stride], l[i + stride + 1]], high = stride === 3 && ground ? Math.min(l[i + 2], l[i + 5]) / 2 : undefined;
    add([Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w], { w, ax, ay, bx, by, high });
  }
  for (const [list, wet] of [[buildings, false], [water, true]]) for (const { ring } of list) add(ring.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]), { ring, wet });
  const near = (x, y) => cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? [];
  const inRing = (ring, x, y) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
  /** Whether a tree of this height fits under a raised road. */
  const under = ({ high }, x, y, tall) => high !== undefined && high - ground(x / 2, -y / 2) > tall;
  const lanes = (x, y, tall) => near(x, y).filter((r) => !r.ring && !under(r, x, y, tall)).map((r) => ({ ...within(r, x, y), w: r.w })).filter((r) => r.deep > 0);
  const deepest = (x, y, tall) => lanes(x, y, tall).reduce((a, b) => (b.deep > a.deep ? b : a), { deep: 0 });
  /** Whether a spot is off every road, or between two of them and clear of their cars. */
  const clear = (x, y, tall) => { const on = lanes(x, y, tall); return !on.length || (on.every((r) => (r.w - r.deep) / 2 >= laneCenter(r.w) + CAR) && on.some((a) => on.some((b) => a.out[0] * b.out[0] + a.out[1] * b.out[1] < -0.5))); };
  const spans = new Map();
  for (const [w, ...l] of decks) for (let i = 0; i + 5 < l.length; i += 3) {
    const s = { w, ax: l[i], ay: l[i + 1], bx: l[i + 3], by: l[i + 4], high: ground ? Math.min(l[i + 2], l[i + 5]) / 2 : undefined }, far = w + CELL;
    for (let x = Math.floor((Math.min(s.ax, s.bx) - far) / CELL); x <= Math.floor((Math.max(s.ax, s.bx) + far) / CELL); x++) for (let y = Math.floor((Math.min(s.ay, s.by) - far) / CELL); y <= Math.floor((Math.max(s.ay, s.by) + far) / CELL); y++) { const k = `${x},${y}`; (spans.get(k) ?? spans.set(k, []).get(k)).push(s); }
  }
  const spansNear = (x, y) => spans.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? [];
  const inWater = (x, y) => near(x, y).some((b) => b.wet && inRing(b.ring, x, y));
  const free = (x, y, tall, wet) => clear(x, y, tall) && !near(x, y).some((b) => b.ring && (!b.wet || !wet) && inRing(b.ring, x, y)) && !spansNear(x, y).some((r) => !under(r, x, y, tall) && within(r, x, y).deep > -CROWN * tall);
  const stays = trees.map(([x, y, tall]) => clear(x, y, tall)), spots = new Set(), kept = [];
  // Two trunks stand at least a meter apart, unless the list has them closer.
  const taken = (x, y) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (spots.has(`${x + i},${y + j}`)) return true; return false; };
  trees.forEach(([x, y], i) => { if (stays[i]) spots.add(`${x},${y}`); });
  for (const [i, [x, y, ...rest]] of trees.entries()) {
    if (stays[i]) { kept.push([x, y, ...rest]); continue; }
    const { deep, out } = deepest(x, y, rest[0]), edge = deep + VERGE > FAR ? [] : [out.map((v) => v * (deep + VERGE))];
    // Some of our water lies under roads, as along a causeway, and there a tree may stay in it.
    const wet = inWater(x, y), spot = [...edge, ...AROUND].map(([u, v]) => [Math.round(x + u), Math.round(y + v)]).find(([u, v]) => !taken(u, v) && free(u, v, rest[0], wet));
    if (!spot) continue;
    spots.add(`${spot[0]},${spot[1]}`);
    kept.push([...spot, ...rest]);
  }
  return kept;
}

const pairs = (flat) => Array.from({ length: Math.floor(flat.length / 2) }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);

/** The trees of a place as the map draws them: none stands in a road or on outdoor stairs. `bytes` is its `trees.bin`, which keeps the spots that a list or a scan gave. The roads are drawn as wide as they usually are, so they can cover the strip where a tree really stands.
 *  `stairs` is its `stairs.json`. The roads in its tunnels run far below the trees, so those trees stay. */
export function clearTrees(bytes, scene, place, { stairs, ground } = {}) {
  const { exact: to } = project(place.center), rows = Array.from({ length: Math.floor(bytes.length / 6) }, (_, i) => [0, 2, 4].map((k) => bytes.readInt16LE(i * 6 + k)));
  const holes = (place.tunnels ?? []).map(({ from, to: end, width }) => { const [[ax, ay], [bx, by]] = [from, end].map(([lat, lon]) => to({ lat, lon })); return { w: width + 4, ax, ay, bx, by }; });
  const flights = (stairs?.flights ?? []).map(([, , line, wide = 2.2]) => [Math.max(...[wide].flat()), ...unpack(line).flatMap(([lat, lon]) => to({ lat, lon }))]);
  const over = ([x, y]) => holes.some((h) => within(h, x, y).deep > 0), trees = [], stay = [];
  rows.forEach(([x, y, n], i) => (over([x, y]) ? stay : trees).push([x, y, tallOf(n) / 10, n, i]));
  const kept = [...stay, ...keepOffRoads(trees, [...scene.roads, ...flights], scene.decks ?? [], (scene.buildings ?? []).map(([, , ...r]) => ({ ring: pairs(r) })), { water: (scene.water ?? []).map((r) => ({ ring: pairs(r) })), ground })].sort((a, b) => a[4] - b[4]);
  const made = Buffer.alloc(kept.length * 6);
  kept.forEach(([x, y, , n], i) => [x, y, n].forEach((v, k) => made.writeInt16LE(v, i * 6 + k * 2)));
  return made;
}
