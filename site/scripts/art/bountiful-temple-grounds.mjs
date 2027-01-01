// The grounds of the Bountiful Utah Temple on their hillside: white terrace walls, the garage court below, the west overlook, the plaza with its round pool to the east, planted steps, walks, lawns and the green fence with its circles.
// Terraces, walls and levels follow the public domain USGS 3DEP laser scan of 2013. Walks, beds, plaza and pool follow OpenStreetMap and the public domain USDA NAIP aerial photo of 2024. Railings, fence, walls and planting follow openly licensed photos listed in SOURCES.md.
// Typical, not recorded: which plant stands where, the benches, and the lamps on the plaza. The pool is a plain round basin on purpose, because the plaza is new.
//   node site/scripts/art/bountiful-temple-grounds.mjs OUT.glb   after bountiful-ground.mjs
import { AT, C } from "./bountiful.mjs";
import { fence, GREEN, HEDGE, LEAF, park, railing } from "./bountiful-parts.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-temple-grounds.mjs OUT.glb");
const k = park(AT), g = k.ground, Z = k.level, WALK = "stone #d8cbb7", PALE = "stone #dcd9d0", PANEL = "paint #e6e3da", CAP = "stone #f1eee6", CURB = "stone #cfc9bd", SOIL = "dull #6b5140", MAPLE = "planting #7c3a34", BERRY = "planting #6b3440", PINK = ["planting #b8486a", "planting #c9708a", "planting #a63a58"], GOLD = "planting #9a8a3c", STEP = "stone #dedad0";
const flat = (v) => () => Z(v), hold = (p, top, o) => k.hold(p, typeof top === "function" ? top : Z(top), { m: PANEL, cap: CAP, joint: "stone #d0ccc1", cell: 2.5, ...o }), area = (m, r, h, o = {}) => k.area(m, r, h, { cell: 2.5, ...o }), arc = (r, a, b, c, step = 5) => { const n = max(1, ceil(abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [c[0] + r * cos(t), c[1] + r * sin(t)]; }); };
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Shrubs in a bed at one level or on the land: `mix` is a list of colors, `every` how far apart they stand. */
function bed(ring, { v, mix = LEAF, every = 1.15, r = 0.62, high = 0.55, soil = SOIL, edge, h = 0.1, seed = 1, clear = 0.45 } = {}) {
  const level = v === undefined ? undefined : flat(v), z = (x, y) => (level ? level() : g(x, y)) + h; if (soil) area(soil, ring, h, { level }); if (edge) k.curb([...ring, ring[0]], { m: edge, h: h + 0.1, level });
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = seed * 7; for (let x = min(...xs) + every / 2; x < max(...xs); x += every) for (let y = min(...ys) + every * (0.3 + 0.5 * roll(i)); y < max(...ys); y += every) { i++; const p = [x + (roll(i * 1.7) - 0.5) * 0.5, y + (roll(i * 2.9) - 0.5) * 0.5]; if (!inside(p, ring) || k.edge(p, ring) < clear) continue; k.bush(...p, r * (0.75 + 0.5 * roll(i * 3.1)), high * (0.7 + 0.6 * roll(i * 4.3)), mix[floor(roll(i * 5.7) * mix.length)], { z: z(...p) - 0.03, sides: 7, rings: 3 }); }
}

// ---- What is paved, so no grass grows through it ----

