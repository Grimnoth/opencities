// The real ground of Paris, from the national laser scan (IGN, LiDAR HD), and finer along the quays of the Seine.
// The world's heights count roofs as ground: Paris lay 8 m too high on average, and the quays rose and fell by up to 12 m between the houses and the river.
// Run with: node site/scripts/art/seine-ground.mjs --extract .cache/Paris.osm.pbf, a map file from BBBike. Without --extract it asks the free map service. It changes only `hills` and the height of what stands on the ground in scene.json. Then run `npm run roads` and `npm run trains`, because their heights follow the ground. Run it again after `npm run new`, which has the same ground without the finer squares.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { franceGround, franceSurface } from "../../../packages/opencities/src/builder/france.mjs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { hillsFor } from "../../../packages/opencities/src/builder/ground.mjs";
import { widthOf } from "../../../packages/opencities/src/builder/roads.mjs";
import { readStreets, roadsIn } from "../../../packages/opencities/src/builder/streets.mjs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";

const { max, min, round, hypot, floor, ceil } = Math;
const folder = new URL("../../../places/fr/paris/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8")), scene = read("scene.json"), place = read("place.json"), { center } = place;
const { half } = scene.hills, STEP = 32, N = 8, across = round((2 * half) / STEP) + 1, cell = (2 * half) / (across - 1), small = cell / N, p = project(center);
/** How far from the river the ground may be finer, how far beside a street it still counts, and how much the wide squares may miss the scan by there, in meters. Then how far behind a bridge the street is put right. Every finer square costs 128 triangles, so a yard or a roof that nobody drives over doesn't get one. */
const BESIDE = 190, EDGE = 3, ROUGH = 1, BEHIND = 16;

const where = (x, y) => p.from([x * 2, y * 2]), a = where(-half - 20, -half - 20), b = where(half + 20, half + 20);
const survey = await franceGround([a.lat, a.lon, b.lat, b.lon], console.log);
const { hills } = await hillsFor(center, half, STEP, { known: survey, say: console.log });
const up = []; hills.steps.reduce((s, v, i) => (up[i] = s + v), 0);

const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2]), span = (r, i) => max(...r.map((q) => q[i])) - min(...r.map((q) => q[i]));
/** The river is the only water here that is long and wide. The canals are neither. */
const river = scene.water.map(pairs).filter((r) => hypot(span(r, 0), span(r, 1)) > 700 && ring(r) > 60000);
function ring(r) { return Math.abs(r.reduce((s, [x, y], i) => { const [c, d] = r[(i + 1) % r.length]; return s + x * d - c * y; }, 0)) / 2; }
const beside = (q) => river.some((r) => { if (inside(q, r)) return true; for (let i = 0; i < r.length; i++) { const [x, y] = r[i], [c, d] = r[(i + 1) % r.length], t = max(0, min(1, ((q[0] - x) * (c - x) + (q[1] - y) * (d - y)) / ((c - x) ** 2 + (d - y) ** 2 || 1))); if (hypot(x + (c - x) * t - q[0], y + (d - y) * t - q[1]) < BESIDE) return true; } return false; });

// A single spot in a deep yard or a building pit, unlike a railway cutting, would pull the streets around it down with it.
const pits = up.map((v, k) => { const c = k % across, r = floor(k / across); if (!c || !r || c === across - 1 || r === across - 1 || beside([c * cell - half, half - r * cell])) return null; const near = [-1, 0, 1].flatMap((j) => [-1, 0, 1].filter((i) => i || j).map((i) => up[k + j * across + i])).sort((a, b) => a - b); return near[1] - v > 25 ? round((near[3] + near[4]) / 2) : null; });
pits.forEach((v, k) => { if (v !== null) up[k] = v; });
const zero = min(...up);
up.forEach((v, k) => { up[k] = v - zero; });
const low = round(hills.low * 10 + zero) / 10;

