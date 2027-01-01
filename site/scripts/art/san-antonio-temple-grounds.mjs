// The grounds of the San Antonio Texas Temple: the walled garden terrace, the pool and the waterfall steps before the porch, curved stairs down to a paved court, the drive with its round island, both levels of parking, walks, lawns, flowers, hedges, lamps and the fence.
// The height of every terrace is the bare ground of the public laser scan, in san-antonio-temple-grounds.json. Walks, paving, parking, planters and the small service house follow the public aerial photo of 2024, the pool follows OpenStreetMap, and the waterfall, walls, stairs, rails and lamps look as they do in openly licensed photos.
// Typical, not recorded: which flowers and shrubs grow where, the benches, the fence's bars, and which parking spaces are taken.
//   node site/scripts/art/san-antonio-temple-grounds.mjs OUT.glb   Once it is on the map, run san-antonio-floors.mjs, so that people walk on its terraces.
import { levels, lift, MIDDLE, PAVING, SAN_ANTONIO, SITE, TERRACE, TURN, turn } from "./san-antonio.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/san-antonio-temple-grounds.mjs OUT.glb");
const L = lift(), Z = (v) => v + L, plain = grounds(...SAN_ANTONIO), { high, mid, low, land } = levels(plain.bare), k = grounds(...SAN_ANTONIO, { land }), g = k.ground;
/** From the building's own plan to the map's. */
const B = (list) => list.map(turn);

const LAWN = "dull #5d7a3c", LAWN2 = "dull #668444", DRY = "dull #7d8250", PAVE = "stone #d8d1c1", COURT = "stone #cfc7b6", COURT2 = "stone #bdb4a2", ROADWAY = "stone #cdc6b6", JOINT = "stone #b0a899", WALL = "ashlar #c9b9a1", CAP = "stone #ddd2be", CURB = "stone #d3ccbd", GRANITE = "paint #d3cdc4", IRON = "metal #3a3835", HEDGE = "paint #3f5f33", SOIL = "dull #5b4534", GREENS = ["paint #4b6d38", "paint #5b7d3e", "paint #3d5f34", "paint #6d8a4a"], SAGE = "paint #8b9a7b", PURPLE = "paint #7e6aa8";
const PANSY = ["paint #a3305e", "paint #7d6fd0", "paint #c95a8c", "paint #f3e9ee"], BRIGHT = ["paint #d8434a", "paint #f3b73c", "paint #f6efe2"], COOL = ["paint #8f86dc", "paint #f4eff6", "paint #b23c69"];
const stripes = (x, y) => (floor((x * 0.986 + y * 0.165 + 300) / 2.4) % 2 ? LAWN : LAWN2);

/** Whether a spot is closer than `d` meters to an outline, and whether it lies at least that far inside one. */
const near = (p, r, d) => r.some((a, i) => { const b = r[(i + 1) % r.length], q = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / q)); return hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]) < d; });
const deepIn = (p, r, d) => inside(p, r) && !near(p, r, d);

// ---- The high terrace ----

