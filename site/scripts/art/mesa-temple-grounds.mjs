// The gardens of the Mesa Arizona Temple: the raised terrace with its walls and wide steps, the long north pool and the west pool, olive groves, square gardens with benches, palm walks, flower borders, lawns, the name sign, the iron fence and the parking.
// Where the walls, walks, pools, beds and lawns lie follows the public domain aerial photo of September 15, 2023 (USDA NAIP, tile m_3311134_sw_12_030_20230915) and OpenStreetMap. The heights of the terrace, the steps, the walls and the planters are from the public 2020 laser scan.
// The sign, the fence, the gate posts, the benches and the border flowers follow the Church's own page about the renewed grounds: https://newsroom.churchofjesuschrist.org/article/mesa-arizona-temple-public-open-house
// Typical, not recorded: which plant stands where in a bed, and which parking spaces are taken. Large trees are the map's own.
// They are two models, so both keep all their detail: the gardens around the temple, and with `north` the long pool, the groves and the lawn down to Main Street.
//   node site/scripts/art/mesa-temple-grounds.mjs OUT.glb [north]
import { EAST, EDGE, COURT, NORTH, TEMPLE, TERRACE, WEST, land, lift } from "./mesa.mjs";
import { gon, inside, roll } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out, part] = process.argv.slice(2), SPLIT = 63.3, { PI, atan2, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/mesa-temple-grounds.mjs OUT.glb");
const k = grounds(...TEMPLE, { land: land() }), g = k.ground, UP = lift(), Z = (v) => v + UP;
const LAWN = "lawn #5b773b", LAWN2 = "lawn #607c3f", PAVE = "concrete #c9bba9", PALE = "concrete #d8cebf", GRANITE = "dull #c2a585", CURB = "stone #ddd3c4", WALL = "paint #d9c0a9", COPE = "stone #e9dfd0", STONE = "stone #eadfce", WATER = "metal #22363c", IRON = "metal #24272a", SOIL = "dull #6a4f3b", ASPHALT = "dull #67686b", MULCH = "dull #a88b6c";
const box = (x0, y0, x1, y1) => [[min(x0, x1), min(y0, y1)], [max(x0, x1), min(y0, y1)], [max(x0, x1), max(y0, y1)], [min(x0, x1), max(y0, y1)]];
const stripes = (x, y) => (floor(x / 5.2) % 2 ? LAWN : LAWN2), lawn = (x0, y0, x1, y1, h = 0.06) => k.area(stripes, box(x0, y0, x1, y1), h, { cell: 5 }), pave = (x0, y0, x1, y1, m = PAVE, h = 0.1) => k.area(m, box(x0, y0, x1, y1), h, { cell: 8 }), edge = (x0, y0, x1, y1, h = 0.17) => { const r = box(x0, y0, x1, y1); k.curb([...r, r[0]], { m: CURB, h, thick: 0.2 }); };
/** Joints across a paved place, on both axes. */
const joints = (x0, y0, x1, y1, step, h = 0.112) => { for (let x = x0 + step; x < x1 - 0.5; x += step) k.quad("concrete #b3a594", ...[[x, y0], [x + 0.05, y0], [x + 0.05, y1], [x, y1]].map((p) => [...p, g(p[0], (y0 + y1) / 2) + h])); for (let y = y0 + step; y < y1 - 0.5; y += step) k.quad("concrete #b3a594", ...[[x0, y], [x1, y], [x1, y + 0.05], [x0, y + 0.05]].map((p) => [...p, g((x0 + x1) / 2, y) + h])); };

// ---- Plants ----

// The May 2021 grounds photo and west entrance on the page above show gray-green beds beside watered lawns and red borders (checked 2026-12-29).
const REDS = ["planting #c02338", "planting #d8405c", "planting #a81d33", "planting #e27a92"], MIXED = ["planting #c02338", "planting #e88fa5", "planting #f3e9e2", "planting #8e5cae"], SAGE = ["planting #8f9d84", "planting #7d8f72", "planting #a2ad93"], GREENS = ["planting #55713e", "planting #4a6638", "planting #66824a"], DESERT = ["planting #8f9d84", "planting #7f9271", "planting #5f7a45", "planting #8d9560", "planting #6f8759", "planting #58733f", "planting #9aa58d", "planting #6b8350"];
const flowers = (r, colors = REDS, o = {}) => k.flowers(r, { colors, leaves: "planting #4d7238", edge: null, soil: SOIL, step: 0.6, band: 0.55, high: 0.4, ...o });
/** Round low plants of uneven size over bark, some of them in flower. */
function bed(r, m = DESERT, { step = 1.25, high = 0.62, h = 0.1 } = {}) {
  k.area(MULCH, r, h); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); let i = 0;
  for (let x = min(...xs) + step / 2; x < max(...xs) - step * 0.2; x += step) for (let y = min(...ys) + (i++ % 2 ? step * 0.9 : step * 0.45); y < max(...ys) - step * 0.2; y += step) {
    const q = [x + (roll(x * 7 + y) - 0.5) * step * 0.5, y + (roll(y * 5 + x) - 0.5) * step * 0.5], v = roll(x * 3 + y); if (!inside(q, r) || v < 0.06) continue; const e = step * (0.4 + 0.2 * roll(x + y * 3)), z = g(...q) + h - 0.04, t = high * (0.65 + 0.6 * v), n = 7;
    k.skin(m[floor(roll(x * 11 + y * 2) * m.length)], [[0.72, 0], [1.02, 0.34], [0.86, 0.72], [0.42, 0.97]].map(([a, b], j) => [Array.from({ length: n }, (_, c) => { const w = ((c + (j % 2) / 2) / n) * TAU, d = e * a * (0.84 + 0.32 * roll(x * 13 + y * 7 + j * 31 + c * 5)); return [q[0] + d * cos(w), q[1] + d * sin(w)]; }), z + t * b]));
    if (v > 0.86) for (let c = 0; c < 4; c++) { const w = roll(v * 90 + c) * TAU, p = [q[0] + e * 0.6 * cos(w), q[1] + e * 0.6 * sin(w)]; k.skin(v > 0.93 ? "paint #c9798e" : "paint #e0bf57", [[gon(...p, 0.05, 4), z + t * 0.78], [gon(...p, 0.08, 4), z + t * 0.92], [gon(...p, 0.02, 4), z + t * 1.05]], { cap: false }); }
  }
}
/** A fan of stiff leaves close to the ground, as sago palms and agaves have. */
const fan = (x, y, r = 0.9, high = 0.9, m = "paint #4d6b3b") => { const z = g(x, y) + 0.1, n = 13; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + roll(x + y) * 2, e = r * (0.85 + 0.3 * roll(i + x)), c = cos(a), s = sin(a), p = (t, h, w) => [x + c * e * t - s * w, y + s * e * t + c * w, z + h], A = [p(0.05, 0.05, 0.05), p(0.05, 0.05, -0.05), p(0.6, high * 0.8, -0.1), p(0.6, high * 0.8, 0.1)], B = [A[3], A[2], p(1, high * 0.62, 0)]; k.quad(m, ...A); k.quad(m, ...[...A].reverse()); k.tri(m, ...B); k.tri(m, ...[...B].reverse()); } };
/** A little fan palm on a short trunk. */
const palmlet = (x, y, tall = 1.9) => { const z = g(x, y); k.post("dull #8a6f55", x, y, [[0.2, -0.1], [0.15, tall * 0.6], [0.17, tall]], 7); for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU, up = 0.25 + 0.7 * roll(i * 3 + x), c = cos(a), s = sin(a), L = 1.15, t = [x + c * L * cos(up), y + s * L * cos(up), z + tall + L * sin(up) - 0.25], w = 0.27, q = [[x, y, z + tall - 0.05], [x + c * 0.6 - s * w, y + s * 0.6 + c * w, z + tall + 0.62 * sin(up)], t, [x + c * 0.6 + s * w, y + s * 0.6 - c * w, z + tall + 0.62 * sin(up)]]; k.quad("paint #5d7a42", ...q); k.quad("paint #557040", ...[...q].reverse()); } };

