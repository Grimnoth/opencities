// The grounds of the Jordan River Utah Temple: the long lawn with the name stone and the steel fence, the round fountain and its plaza, gardens, walks, drives, the sunken loading court and the tree-lined parking.
// The outlines of lawns, gardens, walks and drives come from OpenStreetMap, saved in jordan-river-temple-grounds.json. The fountain, benches, planters, name stone, fence, gate piers and lamps follow openly licensed photos on Wikimedia Commons, and the slope is the map's own.
// Which spaces are taken and which flower stands where are typical, not recorded.
//   node site/scripts/art/jordan-river-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { gon, rect, roll, smooth } from "./temple-kit.mjs";
import { beside, BLOOMS, reachTo, site, walked, within } from "./south-jordan-parts.mjs";
import { greens } from "./south-jordan-greens.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/jordan-river-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("jordan-river-temple-grounds.json", import.meta.url), "utf8"));
// The loading court is 5 meters deep. The map's ground slopes down to it from all around, so what lies beside it is kept level.
const PIT = [[-6.8, 13.6], [20.6, 13.6], [20.6, 32], [-6.8, 32]], RAMP = [[20.6, 19.6], [27, 19.8], [37.1, 20.3], [45.7, 25.6], [51.3, 33.6], [54.3, 36.9], [46.4, 36.9], [44.4, 33], [39.3, 28.3], [32.8, 26.5], [27.4, 26.1], [20.6, 25.8]];
const level = (g, x, y) => { if (y < 10 || y > 56 || x < -45 || x > 62 || within([x, y], PIT)) return g; const t = min(1, max(0, (y - 10) / 4), (56 - y) / 10, (x + 45) / 12, (62 - x) / 12), ramp = within([x, y], RAMP) || reachTo([x, y], RAMP) < 0.05 ? max(0, 1 - max(0, x - 20.6) / 30) * 3.6 : 0; return max(g, -0.45 - (1 - t) * 6 - ramp); };
// The plaza around the fountain is level with the entrance. The drive east of it lies six steps lower.
const PLAZA = [[60.4, -21.6], [61, -23.3], [62.2, -24.7], [65, -25.7], [66.9, -27.1], [70.4, -28.8], [72.1, -29.1], [72.8, -27.4], [72.9, -25], [71.6, -24.4], [71.6, -16.2], [72.9, -15.6], [72.8, -13.2], [71.8, -11.5], [69.5, -11.9], [67.7, -12.5], [66.4, -13.4], [65.6, -14.6], [63.5, -15.1], [61.5, -16.1], [60.2, -19.2]], HIGH = 0.5;
let plaza = false;
const p = site({ place: "us/south-jordan", at: [40.56617, -111.931427], from: plan.from, land: (g, x, y) => (plaza ? HIGH : level(g, x, y)) }), { k, ground } = p;

const PALE = "concrete #cdc8bd", DRIVE = "concrete #bdb9b0", LOT = "concrete #a9a69e", CURB = "concrete #c9c5bb", STONE = "stone #ddd5c5", CAST = "stone #d9d1c2", STEEL = "metal #8d979c", MULCH = "dull #5b4536", WATER = "metal #6f8f98", FOAM = "lamp #eef5f8", DARK = "metal #3b332d";
const ROSES = [[0.34, 0.5, 0.75, undefined, BLOOMS[0]], [0.2, 0.45, 0.6, "dull #4c7039", BLOOMS[2]], [0.2, 0.5, 0.65, "dull #577a41", BLOOMS[1]], [0.12, 0.45, 0.5, "dull #6b3b3f"], [0.14, 0.4, 0.5, "dull #7b8f68", BLOOMS[4]]], SHRUBS = [[0.3, 0.85, 1.0], [0.22, 0.6, 0.65, "dull #6a3a3e"], [0.2, 0.7, 0.8, "dull #6f8548"], [0.14, 0.75, 1.1, "dull #41603a", BLOOMS[2]], [0.14, 0.45, 0.4, "dull #7d9a5a"]];

// ---- The paving under it all, and the drives ----

