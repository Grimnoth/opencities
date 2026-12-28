// Planty, the park ring around Kraków's Old Town: its walks, benches, lamps and flower beds, as detail that loads up close. The lawns and trees are the map's own.
// Lines and spots come from OpenStreetMap (krakow-planty.json, in meters from the middle of the map). The widths of the walks, the benches' and lamps' shapes and the colors are typical, read by eye from photos. The monuments are left out.
// It lies on the map's ground, so run it again after the ground changes.
//   node site/scripts/art/krakow-planty.mjs [1 2 ... 5]
import { readFileSync, writeFileSync } from "node:fs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, round, shape, sub } from "./tools.mjs";

const { cos, sin, hypot, max, min, floor, atan2, PI } = Math, folder = new URL("../../../places/pl/krakow/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(f, "utf8")), D = read(new URL("krakow-planty.json", import.meta.url));
const place = read(`${folder}place.json`), { hills } = read(`${folder}scene.json`), KY = 111320, KX = KY * cos((place.center[0] * PI) / 180), pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
const COLORS = { asphalt: "concrete #8c8781", sett: "stone #8b867e", paving: "stone #aca496", gravel: "stone #b9ab8e", wood: "wood #8a6b4c" }, SLAT = "wood #7a4a2f", IRON = "metal #2c3230", LAMP = "lamp #ffe2ad";

// The ground as the viewer draws it: two triangles in every cell.
const { half, across } = hills, cell = (2 * half) / (across - 1), up = []; hills.steps.reduce((s, v) => { up.push((s + v) / 10); return s + v; }, 0);
const ground = (x, y) => { const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]]; return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
const cut = (ring, f) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b))); }); return out; };
/** A flat shape without dents, cut along the ground's own cells so that it bends where the ground does. */
const cells = (flat) => { const c = flat.map(([x]) => (x + half) / cell), r = flat.map(([, y]) => (half - y) / cell), out = []; for (let i = floor(min(...c)); i <= floor(max(...c)); i++) for (let j = floor(min(...r)); j <= floor(max(...r)); j++) { let q = flat; for (const f of [([x]) => (x + half) / cell - i, ([x]) => i + 1 - (x + half) / cell, ([, y]) => (half - y) / cell - j, ([, y]) => j + 1 - (half - y) / cell]) if (q.length) q = cut(q, f); if (q.length < 3) continue; const e = ([x, y]) => (x + half) / cell - i + (half - y) / cell - j - 1; for (const f of [e, (p) => -e(p)]) { const p = cut(q, f); if (p.length > 2) out.push(p); } } return out; };

