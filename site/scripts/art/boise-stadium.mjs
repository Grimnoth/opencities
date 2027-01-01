// Albertsons Stadium in Boise as a simple shape: the bowl of seats, the tall press box, the scoreboard, the lights, and the blue field with plain lines.
// The plan is OpenStreetMap's and the public domain USDA NAIP aerial photo's. Every height is measured in the public domain USGS 3DEP laser scan of 2024. Colors are estimated from the aerial photo, and the words and pictures on the field are left out.
//   node site/scripts/art/boise-stadium.mjs OUT.glb
import { ShapeUtils, Vector2 } from "three";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { cos, hypot, PI, round, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/boise-stadium.mjs OUT.glb");
const k = kit(), SEATS = ["paint #cfd2d4", "paint #bfc3c6"], WALL = "concrete #b4b3af", BLUE = "dull #2b48a6", NAVY = "paint #2f4a9c", LINE = "paint #e9ecee", ORANGE = "dull #d4642c", BOX = "paint #dfe1e0", STEEL = "metal #9a9fa3";
const flat = (m, x0, x1, y0, y1, z) => k.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

// ---- The field ----
flat(BLUE, -42, 49, -64, 54.5, 0.12); const F = [-23.5, 30.5, -61, 52.5];
for (const [a, b, c, d] of [[F[0], F[1], F[2], F[2] + 1.6], [F[0], F[1], F[3] - 1.6, F[3]], [F[0], F[0] + 1.6, F[2], F[3]], [F[1] - 1.6, F[1], F[2], F[3]]]) flat(LINE, a, b, c, d, 0.15);
flat(ORANGE, F[0] + 1.6, F[1] - 1.6, F[2] + 1.6, F[2] + 10.6, 0.15); flat(ORANGE, F[0] + 1.6, F[1] - 1.6, F[3] - 10.6, F[3] - 1.6, 0.15);
for (let i = 0; i <= 20; i++) { const y = F[2] + 10.7 + (i * (F[3] - F[2] - 21.4)) / 20; flat(LINE, F[0] + 1.6, F[1] - 1.6, y - 0.07, y + 0.07, 0.16); }
for (const [y, s] of [[F[2] + 1.2, 1], [F[3] - 1.2, -1]]) { const x = 3.5; k.box("paint #e7c73a", x, y - s * 1.4, 0.3, 0.3, 0, 3); k.box("paint #e7c73a", x, y - s * 1.4, 5.7, 0.2, 3, 3.2); for (const e of [-2.8, 2.8]) k.box("paint #e7c73a", x + e, y - s * 1.4, 0.15, 0.15, 3, 12); }

// ---- The seats ----
/** A bank of seats along a line. `side(i)` points away from the field, and it rises from [d0, z0] to [d1, z1]. */
function bank(path, side, [d0, z0], [d1, z1], { aisle = 9, foot = 0 } = {}) {
  const rows = round((d1 - d0) / 0.95), p = (i, d, z) => [path[i][0] + side(i)[0] * d, path[i][1] + side(i)[1] * d, z], quad = (m, a, b, c, d) => k.quad(m, d, c, b, a);
  for (let i = 0; i + 1 < path.length; i++) {
    for (let r = 0; r < rows; r++) { const [t, u] = [r / rows, (r + 1) / rows], [a, b] = [d0 + (d1 - d0) * t, d0 + (d1 - d0) * u], [y, z] = [z0 + (z1 - z0) * t, z0 + (z1 - z0) * u]; quad(SEATS[r % 2], p(i, a, z), p(i + 1, a, z), p(i + 1, b, z), p(i, b, z)); quad("paint #8e9397", p(i, a, y), p(i + 1, a, y), p(i + 1, a, z), p(i, a, z)); }
    quad(WALL, p(i, d0, foot), p(i + 1, d0, foot), p(i + 1, d0, z0), p(i, d0, z0)); quad(WALL, p(i + 1, d1, 0), p(i, d1, 0), p(i, d1, z1 + 1.1), p(i + 1, d1, z1 + 1.1)); quad(WALL, p(i, d1 - 0.05, z1), p(i + 1, d1 - 0.05, z1), p(i + 1, d1 - 0.05, z1 + 1.1), p(i, d1 - 0.05, z1 + 1.1));
  }
  for (const [i, e] of [[0, 1], [path.length - 1, 0]]) { const c = [p(i, d0, 0), p(i, d0, z0), p(i, d1, z1), p(i, d1, 0)]; k.quad(WALL, ...(e ? c.reverse() : c)); }
  let walked = 0, next = aisle / 2; for (let i = 0; i + 1 < path.length; i++) { const L = hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); for (; next < walked + L; next += aisle) { const t = (next - walked) / L, s0 = side(i), s1 = side(i + 1), s = [s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t], q = [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t], g = (d, w, z) => [q[0] + s[0] * d - s[1] * w, q[1] + s[1] * d + s[0] * w, z + (z1 - z0) / rows + 0.06]; k.quad(NAVY, g(d0, 0.5, z0), g(d0, -0.5, z0), g(d1, -0.5, z1), g(d1, 0.5, z1)); } walked += L; }
}
/** A straight side with a quarter circle at its south end. */
const bend = (x, cx, cy, top, s) => { const r = Math.abs(x - cx), path = [[x, top], [x, (top + cy) / 2]], ways = [[s, 0], [s, 0]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * (PI / 2); path.push([cx + s * r * cos(a), cy - r * sin(a)]); ways.push([s * cos(a), -sin(a)]); } return [path, ways]; };
const both = ([path, ways], s, ...o) => { if (s > 0) { path.reverse(); ways.reverse(); } bank(path, (i) => ways[i], ...o); };
both(bend(-50, -31, -55, 45.5, -1), -1, [0, 10], [26, 26.3]); both(bend(57.5, 36, -55, 43.8, 1), 1, [0, 10], [28.5, 27.3]);
both([[[-42, 45.5], [-42, -53]], [[-1, 0], [-1, 0]]], -1, [0, 1.4], [8, 3.8]); both([[[49, 43.8], [49, -56]], [[1, 0], [1, 0]]], 1, [0, 1.4], [8.4, 4]);
bank([[-30, -65], [35, -65]], () => [0, -1], [0, 1.4], [14, 5.8], { aisle: 11 }); bank([[-30, -79], [35, -79]], () => [0, -1], [0, 6.4], [21, 16.6], { aisle: 11 });
// The north end is a newer building than the scan, and the map draws it.