p.area(LOT, [[-199.2, -94.6], [189.9, -95.5], [189.9, 55.4], [73, 55.6], [72.8, 130.6], [-91.7, 131], [-92, 55.4], [-199, 55.6]], 0.04);
const LOOP = [[-187.7, -8.5], [-172.5, -8.5], [-112, -8.4], [-58.1, -8.2]], ring = [[-58.4, -31.4], [-57, -39.7], [-52.4, -59.1], [-45.6, -76.6], [-41.9, -84.3], [-20, -84.4], [15, -84.2], [45, -84], [66, -83.9], [70.8, -83.9], [77.1, -56.4], [77.1, -48.2], [77.6, -39.6], [79.6, -27], [80.1, -11.4], [79.4, -1.6], [78.3, 11.4], [77.2, 19.8], [70.6, 39.7], [66.7, 43.6], [53.9, 43.6], [7.4, 43.7], [-39.9, 43.9], [-44.6, 44.1], [-46.9, 35.2], [-53.1, 14.7], [-56.8, -2.2], [-58.1, -8.2], [-59.2, -13.3], [-59.1, -27.3]];
p.band(DRIVE, smooth(ring, 4, true), 7.4, 0.065, { closed: true }); p.band(DRIVE, smooth(plan.loop, 2.5), 7.2, 0.07);
p.band(DRIVE, LOOP, 6.8, 0.06); p.band(DRIVE, LOOP.map(([x]) => [x, -31.4]), 6.8, 0.06); for (const y of [11.4, -52.2]) p.band(DRIVE, [[79, y], [110, y], [140, y], [165, y], [189.9, y]], 7, 0.06);
// Joints in the slabs of the drive around the temple.
for (const { at, n } of walked(smooth(ring, 4, true), 4.6, { closed: true })) p.up("concrete #a39f96", [-0.03, 0.03].flatMap((o, i) => (i ? [3.6, -3.6] : [-3.6, 3.6]).map((v) => [at[0] + n[0] * v + n[1] * o, at[1] + n[1] * v - n[0] * o])), 0.082);

// ---- Lawns ----

for (const l of plan.lawns) { p.lawn(l); p.curb(l, { h: 0.13, w: 0.16 }); }
p.lawn(plan.field, { cell: 6 }); for (const v of plan.verges) { p.lawn(v, { cell: 4 }); p.curb(v, { h: 0.17 }); }
// More lawn where the photos have it: a strip on the south, corners by the street, and strips along the walls.
for (const [a, b, c, d] of [[-198, -94.3, 65, -92.6], [-91.4, 128.9, 72.4, 130.4]]) p.lawn([[a, b], [c, b + (c > 60 && b < 0 ? -0.8 : 0)], [c, d], [a, d]], { cell: 6 });

// ---- Walks ----

p.band(PALE, smooth(plan.ringWalk, 3, true), 2.3, 0.115, { closed: true }); for (const { at, n } of walked(smooth(plan.ringWalk, 3, true), 2.2, { closed: true })) p.up("concrete #b3aea3", [[-1.15, -0.025], [1.15, -0.025], [1.15, 0.025], [-1.15, 0.025]].map(([v, o]) => [at[0] + n[0] * v + n[1] * o, at[1] + n[1] * v - n[0] * o]), 0.13);
for (const [i, w] of plan.walks.entries()) p.walk(w.length > 4 && i > 1 ? smooth(w, 3) : w, i < 2 || i === 8 || i === 9 ? 2.6 : 2.1, { h: 0.125 });

// ---- The gardens ----

