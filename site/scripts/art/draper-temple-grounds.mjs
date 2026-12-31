// The grounds of the Draper Utah Temple on their hillside: the paved terrace before the doors with its two large square beds, the sunken garden to the south, the round plaza with its oval island, stairs, lawns, hedges and flower beds.
// Terrace, walls, stairs and levels are measured in the public domain USGS 3DEP laser scan of 2023. Walks, stairs, gates and the fence line follow OpenStreetMap, and beds, hedges and paving the public domain USDA NAIP aerial photo of 2024.
// The temple is from 2009, so what is built here is plain on purpose: straight walls, square posts, and a fence of upright bars. Typical, not recorded: which plant stands where, the flowers' colors, benches and lamps.
//   node site/scripts/art/draper-temple-grounds.mjs OUT.glb   after draper-ground.mjs
import { arc, box, COURT_LOW, park, PLAZA, STAIRS, terrace } from "./draper.mjs";
import { inside, rect, roll, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-temple-grounds.mjs OUT.glb");
const k = park(), g = k.ground, Z = k.level, T = (x, y) => Z(terrace(x, y) ?? -0.3), low = () => Z(COURT_LOW), flip = (r) => r.map(([x, y]) => [x, -y - 0.2]).reverse();
const PAVE = ["stone #d6d2c8", "stone #d1cdc2"], PALE = "stone #dedbd2", JOINT = "stone #bcb7ab", GRANITE = "ashlar #cdcdc8", CAP = "stone #dcdcd7", CURB = "stone #cfcbc0", SOIL = "dull #6a4f3c", BARK = "dull #7a5a45", IRON = "metal #5d5343", DARK = "metal #3a3833";
const LAWN = ["lawn #5f8442", "lawn #668a49", "lawn #597d3d"], HEDGE = "planting #3d5f34", LEAF = ["planting #456d38", "planting #557c3d", "planting #395c37", "planting #62803f"], WINE = "planting #6b3038", GOLD = "planting #a3913f", RUST = "planting #8a4a35";
const MIX = ["planting #c4374f", "planting #e8b832", "planting #f0ece2", "planting #8a56a8", "planting #d9702f"], PINK = ["planting #c9507c", "planting #e08aa8", "planting #f2e9ec", "planting #a33a66"];

// ---- Small parts ----

const joints = (ring, every, level, h) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), q = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy), n = [(-dy / L) * 0.02, (dx / L) * 0.02], P = (x, y, s) => [x + n[0] * s, y + n[1] * s, level(x, y) + h]; const parts = ceil(L / 4); for (let i = 0; i < parts; i++) { const a = [x0 + (dx * i) / parts, y0 + (dy * i) / parts], b = [x0 + (dx * (i + 1)) / parts, y0 + (dy * (i + 1)) / parts]; if (inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ring)) k.quad(JOINT, P(...a, -1), P(...b, -1), P(...b, 1), P(...a, 1)); } }; for (let x = ceil(min(...xs) / every) * every; x < max(...xs); x += every) q(x, min(...ys), x, max(...ys)); for (let y = ceil(min(...ys) / every) * every; y < max(...ys); y += every) q(min(...xs), y, max(...xs), y); };
/** Paving in large squares, at a level. */
const pave = (ring, level = T, h = 0.05, { every = 1.8, m = PAVE } = {}) => { k.area((x, y) => m[(floor((x + 200) / (every * 2)) + floor((y + 200) / (every * 2))) % m.length], ring, h, { cell: 1.25, level }); joints(ring, every, level, h + 0.008); };
/** Shrubs in a bed. `mix` is a list of colors, `every` how far apart they stand. */
function bed(ring, { level = g, mix = LEAF, every = 1.05, r = 0.58, high = 0.55, soil = BARK, h = 0.08, edge, seed = 1, clear = 0.4 } = {}) {
  if (soil) k.area(soil, ring, h, { level, cell: 2.5 }); if (edge) k.curb([...ring, ring[0]], { m: edge, h: h + 0.09, thick: 0.14, level }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = seed * 7;
  for (let x = min(...xs) + every / 2; x < max(...xs); x += every) for (let y = min(...ys) + every * (0.3 + 0.5 * roll(i)); y < max(...ys); y += every) { i++; const p = [x + (roll(i * 1.7) - 0.5) * 0.4, y + (roll(i * 2.9) - 0.5) * 0.4]; if (!inside(p, ring) || k.edge(p, ring) < clear) continue; k.bush(...p, r * (0.75 + 0.5 * roll(i * 3.1)), high * (0.7 + 0.6 * roll(i * 4.3)), mix[floor(roll(i * 5.7) * mix.length)], { z: level(...p) + h - 0.03, sides: 7, rings: 3 }); }
}
/** Flowers in drifts of color, each a small tuft over its leaves. */
function flowers(ring, { level = g, colors = MIX, step = 0.42, high = 0.36, h = 0.08, drift = 1.5, seed = 3, soil = SOIL } = {}) {
  if (soil) k.area(soil, ring, h, { level, cell: 2.5 }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = seed;
  for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i % 2 ? step : step / 2); y < max(...ys); y += step) { i++; const p = [x + (roll(i * 1.3) - 0.5) * 0.24, y + (roll(i * 2.1) - 0.5) * 0.24]; if (!inside(p, ring) || k.edge(p, ring) < 0.16) continue; const c = colors[floor(roll(floor(p[0] / drift + roll(floor(p[1] / drift)) * 2) * 3.7 + floor(p[1] / drift) * 9.1 + seed) * colors.length)], z = level(...p) + h, t = high * (0.7 + 0.6 * roll(i * 3.3)), r = step * 0.5, a = roll(i) * 90, f = (q, u, n = 5) => [Array.from({ length: n }, (_, j) => { const e = (j / n) * TAU + a; return [p[0] + q * cos(e), p[1] + q * sin(e)]; }), z + u]; k.skin(LEAF[i % 2], [f(r * 0.8, 0), f(r, t * 0.6)], { cap: false }); k.skin(c, [f(r * 1.02, t * 0.55), f(r * 0.8, t), f(r * 0.15, t * 1.12)]); }
}
/** A plain post of granite with a cap. */
const post = (x, y, high, wide = 0.86, level = T) => { const z = level(x, y); k.prism(GRANITE, rect(x, y, wide, wide), z - 0.8, z + high); k.prism(CAP, rect(x, y, wide + 0.12, wide + 0.12), z + high, z + high + 0.1, { base: true }); };
/** A plain fence of upright bars between two rails, on the land or on a wall. */
function bars(points, { level = g, from = 0.08, high = 1.8, skip = () => false, every = 0.16, post: far = 2.6 } = {}) {
  const thin = (x, y, z0, z1, w) => { k.quad(IRON, [x - w, y, z0], [x + w, y, z0], [x + w, y, z1], [x - w, y, z1]); k.quad(IRON, [x, y - w, z0], [x, y + w, z0], [x, y + w, z1], [x, y - w, z1]); };
  for (const [x, y] of k.spots(points, every)) if (!skip(x, y)) { const z = level(x, y); thin(x, y, z + from, z + high - 0.02, 0.013); } for (const [x, y] of k.spots(points, far, 0.05)) if (!skip(x, y)) { const z = level(x, y); k.box(IRON, x, y, 0.07, 0.07, z + from - 0.1, z + high + 0.06); }
  k.along(points, 1.3, (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (skip(...m)) return; for (const h of [from + 0.12, high - 0.16]) k.bar(IRON, [...a, level(...a) + h], [...b, level(...b) + h], 0.045); });
}
const rail = (points, level = T, high = 1) => { for (const h of [high, high * 0.55]) k.along(points, 1.5, (a, b) => k.bar(IRON, [...a, level(...a) + h], [...b, level(...b) + h], h === high ? 0.055 : 0.035)); for (const [x, y] of k.spots(points, 1.5, 0.05)) k.box(IRON, x, y, 0.05, 0.05, level(x, y) - 0.05, level(x, y) + high); };
const seat = (x, y, turn, level = T) => { const z = level(x, y) + 0.05, a = (turn * PI) / 180; for (const u of [-0.62, 0.62]) k.prism(GRANITE, rect(x + u * cos(a), y + u * sin(a), 0.22, 0.42, turn), z, z + 0.4); k.prism(CAP, rect(x, y, 1.75, 0.5, turn), z + 0.4, z + 0.5, { base: true }); };
const wall = (points, high, o = {}) => k.hold(points, typeof high === "function" ? high : (x, y) => T(x, y) + high, { m: GRANITE, cap: CAP, joint: "stone #b4b4af", thick: 0.5, every: 2.4, deep: 0.7, ...o });

