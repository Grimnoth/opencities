// The grounds of the Rexburg Idaho Temple: white terraces and planters, the lower court with its stairs, the oval garden to the west, lawns, the plaza with the name stone, the fence, the drive and the parking.
// Walks, stairs, lawns, garden beds, benches and parking follow OpenStreetMap. The height of every terrace and wall is the bare ground of the public 2018 laser scan, in rexburg-temple-grounds.json. The name stone, planters and fence look as they do in the openly licensed photos in places/us/rexburg/SOURCES.md.
// Typical, not recorded: which flowers grow where, the shape of the gates, lamps, and which parking spaces are taken.
//   node site/scripts/art/rexburg-temple-grounds.mjs OUT.glb   Once it is on the map, run rexburg-floors.mjs, so that people walk on its terraces.
import { text } from "./temple-letters.mjs";
import { lift, REXBURG, terraces } from "./rexburg.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/rexburg-temple-grounds.mjs OUT.glb");
const UP = lift();
const k = grounds(...REXBURG, { land: terraces() }), g = k.ground, Z = (v) => v + UP;
/** OpenStreetMap's spots, moved onto the laser scan. */
const O = (list) => list.map(([x, y]) => [x + 0.3, y + 0.6]);

const LAWN = "dull #567539", LAWN2 = "dull #5e7f3f", WALK = "stone #d8d4ca", WHITE = "paint #e6e4dd", CAP = "paint #eeece6", ASPHALT = "dull #57595b", CURB = "stone #cdc9bf", TAN = "metal #a2977c", IRON = "metal #4a463c", HEDGE = "paint #3d5f35", LEAF = ["paint #456d38", "paint #55793c", "paint #3b5f3a"], RED = "paint #7d3a3b", TWIG = "paint #84594c", GRASS = "paint #a89c62", PLUM = "paint #5f3b46";
const TULIP = ["paint #d23a4e", "paint #f4c534", "paint #f6f1ea", "paint #8c5cba"], SUMMER = ["paint #f6f1ea", "paint #c8385a", "paint #f3b53a"], COOL = ["paint #7f5fb8", "paint #f6f1ea", "paint #d87fa8"];

// ---- Lawns, mown in stripes ----

const LAWNS = [
  [[72, 7.7], [72.3, 45.1], [71.8, 46.2], [71.1, 47.4], [69.6, 48.5], [68.2, 48.9], [-102.5, 49.4], [-102.6, 24.7], [-60.4, 24.5], [-60.4, 8.6], [-47.4, 8.6], [-43.2, 19.1], [-43.3, 24.6], [35, 23.6], [36.8, 21], [38.4, 18.2], [39.7, 15.7], [40.5, 12.9], [40.9, 10.2], [41, 7.4]],
  [[72.3, -8.7], [41.1, -8.6], [40.9, -11.1], [40, -14.2], [39, -17.3], [37.3, -20.8], [35.1, -24.1], [33.8, -25], [30.9, -25.1], [30.7, -26.6], [27.8, -26.7], [27.8, -31.6], [28.9, -34.4], [37.4, -43], [68.5, -43.3], [72.3, -39.1]],
  [[-60.7, -8.5], [-47.4, -8.6], [-44.3, -18.4], [-44.3, -24.4], [-39.2, -24.4], [-39.2, -42.8], [-52.2, -42.8], [-60.2, -46.2], [-64.1, -50.8], [-64.3, -54.2], [-64.4, -56.8], [-65.7, -61.2], [-149.7, -61.3], [-150, -0.9], [-140.2, -1], [-140.4, -23.8], [-116.9, -24], [-116.9, -26.3], [-102.6, -26.4], [-102.6, -24.2], [-60.8, -24.6]],
  [[-34.3, -24.3], [-34.4, -42.6], [-7.9, -42.8], [2.4, -31.8], [2.5, -24.5]], [[-140.7, 2.5], [-149.8, 2.5], [-149.5, 52], [-144.8, 52], [-134.6, 48.9], [-117.2, 48.8], [-117.3, 24.9], [-140.6, 25]], [[-114, 48.9], [-105.6, 48.9], [-105.7, 24.8], [-114, 24.8]], [[-60.4, 5.4], [-60.5, -5.3], [-50.1, -5.4], [-50, 5.3]],
  [[60, 3.5], [68.6, 3.4], [68.5, -4.8], [59.9, -4.7]], [[43.9, 3.6], [57.1, 3.5], [57.1, -4.6], [43.8, -4.5]],
];
// Grass under everything, so that no gap shows beside a walk.
k.area(LAWN2, [[-151, -62.6], [-65, -62.6], [-60.4, -47.6], [-52, -44.8], [-7.4, -44.4], [6, -33], [22.6, -33], [36, -44.6], [73, -44.8], [73, 50.5], [-104, 50.4], [-117, 50.4], [-134, 50.8], [-145, 53], [-151, 53]], 0.02, { cell: 5 });
for (const r of LAWNS) k.area((x) => (floor((x + 300) / 2.5) % 2 ? LAWN : LAWN2), O(r), 0.05, { cell: 2.6 });
// The oval lawn in the garden to the west.
const OVAL = O([[-133.5, -5.1], [-132.9, -8.3], [-131.2, -10.8], [-129.2, -12.8], [-126.4, -14.9], [-122.4, -16.5], [-118.3, -16.9], [-100.1, -17.1], [-85, -17.1], [-75.9, -16.8], [-72.6, -15.1], [-69.9, -12.5], [-67.8, -9.7], [-66.9, -5.5], [-67.1, 5.5], [-68.2, 9.9], [-70.2, 12.3], [-72.8, 14.9], [-76, 16.5], [-79.9, 17.3], [-118.8, 17.6], [-122.5, 17.3], [-126.1, 16.2], [-129.6, 14.2], [-132.1, 11.5], [-133.3, 8.1]]);
k.area((x) => (floor((x + 300) / 2.5) % 2 ? LAWN2 : LAWN), OVAL, 0.05, { cell: 2.6 });