// ---- The press box, the scoreboard and the lights ----
const box = [[-71.5, 63], [-95.5, 67.5], [-98.5, 40], [-98, 6.5], [-88.5, 6], [-87.5, -38], [-94.5, -40], [-95, -57], [-91, -60], [-73, -58.5], [-71.5, -56]]; k.prism(BOX, box, 0, 44.6, { cap: false }); for (const t of ShapeUtils.triangulateShape(box.map((p) => new Vector2(...p)), [])) k.tri(BOX, ...(ShapeUtils.area(t.map((i) => new Vector2(...box[i]))) > 0 ? t : t.reverse()).map((i) => [...box[i], 44.6]));
for (const [z0, z1] of [[27.5, 30.6], [32.4, 35.6], [37.4, 41.4]]) k.quad("glass #35506b", [-71.42, -55, z0], [-71.42, 62, z0], [-71.42, 62, z1], [-71.42, -55, z1]);
box.forEach((a, i) => { const b = box[(i + 1) % box.length]; if (i > 7 || i === 10) return; const w = k.wall(BOX, a, b, 0, 1), L = w.long; for (const z of [5, 11, 17, 23, 29, 35]) if (L > 8) k.quad("glass #40566b", w.p(1, z, 0.06), w.p(L - 1, z, 0.06), w.p(L - 1, z + 3, 0.06), w.p(1, z + 3, 0.06)); });
k.box(BOX, -91, 34, 9, 8, 44.6, 47.3); k.box(STEEL, -73.4, -3, 0.5, 78, 50.4, 51); for (const y of [-39, -34, -14, 11.5, 16.5, 33.5]) { k.box(STEEL, -73.4, y, 0.5, 0.5, 44.6, 51); k.box("lamp #f6f3e6", -73, y, 0.5, 4.4, 51, 53.1); }
for (const x of [-14, 0, 14]) k.box(STEEL, 2.5 + x, -99, 0.9, 0.9, 3, 26); k.box("paint #2c3e78", 2.5, -98.6, 39, 2.2, 24, 38.5); k.box("lamp #44546f", 2.5, -97.4, 34, 0.3, 26, 36.6);
for (const y of [27, 2, -14.5, -39.5]) { k.box(STEEL, 84.5, y, 0.8, 0.8, 0, 45); k.box("lamp #f6f3e6", 83.6, y, 0.7, 10, 43.4, 47.8); }
// Drawn from the middle of the field, and placed by a spot in the west stand, where the map's own plain bowl stands.
for (const p of k.s.sets.values()) for (let i = 0; i < p.length; i += 3) p[i] += 60;
k.save(out);
