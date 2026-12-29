// Kofu Castle's Inari Yagura, the main hall of Kai Zenko-ji, the worship hall of Takeda Shrine, and the granite base of the Takeda Shingen statue.
// Outlines come from OpenStreetMap, and heights and the turret's roofs from PLATEAU. Posts, windows, curves and colors are estimated from openly licensed photos.
// The statue is from 1969 and still protected, so only its base is here. Please don't add the figure.
//   node site/scripts/art/kofu.mjs FOLDER
// Then put each on the map with npm run landmark. LESSONS.md in places/jp/kofu has the commands.
import { writeFileSync } from "node:fs";
import { glb, shape } from "./tools.mjs";

const folder = process.argv[2] ?? ".", { abs, cos, PI } = Math;
const save = (s, name, degrees) => writeFileSync(`${folder}/${name}.glb`, glb(s.turn(degrees)));
// Every building is drawn square to its own walls, with x to its right, z to its front, and turned at the end.
/** A block from x0 to x1 and z0 to z1. */
const block = (s, m, x0, x1, z0, z1, y0, y1) => s.box(m, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1);
/** How a tiled roof climbs: flatter at the eaves and steeper toward the ridge. */
const climb = (t) => 0.62 * t + 0.38 * t * t;
const SIDE = 10;
/** The edge of a roof as a ring of points, with corners that curve up by `lift`. `raised` picks the corners that do. */
function edge(cx, cz, w, d, y, lift = 0, raised = () => true) {
  const ring = [], put = (x, z, t) => ring.push([cx + x, y + (raised(x, z) ? lift * abs(t) ** 4 : 0), cz + z]);
  for (let i = 0; i < SIDE; i++) { const t = (2 * i) / SIDE - 1; put(t * w, d, t); }
  for (let i = 0; i < SIDE; i++) { const t = (2 * i) / SIDE - 1; put(w, -t * d, t); }
  for (let i = 0; i < SIDE; i++) { const t = (2 * i) / SIDE - 1; put(-t * w, -d, t); }
  for (let i = 0; i < SIDE; i++) { const t = (2 * i) / SIDE - 1; put(-w, t * d, t); }
  return ring;
}
/** A roof that runs around a building, from its eaves in to the wall of the floor above. `w` and `d` are half its width and depth. */
function skirt(s, { roof, under, x = 0, z = 0, w, d, inW, inD, low, top, lift = 0.4, thick = 0.25, wallW = inW, wallD = inD }) {
  const rings = [0, 0.25, 0.5, 0.75, 1].map((t) => edge(x, z, w + (inW - w) * t, d + (inD - d) * t, low + (top - low) * climb(t), lift * (1 - t) ** 2));
  s.skin(roof, rings, { cap: false });
  s.skin(under, [edge(x, z, wallW, wallD, low - thick), edge(x, z, w, d, low - thick, lift), edge(x, z, w, d, low, lift)], { cap: false });
}
/** A hipped roof with gables at both ends of its ridge, or only at the front with `open`. The ridge runs along x. `w` and `d` are half the size of the eaves, `hip` how far the gables stand in. */
function gabled(s, { roof, under, gable, ridge, x = 0, z = 0, w, d, wallW, wallD, hip, low, top, lift = 0.5, thick = 0.3, cap = 0.5, along = "x", ends = [true, true], raised }) {
  const p = along === "x" ? (a, y, b) => [x + a, y, z + b] : (a, y, b) => [x - b, y, z + a], up = (t) => low + (top - low) * climb(t), N = 6;
  const flip = (ring) => ring.map(([a, y, b]) => p(a, y, b)), at = (t) => flip(edge(0, 0, w - d * t, d - d * t, up(t), lift * Math.max(0, 1 - (t * d) / hip) ** 2, raised)), stop = hip / d;
  s.skin(roof, Array.from({ length: 4 }, (_, i) => at((stop * i) / 3)), { cap: false });
  const end = w - hip, over = Math.min(0.7, hip * 0.3), slope = Array.from({ length: N + 1 }, (_, i) => { const t = stop + ((1 - stop) * i) / N; return [d - d * t, up(t)]; });
  for (const side of [1, -1]) for (let i = 0; i < N; i++) { const [b0, y0] = slope[i], [b1, y1] = slope[i + 1], q = [p(-end - over, y0, side * b0), p(end + over, y0, side * b0), p(end + over, y1, side * b1), p(-end - over, y1, side * b1)]; s.quad(roof, ...(side > 0 ? q : q.reverse())); s.quad(under, ...[...q].reverse().map(([a, y, b]) => [a, y - 0.18, b])); }
  [1, -1].forEach((e, k) => { if (!ends[k]) return; for (let i = 0; i < N; i++) { const [b0, y0] = slope[i], [b1, y1] = slope[i + 1], q = [p(e * end, y0, b0), p(e * end, y0, -b0), p(e * end, y1, -b1), p(e * end, y1, b1)]; s.quad(gable, ...(e > 0 ? q : q.reverse())); } });
  const a = p(-end - over - 0.1, top + cap / 2, 0), b = p(end + over + 0.1, top + cap / 2, 0);
  s.bar(ridge, a, b, 0.5, cap);
  s.skin(under, [flip(edge(0, 0, wallW, wallD, low - thick)), flip(edge(0, 0, w, d, low - thick, lift, raised)), flip(edge(0, 0, w, d, low, lift, raised))], { cap: false });
}
/** Dark openings in a row along the wall that faces the front (1), the back (-1), the right (2) or the left (-2). */
function openings(s, m, side, spots, wall, wide, low, high, out = 0.06) {
  for (const c of spots) { const h = wide / 2, o = (wall + out) * (side > 0 ? 1 : -1), q = abs(side) === 1 ? [[c - h, low, o], [c + h, low, o], [c + h, high, o], [c - h, high, o]] : [[o, low, c + h], [o, low, c - h], [o, high, c - h], [o, high, c + h]]; s.quad(m, ...(side > 0 ? q : q.reverse())); }
}
const every = (from, to, n) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