const RIM = arc(33.3, 118, 232, C);
const LOT = [[84.2, -28], [42.8, -58.3], [26.2, -62.6], [-29.5, -60.8], [-38.8, -58.9], [-48.3, -54.7], [-55.3, -47.1], [-60.3, -40.6], [-63.6, -34.6], [-64.6, -28.7], [-64.8, -22.9], [-62.4, 14], [-60.4, 45.6], [-57.9, 50], [-57.2, 59.5], [-53.8, 68], [-45, 85.5], [-34, 104.5], [-24, 109], ...RIM, [-17.5, 45.2], [-28.6, 34.6], [-39, 36.4], [-45.4, 36.4], [-45.4, 28], [-41.2, 28], [-41.2, 9], [-47.2, 9], [-47.2, -8.6], [-40, -8.6], [-40, -34], [-45, -34], [-45, -46], [-19, -46], [-19, -39.2], [-9.6, -39.2], [-9.6, -43.4], [7.2, -43.4], [7.2, -39.2], [34.6, -39.2], [34.6, -16.6], [32, -13.5], [32, 41.4], [34.8, 84], [30.6, 98.5], [45, 97.2], [61.8, 96.8], [59, 53.8], [59.6, 41.9], [59.8, 38.3], [60.5, 24.2], [69.9, -0.4]];
const EASTWALK = [[33.2, 12], [33.2, 41.5], [33.4, 62], [33.2, 72], [32.4, 80], [30.8, 87], [28.2, 93.5], [26, 98]], GATEWALK = [[33, 41.8], [60.4, 41.9]], SIGN = [73.6, -23.6], COURTYARD = [[-59.4, 50.4], [-51, 50.2], [-46.6, 49.2], [-43.6, 46.4], [-42.2, 42.6], [-41.8, 36.6], [-29.6, 36.6], [-28.9, 41], [-29.2, 47], [-31, 51.4], [-34.6, 54.8], [-39.4, 57], [-48, 58.6], [-59, 60]];
const PLAZA = [[32, -11], [35.6, -11], [35.6, -10], [56.6, -10], [57.2, -7.4], [57.9, -3.4], [60.2, -3.2], [60.2, 3.2], [57.9, 3.4], [57.2, 8.8], [55.6, 11.6], [32, 11.6]], ARCWALL = [[56.6, 14.2], [60, 11.4], [62.4, 8], [63.9, 4], [64.4, 0], [63.9, -4], [62.4, -8], [60, -11.4], [57, -14]], paved = [k.strip(EASTWALK, 3.4), k.strip(GATEWALK, 2.8), COURTYARD, [...PLAZA], [...ARCWALL, [57.4, 0]], rect(...SIGN, 6.6, 9.6), k.strip([[-59, 50.2], [-51, 49.6], [-46, 48.4], [-42.4, 45], [-41.4, 40]], 2.2)];
const TONES = ["lawn #5f8442", "lawn #64894a", "lawn #587d3e"];
k.area((x, y) => (paved.some((r) => inside([x, y], r) && k.edge([x, y], r) > 0.35) ? null : TONES[(floor((x + 400) / 5) + floor((y + 400) / 5)) % 3]), LOT, 0.07, { cell: 1.25 });

// ---- Around the temple: the walk, its beds, and the terrace walls ----