// ---- Walks and stairs ----

const walk = (list, w, o) => k.walk(O(list), w, { m: WALK, ...o });
// The plaza before the porch, and the walks on both sides of its lawns.
k.area(WALK, O([[36.7, 4.9], [41.4, 4.6], [43.4, 4.6], [43.4, -5.4], [41, -5.6], [36.8, -5.6], [31, -5.4], [30.2, -5.4], [30.2, 4.3], [31, 4.4]]), 0.12, { cell: 2.6 });
walk([[73, 6.2], [40.8, 6.2]], 2.6); walk([[73, -6.6], [40.8, -6.6]], 2.6); walk([[58.5, 5], [58.5, -5.4]], 2.4, { h: 0.17 });
walk(smooth([[40.8, 6.4], [38.8, 8], [37.8, 12.5], [35.6, 18], [33, 21.6], [30, 22.2], [17.9, 22.3]], 2), 2.4, { h: 0.14 }); walk(smooth([[40.2, -6.4], [38.6, -8.6], [37.3, -13.5], [34.8, -19], [31.2, -22.2], [22.7, -22.6]], 2), 2.4, { h: 0.14 });
walk([[22.7, -22.5], [4.8, -22.4], [-36.6, -21.9]], 2.4); walk([[14, 22.4], [-9.7, 22.8]], 2.4); walk([[-14.3, 22.8], [-37.5, 23.1]], 2.4);
k.stairs([18.2, 22.95], [14.3, 23], 2.4, { from: g(18.6, 23) + 0.13, to: g(13.8, 23) + 0.13, rail: IRON }); k.stairs([-9.4, 23.4], [-14, 23.4], 2.4, { from: g(-8.8, 23.4) + 0.13, to: g(-14.8, 23.4) + 0.13, rail: IRON });
walk([[22.5, -31.1], [22.7, -23.5]], 2.6); walk([[4.8, -23.5], [5.4, -31.2]], 2.6); walk([[-36.8, -23], [-36.9, -43.1]], 2.6);
walk([[-51.7, -44], [-36.9, -43.6], [-8.8, -43.5], [-5.9, -42.3], [5.4, -31.6], [22.4, -31.6], [35.6, -42.8], [38.3, -44], [68.2, -44.1], [72.5, -40.6]], 2);
walk([[-65, -62], [-64, -59.8], [-63.2, -53], [-61.2, -48.5], [-57.3, -45.7], [-51.7, -44]], 2); walk([[71.8, -57.2], [71.6, -41.5]], 1.8);
// The lower court to the west, paved from wall to wall.
k.area(WALK, [[-43.6, -12.6], [-42, -20.8], [-33.3, -21.4], [-33.3, 21.4], [-41, 22], [-43.4, 13.6], [-44.2, 8], [-44.4, 0], [-44.2, -6]], 0.12, { cell: 2.2 }); k.area(WALK, [[-33.3, -11.9], [-25, -11.9], [-25, 11.9], [-33.3, 11.9]], 0, { level: (x, y) => max(Z(-0.33), g(x, y) + 0.11), cell: 2.6 });
for (let y = -20; y <= 20; y += 4) k.path("stone #b9b3a7", [[-42.6, y], [-33.4, y]], 0.05, 0.14); for (const x of [-41, -37]) k.path("stone #b9b3a7", [[x, -20], [x, 21]], 0.05, 0.14);
// Stairs go down on both sides to a landing, and on to the garden.
const down = (a, b, w) => k.stairs(a, b, w, { from: g(...a) + 0.13, to: g(...b) + 0.13, rail: IRON }); down([-42.9, -16.2], [-46, -7.6], 2.6); down([-42.6, 19], [-46.2, 10.6], 2.6);
walk(smooth([[-46.4, -7.4], [-46.9, -4], [-47.2, 0.5], [-46.8, 5], [-46.4, 9.6]], 2), 2.6, { every: 1.6 }); down([-47.4, -5.9], [-58.4, -5.6], 2.6); down([-47.4, 8.2], [-58.6, 8], 2.6);
walk([[-58.3, -6.2], [-61.8, -6.2]], 2.4); walk([[-58.3, 7.4], [-61.8, 7.4]], 2.4);
// The walk around the oval garden, and the ways to it.
const LOOP = [[-61.7, 7.4], [-61.5, 19.9], [-64.4, 23.5], [-91.5, 23.5], [-118.7, 23.5], [-135, 23.8], [-138.7, 20], [-138.7, 1.2], [-138.6, -18.5], [-134.9, -22.2], [-100, -22.7], [-66.3, -23.2], [-61.8, -18.5], [-61.8, -6.2]]; walk(LOOP, 2.4, { closed: true, edge: CURB });
walk([[-115.5, 24.6], [-115.6, 50]], 2.2); walk([[-104, 50], [-104.1, 24.6]], 2.2); walk([[-117, -22.7], [-117, -25.8], [-102.5, -25.8], [-102.5, -22.7]], 1.8, { h: 0.14 });