// Lawn from wall to wall, except where the building stands and before the porch.
const HOUSE = B([[-14.5, -25.6], [-9.4, -25.6], [-9.4, -27.6], [-3.8, -27.6], [-3.8, -29], [3.8, -29], [3.8, -27.6], [9.4, -27.6], [9.4, -25.6], [14.5, -25.6], [14.5, 14], [13.1, 14], [13.1, 17.4], [6.6, 17.4], [6.6, 29.6], [-6.6, 29.6], [-6.6, 17.4], [-14.5, 17.4]]);
k.area((x, y) => (deepIn([x, y], HOUSE, 2) ? null : stripes(x, y)), TERRACE, 0, { level: high, cell: 2.4 });
const up = { level: high }; const walk = (list, w, o) => k.walk(list, w, { m: PAVE, joint: JOINT, h: 0.07, ...up, ...o });
// The paving before the porch, around the pool, and under the porch.
k.area(PAVE, B([[14.9, -17], [30, -18.6], [34, -18.6], [34, -4.2], [30, -4.2], [14.9, -7.4]]), 0.06, { ...up, cell: 2.4 });
for (let u = 16.5; u < 30; u += 2.4) { const [a, b] = B([[u, -16.6], [u, -7.8]]); k.path(JOINT, [a, b], 0.04, 0, { across: 1 }); }
// Walks around the building, read from the aerial photo.
const node = (x, y, r = 2.7, tree = true) => { const ring = gon(x, y, r, 4, 45 + TURN); k.area(PAVE, ring, 0.075, up); const q = gon(x, y, r * 0.52, 4, 45 + TURN); k.hold([...q], Z(PAVING + 0.42), { m: WALL, cap: CAP, thick: 0.28, every: 9, deep: 0.3, closed: true }); k.cover(q.map(([a, b]) => [x + (a - x) * 0.86, y + (b - y) * 0.86]), { m: GREENS, step: 0.55, high: 0.5, level: () => Z(PAVING + 0.25) }); if (tree) k.small(x, y, 2.9, 1.3, "paint #6f8a4c", { z: Z(PAVING + 0.3) }); };
walk(smooth([[20.8, -3.8], [20.9, 2], [21.2, 12], [20.4, 20], [19.6, 25.5]], 3), 1.9); walk([[17.2, 26.7], [7.4, 26]], 1.9); walk(smooth([[7, 25.2], [6.8, 33], [7, 38.4], [3, 41.4], [-6, 41.8], [-17, 39.6], [-23.6, 36.4], [-25, 32], [-25.2, 24]], 3), 1.9); walk([[-22, 20.8], [-28.6, 20.2]], 1.9);
walk(smooth([[-31.2, 16.4], [-29.8, 8], [-28.4, -2], [-26.6, -12], [-25.2, -22], [-24.2, -34]], 3), 1.9); walk(smooth([[-19.2, -36.8], [-12, -35.8], [-3.2, -34.6]], 3), 1.9); walk([[5.6, -32.6], [12, -31.2], [24.6, -30.6]], 1.9); walk(smooth([[27.6, -31.8], [28.6, -26], [27.4, -21], [25.2, -17.4]], 2), 1.9);
node(19.4, 27.3); node(-31.2, 19.4); node(-22.2, -37.4); node(27.4, -33.8, 2.4);
k.area(PAVE, [[-3.4, -30.6], [6.2, -29.4], [6.8, -36.4], [-3.4, -37.6]], 0.08, { ...up, cell: 2.4 }); for (const [x, y, t] of [[-1.6, -35.6, TURN], [4.6, -34.6, TURN]]) k.bench(x, y, t, { wood: "stone #d8d0c0", iron: "stone #c4bba9" });

