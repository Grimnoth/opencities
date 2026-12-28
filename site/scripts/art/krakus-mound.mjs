// Krakus Mound on Lasota hill, Podgórze: a grassy cone about 15 m high with a path that winds once around it to a bare gravel top, inside a low steel fence.
// Heights come from GUGiK's open terrain model (0.5 m), read every meter along 80 lines from the top. The path, the top and the fence are OpenStreetMap's. Colors are read from openly licensed photos.
//   node site/scripts/art/krakus-mound.mjs --ground         writes the ground into the `pits` of place.json and clears the trees
//   node site/scripts/art/krakus-mound.mjs krakus-mound.glb
import { readFileSync, writeFileSync } from "node:fs";
import { toGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, atan2, max, min, floor, round, ceil } = Math, [file = "krakus-mound.glb"] = process.argv.slice(2), { center: [LAT, LON], heights, path, top, fence } = JSON.parse(readFileSync(new URL("krakus-mound.json", import.meta.url), "utf8"));
if (file === "--at") { console.log(`${LAT}, ${LON}`); process.exit(); }
const LINES = heights[0].length, spot = (x, y) => [LAT + y / 111250, LON + x / (111320 * cos((LAT * PI) / 180))], ground = groundAt("pl/krakow"), map = (x, y) => { const [lat, lon] = spot(x, y); return ground(...toGrid([lon, lat])); };
/** The measured ground, `x` meters east and `y` meters north of the top. */
const measured = (x, y) => { const r = min(heights.length - 1.001, hypot(x, y)), a = ((atan2(y, x) / (2 * PI)) * LINES + LINES) % LINES, i = floor(r), k = floor(a), v = (p, q) => heights[p][q % LINES], f = a - k, g = r - i; return (v(i, k) * (1 - f) + v(i, k + 1) * f) * (1 - g) + (v(i + 1, k) * (1 - f) + v(i + 1, k + 1) * f) * g; };
// Beyond the foot of the mound the model runs out onto the map's own ground, along a square rim. All pits of a map may have only so many corners, so this one has four.
const FOOT = 35, RIM = 53, SIDES = 4, SPOKES = 20, rim = (a) => { const w = (2 * PI) / SIDES, t = ((a % w) + w) % w; return (RIM * cos(w / 2)) / cos(t - w / 2); };
const surface = (x, y) => { const r = hypot(x, y); if (r <= FOOT) return measured(x, y); const a = atan2(y, x), t = min(1, (r - FOOT) / (rim(a) - FOOT)), k = t * t * (3 - 2 * t); return measured(x, y) * (1 - k) + map((x / r) * rim(a), (y / r) * rim(a)) * k; };
/** Rings between the foot and the rim are given as parts of the way. */
const out = (r, a) => (r === RIM ? rim(a) : r > 0 && r < 1 ? 36 + (rim(a) - 36) * r : r);

if (file === "--ground") {
  const NAME = "Krakus Mound", rings = [0, 6, 10, 14, 18, 22, 26, 30, 35, 0.25, 0.5, 0.75, RIM], corner = (j, i, flat) => { const a = (i / SPOKES) * 2 * PI, last = j === rings.length - 1, r = out(rings[j], a), x = r * cos(a), y = r * sin(a), [lat, lon] = spot(x, y); return [round(lat * 1e7) / 1e7, round(lon * 1e7) / 1e7, ...(flat ? [] : [round((surface(x, y) - (last ? 0.1 : 0.4)) * 100) / 100])]; }, floorPieces = [];
  for (let i = 0; i < SPOKES; i++) for (let j = 0; j + 1 < rings.length; j++) { if (j) floorPieces.push([corner(j, i), corner(j + 1, i), corner(j + 1, i + 1)], [corner(j, i), corner(j + 1, i + 1), corner(j, i + 1)]); else floorPieces.push([corner(0, i), corner(1, i), corner(1, i + 1)]); }
  const pit = { name: NAME, edge: Array.from({ length: SIDES }, (_, i) => corner(rings.length - 1, (i * SPOKES) / SIDES, true)), floor: floorPieces }, url = new URL("../../../places/pl/krakow/place.json", import.meta.url), text = readFileSync(url, "utf8"), pits = JSON.parse(text).pits.filter((p) => p.name !== NAME);
  const { center: [lat0, lon0] } = JSON.parse(text), woods = new URL("trees.bin", url), old = readFileSync(woods), list = new Int16Array(old.buffer, old.byteOffset, old.length / 2), [mx, my] = [(LON - lon0) * 111320 * cos((lat0 * PI) / 180), (LAT - lat0) * 111320], kept = [];
  for (let i = 0; i < list.length; i += 3) if (hypot(list[i] / 2 - mx, list[i + 1] / 2 - my) > FOOT) kept.push(list[i], list[i + 1], list[i + 2]);
  writeFileSync(woods, Buffer.from(new Int16Array(kept).buffer)); console.log(`${(list.length - kept.length) / 3} trees taken off the mound`);
  writeFileSync(url, text.replace(/ {2}"pits": .*\n/, `  "pits": ${JSON.stringify([...pits, pit])},\n`).replace(/"trees": ?\d+/, (t) => t.replace(/\d+/, kept.length / 3))); console.log(`${floorPieces.length} pieces, ${SIDES} corners on the rim, ${[...pits, pit].reduce((t, p) => t + p.edge.length, 0)} in all`); process.exit();
}