// ---- Things ----

/** A pale stone bench: a thick seat on two shaped feet. */
const bench = (x, y, turn = 0, L = 2.4) => { const a = (turn * PI) / 180, f = (u, v = 0) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; for (const u of [-L / 2 + 0.35, L / 2 - 0.35]) { const c = f(u); k.slab(STONE, ...c, 0.34, 0.46, 0, 0.12, turn); k.slab(STONE, ...c, 0.2, 0.34, 0.12, 0.36, turn); k.slab(STONE, ...c, 0.32, 0.46, 0.36, 0.44, turn); } k.slab(COPE, ...f(0), L, 0.56, 0.44, 0.56, turn); };
const lamp = (x, y) => k.lamp(x, y, { tall: 3.9, iron: IRON });
/** A stone urn with a lid, for the gate posts. */
const finial = (x, y, z) => { const r = (q, h) => [gon(x, y, q, 14), z + h]; k.skin(STONE, [r(0.17, 0), r(0.17, 0.08), r(0.08, 0.16), r(0.09, 0.24), r(0.22, 0.5), r(0.25, 0.68), r(0.23, 0.76), r(0.26, 0.8), r(0.13, 0.94), r(0.06, 1.12), r(0.02, 1.24)]); };
/** An open stone bowl on a square foot, full of flowers. */
const bowl = (x, y, z = g(x, y)) => { const r = (q, h) => [gon(x, y, q, 18), z + h]; k.prism(STONE, box(x - 0.5, y - 0.5, x + 0.5, y + 0.5), z - 0.1, z + 0.5); k.skin(STONE, [r(0.26, 0.5), r(0.16, 0.64), r(0.2, 0.74), r(0.6, 1), r(0.7, 1.14), r(0.76, 1.18), r(0.76, 1.25), r(0.6, 1.26)]); for (let i = 0; i < 9; i++) { const a = (i / 8) * TAU, q = i === 8 ? 0 : 0.42; k.bush(x + q * cos(a), y + q * sin(a), 0.24, 0.34, i % 3 ? "planting #c93552" : "planting #5b7a42", { z: z + 1.16, sides: 6, rings: 2 }); } };
/** A gate post of stone blocks with an urn on top. */
const post = (x, y, w = 0.86) => { const z = g(x, y); for (const [a, b, e] of [[-0.2, 0.3, 0.07], [0.3, 2.05, 0], [2.05, 2.16, 0.08], [2.16, 2.3, 0.13]]) k.prism(STONE, box(x - w / 2 - e, y - w / 2 - e, x + w / 2 + e, y + w / 2 + e), z + a, z + b, { base: a > 0 }); finial(x, y, z + 2.3); };
/** The iron fence: thin square bars with spear tips between two rails, and a stouter bar with a ball every few meters. */
function fence(points, { high = 1.75, skip = () => false } = {}) {
  k.spots(points, 0.24, 0.12).forEach(([x, y], i) => { if (skip(x, y)) return; k.bar(IRON, k.on(x, y, 0.08), k.on(x, y, high + (i % 2 ? 0 : 0.1)), 0.026); }); k.along(points, 2.4, (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (skip(...m)) return; for (const z of [0.2, high - 0.28, high - 0.1]) k.bar(IRON, k.on(...a, z), k.on(...b, z), 0.045); k.bar(IRON, k.on(...a, -0.1), k.on(...a, high + 0.22), 0.075); });
}
/** A pool: a stone rim, dark water a little below it, and blue tiles at the edge of the water. */
function pool(ring, base, { rim = 0.45, high = 0.2, water = high - 0.12 } = {}) { const o = k.inset(ring, -rim); k.skin(COPE, [[o, base - 0.3], [o, base + high - 0.05], [k.inset(ring, -rim - 0.05), base + high - 0.04], [k.inset(ring, -rim - 0.05), base + high], [ring, base + high]], { cap: false }); k.skin("paint #33506f", [[ring, base + high], [ring, base + water - 0.05]], { cap: false }); k.area(WATER, ring, base + water, { cell: 30, level: () => 0 }); }
/** A raised bed with a stone wall around it. */
function planter(x0, y0, x1, y1, high, { m = REDS, base = g((x0 + x1) / 2, (y0 + y1) / 2), t = 0.42, plants = true } = {}) { const r = box(x0, y0, x1, y1), i = k.inset(r, t); k.skin(WALL, [[r, base - 0.6], [r, base + high - 0.14]], { cap: false }); k.skin(COPE, [[r, base + high - 0.14], [k.inset(r, -0.07), base + high - 0.13], [k.inset(r, -0.07), base + high], [i, base + high], [i, base + high - 0.2]], { cap: false }); if (plants) flowers(i, m, { step: 0.62, band: 0.6, high: 0.42, level: () => base + high - 0.28 }); else k.area(SOIL, i, base + high - 0.14, { level: () => 0 }); }