for (const [r, mix] of [[plan.gardenNorth, SHRUBS], [plan.gardenSouth, SHRUBS], [plan.entryBed, ROSES]]) p.planting(r, { mix, every: 1.95, keep: (x, y) => hypot(x - 63.6, y + 60.5) > 1.6 });
// The two sides of the island around the fountain: low shrubs inside a ring of flowers.
for (const r of [plan.islandNorth, plan.islandSouth]) { p.planting(r, { mix: [[0.35, 0.6, 0.6], [0.25, 0.5, 0.5, "dull #6a3a3e"], [0.25, 0.5, 0.55, "dull #7d9a5a", BLOOMS[2]], [0.15, 0.7, 0.9, "dull #41603a"]], every: 1.35 }); for (const { at } of walked(k.inset(r, 0.62), 0.62, { closed: true })) if (within(at, r)) p.bush(...at, 0.3, 0.34, { bloom: BLOOMS[floor(roll(at[0] + at[1]) * 3)] }); }
for (const [x, y] of [[69.5, -7], [69.4, -33.4]]) p.conifer(x, y, 2.6, { r: 1.05, m: "dull #4a6b3c", tiers: 5 });
// The bed at the head of the lawn: two squares of clipped shrubs, dark leaves between them, and benches on the paving in front.
{
  const [N, S, M] = [[[86.8, -13.6], [91, -13.6], [91, -8.6], [86.8, -8.6]], [[86.8, -32], [91, -32], [91, -27], [86.8, -27]], [[90.4, -26.9], [93.1, -26.9], [93.5, -20.3], [93.1, -13.7], [90.4, -13.7]]];
  p.lawn(plan.fieldBed);
  for (const r of [N, S]) { p.area(MULCH, r, 0.12); for (let x = 87.4; x < 90.8; x += 1.05) for (let y = r[0][1] + 0.65; y < r[2][1] - 0.3; y += 0.95) p.bush(x, y, 0.5, 0.75, { m: "dull #5a7440" }); }
  p.area(MULCH, M, 0.12); for (let x = 90.95; x < 93; x += 0.85) for (let y = -26.3; y < -14; y += 0.82) p.bush(x, y, 0.42, 0.5, { m: "dull #703a44" });
  const rim = [[86.6, -32.2], [91.3, -32.2], [93.4, -27], [93.8, -20.3], [93.4, -13.6], [91.3, -8.4], [86.6, -8.4]]; p.curb(rim, { h: 0.18, closed: false, w: 0.3 }); p.walk([[86.4, -20.3], [90.3, -20.3]], 13, { h: 0.14 });
  for (const y of [-24.8, -22, -18.6, -15.8]) p.seat(89.7, y, 90); for (const y of [-26.2, -14.4]) p.bowl(88, y, 0.7);
}
// The long garden between the two western walks.
p.area("dull #678346", plan.median, 0.09); p.curb(plan.median); { const bed = [[-72, -24.2], [-72, -15.4], [-170, -15.3], [-170, -24]]; p.planting(bed, { mix: [[0.4, 0.9, 1.1], [0.25, 0.75, 0.8, "dull #6a3a3e"], [0.2, 0.7, 0.75, "dull #7d8f4e"], [0.15, 0.5, 0.5, "dull #4c7039", BLOOMS[1]]], every: 2.6, edge: null }); for (const { at } of walked(bed, 0.8, { closed: true })) p.bush(...at, 0.36, 0.38, { m: floor(at[0] / 9 + 40) % 2 ? "dull #7d9a5a" : "dull #4c7039" }); }

// ---- Planting along the walls ----

const strip = (a, b, d, o) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; p.planting([a, b, [b[0] + n[0] * d, b[1] + n[1] * d], [a[0] + n[0] * d, a[1] + n[1] * d]], { mix: ROSES, every: 1.05, clear: 0.4, ...o }); };
strip([31, -53.9], [-22.6, -54], -2.4, { mix: SHRUBS, every: 1.35 });
// The paving before the carved words at the southeast corner, with three benches of granite and roses in front.
p.area(PALE, [[31.4, -56.2], [45.4, -56.2], [45.4, -53.2], [31.4, -53.2]], 0.12, 3); strip([45.4, -56.4], [31.4, -56.4], -1.7, { every: 0.8, clear: 0.3 });
for (const x of [35.2, 38.4, 41.6]) { const g = ground(x, -55) + 0.12; for (const e of [-0.6, 0.6]) k.box("stone #857a74", x + e, -55, 0.3, 0.42, g, g + 0.4); k.box("stone #8f847d", x, -55, 1.9, 0.5, g + 0.4, g + 0.54); } strip([-23.2, -53], [-23.2, -15], 2.6); strip([-23.2, 7.6], [-23.2, 13], 2.6); strip([44, -29], [44, -53], 2.4, { mix: SHRUBS, every: 1.3 }); strip([-22.6, 13.9], [-7.6, 13.9], 2.4, { mix: SHRUBS, every: 1.4 });
for (const y of [-19, -26, -39, -46.5]) p.conifer(-25.2, y, 3.6, { r: 0.95 }); for (const [x, y] of [[-24.4, -32.2], [-24.4, 9.8], [-24.4, -15.4]]) p.conifer(x, y, 3.2, { r: 0.42, m: "dull #35543a", thin: true });

// ---- The court by the western door: benches, planters and bollards ----