// Beds of flowers under the windows, with low shrubs between them. Each lies along a wall of the building.
const bed = (u0, v0, u1, v1, colors) => { const r = B([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); if (colors) k.flowers(r, { colors, level: high, edge: CURB, step: 0.46, band: 0.75, soil: SOIL }); else k.cover(r, { m: [...GREENS, SAGE], step: 0.85, high: 0.65, level: high, edge: CURB, soil: SOIL }); };
bed(-3.4, -31.4, 3.4, -29.7, PANSY); for (const s of [-1, 1]) { const f = (a, b, c, d, e) => (s > 0 ? bed(a, b, c, d, e) : bed(-c, b, -a, d, e)); f(4.4, -30, 9.4, -28.4, null); f(10.3, -28.2, 14.6, -26.3, s > 0 ? BRIGHT : COOL); }
for (const [a, b, c] of [[-25.6, -21.2, null], [-20.9, -17.4, BRIGHT], [-6.9, -3.6, COOL], [-3.3, 2, null], [2.3, 5.6, PANSY], [5.9, 13.8, null]]) bed(15.3, a, 17, b, c);
for (const [a, b, c] of [[-25.6, -21.2, null], [-20.9, -17.2, PANSY], [-16.9, -14.4, null], [-14.1, -10.4, BRIGHT], [-10.1, -7.6, null], [-7.3, -3.6, COOL], [-3.3, 2, null], [2.2, 5.7, PANSY], [6, 17.4, null]]) bed(-17, a, -15.3, b, c);
bed(8.8, 18.2, 12.4, 19.8, PANSY); bed(-14.4, 18.2, -8, 19.8, COOL); bed(7.5, 20.4, 9, 25.8, BRIGHT); bed(-9, 20.4, -7.5, 25.8, BRIGHT); bed(-6.6, 30.4, 6.6, 32, null);
// Beds on both sides of the pool, and clipped cones beside the porch.
for (const [a, b, c] of [[-22.6, -19.4, PANSY], [-3.4, 0, PANSY]]) k.flowers(B([[23.6, a], [32, a], [32, b], [23.6, b]]), { colors: c, level: high, edge: CURB, step: 0.5, band: 0.8 });
for (const [u, v] of [[18.2, -18], [18.2, -6.6], [15.9, 14.8], [-15.9, 18.4], [-10.6, -29.2], [10.6, -29.2]]) { const [x, y] = turn([u, v]); k.cone(x, y, 0.55, 2.5, "paint #37583a", { z: Z(PAVING), column: true }); }
// Loose planting between the lawn and the walls.
const PORCH = B([[20, -24.5], [38, -24.5], [38, 2], [20, 2]]), YARD = B([[-1, -46], [16, -46], [16, -36], [-1, -36]]);
for (let i = 0; i < 1500; i++) { const p = [-38 + roll(i) * 76, -47 + roll(i + 0.5) * 96]; if (!inside(p, TERRACE) || !near(p, TERRACE, 3.3) || near(p, TERRACE, 0.8) || inside(p, PORCH) || inside(p, YARD)) continue; const t = roll(i * 3); k.bush(...p, 0.42 + 0.3 * roll(i * 7), 0.5 + 0.6 * roll(i * 5), t < 0.08 ? PURPLE : t < 0.16 ? "paint #b94d57" : t < 0.28 ? SAGE : GREENS[floor(roll(i * 11) * 4)], { z: Z(PAVING) }); }

// The walls that hold the terrace, with a hedge along the ones to the east and south.
const cut = (a, b) => TERRACE.slice(a, b + 1), wall = (list, top = PAVING + 0.4, o) => k.hold(list, Z(top), { m: WALL, cap: CAP, joint: "stone #a99a84", every: 3.4, thick: 0.45, deep: 1.2, foot: (x, y) => mid(x, y), ...o });
wall([...cut(21, TERRACE.length - 1), TERRACE[0], ...cut(1, 9)]); wall(cut(12, 16));
const north = smooth(cut(22, 28), 2.5), hedge = (l, o) => k.leafy(l, { m: HEDGE, wide: 0.8, high: 0.75, level: high, ...o }); hedge(north.map(([x, y]) => [x - 0.9, y - 0.5])); hedge([[11.6, -38], [27.2, -35.4], [31.8, -36.2]]); hedge(cut(3, 5).map(([x, y]) => [x + 0.9, y]));
// A second, lower wall stands before it to the east, with plants between the two.
const outer = smooth([[31.6, 14.6], [31.4, 20], [30.8, 28], [29.2, 35], [25.6, 41.6]], 3), half = 0.75; k.hold(outer, (x, y) => max(mid(x, y) + 0.3, Z(half)), { m: WALL, cap: CAP, joint: "stone #a99a84", every: 3.4, thick: 0.42, foot: (x, y) => mid(x, y) }); k.leafy(outer.map(([x, y]) => [x - 0.9, y]), { m: HEDGE, wide: 0.8, high: 0.7, level: () => Z(half - 0.1) }); for (const [x, y] of k.spots(outer, 1.5)) k.bush(x - 2, y, 0.6, 0.8, GREENS[floor(roll(x + y) * 4)], { z: Z(half - 0.3) });
k.area(SOIL, [...outer, ...[...cut(22, 26)].reverse()], 0, { level: () => Z(half - 0.12), cell: 2.4 });

// ---- The pool, the waterfall and the court below ----

const WATER = "paint #3fa09e", FOAM = "lamp #eef6f4", TOP = PAVING, LOWER = 0.28, MID0 = -11.4;
// A small round basin before the porch, and a channel that leads to the pool.
{ const [x, y] = turn([26.2, MID0]), z = Z(TOP); k.lathe(CAP, x, y, [[1.25, z - 0.1], [1.25, z + 0.34], [1.3, z + 0.36], [1.3, z + 0.44], [1, z + 0.44], [1, z + 0.2]], 28, { cap: false }); k.lathe(WATER, x, y, [[1.02, z + 0.3], [0.4, z + 0.31]], 24); k.lathe(FOAM, x, y, [[0.1, z + 0.3], [0.13, z + 0.7], [0.03, z + 1.1]], 7);
  for (const s of [-1, 1]) k.hold(B([[27.3, MID0 + s * 0.42], [30.6, MID0 + s * 0.42]]), Z(TOP + 0.16), { m: CAP, cap: CAP, thick: 0.22, every: 9, deep: 0.2 }); k.area(WATER, B([[27.2, MID0 - 0.34], [30.7, MID0 - 0.34], [30.7, MID0 + 0.34], [27.2, MID0 + 0.34]]), 0.085, up); }
// The pool lies behind the first step, with a low rim on three sides.
k.area(WATER, B([[30.6, MID0 - 5], [34.2, MID0 - 5.2], [34.2, MID0 + 5.2], [30.6, MID0 + 5]]), 0.12, { ...up, cell: 1.8 }); k.hold(B([[34, MID0 - 5.4], [30.4, MID0 - 5.2], [30.4, MID0 + 5.2], [34, MID0 + 5.4]]), Z(TOP + 0.32), { m: GRANITE, cap: CAP, thick: 0.36, every: 3, deep: 0.3 });
// Twenty-two steps of granite, wider toward the bottom, with a sheet of water over each edge.
{ const N = 22, u0 = 34.2, u1 = 38.2, wide = (t) => 4.75 + t * 1.15, z = (i) => Z(TOP + 0.12 - ((TOP + 0.12 - LOWER - 0.1) * i) / N), U = (t) => u0 + (u1 - u0) * t, P = (u, v, h) => [...turn([u, v]), h];
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, w = wide(b), zz = z(i), next = z(i + 1); k.quad("stone #b9aa92", P(U(a), MID0 - w, zz), P(U(b), MID0 - w, zz), P(U(b), MID0 + w, zz), P(U(a), MID0 + w, zz)); k.quad("stone #8d7f6a", P(U(b), MID0 - w, next - 0.02), P(U(b), MID0 + w, next - 0.02), P(U(b), MID0 + w, zz), P(U(b), MID0 - w, zz));
    for (let j = 0; j < 44; j++) { const v = MID0 - w + 0.1 + ((2 * w - 0.2) * (j + 0.2 + 0.6 * roll(j * 3.7))) / 44, r = 0.012 + 0.022 * roll(i * 3 + j * 7), o = U(b) + 0.02; if (roll(i * 11 + j * 3) < 0.8) k.quad(roll(j + i) < 0.15 ? FOAM : roll(j * 5 + i) < 0.5 ? "paint #b7c3bb" : "paint #a9b7ae", P(o, v - r, next), P(o, v + r, next), P(o, v + r, zz + 0.01), P(o, v - r, zz + 0.01)); } }
  k.area(WATER, B([[u1, MID0 - 5.9], [u1 + 1.5, MID0 - 5.9], [u1 + 1.5, MID0 + 5.9], [u1, MID0 + 5.9]]), 0, { level: () => Z(LOWER + 0.14), cell: 1.8 }); k.hold(B([[u1 - 0.1, MID0 - 6.1], [u1 + 1.7, MID0 - 6.1], [u1 + 1.7, MID0 + 6.1], [u1 - 0.1, MID0 + 6.1]]), Z(LOWER + 0.4), { m: GRANITE, cap: CAP, thick: 0.34, every: 3, deep: 0.4, foot: () => Z(LOWER) });
  // Tall walls curve away on both sides of the water, and their upper edge falls with the steps.
  for (const s of [-1, 1]) { const line = smooth([[33.8, 5.2], [36.4, 5.75], [38.1, 6.5], [38, 8.4], [36.6, 10.4], [34.4, 11.8]].map(([u, v]) => [u, MID0 + s * v]), 0.7), l = B(s > 0 ? line : line); k.hold(l, Z(TOP + 0.62), { m: WALL, cap: CAP, joint: "stone #a99a84", every: 1.6, thick: 0.5, deep: 0.4, foot: () => Z(LOWER) }); k.area(SOIL, B([[33.4, 5.6], [36.2, 6.2], [37.6, 6.9], [37.5, 8.3], [36.2, 10.1], [34, 11.4], [32.8, 9]].map(([u, v]) => [u, MID0 + s * v])), 0, { level: () => Z(TOP + 0.3), cell: 1.5 }); for (let i = 0; i < 16; i++) { const [x, y] = turn([33.6 + roll(i * 3) * 3.4, MID0 + s * (6.8 + roll(i * 7) * 3.4)]); k.bush(x, y, 0.45, 0.55, i % 4 ? GREENS[i % 3] : "paint #b23c69", { z: Z(TOP + 0.3) }); } } }
