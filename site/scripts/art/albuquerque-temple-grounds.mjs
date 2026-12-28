// The grounds of the Albuquerque New Mexico Temple: the drive and fountain court before the doors, the parking lots, the winding south garden, the white pergolas, the east terrace and wall, and the fence.
// Drives, walks, the fountain's place and the east wall follow OpenStreetMap, the planting and parking follow public aerial photos, and the fountain, fence and pergolas look as in openly licensed photos.
// Typical, not recorded: which plants grow where, the lamps, the parked cars and the exact size of each post.
//   node site/scripts/art/albuquerque-temple-grounds.mjs OUT.glb
import { gon, roll, smooth } from "./temple-kit.mjs";
import { ALBUQUERQUE, BEFORE_DOORS } from "./albuquerque.mjs";
import { floorOf, grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin, max } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/albuquerque-temple-grounds.mjs OUT.glb");
const k = grounds(...ALBUQUERQUE), g = k.ground, FLOOR = floorOf(...ALBUQUERQUE, BEFORE_DOORS);
const LAWN = "dull #5f8440", LAWN2 = "dull #658b44", GRAVEL = "dull #b79e82", WALK = "stone #d9d2c4", PLAZA = "stone #cfc5b4", ASPHALT = "dull #6a6a69", LOT = "dull #8f8a82", CURB = "stone #d4cec1", WHITE = "paint #eeebe2", STONE = "stone #d9cfc0", IRON = "metal #3b3a37", WATER = "glass #6f9fb4", JET = "paint #e8f3f7", SOIL = "dull #5a4636";
const LEAF = ["paint #47683a", "paint #5b7a42", "paint #3c5c37"], SAGE = ["paint #8a9a7a", "paint #9aa386", "paint #77895f"], BLOOM = ["paint #c8364e", "paint #e06a8a", "paint #f2e9df"];
const ring = (cx, cy, r, a0 = 0, a1 = 360, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; return [cx + r * cos(a), cy + r * sin(a)]; });
const sector = (m, cx, cy, r0, r1, h, a0 = 0, a1 = 360, o) => { const n = max(1, Math.round((a1 - a0) / 12)); for (let i = 0; i < n; i++) { const a = ring(cx, cy, r0, a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n, 1), b = ring(cx, cy, r1, a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n, 1); k.area(m, [a[0], b[0], b[1], a[1]], h, o); } };

// ---- The land: lawns inside the fence, raked gravel between the fence and the street ----

k.area((x, y) => (Math.floor((x + 500) / 6) % 2 ? LAWN : LAWN2), [[-31, -69], [44, -69], [44, 70], [-31, 70]], 0.04, { cell: 5 });
k.area(GRAVEL, [[44, -70], [56, -70], [60, 72], [44, 72]], 0.03);
for (let i = 0; i < 120; i++) { const x = 46 + 9 * roll(i * 1.7), y = -68 + 136 * roll(i * 2.9 + 4); k.bush(x, y, 0.45 + 0.4 * roll(i), 0.35 + 0.4 * roll(i * 3), SAGE[i % 3], { sides: 6, rings: 2 }); }

// ---- Parking and drives ----

