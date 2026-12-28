// The gardens of the Brigham City Utah Temple: the walks around it, lawns, beds of flowers, stone seat walls, the fountain before the east doors, hedges, small trees, lamps and the parking lot.
// Outlines follow OpenStreetMap, checked against the public domain USDA aerial photo. Stone, fences and plants follow openly licensed photos on Wikimedia Commons.
//   node site/scripts/art/brigham-city-temple-grounds.mjs OUT.glb
import { grounds } from "./wasatch-grounds.mjs";
import { gon, rect, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin } = Math;
const k = grounds("us/brigham-city", [41.50544, -112.01662]);
const PAVE = "stone #d3ccbf", EDGE = "stone #8f8a81", GRASS = "dull #5b7d3c", STONE = "ashlar #a8a198", CAP = "stone #cfcabf", IRON = "metal #34383a";
const PINK = ["paint #e08fa8", "paint #c8466b", "paint #f3dce2", "paint #8a5bb8"], GOLD = ["paint #f0b62c", "paint #d8602e", "paint #f6efe2", "paint #b8323f"];

// ---- Paving around the temple, and the lawns beside it ----
k.area(PAVE, [[21, 15], [-20, 15], [-20, 7], [-23, 1], [-20, -5], [-20, -14], [20, -14], [20, -5], [26, -5], [26, 5], [21, 5]], 0.07);
k.area(GRASS, [[-24, 22], [-21, 17], [-8, 22], [7, 22], [18, 18], [21, 22], [17, 24], [-17, 25]], 0.09);
k.area(GRASS, [[-20, -26], [-15, -28], [-1, -30], [11, -29], [22, -26], [19, -17], [7, -21], [-1, -22], [-14, -19], [-22, -16], [-26, -23]], 0.09);
for (const line of [[[-16, -14], [-16, -29], [-5, -31], [3, -31], [15, -30], [15, -14]], [[-16, 15], [-15, 24], [-8, 26], [-4, 27], [4, 26], [9, 25], [16, 24], [16, 15]], [[-32, 1], [-23, 1]], [[-4, 27], [-4, 37]], [[4, 26], [5, 37]], [[-5, -31], [-5, -45]], [[3, -31], [3, -45]], [[40, 0], [49, -1]], [[26, 0], [31, 0]]]) k.walk(line, 2.4, { m: PAVE, h: 0.1, edge: EDGE });
for (const line of [[[49, 31], [-32, 32], [-33, -38], [49, -39]], [[49, 31], [42, 27], [35, 21], [28, 7], [26, 0], [28, -8], [34, -21], [44, -30], [49, -31]]]) k.walk(line, 2.2, { m: PAVE, h: 0.08 });

// ---- Flower beds and the curved stone seat walls above and below them ----
k.flowers([[12, 17], [12, 19], [6, 20], [-7, 20], [-12, 19], [-12, 17], [-9, 18], [0, 19], [9, 17]], { colors: PINK });
k.flowers([[-12, -16], [-12, -18], [-7, -19], [0, -20], [11, -18], [11, -17], [6, -18], [0, -18], [-7, -18], [-10, -16]], { colors: GOLD });
for (const s of [1, -1]) {
  const wall = smooth([[-15, s * 14.6], [-9, s * 15.6], [0, s * 16.1], [9, s * 15.6], [15, s * 14.6]], 1.5);
  k.hold(wall, (x, y) => k.ground(x, y) + 0.55, { m: STONE, cap: CAP, thick: 0.5, every: 1.1, deep: 0.4 });
  const outer = smooth([[-14, s * 23], [-7, s * 24.4], [0, s * 24.8], [7, s * 24.4], [14, s * 23]], 1.5);
  k.hold(outer, (x, y) => k.ground(x, y) + 0.45, { m: STONE, cap: CAP, thick: 0.45, every: 1.1, deep: 0.4 });
  k.leafy(smooth([[-22, s * 20], [-13, s * 27], [0, s * 28.5], [13, s * 27], [22, s * 20]], 2), { wide: 1.1, high: 0.7 });
}
// Stone planters with shrubs beside the doors and at the corners.
for (const [x, y] of [[22.2, 6], [22.2, -6.2], [-22.6, 6.5], [-22.6, -5.5], [20, 15.5], [-20, 15.5], [20, -14.8], [-20, -14.8]]) { k.post(CAP, x, y, [[0.55, -0.1], [0.62, 0.55], [0.7, 0.6], [0.7, 0.72]], 12); k.bush(x, y, 0.55, 0.9, "paint #4a6b34", { z: k.ground(x, y) + 0.66 }); }