{ const c = [[-32.6, -14.2], [-22.9, -14.2], [-22.9, 7.2], [-32.6, 7.2]]; p.area(PALE, c, 0.12, 3); for (let y = -12; y < 7; y += 2.1) p.up("concrete #b3aea3", [[-32.6, y], [-22.9, y], [-22.9, y + 0.05], [-32.6, y + 0.05]], 0.135); for (const x of [-29.4, -26.2]) p.up("concrete #b3aea3", [[x, -14.2], [x + 0.05, -14.2], [x + 0.05, 7.2], [x, 7.2]], 0.135);
  for (const y of [-9.8, -7, -4.2, 3.6]) p.seat(-31.6, y, 90); for (const [x, y] of [[-24, 2.3], [-24.2, -3.6], [-24, 4]]) p.bowl(x, y, 0.72); for (const y of [-12.6, -8.4, -2.6, 1.6, 6]) p.bollard(-32.3, y); p.bin(-31.8, 1); p.bin(-31.7, -12);
  p.planting([[-37, -10.6], [-33.1, -10.6], [-33.1, 6.4], [-36, 6.4]], { mix: ROSES, every: 1, clear: 0.35 }); }

// ---- The plaza, and the round fountain with its wide rim ----

const F = [65.5, -20.25];
plaza = true;
{
  const [x, y] = F, g = ground(x, y), at = (r, a, z) => [x + r * cos(a), y + r * sin(a), g + z], TILE = "concrete #aaa296", TILE2 = "concrete #b9b1a3";
  // Brown pavers in rings, and in squares out to the walls.
  for (let r = 4.1, i = 0; r < 5.5; r += 0.7, i++) k.disc(i % 2 ? TILE : TILE2, x, y, r, r + 0.7, 0.155, 56); p.area((i, j) => ((i + j) & 1 ? TILE : TILE2), PLAZA, 0.1, 1.5);
  k.post(STONE, x, y, [[3.95, -0.4], [3.98, 0.5], [4.04, 0.56], [4.04, 0.66], [3.12, 0.66], [3.1, 0.6], [3.1, -0.1]], 64, { cap: false }); k.post("metal #3c4a4e", x, y, [[3.11, 0.42], [3.08, 0.2]], 48, { cap: false }); k.post(WATER, x, y, [[3.11, 0.3], [2.2, 0.31], [1, 0.31]], 48);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, d = 0.012; for (const [p0, p1] of [[4.05, 3.12]]) k.quad("concrete #b5ab9a", at(p0, a - d / 3, 0.664), at(p0, a + d / 3, 0.664), at(p1, a + d / 2.4, 0.664), at(p1, a - d / 2.4, 0.664)); }
  // A tall geyser of white water, four lower ones, and twelve thin arcs from the rim.
  const spout = (px, py, r, h) => { const G = (q, z, s) => [gon(px, py, q, 9, s * 23), g + z]; k.skin(FOAM, [G(r * 1.5, 0.3, 0), G(r * 1.1, 0.3 + h * 0.2, 1), G(r * 1.25, 0.3 + h * 0.42, 2), G(r * 0.85, 0.3 + h * 0.66, 3), G(r * 0.55, 0.3 + h * 0.86, 4), G(r * 0.12, 0.3 + h, 5)]); k.disc("paint #dfe9ec", px, py, 0, r * 2.6, 0.33, 14); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = r * (1 + roll(i + px)), z = 0.3 + h * (0.25 + 0.6 * roll(i * 3 + py)); k.box(FOAM, px + q * cos(a), py + q * sin(a), 0.05, 0.05, g + z, g + z + 0.09, i * 40); } };
  spout(x, y, 0.27, 2.5); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; spout(x + 1.02 * cos(a), y + 1.02 * sin(a), 0.2, 1.2); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU, P = (t) => at(2.92 - 1.35 * t, a, 0.5 + 3.6 * t * (1 - t) - 0.2 * t); k.bar(DARK, at(2.98, a, 0.28), at(2.9, a, 0.56), 0.05); for (let j = 0; j < 8; j++) p.rod(FOAM, P(j / 8), P((j + 1) / 8), 0.055 - j * 0.002); k.disc("paint #dfe9ec", x + 1.57 * cos(a), y + 1.57 * sin(a), 0, 0.17, 0.33, 8); }
  k.lamps.push([x, y, 1, "water"]);
  // Walls hold the plaza on both sides of six steps, with planters and benches along their top.
  const wall = (list) => { for (let i = 0; i + 1 < list.length; i++) { const [a, b] = [list[i], list[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; k.prism(STONE, rect(...c, l + 0.3, 0.42, turn), HIGH - 2.4, HIGH + 0.2); k.prism("stone #e8e1d3", rect(...c, l + 0.36, 0.5, turn), HIGH + 0.2, HIGH + 0.27, { base: true }); } };
  wall(PLAZA.slice(0, 10)); wall(PLAZA.slice(10));
  for (let i = 0; i < 6; i++) k.box(i % 2 ? "stone #bdb6aa" : "stone #c6bfb3", 71.6 + (i + 0.5) * 0.37, -20.3, 0.37, 7.8, HIGH - 2.4, HIGH + 0.1 - i * 0.135);
  for (const y of [-24.05, -16.55]) { const q = [[71.5, HIGH + 1], [73.9, HIGH + 0.2]]; for (const h of [0, -0.4]) k.bar("metal #b99a5c", [q[0][0], y, q[0][1] + h], [q[1][0], y, q[1][1] + h], 0.05); for (const [a, z] of q) k.bar("metal #b99a5c", [a, y, z], [a, y, z - 1], 0.05); }
  for (const s of [-1, 1]) { p.bowl(71.7, y + s * 4.9, 0.8); p.seat(71.4, y + s * 6.5, 90); p.bowl(71.2, y + s * 8, 0.8); p.bowl(x - 2.4, y + s * 4.6, 0.8); p.seat(x + 0.4, y + s * 4.9, s > 0 ? 0 : 180); p.seat(x + 3.2, y + s * 5.4, s > 0 ? -20 : 200); }
  plaza = false; for (const s of [-1, 1]) p.bowl(74.9, y + s * 4.6, 0.8);
  for (const s of [-1, 1]) for (const [a, b] of [[60.4, 4.2], [59.2, 6.6], [59.9, 9.2]]) p.bollard(a, y + s * b);
}
p.area("concrete #b27562", [[44.8, -24.4], [47.4, -23.8], [49.2, -21], [49.2, -19.6], [47.4, -16.8], [44.8, -16.2]], 0.15, 3);
// The floor of the entrance under the canopy, and flowers beside it.
p.area(PALE, [[44.7, -28], [49.4, -28], [51.2, -34], [52.7, -36.6], [56.6, -34.6], [54.1, -28], [53, -21.6], [53, -18.5], [54.3, -11.8], [56.8, -5.5], [52.9, -3.7], [50.6, -8.6], [49.2, -13.2], [44.7, -13.2]], 0.13, 3);
for (const s of [-1, 1]) p.planting(s > 0 ? [[45.4, -11.6], [48.7, -12.2], [49.6, -8.8], [45.4, -8]] : [[45.4, -29], [48.8, -28.6], [50.4, -33.2], [45.4, -33.6]], { mix: ROSES, every: 0.85, clear: 0.3 });
for (const y of [-29.6, -11]) for (let i = 0; i < 3; i++) p.bollard(54.6 - i * 0.1 + abs(y + 20.2) * 0.13, y + i * 2.4 * (y < -20 ? -1 : 1) * 0.8);

// ---- The loading court on the north ----

{ const wall = (a, b, high = 0.75) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 4)); for (let i = 0; i < n; i++) { const [u, v] = [i, i + 1].map((j) => [0, 1].map((q) => a[q] + ((b[q] - a[q]) * j) / n)), c = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], turn = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; k.prism("concrete #d3cec3", rect(...c, l / n + 0.01, 0.35, turn), -5.6, high - 0.45); k.prism("concrete #c2bdb2", rect(...c, l / n + 0.01, 0.5, turn), high - 0.45, high - 0.33, { base: true }); } }; p.area("concrete #aaa69d", PIT, 0.06, 5); wall([-6.8, 13.6], [-6.8, 32]); wall([-6.8, 32], [20.6, 32]); wall([20.6, 32], [20.6, 25.9]); wall([20.6, 19.5], [20.6, 13.6]);
  p.area("concrete #b6b2a9", RAMP, 0.1, 5); const rail = [[-6.8, 13.8], [-6.8, 32], [20.6, 32], [20.6, 26]]; for (const { at } of walked(rail, 1.4)) k.bar(DARK, [...at, 0.4], [...at, 1.35], 0.05); for (let i = 0; i < 3; i++) for (const z of [0.85, 1.35]) k.bar(DARK, [...rail[i], z], [...rail[i + 1], z], 0.045);
  // Tall green boxes behind the hedge that hides it.
  for (const [x, y, w, d] of [[-3.6, 27, 3.6, 2.2], [1.4, 27.4, 3.2, 2.2]]) { const g = ground(x, y); k.box("paint #4e6250", x, y, w, d, g, g + 2.1); k.box("paint #3d4e40", x, y, w + 0.1, d + 0.1, g + 2.1, g + 2.2); }
  k.hedge([[-8.2, 14], [-8.2, 33.4], [21.8, 33.4], [21.8, 27.4]], { wide: 1.3, high: 1.9, m: "dull #44643a" }); }