// ---- White walls that hold the terraces ----

const hold = (p, top, o) => k.hold(p, typeof top === "number" ? Z(top) : top, { m: WHITE, cap: CAP, joint: "stone #c6c2b7", thick: 0.42, every: 3.2, deep: 1, ...o });
for (const s of [-1, 1]) {
  const high = s < 0 ? 3.25 : 2.35, end = s < 0 ? -19.4 : -20.6, y = (v) => s * v; hold([[-28, y(12.4)], [-33.1, y(12.4)], [-33.1, y(21.3)], [-28, y(21.3)]], 1.2); hold([[-25.1, y(12.35)], [-28, y(12.35)], [-28, y(21.35)], [end, y(21.35)]], high);
  // Both levels are planted.
  const r = (a, b, c, d) => (s > 0 ? [[a, c], [b, c], [b, d], [a, d]] : [[a, -d], [b, -d], [b, -c], [a, -c]]); k.cover(r(-32.8, -28.3, 12.7, 21), { m: [...LEAF, RED, GRASS], step: 0.95, high: 0.7, level: () => Z(0.85) }); k.cover(r(-27.7, -22.7, 14.3, 21), { m: [...LEAF, TWIG, PLUM], step: 1.05, high: 0.85, level: () => Z(high - 0.4) });
  for (const q of [14.4, 17, 19.6]) k.cone(-30.5, y(q), 0.6, 2.6, "paint #35563a", { z: Z(0.9), column: true }); k.small(-25.3, y(18), 3.4, 1.6, RED, { z: Z(high - 0.35) });
  // Beds beside the doors on the lower court.
  const bed = r(-32.2, -28.4, 3.2, 8.2); hold([...bed, bed[0]], 0.32, { thick: 0.3, every: 9 }); k.flowers(bed.map(([a, b]) => [a + (a < -30 ? 0.3 : -0.3), b]), { colors: s > 0 ? TULIP : SUMMER, level: () => Z(0.1), edge: null, band: 0.62 }); k.cone(-29.2, y(5.7), 0.5, 2.4, "paint #33573a", { z: Z(0.2), column: true });
  // The beds along the wall over the garden.
  const over = O(s > 0 ? [[-38.8, 12.4], [-42.3, 12.2], [-43.2, 9], [-43.8, 6.4], [-44, 2.6], [-38.9, 2.6]] : [[-39.1, -2.9], [-44, -3], [-43.8, -6.4], [-43.2, -10.2], [-42.8, -12.5], [-39, -12.4]]); k.cover(over, { m: [...LEAF, RED, "paint #c9b248"], step: 0.95, high: 0.6, edge: CURB, h: 0.15 }); k.leafy([over.at(s > 0 ? 0 : -1), over.at(s > 0 ? -1 : 0)].map(([a, b]) => [a - 0.6, b]), { high: 0.7, wide: 0.7, m: HEDGE }); k.small(-41.4, y(7.6), 3.1, 1.4, s > 0 ? RED : "paint #6f8f3e");
}
hold(smooth([[-43.2, -14.6], [-44.2, -9.5], [-44.9, -4], [-45, 0.4], [-44.9, 5], [-44.2, 10.6], [-43, 16.2]], 2.4), 0.45, { every: 2.4 }); hold([[-49.3, -4.6], [-49.3, 6]], (x, y) => g(-47.6, y) + 0.45); for (const y of [2.8, -1.3]) k.bench(-48.6, y + 0.6, 90, { wood: "stone #cfcac0", iron: "stone #bdb8ad" });
for (const y of [-1.3, 2, 16.4]) k.bench(-41.5 + (y > 10 ? 1.4 : 3.6), y + 0.6, 90); k.bench(-40.6, -14.6, 90);