// ---- The terrace before the doors ----

pave([[26.4, -40.2], [30.6, -40.2], [30.6, -23.6], [49.2, -23.6], [49.2, -20.6], [35.6, -20.6], [35.6, 20.6], [49.2, 20.6], [49.2, 23.4], [26.2, 23.4], [26.2, 13.7], [32.05, 13.7], [32.05, -13.7], [26.2, -13.7], [26.2, -20.5], [-30.2, -20.5], [-30.2, -23.7], [26.4, -23.7]]);
// The way in from the plaza, and the walk that crosses it.
pave([[35.6, -6], [41.4, -6], [41.4, -2.9], [49.2, -2.9], [49.2, 2.7], [41.4, 2.7], [41.4, 5.8], [35.6, 5.8]], T, 0.052, { m: [PALE, PALE] });
pave(box(40.1, 42.3, -40.2, -23.6), T, 0.05, { every: 2.2 });
// Two large square beds: a ring of flowers, a clipped hedge, and lawn inside around a tree, which the map draws.
for (const south of [0, 1]) {
  const f = (r) => (south ? flip(r) : r), r = f(box(35.5, 46.5, 5.9, 15.1)), hole = f(box(36.7, 45.3, 7.1, 13.9)), sides = r.map((p, i) => [p, r[(i + 1) % 4], hole[(i + 1) % 4], hole[i]]);
  sides.forEach((q, i) => flowers(q, { level: T, colors: i % 2 ? PINK : MIX, seed: 3 + i * 11 + south * 31 })); k.curb([...r, r[0]], { m: CURB, h: 0.17, thick: 0.14, level: T }); k.area((x, y) => LAWN[(floor(x / 1.25) + 40) % 2], hole, 0.09, { cell: 1.25, level: T });
  k.leafy(f(box(37, 45, 7.4, 13.6)), { wide: 0.6, high: 0.62, m: HEDGE, closed: true, level: (x, y) => T(x, y) + 0.06 }); const c = south ? -10.7 : 10.5; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; k.bush(41 + 1.5 * cos(a), c + 1.5 * sin(a), 0.4, 0.42, i % 3 ? "planting #7a8f3e" : WINE, { z: T(41, c) + 0.07, sides: 6, rings: 3 }); }
  for (const [u, v] of [[-3.1, -2.2], [-3.1, 2.2], [3.1, -2.2], [3.1, 2.2]]) k.cone(41 + u, c + v, 0.4, 1.5, "planting #35553c", { z: T(41, c) + 0.07 });
}
// Beside the way in: flowers in front, a clipped hedge behind, and lawn up to the wall.
for (const south of [0, 1]) {
  const f = (r) => (south ? flip(r) : r); flowers(f(box(42.4, 48.7, 2.9, 4)), { level: T, seed: 17 + south }); k.leafy(f([[42.6, 4.6], [48.6, 4.6]]), { wide: 0.7, high: 0.7, m: HEDGE, level: T }); k.leafy(f([[49, 5.2], [49, 20]]), { wide: 0.8, high: 0.75, m: HEDGE, level: T });
  k.area(LAWN[0], f(box(42.4, 49.4, 4, 5.9)), 0.06, { level: T, cell: 1.25 }); k.area(LAWN[0], f(box(46.6, 49.4, 5.9, 20.6)), 0.06, { level: T, cell: 1.25 });
  // Two rows of small trees stand here, which the map draws, in low planting.
  bed(f(box(32.4, 37.6, 15.7, 20.4)), { level: T, mix: [...LEAF, WINE, GOLD], edge: CURB, high: 0.42, seed: 5 + south }); bed(f(box(40.3, 46.4, 15.7, 20.4)), { level: T, mix: [...LEAF, RUST, GOLD], edge: CURB, high: 0.42, seed: 9 + south }); pave(f(box(37.7, 40.2, 15.3, 20.6)), T, 0.05);
  // Against the porch and the temple's side: planting between the walk and the walls.
  bed(f(box(22.7, 26, 14.4, 23)), { level: T, mix: [...LEAF, WINE], high: 0.6, seed: 11 + south, soil: south ? null : BARK }); 
}
k.small(24.2, 18.8, 4.2, 1.7, WINE, { z: T(24.2, 18.8), clumps: 9 }); k.small(24.4, -18.6, 4.2, 1.7, WINE, { z: T(24.4, -18.6), clumps: 9 });
for (const [x, y, t] of [[37.6, -0.1 + 7.4 - 1.9, 0], [37.6, -0.1 - 5.5, 180], [38.9, 19.9, 180], [38.9, -20.1, 0], [28.4, 14.5, 0], [28.4, -14.6, 180]]) seat(x, y, t);
// The groves south of the terrace: lawn under trees, with a bed on each side of the walk.
for (const r of [[[30.8, -40.1], [39.9, -40.1], [39.9, -23.8], [30.8, -23.8]], [[42.5, -40.1], [49.6, -40.1], [49.6, -23.8], [42.5, -23.8]]]) k.area((x, y) => LAWN[(floor(x / 2.5) + 40) % 2], r, 0.06, { level: T, cell: 1.25 });
for (const [r, m, s] of [[box(31.2, 33.4, -39.4, -24.4), [...LEAF, WINE], 1], [box(47, 49.2, -39.4, -24.4), [...LEAF, GOLD], 2], [box(38.3, 39.7, -39.2, -25), PINK, 3], [box(42.7, 44.1, -39.2, -25), PINK, 4]]) if (m === PINK) flowers(r, { level: T, colors: PINK, seed: s * 7, step: 0.5 }); else bed(r, { level: T, mix: m, seed: s, edge: CURB });

