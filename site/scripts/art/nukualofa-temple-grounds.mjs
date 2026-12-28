// The grounds of the Nuku'alofa Tonga Temple: lawns, walks, the drive and parking, raised flower beds, hedges, the fence with its gate posts, the name sign, a flagpole, lamps and benches.
// The site, drive and parking follow OpenStreetMap. The beds, fence, sign and hedges follow photos of the front. Which parking spaces are taken is typical, not recorded. The land is flat.
//   node --experimental-strip-types site/scripts/art/nukualofa-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { kit, roll } from "./temple-kit.mjs";
import { text } from "./nukualofa-letters.mjs";
import { L, u0 } from "./nukualofa-temple-massing.mjs";

const [out] = process.argv.slice(2), { atan2, hypot, max, ceil, PI, cos, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/nukualofa-temple-grounds.mjs OUT.glb");
// The map's own land under the grounds, so that nothing sinks into it.
const PLACE = new URL("../../../places/to/nuku-alofa/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
const { hills } = json("scene.json"), { center } = json("place.json"), AT = [-21.162561, -175.27232];
const EAST = (AT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), NORTH = (AT[0] - center[0]) * 111320, up = groundOf(hills), zero = up(EAST, -NORTH), ground = (x, y) => up(EAST + x, -(NORTH + y)) - zero;
const k = kit({ ground }), LAWN = "dull #5f8a3c", LAWN2 = "dull #679441", WALK = "stone #d3cec2", CURB = "stone #bdb7aa", ASPHALT = "dull #5a5b5d", LINE = "paint #e8e8e4", SOIL = "dull #6a4a37", IRON = "metal #26292b", WHITE = "stone #eeebe2", LETTER = "paint #4f4a44", GREEN = "paint #2f5a3a";
const line = (list) => list.map(([u, v]) => L(u, v)), rectUV = (u1, u2, v1, v2) => line([[u1, v2], [u2, v2], [u2, v1], [u1, v1]]);
/** Extra spots along a line. */
const fine = (l, step = 2) => l.flatMap((a, i) => { const b = l[i + 1]; if (!b) return [a]; const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); });
const turnOf = (a, b) => (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI;
const RIGHT = turnOf(L(0, 0), L(1, 0));

// The site, as OpenStreetMap outlines it, with mown stripes.
const SITE = [[-97.9, -23.1], [-32.9, -54.3], [-27.6, -49.9], [-18.5, -54.5], [-17.7, -61.3], [42.7, -90.6], [60.8, -47.5], [69.6, -25.4], [80.9, 2.6], [91.7, 26], [61.4, 40.8], [-51, 94.5]];
k.fill((x, y) => (Math.floor((-x * 0.423 - y * 0.906) / 3.2) % 2 ? LAWN : LAWN2), SITE, 0.08, 1.5);

// The drive that loops behind the temple, and the parking along it.
const DRIVE = [[-76.1, -46.3], [-33.2, 43.2], [-30.2, 46], [-26.1, 47.2], [-22.3, 47], [51.6, 10.7], [55.5, 7.9], [56.9, 3.7], [56.1, 0.3], [15.1, -89.1]];
k.path(ASPHALT, fine(DRIVE, 3), 6, 0.1, { curb: CURB });
const LOTS = [[[25.9, -73.4], [58.2, -3.7], [63.9, -6.4], [31.5, -76.1]], [[-18.9, 50.2], [-16.2, 55.8], [45.2, 26.2], [42.5, 20.6]], [[-71.9, -25.3], [-76.8, -23.1], [-49.1, 37.1], [-44.2, 34.8]]];
const CARS = ["paint #e9e9e6", "paint #8d9298", "paint #2f3b52", "paint #8c2f2f", "paint #c8c2b4", "paint #35383b"];
LOTS.forEach((r, n) => {
  k.fill(ASPHALT, r, 0.12, 0.6);
  // The long side runs from the first corner to the second, or to the fourth.
  const [a, b, d] = hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) > hypot(r[3][0] - r[0][0], r[3][1] - r[0][1]) ? [r[0], r[1], r[3]] : [r[0], r[3], r[1]];
  const long = hypot(b[0] - a[0], b[1] - a[1]), deep = hypot(d[0] - a[0], d[1] - a[1]), e = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], f = [(d[0] - a[0]) / deep, (d[1] - a[1]) / deep], turn = turnOf(a, b);
  for (let i = 0, s = 1; s + 2.7 < long; i++, s += 2.7) {
    k.slab(LINE, a[0] + e[0] * s + (f[0] * deep) / 2, a[1] + e[1] * s + (f[1] * deep) / 2, 0.1, deep * 0.9, 0.12, 0.14, turn);
    if (roll(n * 31 + i) > 0.35) continue;
    const c = [a[0] + e[0] * (s + 1.35) + (f[0] * deep) / 2, a[1] + e[1] * (s + 1.35) + (f[1] * deep) / 2], body = CARS[Math.floor(roll(n * 7 + i * 3) * CARS.length)];
    k.slab(body, ...c, 1.8, 4.2, 0.42, 1.0, turn); k.slab("glass #3d4d5a", ...c, 1.7, 2.3, 1.0, 1.42, turn); k.slab(body, ...c, 1.66, 1.6, 1.42, 1.5, turn);
    for (const sx of [-0.85, 0.85]) for (const sy of [-1.35, 1.35]) k.slab("paint #1d1e20", c[0] + e[0] * sx + f[0] * sy, c[1] + e[1] * sx + f[1] * sy, 0.24, 0.66, 0.12, 0.66, turn);
  }
});