// Low white walls curve around the planting on both sides of the porch.
for (const [s, r] of [[1, O([[31, 20.1], [33.1, 17.9], [34.5, 15.2], [35.6, 12.6], [36.4, 9.5], [36.7, 6.6], [36.7, 4.9]])], [-1, O([[31, -21.2], [33, -19.3], [34.3, -16.6], [35.5, -13.9], [36.3, -11], [36.8, -8.4], [36.9, -6]])]]) {
  const wall = [[29, s > 0 ? 20.7 : -20.6], ...r, [31.6, s > 0 ? 5.5 : -5.4]], inner = [[30.6, s > 0 ? 6 : -5.9], [30.6, s > 0 ? 17.2 : -17.4], [28.6, s > 0 ? 17.6 : -17.7], [29.2, s > 0 ? 20.4 : -20.3], ...r.map(([x, y]) => [x - 0.35, y])]; hold(wall, 4.75, { every: 2.6 });
  k.cover(s > 0 ? [...inner].reverse() : inner, { m: [...LEAF, RED, GRASS, "paint #7a9150"], step: 0.95, high: 0.6, level: () => Z(4.4) });
  for (const [x, y] of [[33.6, 8.6], [32.6, 12.6], [31.6, 16.2]]) { k.small(x, s * y, 3, 1.3, y > 12 && y < 13 ? "paint #a8b04a" : "paint #6a8c40", { z: Z(4.4) }); } for (const [x, y] of r.slice(1, -1)) k.cone(x - 1.2, y, 0.38, 1.5, "paint #35563a", { z: Z(4.42) });
}

// ---- The plaza lawns and the name stone ----

