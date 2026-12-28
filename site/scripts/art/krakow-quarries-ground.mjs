// The real ground of Kraków's old quarries: Zakrzówek with its cliffs and lake, Liban quarry and the Płaszów camp's site beside them, and Bednarski Park.
// The map's ground has a corner only every 32 m. Every corner is right, but a cliff between two corners became one slant, up to 26 m off.
// Run with: node site/scripts/art/krakow-quarries-ground.mjs. It only adds `fine` to `hills` in scene.json, and does nothing when the finer ground is already there. Heights are the survey office's (GUGiK) open 1 m ground of 2025.
import { readFileSync, writeFileSync } from "node:fs";
import { polandGround, toGrid } from "../../../packages/opencities/src/builder/poland.mjs";

const { cos, PI, round, floor, sqrt, abs, max } = Math, folder = new URL("../../../places/pl/krakow/", import.meta.url).pathname, file = `${folder}scene.json`;
const scene = JSON.parse(readFileSync(file, "utf8")), { center: CENTER } = JSON.parse(readFileSync(`${folder}place.json`, "utf8")), KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
const { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), N = scene.hills.fine?.across ?? 8, small = cell / N;
/** Where squares may get finer ground, as [south, west, north, east]. Streets and railways around them keep their ground. */
const AREAS = [
  [50.0329, 19.9070, 50.0412, 19.9176], // Zakrzówek
  [50.0333, 19.9538, 50.0400, 19.9662], // Liban quarry, Krakus Mound and the site of the Płaszów camp
  [50.0422, 19.9536, 50.0441, 19.9600], // Bednarski Park
];
/** Krakus Mound has a model of its own (krakus-mound.mjs), whose edge follows the ground with a corner every 32 m. So the squares under it keep that ground. */
const MOUND = JSON.parse(readFileSync(`${folder}place.json`, "utf8")).pits.find((p) => p.name === "Krakus Mound").edge.map(([lat, lon]) => [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY]);
const [WEST, EAST, SOUTH, NORTH] = [0, 1].flatMap((i) => { const v = MOUND.map((p) => p[i]); return [Math.min(...v) - 2, max(...v) + 2]; }), underMound = (c, r) => c * cell - half < EAST && (c + 1) * cell - half > WEST && half - r * cell > SOUTH && half - (r + 1) * cell < NORTH;
/** A square gets finer ground when its two flat triangles miss the survey by more than this on average, in meters. */
const ROUGH = 0.6;
// The areas are far smaller than a sheet of the survey, so their corners name every sheet they touch.
const spots = AREAS.flatMap(([s, w, n, e]) => [[w, s], [e, s], [w, n], [e, n]]);
const survey = await polandGround(spots, 2025, console.log);
/** The survey's height at a spot of the map, evened out over 3 m. */
function truth(x, y) {
  const [e, n] = toGrid([CENTER[1] + x / KX, CENTER[0] + y / KY]);
  let sum = 0, count = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const v = survey(e + i, n + j); if (v !== null) { sum += v; count++; } }
  return count ? sum / count : null;
}
const within = (x, y) => { const lat = CENTER[0] + y / KY, lon = CENTER[1] + x / KX; return AREAS.some(([s, w, n, e]) => lat >= s && lat <= n && lon >= w && lon <= e); };

let sum = 0;
const up = scene.hills.steps.map((s) => (sum += s)), finer = new Map();
{ let k = 0, v = 0, s = 0; for (const step of scene.hills.fine?.squares ?? []) finer.set((k += step), Array.from({ length: N * N }, () => (v += scene.hills.fine.steps[s++]))); }
const real = new Map(), at = (i, j) => { const key = j * (across * N) + i; let v = real.get(key); if (v === undefined) real.set(key, (v = truth(i * small - half, half - j * small))); return v; }, chosen = [];
let most = 0;
for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
  const k = r * across + c;
  if (finer.has(k) || underMound(c, r) || ![[c, r], [c + 1, r], [c, r + 1], [c + 1, r + 1]].every(([i, j]) => within(i * cell - half, half - j * cell))) continue;
  const [a, b, d, e] = [k, k + 1, k + across, k + across + 1].map((q) => up[q] / 10);
  let miss = 0, all = true, far = 0;
  for (let j = 0; j <= N && all; j++) for (let i = 0; i <= N; i++) {
    const t = at(c * N + i, r * N + j);
    if (t === null) { all = false; break; }
    const u = i / N, v = j / N, f = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
    miss += (t - low - f) ** 2; far = max(far, abs(t - low - f));
  }
  if (all && sqrt(miss / (N + 1) ** 2) > ROUGH) { chosen.push(k); most = max(most, far); }
}
if (!chosen.length) console.log("The finer ground is already there. Nothing changed.");
else {
  // The corners every 32 m stay as they are, so the squares around keep their ground.
  for (const k of chosen) { const c = k % across, r = floor(k / across); finer.set(k, Array.from({ length: N * N }, (_, q) => (q ? round((at(c * N + (q % N), r * N + floor(q / N)) - low) * 10) : up[k]))); }
  let before = 0, square = 0;
  const squares = [], steps = [];
  for (const k of [...finer.keys()].sort((a, b) => a - b)) { squares.push(k - square); square = k; for (const v of finer.get(k)) { steps.push(v - before); before = v; } }
  scene.hills = { ...scene.hills, fine: { across: N, squares, steps } };
  writeFileSync(file, JSON.stringify(scene));
  console.log(`${chosen.length} squares have finer ground now, ${squares.length} in all. The old ground missed the survey by up to ${most.toFixed(1)} m there.`);
}
