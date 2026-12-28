// Montreal's Olympic Stadium and its leaning tower, as simple shapes on purpose, because their architect died in 2019.
// The outlines are OpenStreetMap's, and the heights were read from the 2023 laser scan in Canada's national height mosaic.
//   node site/scripts/art/montreal-stadium.mjs FOLDER
// Then put each on the map with npm run landmark. LESSONS.md in places/ca/montreal has both commands.
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { along, glb, shape } from "./tools.mjs";

const folder = process.argv[2] ?? ".", CONCRETE = "concrete #cfcbc1", RIM = "concrete #b9b5ab", ROOF = "paint #dfe3e4", GLASS = "glass #5f7480", HALL = "concrete #c4c0b6";
/** Meters east and north of 45.558582, -73.551772, and heights over the ground under the middle of the stadium. */
const RING = [[39, 69], [-10, 57], [-76, 41], [-86, 29], [-95, 18], [-105, -1], [-113, -22], [-118, -43], [-121, -65], [-121, -90], [-119, -112], [-111, -136], [-104, -156], [-92, -178], [-77, -197], [-59, -212], [-39, -226], [-18, -236], [5, -240], [28, -240], [52, -236], [73, -227], [92, -212], [107, -195], [121, -177], [131, -153], [138, -131], [141, -109], [141, -85], [138, -61], [133, -39], [125, -18], [114, 2], [101, 21], [86, 37], [64, 55]];
/** The tower stands on ground about 5 m lower than the stadium does. */
const MIDDLE = [10, -88], FOOT = [-32, 100], LIFT = 5;

// The shell: the outline drawn smaller and smaller toward the middle, each time at the height that the scan has there.
const s = shape(), ring = (k, y) => RING.map(([x, n]) => [(x - MIDDLE[0]) * k, y, -(n - MIDDLE[1]) * k]);
s.skin(CONCRETE, [ring(1, -8), ring(1, 17), ring(0.96, 23), ring(0.9, 28), ring(0.8, 32), ring(0.7, 35.5), ring(0.62, 39)], { cap: false });
s.skin(RIM, [ring(0.62, 39), ring(0.6, 43.5), ring(0.56, 44.5)], { cap: false });
s.skin(ROOF, [ring(0.56, 44.5), ring(0.45, 47.5), ring(0.3, 52), ring(0.15, 56.5), ring(0.05, 59.5)]);
writeFileSync(`${folder}/olympic-stadium.glb`, glb(s));

// The tower: one slanted slab, cut at some heights. The scan sees its back and top. Its underside is a guess.
const BACK = [[-8, 152], [15, 142], [30, 130], [45, 106], [58, 84], [69, 71], [83, 60], [97, 50], [106, 40], [120, 30], [143, 20], [153, 9], [161, 0]], FRONT = [[-8, 62], [15, 52], [30, 45], [60, 31], [97, 11], [125, -8], [145, -22], [161, -26]];
const MID = [[-8, -36], [30, -34], [60, -26], [97, -18], [143, -10], [161, -4]], BROAD = [[-8, 9], [30, 9], [60, 11], [97, 13], [130, 19], [150, 25], [161, 26]], NARROW = [[-8, 5], [30, 7], [97, 10], [161, 14]];
const cut = (z) => { const m = along(MID, z), a = along(BROAD, z), b = along(NARROW, z), f = along(FRONT, z), k = along(BACK, z), at = (x, n) => [x - FOOT[0], z + LIFT, -(n - FOOT[1])]; return [at(m - a, f), at(m + a, f), at(m + b, k), at(m - b, k)]; };
const t = shape();
t.skin(CONCRETE, [-8, 15, 30, 45, 60, 75, 92, 106, 120, 132, 143].map(cut), { cap: false });
t.skin(GLASS, [143, 150, 156].map(cut), { cap: false });
t.skin(CONCRETE, [156, 161].map(cut));
// The low halls around the foot.
const WINGS = [[39, 69], [20, 59], [2, 38], [-23, 11], [-43, 37], [-76, 41], [-88, 52], [-125, 87], [-115, 100], [-85, 142], [-63, 169], [-58, 181], [-59, 238], [-50, 239], [-31, 186], [-10, 175], [22, 157], [46, 141], [60, 131], [70, 128], [68, 123], [60, 113], [48, 88]], up = (y) => WINGS.map(([x, n]) => [x - FOOT[0], y, -(n - FOOT[1])]);
const ccw = ShapeUtils.area(WINGS.map(([x, n]) => new Vector2(x, n))) > 0, [low, high] = [up(-8 + LIFT), up(9 + LIFT)].map((r) => (ccw ? r : r.reverse()));
t.skin(HALL, [low, high], { cap: false });
for (const [a, b, c] of ShapeUtils.triangulateShape(high.map(([x, , z]) => new Vector2(x, -z)), [])) t.tri(HALL, high[a], high[b], high[c]);
writeFileSync(`${folder}/montreal-tower.glb`, glb(t));
