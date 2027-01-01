// The parking deck north of the Bountiful Utah Temple: its pale surface, two rows of young trees in square planters, the spaces with cars, and the low walls along its edges.
// The outline is OpenStreetMap's. Planters and spaces follow the public domain USDA NAIP aerial photo of 2024, and heights the public domain USGS 3DEP laser scan of 2013.
// Typical, not recorded: which spaces are taken, and the lamps.
//   node site/scripts/art/bountiful-temple-parking.mjs OUT.glb   after bountiful-ground.mjs
import { AT } from "./bountiful.mjs";
import { park } from "./bountiful-parts.mjs";
import { rect, roll, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { atan2, cos, hypot, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-temple-parking.mjs OUT.glb");
const k = park(AT), g = k.ground, PANEL = "paint #e2dfd6", CAP = "stone #efece4";
const DECK = [[-16.4, 119.7], [-3, 115], [0.4, 106.6], [21.6, 101.6], [24, 105.9], [41.6, 100.6], [46.5, 115.5], [50.6, 130.5], [53.7, 144.7], [55.9, 158.8], [58.1, 175.5], [59.1, 187.7], [59.8, 199.7], [61.1, 212.9], [62.7, 224], [64.3, 236.1], [66.7, 247.2], [70.4, 262.1], [76.4, 291.2], [57, 296], [44, 300.6], [24.4, 305.4], [22.9, 299.7], [15.3, 266.7], [11.5, 250.1], [8.4, 233.6], [3.4, 234.5], [0, 205.1], [-1.4, 183.9], [-8.2, 144.5], [-9.9, 139.9], [-12.9, 129.7]];
k.area((x, y) => (Math.floor((y - x * 0.2) / 20) % 2 ? "concrete #b3b8b9" : "concrete #b0b5b6"), DECK, 0.1, { cell: 5 });
const WEST = smooth([[6, 112.5], [10, 124], [15.5, 145], [19, 165], [21, 185], [23, 205], [25, 220], [29, 245], [34, 266], [37.4, 285]], 2), EAST = smooth([[20.4, 108.5], [23.6, 119.5], [29.4, 140], [33, 160], [34.8, 185], [36.4, 205], [39, 225], [43, 245], [48, 266], [51.6, 282]], 2);
const LEFT = smooth([[-15.4, 120], [-12.2, 129.7], [-7.6, 144.5], [-3.4, 168], [-0.8, 184], [0.6, 205], [3.8, 233]], 2), LEFT2 = smooth([[9.2, 235], [12.2, 250], [16, 266.6], [23.6, 299]], 2), RIGHT = smooth([[41, 101.6], [46, 115.7], [50, 130.6], [53.1, 144.8], [55.3, 159], [57.5, 175.6], [58.5, 187.8], [59.2, 199.8], [60.5, 213], [62.1, 224.2], [63.7, 236.2], [66.1, 247.4], [69.8, 262.3], [75.4, 289]], 2);
const from = (line, y) => line.filter((p) => p[1] > y);
// Four rows of spaces: one along each edge, and one behind each row of trees.
k.bays(from(WEST, 141), 1.3, { full: 0.42, seed: 3, stops: false }); k.bays(from(EAST, 137), -1.3, { full: 0.46, seed: 5, stops: false }); k.bays(LEFT, -0.5, { full: 0.3, seed: 7, stops: false }); k.bays(LEFT2, -0.5, { full: 0.22, seed: 11, stops: false }); k.bays(RIGHT, 0.5, { full: 0.3, seed: 13, stops: false }); k.bays(WEST.filter((p) => p[1] < 128), 1.3, { full: 0.6, seed: 17, stops: false }); k.bays(EAST.filter((p) => p[1] < 124), -1.3, { full: 0.6, seed: 19, stops: false });
// Square planters, each with a young tree.
for (const [line, gap] of [[WEST, [127, 142]], [EAST, [122, 138]]]) for (const [i, [x, y, t]] of k.spots(line, 5.5, 0.4).entries()) { if (y > gap[0] && y < gap[1]) continue; const z = g(x, y) + 0.1; k.prism("stone #d9cdbc", rect(x, y, 1.95, 1.95, t), z - 0.2, z + 0.42); k.prism("dull #6b5140", rect(x, y, 1.6, 1.6, t), z + 0.42, z + 0.44, { base: true }); k.small(x, y, 3 + 0.8 * roll(i * 3.1), 0.95, i % 5 ? "planting #5a7a3e" : "planting #7a6a35", { z: z + 0.42, clumps: 6 }); for (let j = 0; j < 4; j++) k.bush(x + (j % 2 ? 0.45 : -0.45), y + (j > 1 ? 0.45 : -0.45), 0.34, 0.35, ["planting #456d38", "planting #6b3440"][(i + j) % 2], { z: z + 0.42, sides: 6, rings: 3 }); }
// Low walls along the edges.
for (const line of [LEFT, LEFT2, RIGHT]) k.hold(line.map(([x, y]) => [x + (line === RIGHT ? 0.6 : -0.7), y]), (x, y) => g(x + (line === RIGHT ? -1.6 : 1.8), y) + 0.95, { m: PANEL, cap: CAP, thick: 0.3, every: 6, deep: 0.8 });
for (const [line, s] of [[WEST, -1], [EAST, 1]]) for (const [x, y, t] of k.spots(line, 27.5, 14)) { const a = (t * PI) / 180, z = g(x, y); k.lathe("stone #cfcabf", x, y + 2.7, [[0.3, z], [0.3, z + 0.7], [0.24, z + 0.75]], 12); k.lathe("metal #35524a", x, y + 2.7, [[0.1, z + 0.7], [0.07, z + 7]], 8); for (const e of [-1, 1]) { const q = [x + e * sin(a) * -0.8, y + 2.7 + e * cos(a) * 0.8]; k.bar("metal #35524a", [x, y + 2.7, z + 6.9], [...q, z + 7], 0.07); k.box("metal #35524a", ...q, 0.7, 0.4, z + 6.96, z + 7.1, t); k.box("lamp #fff0d2", ...q, 0.56, 0.3, z + 6.92, z + 6.96, t); } void s; }
void atan2; void hypot;
k.save(out, { crease: 50 });
