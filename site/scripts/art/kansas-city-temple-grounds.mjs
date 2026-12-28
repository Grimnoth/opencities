// The grounds of the Kansas City Missouri Temple: the oval walks around it, the round fountain plaza to the east, the west court and name sign,
// flower beds, clipped hedges, lamps, benches and the parking rows with their cars. Walks and drives are where OpenStreetMap has them, the parking
// rows and planting strips follow the public domain 2022 aerial photo, and the slope is the map's own. Which plants grow where and which spaces are taken is typical.
//   node --experimental-strip-types site/scripts/art/kansas-city-temple-grounds.mjs OUT.glb
import { grounds } from "./wasatch-grounds.mjs";
import { gon, rect, smooth } from "./temple-kit.mjs";
import { text } from "./kansas-city-text.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin, hypot, max, min, floor } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it.");
const k = grounds("us/kansas-city", [39.22026, -94.50133]);
const WALK = "stone #d3cec2", PLAZA = "stone #ddd7ca", EDGE = "stone #c4beb1", LAWN = ["dull #5f7f3d", "dull #67884a"], ASPHALT = "dull #55565a", LINE = "paint #e8e8e2", STONE = "stone #d9d3c5", HEDGE = "paint #3d5c33";
const rnd = (i) => { const v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - floor(v); };
const oval = (x, y, a, b, n = 48) => Array.from({ length: n }, (_, i) => [x + a * cos((i / n) * TAU), y + b * sin((i / n) * TAU)]);

// ---- The parking horseshoe and its drive ----

const PARKING = [[27.4, 45.8], [36.6, 55.8], [49.8, 63.8], [66.4, 70.8], [100.7, 87.8], [120, 65.1], [134.3, 39.7], [139.4, 14.9], [139.9, -6.7], [135.5, -30.6], [128.5, -47.9], [118.8, -64.2], [100.1, -87.1], [55.4, -65.9], [45.9, -60.5], [36.5, -53.3], [27.8, -44.7], [31.6, -41.1], [42.3, -35], [48.2, -31.8], [56.4, -30.8], [63.7, -28.5], [72.2, -23.9], [77.6, -17.8], [81.2, -8.3], [82.8, 0], [82.1, 6.9], [78.7, 16.7], [71, 26.1], [61.9, 30.5], [52.9, 32.2], [41.9, 35.1]];
const DRIVE = [[4.7, -58.6], [7.7, -49], [15, -39.9], [25.9, -34.7], [41.5, -30.5], [62.3, -25], [72.5, -17.8], [76.5, -9.8], [79, -1.3], [78.7, 4.6], [73.7, 15.9], [62.7, 24.6], [46.3, 28.4], [29.9, 33.5], [14.1, 40.2], [8.5, 47.5], [5.6, 58.2]];
k.area(LAWN[0], PARKING, 0.04);
// The lots: the outer aisle, and a lane with its spaces along each row. Planted islands stay between them.
k.walk([[29.9, 33.5], [48.2, 49.2], [69.1, 61.9], [92.7, 72.6], [102.9, 77.1], [119.6, 56.4], [131.4, 35.9], [135.4, 17.3], [136.1, 1.8], [133.5, -24], [123, -50.8], [109.6, -69.7], [102.9, -77], [78.3, -66], [55.8, -54.9], [37.2, -41.4], [33.6, -32.5]], 6.5, { m: ASPHALT, h: 0.09, every: 0, edge: EDGE });
for (const [a, b] of [[[31, 43], [68, 68]], [[42, 38.5], [77, 56.5]], [[28.5, -41], [63, -66]], [[39, -37.5], [79, -55.5]], [[55, -31], [85, -16]], [[92, 40], [112, 8]], [[112, -6], [99, -42]]]) k.walk([a, b], 9, { m: ASPHALT, h: 0.07, every: 0 });
k.walk(DRIVE, 6.6, { m: ASPHALT, h: 0.08, every: 0, edge: EDGE });
const COLORS = ["#eef0ee", "#22262b", "#9ca2a6", "#5a5f65", "#8b2b2d", "#2e4866", "#c8c3b7", "#dde0e3"];
/** A row of parking spaces along a line, with cars in some of them. */
function row([ax, ay], [bx, by], seed) {
  const L = hypot(bx - ax, by - ay), d = [(bx - ax) / L, (by - ay) / L], n = [-d[1], d[0]], turn = (Math.atan2(n[1], n[0]) * 180) / PI, many = floor(L / 2.75);
  for (let i = 0; i <= many; i++) {
    const p = [ax + d[0] * i * 2.75, ay + d[1] * i * 2.75], q = (u, v) => [p[0] + d[0] * u + n[0] * v, p[1] + d[1] * u + n[1] * v];
    k.area(LINE, [q(-0.06, -2.6), q(0.06, -2.6), q(0.06, 2.6), q(-0.06, 2.6)], 0.12);
    if (i < many && rnd(seed + i * 3.7) < 0.6) k.car(...q(1.37, 0), turn + (rnd(seed + i) < 0.7 ? 0 : 180), COLORS[floor(rnd(seed * 3 + i * 1.9) * COLORS.length)], rnd(i + seed * 7) < 0.45);
  }
}
row([33.2, 46], [66, 69], 2); row([44, 41.4], [74.6, 58.4], 11); row([30.5, -44], [61, -66], 23); row([40.7, -40.7], [77, -57], 31); row([56, -34], [83, -19], 41); row([92, 40], [112, 8], 53); row([112, -6], [99, -42], 67);
for (const [x, y] of [[92, 44], [106, 6], [96, -44], [66, -52], [58, 52]]) k.mast(x, y, 0);