// ---- The lawns around the terrace ----

// One plain layer under everything, so no bare ground shows between the walks and the lawns.
for (const r of [box(-78, -64, 100, -47.9), box(-78, -47.9, -28.9, -14.9), box(44.9, -47.9, 100, -14.9), box(-78, -14.9, -37.7, 49.8), box(-37.7, -14.9, -36.5, 8.9), box(-37.7, 27.4, -36.5, 49.8), box(53.2, -14.9, 100, 49.8), box(-78, 49.8, -6.9, 63), box(23.9, 49.8, 100, 63), box(-78, 63, -9.8, 128.6), box(26.8, 63, 100, 128.6), box(49.7, 13, 53.4, 22.6), box(-78, 128.6, 100, 247), box(-6.9, 56.9, 23.9, 60.5)]) k.area(LAWN, r, 0.025, { cell: 30 }); for (const r of [box(-34.3, -14.3, 45.3, 49.2), box(-35.9, -14.3, -34.3, 8.9), box(-35.9, 27.4, -34.3, 49.2), box(45.3, -14.3, 48.3, 13.1), box(45.3, 22.5, 48.3, 49.2), box(-28.3, -47.3, 44.3, -14.3), box(48.3, -14.3, 52.6, 5.1), box(48.3, 30.7, 52.6, 49.2)]) k.area(LAWN, r, 0.015, { cell: 30 }); k.area(PAVE, box(-9.2, 63.4, 26.2, 111.8), 0.02, { cell: 30 });

lawn(-78, -64, -28.9, -48); lawn(-28.9, -64, 19.2, -47.9); lawn(29.6, -64, 100, -47.9); lawn(-78, -48, -28.9, -14.9); lawn(-78, -14.9, -36.5, 9); lawn(-78, 27.3, -36.5, 88.6); lawn(44.9, -47.9, 100, -14.9); lawn(53.2, -14.9, 100, 13.2); lawn(53.2, 22.4, 100, 88.6); lawn(-36.5, 49.8, -6.9, 63.2); lawn(23.9, 49.8, 53.2, 63.2); lawn(-36.5, 63.2, -9.6, 118); lawn(26.6, 63.2, 53.2, 118); lawn(-78, 88.6, -36.5, 128); lawn(53.2, 88.6, 100, 128);

// ---- The terrace: walls with a coping, lawns, walks and beds ----