// ---- The measured walls around the terrace, and the plain rails ----

wall([[21.7, 13.6], [21.7, 23.7], [28.5, 23.7]], 1.25); wall([[31.9, 23.7], [39.7, 23.7]], 1.25); rail([[28.7, 23.7], [31.7, 23.7]]);
wall([[-26.6, -13.9], [-26.6, -20.9], [-14.5, -20.9], [-14.5, -20.55]], 1.3); wall([[12.6, -16.7], [22, -16.7], [22, -20.9], [15.4, -20.9], [15.4, -17.2]], 1.22);
bed(box(-26, -23.2, -20.4, -14), { level: () => Z(0.03), mix: [...LEAF, WINE], seed: 4 }); bed(box(-22.8, -15.4, -20.4, -16.8), { level: () => Z(0.03), mix: [...LEAF, GOLD], seed: 6 });
k.area("concrete #b9b5ab", box(15.7, 21.7, -20.6, -17), -0.85, { level: () => Z(0), cell: 2.5 }); bed(box(13.4, 15.1, -20.5, -17.1), { level: () => Z(0.03), mix: LEAF, seed: 8 });
// Beside the stairs on the west side.
wall([[-29.7, -20.4], [-29.7, -5.4]], (x, y) => max(g(x, y) + 0.35, Z(0.35 + min(0, (y + 20.4) * 0.32)))); k.leafy([[-32, -39.6], [-32, -14.6]], { wide: 1.3, high: 1.1, m: HEDGE }); k.leafy([[-31, -14.4], [-31, 21]], { wide: 1.1, high: 0.9, m: HEDGE });
for (const s of STAIRS) k.stairs(s.a, s.b, s.wide, { m: PALE, from: Z(s.from) + 0.05, to: Z(s.to) + 0.05, rail: IRON });
for (const [r, z] of [[box(-29.3, -26.9, -15.5, -10.5), -2.5], [box(32.7, 35, 25.5, 27.9), -2.3], [box(39.9, 42.4, 25.3, 27.9), -1.08]]) pave(r, () => Z(z), 0.06, { every: 1.2 });