// The court: squares of two colors of paving, with trees in round pots.
const COURT_RING = B([[36, -21.6], [47.6, -21], [50.2, -16], [50.6, -11.4], [50.2, -6.6], [48, -1.4], [40, 0.6], [35.6, -1.4]]), court = () => Z(LOWER);
k.area((x, y) => { const u = (x * 0.986 + y * 0.165) / 2.4, v = (-x * 0.165 + y * 0.986) / 2.4; return (floor(u) + floor(v)) % 2 ? COURT : COURT2; }, COURT_RING, 0, { level: court, cell: 1.2 });
for (const v of [-15.4, -7.4]) { const [x, y] = turn([45.4, v]); k.lathe(CAP, x, y, [[0.7, Z(LOWER)], [0.95, Z(LOWER + 0.75)], [1, Z(LOWER + 0.8)], [0.86, Z(LOWER + 0.8)], [0.82, Z(LOWER + 0.68)]], 22, { cap: false }); k.lathe(SOIL, x, y, [[0.84, Z(LOWER + 0.7)], [0.1, Z(LOWER + 0.72)]], 16); k.small(x, y, 3.1, 1.4, "paint #66824a", { z: Z(LOWER + 0.7) }); }
// Low walls around the court, broken where broad steps go down to the drive.
const rim = [[36, -21.6], [47.6, -21], [50.2, -16.6]], rimN = [[50.2, -6.2], [48, -1.4], [40, 0.6]]; for (const l of [rim, rimN]) k.hold(B(l), Z(LOWER + 0.55), { m: WALL, cap: CAP, thick: 0.42, every: 2.6, deep: 0.5, foot: (x, y) => mid(x, y) });
{ const a = turn([50.3, MID0]), b = turn([52.2, MID0]); k.stairs(a, b, 9.6, { m: PAVE, from: Z(LOWER) + 0.01, to: mid(...turn([53, MID0])) + 0.1 }); for (const v of [-16.1, -11.4, -6.7]) { const [p, q] = B([[50.3, v], [52.2, v]]), h = mid(...q) + 0.1; k.bar(IRON, [...p, Z(LOWER) + 0.9], [...q, h + 0.9], 0.055); for (const [r, y] of [[p, Z(LOWER)], [q, h]]) k.bar(IRON, [...r, y], [...r, y + 0.9], 0.055); } }
// Curved stairs climb from the court to the terrace, on both sides of the water.
for (const s of [-1, 1]) {
  const line = s > 0 ? [[45.6, -0.6], [42.6, 2.2], [38.4, 4], [33.6, 4.6]] : [[45, -21.6], [42, -24.4], [38.6, -26.2], [34.2, -26.8]], p = B(line), hs = [LOWER, LOWER + 0.82, LOWER + 1.6, TOP + 0.05].map(Z); for (let i = 0; i < 3; i++) k.stairs(p[i], p[i + 1], 2.7, { m: PAVE, from: hs[i], to: hs[i + 1], rail: IRON });
  for (const e of [-1, 1]) { const [l, r] = k.ribbon(p, 3.3), side = e > 0 ? l : r; k.hold(side, (x, y) => { const d = p.reduce((b, q, i) => { const h = hypot(q[0] - x, q[1] - y); return h < b[0] ? [h, hs[i]] : b; }, [1e9, 0]); return d[1] + 0.3; }, { m: WALL, cap: CAP, thick: 0.34, every: 5, deep: 0.8, foot: (x, y) => min(mid(x, y), Z(LOWER)) }); }
  k.area(PAVE, B(s > 0 ? [[29, 3], [33.8, 3.1], [33.8, 6.1], [24.2, 6.4], [23.6, 4.6]] : [[28.4, -28.2], [34.2, -28.2], [34.2, -25.4], [28.4, -25.2]]), 0.075, up);
}

