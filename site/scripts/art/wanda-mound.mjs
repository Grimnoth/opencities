// Wanda Mound in Mogiła, Nowa Huta: a grassy cone about 14 m high with a path that winds to a round top, and the monument with a crowned eagle designed by Jan Matejko, here since 1890.
// Heights come from GUGiK's open terrain model (0.5 m), read every meter along 80 lines from the top. The path, the paving and the line of the railing are OpenStreetMap's. The monument's spot and height of about 3.5 m come from GUGiK's surface model, and its parts and colors are read from openly licensed photos.
//   node site/scripts/art/wanda-mound.mjs --ground         writes the ground into the `pits` of place.json and clears the trees
//   node site/scripts/art/wanda-mound.mjs wanda-mound.glb
import { readFileSync, writeFileSync } from "node:fs";
import { toGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { along, glb, rect, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, atan2, max, min, floor, round, ceil } = Math, [file = "wanda-mound.glb"] = process.argv.slice(2), { center: [LAT, LON], heights, path, steps, railing } = JSON.parse(readFileSync(new URL("wanda-mound.json", import.meta.url), "utf8"));
if (file === "--at") { console.log(`${LAT}, ${LON}`); process.exit(); }
const LINES = heights[0].length, spot = (x, y) => [LAT + y / 111250, LON + x / (111320 * cos((LAT * PI) / 180))], ground = groundAt("pl/krakow"), map = (x, y) => { const [lat, lon] = spot(x, y); return ground(...toGrid([lon, lat])); };
/** The measured ground, `x` meters east and `y` meters north of the top. */
const measured = (x, y) => { const r = min(heights.length - 1.001, hypot(x, y)), a = ((atan2(y, x) / (2 * PI)) * LINES + LINES) % LINES, i = floor(r), k = floor(a), v = (p, q) => heights[p][q % LINES], f = a - k, g = r - i; return (v(i, k) * (1 - f) + v(i, k + 1) * f) * (1 - g) + (v(i + 1, k) * (1 - f) + v(i + 1, k + 1) * f) * g; };
// Beyond the foot of the mound the model runs out onto the map's own ground, along a rim of straight pieces.
const FOOT = 32, RIM = 41, SIDES = 20, rim = (a) => { const w = (2 * PI) / SIDES, t = ((a % w) + w) % w; return (RIM * cos(w / 2)) / cos(t - w / 2); };
const surface = (x, y) => { const r = hypot(x, y); if (r <= FOOT) return measured(x, y); const a = atan2(y, x), t = min(1, (r - FOOT) / (rim(a) - FOOT)), k = t * t * (3 - 2 * t); return measured(x, y) * (1 - k) + map((x / r) * rim(a), (y / r) * rim(a)) * k; };

if (file === "--ground") {
  const NAME = "Wanda Mound", rings = [0, 4.6, 8, 12, 16, 20, 24, 28, 33, RIM], corner = (j, i, flat) => { const a = (i / SIDES) * 2 * PI, x = rings[j] * cos(a), y = rings[j] * sin(a), [lat, lon] = spot(x, y); return [round(lat * 1e7) / 1e7, round(lon * 1e7) / 1e7, ...(flat ? [] : [round((surface(x, y) - (j === rings.length - 1 ? 0.1 : 0.4)) * 100) / 100])]; }, floorPieces = [];
  for (let i = 0; i < SIDES; i++) for (let j = 0; j + 1 < rings.length; j++) { if (j) floorPieces.push([corner(j, i), corner(j + 1, i), corner(j + 1, i + 1)], [corner(j, i), corner(j + 1, i + 1), corner(j, i + 1)]); else floorPieces.push([corner(0, i), corner(1, i), corner(1, i + 1)]); }
  const pit = { name: NAME, edge: Array.from({ length: SIDES }, (_, i) => corner(rings.length - 1, i, true)), floor: floorPieces }, url = new URL("../../../places/pl/krakow/place.json", import.meta.url), text = readFileSync(url, "utf8"), pits = JSON.parse(text).pits.filter((p) => p.name !== NAME);
  const { center: [lat0, lon0] } = JSON.parse(text), woods = new URL("trees.bin", url), old = readFileSync(woods), list = new Int16Array(old.buffer, old.byteOffset, old.length / 2), [mx, my] = [(LON - lon0) * 111320 * cos((lat0 * PI) / 180), (LAT - lat0) * 111320], kept = [];
  for (let i = 0; i < list.length; i += 3) if (hypot(list[i] / 2 - mx, list[i + 1] / 2 - my) > RIM) kept.push(list[i], list[i + 1], list[i + 2]);
  writeFileSync(woods, Buffer.from(new Int16Array(kept).buffer)); console.log(`${(list.length - kept.length) / 3} trees taken off the mound`);
  writeFileSync(url, text.replace(/ {2}"pits": .*\n/, `  "pits": ${JSON.stringify([...pits, pit])},\n`).replace(/"trees": ?\d+/, (t) => t.replace(/\d+/, kept.length / 3))); console.log(`${floorPieces.length} pieces, ${SIDES} corners on the rim, ${[...pits, pit].reduce((t, p) => t + p.edge.length, 0)} in all`); process.exit();
}

const GRASS = "paint #64803a", DIRT = "stone #9b8a6c", PAVING = "stone #a59d8c", CURB = "stone #c9c3b4", IRON = "metal #2f5a4a", GRANITE = "stone #865448", DARK = "stone #72463c", LETTER = "stone #2f211e", STEP = "stone #9c9a94", MARBLE = "stone #e4e1d8";
const s = shape(), ZERO = map(0, 0), P = (x, y, z) => [x, z - ZERO, -y], TOP = heights[2].reduce((t, h) => t + h, 0) / LINES;
const radii = [0, 2.3, 4.6, ...Array.from({ length: 28 }, (_, i) => i + 5.4), 34, 36, 38.5, RIM], skin = radii.map((r) => Array.from({ length: LINES }, (_, k) => { const a = (k / LINES) * 2 * PI, q = r === RIM ? rim(a) + 0.25 : r, x = q * cos(a), y = q * sin(a); return P(x, y, r === RIM ? map(x, y) + 0.06 : r < 4.7 ? TOP + 0.08 : surface(x, y)); }));
for (let j = 0; j + 1 < radii.length; j++) for (let k = 0; k < LINES; k++) { const n = (k + 1) % LINES, m = j < 2 ? PAVING : GRASS; if (j) s.quad(m, skin[j][k], skin[j + 1][k], skin[j + 1][n], skin[j][n]); else s.tri(m, skin[0][0], skin[1][k], skin[1][n]); }

// The worn path that winds once round the mound, and two steps at its end.
{ const all = []; path.slice(1).forEach((b, i) => { const a = path[i], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]))); for (let k = i ? 1 : 0; k <= n; k++) all.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  const sides = all.map(([x, y], i) => { const p = all[max(0, i - 2)], q = all[min(all.length - 1, i + 2)], l = hypot(q[0] - p[0], q[1] - p[1]), w = 0.62 + 0.1 * sin(i * 1.7), n = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w]; return [1, 0, -1].map((k) => { const u = x + n[0] * k, v = y + n[1] * k; return P(u, v, max(surface(u, v), hypot(u, v) < 4.7 ? TOP + 0.08 : 0) + 0.09); }); });
  for (let i = 0; i + 1 < sides.length; i++) for (const k of [0, 1]) s.quad(DIRT, sides[i][k], sides[i][k + 1], sides[i + 1][k + 1], sides[i + 1][k]);
  const [[x, y0], [, y1]] = steps, z = TOP + 0.08, land = [[-3.6, 2.8], [x - 0.65, y1], [x - 0.55, 0.9], [-5.1, -0.4], [-4.3, -1.6]]; for (let i = 1; i + 1 < land.length; i++) s.tri(PAVING, ...[land[0], land[i], land[i + 1]].map((p) => P(...p, z + 0.02)));
  land.slice(1).forEach((p, i) => { const q = land[i]; s.quad(CURB, P(...q, z - 0.7), P(...p, z - 0.7), P(...p, z + 0.02), P(...q, z + 0.02)); }); for (let i = 0; i < 3; i++) s.box(CURB, x, -(y0 + (y1 - y0) * (i / 2)), 1.3, 0.45, z - ZERO - 0.8, z - ZERO - 0.36 + i * 0.18); }