// ---- The sunken garden ----

// Beds along its northern edge, between the stairs, and a low wall that holds them.
const GAPS = [-13.5, 0.3, 13.4];
for (const [a, b, m] of [[-24, -15.1, [...LEAF, GOLD]], [-11.9, -8.6, LEAF], [-8.4, -1.3, null], [1.9, 8, null], [8.2, 11.8, LEAF], [15, 22, [...LEAF, WINE]]]) { const r = box(a, b, -26, -24); if (m) bed(r, { level: T, mix: m, high: 0.75, seed: round(a + 40) }); else flowers(r, { level: T, seed: round(a + 40), step: 0.4 }); k.curb([...r, r[0]], { m: CURB, h: 0.16, thick: 0.13, level: T }); }
{ let from = -23.8; for (const x of [...GAPS, 99]) { const to = min(x - 1.35, 22.4); if (to > from) { wall([[from, -26.5], [to, -26.5]], 0.14, { thick: 0.4 }); k.leafy([[from + 0.3, -27.3], [to - 0.3, -27.3]], { wide: 0.7, high: 0.5, m: HEDGE, level: low }); } from = x + 1.35; } }
// Its floor in two stones, like a woven band, around four beds.
k.area((x, y) => { const a = floor((x + 200) / 1.25), b = floor((y + 200) / 1.25); return a % 6 === 0 || b % 4 === 0 ? "stone #c3b8a5" : (a + b) % 2 ? "stone #e2dfd7" : "stone #dad6cc"; }, box(-19.4, 18.4, -36.9, -27.7), 0.05, { cell: 1.25, level: low }); joints(box(-19.4, 18.4, -36.9, -27.7), 1.25, low, 0.058);
pave([[18.4, -34], [26.6, -34], [26.6, -31], [18.4, -31]], (x) => Z(COURT_LOW + 0.45 * max(0, min(1, (x - 21) / 5))), 0.055, { every: 1.5 });
for (const [a, b] of [[-23.6, -19.4], [18.4, 22.6]]) for (const [c, d] of a < 0 ? [[-38, -27.7]] : [[-38, -34], [-31, -27.7]]) { k.area(LAWN[1], box(a, b, c, d), 0.05, { cell: 1.25, level: low }); } k.area(LAWN[1], box(-23.6, 22.6, -38, -36.9), 0.05, { cell: 1.25, level: low });
for (const [a, b] of [[-8, -1.6], [2.2, 8.6]]) { const r = box(a, b, -33.7, -31.1); flowers(r, { level: low, seed: round(a + 60), high: 0.42, step: 0.4 }); k.curb([...r, r[0]], { m: GRANITE, h: 0.36, thick: 0.28, level: low }); }
for (const x of [-13.5, 13]) { const r = box(x - 2, x + 2, -34.4, -30.8), up = () => low() + 0.42; k.hold([...r, r[0]].map(([a, b]) => [a + (a < x ? 0.2 : -0.2), b + (b < -32.6 ? 0.2 : -0.2)]), () => low() + 0.62, { m: GRANITE, cap: CAP, thick: 0.4, deep: 0.3, every: 9, foot: () => low() }); flowers(k.inset(r, 0.42), { level: up, colors: PINK, seed: round(x + 90), h: 0.05, high: 0.36, step: 0.4 }); k.cone(x, -32.6, 0.5, 1.5, "planting #35553c", { z: up() + 0.05 });
  // A small tree on each corner, which the map draws, in a round of low plants.
  for (const u of [-3.1, 3.1]) for (const v of [-1.9, 2.2]) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.bush(x + u + 0.5 * cos(a), -32.6 + v + 0.5 * sin(a), 0.32, 0.34, LEAF[i % 4], { z: low() + 0.05, sides: 6, rings: 3 }); } } seat(x, -29.7, 0, low); seat(x, -35.5, 180, low); }