{
  const top = Z(TERRACE + 0.22), w = (pts) => k.hold(pts, top, { m: WALL, cap: COPE, joint: "paint #c9ae97", every: 4.4, deep: 0.5, thick: 0.44, foot: () => UP });
  const E = EDGE; w([[NORTH[0] - 0.2, 56.6], [-6.6, 56.6], [-6.6, 49.5], [-36.2, 49.5], [-36.2, WEST[1] + 0.3]]); w([[-36.2, WEST[0] - 0.3], [-36.2, -14.6], [-28.6, -14.6], [-28.6, -47.6], [19.6, -47.6]]); w([[29, -47.6], [44.6, -47.6], [44.6, -14.6], [52.9, -14.6], [52.9, 5.4], [48.6, 5.4], [48.6, EAST[0] - 0.2], [46.2, EAST[0] - 0.2]]); w([[46.2, EAST[1] + 0.2], [48.6, EAST[1] + 0.2], [48.6, 30.4], [52.9, 30.4], [52.9, 49.5], [23.6, 49.5], [23.6, 56.6], [NORTH[1] + 0.2, 56.6]]); void E;
  const T = (r, h = 0.05) => k.area(stripes, r, h); T(box(-35.9, 45, -7, 49.2)); T(box(24, 45, 52.6, 49.2)); T(box(42, 30.7, 52.6, 45)); T([[-28.3, -47.3], [19.6, -47.3], [19.6, -40.6], [-28.3, -40.6]]); T(box(-28.3, -40.6, -16.6, -14.9)); T(box(-31.6, -14.9, -17, -3)); T(box(31.4, -47.3, 44.3, -21)); T(box(36.8, -21, 44.3, -4)); T(box(42, -14.3, 47.4, 5));
  // The north walk, the walks beside the building, and the paved place at the head of the steps.
  pave(-33.8, 42.2, 41, 44.8); pave(-35.8, 28, -33.2, 44.8); pave(38.6, 36.6, 41, 42.2); pave(38.6, 9.2, 41, 13.4); pave(38.6, 22.2, 41, 27); pave(-35.8, -21, -32, 9); pave(NORTH[0], 44.8, NORTH[1], NORTH[2]); joints(NORTH[0], 44.8, NORTH[1], NORTH[2], 2.6); pave(-34.4, WEST[0] - 0.4, -33.6, WEST[1] + 0.4); pave(WEST[2], WEST[0], -31.9, WEST[1]); pave(-28.3, 27.6, -26, 29.6); pave(35, EAST[0], EAST[2], EAST[1]); joints(35, EAST[0], EAST[2], EAST[1], 2.9); pave(24.6, -47.3, 29.4, -39.6);
  k.prism(WALL, box(EAST[2], EAST[0] - 0.3, EAST[3] + 0.2, EAST[1] + 0.3), UP - 0.4, UP + 0.02); pave(EAST[2], EAST[0], EAST[3], EAST[1]); pave(EAST[3], EAST[0], 57, EAST[1]);
  // Two small courts with corner walls, on both sides of the east walk.
  for (const y of [31.8, 4.6]) { pave(35.6, y - 4.8, 44, y + 4.8, "concrete #cdb49f"); pave(37.4, y - 3, 42.2, y + 3, "concrete #c79f8c", 0.13); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = 39.8 + sx * 4.1, v = y + sy * 4.6; k.hold([[x - sx * 1.9, v], [x, v], [x, v - sy * 2]], g(x, v) + 0.52, { m: STONE, cap: COPE, joint: STONE, thick: 0.4, deep: 0.3 }); } bench(39.8, y + 3.6); bench(39.8, y - 3.6); }
  planter(37.4, 16, 41.6, 20, 0.5); planter(4.3, 45, 12.7, 50, 0.52);
  // Beds at the feet of the walls: low plants, ferns, small palms, and tall clipped green beside the wide windows.
  for (const r of [box(-32.4, 39, -3.4, 42), box(20.4, 39, 37.4, 42)]) bed(r, DESERT, { step: 1.05 }); bed(box(-3.2, 38.9, 20.2, 42), GREENS, { step: 0.95, high: 0.55 }); for (let i = 0; i < 9; i++) fan(-1.6 + i * 2.5, 40.3 + 0.5 * roll(i), 0.85, 0.9); for (const x of [-4, 21]) k.cone(x, 39.7, 1.15, 4.4, "paint #3d5a30", { column: true });
  for (const x of [-27, -20, -12, 27, 33.4]) palmlet(x, 40.8, 1.7 + 0.8 * roll(x)); for (const x of [-30.5, -23.5, -16, 24.2, 30.2, 36]) fan(x, 40.2, 1, 1);
  bed(box(-32.6, 29.8, -24.2, 38.8), DESERT); bed(box(-32.4, 0, -24.4, 9.6), DESERT); bed(box(-31.6, 25.2, -28.6, 29.2), GREENS, { step: 0.9 }); bed(box(-31.6, 8, -28.6, 11.2), GREENS, { step: 0.9 }); for (const [x, y] of [[-29.8, 27.4], [-30.6, 9.8], [-28, 33], [-27.6, 4.4], [-30, 36]]) palmlet(x, y, 1.8); for (const s of [[-31.2, 26], [-31.2, 10.4]]) k.bush(...s, 0.9, 1.3, "paint #9c2f49", { sides: 10, rings: 4 });
  bed(box(-17, -39.4, -14.8, -3), DESERT, { step: 1.1 }); bed(box(-14, -40.6, 19, -38.6), DESERT, { step: 1.1 }); bed(box(29.4, -38, 31.6, -21), DESERT, { step: 1.1 }); bed(box(33.6, -20, 36.6, -3), DESERT, { step: 1.1 }); for (const [a, b, x0, x1] of [[23.8, 26.4, 35.4, 38], [9.8, 13, 35.4, 38], [23.8, 26.4, 41.6, 44.8], [9.8, 13, 41.6, 44.8]]) bed(box(x0, a, x1, b), GREENS, { step: 0.95, high: 0.5 });
  flowers(box(49.2, -14, 52.4, 4.8), MIXED, { step: 0.62 });
  for (const [a, b] of [[5.8, 13.1], [22.5, 30]]) { k.area(LAWN, box(48.8, a, 53.4, b), 0.05); bed(box(49.3, a + 0.3, 52.6, b - 0.3), GREENS, { step: 1, high: 0.55 }); }
}
/** The wide steps, with rails. */
{
  const n = 8; for (let i = 0; i < n; i++) { const z = Z((TERRACE * (n - i)) / n + 0.06), y0 = NORTH[2] + ((NORTH[3] - NORTH[2]) * i) / n, x0 = WEST[2] - ((WEST[2] - WEST[3]) * i) / n; k.prism(PALE, box(NORTH[0], y0 - 0.02, NORTH[1], y0 + 0.5), UP - 0.4, z); k.prism(PALE, box(x0 - 0.44, WEST[0], x0 + 0.02, WEST[1]), UP - 0.4, z); }
  const rail = (a, b, za, zb) => { k.bar(IRON, [...a, za + 0.95], [...b, zb + 0.95], 0.06); k.bar(IRON, [...a, za + 0.5], [...b, zb + 0.5], 0.035); for (const t of [0, 0.5, 1]) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z = za + (zb - za) * t; k.bar(IRON, [...p, z], [...p, z + 0.95], 0.05); } };
  for (const y of [9.5, 14.6, 21.7, 26.8]) rail([WEST[2] + 0.3, y], [WEST[3] - 0.4, y], Z(TERRACE), Z(0)); for (const x of [0, 5.6, 11.5, 17]) rail([x, NORTH[2] - 0.3], [x, NORTH[3] + 0.4], Z(TERRACE), Z(0));
  // Raised beds with a stone bowl at both ends of the steps.
  for (const [x0, x1] of [[-6.4, -1], [18, 23.4]]) { planter(x0, 44.9, x1, 56.4, 1.15, { m: MIXED, base: Z(TERRACE), t: 0.4 }); const c = (x0 + x1) / 2; planter(c - 1.2, 53, c + 1.2, 55.2, 0.35, { base: Z(TERRACE + 1.0), plants: false }); bowl(c, 54.1, Z(TERRACE + 1.3)); }
  for (const [y0, y1] of [[27.5, 31.2], [5, 8.8]]) { planter(-38.6, y0, -35.8, y1, 0.75, { base: Z(TERRACE), m: REDS, t: 0.4 }); bowl(-37.2, (y0 + y1) / 2, Z(TERRACE + 0.55)); }
  bed(box(-6.2, 57, -1.2, 59)); bed(box(18.2, 57, 23.2, 59)); for (const r of [box(-36, 50.2, -7.2, 51.6), box(24.2, 50.2, 52.6, 51.6)]) { bed(r, SAGE, { step: 0.95, high: 0.5 }); k.curb([r[3], r[2]], { m: CURB }); }
}