const WEST = [[-20.2, 43.4], [-25.6, 38.2], [-29.6, 34.2], [-31.2, 31.6], [-31.2, 13.4], [-28, 12.2], [-28, -12.4], [-29.4, -13.6], [-29.4, -35]], SOUTH = [[-30.5, -35], [-9, -35], [-9, -35.4], [7, -35.4], [7, -35], [19, -35], [19, -36.6], [31.2, -36.6]];
const terrace = [[-41.1, 27.4], [-41.1, 9], [-41.1, -8.4], [-39.4, -8.4], [-39.4, -38.6], [-9.6, -38.6], [-9.6, -43], [7.2, -43], [7.2, -38.6], [34.2, -38.6], [34.2, -34.8], [23.4, -34.8], [23.4, -31.6], [-24, -31.6], [-24, 34], [-15.6, 34], [-15.6, 39.4], [-19, 46], [-28.2, 40.2], [-29.4, 36.4], [-41.1, 36.4]];
// The lawn on the terrace, where nothing else lies on it.
const inWalk = [k.strip(WEST, 3), k.strip(SOUTH, 2.9), box(-42, -29.6, -2.4, 3.6), box(-41.1, -32.4, 27.4, 36.4), box(-33.8, -32.4, 12, 27.4)], BEDS = [];
/** A bed on the terrace. It also keeps the lawn away. */
const plot = (ring, o) => { BEDS.push(ring); return [ring, o]; };
const list = [
  // West of the walk, along the wall, and two groups of trees beside the overlook.
  plot(box(-33.6, -32.6, 12.4, 27), { mix: [...LEAF, GOLD, BERRY], every: 1 }), plot(box(-40.6, -39.6, 9.6, 27), { every: 1, high: 0.8, mix: [HEDGE] }), plot([[-40.4, 3.8], [-29.6, 3.8], [-29.6, 11.4], [-32.8, 12], [-40.4, 12]], { mix: [...LEAF, BERRY], high: 0.45 }), plot([[-39, -11.8], [-30.4, -11.8], [-29.6, -2.6], [-39, -2.6]], { mix: [...LEAF, BERRY], high: 0.45 }), plot(box(-38.9, -37.6, -34, -12), { every: 1, high: 0.8, mix: [HEDGE] }), plot(box(-35.4, -34, -33, -13.4), { mix: [...LEAF, BERRY], every: 1 }),
  // Against the temple's west side, between its bays.
  plot(box(-29.4, -23.8, 13.8, 20.4), { mix: [...LEAF, GOLD] }), plot(box(-29.4, -23.8, 25.6, 33), { mix: [...LEAF, MAPLE] }), plot(box(-26.6, -25.7, 5.6, 12.6), { every: 0.8, r: 0.42, mix: [...LEAF, ...PINK] }), plot(box(-26.6, -25.1, -3.2, 3), { every: 0.8, r: 0.42, mix: [...LEAF, ...PINK] }), plot(box(-26.6, -25.7, -12.4, -5.2), { every: 0.8, r: 0.42, mix: [...LEAF, ...PINK] }), plot(box(-27.6, -23.8, -31, -14), { mix: [...LEAF, GOLD] }),
  // Along the south front.
  plot(box(-27.6, -8.6, -33.4, -31.9), { mix: [...LEAF, BERRY], every: 0.95, high: 0.6 }), plot(box(8.6, 23, -33.4, -31.9), { mix: [...LEAF, BERRY], every: 0.95, high: 0.6 }), plot(box(-6, 6, -34, -33.7), { soil: null }), plot(box(-39, -10, -38.4, -36.8), { mix: [HEDGE], every: 1, high: 0.85 }), plot(box(7.6, 18, -38.4, -36.8), { mix: [HEDGE], every: 1, high: 0.85 }), plot([[-9.2, -42.7], [6.8, -42.7], [6.8, -37.2], [-9.2, -37.2]], { mix: [...LEAF, GOLD, BERRY], high: 0.6 }),
  // The slanting walk from the drive, between two bands of pink flowers.
  plot([[-20.2, 46], [-18.2, 47.4], [-28.6, 37.4], [-31.2, 36.2], [-31.4, 34.8], [-29.6, 36]], { every: 0.72, r: 0.42, high: 0.42, mix: PINK, clear: 0.2 }), plot([[-26.4, 35.4], [-18.6, 42.6], [-17.2, 41.8], [-24.2, 34.4]], { every: 0.72, r: 0.42, high: 0.42, mix: PINK, clear: 0.2 }), plot([[-23.6, 34], [-15.8, 34], [-15.8, 40.6], [-16.8, 41.4]], { mix: LEAF, every: 1.05, high: 0.7 }),
];
k.area((x, y) => ([...inWalk, ...BEDS].some((r) => inside([x, y], r) && k.edge([x, y], r) > 0.2) ? null : TONES[1]), terrace, 0.03, { cell: 1.25, level: flat(0) });
for (const [ring, o] of list) bed(ring, { v: 0, ...o, h: 0.06 });
k.walk(WEST, 2.6, { m: WALK, h: 0.08, level: flat(0), joint: "stone #bfb29d" }); k.walk(SOUTH, 2.4, { m: WALK, h: 0.075, level: flat(0), joint: "stone #bfb29d" });
// The patio over the garage, in squares of two stones, with low planters.
k.area((x, y) => (floor((x + 90) / 1.25) + floor((y + 90) / 1.25)) % 2 ? "stone #d6c2a6" : "stone #c7ab8b", box(-40.6, -32.4, 27.6, 36), 0.07, { cell: 1.25, level: flat(0) });
for (const [x, y] of [[-39.4, 29], [-39.4, 34.6], [-34, 29], [-34, 34.6]]) k.pot(x, y, Z(0.07), 0.62, BERRY); k.seat(-36.8, 34.9, 180, Z(0.07)); k.seat(-36.8, 28.6, 0, Z(0.07));
// Trees that are too small for the map to draw: the dark red ones in front of the west side and the clipped evergreens between the windows.
for (const [x, y, h, m] of [[-26.6, 28.8, 3.6, MAPLE], [-26, 17.2, 3.2, GOLD], [-26, -17.6, 3.6, GOLD], [-25.8, -28.6, 4, GOLD], [-36.6, 7.4, 4.6, "planting #46683a"], [-33.4, 9.4, 4.2, "planting #50733f"], [-36.4, -7, 4.8, "planting #46683a"], [-32.8, -8.4, 4.4, "planting #50733f"], [-22.4, 41.2, 2.8, MAPLE], [-20.4, 37, 3.6, "planting #46683a"], [-6.2, -40.4, 3, "planting #9c6470"], [4.4, -40.4, 3, "planting #9c6470"]]) k.small(x, y, h, h * 0.46, m, { z: Z(0.05), clumps: 8 });
for (const [x, y] of [[-17.2, -32.6], [-11, -32.6], [11.2, -32.6], [17.2, -32.6], [-24.9, 13.6], [-24.9, 21], [-24.9, 25.4], [-24.9, -13.4]]) k.cone(x, y, 0.6, 2.9 + 0.8 * roll(x + y), "planting #35553c", { z: Z(0.05), column: true });