// The low wall that closes it to the south, and the planting behind it under the trees.
wall([[-24.3, -27.4], [-24.3, -38.2], [22.8, -38.2]], 0, { deep: 0.8 }); wall([[22.8, -38.2], [22.8, -34.4]], 0, { deep: 0.8 }); wall([[22.8, -30.6], [22.8, -27.2]], 0, { deep: 0.8 });
bed(box(-23.8, 26, -40.3, -38.6), { mix: [HEDGE, ...LEAF], every: 0.85, r: 0.6, high: 0.95, seed: 51 }); bed(box(-29.6, -24.8, -38.6, -27.4), { mix: [...LEAF, GOLD], every: 1.2, r: 0.65, high: 0.6, seed: 53 });
for (const x of [-21.4, 20.4]) for (const y of [-36.4, -29.2]) k.cone(x, y, 0.6, 3.1, "planting #35553c", { z: low() + 0.05, column: true });

// ---- The wall with the plain fence before the plaza, its posts and its gates ----

const FENCE = 49.8, GATES = [[22, 1.5], [-0.1, 2.75], [-22.1, 1.5]], N = 24.4, S = -24.2;
for (const [a, b] of [[GATES[0][0] - 1.95, GATES[1][0] + 3.2], [GATES[1][0] - 3.2, GATES[2][0] + 1.95]]) { wall([[FENCE, b], [FENCE, a]], 0.95, { thick: 0.55 }); bars([[FENCE, b + 0.4], [FENCE, a - 0.4]], { level: T, from: 1.03, high: 2.35 }); }
for (const [y, h] of GATES) for (const s of [-1, 1]) { post(FENCE, y + s * (h + 0.45), 2.45); const w = h - 0.02, a = s * 0.62; bars([[FENCE + 0.1, y + s * w], [FENCE + 0.1 - w * cos(a * 0.4), y + s * w - s * w * 0.12]], { level: T, from: 0.1, high: 2.05, every: 0.15, post: 9 }); }
const edge = [[FENCE, N], [49.6, 28.4], [0.1, 28.1], [-48.2, 27.9], [-47.9, -40.8], [28.5, -40.5], [41.1, -40.4], [FENCE, -40.4], [FENCE, S]], gate = (x, y) => [[0.1, 28.1], [28.5, -40.5], [41.1, -40.4]].some(([a, b]) => hypot(x - a, y - b) < 1.65); bars(edge, { skip: gate });
for (const [a, b] of [[0.1, 28.1], [28.5, -40.5], [41.1, -40.4]]) for (const s of [-1.9, 1.9]) post(a + s, b, 2.2, 0.7, g); for (const [x, y] of [[49.6, 28.4], [-48.2, 27.9], [-47.9, -40.8], [FENCE, -40.4]]) post(x, y, 2.2, 0.7, g);

// ---- The round plaza ----