// ---- Lawns ----

const AROUND = smooth([[-35.9, 0.1], [-33.3, 8], [-26.9, 14.7], [-18.1, 19], [-6, 22.2], [6.8, 23.3], [22.8, 21.5], [34.7, 17.2], [41.7, 12.8], [45.8, 8.6], [49, 0.9], [45.7, -8.1], [37.5, -15], [29.1, -18.9], [12.8, -22.1], [-4, -21.7], [-21.5, -17.3], [-31, -10.4]], 2.5, true);
k.area(LAWN[0], AROUND, 0.06);
k.area(LAWN[1], [[-63, 45], [-38, 46], [-13, 48], [-5, 43], [-22, 25], [-36, 14], [-40, 0], [-36, -14], [-22, -27], [-6, -40], [-13, -46], [-38, -46], [-63, -46]], 0.04);
const OUTER = [[29.3, 19.6], [43.9, 26], [57.4, 19], [67, 12.4], [70.7, 0.2], [65.5, -13.4], [51, -19.9], [37.4, -22.6], [29.1, -18.9], [37.5, -15], [45.7, -8.1], [49, 0.9], [45.8, 8.6], [38.9, 14.7]];
k.area(LAWN[0], OUTER, 0.05);

// ---- Walks: OpenStreetMap's own lines ----

const walks = [
  [[-35.9, 0.1], [-33.3, 8], [-26.9, 14.7], [-18.1, 19], [-6, 22.2], [6.8, 23.3], [22.8, 21.5], [34.7, 17.2], [41.7, 12.8], [45.8, 8.6], [49, 0.9], [45.7, -8.1], [37.5, -15], [29.1, -18.9], [12.8, -22.1], [-4, -21.7], [-21.5, -17.3], [-31, -10.4], [-35.9, 0.1]],
  [[29.3, 19.6], [26.9, 11], [25.8, 0.4], [26.5, -10], [29.1, -18.9]],
  [[-22, 17.2], [-20.9, 15], [-7.3, 15.1], [-7.4, 16.4], [11.5, 16.4], [11.6, 15], [28, 15.2]],
  [[-21.5, -17.3], [-20.5, -14.5], [-8.1, -14.3], [-8.1, -16.3], [11.3, -16.1], [11.4, -14.6], [27.5, -14.6]],
  [[-33.8, 6.9], [-29.3, 2], [-28.7, 0], [-29.8, -3.4], [-33.7, -6.6]],
  [[37.4, -22.6], [51, -19.9], [59.2, -18.3], [65.5, -13.4], [69.6, -7.2], [70.7, 0.2], [69.6, 6.6], [63.1, 16.2], [48.4, 20.7], [37, 23]],
  [[64.5, 0], [70.7, 0.2], [76, -0.5]],
  [[-12.2, 49.5], [-3.1, 43.2], [21, 29.7], [37, 23]],
  [[37.4, -22.6], [19.2, -28.2], [0.8, -37.7], [-13.3, -48.5]],
];
for (const w of walks) k.walk(w, 2.4, { m: WALK, h: 0.16, edge: EDGE });
for (const w of [[[-63.3, -61.6], [-63.8, -3.3], [-73.4, 54.3]], [[-71.7, 46.5], [-27.3, 48.7], [-3.7, 50], [18.4, 55.4], [68.5, 78.6], [121.9, 120.2]], [[-63.2, -47], [-27.3, -47.3], [6.9, -51.5], [50.9, -68.3], [96.9, -96], [122.1, -132.6]]]) k.walk(w, 2.2, { m: WALK, h: 0.14 });

// ---- The fountain plaza to the east ----

const F = [42.4, 0.2];
k.area(PLAZA, oval(...F, 8.6, 8.6), 0.2);
k.area(PLAZA, rect(27.5, 0, 12, 7.2), 0.21);
for (const r of [8.6, 6]) k.curb([...oval(...F, r, r), [F[0] + r, F[1]]], { m: EDGE, h: 0.22, thick: 0.25 });
k.fountain(...F, 3.6, { rim: STONE, jets: 0, high: 2.6, rimHigh: 0.65 });
for (const [dx, dy] of [[-1.3, 0.9], [1.3, 0.9], [0, -1.4]]) { const z = k.ground(F[0] + dx, F[1] + dy) + 0.4; k.skin("lamp #e6f3fa", [[0.2, 0], [0.34, 0.9], [0.2, 1.9], [0.02, 2.4]].map(([r, h]) => [gon(F[0] + dx, F[1] + dy, r, 7), z + h])); }
for (const a of [55, 125, 235, 305]) { const t = (a * PI) / 180; k.bench(F[0] + 7.3 * cos(t), F[1] + 7.3 * sin(t), a - 90); }