const LOTS = [[[-105, -63], [-33, -63], [-31, -19], [-47, -18], [-59, -10], [-105, -9]], [[-105, 9], [-60, 9], [-58, 12], [-60, 37], [-105, 37]], [[-53, 19], [-32, 19], [-32, 53], [-53, 53]]];
for (const lot of LOTS) { k.area(LOT, lot, 0.09); k.curb([...lot, lot[0]], { m: CURB, h: 0.24 }); }
const drive = (points, wide = 6.4) => { const line = smooth(points, 3), [l, r] = k.ribbon(line, wide); for (let i = 0; i + 1 < line.length; i++) k.area(ASPHALT, [r[i], r[i + 1], l[i + 1], l[i]], 0.13); };
drive([[-108, -2], [-90, -2], [-57, -2]], 10); drive([[-108, 58], [-101, 62], [-60, 61], [-44, 60.4], [-34, 61.5], [-27.5, 60], [-21, 55], [-15, 49], [-6, 44], [-1, 41], [6, 39]], 6); drive([[-44, 60.4], [-44, 40], [-43.6, 13]], 6);
// The paved yard at the end of the north drive, behind a low wall.
k.area(PLAZA, [[0, 33], [27, 33], [27, 52], [0, 52]], 0.11); k.hold([[27, 33], [27, 52], [8, 52]], (x, y) => g(x, y) + 1.6, { m: STONE, cap: WHITE, thick: 0.35 });
for (const [x, y] of [[13, 44], [19, 46], [22, 38]]) k.box("metal #a9aeb0", x, y, 2.4, 1.8, g(x, y), g(x, y) + 1.4);
// Parking spaces and cars.
k.bays([[-100, -13], [-64, -13]], -0.2, { seed: 3, full: 0.5 }); k.bays([[-100, -57], [-49, -57]], 0.2, { seed: 5, full: 0.45 }); k.bays([[-81, -52], [-81, -16]], 1.3, { seed: 7 }); k.bays([[-85, -16], [-85, -52]], 1.3, { seed: 9 });
k.bays([[-47, -58], [-47, -24]], -1.3, { seed: 11, full: 0.6 }); k.bays([[-33.5, -56], [-33.5, -23]], 0.2, { seed: 13, full: 0.35 }); k.bays([[-100, 13], [-64, 13]], 0.2, { seed: 15, full: 0.35 }); k.bays([[-52.5, 22], [-52.5, 50]], -0.3, { seed: 17, full: 0.6 }); k.bays([[-33, 22], [-33, 50]], 0.3, { seed: 19, full: 0.3 });
for (const [x, y] of [[-83, -30], [-83, -48], [-47, -40], [-78, 22], [-38, 36]]) k.mast(x, y, 90, { tall: 5.5 });

// ---- The round court and its fountain ----

const CX = -45, CY = -1;
sector(ASPHALT, CX, CY, 12, 16.4, 0.14); k.curb(ring(CX, CY, 16.4, 25, 155), { m: CURB, h: 0.24 }); k.curb(ring(CX, CY, 16.4, 205, 335), { m: CURB, h: 0.24 });
sector(PLAZA, CX, CY, 4.6, 12, 0.16); for (const r of [8.4, 12]) k.curb(ring(CX, CY, r), { m: CURB, h: 0.2 });
for (let a = 0; a < 360; a += 30) { const [p, q] = [ring(CX, CY, 8.4, a, a, 1)[0], ring(CX, CY, 12, a, a, 1)[0]]; k.walk([p, q], 0.35, { m: "stone #a99f90", h: 0.17, every: 0 }); }
// The low pool: a stone rim, water, and its jets, the middle one tallest.
const Z = g(CX, CY);
k.lathe(STONE, CX, CY, [[4.55, Z - 0.2], [4.55, Z + 0.45], [4.7, Z + 0.5], [4.7, Z + 0.62], [4.15, Z + 0.62], [4.1, Z + 0.3]], 48, { cap: false });
k.flat(WATER, gon(CX, CY, 4.13, 48), Z + 0.48);
const jet = (x, y, high, r) => k.lathe(JET, x, y, [[r, Z + 0.48], [r * 0.45, Z + 0.48 + high * 0.55], [r * 0.7, Z + 0.48 + high * 0.85], [r * 0.3, Z + 0.48 + high], [0.01, Z + 0.5 + high]], 8, { cap: false });
jet(CX, CY, 3.2, 0.34); for (let i = 0; i < 6; i++) { const [x, y] = ring(CX, CY, 1.1, i * 60, i * 60, 1)[0]; jet(x, y, 2.1, 0.22); } for (let i = 0; i < 12; i++) { const [x, y] = ring(CX, CY, 2.4, i * 30 + 15, i * 30 + 15, 1)[0]; jet(x, y, 0.9, 0.15); }
// Two crescents of flowers and shrubs, north and south, and short white posts with lamps around.
for (const [a0, a1] of [[35, 145], [215, 325]]) { sector(SOIL, CX, CY, 5.6, 7.8, 0.22, a0, a1); k.curb(ring(CX, CY, 7.8, a0, a1, 24), { m: CURB, h: 0.34 }); for (let i = 0; i < 110; i++) { const [px, py] = ring(CX, CY, 5.9 + 1.6 * roll(i * 3.1 + a0), a0 + 3 + (a1 - a0 - 6) * roll(i * 1.3 + a0), a0 + 3 + (a1 - a0 - 6) * roll(i * 1.3 + a0), 1)[0]; k.bush(px, py, 0.32, 0.3 + 0.25 * roll(i), i % 3 ? BLOOM[i % BLOOM.length] : LEAF[i % 3], { z: g(px, py) + 0.2, sides: 6, rings: 2 }); } }
for (let a = 0; a < 360; a += 22.5) { const [x, y] = ring(CX, CY, 9, a, a, 1)[0]; if (Math.abs(sin((a * PI) / 180)) < 0.1) continue; k.box(WHITE, x, y, 0.42, 0.42, g(x, y), g(x, y) + 0.8); k.box("lamp #ffe9c4", x, y, 0.26, 0.26, g(x, y) + 0.8, g(x, y) + 0.98); }