// ---- The parking lots ----

const garage = (line, { w = 4.6, walk = true, sides = [1, -1], mix, full = 0.38 } = {}) => {
  const L = beside(line, w / 2), R = beside(line, -w / 2), bed = [...R, ...L.slice().reverse()]; p.area(MULCH, bed, 0.11); p.curb(bed, { h: 0.19 }); if (walk) p.band(PALE, line, 1.4, 0.15);
  for (const s of [-1, 1]) for (const { at } of walked(beside(line, (s * (w + (walk ? 1.4 : 0))) / 4), 2.45, { from: 0.9 })) { const v = roll(at[0] * 3 + at[1]); if (v < 0.82) p.bush(...at, 0.42 + 0.22 * roll(at[1]), 0.45 + 0.35 * roll(at[0]), { m: mix?.[floor(v * mix.length)] ?? (v < 0.2 ? "dull #6a3a3e" : undefined) }); }
  p.row(line, { sides, from: w / 2 + 0.1, full });
};
for (const l of plan.stripsWest) garage(l); for (const l of plan.stripsEast) garage(l.filter(([, y]) => y > 14 || y < -55), { w: 4.2 });
garage(smooth(plan.arcs[0], 4), { w: 3.4 }); garage(smooth(plan.arcs[1], 4), { w: 3.4 }); garage(smooth(plan.arcs[2], 4), { w: 3.2, sides: [-1], walk: false });
garage([[-61.5, 68], [-61.5, 116]], { w: 3, walk: false }); garage([[77, 53], [120, 53.4], [176, 53.6]], { w: 2.6, walk: false, sides: [-1] });
// Rows along the walls and beside the lawn west of the temple.
for (const [l, sides] of [[[[-186, -92.4], [-31, -92.5]], [1]], [[[-28, -92.4], [62, -92.6]], [1]], [[[80, -93.2], [172, -93.4]], [1]], [[[-172, 53.4], [-66, 53]], [-1]], [[[-88, 128.6], [66, 128.8]], [-1]], [[[-81.8, 118], [-81.8, 62]], [1]], [smooth([[-37, -78], [-43, -62], [-47, -48], [-49.2, -36]], 4), [1]], [smooth([[-49, -4], [-45.6, 12], [-41, 27], [-36.4, 38]], 4), [1]], [[[-9, 53.9], [27, 53.9]], [-1]]]) p.row(l, { sides, full: 0.32 });
for (const [x, y, t] of [[-74, 20, 0], [-100, 20, 0], [-126, 20, 0], [-152, 20, 0], [-74, -58, 0], [-100, -58, 0], [-126, -58, 0], [-152, -58, 0], [-30, 78.8, 90], [8, 84.2, 90], [45, 79.8, 90], [-30, 104.5, 90], [8, 109, 90], [45, 104.8, 90], [110, 27, 0], [136, 27, 0], [161, 27, 0], [109, -72, 0], [135, -72, 0], [160, -72, 0]]) p.lot(x, y, t);
// Yellow hatching beside the spaces nearest the doors, and crossings.
for (let i = 0; i < 7; i++) p.up("paint #d9a53c", [[-50.6, -9.6 + i * 0.62], [-54.8, -9.1 + i * 0.62], [-54.8, -8.98 + i * 0.62], [-50.6, -9.48 + i * 0.62]], 0.1); for (const y of [-27.4, -13.2]) for (let i = 0; i < 9; i++) p.up("paint #e9e7e0", [[-55.4 - i * 0.85, y - 1.3], [-55 - i * 0.85, y - 1.3], [-55 - i * 0.85, y + 1.3], [-55.4 - i * 0.85, y + 1.3]], 0.1);