// The walls that hold the terrace.
hold([[-41.2, 27.2], [-41.2, 9]], 0.55, { deep: 0.8 }); hold([[-39.5, -8.6], [-39.5, -38.7], [-9.7, -38.7], [-9.7, -43.1], [7.3, -43.1], [7.3, -38.7], [34.3, -38.7]], 0.55, { deep: 0.8 });
hold([[-41.4, 27.4], [-45.2, 27.4], [-45.2, 36.6]], -1.5, { deep: 0.8 }); bed(box(-45, -41.6, 27.6, 36.4), { v: -2, mix: [...LEAF, BERRY] });
// The overlook in the middle of the west side: steps down to a paved landing behind a wall, and a planted ledge below it.
{ const a = -1.1; area(STEP, box(-43.6, -37.8, -2.6, 3.8), 0.02, { level: flat(a) }); for (let i = 0; i < 7; i++) k.prism(STEP, box(-37.9 + i * 0.36, -35.2, -2.6, 3.8), Z(a - 0.4), Z(a + (0.98 * (i + 1)) / 7)); area(WALK, box(-35.4, -29.2, -2.4, 3.6), 0.07, { level: flat(0) });
  hold([[-41.2, 9], [-43.9, 9], [-43.9, -8.6], [-39.5, -8.6]], 0.55, { deep: 0.8 }); for (const y of [-2.9, 4.1]) hold([[-43.7, y], [-35, y]], 0.5, { deep: 0.6, thick: 0.36 }); bed(box(-43.6, -41.4, 4.4, 8.7), { v: 0, mix: [...LEAF, BERRY] }); bed(box(-43.6, -39.8, -8.3, -3.2), { v: 0, mix: [...LEAF, BERRY] });
  hold([[-44.1, 9.2], [-47.1, 9.2], [-47.1, -8.8], [-44.1, -8.8]], -0.75, { deep: 0.8 }); bed(box(-46.8, -44.3, -8.5, 8.9), { v: -1.2, mix: [HEDGE, ...LEAF], every: 1, high: 0.75 }); k.seat(-42.9, 0.6, 90, Z(a + 0.02)); for (const y of [-2.3, 3.5]) for (const x of [-43.2, -38.4]) k.globe(x, y, Z(a), 2.6); railing(k, [[-37.8, -2.5], [-35.2, -2.5]], { z: (x) => Z(a + ((x + 37.9) / 2.6) * 1) , high: 0.92, wide: 0.85 }); }
// The corner steps down to the southwest in boxes.
for (const [ring, v, mix] of [[box(-44.8, -24.2, -45.8, -38.9), -1.9, [...LEAF, GOLD]], [box(-42.4, -19.4, -42.4, -38.9), -0.75, [...LEAF, BERRY]], [box(-44.8, -39.8, -38.6, -34.4), -1.3, [...LEAF, BERRY]]]) { hold(ring, v + 0.32, { closed: true, deep: 0.8, thick: 0.38 }); bed(k.inset(ring, 0.25), { v, mix, h: 0.02 }); }
for (const [x, y, v] of [[-40.5, -40.6, -0.75], [-28, -40.6, -0.75], [-34, -44, -1.9]]) k.small(x, y, 3, 1.5, BERRY, { z: Z(v) });

// ---- The garage court ----

