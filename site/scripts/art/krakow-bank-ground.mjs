// The river bank below Wawel Castle as it really slopes: water's edge, lower walk, retaining wall, upper walk and the foot of the castle's bastions.
// The map's own ground has a corner only every 32 m, so it turns all of this into one slant. This writes a `pits` entry into place.json instead, whose floor is GUGiK's terrain grid (NMT, 1 m) with as few flat triangles as keep it within about 35 cm.
// Get the terrain as ESRI ASCII grids in EPSG:2180 from GUGiK's WCS service (see builder/poland.mjs), covering 566690-566950 east and 243090-243500 north.
//   node site/scripts/art/krakow-bank-ground.mjs a.asc b.asc ...
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier as S } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { BASTION, E0, N0, RETAINING, nearest } from "./krakow-bank-lines.mjs";

const { hypot, max, min, round, ceil } = Math, coarse = groundAt("pl/krakow");
const grids = process.argv.slice(2).map((f) => {
  const lines = readFileSync(f, "utf8").trim().split("\n"), head = Object.fromEntries(lines.slice(0, 5).map((l) => { const [k, v] = l.trim().split(/\s+/); return [k.toLowerCase(), +v]; })), rows = lines.slice(5).filter((l) => /^\s*[-\d]/.test(l)).map((l) => l.trim().split(/\s+/).map(Number));
  return { ...head, rows };
});
const cellAt = (i, j) => { for (const g of grids) { const c = i - g.xllcorner, r = g.nrows - 1 - (j - g.yllcorner), v = g.rows[r]?.[c]; if (v > 100) return v; } throw new Error(`No terrain at ${i}, ${j}`); };
/** The laser's height between the middles of its cells. */
const laser = (x, y) => { const e = x + E0 - 0.5, n = y + N0 - 0.5, i = Math.floor(e), j = Math.floor(n), u = e - i, v = n - j; return (cellAt(i, j) * (1 - u) + cellAt(i + 1, j) * u) * (1 - v) + (cellAt(i, j + 1) * (1 - u) + cellAt(i + 1, j + 1) * u) * v; };
/** The grid smears a wall over 2 or 3 m. This keeps the ground level on both sides, right up to the wall. */
const sharp = (x, y) => {
  for (const [line, reach] of [[RETAINING, 2], [BASTION, 3]]) { const { d, side, at, out } = nearest(line, x, y); if (d < reach && side) { const k = side < 0 ? -reach : reach; return laser(at[0] - out[0] * k, at[1] - out[1] * k); } }
  return laser(x, y);
};
// Pairs of [river edge, land edge], from south to north. Each one along the bastions runs through a corner of their wall, so the floor turns where the wall does. `wall` marks the ones that end on top of the bastions, behind their wall.
const PAIRS = [[[31, -186], [105, -152]], [[18, -156], [122, -112]], [[7, -129], [129, -86]], [[-4, -101], [131, -62.4], 1], [[-9, -88], [96, -70.5], 1], [[-13, -78], [94.5, -54.5], 1], [[-19.3, -62], [42, -24.8], 1], [[-25, -45], [32.5, 0], 1], [[-33, -24], [13.5, -5], 1], [[-47, 23], [11.5, 23], 1], [[-49.5, 31], [-8.3, 28.9], 1], [[-55, 48], [-2.4, 42.7], 1], [[-58, 60], [4.6, 57.9], 1], [[-61, 74], [-5.8, 73], 1], [[-62, 86], [7.6, 82.9], 1], [[-64, 102], [6.6, 104], 1], [[-69, 118], [5.6, 126.3], 1], [[-78, 137], [-12, 150]], [[-91, 155], [-35, 178]]];
/** Where a row crosses a line, as a share of its length. */
const cross = (line, r, l) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], u = line[i + 1][0] - a, v = line[i + 1][1] - b, p = l[0] - r[0], q = l[1] - r[1], k = p * v - q * u, t = ((a - r[0]) * v - (b - r[1]) * u) / k, s = ((a - r[0]) * q - (b - r[1]) * p) / k; if (s >= -0.001 && s <= 1.001 && t > 0 && t < 1) return t; } return null; };
const STEP = 0.2, PARTS = [24, 34, 3], WIDE = PARTS.reduce((a, b) => a + b, 0) + 2, points = [], rows = [], mix = (a, b, t) => a + (b - a) * t, at = (a, b, t) => a.map((v, j) => mix(v, b[j], t));
// The rim may have 96 corners in all, so its height only changes at these pairs and halfway between them. It lies a little low, so no gap opens where the map's own ground bends.
const rimAt = ([r, l, w]) => [coarse(r[0] + E0, r[1] + N0) - 0.1, w ? laser(...l) : coarse(l[0] + E0, l[1] + N0) - 0.1];
const NODES = PAIRS.flatMap((p, i) => { const q = PAIRS[i + 1]; return q ? [p, [at(p[0], q[0], 0.5), at(p[1], q[1], 0.5), p[2] && q[2]]] : [p]; }).map((p) => ({ r: p[0], l: p[1], wall: p[2], high: rimAt(p) }));
NODES.forEach((a, i) => {
  const b = NODES[i + 1], n = b ? max(1, ceil(max(hypot(b.r[0] - a.r[0], b.r[1] - a.r[1]), hypot(b.l[0] - a.l[0], b.l[1] - a.l[1])) / 2)) : 1;
  for (let k = 0; k < n; k++) { const t = k / n; rows.push(b ? { r: at(a.r, b.r, t), l: at(a.l, b.l, t), high: at(a.high, b.high, t), wall: !!(a.wall && b.wall) || (k === 0 && !!a.wall) } : a); }
});
rows.forEach((row, i) => {
  const { r, l, wall, high } = row, long = hypot(l[0] - r[0], l[1] - r[1]), low = cross(RETAINING, r, l), top = (wall && cross(BASTION, r, l)) || 1 - 3 / long, mid = low ?? Math.min(0.45, 26 / long), e = STEP / long;
  // Each wall is a narrow, steep strip between two columns of corners.
  const shares = [...Array.from({ length: PARTS[0] + 1 }, (_, j) => mix(0, mid - e, j / PARTS[0])), ...Array.from({ length: PARTS[1] + 1 }, (_, j) => mix(mid + e, top - e, j / PARTS[1])), ...Array.from({ length: PARTS[2] + 1 }, (_, j) => mix(top + e, 1, j / PARTS[2]))];
  shares.forEach((t, j) => {
    const [x, y] = at(r, l, t), rim = min(t * long, wall ? 99 : (1 - t) * long, i * 2, (rows.length - 1 - i) * 2), k = min(1, rim / 9), s = k * k * (3 - 2 * k), edge = i === 0 || i === rows.length - 1 ? mix(high[0], high[1], t) : coarse(x + E0, y + N0) - 0.1;
    points.push([x, y, j === 0 ? high[0] : j === shares.length - 1 ? high[1] : mix(edge, s ? sharp(x, y) : 0, s)]);
  });
});
const across = WIDE + 1, index = [];
for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < WIDE; j++) { const a = i * across + j, b = a + 1, c = a + across, d = c + 1; index.push(a, b, d, a, d, c); }
await S.ready;
const flat = Float32Array.from(points.flatMap(([x, y, z]) => [x, z, -y])), size = S.getScale(flat, 3), [kept, error] = S.simplify(Uint32Array.from(index), flat, 3, 3, 0.35 / size, []);
const corners = [], seen = new Map(), tris = [];
for (let i = 0; i < kept.length; i += 3) {
  const t = [...kept.slice(i, i + 3)], [a, b, c] = t.map((k) => points[k]), area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(area) < 0.02) continue;
  tris.push(area > 0 ? t : [t[0], t[2], t[1]]);
}
// A corner halfway up a bastion would pull a spike out of the wall, so it goes down to the wall's foot.
for (const k of new Set(tris.flat())) {
  const p = points[k]; if (nearest(BASTION, p[0], p[1]).d > 1.2) continue;
  const round = Array.from({ length: 12 }, (_, i) => laser(p[0] + 4 * Math.cos((i * Math.PI) / 6), p[1] + 4 * Math.sin((i * Math.PI) / 6))), foot = min(...round), top = max(...round); if (p[2] > foot + 3 && p[2] < top - 1.2) p[2] = foot;
}
// The rim is every side that only one triangle has.
const sides = new Map(); for (const t of tris) t.forEach((a, i) => sides.set(`${a},${t[(i + 1) % 3]}`, [a, t[(i + 1) % 3]]));
const next = new Map([...sides.values()].filter(([a, b]) => !sides.has(`${b},${a}`)).map(([a, b]) => [a, b])), start = next.keys().next().value, rim = [start]; for (let k = next.get(start); k !== start && rim.length < 999; k = next.get(k)) rim.push(k);
const spot = (k, high) => { const [x, y, z] = points[k], [lon, lat] = fromGrid(x + E0, y + N0); return [round(lat * 1e7) / 1e7, round(lon * 1e7) / 1e7, ...(high ? [round(z * 100) / 100] : [])]; };
const pit = { name: "Czerwieński Boulevard", edge: rim.map((k) => spot(k)), floor: tris.map((t) => t.map((k) => spot(k, true))) };
const url = new URL("../../../places/pl/krakow/place.json", import.meta.url), old = readFileSync(url, "utf8"), others = (JSON.parse(old).pits ?? []).filter((p) => p.name !== pit.name), text = old.replace(/ {2}"pits": .*\n/, "");
writeFileSync(url, text.replace(/ {2}"sources": /, `  "pits": ${JSON.stringify([pit, ...others])},\n  "sources": `));
console.log(`${tris.length} pieces, ${rim.length} of ${next.size} corners on the rim, within ${(error * size).toFixed(2)} m, ${(JSON.stringify(pit).length / 1000).toFixed(0)} KB`);