// ---- From the court to the doors ----

k.area(PLAZA, [[-33, -6.2], [-20.6, -6.2], [-20.6, 3.2], [-33, 3.2]], 0, { level: () => FLOOR + 0.01 });
for (const s of [-1, 1]) { const y = -1.5 + s * 6.4; k.flowers([[-31, y - 1.1], [-23, y - 1.1], [-23, y + 1.1], [-31, y + 1.1]], { colors: BLOOM, band: 0.5 }); for (const x of [-29, -25]) k.small(x, y + s * 2.8, 3, 1.3, x < -27 ? "paint #9b4a55" : "paint #52713f"); k.cone(-22, y + s * 1.2, 0.55, 2.4, "paint #35553c", { column: true }); }

// ---- Walks, from OpenStreetMap ----

const walk = (points, wide = 2) => k.walk(points, wide, { m: WALK, h: 0.2, every: 2.4 });
walk([[23, 25], [20, 27], [-13, 27], [-15, 25], [-16, 20], [-20, 19], [-24, 18], [-24, 10], [-23, 8], [-23, -1], [-24, -11], [-24, -32], [-22, -35], [-18, -37], [-18, -43], [-21, -47], [-19, -52], [-13, -54], [-9, -55], [-6, -51], [-4, -45], [2, -45], [8, -47], [12, -45], [13, -40], [17, -37], [20, -37], [26, -40], [29, -39], [32, -35], [30, -28], [32, -20], [29, -16], [26, -16], [23, -25], [20, -29], [-15, -28], [-17, -21], [-24, -20]], 2.2);
walk([[26, -16], [28, -6], [29, 0], [29, 5], [23, 24]], 2.4); walk([[-31, -11], [-35, -14], [-39, -17], [-39, -19]]); walk([[-32, 10], [-36, 14], [-40, 16]]); walk([[-105, -72.5], [50, -73]], 1.8); walk([[-97, 10.5], [-58, 10.5]], 1.6); walk([[-97, -10.5], [-60, -10.5]], 1.6);

// ---- The south garden ----