area((x, y) => ((floor((x + 200) / 5) + floor((y + 200) / 5)) % 2 ? "concrete #cdbea6" : "concrete #c9b9a0"), COURTYARD, 0.1, { level: (x) => Z(-6.05 - max(0, min(1, (-30 - x) / 29)) * 1.85) });
hold([[-59.2, 60.4], [-48, 59.1], [-39.2, 57.5], [-34, 55.2], [-30.4, 51.7], [-28.5, 47.1], [-28.3, 41], [-29.2, 36.9]], (x, y) => max(g(x, y) + 0.4, min(Z(0.75), Z(-5.1) + max(0, x + 48) * 0.36))); hold([[-59.4, 49.8], [-51, 49.6], [-46.8, 48.6], [-44, 46], [-42.7, 42.4], [-42.3, 36.6]], (x, y) => Z(-6.4) + max(0, x + 59) * 0.17 + (y < 40 ? 0.7 : 0));
bed([[-59.2, 47.4], [-51, 47.4], [-47.6, 46.4], [-45, 43.8], [-44, 40], [-42.9, 40.6], [-44.2, 45.8], [-47, 48.3], [-51, 49.3], [-59.2, 49.5]], { mix: [...LEAF, "planting #a03448", "planting #b23c4e"], every: 1.25, r: 0.85, high: 1 });
bed([[-52, 60.6], [-39.4, 58.2], [-33.8, 55.7], [-30, 52.2], [-28.4, 48.6], [-26.6, 53.6], [-31, 61.5], [-33.4, 66], [-38, 62.5], [-46, 62]], { mix: [HEDGE, ...LEAF], every: 1.5, r: 1, high: 1 });
// Tall evergreens along the outer edge of the drive, above the slope.
bed([...arc(33.7, 122, 214, C), ...arc(37.6, 214, 122, C)].reverse(), { mix: [HEDGE, LEAF[2], HEDGE, LEAF[0]], every: 1.5, r: 1.15, high: 2, clear: 0.7 });
// The front of the garage under the patio: two doors that roll up, a small one, and lamps over them.
{ const y = 36.75, top = 0.6, low = -6.15, w = k.wall(PANEL, [-29.4, y], [-42.2, y], Z(low - 0.6), Z(top)), door = (u, wide, high, m, small) => { w.window(u, Z(low + 0.1), Z(low + high), wide, { deep: 0.34, glass: m, frame: "paint #d8d3c6", bars: 1, bar: 0.05, jamb: CAP }); if (!small) for (let i = 1; i < 6; i++) w.block("paint #cfc9ba", u - wide / 2 + 0.05, u + wide / 2 - 0.05, Z(low + (high * i) / 6), Z(low + (high * i) / 6 + 0.04), -0.29, { back: -0.36 }); w.block("lamp #ffe2b0", u - 0.22, u + 0.22, Z(low + high + 0.3), Z(low + high + 0.44), 0.18); };
  door(2.7, 4.2, 2.9, "paint #ebe6d9"); door(8, 4.2, 2.9, "paint #ebe6d9"); door(11.6, 1.05, 2.2, "paint #c9cdcc", true); w.done(); w.block(CAP, 0, w.long, Z(top - 0.02), Z(top + 0.14), 0.12, { back: -0.45 }); w.block(CAP, 0, w.long, Z(-1.35), Z(-1.1), 0.08); railing(k, [[-42, y - 0.2], [-29.4, y - 0.2]], { z: () => Z(top + 0.12), high: 0.95 }); }
railing(k, [[-28.6, 41], [-28.8, 47.2], [-30.7, 51.9], [-34.2, 55.5]], { z: (x, y) => max(g(x, y) + 0.4, min(Z(0.75), Z(-5.1) + max(0, x + 48) * 0.36)), high: 0.95 });

// ---- The plaza to the east ----