// ---- The west pool and its walks ----

const POOL2 = [[-66.8, 13.3], [-43.7, 13.3], [-45.2, 14.4], [-46.4, 16.1], [-46.8, 18.15], [-46.4, 20.2], [-45.2, 21.9], [-43.7, 23], [-66.8, 23]];
pave(-72.6, 6.6, -37.6, 29.6); joints(-72.6, 6.6, -37.6, 29.6, 2.9); { const s = [[-68.6, 11.5], [-42.4, 11.5], [-42.4, 12.6], [-44.2, 13.9], [-45.4, 16], [-45.8, 18.15], [-45.4, 20.3], [-44.2, 22.4], [-42.4, 23.7], [-42.4, 24.8], [-68.6, 24.8]]; k.area(SOIL, s, 0.115); k.curb([...s, s[0]], { m: CURB, h: 0.2 }); }
pool(POOL2, UP + 0.08, { high: 0.32 }); flowers(box(-68.3, 11.7, -42.6, 12.75), REDS, { step: 0.5, band: 0.3 }); flowers(box(-68.3, 23.55, -42.6, 24.6), REDS, { step: 0.5, band: 0.3 }); flowers(box(-68.4, 12.8, -67.4, 23.5), REDS, { step: 0.5, band: 0.3 });
k.area(PAVE, [[-42.2, 14.6], [-41.6, 18.15], [-42.2, 21.7], [-44.4, 20.6], [-45, 18.15], [-44.4, 15.7]], 0.12); bench(-42.3, 18.15, 90, 3.2);
for (let i = 0; i < 5; i++) for (const y of [8, 28.2]) bench(-66 + i * 5.4, y); for (let i = 0; i < 4; i++) for (const y of [7.6, 28.6]) flowers(box(-64.6 + i * 5.4, y - 0.6, -62 + i * 5.4, y + 0.6), REDS, { step: 0.5 }); bench(-71, 15.6, 90, 3); bench(-71, 20.7, 90, 3); for (const x of [-60, -48]) for (const y of [7, 29.2]) lamp(x, y);
// Beds under the rows of palms, on both sides of the pool.
for (const [y0, y1] of [[30, 38.8], [-2.6, 6.2]]) { bed(box(-72, y0, -42.6, y1), DESERT, { step: 1.6, high: 0.5 }); edge(-72, y0, -42.6, y1); }
{
  // The name sign on the street side of the fence: a panel between two square posts, over a bed of flowers.
  const x = -75.2, z = g(x, 18.15), B = (m, x0, x1, y0, y1, a, b) => k.prism(m, box(x0, y0, x1, y1), z + a, z + b, { base: a > 0.05 }), c = 18.15; k.area(PALE, box(-76.6, 12.4, -73.4, 23.9), 0.09); B(STONE, x - 0.3, x + 0.3, c - 2.5, c + 2.5, -0.2, 1.42); B(COPE, x - 0.38, x + 0.38, c - 2.5, c + 2.5, 1.42, 1.54); B(STONE, x - 0.42, x + 0.42, c - 2.5, c + 2.5, -0.2, 0.26);
  for (const s of [-1, 1]) { const y = c + s * 2.85; B(STONE, x - 0.42, x + 0.42, y - 0.42, y + 0.42, -0.2, 1.62); B(COPE, x - 0.52, x + 0.52, y - 0.52, y + 0.52, 1.62, 1.76); B(COPE, x - 0.34, x + 0.34, y - 0.34, y + 0.34, 1.76, 1.86); B(STONE, x - 0.52, x + 0.52, y - 0.52, y + 0.52, -0.2, 0.28); }
  const w = k.wall(STONE, [x - 0.31, c + 2.4], [x - 0.31, c - 2.4], z, z + 1.4), m = w.long / 2; for (const [a, b, e, f] of [[-2.2, 2.2, 1.26, 1.32], [-2.2, 2.2, 0.36, 0.42], [-2.2, -2.14, 0.36, 1.32], [2.14, 2.2, 0.36, 1.32]]) w.block(COPE, m + a, m + b, z + e, z + f, 0.04);
  for (const [s, h, y] of [["THE CHURCH OF JESUS CHRIST", 0.158, 1.0], ["OF LATTER-DAY SAINTS", 0.158, 0.77], ["MESA ARIZONA TEMPLE", 0.13, 0.52]]) text(k, "paint #6b5a42", s, h, (u, v) => w.p(m + u, z + y + v, 0.025), { gap: 0.1 });
  for (const y of [-1.4, 1.4]) { k.prism(IRON, box(-76.5, c + y - 0.5, -76.2, c + y + 0.5), z, z + 0.16); k.quad("lamp #ffe6b8", ...box(-76.45, c + y - 0.45, -76.25, c + y + 0.45).map((p) => [...p, z + 0.165])); }
  flowers(box(-76.6, 12.6, -73.6, 14.8), REDS); flowers(box(-76.6, 21.5, -73.6, 23.7), REDS);
  const X = -72.9, gap = (a, b) => (px, py) => py > a && py < b; for (const y of [6.7, 10.9, 25.4, 29.6]) post(X, y); fence([[X, 11.4], [X, 24.9]]); fence([[X, 30.1], [X, 88.4]]); fence([[X, 6.2], [X, -63.6]]); void gap;
  // The gates stand open against the fence.
  for (const [a, b] of [[7.2, 0], [10.4, 0], [25.9, 0], [29.1, 0]]) fence([[X, a], [X + 2, a + b]]);
  pave(-79, 7.2, X, 10.4); pave(-79, 25.9, X, 29.1);
}

