// Kościuszko Mound in Kraków: the grassy cone of 1823 with its two spiral paths, the round top, and the ground under it.
// The map's own ground has a corner only every 32 m, which made the mound too low and too sharp. Heights here come from GUGiK's open surface model (0.5 m), read every 0.7 m along 160 lines from the top. The paths are OpenStreetMap's, moved by up to 1.2 m onto the terraces in that surface. The railing, boulder and colors are read by eye from openly licensed photos.
//   node site/scripts/art/kosciuszko-mound.mjs --ground         writes the ground into the `pits` of place.json and clears the trees
//   node site/scripts/art/kosciuszko-mound.mjs kosciuszko-mound.glb
import { readFileSync, writeFileSync } from "node:fs";
import { toGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, atan2, max, min, floor, round, ceil } = Math, [file = "kosciuszko-mound.glb"] = process.argv.slice(2), { center: [LAT, LON], step: STEP, heights: read, paths, summit } = JSON.parse(readFileSync(new URL("kosciuszko-mound.json", import.meta.url), "utf8"));
if (file === "--at") { console.log(`${LAT}, ${LON}`); process.exit(); }
// Neighboring lines are evened out a little, so the grass is as smooth as it is there.
const even = (r) => r.map((h, k) => (r.at(k - 1) + 2 * h + r[(k + 1) % r.length]) / 4), heights = read.map((r) => even(even(even(r))));
const LINES = heights[0].length, spot = (x, y) => [LAT + y / 111250, LON + x / (111320 * cos((LAT * PI) / 180))], ground = groundAt("pl/krakow"), map = (x, y) => { const [lat, lon] = spot(x, y); return ground(...toGrid([lon, lat])); };
/** The measured surface, `x` meters east and `y` meters north of the top. */
const measured = (x, y) => { const r = min(heights.length - 1.001, hypot(x, y) / STEP), a = ((atan2(y, x) / (2 * PI)) * LINES + LINES) % LINES, i = floor(r), k = floor(a), v = (p, q) => heights[p][q % LINES], f = a - k, g = r - i; return (v(i, k) * (1 - f) + v(i, k + 1) * f) * (1 - g) + (v(i + 1, k) * (1 - f) + v(i + 1, k + 1) * f) * g; };
// Beyond the foot of the mound the model runs out onto the map's own ground, along a rim of straight pieces.
const FOOT = 34.3, RIM = 46, SIDES = 20, rim = (a) => { const w = (2 * PI) / SIDES, t = ((a % w) + w) % w; return (RIM * cos(w / 2)) / cos(t - w / 2); };
const surface = (x, y) => { const r = hypot(x, y); if (r <= FOOT) return measured(x, y); const a = atan2(y, x), t = min(1, (r - FOOT) / (rim(a) - FOOT)), k = t * t * (3 - 2 * t); return measured((x / r) * FOOT, (y / r) * FOOT) * (1 - k) + map((x / r) * rim(a), (y / r) * rim(a)) * k; };

if (file === "--ground") {
  // The floor lies just under the model, so people who climb the mound walk on it.
  const NAME = "Kościuszko Mound", rings = [0, 4, 8, 13, 18, 23, 28, 33, 39, RIM], corner = (j, i, flat) => { const a = (i / SIDES) * 2 * PI, x = rings[j] * cos(a), y = rings[j] * sin(a), [lat, lon] = spot(x, y); return [round(lat * 1e7) / 1e7, round(lon * 1e7) / 1e7, ...(flat ? [] : [round((surface(x, y) - (j === rings.length - 1 ? 0.1 : 0.45)) * 100) / 100])]; }, floorPieces = [];
  for (let i = 0; i < SIDES; i++) for (let j = 0; j + 1 < rings.length; j++) { if (j) floorPieces.push([corner(j, i), corner(j + 1, i), corner(j + 1, i + 1)], [corner(j, i), corner(j + 1, i + 1), corner(j, i + 1)]); else floorPieces.push([corner(0, i), corner(1, i), corner(1, i + 1)]); }
  const pit = { name: NAME, edge: Array.from({ length: SIDES }, (_, i) => corner(rings.length - 1, i, true)), floor: floorPieces }, url = new URL("../../../places/pl/krakow/place.json", import.meta.url), text = readFileSync(url, "utf8"), pits = JSON.parse(text).pits.filter((p) => p.name !== NAME);
  // The builder fills mapped parks with typical trees. None stand on the mound, as the photos show.
  const { center: [lat0, lon0] } = JSON.parse(text), woods = new URL("trees.bin", url), old = readFileSync(woods), list = new Int16Array(old.buffer, old.byteOffset, old.length / 2), [mx, my] = [(LON - lon0) * 111320 * cos((lat0 * PI) / 180), (LAT - lat0) * 111320], kept = [];
  for (let i = 0; i < list.length; i += 3) if (hypot(list[i] / 2 - mx, list[i + 1] / 2 - my) > RIM) kept.push(list[i], list[i + 1], list[i + 2]);
  writeFileSync(woods, Buffer.from(new Int16Array(kept).buffer)); const gone = (list.length - kept.length) / 3; console.log(`${gone} trees taken off the mound`);
  writeFileSync(url, text.replace(/ {2}"pits": .*\n/, `  "pits": ${JSON.stringify([...pits, pit])},\n`).replace(/"trees": ?\d+/, (t) => t.replace(/\d+/, kept.length / 3))); console.log(`${floorPieces.length} pieces, ${SIDES} corners on the rim`); process.exit();
}