// Every corner of a smaller square that lies on a street, or just beside it.
const street = new Set();
for (const [w, ...f] of scene.roads) { const l = pairs(f), wide = w / 2 + EDGE; for (let k = 0; k + 1 < l.length; k++) { const [x, y] = l[k], [c, d] = l[k + 1], n = ceil(hypot(c - x, d - y) / 2) || 1; for (let t = 0; t <= n; t++) { const X = x + ((c - x) * t) / n, Y = y + ((d - y) * t) / n; for (let j = ceil((half - Y - wide) / small); j <= (half - Y + wide) / small; j++) for (let i = ceil((X - wide + half) / small); i <= (X + wide + half) / small; i++) if (hypot(i * small - half - X, half - j * small - Y) <= wide) street.add(j * across * N + i); } } }
// The scan takes bridges away, and part of the street behind each one with them. There the street keeps the height the road has where the bridge starts.
const extract = process.argv.indexOf("--extract"), { found: streets } = await readStreets(folder, place, extract > 0 ? roadsIn(process.argv[extract + 1]) : undefined);
const surface = await franceSurface([a.lat, a.lon, b.lat, b.lon], console.log), isBridge = (w) => Boolean(w.tags.bridge) && w.tags.bridge !== "no", from = new Map(), raised = new Map();
for (const w of streets) if (!isBridge(w) && !w.tags.tunnel && !(Number(w.tags.layer) < 0)) for (const k of [0, w.nodes.length - 1]) from.set(w.nodes[k], [...(from.get(w.nodes[k]) ?? []), k ? { ...w, geometry: [...w.geometry].reverse() } : w]);
const spot = (q) => p.to(q).map((v) => v / 2), over = (x, y) => { const q = where(x, y), v = surface(q.lat, q.lon); return v === undefined ? null : (v - low) * 10; };
for (const w of streets.filter(isBridge)) for (const line of [w.geometry, [...w.geometry].reverse()]) {
  const node = w.nodes[line[0] === w.geometry[0] ? 0 : w.nodes.length - 1], behind = from.get(node), [x, y] = spot(line[0]), [c, d] = spot(line[1]), far = hypot(c - x, d - y) || 1;
  if (!behind || !beside([x, y])) continue;
  // A tree over the bridge's end is higher than its road a little farther on.
  const here = over(x, y), on = over(x + ((c - x) / far) * min(12, far), y + ((d - y) / far) * min(12, far));
  if (here === null || on === null) continue;
  const up = round(min(here, on + 7));
  for (const s of behind) {
    let left = BEHIND;
    for (let i = 0; i + 1 < s.geometry.length && left > 0; i++) {
      const [e, f] = spot(s.geometry[i]), [g, h] = spot(s.geometry[i + 1]), long = hypot(g - e, h - f) || 1, n = ceil(min(long, left) / 2), wide = widthOf(s.tags) / 2 + small;
      for (let t = 0; t <= n; t++) { const X = e + ((g - e) * min(long, left) * t) / n / long, Y = f + ((h - f) * min(long, left) * t) / n / long; for (let j = ceil((half - Y - wide) / small); j <= (half - Y + wide) / small; j++) for (let i = ceil((X - wide + half) / small); i <= (X + wide + half) / small; i++) if (hypot(i * small - half - X, half - j * small - Y) <= wide) { const key = j * across * N + i; raised.set(key, max(up, raised.get(key) ?? 0)); } }
      left -= long;
    }
  }
}
const at = (i, j) => { const q = where(i * small - half, half - j * small), v = survey(q.lat, q.lon); return v === undefined ? null : max(round((v - low) * 10), raised.get(j * across * N + i) ?? 0); };
for (const key of raised.keys()) { const i = key % (across * N), j = floor(key / (across * N)), k = floor(j / N) * across + floor(i / N); if (!(i % N) && !(j % N)) up[k] = at(i, j); }
const chosen = up.map((_, k) => k).filter((k) => {
  const c = k % across, r = floor(k / across);
  if (c === across - 1 || r === across - 1 || !beside([(c + 0.5) * cell - half, half - (r + 0.5) * cell])) return false;
  let miss = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const v = at(c * N + i, r * N + j);
    if (v === null) return false;
    if (!street.has((r * N + j) * across * N + c * N + i)) continue;
    const u = i / N, w = j / N, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
    miss = max(miss, Math.abs(v - (u + w <= 1 ? a + (b - a) * u + (d - a) * w : e + (d - e) * (1 - u) + (b - e) * (1 - w))));
  }
  return miss / 10 > ROUGH;
});
const squares = [], steps = [];
let before = 0, last = 0;
for (const k of chosen) { squares.push(k - last); last = k; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = i || j ? at((k % across) * N + i, floor(k / across) * N + j) : up[k]; steps.push(v - before); before = v; } }
scene.hills = { ...hills, low, steps: up.map((v, k) => v - (k ? up[k - 1] : 0)), fine: { across: N, squares, steps } };
finerOf(scene.hills, up);
// Every model stands on the new ground.
writeFileSync(`${folder}scene.json`, JSON.stringify(readdirSync(`${folder}models`).filter((f) => f.endsWith(".json")).reduce((s, f) => addToScene(s, read(`models/${f}`), center), scene)));
console.log(`${chosen.length} finer squares, and ${pits.filter((v) => v !== null).length} pits filled. The lowest ground is ${low} m above the sea.`);