{ const r = O([[45, 2.5], [56, 2.45], [56, -3.5], [45, -3.4]]), [a, b, c, d] = r; for (const [p, q, e] of [[a, b, 1], [d, c, -1]]) k.flowers(e > 0 ? [[p[0], p[1] - 1.5], [q[0], q[1] - 1.5], q, p] : [p, q, [q[0], q[1] + 1.5], [p[0], p[1] + 1.5]], { colors: TULIP, band: 0.42 });
  k.flowers(gon(50.8, 0.1, 1.35, 14), { colors: SUMMER, band: 0.45 }); k.cone(50.8, 0.1, 0.55, 2.4); for (const x of [45.8, 55.8]) k.cone(x, 0.1, 0.5, 2, "paint #35563a"); }
{
  // White stone in three courses, each a little narrower, with the name on the side to the street.
  const x = 64.4, y = 0.1, z = g(x, y), f = (w, d, h) => [rect(x, y, d, w), z + h]; k.skin(WHITE, [f(8.3, 1.75, -0.6), f(8.3, 1.75, 0.34), f(8.2, 1.65, 0.38), f(8.05, 1.55, 0.5), f(7.6, 1.2, 0.62), f(7.55, 1.15, 1.82)]); k.skin(CAP, [f(7.55, 1.15, 1.8), f(7.62, 1.2, 1.84), f(7.62, 1.2, 1.92), f(7.35, 1, 2.02)]);
  for (const s of [1, -1]) for (const [words, high, h] of [["THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.17, 1.36], ["REXBURG IDAHO TEMPLE", 0.17, 0.96]]) text(k, "paint #857f73", words, high, (u, v) => [x + s * 0.6, y + s * u, z + h + v], { gap: 0.1 });
  k.flowers([[65.7, -4], [67.2, -4], [67.2, 4.2], [65.7, 4.2]], { colors: SUMMER, band: 0.4 }); k.flowers([[61.6, -4], [63.1, -4], [63.1, 4.2], [61.6, 4.2]], { colors: COOL, band: 0.4 });
}

// ---- Beds along the walls ----

/** Shrubs in a loose row: mostly green, some red twigs and tall grass, as the photos show. */
const row = (a, b, n, { deep = 2.4, big = 1, seed = 1 } = {}) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t + (roll(i * 3.1 + seed) - 0.5) * 1.2, y = a[1] + (b[1] - a[1]) * t + (roll(i * 5.7 + seed) - 0.5) * deep, q = roll(i * 7.9 + seed); if (q < 0.14) k.cone(x, y, 0.5, 2.1, "paint #33573a", { column: true }); else k.bush(x, y, (0.5 + 0.4 * roll(i + seed)) * big, (0.6 + 0.7 * roll(i * 2.3 + seed)) * big, [...LEAF, TWIG, GRASS, PLUM, "paint #6d8a45"][floor(roll(i * 11.3 + seed) * 7)]); } };
const SOIL = "dull #5b4534"; for (const r of [[[-22.4, 14.2], [23.4, 14.2], [23.4, 20.8], [-27, 20.8]], [[-19, -20.8], [2.6, -20.8], [2.6, -14.2], [-22.4, -14.2]], [[13.4, 12.2], [23.2, 12.2], [23.2, 14.2], [13.4, 14.2]]]) k.area(SOIL, r, 0.08, { cell: 2.2 });
k.area(SOIL, O([[23.4, -17.3], [23.7, -21.3], [21.6, -21.3], [18.6, -19], [14.3, -18.1], [10.3, -18.9], [7.8, -21.3], [2.8, -21.3], [2.8, -14.9], [13.2, -14.9], [13.2, -12.8], [23, -12.8]]), 0.08, { cell: 2.2 });
row([-21, 17.6], [22.5, 17.6], 62, { deep: 5, seed: 2 }); row([-20, -17.6], [2, -17.6], 34, { deep: 5, seed: 3 }); row([4, -17], [22.5, -16], 24, { deep: 2.6, seed: 4 });
k.flowers([[-19, 19.7], [12, 19.7], [12, 20.9], [-19, 20.9]], { colors: TULIP, band: 0.4 }); k.flowers([[-18.6, -20.9], [2.6, -20.9], [2.6, -19.7], [-18.6, -19.7]], { colors: SUMMER, band: 0.4 });
for (const [x, y, m] of [[-16, 17, RED], [-6, 17.4, "paint #6f8f3e"], [5, 17, RED], [-14, -17.3, "paint #6f8f3e"], [-4, -17.4, RED], [19.5, -16.4, RED]]) k.small(x, y, 3.3, 1.5, m);
k.area(WALK, O([[8.4, -21.4], [10.4, -19.4], [14.3, -18.6], [18.4, -19.5], [20.8, -21.4]]), 0.11); k.bench(12, -19.7, 0); k.bench(17, -19.7, 0);
// The island between the drive and the temple.
{ const r = O([[8, -24.4], [21.2, -24.3], [21.3, -29.6], [8.1, -29.8]]), [a, b, c, d] = r; k.area(LAWN, [d, c, b, a], 0.05, { cell: 2.6 }); k.flowers([[a[0] + 1, -27.5], [b[0] - 1, -27.5], [b[0] - 1, -25], [a[0] + 1, -25]], { colors: COOL, band: 0.55 }); k.leafy([[a[0] + 0.7, -28.4], [b[0] - 0.7, -28.4]], { high: 0.7, m: HEDGE }); for (const x of [9.2, 14.9, 20.6]) k.cone(x, -26.2, 0.55, 2.3); }

// ---- The oval garden ----

{
  const BEDS = [[[-114.5, -18.5], [-114.5, -21.3], [-134.5, -21.2], [-134.5, -17.9], [-137.6, -17.9], [-137.5, -5.1], [-133.5, -5.1], [-132.9, -8.3], [-131.2, -10.8], [-129.2, -12.8], [-126.4, -14.9], [-122.4, -16.5], [-118.3, -16.9], [-114.5, -16.9]], [[-105.9, 19.7], [-105.8, 22.2], [-65.7, 21.8], [-65.8, 18.4], [-62.9, 18.4], [-63.1, 5.4], [-67.1, 5.5], [-67.4, 7.9], [-68.2, 9.9], [-70.2, 12.3], [-72.8, 14.9], [-76, 16.5], [-79.9, 17.3], [-105.9, 17.6]], [[-137.4, 6], [-137.4, 19], [-134, 19], [-134, 22], [-114.3, 21.9], [-114.3, 17.6], [-118.8, 17.6], [-122.5, 17.3], [-126.1, 16.2], [-129.6, 14.2], [-132.1, 11.5], [-133.3, 8.1], [-133.3, 6]], [[-66.9, -5.5], [-63.2, -5.5], [-63.2, -18.1], [-66.3, -18.1], [-66.3, -21.4], [-105.6, -21.3], [-105.6, -17], [-85, -17.1], [-75.9, -16.8], [-72.6, -15.1], [-69.9, -12.5], [-67.8, -9.7], [-66.9, -7.7]]].map(O);
  BEDS.forEach((r, i) => { k.cover(r, { m: [...LEAF, RED, GRASS, "paint #6d8a45", PLUM], step: 1.25, high: 0.6, edge: CURB }); void i; });
  // A band of flowers follows the edge of the lawn.
  const ring = smooth(OVAL, 3, true); const [l, r] = k.ribbon(ring, 1.5, { closed: true }), n = ring.length, skip = ([x, y]) => (abs(y - 0.6) < 6.2) || (abs(x + 110) < 5.2); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (skip(ring[i]) || skip(ring[j])) continue; const q = [r[i], r[j], l[j], l[i]], area = q.reduce((t, p, a) => t + p[0] * q[(a + 1) % 4][1] - q[(a + 1) % 4][0] * p[1], 0); k.flowers(area > 0 ? q : q.reverse(), { colors: i % 8 < 4 ? TULIP : COOL, band: 0.36, edge: null, step: 0.55 }); }
  for (const [x, y, t] of [[-65.2, -18.9, 135], [-62.1, -22.2, 135], [-63.7, 4, 90], [-63.9, 0.9, 90], [-63.9, -2.5, 90], [-61.4, 23.4, 45], [-64.7, 20.2, 45], [-113.7, 21, 180], [-110, 21, 180], [-106.5, 21, 180], [-113.7, -19.6, 0], [-110, -19.6, 0], [-106.5, -19.6, 0], [-115, -23.7, 0], [-110, -23.7, 0], [-105.6, -23.7, 0], [-137, 4.6, 270], [-137, 1.2, 270], [-137, -2.2, 270]]) k.bench(x + 0.3, y + 0.6, t, { wood: "stone #cfcac0", iron: "stone #bdb8ad" });
  for (const [x, y, m] of [[-128, 18, RED], [-96, 20, "paint #6f8f3e"], [-82, 19.6, RED], [-70, 16, "paint #6f8f3e"], [-128, -17, "paint #6f8f3e"], [-96, -19, RED], [-82, -18.9, "paint #6f8f3e"], [-70, -15.6, RED], [-134.6, 11, "paint #6f8f3e"], [-134.6, -10, RED]]) k.small(x, y + 0.6, 3.2, 1.5, m);
  for (const [x, y] of [[-125, 23.4], [-98, 23.2], [-80, 23.2], [-62, 14], [-62, -12.4], [-80, -22.6], [-98, -22.4], [-125, -21.8], [-138.4, 12], [-138.4, -9]]) k.lamp(x + (abs(x) > 130 || abs(x) < 63 ? 1.6 * (x < -100 ? -1 : 1) : 0), y + (abs(x) > 130 || abs(x) < 63 ? 0 : y > 0 ? 1.9 : -1.6), { tall: 3.4, iron: IRON });
}

