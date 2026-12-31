// The two buildings beside the Freiberg Temple, as simple shapes: the guest house along its west side and the chapel behind its garden. White walls, slate roofs and plain windows.
// Walls and roofs are the 3D building models LoD2 of Saxony's survey office (GeoSN, Datenlizenz Deutschland Attribution 2.0). Colors follow a photo by Jörg Blobelt on Wikimedia Commons (CC BY-SA 4.0), listed in SOURCES.md. How many windows there are, and where, is typical.
//   node site/scripts/art/freiberg-temple-annex.mjs OUT.glb guest|chapel
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { kit } from "./temple-kit.mjs";
import { outward } from "./south-jordan-parts.mjs";

const [out, which] = process.argv.slice(2), { abs, hypot, max, min, round } = Math, all = JSON.parse(readFileSync(new URL("freiberg-temple-annex.json", import.meta.url), "utf8"))[which];
if (!out || !all) throw new Error("Say where to save it and which one: node site/scripts/art/freiberg-temple-annex.mjs OUT.glb guest|chapel");
const k = outward(kit()), WALL = "paint #ebe9e3", BASE = "stone #a9a8a3", ROOF = "slate #4b525b", EDGE = "slate #63696f", GLASS = "glass #46565f", FRAME = "paint #f4f3ef", low = min(...all.walls.flat().map((q) => q[2]));
for (const r of all.roofs) {
  const turn = r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0), q = turn < 0 ? [...r].reverse() : r;
  for (const t of ShapeUtils.triangulateShape(q.map((c) => new Vector2(c[0], c[1])), [])) { const [a, b, c] = t.map((i) => q[i]), n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); k.tri(ROOF, ...(n >= 0 ? [a, b, c] : [a, c, b])); }
  // A slate edge all around, which hangs a little lower along the gutters.
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > 1.2) k.bar(EDGE, [a[0], a[1], a[2] - 0.12], [b[0], b[1], b[2] - 0.12], 0.42, 0.36); });
}
for (const r of all.walls) {
  // Along the wall, from its left end as someone outside sees it.
  let far = [r[0], r[1], 0]; for (const a of r) for (const b of r) { const l = hypot(b[0] - a[0], b[1] - a[1]); if (l > far[2]) far = [a, b, l]; }
  const n = [0, 0]; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); });
  let [a, b, long] = far; if (long < 0.3) continue; if (((b[1] - a[1]) * n[0] - (b[0] - a[0]) * n[1]) < 0) [a, b] = [b, a];
  const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], flat = r.map((q) => new Vector2((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1], q[2])), w = k.wall(WALL, a, b, low - 3, 0), foot = min(...flat.map((q) => q.y));
  for (const t of ShapeUtils.triangulateShape(flat, [])) { const [p, q, s] = t.map((i) => flat[i]), turn = (q.x - p.x) * (s.y - p.y) - (q.y - p.y) * (s.x - p.x); k.tri(WALL, ...(turn > 0 ? [p, q, s] : [p, s, q]).map((c) => w.p(c.x, c.y))); }
  if (foot > low + 1.5) continue;
  w.block(BASE, 0, long, foot - 3, foot + 0.35, 0.04, { back: 0 });
  // The wall's height at a spot, and the windows that fit under it.
  const top = (u) => { let best = 0; flat.forEach((p, i) => { const q = flat[(i + 1) % flat.length]; if ((p.x - u) * (q.x - u) <= 0 && abs(q.x - p.x) > 0.01) best = max(best, p.y + ((q.y - p.y) * (u - p.x)) / (q.x - p.x)); }); return best; };
  const many = round(long / 3.4); if (long < 2.6) continue;
  for (let j = 0; j < max(1, many); j++) { const u = ((j + 0.5) * long) / max(1, many); for (const z of [1.15, 4.1]) { const h = min(top(u - 0.8), top(u + 0.8)) - foot; if (h < z + 2.1) continue; w.block(FRAME, u - 0.72, u + 0.72, foot + z - 0.08, foot + z + 1.42, 0.03, { back: 0 }); w.block(GLASS, u - 0.62, u - 0.04, foot + z, foot + z + 1.32, 0.045, { back: 0 }); w.block(GLASS, u + 0.04, u + 0.62, foot + z, foot + z + 1.32, 0.045, { back: 0 }); } }
}
k.save(out, { crease: 12 });