// The turret on its stone wall. Zero is the map's ground under its middle, 281 m above the sea, and its floor is at 289.9 m.
{
  const s = shape(), F = 8.9, H = F + 10.865, stone = "ashlar #77756f", white = "paint #ece9e2", tile = "slate #4d5358", dark = "paint #2e2c2a", ridge = "slate #3f454a";
  s.skin(stone, [[9.6, 0], [8, 3.5], [7, 6.8], [6.6, F]].map(([w, y]) => { const d = w - 1; return [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]]; }));
  block(s, white, -6, 6, -5, 5, F, F + 4.2);
  skirt(s, { roof: tile, under: white, w: 7.45, d: 6.65, inW: 4.4, inD: 3.6, wallW: 6, wallD: 5, low: F + 3.8, top: F + 5.4 });
  block(s, white, -4.4, 4.4, -3.65, 3.65, F + 4.6, F + 7.9);
  gabled(s, { roof: tile, under: white, gable: dark, ridge, w: 5.85, d: 5.1, wallW: 4.4, wallD: 3.65, hip: 1.9, low: F + 7.5, top: H - 0.35, cap: 0.35 });
  // The bays that stand out over the wall, to the north and the east, with a small gable each.
  block(s, white, -2.6, 2.6, -6.2, -4.9, F + 0.5, F + 3.8); block(s, white, 5.9, 7, -2.1, 2.1, F + 0.5, F + 3.8);
  gabled(s, { roof: tile, under: white, gable: dark, ridge, x: 0, z: -5.7, w: 2.1, d: 3.2, wallW: 1, wallD: 2.6, hip: 0.6, low: F + 3.8, top: F + 5.6, cap: 0.25, along: "z", lift: 0.2 });
  gabled(s, { roof: tile, under: white, gable: white, ridge, x: 6.4, z: 0, w: 2.1, d: 2.7, wallW: 1, wallD: 2.1, hip: 0.3, low: F + 3.8, top: F + 5.4, cap: 0.25, along: "x", lift: 0.1 });
  const slits = (side, spots, wall, low) => openings(s, dark, side, spots.flatMap((c) => [-0.45, -0.15, 0.15, 0.45].map((o) => c + o)), wall, 0.14, low, low + 0.95);
  slits(-1, [-4.4, 4.4], 5, F + 1.8); slits(-1, [-1.2, 1.2], 6.2, F + 1.8); slits(2, [-3.6, 3.6], 6, F + 1.8); slits(2, [0], 7, F + 1.8);
  slits(1, [1.9, 3.2], 3.65, F + 6); slits(-1, [-2.4, 2.4], 3.65, F + 6); slits(2, [-1.7, 1.7], 4.4, F + 6); slits(-2, [1.4], 4.4, F + 6);
  openings(s, dark, 1, [1.6], 5, 1.5, F + 0.1, F + 2.2);
  for (const x of [-4, 4]) s.bar(ridge, [x, H - 0.4, 0], [x, H, 0], 0.3);
  save(s, "inari-yagura", -7.7);
}