const bed = (x0, x1, y0, y1, n, seed, kinds, r = 0.75, high = 0.7) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * roll(i * 1.7 + seed), y = y0 + (y1 - y0) * roll(i * 2.9 + seed * 3); k.bush(x, y, r * (0.7 + 0.6 * roll(i + seed)), high * (0.6 + 0.8 * roll(i * 5 + seed)), kinds[i % kinds.length], { sides: 7, rings: 3 }); } };
bed(-29, -26, -62, -18, 60, 1, LEAF); bed(-29, -26, 10, 40, 34, 2, LEAF); bed(-15, 30, -68, -60, 80, 3, [...LEAF, ...SAGE], 1, 0.9); bed(-24, -22, -60, -46, 16, 4, SAGE); bed(34, 42, -60, -18, 46, 5, [...SAGE, ...LEAF]); bed(34, 42, 18, 62, 46, 6, [...SAGE, ...LEAF]); bed(-20, 28, 62, 68, 60, 7, LEAF, 1, 0.9); bed(-12, 20, -36, -32, 26, 8, [...LEAF, BLOOM[1]], 0.6, 0.5);
for (const [x, y] of [[-14, -48], [3, -55], [17, -52], [-8, -39], [22, -33], [7, -36], [-22, 36], [-12, 33], [2, 58], [20, 58]]) k.small(x, y, 2.8 + roll(x + y), 1.3, x % 3 ? "paint #4c7040" : "paint #7c8f4a");
for (const [x, y] of [[-18, -31], [-10, -31], [-2, -31], [6, -31], [14, -31], [-14, 30.5], [-6, 30.5], [2, 30.5], [10, 30.5], [18, 30.5]]) k.cone(x, y, 0.55, 2.2 + 0.5 * roll(x), "paint #35553c", { column: true });
for (const [x, y] of [[-21, -41], [-12, -50], [0, -48], [10, -43], [22, -41], [29, -34], [-22, -14], [-22, 14], [27, -10], [27, 10]]) k.bollard(x, y, { m: IRON });

// ---- The white pergolas north and south ----

const pergola = (x0, x1, y0, y1) => {
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 3.4)) for (const y of [y0, y1]) { const z = g(x, y); k.box(WHITE, x, y, 0.32, 0.32, z, z + 2.7); k.box(WHITE, x, y, 0.46, 0.46, z, z + 0.35); }
  for (const y of [y0, y1]) k.bar(WHITE, [x0 - 0.5, y, g(x0, y) + 2.78], [x1 + 0.5, y, g(x1, y) + 2.78], 0.2);
  for (let x = x0; x <= x1; x += 0.85) k.bar(WHITE, [x, y0 - 0.45, g(x, y0) + 2.95], [x, y1 + 0.45, g(x, y1) + 2.95], 0.12);
};
pergola(-13, 6, 25.6, 28.6); pergola(-13, 17, -30, -27.2);

// ---- The east terrace, its wall, and the fence ----

k.area(PLAZA, [[20, -15], [20, 12], [23, 12], [29, 0], [23, -14]], 0.17);
for (const s of [-1, 1]) { k.flowers([[31, s * 4 - 2], [36, s * 4 - 2], [36, s * 4 + 2], [31, s * 4 + 2]], { colors: BLOOM, band: 0.5 }); bed(33, 40, s * 13 - 5, s * 13 + 5, 16, 20 + s, [...LEAF, SAGE[0]]); }
k.hold([[44, -19], [48, -14], [52, -7], [53, -1], [52, 5], [49, 11], [45, 17]], (x, y) => g(x, y) + 1.15, { m: STONE, cap: WHITE, thick: 0.5, every: 3 });
/** An iron fence between square stone posts. */
const fence = (points) => {
  const posts = k.spots(points, 6, 0.01);
  for (const [x, y] of [...posts, points.at(-1)]) { const z = g(x, y); k.box(STONE, x, y, 0.62, 0.62, z - 0.3, z + 1.75); k.box(WHITE, x, y, 0.78, 0.78, z + 1.75, z + 1.9); }
  k.along(points, 3, (a, b) => { for (const h of [0.25, 1.35]) k.bar(IRON, [...a, g(...a) + h], [...b, g(...b) + h], 0.06); });
  for (const [x, y] of k.spots(points, 0.42)) { const z = g(x, y); k.bar(IRON, [x, y, z + 0.1], [x, y, z + 1.55], 0.035); }
};
fence([[44, -69], [44, -19]]); fence([[45, 17], [46, 70]]); fence([[-30, -69.5], [44, -69]]); fence([[-30, 70], [46, 70]]);

k.save(out);
