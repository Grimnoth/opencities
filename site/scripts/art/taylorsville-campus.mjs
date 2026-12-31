// The ground of Salt Lake Community College's campus in Taylorsville: its parking lots with their rows, drives, walks, lawns and flower beds. The map's own buildings stand on it.
// Outlines, aisles, walks and lamps follow OpenStreetMap (ODbL), and the soccer field the public domain USDA NAIP aerial photo of 2024. Typical, not recorded: which spaces are taken, the cars, which plant stands where, and the flowers' colors.
//   node site/scripts/art/taylorsville-campus.mjs OUT.glb
import { readFileSync } from "node:fs";
import { inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { hypot, max, min } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/taylorsville-campus.mjs OUT.glb");
export const AT = [40.6716, -111.9431];
const map = JSON.parse(readFileSync(new URL("taylorsville-campus.json", import.meta.url), "utf8")), k = grounds("us/taylorsville", AT), g = k.ground, UP = 0.08, ASPHALT = "dull #5b5d60", CURB = "concrete #cbc6bb", WALK = ["concrete #d0ccc1", "concrete #cbc6bb"], LAWN = ["lawn #6a8748", "lawn #658244"], LEAF = ["planting #4b6f38", "planting #5b7f3e", "planting #3d6036"], BLOOM = ["planting #c9507c", "planting #f0c233", "planting #5b3a8c", "planting #b8283f"];
const built = (x, y, d = 0) => map.buildings.some((r) => inside([x, y], r) || (d && r.some((p, i) => { const q = r[(i + 1) % r.length], l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1, t = max(0, min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l)); return hypot(p[0] + (q[0] - p[0]) * t - x, p[1] + (q[1] - p[1]) * t - y) < d; }))), lot = (x, y) => map.lots.some((r) => inside([x, y], r));
const strip = (p, w) => { const [l, r] = k.ribbon(p, w); return p.slice(1).map((_, i) => [r[i], r[i + 1], l[i + 1], l[i]]); };

for (const r of map.lots) { k.area(ASPHALT, r, UP + 0.03, { cell: 20 }); k.curb([...r, r[0]], { m: CURB, h: UP + 0.16, thick: 0.18 }); }
for (const l of map.drives) for (const q of strip(l, 6.4)) k.area(ASPHALT, q, UP + 0.02, { cell: 20 });
for (const r of map.lawns) k.area((x, y) => LAWN[Math.floor((x + y + 900) / 7) % 2], r, UP + 0.05, { cell: 5 });
for (const l of map.walks) for (const q of strip(l, 2.6)) k.area(WALK[0], q, UP + 0.075, { cell: 20 });
for (const l of map.crossings) for (const [x, y, t] of k.spots(l, 1.1)) { const a = (t * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), q = (u, v) => { const p = [x + c * u - s * v, y + s * u + c * v]; return [...p, g(...p) + UP + 0.065]; }; k.quad("paint #e9e8e2", q(-0.25, -1.3), q(0.25, -1.3), q(0.25, 1.3), q(-0.25, 1.3)); }
for (const [i, r] of map.beds.entries()) { k.area("dull #5b4132", r, UP + 0.08, { cell: 20 }); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); let n = i * 31; for (let x = min(...xs) + 0.4; x < max(...xs); x += 0.8) for (let y = min(...ys) + 0.4; y < max(...ys); y += 0.8) { n++; if (inside([x, y], r)) k.bush(x + roll(n) * 0.3, y + roll(n * 3) * 0.3, 0.4, 0.4, roll(n * 5) < 0.4 ? BLOOM[(i + Math.floor(x / 3)) & 3] : LEAF[n % 3], { z: g(x, y) + UP + 0.05, sides: 6, rings: 2 }); } }
// Rows of spaces on both sides of every aisle. They leave the crossings, the walks and the ends of the lots free.
const near = (x, y, l, d) => l.some((r) => r.some((p, i) => { if (!i) return false; const q = r[i - 1], n = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 || 1, t = max(0, min(1, ((x - q[0]) * (p[0] - q[0]) + (y - q[1]) * (p[1] - q[1])) / n)); return hypot(q[0] + (p[0] - q[0]) * t - x, q[1] + (p[1] - q[1]) * t - y) < d; }));
for (const [i, l] of map.aisles.entries()) for (const s of [-3.2, 3.2]) k.bays(l, s, { full: 0.16, seed: i + (s > 0 ? 50 : 0), h: UP + 0.045, stops: false, skip: (x, y) => !lot(x, y) || built(x, y, 3) || near(x, y, map.crossings, 2.4) || near(x, y, map.walks, 3) || near(x, y, map.drives, 5.4) || near(x, y, map.aisles.filter((_, j) => j !== i), 5) });
for (const [x, y] of map.lamps) k.mast(x, y, 0, { tall: 6, heads: 1, m: "metal #3a3c3e" });
// The soccer field west of the Lifetime Activities Center: green turf in a blue border, with its white lines.
{ const [a, b, c, d] = [-366.4, -287, 65.4, 184.4], box = (e) => [[a - e, c - e], [b + e, c - e], [b + e, d + e], [a - e, d + e]], z = (p) => [...p, g(...p) + UP + 0.1]; k.area("dull #2d4f8f", box(4.6), UP + 0.07, { cell: 20 }); k.area((_, y) => ["dull #47743f", "dull #4d7b44"][Math.floor((y - c) / 5) & 1], box(0), UP + 0.085, { cell: 5 });
  const line = (p, q) => k.along([p, q], 8, (u, v) => { const L = hypot(v[0] - u[0], v[1] - u[1]), n = [(-(v[1] - u[1]) / L) * 0.07, ((v[0] - u[0]) / L) * 0.07]; k.quad("paint #eef0ea", z([u[0] - n[0], u[1] - n[1]]), z([v[0] - n[0], v[1] - n[1]]), z([v[0] + n[0], v[1] + n[1]]), z([u[0] + n[0], u[1] + n[1]])); }), loop = (r) => r.forEach((p, i) => line(p, r[(i + 1) % r.length])), m = (a + b) / 2, h = (c + d) / 2;
  loop(box(-1)); line([a + 1, h], [b - 1, h]); loop(Array.from({ length: 24 }, (_, i) => [m + 9.15 * Math.cos((i / 12) * Math.PI), h + 9.15 * Math.sin((i / 12) * Math.PI)])); for (const [y, s] of [[c + 1, 1], [d - 1, -1]]) { for (const [w, e] of [[20.15, 16.5], [9.16, 5.5]]) { line([m - w, y], [m - w, y + s * e]); line([m - w, y + s * e], [m + w, y + s * e]); line([m + w, y + s * e], [m + w, y]); } k.bar("paint #f2f2ee", z([m - 3.7, y - s * 0.4]).with(2, g(m, y) + UP + 2.5), z([m + 3.7, y - s * 0.4]).with(2, g(m, y) + UP + 2.5), 0.12); for (const u of [-3.7, 3.7]) k.box("paint #f2f2ee", m + u, y - s * 0.4, 0.12, 0.12, g(m, y), g(m, y) + UP + 2.5); } }
k.save(out, { crease: 66 });