// The main hall, 46 m deep under its lower roof. Its ridges form a T: one runs from the front to the back, and one across at the back. Zero is the middle of its outline on the map.
{
  const s = shape(), red = "paint #8c3b2d", dark = "paint #3a2420", copper = "copper #7d988a", ridge = "copper #5e776c", stone = "ashlar #a19c92", cream = "paint #cbb9a0", Z = 11;
  block(s, stone, -13.5, 13.5, -20, 20.5, 0, 1.2);
  block(s, dark, -11.5, 11.5, -19, 19, 1.2, 8.4);
  // Posts and rails in front of the dark doors.
  for (const z of [19.1, -19.1]) for (const x of every(-11.5, 11.5, 8)) s.bar(red, [x, 1.2, z], [x, 8.2, z], 0.55);
  for (const x of [11.6, -11.6]) for (const z of every(-19, 19, 12)) s.bar(red, [x, 1.2, z], [x, 8.2, z], 0.55);
  for (const y of [2.4, 6.2, 7.9]) { for (const z of [19.15, -19.15]) s.bar(red, [-11.6, y, z], [11.6, y, z], 0.3, 0.45); for (const x of [11.65, -11.65]) s.bar(red, [x, y, -19.1], [x, y, 19.1], 0.3, 0.45); }
  for (const x of every(-9.86, 9.86, 7)) if (abs(x) > 5) s.box(cream, x, 19.12, 2.5, 0.1, 6.5, 7.6);
  skirt(s, { roof: copper, under: red, w: 16, d: 23, inW: 9.3, inD: 16.6, wallW: 11.5, wallD: 19, low: 8.7, top: 12.8, lift: 0.9, thick: 0.4 });
  block(s, red, -9.3, 9.3, -16.6, 16.6, 11.5, 17);
  for (const z of [16.7, -16.7]) for (const x of every(-9.3, 9.3, 8)) s.bar(dark, [x, 12.6, z], [x, 16.4, z], 0.35);
  for (const x of [9.4, -9.4]) for (const z of every(-16.6, 16.6, 12)) s.bar(dark, [x, 12.6, z], [x, 16.4, z], 0.35);
  // Brackets under the upper eaves.
  block(s, dark, -10.1, 10.1, -17.4, 17.4, 15.6, 16.3); block(s, red, -10.9, 10.9, -18.2, 18.2, 16.3, 16.9);
  const upper = { roof: copper, under: red, gable: dark, ridge, wallW: 9.3, wallD: 9.3, hip: 4, low: 17.2, top: 25.1, lift: 1.1, thick: 0.35, cap: 0.8 };
  gabled(s, { ...upper, z: -20.6 + 12.4, w: 12.4, d: 12.4, raised: (x, z) => z < 0 });
  gabled(s, { ...upper, z: 20.6 - 14.4, w: 14.4, d: 12.4, along: "z", ends: [true, false], raised: (x) => x > 0 });
  // White edges and the hanging ornament of the front gable.
  s.bar(ridge, [0, 23, 17.4], [0, 25.6, 17.4], 0.9, 0.5);
  // The porch before the steps, with its curved gable, and one at each side.
  const porch = (x, z, wide, deep, low, high, turned) => { const P = (a, y, b) => (turned ? [x + b * turned, y, z - a * turned] : [x + a, y, z + b]), N = 12, y = (t) => low + (high - low) * (0.5 + 0.5 * cos(PI * t)); for (let i = 0; i < N; i++) { const t0 = (2 * i) / N - 1, t1 = (2 * (i + 1)) / N - 1, a = t0 * wide, b = t1 * wide; s.quad(copper, P(a, y(t0), 0), P(a, y(t0), deep), P(b, y(t1), deep), P(b, y(t1), 0)); s.quad(red, P(a, y(t0) - 0.35, deep), P(b, y(t1) - 0.35, deep), P(b, y(t1), deep), P(a, y(t0), deep)); s.quad(dark, P(a, low - 0.4, deep - 0.5), P(b, low - 0.4, deep - 0.5), P(b, y(t1) - 0.3, deep - 0.5), P(a, y(t0) - 0.3, deep - 0.5)); s.quad(red, P(b, y(t1) - 0.35, 0), P(b, y(t1) - 0.35, deep), P(a, y(t0) - 0.35, deep), P(a, y(t0) - 0.35, 0)); } };
  porch(0, 20, 6.4, 6.6, 8.6, 11.4, 0);
  for (const x of [-5.4, -2, 2, 5.4]) s.bar(red, [x, 0, 26.2], [x, 8.5, 26.2], 0.55);
  s.bar(red, [-5.8, 7.9, 26.2], [5.8, 7.9, 26.2], 0.4, 0.6);
  for (let i = 0; i < 6; i++) block(s, stone, -5, 5, 20.5, 25.6 - i * 0.85, 0, 0.2 * (i + 1));
  for (const e of [1, -1]) { porch(e * 14, 9.5, 5.6, 6.4, 8, 9.6, e); for (const z of [5, 14]) s.bar(red, [e * 19.6, 0, z], [e * 19.6, 7.9, z], 0.5); }
  // The spot on the map is 11 m in front of the hall's middle.
  const m = shape(); for (const [k, p] of s.sets) m.sets.set(k, p.map((v, i) => (i % 3 === 2 ? v - Z : v)));
  save(m, "kai-zenko-ji", -14.2);
}

