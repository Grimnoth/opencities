// The real ground of three mounds in Warsaw and the ponds beside them: Górka Szczęśliwicka, the Warsaw Uprising Mound and the Moczydło Mound.
// The map's usual heights are evened out over 30 m, so the mounds stood 13 to 30 m too low, and the Uprising Mound 100 m too far south. vistula-ground.mjs also took the long Szczęśliwice pond for the river and sank it 28 m, to the level of the Vistula.
// Run with: node site/scripts/art/warsaw-mounds-ground.mjs, after vistula-ground.mjs. It changes only `hills` in scene.json, and does nothing when the mounds are already there. Heights are the survey office's (GUGiK) open 1 m ground of 2025.
import { readFileSync, writeFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { polandGround, toGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { CENTER, KX, KY, folder } from "./map-kit.mjs";

const { max, min, round, floor, hypot, abs, sqrt } = Math, file = `${folder}scene.json`, scene = JSON.parse(readFileSync(file, "utf8")), { half, across, low, fine } = scene.hills, cell = (2 * half) / (across - 1), N = fine?.across ?? 8, small = cell / N;
const box = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n]];
/** Where the ground is the survey's, in meters east and north of the map's center: each mound with its ponds. Fort Szczęśliwice, the streets and the railway around them keep their ground. */
const AREAS = [box(-3780, -4400, -3320, -3480), box(2760, -3420, 3220, -3060), box(-4230, 150, -3650, 430)], BLEND = 60, ROUGH = 0.45;
const away = (area, [x, y]) => min(...area.map(([a, b], i) => { const [c, d] = area[(i + 1) % area.length], t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return hypot(x - a - (c - a) * t, y - b - (d - b) * t); }));
const within = (p) => AREAS.some((a) => inside(p, a)), share = (p) => { if (within(p)) return 1; const t = max(0, 1 - min(...AREAS.map((a) => away(a, p))) / BLEND); return t * t * (3 - 2 * t); };

const spots = [];
for (const a of AREAS) for (let x = a[0][0] - 100; x <= a[2][0] + 100; x += 50) for (let y = a[0][1] - 100; y <= a[2][1] + 100; y += 50) spots.push([CENTER[1] + x / KX, CENTER[0] + y / KY]);
const survey = await polandGround(spots, 2025, console.log);
/** The survey's height at a spot of the map, evened out over a few meters. */
function truth([x, y], wide) {
  const [e, n] = toGrid([CENTER[1] + x / KX, CENTER[0] + y / KY]);
  let sum = 0, count = 0;
  for (let i = -wide; i <= wide; i++) for (let j = -wide; j <= wide; j++) { const v = survey(e + i, n + j); if (v !== null) { sum += v; count++; } }
  return count ? sum / count : null;
}

let sum = 0, most = 0, moved = 0;
const up = scene.hills.steps.map((s) => (sum += s)), was = up.slice(), spot = (k) => [(k % across) * cell - half, half - floor(k / across) * cell];
// Squares that already have finer ground were made from the same survey, and they stay as they are.
const finer = new Map();
{ let k = 0, v = 0, s = 0; for (const step of fine?.squares ?? []) finer.set((k += step), Array.from({ length: N * N }, () => (v += fine.steps[s++]))); }
const kept = new Set([...finer.keys()].flatMap((k) => [k, k + 1, k + across, k + across + 1]));
for (let k = 0; k < up.length; k++) {
  const p = spot(k), w = kept.has(k) ? 0 : share(p), t = w ? truth(p, 5) : null;
  if (t === null) continue;
  up[k] = round(up[k] + ((t - low) * 10 - up[k]) * w);
  if (w === 1) most = max(most, abs(up[k] - was[k]) / 10);
}
// A second run would blend the edges twice.
if (most < 0.3) console.log("The mounds are already there. Nothing changed.");
else {
  // Squares where two flat triangles miss the real slope get heights 4 m apart, as on the escarpment.
  const real = new Map(), at = (i, j) => { const key = j * (across * N) + i; let v = real.get(key); if (v === undefined) real.set(key, (v = truth([i * small - half, half - j * small], 1))); return v; }, chosen = [];
  for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
    const k = r * across + c, corners = [k, k + 1, k + across, k + across + 1];
    if (finer.has(k) || corners.some((q) => kept.has(q) || !within(spot(q)))) continue;
    let miss = 0, all = true;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const t = at(c * N + i, r * N + j); if (t === null) { all = false; continue; } const u = i / N, v = j / N, [a, b, d, e] = corners.map((q) => up[q] / 10), f = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); miss += (t - low - f) ** 2; }
    if (all && sqrt(miss / (N + 1) ** 2) > ROUGH) chosen.push(k);
  }
  // Corners shared with a finer square are exactly the survey's.
  for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) up[q] = round((at((q % across) * N, floor(q / across) * N) - low) * 10);
  for (const k of chosen) { const c = k % across, r = floor(k / across); finer.set(k, Array.from({ length: N * N }, (_, q) => (q ? round((at(c * N + (q % N), r * N + floor(q / N)) - low) * 10) : up[k]))); }
  let before = 0, square = 0;
  const squares = [], steps = [];
  for (const k of [...finer.keys()].sort((a, b) => a - b)) { squares.push(k - square); square = k; for (const v of finer.get(k)) { steps.push(v - before); before = v; } }
  before = 0;
  for (let k = 0; k < up.length; k++) if (up[k] !== was[k]) moved++;
  scene.hills = { ...scene.hills, steps: up.map((v) => { const s = v - before; before = v; return s; }), fine: { across: N, squares, steps } };
  writeFileSync(file, JSON.stringify(scene));
  console.log(`Moved ${moved} corners of the ground, by up to ${most.toFixed(1)} m. ${chosen.length} more finer squares, ${squares.length} in all.`);
}