// ---- The four square gardens ----

/** A garden in four beds and two lawns around a square lawn, with a bed of tall plants in its middle. */
function square(cx, cy, seed) {
  const X = 13.6, up = 27.8, dn = 33, s = cy > 0 ? 1 : -1, W = (x0, y0, x1, y1) => k.area(GRANITE, box(cx + x0, cy + s * y0, cx + x1, cy + s * y1), 0.09);
  W(-X - 1, up - 1.6, X + 1, up); for (const q of [-1, 1]) { W(q * X - 1, -dn + 12, q * X + 1, up); W(q * 4.5 - 0.9, 7.6, q * 4.5 + 0.9, up); W(q * 4.5 - 0.9, -dn + 12.4, q * 4.5 + 0.9, -7.6); W(q * 8.2 - 0.9, -8, q * 8.2 + 0.9, 8); W(q * 8.2, -1, q * X, 1); } W(-9, 7, 9, 8.6); W(-9, -8.6, 9, -7);
  lawn(cx - 7.2, cy - 6.9, cx + 7.2, cy + 6.9, 0.075); const m = box(cx - 4.6, cy - 3.3, cx + 4.6, cy + 3.3); k.curb([...m, m[0]], { m: COPE, h: 0.34, thick: 0.34 }); bed(m, DESERT, { step: 0.95, high: 0.75, h: 0.18 }); for (let i = 0; i < 5; i++) fan(cx - 3.2 + i * 1.6, cy + (roll(seed + i) - 0.5) * 3.4, 1, 1.35, i % 2 ? "paint #7f9a7c" : "paint #58733f"); flowers(box(cx - 4.3, cy - 3, cx + 4.3, cy - 2.2), MIXED, { step: 0.5, level: (x, y) => g(x, y) + 0.1 });
  for (const q of [-1, 1]) for (const [a, b] of [[9.2, up - 2], [-dn + 12.6, -9.2]]) { const r = box(cx + q * 5.8, cy + s * a, cx + q * 12.2, cy + s * b); bed(r, DESERT, { step: 1.3, high: 0.8 }); k.curb([...r, r[0]], { m: CURB, h: 0.19 }); for (let i = 0; i < 3; i++) (i % 2 ? fan : palmlet)(cx + q * (7.2 + 3.6 * roll(seed + i + a)), cy + s * (a + ((b - a) * (i + 0.5)) / 3), i % 2 ? 1 : 1.5); bench(cx + q * 4.6, cy + s * ((a + b) / 2), 90); }
  flowers(box(cx - 3.2, cy + s * (up - 4.6), cx + 3.2, cy + s * (up - 2.4)), MIXED); for (const [x, y] of [[-9.6, 9.4], [9.6, -9.4]]) lamp(cx + x, cy + y); for (const q of [-1, 1]) { bench(cx, cy + q * 7.8, 0); }
}
for (const cx of [-55, 71.5]) { square(cx, 60.7, cx); square(cx, -21.6, cx + 5); }
// The east lawn between its palms, with a bed at its head.
pave(57, 7.4, 100, 9.6); pave(57, 26.2, 100, 28.4); for (const [y0, y1] of [[10, 14], [22.4, 26]]) { bed(box(58, y0, 89, y1), DESERT, { step: 1.5, high: 0.5 }); edge(58, y0, 89, y1); } for (const x of [62, 74, 86]) for (const y of [8.4, 27.4]) bench(x, y + (y > 18 ? -1.4 : 1.4)); for (const x of [58, 80]) { lamp(x, 6.6); lamp(x, 29.2); }

// ---- The north pool and the olive groves ----