// The worship hall of the shrine, with the curved gable over its steps.
{
  const s = shape(), wood = "paint #5a4030", dark = "paint #2d221c", bark = "slate #5f473b", ridge = "copper #8b8f88", white = "paint #ddd5c6", stone = "ashlar #9d998f";
  block(s, stone, -7.6, 8.4, -3.6, 3, 0, 0.8);
  block(s, dark, -7, 7.8, -3.3, 2.5, 0.8, 4.4);
  for (const x of every(-7, 7.8, 8)) { s.bar(wood, [x, 0.8, 2.6], [x, 4.4, 2.6], 0.32); s.bar(wood, [x, 0.8, -3.4], [x, 4.4, -3.4], 0.32); }
  for (const x of every(-5.94, 6.74, 7)) if (abs(x + 0.7) > 3) s.box(white, x, 2.56, 1.5, 0.08, 1.9, 3.6);
  for (const y of [1, 3.9]) s.bar(wood, [-7.1, y, 2.62], [7.9, y, 2.62], 0.3);
  gabled(s, { roof: bark, under: wood, gable: dark, ridge, x: 0.4, z: -0.5, w: 9.1, d: 4.8, wallW: 7.4, wallD: 2.9, hip: 2.2, low: 4.6, top: 8.8, lift: 0.4, cap: 0.4 });
  const N = 14, P = (t, y, z) => [-0.7 + 3.3 * t, y, z], y = (t) => 4.5 + 1.7 * (0.5 + 0.5 * cos(PI * t));
  for (let i = 0; i < N; i++) { const a = (2 * i) / N - 1, b = (2 * (i + 1)) / N - 1; s.quad(bark, P(a, y(a), 2), P(a, y(a), 9), P(b, y(b), 9), P(b, y(b), 2)); s.quad(wood, P(b, y(b) - 0.3, 2), P(b, y(b) - 0.3, 9), P(a, y(a) - 0.3, 9), P(a, y(a) - 0.3, 2)); s.quad(wood, P(a, y(a) - 0.3, 9), P(b, y(b) - 0.3, 9), P(b, y(b), 9), P(a, y(a), 9)); s.quad(dark, P(a, 4.2, 8.6), P(b, 4.2, 8.6), P(b, y(b) - 0.25, 8.6), P(a, y(a) - 0.25, 8.6)); }
  for (const x of [-3.4, 2]) { s.bar(wood, [x, 0, 8.4], [x, 4.4, 8.4], 0.38); s.bar(ridge, [x, 4.1, 8.9], [x, 4.5, 8.9], 0.5); }
  s.bar(wood, [-3.6, 4, 8.4], [2.2, 4, 8.4], 0.3, 0.45); s.bar(ridge, [-0.7, 6.25, 5], [-0.7, 6.25, 9], 0.4, 0.3);
  for (let i = 0; i < 4; i++) block(s, stone, -3, 1.6, 3, 6.4 - i * 0.8, 0, 0.2 * (i + 1));
  save(s, "takeda-shrine", -17.4);
}

// The statue's granite base in its real height, without the figure on it.
{
  const s = shape(), granite = "ashlar #b5b1a8";
  s.skin(granite, [[2.1, 1.9, 0], [2.1, 1.9, 0.35], [1.55, 1.35, 0.35], [1.4, 1.2, 3.1]].map(([w, d, y]) => [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]]));
  save(s, "takeda-shingen-statue", 180 - 158);
}