// ---- The fence and its gates ----

{
  const high = 1.65, near = (pts, w) => (x, y) => pts.some(([a, b]) => hypot(x - a, y - b) < w), GATES = [[67, 6.8, 0], [67, -6, 0], [-20, 30, 1]];
  /** Tan bars with round tops, two rails, and a wider post now and then. */
  const fence = (points, skip = () => false) => k.along(points, 2.4, (a, b, d) => {
    if (skip((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) return; const L = hypot(b[0] - a[0], b[1] - a[1]), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], turn = (atan2(d[1], d[0]) * 180) / PI, z = (t) => g(...a) * (1 - t) + g(...b) * t, many = max(3, round(L / 0.17));
    k.prism(TAN, rect(...a, 0.09, 0.09, turn), g(...a) - 0.2, g(...a) + high + 0.1); for (const h of [0.16, high - 0.22]) k.bar(TAN, [...a, g(...a) + h], [...b, g(...b) + h], 0.04, 0.05);
    for (let i = 1; i < many; i++) { const t = i / many, p = at(t), n = [d[0] * 0.013, d[1] * 0.013], top = z(t) + high - (i % 2 ? 0 : 0.13); k.quad(TAN, [p[0] - n[0], p[1] - n[1], z(t) + 0.08], [p[0] + n[0], p[1] + n[1], z(t) + 0.08], [p[0] + n[0], p[1] + n[1], top], [p[0] - n[0], p[1] - n[1], top]); k.quad(TAN, [p[0] + n[0], p[1] + n[1], z(t) + 0.08], [p[0] - n[0], p[1] - n[1], z(t) + 0.08], [p[0] - n[0], p[1] - n[1], top], [p[0] + n[0], p[1] + n[1], top]); }
  });
  /** A gate: two posts, and two leaves with a pointed stem between square loops, as before the porch in the photos. They stand open. */
  const gate = (x, y, wide) => { const z = g(x, y); for (const s of [-1, 1]) { const c = [x, y + s * (wide / 2 + 0.15)]; k.prism(TAN, rect(...c, 0.2, 0.2), z - 0.3, z + 2.2); k.skin(TAN, [[rect(...c, 0.26, 0.26), z + 2.2], [rect(...c, 0.02, 0.02), z + 2.42]]); const p = (u, h) => [x - u, y + (s * wide) / 2, z + 0.18 + h], L = wide / 2; for (const u of [0.04, L]) k.bar(TAN, p(u, 0), p(u, 1.85), 0.06); for (const h of [0.05, 0.5, 1.8]) k.bar(TAN, p(0, h), p(L, h), 0.05); k.bar(TAN, p(L / 2, 0), p(L / 2, 2.05), 0.05); for (const q of [-1, 1]) { k.bar(TAN, p(L / 2 + q * L * 0.28, 0.5), p(L / 2 + q * L * 0.28, 1.35), 0.035); k.bar(TAN, p(L / 2 + q * L * 0.28, 1.35), p(L / 2, 1.8), 0.035); } } };
  const G = near(GATES.slice(0, 2), 1.7); fence([[67, 8.6], [67, 30.2], [-34, 30.2], [-43, 25.4]], near([[-20, 30.2]], 0)); fence([[67, 5], [67, 4.4], [65.4, 4.4]], G); fence([[65.4, -4.2], [67, -4.2]], G); fence([[67, -7.8], [67, -31.2], [30, -31.2], [30, -25.2]]);
  fence([[6.2, -21.5], [2.7, -21.5], [-18.6, -21.6]]); fence([[23.6, -21.4], [28.4, -21.3]]);
  gate(67, 6.8, 2.9); gate(67, -6, 2.9);
  // Low lights along the walks inside it.
  for (const [x, y] of [[44, 8.6], [52, 8.6], [60, 8.6], [44, -8.2], [52, -8.2], [60, -8.2], [39.4, 17], [36, 22.6], [38.6, -18.6], [34.6, -23.8], [8, 21.3], [0, 21.5], [-8, 21.8], [24, 21.2], [-2, -23.4], [-12, -23.3], [-22, -23.1], [-32, -22.9]]) k.bollard(x, y, { m: IRON });
  for (const [x, y] of [[42.6, 9], [42.6, -8.6], [70.4, 9.4], [70.4, -9.2], [-34.2, -23.6], [-38.8, 24.6], [24.6, -29], [3, -29], [-38.8, -34]]) k.lamp(x, y, { tall: 4, iron: IRON, globes: 2 });
  for (const [x, y] of [[-46.6, -8.6], [-46.8, 11.8], [-59.6, -4], [-59.6, 5.8]]) k.bollard(x, y, { m: IRON });
}

// ---- The drive and the parking ----

{
  const LOT = O([[-63.1, -158.3], [-61.8, -57], [-60.5, -52.9], [-57.7, -49.9], [-53, -47.4], [-46.6, -46.7], [-7.4, -46.5], [5.5, -35.1], [11, -33.9], [19, -33.9], [23.7, -35.3], [28, -38.6], [34.8, -45.8], [39.1, -47.3], [68.6, -47.3], [68.2, -54.9], [60.2, -54.8], [60.2, -58.3], [65.2, -58.3], [65, -146.7], [58.2, -146.6], [58.2, -155.1], [40.8, -155], [40.8, -149.7], [37.5, -149.7], [37.5, -158.4]]).reverse();
  k.area(ASPHALT, LOT, 0.09, { cell: 8 }); k.curb([...LOT, LOT[0]].slice(0), { m: CURB, h: 0.24 });
  // Islands with grass and young trees.
  const ISLANDS = [[[-0.6, -54.8], [29.6, -54.9], [29.6, -57.9], [21.5, -57.9], [20.9, -154.8], [28.8, -154.8], [28.8, -158.6], [-0.8, -158.4], [-0.8, -154.6], [6.4, -154.7], [7, -58.2], [-0.6, -58]], [[7.8, -41.6], [7.8, -45.7], [21.1, -45.7], [21.1, -41.6]], [[38, -55], [37.7, -58.4], [43, -58.4], [43.1, -140.5], [46.1, -140.5], [47, -58.3], [51.5, -58.6], [51.4, -55.4]], [[-25.8, -54.3], [-10.3, -54.5], [-10.5, -58.8], [-15.9, -58.6], [-16.3, -140.1], [-20.4, -139.9], [-20.2, -58.4], [-25.8, -58.2]], [[-35.2, -54.3], [-35.3, -58.4], [-40.9, -58.4], [-41.3, -139.4], [-45.4, -139.4], [-44.9, -60.5], [-50.7, -60.5], [-50.7, -54.2]], [[60.2, -54.8], [60.2, -58.3], [65.2, -58.3], [65, -146.7], [58.2, -146.6], [58.2, -155.1], [40.8, -155], [40.8, -149.7], [37.5, -149.7], [37.5, -158.4], [68, -158.5], [71.9, -152.5], [71.9, -60.4], [68.2, -54.9]], [[-13, -149.1], [-9.6, -149.2], [-9.6, -158.2], [-51.6, -158.1], [-51.5, -149.3], [-48.4, -149.3], [-48.5, -154.5], [-13.1, -154.6]]].map(O);
  for (const r of ISLANDS) { k.area(LAWN, r, 0.17, { cell: 8 }); k.curb([...r, r[0]], { m: CURB, h: 0.25 }); }
  const inLot = (x, y) => !inside([x, y], LOT) || ISLANDS.some((r) => inside([x, y], r)); let seed = 1;
  for (const [x, y0, y1, sides] of [[-55.6, -61.5, -142, [1]], [-30.4, -61.5, -139, [1, -1]], [-4.9, -61.5, -142, [1, -1]], [33.8, -61.5, -142, [1, -1]], [56.4, -61.5, -142, [1]]]) for (const s of sides) k.bays([[x, y0 + 0.6], [x + (x < 0 ? -0.3 : -0.1), y1 + 0.6]], s * 3.5, { full: 0.34, seed: seed++, h: 0.11, skip: inLot, deep: 5 });
  // Flowers on the round island of the drive, which people see first.
  k.flowers(O([[9, -44.6], [20, -44.6], [20, -42.7], [9, -42.7]]), { colors: TULIP, band: 0.48 });
  for (const [x, y] of [[14.3, -70], [14.3, -100], [14.3, -130], [-18, -80], [-18, -120], [-43, -80], [-43, -120], [44.8, -80], [44.8, -120]]) k.mast(x, y, 0, { tall: 7.5, m: IRON });
  for (let i = 0; i < 26; i++) k.bush(10.5 + 7 * roll(i * 3.3), -60 - i * 3.6, 0.6, 0.7 + 0.3 * roll(i), [...LEAF, RED, GRASS][i % 5], { sides: 7, rings: 3 });
}

// ---- Shrubs on the slopes ----

// Drifts of low shrubs: each group has one kind.
for (const [x0, x1, y0, y1, n, s] of [[-58, -47, 12, 23, 7, 1], [-58, -47, -23, -11, 7, 2], [-33, -14, -30, -25, 5, 3], [34, 64, 26, 29, 7, 4], [34, 64, -30, -27, 7, 5], [-30, 28, 26, 29, 10, 6]]) for (let i = 0; i < n; i++) {
  const c = [x0 + (x1 - x0) * roll(i * 1.73 + s), y0 + (y1 - y0) * roll(i * 2.91 + s * 3)], m = [LEAF[0], LEAF[1], "paint #6d8a45", TWIG, LEAF[2], GRASS, RED][floor(roll(i * 13 + s) * 7)], many = 5 + floor(roll(i + s) * 4);
  for (let q = 0; q < many; q++) k.bush(c[0] + (roll(q * 3.7 + i) - 0.5) * 4.2, c[1] + (roll(q * 6.1 + i) - 0.5) * 2.6, 0.5 + 0.35 * roll(q + i * 2), 0.55 + 0.5 * roll(q * 2.3 + i), m, { sides: 7, rings: 3 });
}

k.save(out, { crease: 62 });