// ---- The drive, the round island and the upper parking ----

const DRIVE = [[-41, -57.2], [-24, -55.6], [-9.6, -52.4], [10.4, -49.6], [11.2, -43.4], [33.2, -40.6], [38.4, -41], [43.6, -36.4], [48.6, -28.4], [50.8, -20], [53.2, -12], [53, -3.4], [50.8, 4], [47.6, 12.4], [46.6, 20.6], [41.6, 25], [36.4, 30], [33, 35], [34, 42], [37.6, 48.6], [44, 53], [52, 53], [58.6, 56], [64, 60.6], [72, 64.2], [80, 65], [89, 63], [98, 56.4], [104.4, 47.6], [110, 40.4], [105, 36], [100.4, 40], [96.4, 47.6], [90, 55], [82, 58.6], [73.6, 57.2], [66.4, 51.4], [69.8, 47], [73.4, 40], [73, 31], [69.2, 24.4], [69.6, 14.6], [69.6, 5], [68.2, -6], [70, -16], [71.6, -27], [69, -37], [64, -45.4], [58, -52.4], [52, -58.4], [40, -58], [24, -59.6], [0, -62.4], [-23, -64.2], [-38.4, -65]], ISLAND = [53.6, 35.4, 7.6];
k.area((x, y) => (inside([x, y], TERRACE) && !near([x, y], TERRACE, 2) || hypot(x - ISLAND[0], y - ISLAND[1]) < ISLAND[2] - 2.4 ? null : ROADWAY), DRIVE, 0.07, { level: mid, cell: 2.4 }); k.curb([...DRIVE, DRIVE[0]].filter((p) => p[0] > -36), { m: CURB, h: 0.2, level: mid });
{ const [x, y, r] = ISLAND, ring = (q) => gon(x, y, q, 40); k.curb([...ring(r), ring(r)[0]], { m: CURB, h: 0.24, level: mid }); k.area(SOIL, ring(r - 0.2), 0.12, { level: mid, cell: 2.4 }); for (const [q, n, c, h] of [[6.7, 46, "paint #c14257", 0.4], [5.8, 38, "paint #f2c24a", 0.4], [4.8, 26, HEDGE, 0.8], [3.4, 13, SAGE, 0.9], [1.8, 7, "paint #6f8a4c", 1.2]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.bush(x + q * cos(a), y + q * sin(a), h * 0.78, h, c, { z: mid(x + q * cos(a), y + q * sin(a)) + 0.1, sides: 7, rings: 3 }); } k.small(x, y, 3.4, 1.8, "paint #59773f", { z: mid(x, y) }); }
// Paving in squares where people cross to the court, with two square planters.
{ const r = B([[52.4, -17.2], [59, -17.2], [59, -5.4], [52.4, -5.4]]); k.area((x, y) => ((floor((x * 0.986 + y * 0.165) / 2.2) + floor((-x * 0.165 + y * 0.986) / 2.2)) % 2 ? COURT : COURT2), r, 0.1, { level: mid, cell: 1.2 }); for (const v of [-17.6, -5]) { const [x, y] = turn([55, v]), z = mid(x, y), q = rect(x, y, 3.6, 2.4, TURN); k.hold(q, z + 0.55, { m: WALL, cap: CAP, thick: 0.3, every: 9, deep: 0.4, closed: true }); k.flowers(rect(x, y, 3.1, 1.9, TURN), { colors: BRIGHT, level: () => z + 0.3, edge: null, step: 0.42 }); } }
// Parking spaces along the inner curve, the south side, and the outer edge.
const cars = (line, o, s) => k.bays(line, o, { full: 0.42, seed: s, h: 0.1, deep: 5.2, step: 2.8 }), kg = k.ground; void kg;
cars([[12.6, -48.6], [33, -45.6]], 0.05, 1); cars(smooth([[43.4, -44], [50, -36], [54.6, -28], [56.4, -20.4]], 3), 0.05, 2); cars(smooth([[56.9, 1.6], [55.6, 6], [53.2, 12.6]], 3), 0.05, 3); cars(smooth([[60.4, 13.8], [63.6, 5], [63, -6], [64.6, -16], [66, -27], [63.8, -35], [59.4, -42.6]], 3), 0.05, 4);

// ---- The lower parking ----

const LOT = [[108.4, 33.6], [98.6, 32.6], [92, 27.4], [85.4, 23.4], [84.2, 16.4], [87.4, 9], [88.4, 0], [86.6, -10], [82, -17.6], [84.2, -24], [84.6, -40], [84.6, -47], [78.6, -56], [71, -63.6], [66, -67.6], [54, -70], [40.4, -72], [34, -76.4], [31.4, -82], [34.6, -89], [44.4, -90.6], [52.6, -86.6], [58.2, -80.4], [66, -76.6], [78, -78], [86, -73.6], [92, -64.4], [98, -53], [99.6, -40], [98, -20], [101, -4], [102, 9], [105, 17.6], [112, 22.4], [119.6, 29.6], [118.6, 40], [112.4, 38.4]];
k.area(ROADWAY, LOT, 0.07, { level: low, cell: 2.6 }); k.curb([...LOT.slice(0, -2)], { m: CURB, h: 0.2, level: low }); cars(smooth([[92.8, -58], [92.6, -40], [91.8, -22], [94.4, -6], [95.6, 8]], 3), -0.05, 5); cars(smooth([[90.4, 20.8], [96.4, 26.6], [104, 29]], 3), 0.05, 6);
{ const [x, y] = [42.4, -81], ring = gon(x, y, 5, 28); k.curb([...ring, ring[0]], { m: CURB, h: 0.24, level: low }); k.area(SOIL, ring, 0.13, { level: low, cell: 2.4 }); for (let i = 0; i < 34; i++) { const a = roll(i) * TAU, r = 4.4 * Math.sqrt(roll(i * 3)); k.bush(x + r * cos(a), y + r * sin(a), 0.6, 0.7, i % 5 ? GREENS[i % 4] : SAGE, { z: low(x, y) }); } }
{ const [x, y] = [93, -27.4]; k.slab(CURB, x, y, 4.6, 1.8, 0, 0.26, 0); for (let i = 0; i < 6; i++) k.bush(x - 1.9 + i * 0.76, y, 0.45, 0.6, SAGE, { z: low(x, y) + 0.2 }); }

// ---- The planted slopes between the levels ----

// Where the ground is neither paved nor inside the terrace, it is dry grass and soil with shrubs, as in the aerial photo.
const STEPS = B([[48, -19.5], [56, -19.5], [56, -3.5], [48, -3.5]]), paved = (p) => inside(p, DRIVE) || inside(p, LOT) || inside(p, COURT_RING) || inside(p, TERRACE);
// It runs on under the paving, so that no gap shows at an edge.
const blot = (x, y) => sin(x * 0.21 + 1.3 * sin(y * 0.17)) + sin(y * 0.26 + sin(x * 0.11) * 2);
k.area((x, y) => (deepIn([x, y], TERRACE, 2) || deepIn([x, y], DRIVE, 3) || deepIn([x, y], COURT_RING, 3) ? null : blot(x, y) > 0.7 ? "dull #6f8049" : LAWN2), MIDDLE, 0.03, { level: mid, cell: 2.2 }); k.area((x, y) => (deepIn([x, y], MIDDLE, 3) || deepIn([x, y], LOT, 3) ? null : blot(x, y) > 0.2 ? DRY : "dull #857f57"), SITE, 0.03, { level: low, cell: 2.6 });
for (let i = 0; i < 1300; i++) { const p = [-42 + roll(i * 1.7) * 164, -92 + roll(i * 2.9 + 0.3) * 158]; if (!inside(p, SITE) || paved(p) || near(p, DRIVE, 1) || near(p, LOT, 1) || near(p, TERRACE, 1) || near(p, SITE, 2) || near(p, MIDDLE, 0.8) || inside(p, PORCH) || inside(p, STEPS)) continue; const t = roll(i * 3.3); if (p[0] > 101 && t < 0.4) continue; k.bush(...p, 0.45 + 0.4 * roll(i * 7), 0.45 + 0.75 * roll(i * 5), t < 0.1 ? PURPLE : t < 0.4 ? SAGE : GREENS[floor(roll(i * 11) * 4)], { sides: 7, rings: 3 }); }
// The walls between the middle level and the lower parking.
k.hold(MIDDLE.slice(6, 27), (x, y) => mid(x, y) + 0.45, { m: WALL, cap: CAP, joint: "stone #a99a84", every: 3.6, thick: 0.45, deep: 1.2, foot: low });

// ---- The service house in the south wall ----

{ const [cx, cy] = turn([5.6, -42]), w = 13.6, d = 6.8, r = rect(cx, cy, w, d, TURN), top = 6.5, bottom = mid(0, -50) - 1; k.prism(GRANITE, r, bottom, Z(top - 0.5)); k.molding("paint #e2ddd6", r, [[0, Z(top - 0.75)], [0.08, Z(top - 0.7)], [0.1, Z(top - 0.4)], [0.28, Z(top - 0.12)], [0.28, Z(top)], [-0.3, Z(top)]]); k.flat("stone #c9cec9", k.inset(r, 0.3), Z(top - 0.2));
  const f = k.wall(GRANITE, r[0], r[1], 0, 1), z = mid(0, -50) + 0.1; for (const u of [3.2, 8.6]) { f.block("paint #cfcabf", u - 1.7, u + 1.7, z, z + 3, 0.06); for (let i = 1; i < 5; i++) f.block("paint #aaa598", u - 1.6, u + 1.6, z + i * 0.6 - 0.02, z + i * 0.6 + 0.02, 0.08); } f.block("metal #7d776c", 11.4, 12.4, z, z + 2.2, 0.06); }

// ---- The fence, lamps and benches ----

k.fence([[-32.6, -46], [-35.6, -26], [-38.4, -8], [-39.4, 10], [-40.8, 31], [-31.6, 45.6], [-12, 50.2], [18, 54.4], [40, 58]], { high: 1.7, stone: WALL, iron: IRON, every: 9, bars: 0.32, wall: 0.3, postHigh: 1.95, postWide: 0.5 });
const lampOn = (x, y, z, tall = 3) => { k.lathe(IRON, x, y, [[0.17, z], [0.17, z + 0.12], [0.07, z + 0.3], [0.055, z + tall - 0.4]], 8, { cap: false }); k.lathe("lamp #fff0d2", x, y, [[0.1, z + tall - 0.42], [0.2, z + tall - 0.3], [0.2, z + tall - 0.02], [0.1, z + tall + 0.02]], 10); k.lathe(IRON, x, y, [[0.24, z + tall + 0.01], [0.1, z + tall + 0.14], [0.01, z + tall + 0.2]], 10); };
for (const [x, y] of [[22.8, 6], [22.6, 18], [9, 33], [-3, 43.4], [-26.8, 30], [-31.2, 6], [-28.6, -8], [-26.6, -26], [-10, -37], [15, -29.4], [29.8, -22.6]]) lampOn(x, y, Z(PAVING)); for (const v of [-19.9, -2.9]) lampOn(...turn([48, v]), Z(LOWER));
for (const [x, y] of [[44.6, 15], [35, 45], [68, 62.4], [71.4, 10], [72.6, -20], [66, -46], [30, -61], [86, 13.8], [86.2, -30], [101.4, -30], [103.6, 5]]) k.mast(x, y, 90 * roll(x), { tall: 6 });
for (const [x, y, t] of [[19.2, 8, 90], [19, 16, 90], [-29.6, 10, 98], [-26.8, -16, 98], [-22, 22.6, 5], [22.4, 29.4, 100]]) k.bench(x, y, t, { wood: "stone #d8d0c0", iron: "stone #c4bba9" });
// Small lights in the ground aim at the walls.
for (const [u, v] of [[18.6, -23], [18.6, -1], [18.6, 9], [-18.8, -20], [-18.8, -8], [-18.8, 4], [-2.4, -32.4], [2.4, -32.4], [11.4, 23]]) { const [x, y] = turn([u, v]); k.box("metal #8d8d88", x, y, 0.22, 0.22, Z(PAVING), Z(PAVING + 0.32), TURN); k.box("lamp #fff4de", x, y, 0.16, 0.16, Z(PAVING + 0.32), Z(PAVING + 0.36), TURN); }

void abs; void atan2; k.save(out);