const POOL1 = box(0, 69.6, 17.1, 105);
pave(-6.6, 56.4, 23.6, 60.6); joints(-6.6, 56.4, 23.6, 60.6, 2.6); { const n = 3; for (let i = 0; i < n; i++) k.prism(PALE, box(-4.2, 60.6 + i * 0.45, 21.2, 61.1 + i * 0.45), UP + COURT - 0.2, Z(0.09 + (COURT * (i + 1)) / (n + 0.0))); } pave(-4.2, 62, 21.2, 110.4); joints(-4.2, 62.4, 21.2, 69.2, 2.6);
pool(POOL1, UP + COURT + 0.1, { rim: 0.6, high: 0.26 }); for (let i = 0; i < 7; i++) k.post("lamp #e6f1f4", 8.55, 76 + i * 3.8, [[0.05, 0.24], [0.09, 0.5], [0.05, 0.85], [0.01, 1.05]], 6);
// Low walls at the edge of the sunken court, with green strips between them and the paving.
for (const s of [-1, 1]) { const X = (v) => 8.5 + s * v, b = (a, c, y0, y1) => box(X(a), y0, X(c), y1); k.hold([[X(17.9), 63.4], [X(17.9), 111.6]].map((p) => p), Z(0.14), { m: WALL, cap: COPE, joint: WALL, thick: 0.36, deep: 0.3, foot: () => UP + COURT }); for (const [y0, y1] of [[64, 71.8], [75, 85.8], [88.8, 99.8], [103, 110.6]]) { k.area(stripes, b(12.9, 17.6, y0, y1), 0.06); k.leafy([[X(13.4), y0 + 0.4], [X(13.4), y1 - 0.4]], { wide: 0.6, high: 0.5, m: "paint #56733f" }); } for (const y of [81, 94]) bench(X(12.2), y, 90, 2.8); for (const y of [66, 87.3, 109]) lamp(X(12.5), y); planter(X(11.6), 61.2, X(16.2), 63, 0.55, { m: MIXED, base: UP }); }
/** One grove: gravel between two strips of low gray plants, a lawn through its middle and benches. */
for (const [x0, x1] of [[-34.4, -12.2], [29.2, 51.4]]) for (const y0 of [64.4, 92.6]) {
  k.area(GRANITE, box(x0, y0, x1, y0 + 18.2), 0.085); lawn(x0 + 1.6, y0 + 7.4, x1 - 1.6, y0 + 10.8, 0.12); for (const [a, b] of [[1.6, 6], [12.2, 16.6]]) for (const [p, q] of [[x0 + 1.4, (x0 + x1) / 2 - 1.1], [(x0 + x1) / 2 + 1.1, x1 - 1.4]]) { bed(box(p, y0 + a, q, y0 + b), SAGE, { step: 1.15, high: 0.7 }); k.leafy([[p, y0 + b + 0.2], [q, y0 + b + 0.2]], { wide: 0.45, high: 0.35, m: "paint #6a8450" }); }
  for (const u of [0.27, 0.73]) for (const a of [6.8, 11.5]) bench(x0 + (x1 - x0) * u, y0 + a); lamp(x1 - 0.8, y0 + 5); lamp(x0 + 0.8, y0 + 13);
}
for (const s of [-1, 1]) { const X = (v) => 8.5 + s * v, w = (a, c, y0, y1) => k.area(PAVE, box(X(a), y0, X(c), y1), 0.1); w(18.2, 46.6, 86.1, 88.5); w(18.2, 20.8, 72.2, 74.6); w(18.2, 20.8, 100.2, 102.6); w(42.8, 46.6, 72.2, 74.6); w(42.8, 46.6, 100.2, 102.6); w(15.1, 46.6, 59.4, 61.8); w(30.6, 33, 61.8, 64.4); w(30.6, 33, 82.6, 86.1); w(30.6, 33, 88.5, 92.6); }
// The long walks on both sides, from the parking to the north lawn.
for (const x of [-40, 55.4]) { const W = (y0, y1) => { pave(x - 1.5, y0, x + 1.5, y1); for (let y = y0 + 3; y < y1; y += 3) k.quad("concrete #b3a594", ...[[x - 1.5, y], [x + 1.5, y], [x + 1.5, y + 0.05], [x - 1.5, y + 0.05]].map((p) => [...p, g(x, y) + 0.112])); }; W(-64, 6.6); W(29.6, 128); if (x > 0) W(6.6, 29.6); for (let y = -56; y < 126; y += 16) if (x > 0 || y < 4 || y > 31) lamp(x + (x > 0 ? 2.1 : -2.1), y); for (const q of [-1, 1]) for (const [a, b] of [[-62, -16], [66, 112]]) k.leafy([[x + q * 2.6, a], [x + q * 2.6, b]], { wide: 0.6, high: 0.5, m: "paint #5b7845" }); }
pave(-78, 87.8, -41.5, 90); pave(56.9, 87.8, 100, 90); pave(-79, -66.2, 106, -63.8); pave(-41.4, -22.8, -36, -20.6); pave(47, -22.8, 54, -20.6);

// ---- Between the pool and the north lawn ----

pave(-41.4, 118, 57, 128.6); joints(-41.4, 118, 57, 128.6, 3.4); pave(-9.8, 110.4, 26.8, 118); for (const s of [-1, 1]) { const X = (v) => 8.5 + s * v; k.hold([[X(13.4), 118.4], [X(46), 118.4]], Z(0.62), { m: WALL, cap: COPE, joint: WALL, thick: 0.4, deep: 0.3 }); bed(box(X(14), 112.6, X(45.6), 117.6), DESERT, { step: 1.35, high: 0.7 }); planter(X(20), 121.2, X(46), 124.6, 0.4, { m: MIXED }); bowl(X(12.4), 118.6); lamp(X(10.4), 118.6); lamp(X(18), 126.4); for (const v of [26, 38]) bench(X(v), 126); }
planter(4, 120, 13, 126.2, 0.45); { const r = box(-0.8, 111.2, 17.8, 117.2); k.area(SOIL, r, 0.12); for (const [a, b, m] of [[111.4, 113.8, REDS], [114.6, 117, MIXED]]) flowers(box(-0.6, a, 17.6, b), m, { step: 0.56 }); k.hold([[-0.8, 114.2], [17.8, 114.2]], g(8, 114) + 0.95, { m: WALL, cap: COPE, joint: WALL, thick: 0.4, deep: 0.3 }); for (const x of [5, 12]) bench(x, 110.4, 0, 2.8); }

// ---- The north lawn, down to Main Street ----