const [cx, cy, R] = PLAZA, ring = (r, a, b) => arc([cx, cy], r, a, b, 4), EAST = smooth([[80.3, -25.2], [82.7, -16.4], [83.9, -9.8], [84.3, -0.2], [84.2, 5.1], [83.2, 12.4], [81.7, 19.2], [79.9, 24.6]], 3);
const AREA = [...EAST, ...smooth([[79.9, 24.6], [73.6, 27.4], [67.4, 26.2]], 3).slice(1, -1), ...ring(R, 116, 244), ...smooth([[67.4, -26.4], [73.6, -28.4], [80.3, -25.2]], 3).slice(1, -1)];
// Concrete in rings and rays, with a paler walk along its edge.
k.area((x, y) => { const r = hypot(x - cx, y - cy), a = atan2(y - cy, x - cx), n = floor(r / 4.6), m = floor(((a + PI) / TAU) * 40); return r > R - 3 && x < cx ? "stone #dcd8ce" : (n + m) % 2 ? "concrete #cdc7b8" : "concrete #c8c2b2"; }, AREA, 0.09, { cell: 1.25 });
for (const r of [R - 3, R - 8, R - 13]) { const l = arc([cx, cy], r, 122, 238, 3); k.along(l, 3, (a, b) => { const z = (p) => g(...p) + 0.1, d = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / d) * 0.03, ((b[0] - a[0]) / d) * 0.03]; k.quad("stone #b3ad9f", [a[0] - n[0], a[1] - n[1], z(a)], [b[0] - n[0], b[1] - n[1], z(b)], [b[0] + n[0], b[1] + n[1], z(b)], [a[0] + n[0], a[1] + n[1], z(a)]); }); }
k.curb(EAST, { m: CURB, h: 0.2 });
// Square stone posts along the walk, and dark lights between them.
for (const [i, a] of [130, 137, 144, 151, 158, 165, 172, 188, 195, 202, 209, 216, 223, 230].entries()) { const [x, y] = [cx + (R - 3) * cos((a * PI) / 180), cy + (R - 3) * sin((a * PI) / 180)], z = g(x, y) + 0.08; k.prism(GRANITE, rect(x, y, 0.62, 0.62, a), z - 0.2, z + 0.62); k.prism(CAP, rect(x, y, 0.7, 0.7, a), z + 0.62, z + 0.7, { base: true }); if (i % 3 === 1) k.bollard(cx + (R - 0.7) * cos(((a + 3.5) * PI) / 180), cy + (R - 0.7) * sin(((a + 3.5) * PI) / 180), { m: DARK }); }
// The way in crosses it in white stone.
pave([[50.4, -2.9], [54.4, -2.9], [54.4, 2.7], [50.4, 2.7]], (x, y) => g(x, y), 0.1, { m: [PALE, PALE] }); for (const [a, b] of [[20.6, 23.4], [-23.6, -20.7]]) pave([[50.3, a], [b > 0 ? 62.4 : 61.8, a], [b > 0 ? 65.6 : 64.6, b], [50.3, b]], (x, y) => g(x, y), 0.1);
// Two long beds of flowers between the wall and the plaza.
for (const south of [0, 1]) { const line = arc([cx, cy], R + 0.25, 174, 137.5, 3), r = [[50.5, 20.3], [50.5, 3.1], ...line], q = south ? flip(r) : r; flowers(q, { colors: MIX, seed: 41 + south, drift: 1.9, step: 0.45 }); k.curb([...q, q[0]], { m: CURB, h: 0.17, thick: 0.15 });  k.leafy(south ? [[50.9, -19.8], [50.9, -3.6]] : [[50.9, 3.4], [50.9, 19.6]], { wide: 1, high: 1.15, m: HEDGE }); }

// ---- The oval island in the plaza ----