// ---- The fountain before the east doors, on its round plaza ----
k.disc(PAVE, 36, 0, 0, 7.6, 0.11, 56); k.disc(EDGE, 36, 0, 7.6, 8.1, 0.13, 56);
k.fountain(36, 0, 2.6, { jets: 14, high: 2.4, tiers: 1, rimHigh: 0.55 });
for (const a of [55, 125, 235, 305]) k.bench(36 + 6 * cos((a * PI) / 180), 6 * sin((a * PI) / 180), a - 90);
for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; if (Math.abs(sin(a)) < 0.3) continue; k.flowers(gon(36 + 9.3 * cos(a), 9.3 * sin(a), 0.85, 8), { colors: i % 2 ? PINK : GOLD, edge: null }); }

// ---- Little weeping and flowering trees, and evergreens, inside the walks ----
for (const [x, y] of [[-27, 24], [-27, -26], [27, 24], [27, -28], [-27, 12], [-27, -11]]) k.small(x, y, 3.4, 1.7, "paint #52743a");
for (const [x, y] of [[-30, 28], [-30, -34], [29, 28], [29, -34], [41, 15], [41, -15]]) k.spruce(x, y, 4.2, 1.4);
for (const s of [1, -1]) for (let x = -26; x <= 26; x += 4) k.cone(x, s > 0 ? 29.6 : -35.6, 0.55, 1.8, "paint #3c5c37", { column: x % 8 === 0 });
for (const [a, b] of [[[52, 47], [53, 17]], [[52, -15], [51, -58]]]) for (let y = a[1]; y >= b[1]; y -= 4.2) k.bush(a[0] - 2.4, y, 1.1, 0.7, "paint #47692f");
k.flowers([[47, 6], [47, 27], [50, 27], [50, 6]], { colors: GOLD }); k.flowers([[47, -7], [47, -27], [50, -27], [50, -7]], { colors: PINK });

// ---- The iron fence on its low stone wall, with gates where the walks come in ----
const gate = (x, y) => (Math.abs(y - 1) < 2.6 && (x < -30 || x > 40)) || (Math.abs(x + 4.5) < 1.6 || Math.abs(x - 4) < 1.6);
k.fence([[-33.6, 32.6], [33, 31.8]], { high: 1.5, wall: 0.5, every: 5, skip: gate }); k.fence([[-33.6, 32.6], [-34, -39.2], [33, -39.8]], { high: 1.5, wall: 0.5, every: 5, skip: gate });

// ---- The west entry, the retaining walls of the garage, and the parking lot ----
k.disc(PAVE, -52, 1.5, 0, 4.4, 0.1, 40); k.flowers(gon(-52, 1.5, 2.4, 14), { colors: GOLD });
for (const line of [[[-34, -58], [-34, -61], [-51, -61], [-51, -58], [-53, -58], [-53, -41], [-49, -41]], [[-47, 39], [-50, 39], [-49, 51], [-44, 51], [-44, 55], [-15, 55]], [[-46, -10], [-46, -3]], [[-45, 5], [-45, 12]]]) k.hold(line, (x, y) => k.ground(x, y) + 0.9, { m: STONE, cap: CAP, thick: 0.45, every: 1.2, deep: 0.8 });
k.bays([[-33, 37.6], [5, 37.2]], -1, { seed: 3, full: 0.45 }); k.bays([[-41.5, 53.4], [6, 52.4]], -1, { seed: 7, full: 0.3 });
k.bays([[-33, -44.4], [5, -45]], 1, { seed: 5, full: 0.4 }); k.bays([[-42.5, -57.4], [5, -57.6]], 1, { seed: 11, full: 0.3 });
for (const [x, y] of [[-40, 45], [-12, 45], [18, 42], [-40, -49], [-12, -51], [18, -48], [-44, 24], [-44, -24]]) k.mast(x, y, 90);
for (const [x, y] of [[-32, 16], [-32, -18], [-18, 31], [18, 31], [-18, -38], [18, -38], [33, 14], [33, -16], [46, 3], [46, -5]]) k.lamp(x, y, { tall: 3.6 });
for (const s of [1, -1]) for (const x of [-10, 10]) k.bench(x, s * 29.6 - (s < 0 ? 3 : 0), s > 0 ? 180 : 0);
k.save(out);