lawn(-78, 128.6, 100, 139); for (const [x0, x1] of [[-37.6, -0.6], [17.8, 54.6]]) for (const [y0, y1] of [[151, 186], [190, 226]]) { lawn(x0, y0, x1, y1); edge(x0, y0, x1, y1, 0.13); } for (const [y0, y1] of [[139, 187], [189.4, 240]]) { lawn(-72, y0, -42, y1); lawn(59, y0, 100, y1); lawn(1.6, y0 + 8, 15.6, y1 - 14); }
pave(-42, 186.2, 59, 189.8); pave(-0.6, 139, 1.6, 246); pave(15.6, 139, 17.8, 246); pave(-41.6, 139, -38, 246); pave(55, 139, 59, 246); pave(-79, 240, 106, 247, PALE); pave(-78, 187, -42, 189.4); pave(59, 187, 100, 189.4); joints(-42, 240, 59, 247, 3.5);
for (const [x0, x1] of [[-37.6, -0.6], [17.8, 54.6]]) for (const [y0, y1] of [[139, 151], [226, 240]]) { k.area(MULCH, box(x0, y0, x1, y1), 0.07); edge(x0, y0, x1, y1, 0.14); if (y0 < 200) for (let x = x0 + 2.4; x < x1; x += 4) for (const y of [142, 145.2, 148.4]) { k.bar("paint #e9e4da", k.on(x, y, 0), k.on(x, y, 0.9), 0.16); k.bush(x, y, 1.35, 2.2, "paint #4b6d35", { z: g(x, y) + 0.7, sides: 9, rings: 4 }); for (let i = 0; i < 7; i++) { const a = roll(x * 3 + y + i) * TAU, z = 1.2 + 1.2 * roll(i * 5 + x); k.bush(x + 1.28 * cos(a), y + 1.28 * sin(a), 0.1, 0.18, "paint #e8892a", { z: g(x, y) + z, sides: 5, rings: 2 }); } } }
for (const [x0, x1] of [[4, 13]]) for (const [y0, y1] of [[140, 146], [230, 238]]) planter(x0, y0, x1, y1, 0.4, { m: MIXED }); for (const [x0, x1] of [[-36, -4], [21, 53]]) { flowers(box(x0, 242.6, x1, 244.2), MIXED, { step: 0.7 }); for (let x = x0 + 4; x < x1; x += 9) bench(x, 241.2); }

// ---- The way to the service door, and the parking ----

pave(19.8, -64, 24.4, -47.9, "concrete #c4beb4"); pave(19.8, -47.3, 24.4, -39.4, "concrete #c4beb4"); k.prism(WALL, box(19.6, -48, 24.6, -47.3), UP - 0.3, Z(TERRACE + 0.12)); k.hold([[19.8, -47.6], [24.6, -47.6]], Z(TERRACE + 1), { m: WALL, cap: COPE, joint: WALL, thick: 0.3, deep: 0.3, foot: () => UP }); for (const x of [19.6, 24.6]) k.hold([[x, -47.8], [x, -62]], (px, py) => Z(0.35 + max(0, (py + 62) / 14) * 1.05), { m: WALL, cap: COPE, joint: WALL, thick: 0.34, deep: 0.3 }); pave(25.4, -64, 29.4, -47.9); k.stairs([27.4, -50.8], [27.4, -47.4], 3.6, { m: PALE, from: Z(0.1), to: Z(TERRACE + 0.1), rail: IRON });
{
  k.area(ASPHALT, box(-79, -139, 27, -66.2), 0.05, { cell: 30 }); k.area(ASPHALT, box(27, -96, 106, -66.2), 0.05, { cell: 30 }); k.area(ASPHALT, box(60, -139, 106, -96), 0.05, { cell: 30 }); let seed = 31; const row = (pts, off, o = {}) => k.bays(pts, off, { seed: seed++, full: 0.5, h: 0.09, deep: 5, stops: false, ...o });
  row([[-70, -66.6], [18, -66.6]], -0.2); row([[32, -66.6], [96, -66.6]], -0.2); for (const x of [-60, -41, -21, -1.5]) { const r = box(x - 1.1, -133, x + 1.1, -80); k.area(MULCH, r, 0.12); k.curb([...r, r[0]], { m: CURB, h: 0.2 }); row([[x + 1.1, -132], [x + 1.1, -81]], -0.1); row([[x - 1.1, -132], [x - 1.1, -81]], 0.1); for (let y = -130; y < -82; y += 5.5) k.bush(x, y, 0.8, 0.9, GREENS[floor(-y) % 3], { sides: 7, rings: 3 }); k.mast(x, -106, 0, { tall: 7, m: IRON }); }
  row([[-78, -132], [-78, -81]], -0.1); row([[17.4, -132], [17.4, -81]], 0.1); for (const x of [84]) { const r = box(x - 1.1, -133, x + 1.1, -80); k.area(MULCH, r, 0.12); k.curb([...r, r[0]], { m: CURB, h: 0.2 }); row([[x + 1.1, -132], [x + 1.1, -81]], -0.1); row([[x - 1.1, -132], [x - 1.1, -81]], 0.1); k.mast(x, -106, 0, { tall: 7, m: IRON }); }
}
// Each triangle goes to the model on its side of the line south of the pool.
for (const p of k.s.sets.values()) { const keep = []; for (let i = 0; i < p.length; i += 9) if ((-(p[i + 2] + p[i + 5] + p[i + 8]) / 3 > SPLIT) === (part === "north")) for (let j = 0; j < 9; j++) keep.push(p[i + j]); p.length = 0; for (const v of keep) p.push(v); }
for (const [m, p] of [...k.s.sets]) if (!p.length) k.s.sets.delete(m);
void [atan2, hypot]; k.save(out);