const O = [68.8, 0], oval = (a, b, t0 = 0, t1 = 360, step = 7) => { const n = ceil((t1 - t0) / step); return Array.from({ length: n + (t1 - t0 === 360 ? 0 : 1) }, (_, i) => { const t = ((t0 + ((t1 - t0) * i) / n) * PI) / 180; return [O[0] + a * cos(t), O[1] + b * sin(t)]; }); };
k.area((x, y) => (floor(x / 1.25) + floor((y + 100) / 1.25)) % 2 ? "stone #e0dcd3" : "stone #d6d1c5", oval(6.6, 12.7), 0.12, { cell: 1.25 }); k.curb([...oval(6.6, 12.7), oval(6.6, 12.7)[0]], { m: CURB, h: 0.16, thick: 0.2 });
{ const r = oval(1.9, 3.7, 0, 360, 15); flowers(r, { colors: ["planting #f0ece2", "planting #c4374f", "planting #e8b832"], seed: 77, h: 0.36, high: 0.4, step: 0.36 }); k.hold(r, (x, y) => g(x, y) + 0.5, { m: GRANITE, cap: CAP, thick: 0.4, closed: true, deep: 0.4, every: 9 }); }
for (const s of [0, 1]) {
  // Each end is a planter in two steps: low plants in front, shrubs and small trees behind.
  const t = s * 180, moon = (a, b, c, d, u) => [...oval(a, b, t + u, t + 180 - u, 6), ...oval(c, d, t + u + 6, t + 180 - u - 6, 6).reverse()], one = moon(6, 12, 3.9, 6.3, 30), two = moon(5, 10.9, 4.1, 7.2, 38), z = max(...one.map((p) => g(...p)));
  k.hold([...one, one[0]], () => z + 0.55, { m: GRANITE, cap: CAP, thick: 0.42, deep: 0.5, every: 9 }); k.area(BARK, one, 0.42, { level: () => z, cell: 2.5 }); bed(one, { soil: null, level: () => z + 0.4, mix: [...LEAF, GOLD, RUST], every: 0.75, r: 0.42, high: 0.34, h: 0, clear: 0.3, seed: 20 + s });
  k.hold([...two, two[0]], () => z + 1.0, { m: GRANITE, cap: CAP, thick: 0.4, deep: 0.5, every: 9 }); k.area(BARK, two, 0.86, { level: () => z, cell: 2.5 }); bed(two, { soil: null, level: () => z + 0.82, mix: [...LEAF, HEDGE], every: 0.85, r: 0.55, high: 0.7, h: 0, clear: 0.3, seed: 24 + s }); for (const [u, h] of [[55, 2.5], [76, 2.7], [104, 2.6], [125, 2.5]]) { const [x, y] = oval(4.6, 9.2, t + u, t + u + 1, 1)[0]; k.small(x, y, h, 1.7, "planting #4f7a3e", { z: z + 0.8, clumps: 11 }); }
}
for (const s of [-1, 1]) { seat(O[0] + s * 3.6, 4.4, s * -52, g); seat(O[0] + s * 3.6, -4.4, s * 52, g); k.slab(GRANITE, O[0] + s * 5.6, 0, 0.9, 0.9, -0.2, 0.5); k.slab(CAP, O[0] + s * 5.6, 0, 1, 1, 0.5, 0.58); flowers(rect(O[0] + s * 5.6, 0, 0.76, 0.76), { soil: null, h: 0.56, high: 0.34, step: 0.3, seed: 5 }); }

// ---- The hillside: lawns and planting around the terrace ----