const GRASS = "paint #5f7a34", PATH = "stone #8b857b", CURB = "stone #d9d5cb", PAVING = "stone #a59d90", IRON = "metal #3a3d3f", BOULDER = "stone #857f77";
const s = shape(), ZERO = map(0, 0), P = (x, y, z) => [x, z - ZERO, -y];
// The slopes, with a corner every 0.7 m where the terraces are, and wider ones beyond the foot.
const rings = [...Array.from({ length: 50 }, (_, i) => i * STEP), 36, 38, 40.5, 43, RIM], polar = (r, k) => { const a = (k / LINES) * 2 * PI, q = r === RIM ? rim(a) + 0.25 : r; return [q * cos(a), q * sin(a)]; };
const skin = rings.map((r) => Array.from({ length: LINES }, (_, k) => { const [x, y] = polar(r, k); return P(x, y, r === RIM ? map(x, y) + 0.06 : surface(x, y)); }));
for (let j = 0; j + 1 < rings.length; j++) for (let k = 0; k < LINES; k++) { const n = (k + 1) % LINES, m = rings[j] < 4.2 ? PAVING : GRASS; if (j) s.quad(m, skin[j][k], skin[j + 1][k], skin[j + 1][n], skin[j][n]); else s.tri(m, skin[0][0], skin[1][k], skin[1][n]); }

// The paths: a strip of stone on each terrace, with a pale curb along its outer edge.
for (const line of paths) {
  const all = []; line.slice(1).forEach((b, i) => { const a = line[i], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.1)); for (let k = i ? 1 : 0; k <= n; k++) all.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  const steep = (r, u) => Math.abs(measured(u[0] * (r - 0.6), u[1] * (r - 0.6)) - measured(u[0] * (r + 0.6), u[1] * (r + 0.6)));
  const on = all.map(([x, y]) => { const r = hypot(x, y), u = [x / r, y / r]; let best = r; for (let d = -1.2; d <= 1.2; d += 0.2) if (r + d > 0.7 && steep(r + d, u) + Math.abs(d) * 0.05 < steep(best, u) + Math.abs(best - r) * 0.05) best = r + d; return { u, r: best }; });
  const smooth = on.map((p, i) => { const near = on.slice(max(0, i - 3), i + 4); return { u: p.u, r: near.reduce((t, q) => t + q.r, 0) / near.length }; }), edge = ({ u, r }, d, up) => P(u[0] * (r + d), u[1] * (r + d), max(measured(u[0] * r, u[1] * r), measured(u[0] * (r - 0.5), u[1] * (r - 0.5)) - 0.15) + up);
  for (let i = 0; i + 1 < smooth.length; i++) {
    let [a, b] = [smooth[i], smooth[i + 1]]; if (a.u[0] * b.u[1] - a.u[1] * b.u[0] < 0) [a, b] = [b, a]; if (Math.abs(a.r - b.r) > 0.9) continue;
    s.quad(PATH, edge(a, -0.8, 0.14), edge(a, 0.8, 0.14), edge(b, 0.8, 0.14), edge(b, -0.8, 0.14));
    s.quad(CURB, edge(a, 0.8, 0.26), edge(a, 1.05, 0.26), edge(b, 1.05, 0.26), edge(b, 0.8, 0.26)); s.quad(CURB, edge(a, 1.05, -0.5), edge(b, 1.05, -0.5), edge(b, 1.05, 0.26), edge(a, 1.05, 0.26)); s.quad(CURB, edge(b, 0.8, 0.1), edge(a, 0.8, 0.1), edge(a, 0.8, 0.26), edge(b, 0.8, 0.26));
  }
}

// The top: a railing around the round terrace, and a boulder in the middle. The flags on it are left out, because the site never shows a country.
const TOP = heights[0][0]; summit.forEach(([x, y], i) => { const [p, q] = summit[(i + 1) % summit.length], z = measured(x, y), w = measured(p, q); s.bar(IRON, P(x, y, z - 0.1), P(x, y, z + 1.1), 0.06); if (hypot(p - x, q - y) < 3) for (const h of [0.55, 1.1]) s.bar(IRON, P(x, y, z + h), P(p, q, w + h), 0.05); });
const stone = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI, k = 0.75 + 0.2 * sin(i * 2.7); return [k * cos(a), k * sin(a)]; }); s.skin(BOULDER, [[1, 0], [1.05, 0.35], [0.62, 0.75]].map(([k, h]) => stone.map(([x, y]) => P(x * k, y * k, TOP - 0.35 + h))));
writeFileSync(file, glb(s)); let n = 0; for (const p of s.sets.values()) n += p.length / 9; console.log(`${file}: ${n} triangles, top ${TOP} m, ${(TOP - ZERO).toFixed(1)} m above the map's ground`);