// A detailed shape loads near its own spot, and people would bump into anything wide that stands for it from afar. So the ring is cut into five parts, clockwise from the Barbican, and a single lamp in the middle of each stands for it.
const PARTS = 5, FROM = -0.065, spots = [...D.benches, ...D.lamps], CENTER = [0, 1].map((k) => (min(...spots.map((p) => p[k])) + max(...spots.map((p) => p[k]))) / 2), partOf = ([x, y]) => floor(((atan2(x - CENTER[0], y - CENTER[1]) / (2 * PI) - FROM + 1) % 1) * PARTS);
function part(number) {
  const mine = (p) => partOf(p) === number, all = spots.filter(mine), spot = [0, 1].map((k) => all.reduce((n, p) => n + p[k], 0) / all.length), post = D.lamps.filter(mine).sort((a, b) => hypot(a[0] - spot[0], a[1] - spot[1]) - hypot(b[0] - spot[0], b[1] - spot[1]))[0];
  const at = [place.center[0] + post[1] / KY, place.center[1] + post[0] / KX].map((v) => Math.round(v * 1e6) / 1e6), [x0, y0] = [(at[1] - place.center[1]) * KX, (at[0] - place.center[0]) * KY], foot = Math.round(10 * groundFrom(hills)([x0 * 2, y0 * 2])) / 10, low = (x, y) => ground(x, y) - foot;
  const s = shape(), light = shape(), P = (x, y, z) => [x - x0, z, -(y - y0)];
  const drape = (m, ring, lift) => { for (const q of cells(ring)) for (let i = 1; i + 1 < q.length; i++) { let t = [q[0], q[i], q[i + 1]]; const d = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]); if (Math.abs(d) < 0.01) continue; if (d < 0) t.reverse(); s.tri(m, ...t.map(([x, y]) => P(x, y, low(x, y) + lift))); } };
  D.paths.forEach(([w, kind, line], i0) => { const l = pairs(line); if (!mine(l[floor(l.length / 2)])) return; const lift = 0.06 + (i0 % 5) * 0.004; l.forEach((a, i) => { const b = l[i + 1]; if (!b) return; const t = hypot(b[0] - a[0], b[1] - a[1]); if (t < 0.05) return; const [u, v] = [((b[0] - a[0]) / t) * (w / 2), ((b[1] - a[1]) / t) * (w / 2)], c = 0.5; // Each end is blunt, so bends close without a gap.
    drape(COLORS[kind], [[a[0] + v, a[1] - u], [b[0] + v, b[1] - u], [b[0] + v * c + u * 0.7, b[1] - u * c + v * 0.7], [b[0] - v * c + u * 0.7, b[1] + u * c + v * 0.7], [b[0] - v, b[1] + u], [a[0] - v, a[1] + u], [a[0] - v * c - u * 0.7, a[1] + u * c - v * 0.7], [a[0] + v * c - u * 0.7, a[1] - u * c - v * 0.7]], lift); }); });
  const near = ([x, y]) => { let best = [99]; for (const [, , line] of D.paths) { const l = pairs(line); l.forEach((a, i) => { const b = l[i + 1]; if (!b) return; const [u, v] = [b[0] - a[0], b[1] - a[1]], k = max(0, min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))), p = [a[0] + u * k, a[1] + v * k], d = hypot(p[0] - x, p[1] - y); if (d < best[0]) best = [d, p[0] - x, p[1] - y, u, v]; }); } return best; };
  // A bench looks at the walk beside it. One that is mapped on the walk itself moves to its edge.
  for (const [x, y] of D.benches.filter(mine)) { const [d, a, b, u, v] = near([x, y]), side = d < 0.3 ? [-v, u] : [a, b], l = hypot(...side) || 1, f = side.map((c) => c / l), t = [-f[1], f[0]], back = max(0, 1.9 - d), z = low(x, y), p = (e, o, h) => P(x + t[0] * e + f[0] * (o - back), y + t[1] * e + f[1] * (o - back), z + h); s.bar(SLAT, p(-0.9, 0.08, 0.45), p(0.9, 0.08, 0.45), 0.46, 0.06); s.bar(SLAT, p(-0.9, -0.26, 0.76), p(0.9, -0.26, 0.76), 0.05, 0.34); for (const e of [-0.7, 0.7]) s.bar(IRON, p(e, -0.24, -0.05), p(e, -0.26, 0.9), 0.06), s.bar(IRON, p(e, 0.24, -0.05), p(e, 0.24, 0.43), 0.06); }
  const lamp = (k, [x, y]) => { const z = low(x, y), turned = (m, steps, n = 6) => k.skin(m, steps.map(([r, h]) => round(r, z + h, n, x - x0, -(y - y0))), { base: true }); turned(IRON, [[0.13, -0.1], [0.1, 0.7], [0.05, 0.9], [0.045, 3.6]]); turned(LAMP, [[0.1, 3.6], [0.19, 4.05]]); turned(IRON, [[0.24, 4.05], [0.05, 4.3]]); };
  for (const p of D.lamps.filter(mine)) lamp(s, p); lamp(light, post);
  for (const r of D.beds) { const ring = pairs(r); if (!mine(ring[0])) continue; const c = [0, 1].map((k) => ring.reduce((t, p) => t + p[k], 0) / ring.length); ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; for (const [m, k, h] of [["plain #55703a", 1, 0.2], ["plain #a8415a", 0.75, 0.32]]) { const q = (p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; drape(m, [c, q(a), q(b)], h); } }); }
  return { at, s, light };
}
/** The triangles in the form that the map's packing takes. */
const packed = ({ sets }) => { const out = soup(); for (const [name, l] of sets) { const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16); for (let i = 0; i < l.length; i += 9) { const t = [0, 3, 6].map((j) => l.slice(i + j, i + j + 3)), c = cross(sub(t[1], t[0]), sub(t[2], t[0])), d = hypot(...c); if (!(d > 1e-7)) continue; const n = c.map((v) => v / d); for (const p of t) { out.position.push(...p); out.normal.push(...n); out.uv.push(0, 0); out.color.push(color); } out.kind.push(kind); out.under.push(kind < 10 ? kind : 1); out.picture.push(0); out.flat.push(0); } } return out; };

for (let n = 0; n < PARTS; n++) {
  const id = `planty-${n + 1}`;
  if (process.argv.length > 2 && !process.argv.includes(`${n + 1}`)) continue;
  const { at, s, light } = part(n), { corners, faces } = await lightShape(packed(light));
  const model = { id, name: `Planty Park, part ${n + 1}`, building: "w1221128266", by: "pablo-mano", at, source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: true, partly: true, replaces: [], notes: "Drawn by site/scripts/art/krakow-planty.mjs. Walks, benches, lamps and flower beds stand where OpenStreetMap maps them. The widths of the walks, the shapes of the benches and lamps, and the colors are typical and drawn by eye. The monuments and the water jet are left out. The lawns and trees are the map's own.", corners, faces };
  const scene = read(`${folder}scene.json`), outlines = outlinesOf(scene); if (!outlines.has(model.building)) outlines.set(model.building, []);
  const bad = checkModel(model, `${id}.json`, { center: place.center, reach: scene.reach, outlines }); if (bad.length) throw new Error(bad.join("\n"));
  const { full, small, faces: count, smallFaces } = await packNear(packed(s), await sheetOf([])); writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small);
  saveModel(folder, model); writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, model, place.center)));
  console.log(`${model.name}: ${count} triangles and ${Math.round(full.length / 1024)} KB up close, ${smallFaces} and ${Math.round(small.length / 1024)} KB on a phone.`);
}