const GRASS = "paint #66853a", DIRT = "stone #b3a68a", GRAVEL = "stone #aaa596", CHALK = "stone #c9c2ae", STEEL = "metal #3b4038";
const s = shape(), ZERO = map(0, 0), P = (x, y, z) => [x, z - ZERO, -y], TOP = heights[0][0];
const radii = [0, 2, ...Array.from({ length: 34 }, (_, i) => i + 3), 0.25, 0.5, 0.75, RIM], skin = radii.map((r) => Array.from({ length: LINES }, (_, k) => { const a = (k / LINES) * 2 * PI, q = out(r, a) + (r === RIM ? 1.6 : 0), x = q * cos(a), y = q * sin(a); return P(x, y, r === RIM ? map(x, y) + 0.05 : surface(x, y) + (r > 0 && r < 1 ? 0.12 : 0)); }));
for (let j = 0; j + 1 < radii.length; j++) for (let k = 0; k < LINES; k++) { const n = (k + 1) % LINES; if (j) s.quad(GRASS, skin[j][k], skin[j + 1][k], skin[j + 1][n], skin[j][n]); else s.tri(GRASS, skin[0][0], skin[1][k], skin[1][n]); }
// The bare top: rings that follow the ground from its middle to OpenStreetMap's outline.
{ const [cx, cy] = [0, 1].map((i) => top.slice(1).reduce((t, p) => t + p[i], 0) / (top.length - 1)), at = (p, k) => { const x = cx + (p[0] - cx) * k, y = cy + (p[1] - cy) * k; return P(x, y, surface(x, y) + 0.17); }, ring = top.slice(1), line = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]; }), ccw = line.reduce((t, p, i) => { const q = line[(i + 1) % line.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0;
  if (!ccw) line.reverse(); line.forEach((p, i) => { const q = line[(i + 1) % line.length]; s.tri(GRAVEL, at(p, 0), at(p, 0.5), at(q, 0.5)); s.quad(GRAVEL, at(p, 0.5), at(p, 1), at(q, 1), at(q, 0.5)); }); }
// The path. The bank above it is bare chalk in places.
{ const all = []; path.slice(1).forEach((b, i) => { const a = path[i], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]))); for (let k = i ? 1 : 0; k <= n; k++) all.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  const sides = all.map(([x, y], i) => { const p = all[max(0, i - 2)], q = all[min(all.length - 1, i + 2)], l = hypot(q[0] - p[0], q[1] - p[1]), w = 0.8 + 0.12 * sin(i * 1.7), n = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w]; return [1, 0, -1, i % 9 < 5 ? -1.45 : -1.1].map((k) => { const u = x + n[0] * k, v = y + n[1] * k; return P(u, v, surface(u, v) + (k < -1 ? 0.06 : 0.2)); }); });
  for (let i = 0; i + 1 < sides.length; i++) for (const k of [0, 1, 2]) s.quad(k < 2 ? DIRT : CHALK, sides[i][k], sides[i][k + 1], sides[i + 1][k + 1], sides[i + 1][k]); }
// The fence: short posts every three meters and two cables, open where the path comes in.
{ const all = []; fence.slice(1).forEach((b, i) => { const a = fence[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.6)); for (let k = i ? 1 : 0; k <= n; k++) all.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  all.forEach((p, i) => { const at = ([x, y], h) => P(x, y, surface(x, y) + h); s.bar(STEEL, at(p, -0.3), at(p, 0.95), 0.09); if (i + 1 < all.length) for (const h of [0.5, 0.9]) s.bar(STEEL, at(p, h), at(all[i + 1], h), 0.045); }); }
writeFileSync(file, glb(s)); let n = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (const v of p) if (!Number.isFinite(v)) bad++; } console.log(`${file}: ${n} triangles, ${bad} bad numbers, top ${TOP.toFixed(2)} m, ${(TOP - ZERO).toFixed(1)} m above the map's ground`);