// Walks: round the building, out to the gate, and across the front.
const walk = (list, wide, closed = false) => k.path(WALK, fine(line(list), 2), wide, 0.16, { closed });
walk([[-31.5, 22], [35.8, 22], [35.8, -12], [6.5, -13], [-5, -13], [-31.5, -12]], 2.2, true);
walk([[u0, 33], [u0, 52]], 3.4); walk([[u0 - 20, 34], [u0 + 20, 34]], 2.6); walk([[-34, 34], [u0 - 20, 34]], 2); walk([[u0 + 20, 34], [39, 34]], 2);
walk([[u0 - 9, 22], [u0 - 9, 34]], 2.2); walk([[u0 + 9, 22], [u0 + 9, 34]], 2.2);
k.fill(WALK, rectUV(u0 - 8, u0 + 8, 30, 35.5), 0.165, 0.8);

// Low planting against the walls, with a gap at the entrance.
for (const [u1, u2] of [[-27.5, -13.5], [15.5, 31.5]]) k.bed(rectUV(u1, u2, 19.6, 20.7), { colors: ["paint #c2414f", "paint #e8e1d2", "paint #d9962f"], step: 0.55, high: 0.3, band: 0.5 });
// The raised beds in the front lawn, left of the walk as one faces the temple, and their mates on the right.
for (const [u1, u2, v1, v2] of [[-29, -20, 38, 43], [-18, -7, 38, 43], [-27, -17, 46, 50.5], [-15, -5, 46, 50.5], [10, 21, 38, 43], [23, 32, 38, 43]]) {
  k.bed(rectUV(u1, u2, v1, v2), { colors: ["paint #b83248", "paint #e9b32c", "paint #f1ece0", "paint #7a4fa8"], step: 0.6, high: 0.36, edge: "stone #c9b99c", band: 0.8, soil: SOIL });
  k.path("stone #c9b99c", fine(line([[u1, v1], [u2, v1], [u2, v2], [u1, v2], [u1, v1]]), 2), 0.35, 0.34, { across: 1 });
}
// Clipped hedges beside the long walk and along the fence.
for (const u of [-2.6, 2.6]) k.hedge(fine(line([[u0 + u, 36], [u0 + u, 51]]), 2), { wide: 0.7, high: 0.6 });
for (const [a, b] of [[-45, u0 - 7], [u0 + 7, 43]]) k.hedge(fine(line([[a, 55.4], [b, 55.4]]), 3), { wide: 1, high: 0.8 });
for (let u = -30; u <= 34; u += 3.2) if (u < u0 - 14 || u > u0 + 14) k.shrub(...L(u, 23.6), 0.55, 0.8);
for (const [u, v] of [[-9, 36], [11, 36], [-32, 36], [36, 36], [-33, 52], [37, 52]]) k.shrub(...L(u, v), 0.9, 1.3);

// The fence along the road, stepping in at the sign, and round the two sides.
const iron = (list) => k.fence(fine(line(list), 6), { high: 1.8, iron: IRON, stone: WHITE, every: 9, bars: 0.3, postWide: 0.42 });
iron([[-47, 58], [u0 - 5.5, 58], [u0 - 4, 55.6]]); iron([[u0 + 4, 55.6], [u0 + 5.5, 58], [45, 58]]);
iron([[-47, 58], [-55, 30], [-55, -30]]); iron([[45, 58], [55, 30], [55, -10]]);
// The name sign at the middle of the fence.
{
  const at = L(u0, 56.2);
  k.slab(WHITE, ...at, 6.8, 0.75, 0, 0.3, RIGHT); k.slab(WHITE, ...at, 6, 0.5, 0.3, 2.6, RIGHT); k.slab(CURB, ...at, 6.3, 0.65, 2.6, 2.74, RIGHT);
  const rows = [["TEMIPALE", 0.3, 2.05], ["TONGA", 0.3, 1.65], ["SIASI 'O SISU KALAISI", 0.17, 1.24], ["'O E KAU MA'ONI'ONI", 0.17, 0.94], ["'I HE NGAAHI 'AHO KIMUI NI", 0.17, 0.64]];
  for (const [t, h, z] of rows) text(k, LETTER, t, h, (x, q) => [...L(u0 + x, 56.47), ground(...at) + z + q]);
  k.bed(rectUV(u0 - 3.8, u0 + 3.8, 56.8, 57.8), { colors: ["paint #c2414f", "paint #f1ece0"], step: 0.45, high: 0.28, band: 0.4 });
}
// The flagpole. It carries no flag, because the site shows no flags.
{
  const p = L(-12, 45);
  k.post(WHITE, ...p, [[0.5, 0], [0.5, 0.35], [0.14, 0.45], [0.09, 6], [0.05, 13.5], [0.12, 13.65], [0.01, 13.8]], 10);
}
// Low green lamps along the walks, tall ones by the drive and parking, and benches at the doors.
const bollard = (u, v) => { const p = L(u, v); k.post(GREEN, ...p, [[0.16, 0], [0.16, 0.75], [0.21, 0.8], [0.21, 0.86]], 8); k.post("lamp #ffe6b8", ...p, [[0.13, 0.86], [0.13, 1.02]], 8); k.post(GREEN, ...p, [[0.22, 1.02], [0.03, 1.14]], 8); };
for (let v = 37; v <= 51; v += 4.6) for (const u of [-4, 4]) bollard(u0 + u, v);
for (let u = -30; u <= 36; u += 8) if (Math.abs(u - u0) > 6) bollard(u, 32.2);
for (const [u, v] of [[-44, 52], [42, 52], [-45, 20], [45, 20], [-45, -14], [45, -16], [-20, -20], [20, -20]]) k.lamp(...L(u, v), { tall: 4.2 });
for (const u of [-7, -4.6, 4.6, 7]) k.bench(...L(u0 + u, 32.6), RIGHT, { wood: "paint #8a8f8c" });
k.save(out);