// ---- Lamps, trees' small neighbors ----

for (const { at, n } of walked(smooth(plan.ringWalk, 3, true), 23, { closed: true, from: 8 })) if (at[0] < 50) p.trumpet(at[0] + n[0] * 1.6, at[1] + n[1] * 1.6);
for (const s of [1, -1]) for (let x = 90; x < 186; x += 16) p.trumpet(x, s > 0 ? 0.1 : -41.4, 4.6); for (let x = -76; x > -178; x -= 20) { p.trumpet(x, -11.6, 4.8); p.trumpet(x, -28.6, 4.8); }
for (const s of [1, -1]) for (const x of [100, 124, 148, 172]) p.seat(x, s > 0 ? 3.7 : -44.7, s > 0 ? 0 : 180);

// ---- The street front: the name stone, the steel fence with its hanging curves, piers, and a gatehouse on each side ----

/** A fence of thin gray steel: posts, bars, a chain of curves hanging from the top and small ones rising from the foot. */
function steel(points, { high = 2.05, every = 1.3 } = {}) {
  const posts = walked(points, every), P = (q, z) => k.on(...q, z);
  for (const [i, a] of posts.entries()) {
    k.bar(STEEL, P(a.at, -0.1), P(a.at, high + 0.12), 0.065); const b = posts[i + 1]; if (!b) continue; const q = (t) => [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t]; for (const z of [0.14, high]) p.rod(STEEL, P(q(0), z), P(q(1), z), 0.05);
    for (let j = 1; j < 6; j++) p.rod(STEEL, P(q(j / 6), 0.14), P(q(j / 6), high), 0.026);
    for (const [u, v, d] of [[0, 1, 0.72], [0.5, 1.5, 0.45]]) for (let j = 0; j < 5; j++) { const [t, r] = [j, j + 1].map((n) => u + ((v - u) * n) / 5); if (r > 1.001 && i === posts.length - 2) continue; const z = (n) => high - 0.03 - d * (1 - ((n - (u + v) / 2) / ((v - u) / 2)) ** 2); p.rod(STEEL, P(q(t), z(t)), P(q(r), z(r)), 0.026); }
    for (let j = 1; j < 6; j += 2) for (const s of [-1, 1]) { p.rod(STEEL, P(q(j / 6), 0.62), P(q(j / 6 + s * 0.045), 0.3), 0.022); p.rod(STEEL, P(q(j / 6 + s * 0.045), 0.3), P(q(j / 6 + s * 0.13), 0.15), 0.022); }
  }
}
/** A pier of cast stone, pressed into flutes whose tops hang down between the ridges, like the temple's own walls. */
function pier(x, y, w = 2.6, turn = 90, { high = 2.6, bays = 3 } = {}) {
  const a = (turn * PI) / 180, c = [cos(a), sin(a)], P = (u, v, z) => [x + c[0] * u - c[1] * v, y + c[1] * u + c[0] * v, ground(x, y) + z], spots = []; for (let b = 0; b < bays; b++) { const u0 = -w / 2 + (w * b) / bays, s = w / bays, r = 0.1; spots.push([u0, 0, high], [u0 + r, 0, high]); for (let i = 1; i < 6; i++) { const t = i / 6, h = 1 - (2 * t - 1) ** 2; spots.push([u0 + r + (s - 2 * r) * t, -0.12 * h, high - 0.42 * h * sqrt(h)]); } spots.push([u0 + s - r, 0, high], [u0 + s, 0, high]); }
  for (const f of [1, -1]) for (let i = 0; i + 1 < spots.length; i++) { const [A, B] = [spots[i], spots[i + 1]], q = f > 0 ? [A, B] : [B, A], V = (s) => -f * (0.45 + s[1]); k.quad(CAST, P(q[0][0], V(q[0]), -0.6), P(q[1][0], V(q[1]), -0.6), P(q[1][0], V(q[1]), q[1][2]), P(q[0][0], V(q[0]), q[0][2])); }
  for (let i = 0; i + 1 < spots.length; i++) { const [A, B] = [spots[i], spots[i + 1]]; k.quad("stone #e6dfd0", P(A[0], -0.45 - A[1], A[2]), P(B[0], -0.45 - B[1], B[2]), P(B[0], 0.45 + B[1], B[2]), P(A[0], 0.45 + A[1], A[2])); } for (const e of [-1, 1]) { const q = [P((e * w) / 2, -0.45, -0.6), P((e * w) / 2, 0.45, -0.6), P((e * w) / 2, 0.45, high), P((e * w) / 2, -0.45, high)]; k.quad(CAST, ...(e > 0 ? q : q.reverse())); }
}
{
  steel([[185.6, -24.8], [185.4, -30.2], [190.6, -35.4], [190.7, -40.6]]); steel([[185.6, -16], [185.4, -11], [190.2, -7], [190.2, -0.6]]);
  for (const [y, t] of [[-42.4, 90], [0.9, 90]]) pier(190.6, y, 3, t); pier(190.5, -46.4, 1.1, 90, { bays: 1 }); pier(190.5, 5.6, 1.1, 90, { bays: 1 });
  // Flowers up to the walk on the street.
  const bed = [[186.4, -30], [190.9, -34.4], [191, -7.6], [186.4, -11.2]]; p.area("dull #4e3b2e", bed, 0.12); p.curb(bed, { h: 0.2 }); for (let y = -33.6; y < -7.6; y += 0.7) for (let x = 186.7; x < 190.8; x += 0.76) if (within([x, y], bed) && reachTo([x, y], bed) > 0.25) p.bush(x + 0.2 * roll(y * 3), y + 0.2 * roll(x * 5 + y), 0.31, 0.36 + 0.16 * roll(x + y), { bloom: BLOOMS[floor(roll(floor(x * 0.9) + floor(y * 0.6) * 7) * 5)], m: "dull #56793f" });
  for (const r of [[[184.9, -10.6], [189.8, -6.4], [189.8, -0.4], [186.6, -0.4], [182.6, -9.4]], [[184.9, -30.8], [190, -35.8], [190, -40.9], [186.4, -40.9], [182.6, -31.4]]]) p.planting(r, { mix: SHRUBS, every: 1.2 });
  // Gatehouses: small white cabins with glass all round under a flat roof.
  for (const [x, y] of [[185.6, 6.6], [185.6, -47.4]]) { const h = ground(x, y); k.box("concrete #c6c1b6", x, y, 3.6, 3.2, h, h + 0.18); k.box("stone #eae5da", x, y, 2.5, 2.2, h + 0.18, h + 1.15); k.box("metal #39444b", x, y, 2.4, 2.1, h + 1.15, h + 2.3); for (const [dx, dy] of [[-1.2, -1.05], [1.2, -1.05], [1.2, 1.05], [-1.2, 1.05], [0, -1.05], [0, 1.05]]) k.box("stone #eae5da", x + dx, y + dy, 0.14, 0.14, h + 1.1, h + 2.35); k.box("stone #f1ede4", x, y, 3.6, 3.3, h + 2.35, h + 2.62); k.box("stone #e6e1d6", x, y, 2.8, 2.5, h + 2.62, h + 2.85); k.box("lamp #ffe3b0", x, y, 1.6, 1.3, h + 2.3, h + 2.34); }
  // Along the drives and the rest of the street.
  steel([[178, 6.9], [184.4, 7.2], [190.3, 7.2]]); steel([[178, 17.9], [183.4, 18], [190.6, 20.1], [190.5, 33]]); steel([[190.5, 37.4], [190.4, 53.6]]); pier(190.5, 35.2, 3, 90); pier(190.4, 55.1, 2.4, 90);
  steel([[178, -47.8], [190.3, -48]]); steel([[179.1, -56.4], [182.7, -56.5], [190.6, -61.1], [190.7, -74]]); steel([[190.8, -78.4], [190.9, -93.4]]); pier(190.75, -76.2, 3, 90); pier(190.9, -95, 2.4, 90);
  for (const r of [[[184, 19.6], [189.7, 21.2], [189.7, 54.6], [180.6, 54.6]], [[183, -57.8], [190, -62], [190, -95], [177.4, -95]]]) { p.lawn(r); }
}
// Pale walls on the other three sides, and white piers with railings below the northern lot.
const fence = (a, b, high = 1.9) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 5.4), turn = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; for (let i = 0; i < n; i++) { const q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], c = q((i + 0.5) / n); k.slab("concrete #d8d3c8", ...c, l / n, 0.16, -0.7, high, turn); k.slab("concrete #c9c4b8", ...c, l / n, 0.26, high, high + 0.09, turn); k.slab("concrete #d0cbc0", ...q(i / n), 0.42, 0.42, -0.7, high + 0.2, turn); } };
fence([-199.4, 55.9], [-92.1, 55.6]); fence([-92, 55.6], [-91.9, 131.2]); fence([-91.9, 131.3], [72.9, 130.8]); fence([73, 130.8], [73.1, 71.8]); fence([73, 55.8], [180, 55.7]); fence([-199.5, -94.7], [175, -95.7]); fence([-199.4, 55.9], [-199.4, -45.9]); fence([-199.4, -62], [-199.5, -94.7]);
k.fence(smooth(plan.arcs[2], 3).map(([x, y]) => [x, y - 1.9]).filter(([x]) => x < 50), { high: 1.7, every: 6.6, bars: 0.42, iron: "metal #4a4f50", stone: "stone #e6e1d6", postWide: 0.62 });

greens(k);
p.save(out);
