// Gives the small houses of San Antonio plain rectangles where they stand far from the temple and from downtown. Anything with a name keeps its own outline. They keep their spot, direction, size, height and roof.
// The map holds about 120,000 buildings, and every corner of an outline takes graphics memory. Without this it goes over the limit. Run it last but for the floors, after `npm run measure`.
//   node site/scripts/art/san-antonio-houses.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const NEAR = 2500, SMALL = 700, folder = new URL("../../../places/us/san-antonio/", import.meta.url), file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8")), place = JSON.parse(readFileSync(new URL("place.json", folder), "utf8")), { abs, hypot, max, min, round, sqrt } = Math;
const facts = JSON.parse(readFileSync(new URL("facts.json", folder), "utf8"));
const { to } = project(place.center), eyes = Object.values(place.photoSpots).map(([lat, lon]) => to({ lat, lon })), area = (r) => abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0)) / 2;
/** The smallest rectangle around an outline whose long side runs along one of its walls, drawn in to the outline's own area. */
function plain(ring) {
  let best = null; for (let i = 0; i < ring.length; i++) { const [a, b] = [ring[i], ring[(i + 1) % ring.length]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = ring.map(([x, y]) => x * u[0] + y * u[1]), t = ring.map(([x, y]) => y * u[0] - x * u[1]), box = [min(...s), max(...s), min(...t), max(...t)], size = (box[1] - box[0]) * (box[3] - box[2]); if (!best || size < best.size) best = { u, box, size }; }
  if (!best) return null; const { u, box: [s0, s1, t0, t1], size } = best, q = sqrt(area(ring) / size), [cs, ct, hs, ht] = [(s0 + s1) / 2, (t0 + t1) / 2, ((s1 - s0) / 2) * q, ((t1 - t0) / 2) * q], turn = area(ring) && ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0) < 0 ? -1 : 1;
  const r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [s, t] = [cs + i * hs, ct + j * ht]; return [round(s * u[0] - t * u[1]), round(s * u[1] + t * u[0])]; }); return turn < 0 ? r.reverse() : r;
}
let many = 0, before = 0, after = 0;
scene.buildings = scene.buildings.map((b) => {
  const [id, height, ...f] = b, ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i], f[i + 1]]); before += ring.length;
  if ((id && (facts[id]?.name || area(ring) / 4 > SMALL)) || ring.length < 5 || eyes.some(([x, y]) => hypot(ring[0][0] - x, ring[0][1] - y) < NEAR * 2)) { after += ring.length; return b; }
  const r = plain(ring); if (!r || area(r) < 40) { after += ring.length; return b; } many++; after += 4; return [id, height, ...r.flat()];
});
writeFileSync(file, JSON.stringify(scene)); console.log(`${many} houses of ${scene.buildings.length} have plain outlines: ${before} corners became ${after}.`);
