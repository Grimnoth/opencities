// The grounds of the Columbus Ohio Temple: lawns, walks, plazas, beds, planters, the iron fence with its stone gate posts, path lights, benches, young trees and the sign.
// Beds, walks, plazas, lawns and fences are OpenStreetMap's (saved in columbus-temple-grounds.json). The look of the fence, posts, planters and lights follows the Church's own 2023 photos.
// Which plant grows where is typical, not recorded.
//   node --experimental-strip-types site/scripts/art/columbus-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { gon, rect, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin, hypot, atan2, min, max } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it.");
const map = JSON.parse(readFileSync(new URL("columbus-temple-grounds.json", import.meta.url), "utf8"));
const k = grounds("us/columbus", [39.99406, -83.11326]);

const LAWN = "dull #557a38", LAWN2 = "dull #5e8440", PAVE = "stone #c3b8a9", PAVE2 = "stone #a99e91", STONE = "stone #e4e0d8", CAP = "stone #efece5", IRON = "metal #22262a", MULCH = "dull #4a3527";
const SHRUBS = ["paint #3f5e33", "paint #4f6d38", "paint #355040", "paint #6d7a3e"], MUMS = [["paint #a3352c", "paint #b8492a"], ["paint #d9a52b", "paint #c97c25"], ["paint #6e4a8e", "paint #e8e2da"]];

const tidy = (r) => r.filter((p, i) => { const q = r[(i + 1) % r.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });
const size = (r) => Math.abs(r.reduce((t, [x, y], i) => { const n = r[(i + 1) % r.length]; return t + x * n[1] - n[0] * y; }, 0) / 2);
const near = ([x, y]) => x > -36 && x < 42 && y > -58 && y < 52;

// The lawn under everything inside the outer walk.
const site = [[-15.5, -58], [-22, -33], [-36, 29], [-17, 46], [-11, 50], [31, 1], [39, -10], [18, -30], [-6, -51]];
k.area((x, y) => (Math.floor((x * 0.8 + y * 0.6) / 2.4) % 2 ? LAWN : LAWN2), site, 0.035);
for (const r of map.lawns.filter((r) => r.every(near))) k.area(LAWN2, tidy(r), 0.05);

// Walks and plazas.
for (const r of map.walks.filter((r) => r.some(near))) k.walk(r, 2.0, { m: PAVE, h: 0.11, joint: PAVE2, every: 3 });
for (const r of map.plazas) k.area(PAVE, tidy(r), 0.13);
// The rings in the paving before the doors.
for (const [a, b] of [[4.0, 4.3], [2.5, 2.75], [0, 1.1]]) k.disc(PAVE2, -12.6, -19, a, b, 0.15, 48);

// Beds. Small ones hold flowers in bands, the long ones hold shrubs with a band of color at the edge.
map.beds.forEach((ring0, i) => {
  const r = tidy(ring0); if (!r.every(near) || r.length < 3) return;
  const set = MUMS[i % 5 === 0 ? 1 : i % 7 === 0 ? 2 : 0];
  if (size(r) < 24) { k.flowers(r, { colors: set, step: 0.5, band: 0.7, edge: STONE, soil: MULCH }); return; }
  k.cover(r, { m: SHRUBS, step: 1.9, high: 0.42, soil: MULCH, h: 0.09 });
  const n = r.length; for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0.5; t < l; t += 0.62) { if (roll(j * 7 + i) < 0.3) break; const x = a[0] + ((b[0] - a[0]) * t) / l, y = a[1] + ((b[1] - a[1]) * t) / l; k.bush(x, y, 0.34, 0.36, set[(j + Math.floor(t)) % set.length], { sides: 5, rings: 2 }); } }
});

/** A raised stone planter full of mums, with a young tree in some. */
function planter(x, y, w, d, turn, colors, tree) {
  const g = k.ground(x, y);
  k.prism(STONE, rect(x, y, w, d, turn), g - 0.2, g + 0.55, { cap: false }); k.molding(CAP, rect(x, y, w, d, turn), [[0, g + 0.55], [0.08, g + 0.57], [0.08, g + 0.66], [-0.22, g + 0.66]]); k.flat(MULCH, rect(x, y, w - 0.4, d - 0.4, turn), g + 0.6);
  const a = (turn * PI) / 180; for (let u = -w / 2 + 0.5; u <= w / 2 - 0.45; u += 0.52) for (let v = -d / 2 + 0.45; v <= d / 2 - 0.4; v += 0.52) k.bush(x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), 0.33, 0.36, colors[Math.floor(roll(u * 5 + v * 9 + x) * colors.length)], { z: g + 0.6, sides: 6, rings: 2 });
  if (tree) k.small(x, y, 3.4, 1.3, tree, { z: g + 0.6 });
}
// The planters beside the entrance, turned with the building, as the photos show them.
planter(-19.5, -13.2, 3.6, 2.2, -48, MUMS[0], "paint #8f3a34");
planter(-3.2, -31.6, 3.4, 2.4, -48, MUMS[0], "paint #5d7a3a");
planter(-9.8, -30.4, 3.4, 2.4, -48, MUMS[1], "paint #8f3a34");
planter(-6.4, -31.2, 3.2, 1.0, 42, MUMS[2]);