const P = 3.1;
k.area((x, y) => (abs(y) < 2 || hypot(x - 46.2, y - 0.2) < 5.2 ? "stone #d2cfc7" : (floor((x + 90) / 2.5) + floor((y + 90) / 2.5)) % 2 ? "stone #dedcd5" : "stone #d8d6ce"), PLAZA, 0.08, { cell: 1.25, level: flat(P) }); hold([[32.2, 11.9], [55.8, 11.9]], P + 0.12, { deep: 0.6, thick: 0.3 }); hold([[57, -10.3], [35.4, -10.3], [35.4, -11.3], [32.2, -11.3]], P + 0.12, { deep: 0.6, thick: 0.3 });
for (let i = 0; i < 28; i++) { const [a, b] = [i, i + 1].map((v) => (v / 28) * TAU), q = (r, t) => [46.2 + r * cos(t), 0.2 + r * sin(t), Z(P + 0.1)]; k.quad("stone #a99f92", q(4.95, a), q(5.2, a), q(5.2, b), q(4.95, b)); }
// The pool: a low round rim, still water, and one low jet.
k.basin(46.2, 0.2, 2.35, Z(P + 0.08));
/** A raised planter with a stone rim. */
const planter = (ring, v, mix, high = 0.5, wall = 0.42) => { hold(ring, v + wall, { closed: true, deep: 0.5, thick: 0.34, every: 9 }); bed(k.inset(ring, 0.18), { v: v + wall - 0.12, mix, every: 0.85, r: 0.5, high, h: 0.02, clear: 0.3 }); };
for (const s of [-1, 1]) {
  const m = (r) => (s > 0 ? r : r.map(([x, y]) => [x, -y]).reverse()); planter(m(box(36, 44.2, 7.9, 9.7)), P, [...LEAF, ...PINK, BERRY]); planter(m([...arc(7.6, 74, 22, [46.2, 0]), ...arc(9.3, 22, 74, [46.2, 0])].reverse()), P, [...LEAF, ...PINK, BERRY]);
  for (const x of [38, 42.2]) k.seat(x, s * 7, s > 0 ? 180 : 0, Z(P + 0.08)); k.seat(56, s * 6.3, 90 , Z(P + 0.08)); for (const [x, y] of [[35, 6.6], [46.2, 10.6], [57, 4.3]]) k.globe(x, s * y, Z(P + 0.08), 3.3);
}
// Behind it the slope is held by a curved wall, with planting in front.
hold(ARCWALL, (x, y) => max(g(x, y) + 0.45, Z(5.0 - 0.09 * abs(y)))); bed([[57.6, 12.4], [59.4, 11], [61.8, 7.8], [63.3, 4], [63.8, 0], [63.3, -4], [61.8, -7.8], [59.4, -11], [57.6, -12.4], [57.5, -8], [58.3, -3.6], [60.6, -3.4], [60.6, 3.4], [58.3, 3.6], [57.5, 8.4]], { mix: [...LEAF, BERRY, GOLD, "planting #7c6a3c"], every: 1.2, high: 0.8 });
// Up to the doors on this side: a landing, steps, and planted walls beside them.
{ const v = 5.15; area(STEP, box(24.2, 29.4, -3.2, 3.2), 0.03, { level: flat(v) }); for (let i = 0; i < 12; i++) k.prism(STEP, box(29.3, 29.3 + (12 - i) * 0.34, -3.2, 3.2), Z(P - 0.3), Z(P + 0.08 + ((v - P - 0.05) * (i + 1)) / 12)); for (const s of [-1, 1]) { hold([[24.2, s * 3.4], [29.4, s * 3.4]], v + 0.5, { thick: 0.4, deep: 0.6 }); hold([[29.4, s * 3.4], [33.6, s * 3.4]], (x) => Z(v + 0.5 - ((x - 29.4) / 4.2) * (v - P)), { thick: 0.4, deep: 0.6 }); const r = s > 0 ? box(24.4, 30.6, 3.8, 12.6) : box(24.4, 30.6, -12.6, -3.8); planter(r, 4.9, [...LEAF, ...PINK, BERRY], 0.6, 0.6); k.cone(25.6, s * 5, 0.6, 3.6, "planting #35553c", { z: Z(5.3), column: true }); k.cone(25.6, s * 11.6, 0.6, 3.3, "planting #35553c", { z: Z(5.3), column: true }); k.small(28.2, s * 8.4, 2.8, 1.3, MAPLE, { z: Z(5.3) }); k.pot(30.6, s * 2.6, Z(P + 0.2), 0.5, PINK[1]); railing(k, [[29.5, s * 1.1], [33.4, s * 1.1]], { z: (x) => Z(v - ((x - 29.4) / 4.1) * (v - P)), high: 0.92, wide: 1.2 }); } }
// The walk along the east side, and the one from the street.
k.walk(EASTWALK, 3, { m: PALE, h: 0.13, joint: "stone #bdb9ae", edge: CURB }); k.walk(GATEWALK, 2.5, { m: PALE, h: 0.14, joint: "stone #bdb9ae", edge: CURB }); for (const [x, y] of [[36, 43.9], [44, 43.9], [52, 43.9], [40, 39.8], [48, 39.8], [56, 39.8]]) k.globe(x, y, g(x, y), 3.4);
for (const [x0, x1] of [[36, 41], [43, 48], [50, 55]]) for (const y of [38.4, 45.2]) bed(box(x0, x1, y - 0.6, y + 0.6), { mix: [...LEAF, BERRY], every: 0.95, r: 0.5, high: 0.45, edge: CURB });
// Between the walk and the temple, north and south of the plaza.
bed(box(25, 31.2, 14.4, 21.4), { mix: [...LEAF, "planting #8a7440", BERRY] }); bed([[27, 48.6], [31, 48], [31, 57], [28.8, 58.4]], { mix: [...LEAF, BERRY, GOLD], every: 1.2 }); bed(box(25.4, 31, 22.4, 40), { mix: LEAF, every: 1.35, high: 0.7 });
// Boxes that step down to the southeast corner, with a walk and stairs beside them.
for (const [ring, v, seed] of [[box(24.4, 29.6, -34.6, -29.8), 1.2, 2], [box(24.4, 29.6, -29.4, -21.2), 3.0, 3], [box(24.4, 29.6, -20.8, -13.6), 4.2, 4]]) { hold(ring, v + 0.4, { closed: true, deep: 0.8, thick: 0.38 }); bed(k.inset(ring, 0.25), { v: v + 0.1, mix: [...LEAF, GOLD, BERRY], seed, h: 0.02 }); k.small(27, (ring[0][1] + ring[2][1]) / 2, 2.9, 1.4, seed % 2 ? GOLD : MAPLE, { z: Z(v + 0.1) }); }
k.stairs([31.9, -12.2], [31.9, -16.4], 2.3, { m: STEP, from: Z(P + 0.08), to: Z(2.3), rail: GREEN }); k.stairs([31.9, -16.4], [31.9, -34], 2.3, { m: STEP, from: Z(2.3), to: Z(0.3), rail: GREEN }); k.stairs([32, -39], [32, -42.5], 2.2, { m: STEP, from: Z(0.1), to: g(32, -42.5) + 0.12, rail: GREEN });
for (const s of [0, 1]) hold([[33.6, s ? -34.4 : -23], [33.6, s ? -23.4 : -12.4]], (x, y) => max(g(x, y) + 0.4, Z(2.6 + (y + 16) * 0.12)), { thick: 0.36 });