// The curb and the railing: cast posts with a ball on top, and two rails.
for (let k = 0; k < LINES; k++) { const at = (r, h) => { const a = ((k % LINES) / LINES) * 2 * PI, b = ((k + 1) / LINES) * 2 * PI; return [P(r * cos(a), r * sin(a), h), P(r * cos(b), r * sin(b), h)]; }, [a, b] = at(4.45, TOP + 0.13), [c, d] = at(4.7, TOP + 0.13), [e, f] = at(4.7, TOP - 0.6); s.quad(CURB, a, c, d, b); s.quad(CURB, e, f, d, c); }
{ const on = railing.map(([x, y]) => { const r = hypot(x, y); return r > 5 ? [x, y] : [(x / r) * 4.55, (y / r) * 4.55]; }), z = TOP + 0.13, ring = (x, y, r, h) => Array.from({ length: 6 }, (_, i) => P(x + r * cos((i / 3) * PI), y + r * sin((i / 3) * PI), h));
  on.forEach(([x, y], i) => { s.skin(IRON, [[0.1, 0], [0.09, 0.14], [0.05, 0.22], [0.042, 0.72], [0.07, 0.76], [0.07, 0.83], [0.02, 0.88]].map(([r, h]) => ring(x, y, r, z + h))); if (i + 1 < on.length) for (const h of [0.36, 0.7]) s.bar(IRON, P(x, y, z + h), P(...on[i + 1], z + h), 0.045); }); }