const HILL = [[-61.8, 67.4], [-64.6, 63], [-65.8, 57], [-66.8, -60], [-66.4, -66], [-55.4, -67.6], [-55.2, -47.6], [-0.2, -48.4], [8.8, -47.9], [16.8, -46.2], [25.6, -42], [41.2, -42], [51.6, -56.4], [57.4, -50.6], [62.2, -43.8], [68, -34.8], [71.4, -28.6], [66.6, -26.4], [60.6, -21.7], [50.3, -24], [50.2, 24], [63, 24], [70, 27.8], [71.6, 29], [69.8, 33.6], [67.6, 37.6], [65.2, 40.8], [62.4, 41.8], [36.8, 36], [28.4, 35], [25.4, 35], [25.2, 29], [0, 29], [-1.4, 28.6], [-25, 29.4], [-25, 35], [-29.6, 35], [-29.6, 42.4], [-25.4, 42.8], [-25.2, 48.4], [25.4, 48.4], [25.4, 42], [32, 42.2], [59.6, 48.6], [62.6, 48.8], [66, 52.4], [70.4, 55.2], [75, 57], [80, 56.8], [84.4, 54.6], [88.4, 50.6], [98.6, 47], [104, 37], [107, 28.6], [120, 28], [122, 30], [101.5, 61.5], [95.6, 66], [88, 68]];
const WALKS = [[[-28.1, -5.6], [-28.1, 22], [-9.5, 22], [-9.5, 26.8], [0.1, 26.7], [21.9, 26.7]], [[0.1, 25], [0.1, 29]], [[28.5, -40.2], [28.5, -42.2]], [[41.1, -40.2], [41.1, -42.2]]], paved = [...WALKS.map((w) => k.strip(w, 2.4)), box(-26.8, 31.4, -20.5, 20.6), box(-7.4, 7.6, 20, 25), box(22, 42.6, 25.3, 28.1), [[-24.6, -40.4], [-24.6, -26], [-30.4, -24], [-30.4, -5.4], [-26.8, -5.4], [-26.8, 14], [21.2, 14], [21.2, 24], [50.2, 24], [50.2, -40.4]]];
const BELT = [[[-61, 66.4], [88, 66.8], [94, 65], [99, 60.6], [84, 58], [80, 58.6], [74, 58.8], [66, 55], [60, 51], [30, 51], [-52.4, 51], [-58, 54]], [[-65.4, 57], [-60.6, 62], [-52, 51], [-51, 44], [-51, -38], [-55.6, -46], [-66, -46]]];
k.area((x, y) => (paved.some((r) => inside([x, y], r)) ? null : BELT.some((r) => inside([x, y], r)) ? "lawn #7c8a4c" : LAWN[(floor((x + 200) / 5) + 2 * floor((y + 200) / 5)) % 3]), HILL, 0.06, { cell: 1.25 });
for (const w of WALKS) k.walk(w, 2.2, { m: PAVE[0], h: 0.12, joint: JOINT, every: 1.8 }); k.walk(smooth([[-54.6, -48.2], [-0.4, -48.7], [8.8, -48.2], [16.6, -46.6], [25.8, -42.6], [41, -42.4]], 3), 1.9, { m: PAVE[0], h: 0.12, joint: JOINT, every: 1.8 }); k.walk([[41, -42.4], [51.4, -57]], 2.2, { m: PAVE[0], h: 0.12, joint: JOINT, every: 1.8 });
// The belt along the streets is planted like the hills around: tall grasses, dry shrubs, and red oak brush in groups.
{ let i = 0; const SAGE = ["planting #7f8a63", "planting #6d7d50", "planting #8f8a58"], OAK = ["planting #5d7340", "planting #7b5a3c", "planting #6a6f3d"]; for (const r of BELT) { const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); for (let x = min(...xs); x < max(...xs); x += 2.1) for (let y = min(...ys); y < max(...ys); y += 2.1) { i++; const p = [x + roll(i * 1.1) * 1.6, y + roll(i * 2.3) * 1.6], w = roll(floor(p[0] / 9) * 3.1 + floor(p[1] / 7) * 7.7); if (!inside(p, r) || k.edge(p, r) < 0.8 || roll(i * 4.9) > 0.35 + 0.5 * w) continue; const big = w > 0.6; k.bush(...p, big ? 0.9 + 0.4 * roll(i) : 0.45 + 0.3 * roll(i), big ? 1 + 0.7 * roll(i * 3) : 0.6 + 0.3 * roll(i * 3), (big ? OAK : SAGE)[i % 3], { sides: 7, rings: 3 }); } } }
// Along the foot of the temple and beside the lower walk.
bed(box(-26.2, -23.4, 14.2, 20.8), { mix: [...LEAF, WINE], seed: 31 }); bed(box(8.4, 21, 15, 24.9), { mix: [...LEAF, GOLD], every: 1.5, r: 0.8, high: 0.8, seed: 33 }); bed(box(-22.6, -10.8, 17, 20.6), { mix: [...LEAF, GOLD], every: 1.4, r: 0.75, high: 0.8, seed: 35 }); bed([[23, 28.6], [40, 28.6], [48, 26.4], [48.4, 27.8], [36, 33.4], [27, 34]], { mix: [...LEAF, RUST, GOLD], every: 1.5, r: 0.85, high: 0.8, seed: 37 }); bed(box(43.2, 49, 24.9, 27.9), { mix: [...LEAF, WINE], seed: 39 });
bed([[-46.8, -39.8], [-33, -39.8], [-33, -37.6], [-46.8, -37.6]], { mix: [HEDGE, ...LEAF], every: 1.3, r: 0.8, high: 1, seed: 43 });
for (const [x, y] of [[-40, 24], [-40, 0], [-40, -20], [-36, -33], [-10, -45], [12, -44.6], [58, 32], [57, -32]]) { const z = g(x, y), a = atan2(-y, -x), t = (a * 180) / PI; k.box("stone #c9c4b8", x, y, 0.7, 0.7, z - 0.2, z + 0.12, t); k.box(DARK, x, y, 0.3, 0.52, z + 0.16, z + 0.5, t); k.box("lamp #fff3dc", x + cos(a) * 0.16, y + sin(a) * 0.16, 0.03, 0.44, z + 0.21, z + 0.45, t); }
for (const [x, y] of [[34, 10.4], [34, -10.6], [27.4, -26], [27.4, -37], [-6, -21.2], [8, -21.2], [-20, -21.2], [42.9, 12], [42.9, -12.2], [-27, 4], [-27, 14]]) k.bollard(x, y, { m: DARK, z: terrace(x, y) === null ? g(x, y) + 0.1 : T(x, y) + 0.04 });
k.save(out, { crease: 50 });