// A round bed with a young tree in the middle of the north plaza.
{ const x = -21.4, y = 25.3; k.post(STONE, x, y, [[1.75, -0.1], [1.75, 0.45], [1.9, 0.5], [1.9, 0.58], [1.45, 0.58]], 36, { cap: false }); k.disc(MULCH, x, y, 0, 1.45, 0.5, 36); for (let i = 0; i < 14; i++) k.bush(x + 1.05 * cos((i / 14) * TAU), y + 1.05 * sin((i / 14) * TAU), 0.3, 0.34, MUMS[0][i % 2], { z: k.ground(x, y) + 0.5, sides: 6, rings: 2 }); k.small(x, y, 3.6, 1.4, "paint #5d7a3a", { z: k.ground(x, y) + 0.5 }); }

// The black iron fence on a low stone curb, with a tall white stone post at each end of every run.
const post = ([x, y], turn) => { k.slab(STONE, x, y, 0.95, 0.95, -0.2, 2.15, turn); k.slab(CAP, x, y, 1.12, 1.12, 0, 0.3, turn); k.slab(CAP, x, y, 1.18, 1.18, 2.15, 2.34, turn); k.slab(CAP, x, y, 0.8, 0.8, 2.34, 2.48, turn); };
for (const line of map.fences) {
  k.fence(line, { high: 1.55, iron: IRON, stone: STONE, every: 7, bars: 0.2, wall: 0.28, postWide: 0, postHigh: 1.6 });
  for (const [a, b] of [[line[0], line[1]], [line.at(-1), line.at(-2)]]) post(a, (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI);
  // Thinner iron posts along the run.
  for (const [x, y] of k.spots(line, 2.6)) { k.slab(IRON, x, y, 0.09, 0.09, 0.2, 1.72); k.post(IRON, x, y, [[0.08, 1.72], [0.06, 1.8], [0.01, 1.84]], 6); }
}
// The front gates stand open.
for (const [[x, y], turn] of [[[-23.0, -21.8], 205], [[-16.6, -28.6], 245]]) { const a = (turn * PI) / 180, e = [x + cos(a) * 2.6, y + sin(a) * 2.6], g = k.ground(x, y); for (let t = 0.2; t <= 2.6; t += 0.18) k.bar(IRON, [x + cos(a) * t, y + sin(a) * t, g + 0.12], [x + cos(a) * t, y + sin(a) * t, g + 1.55 + 0.2 * sin((t / 2.6) * PI)], 0.03); for (const h of [0.25, 1.3]) k.bar(IRON, [x, y, g + h], [...e, g + h], 0.055); }

// Path lights along the walks, never two close together.
const lights = [];
for (const r of map.walks.filter((r) => r.some(near))) for (const [x, y, turn] of k.spots(r, 6.5)) {
  const a = (turn * PI) / 180, p = [x - sin(a) * 1.25, y + cos(a) * 1.25];
  if (!near(p) || lights.some((q) => hypot(q[0] - p[0], q[1] - p[1]) < 5)) continue;
  lights.push(p); k.bollard(...p, { m: "metal #26292c" });
}

// White benches facing the temple.
for (const [x, y, turn] of [[-24.6, -10.5, 76], [-24.9, 4.5, 76], [-7.5, -36.5, 42], [13.5, -26.5, 222], [24.5, -16.5, 222], [-13.5, 29.5, 180]]) k.bench(x, y, turn, { wood: "paint #e9e7e0", iron: "metal #2a2e31" });

// Young trees: redbuds, maples and magnolias, all small.
for (const [x, y, h, m] of [[-23.5, 12, 3.6, "paint #5d7a3a"], [-22.5, -2.5, 3.2, "paint #8f3a34"], [-10, -41, 4, "paint #8f3a34"], [13, -18.5, 3.2, "paint #5d7a3a"], [23, -13, 3.4, "paint #6d8a42"], [-27.5, 33.5, 3.8, "paint #5d7a3a"], [-9, 40, 3.6, "paint #6d8a42"], [2, 30, 3.2, "paint #8f3a34"], [15, 12, 3.6, "paint #5d7a3a"], [27, -1, 3.2, "paint #6d8a42"]]) k.small(x, y, h, h * 0.36, m);
// Clipped junipers and boxwoods near the walls.
for (let u = -20; u <= 20; u += 2.1) for (const v of [14.6]) { const C = cos((-48 * PI) / 180), S = sin((-48 * PI) / 180), x = u * C - v * S, y = u * S + v * C; if (roll(u * 3) < 0.3) k.cone(x, y, 0.5, 1.6); else k.bush(x, y, 0.55, 0.75, SHRUBS[0]); }

// The sign: a low stone with the temple's name, facing the corner road.
{ const x = 21.2, y = -24.2, turn = 42, a = (turn * PI) / 180, g = k.ground(x, y); k.prism(CAP, rect(x, y, 3.6, 0.7, turn), g - 0.1, g + 0.22); k.prism(STONE, rect(x, y, 3.2, 0.45, turn), g + 0.22, g + 1.2); k.prism(CAP, rect(x, y, 3.4, 0.6, turn), g + 1.2, g + 1.34); void a; }

// A few cars in the parking spaces west of the drive.
const cars = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68"];
[[-44.6, 18.2, 12], [-41.8, 7, 13], [-41, 1.8, 13], [-40.3, -1.2, 13], [-39.4, -6.3, 14]].forEach(([x, y, turn], i) => k.car(x, y, turn + (i % 2 ? 180 : 0), cars[i % cars.length]));

k.save(out);