// ---- The fence, the sign and the lamps ----

const EDGE = [[60.7, 97], [59.2, 84], [58.6, 53.8], [59.2, 41.9], [59.4, 38.3], [60.1, 24.2], [69.4, -0.4], [83, -28], [42.5, -57.7], [26, -62], [-29.3, -60.2], [-38.5, -58.3], [-47.9, -54.2], [-54.8, -46.7], [-59.8, -40.4], [-63.1, -34.4], [-64.1, -28.6], [-64.3, -22.9], [-61.9, 14], [-59.8, 46]];
fence(k, EDGE, (x, y) => hypot(x - 59.2, y - 41.9) < 1.9); fence(k, [[-57, 60.6], [-53.3, 68.4], [-44.5, 85.8], [-33.5, 104.8]], () => false);
for (const s of [-1, 1]) { k.slab(PANEL, 59.2, 41.9 + s * 2.2, 0.9, 0.9, -0.4, 2.1); k.slab(CAP, 59.2, 41.9 + s * 2.2, 1.06, 1.06, 2.1, 2.26); k.slab("lamp #ffe9c4", 59.2, 41.9 + s * 2.2, 0.3, 0.3, 2.26, 2.6); k.slab(GREEN, 59.2, 41.9 + s * 2.2, 0.4, 0.4, 2.6, 2.68); }
bed(rect(...SIGN, 6, 9), { mix: [...LEAF, ...PINK, GOLD], every: 0.9, r: 0.5, high: 0.4, edge: CURB, soil: "dull #8a6248" });
for (let i = 0; i < 9; i++) { const [x, y] = [[-50, 74], [-46, 64.5], [-52, 20], [-54, -8], [-52, -30], [-30, -50], [4, -51], [34, -50], [52, -38]][i]; k.flood(x, y); }
for (const [x, y] of [[44, 24.8 + 5], [50, 58], [48, 76], [40, 90], [44, -34], [60, -30], [70, -14]]) k.globe(x, y, g(x, y), 3.6);
void C; void gon; void smooth; void atan2; void round; void hypot;
k.save(out, { crease: 58 });
