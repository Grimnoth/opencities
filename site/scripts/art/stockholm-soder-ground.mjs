// The real ground of Södermalm, from Lantmäteriet's open 1 m heights: the cliffs along its north shore, which had been long ramps, and Slussen as it was rebuilt, whose levels are on OpenStreetMap and in photos.
// Run with: node site/scripts/art/stockholm-soder-ground.mjs. It changes only `hills` and the water at Slussen in scene.json. To do it again, add --from with a scene.json that still has the usual heights.
// Afterwards, draw Slussen again, and then run npm run roads and npm run trains.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { swedenGround } from "../../../packages/opencities/src/builder/sweden.mjs";
import { away, EAST_SHORE, EAST_WATER, EDGE, fromEnd, HOUSE, inside, LAKE, LANDING, LOWER, ALLEY, METRO, NORTH_SIDE, QUAY, quayHeight, QUAY_SIDE, QUAYS, RAMPS, SEA, SHORE_UNDER, UNDER, UPPER, WATER_SQUARE, WEST_WATER, WEST_WET, WET } from "./stockholm-slussen-plan.mjs";

const { round, floor, sqrt, min } = Math, folder = fileURLToPath(new URL("../../../places/se/stockholm/", import.meta.url)), json = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const scene = json("scene.json"), { center } = json("place.json"), { from } = project(center), again = process.argv.indexOf("--from"), old = again < 0 ? scene : JSON.parse(readFileSync(process.argv[again + 1], "utf8"));
if (old.hills.fine) throw new Error("This ground is already the survey's. Add --from with an older scene.json.");
const { half, across, low } = old.hills, cell = (2 * half) / (across - 1), N = 8, small = cell / N, ROUGH = 0.8;
/** The north shore of Södermalm, from Högalid to Danvikstull, in meters from the map's center. */
const SHORE = [[-2300, -560], [-1500, -480], [-900, -520], [-300, -540], [-60, -500], [60, -440], [240, -440], [420, -640], [1400, -900], [1700, -1040], [1700, -1300], [900, -1180], [400, -1010], [120, -960], [-300, -900], [-1200, -900], [-2300, -1050]];
const spot = ([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; }, [s, w] = spot([-2350, -1350]), [n, e] = spot([1750, -420]);
const survey = await swedenGround([s, w, n, e], console.log);

/** The bridge lands beside this corner of the edge, where the ground stays up. */
const FOOT = EDGE.findIndex(([x]) => x === 72);
/** The upper square. The scan saw it while it was being rebuilt, so holes and heaps are left out and the rest is evened out. */
export const upper = ([x, y]) => { for (const r of [12, 24, 40, 70]) { const l = []; for (let i = -r; i <= r; i += 3) for (let j = -r; j <= r; j += 3) if (i * i + j * j <= r * r) { const v = survey(...spot([x + i, y + j])); if (v > 12.3 && v < 17.5) l.push(v); } if (l.length > 12) return l.sort((a, b) => a - b)[l.length >> 1]; } return 13; };
/** The height above the sea at a spot, or null where the survey has none. */
/** How far out from the quays the old shoreline can lie, in meters. */
const OUT = 15;
/** On which side of a quay's edge its water lies. */
const side = ([a, b], ring) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return inside([(a[0] + b[0]) / 2 + n[0], (a[1] + b[1]) / 2 + n[1]], ring) ? -1 : 1; };
/** Open water right outside a quay, beside its edge and not past its ends. */
const beside = ({ edge, ring }, p) => !inside(p, ring) && edge.slice(1).some((b, i) => { const a = edge[i], d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l; return t > 0 && t < 1 && ((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) * side(edge, ring) > 0 && Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t) < OUT + 6; });
function truth(p) {
  const [x] = p, water = away(WATER_SQUARE, p), wet = inside(p, WATER_SQUARE);
  // Under the bridge's north end the ground stays below the road, and in front of it the street is as high as the road.
  const [past, out] = fromEnd(p); if (past > -21 && past < 0 && Math.abs(out) < 23.5) return past > -4.5 ? 4.9 : past > -15 ? 4.2 : LAKE; if (past >= 0 && past < 4 && out > -23.5 && out < 10) return 4.95 - past * 0.05;
  // The mouths of two tunnels: the metro's under the square, and the road's under Mariaberget.
  if (inside(p, METRO)) return QUAY - UNDER;
  if (inside(p, RAMPS)) return 2.6; if (inside(p, ALLEY)) return 14.3; if (inside(p, HOUSE)) return 3.3;
  if (inside(p, LANDING)) return upper(p) - UNDER;
  if (inside(p, EAST_WATER)) return SEA;
  if (inside(p, WEST_WATER)) return LAKE;
  if (wet || (water < 4.6 && away(NORTH_SIDE, p, false) > water + 0.01)) return away(EAST_SHORE, p, false) < 4.6 ? SEA : LAKE;
  if (inside(p, UPPER) && min(away(EDGE.slice(0, FOOT + 1), p, false), away(EDGE.slice(FOOT + 2), p, false)) > 5.8) return upper(p) - UNDER;
  // The ground stays low until it is well under the paving, or it would show in front of the walls.
  if (inside(p, QUAY_SIDE)) return QUAY - UNDER;
  if (inside(p, UPPER)) return p[1] > -655 || x < 60 ? QUAY - UNDER : 2.3;
  if (inside(p, LOWER)) return 2.3;
  // Beside the water the ground drops under the quay's edge.
  for (const q of QUAYS) { const d = away(q.edge, p, false); if (inside(p, q.ring)) return d < 4.6 ? (q.name === "Kornhamn" ? LAKE : SEA) : quayHeight(q, p) - UNDER; }
  for (const q of QUAYS) if (beside(q, p)) return q.name === "Kornhamn" ? LAKE : SEA;
  return survey(...spot(p));
}
const seen = new Map(), at = (i, j) => { const k = j * across * N + i; if (!seen.has(k)) seen.set(k, truth([i * small - half, half - j * small])); return seen.get(k); };
let sum = 0;
const up = old.hills.steps.map((v) => (sum += v)), chosen = [];
for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
  const mid = [(c + 0.5) * cell - half, half - (r + 0.5) * cell], slussen = away(UPPER, mid) < 24 || away(WATER_SQUARE, mid) < 24 || inside(mid, UPPER) || inside(mid, WATER_SQUARE) || inside(mid, WEST_WATER) || QUAYS.some((q) => inside(mid, q.ring) || away(q.ring, mid) < 24);
  if (!slussen && !inside(mid, SHORE)) continue;
  const k = r * across + c, [a, b, d, g] = [k, k + 1, k + across, k + across + 1].map((q) => up[q] / 10 + low); let miss = 0, all = true;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const t = at(c * N + i, r * N + j); if (t === null) { all = false; continue; } const u = i / N, v = j / N, flat = u + v <= 1 ? a + (b - a) * u + (d - a) * v : g + (d - g) * (1 - u) + (b - g) * (1 - v); miss += (t - flat) ** 2; }
  if (all && (slussen || sqrt(miss / (N + 1) ** 2) > ROUGH)) chosen.push(k);
}
for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) up[q] = round((at((q % across) * N, floor(q / across) * N) - low) * 10);
const squares = [], steps = []; let square = 0, before = 0;
for (const k of chosen) { squares.push(k - square); square = k; const c = k % across, r = floor(k / across); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = round((at(c * N + i, r * N + j) - low) * 10); steps.push(v - before); before = v; } }
before = 0;
scene.hills = { ...old.hills, steps: up.map((v) => { const d = v - before; before = v; return d; }), fine: { across: N, squares, steps } };
// The walkways stand over the water, so the map's three openings become one sheet of water below them. The model draws the edges.
const near = (r) => { for (let i = 0; i < r.length; i += 2) if (!inside([r[i] / 2, r[i + 1] / 2], WET)) return false; return true; }, wide = ({ edge, ring }) => { const mid = ring.reduce((t, p) => [t[0] + p[0] / ring.length, t[1] + p[1] / ring.length], [0, 0]); return [...edge.map((p, i) => { const [a, b] = [edge[Math.max(0, i - 1)], edge[Math.min(edge.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [((b[1] - a[1]) / l) * OUT, (-(b[0] - a[0]) / l) * OUT], q = [p[0] + out[0], p[1] + out[1]]; return inside([p[0] + out[0] / OUT, p[1] + out[1] / OUT], ring) ? [p[0] - out[0], p[1] - out[1]] : q; }), ...[...edge].reverse().map((p) => { let best = p; for (let g = 0; g < 32; g++) { const q = [p[0] + 5 * Math.cos(g / 5.1), p[1] + 5 * Math.sin(g / 5.1)]; if (inside(q, ring) && (best === p || away(edge, q, false) > away(edge, best, false))) best = q; } return best === p ? [p[0] + (mid[0] - p[0]) * 0.05, p[1] + (mid[1] - p[1]) * 0.05] : best; })]; };
scene.water = [...old.water.filter((r) => !near(r)), ...[WET, WEST_WET, ...QUAYS.filter((q) => q.name === "Kornhamn").map(wide)].map((l) => l.flatMap((p) => p.map((v) => round(v * 2))))];
// The land ends under the paving instead of at its edge, where its sandy rim showed.
{ const close = (r, [x, y]) => { let best = -1, least = 1; for (let i = 0; i < r.length; i += 2) { const d = Math.hypot(r[i] / 2 - x, r[i + 1] / 2 - y); if (d < least) [best, least] = [i, d]; } return best; };
  scene.land = old.land.map((r) => { const a = close(r, [1340, -1033.5]), b = close(r, [239, -389]); return a < 0 || b < 0 ? r : [...r.slice(0, a + 2), ...SHORE_UNDER.flat().map((v) => round(v * 2)), ...r.slice(b)]; }); if (scene.land.every((r, i) => r === old.land[i])) throw new Error("The shore at Slussen has changed on the map. Look at SHORE_UNDER again."); }
writeFileSync(`${folder}scene.json`, JSON.stringify(readdirSync(`${folder}models`).filter((f) => f.endsWith(".json")).reduce((t, f) => addToScene(t, json(`models/${f}`), center), scene)));
console.log(`${chosen.length} finer squares, ${round(JSON.stringify(scene.hills.fine).length / 1024)} KB.`);