// ---- The west court, and the name sign before the lawn ----

const W = [-32, 1.2];
k.area(PLAZA, oval(...W, 5.6, 6.4), 0.2);
k.flowers(oval(...W, 2, 2, 20), { step: 0.55 });
{
  const x = -40.6, y = 1, z = k.ground(x, y);
  k.prism(STONE, rect(x, y, 0.9, 7.4), z - 0.3, z + 1.25); k.prism("stone #e8e3d7", rect(x, y, 1.1, 7.8), z + 1.25, z + 1.42);
  for (const s of [-1, 1]) { k.prism(STONE, rect(x, y + s * 4.1, 1.3, 0.9), z - 0.3, z + 1.7); k.prism("stone #e8e3d7", rect(x, y + s * 4.1, 1.45, 1.05), z + 1.7, z + 1.85); }
  [["KANSAS CITY", 0.72], ["MISSOURI TEMPLE", 0.28]].forEach(([words, up]) => text(k, "paint #5f594c", words, 0.3, (u, q) => [x - 0.47, y - u, z + up + q]));
  k.flowers([[x - 2.2, y - 4], [x - 0.9, y - 4.4], [x - 0.9, y + 4.4], [x - 2.2, y + 4]], { step: 0.5 });
}

// ---- Flower beds: by the doors, around the fountain, and in long bands along the west street ----

const ring = (c, r0, r1, a0, a1, n = 10) => [...Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; return [c[0] + r1 * cos(a), c[1] + r1 * sin(a)]; }), ...Array.from({ length: n + 1 }, (_, i) => { const a = ((a1 - ((a1 - a0) * i) / n) * PI) / 180; return [c[0] + r0 * cos(a), c[1] + r0 * sin(a)]; })];
for (const [a, b] of [[20, 70], [110, 155], [205, 250], [290, 340]]) k.flowers(ring(F, 9, 11.2, a, b), { colors: ["paint #7a2e4a", "paint #9fc23a", "paint #e0563c", "paint #f0b934"], step: 0.55 });
for (const s of [-1, 1]) {
  const bed = [[27.6, s * 4.4], [32.6, s * 4.8], [33.8, s * 9], [28, s * 9.4]];
  k.flowers(s < 0 ? bed.reverse() : bed, { colors: ["paint #5a2a3e", "paint #a6c83c", "paint #d8463f", "paint #f3efe6"], step: 0.55, high: 0.45 });
  for (const [x, y] of [[29, 6], [31, 7.6]]) for (let i = 0; i < 4; i++) k.bush(x + rnd(i) - 0.5, s * (y + rnd(i + 9) - 0.5), 0.45, 0.9, "paint #35301f");
  // Planters beside the doors.
  k.post(STONE, 23.2, s * 2.6, [[0.45, 0], [0.62, 0.75], [0.7, 0.85]], 12); k.bush(23.2, s * 2.6, 0.6, 0.9, "paint #52773a", { z: k.ground(23.2, s * 2.6) + 0.75 });
}
for (const [y0, y1] of [[14, 44], [-44, -12]]) {
  const bend = (y) => -61 + (y * y) / 260;
  ["#c7405a", "#f1c232", "#7b9a3d", "#8d5fb0"].forEach((c, i) => { const ys = Array.from({ length: 7 }, (_, j) => y0 + ((y1 - y0) * j) / 6); k.flowers([...ys.map((y) => [bend(y) + i * 1.5, y]), ...ys.map((y) => [bend(y) + i * 1.5 + 1.15, y]).reverse()], { colors: [`paint ${c}`], step: 0.8, edge: null }); });
}
// Clipped hedges and small shrubs along the foot of the building.
for (const s of [-1, 1]) {
  k.leafy([[-17, s * 13.4], [-9, s * 13.4]], { wide: 0.9, high: 0.8, m: HEDGE }); k.leafy([[12.5, s * 13.4], [19, s * 13.4]], { wide: 0.9, high: 0.8, m: HEDGE });
  for (let x = -6.5; x <= 10; x += 1.6) k.bush(x, s * 13.6, 0.55, 0.7, rnd(x + s) < 0.5 ? "paint #456838" : "paint #5c7a3c");
  for (const x of [-19.8, -18, 20.5]) k.cone(x, s * 13.4, 0.55, 2.4);
  k.leafy(smooth([[-24, s * 18.6], [-6, s * 24.4], [12, s * 25], [26, s * 22.4]], 2), { wide: 1.1, high: 0.7, m: "paint #486b37" });
}
// Lamps along the walks.
for (const [x, y] of [[-30, 13], [-12, 22.4], [12, 24.8], [33, 20], [-30, -10.8], [-12, -21], [12, -23.8], [33, -19.8], [57, 17], [57, -16.5], [72, 3]]) k.lamp(x, y, { tall: 3.4 });

k.save(out);