// The monument. Its front looks west. `Q` takes meters to the front, to the left as seen by a visitor, and up.
{ const [ox, oy] = [-0.35, 0.2], base = TOP + 0.05, Q = (f, l, h) => P(ox - f, oy + l, base + h), slab = (m, w0, w1, h0, h1) => s.skin(m, [[w0, h0], [w1, h1]].map(([w, h]) => rect(ox, -oy, w, w, base + h - ZERO)));
  slab(STEP, 2.75, 2.75, -0.3, 0.16); slab(STEP, 1.8, 1.8, 0.16, 0.5); slab(GRANITE, 1.16, 1.14, 0.5, 0.84); slab(DARK, 1.14, 0.98, 0.84, 0.95); slab(GRANITE, 0.98, 0.86, 0.95, 1.02); slab(GRANITE, 0.84, 0.77, 1.02, 2.06); slab(DARK, 0.77, 0.6, 2.06, 2.15);
  s.skin(DARK, Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * (PI / 2); return Array.from({ length: 16 }, (_, k) => { const b = (k / 8) * PI; return Q(-0.245 * cos(a) * cos(b), 0.245 * cos(a) * sin(b), 2.15 + 0.27 * sin(a)); }); }));
  // The name, a sword and a distaff on the front, cut into a sunken field.
  const front = (l, h) => Q(0.42 - (h - 1.02) * 0.0337 + 0.012, l, h), line = (m, pts, w = 0.018) => pts.slice(1).forEach((p, i) => s.bar(m, front(...pts[i]), front(...p), w, 0.014)); line(DARK, [[-0.33, 1.08], [0.33, 1.08], [0.32, 2], [-0.32, 2], [-0.33, 1.08]], 0.03);
  const letters = { W: [[[0, 1], [0.25, 0], [0.5, 0.8], [0.75, 0], [1, 1]]], A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.4], [0.8, 0.4]]], N: [[[0.08, 0], [0.08, 1], [0.9, 0], [0.9, 1]]], D: [[[0.1, 0], [0.1, 1], [0.6, 0.9], [0.9, 0.5], [0.6, 0.1], [0.1, 0]]] }; [..."WANDA"].forEach((c, i) => { for (const l of letters[c]) line(LETTER, l.map(([u, v]) => [0.28 - i * 0.116 - u * 0.092, 1.81 + v * 0.12])); });
  line(LETTER, [[0.21, 1.72], [-0.12, 1.14]], 0.03); line(LETTER, [[0.24, 1.6], [0.09, 1.66]], 0.03); line(LETTER, [[-0.13, 1.7], [0.12, 1.14]], 0.02); line(LETTER, [[-0.08, 1.7], [-0.18, 1.72], [-0.2, 1.62], [-0.12, 1.6], [-0.18, 1.3], [-0.06, 1.2], [-0.03, 1.45], [-0.08, 1.6]], 0.014);
  // The eagle: a block, two legs, an upright body, half-folded wings, and a crowned head turned to the visitor's left.
  const Y = 2.4, oval = (c, a, b, h, n = 12) => Array.from({ length: n }, (_, k) => { const t = (k / n) * 2 * PI; return Q(c[0] - a * cos(t), c[1] + b * sin(t), Y + h); }); s.skin(MARBLE, [0, 0.09].map((h) => oval([0, 0], 0.15, 0.15, h, 4))); s.skin(MARBLE, [0.03, 0.11].map((h) => oval([0, 0], 0.13, 0.14, h, 8)));
  for (const l of [-0.075, 0.075]) { s.skin(MARBLE, [[0.035, 0.08], [0.034, 0.2], [0.062, 0.32], [0.075, 0.42]].map(([r, h]) => oval([0.03 - h * 0.05, l], r, r, h, 8))); for (const d of [-0.04, 0, 0.04]) s.bar(MARBLE, Q(0.03, l, Y + 0.13), Q(0.12, l + d, Y + 0.1), 0.028); }
  s.skin(MARBLE, [[0.02, 0.06, 0.06, 0.34], [0.01, 0.11, 0.12, 0.42], [0.02, 0.135, 0.145, 0.55], [0.03, 0.12, 0.135, 0.68], [0.03, 0.085, 0.09, 0.78], [0.03, 0.065, 0.065, 0.86], [0.035, 0.07, 0.066, 0.92], [0.03, 0.055, 0.055, 0.98]].map(([f, a, b, h]) => oval([f, 0], a, b, h)), { base: true }); s.skin(MARBLE, [[-0.07, 0.35], [-0.12, 0.2], [-0.14, 0.02]].map(([f, h]) => oval([f, 0], 0.03, 0.08 - h * 0.05, h, 6)).reverse());
  for (const [l0, l1, h0, h1] of [[0.05, 0.12, 0.905, 0.9], [0.12, 0.145, 0.9, 0.875]]) s.bar(MARBLE, Q(0.05, l0, Y + h0), Q(0.06, l1, Y + h1), l0 > 0.1 ? 0.022 : 0.04);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, q = (r, h, b = a) => Q(0.03 + r * cos(b), r * sin(b), Y + h); s.bar(MARBLE, q(0.06, 0.985), q(0.06, 0.985, a + PI / 3), 0.02); s.bar(MARBLE, q(0.06, 0.985), q(0.075, 1.05), 0.026); s.bar(MARBLE, q(0.07, 1.04), q(0.015, 1.085), 0.018); } s.bar(MARBLE, Q(0.03, 0, Y + 1.07), Q(0.03, 0, Y + 1.13), 0.024);
  for (const e of [-1, 1]) s.skin(MARBLE, [0.1, 0.24, 0.38, 0.52, 0.64, 0.72, 0.76].map((h) => { const l = along([[0.1, 0.1], [0.38, 0.19], [0.64, 0.235], [0.76, 0.2]], h), w = along([[0.1, 0.025], [0.38, 0.07], [0.64, 0.085], [0.72, 0.06], [0.76, 0.025]], h); return oval([along([[0.1, -0.12], [0.5, -0.07], [0.76, -0.02]], h), e * l], 0.035, w, h, 8); }), { base: true }); }
writeFileSync(file, glb(s)); let n = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (const v of p) if (!Number.isFinite(v)) bad++; } console.log(`${file}: ${n} triangles, ${bad} bad numbers, top ${TOP.toFixed(2)} m, ${(TOP - ZERO).toFixed(1)} m above the map's ground`);
