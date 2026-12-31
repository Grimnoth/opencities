// The hill of the Manti Utah Temple, fine enough for its terraces and stone walls. The map's usual grid has a height every 32 m, which turns the hill into a soft bump and lets it cut through the temple.
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-hill.mjs [the place's folder]
// It changes `hills` in the place's scene.json and puts the models there back on the new ground. "npm run new" and "npm run measure" take the fine ground away, so run it again after those, before the temple's models.
// The heights are in ephraim-and-manti-hill.json, from the USGS 3D Elevation Program's 2018 laser scan (public domain). Behind the top of a wall the ground stays low for 3 m, so it can't stick out through the stones, and the grounds' model covers that strip.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";

const { cos, floor, hypot, max, min, PI, round } = Math, N = 16;
export const SURVEY = JSON.parse(readFileSync(new URL("ephraim-and-manti-hill.json", import.meta.url), "utf8")), [LAT, LON] = SURVEY.at;
/** The stone walls that hold the hill, as [east, north, top] in meters from the map's spot for the temple and over the drive. The hill lies to the left of each line. */
export const SOUTH_WALL = [[39.5, -65, 7.2], [43.5, -67.3, 7.2], [47.5, -70, 7.1], [51.5, -72.2, 7.1], [54.5, -70.8, 7.3], [57, -66.5, 7.6]].reverse().concat([[35.8, -63.2, 7.5], [33.6, -61, 8.2], [32.6, -58, 9.3], [32.5, -55, 10], [32.6, -52, 10.3], [32.7, -48, 11], [32.8, -44, 11.9], [32.9, -40, 12.7], [32.9, -36.7, 13]]).reverse();
export const NORTH_WALL = [[28.7, -13.5, 12.3], [29.6, -4, 11.3], [30.4, 1, 10.5], [31.6, 6, 9.5], [32.6, 12, 8.8], [33.6, 18, 8.1], [34.8, 24.4, 7.6], [36.3, 28, 7.3], [37.8, 32, 7.2], [39.6, 38, 7], [41.6, 44, 6.6], [43.2, 50, 6.2], [45.5, 56, 5.8], [47.7, 62, 5.5], [50.2, 68.9, 5], [53.3, 76, 4.4], [56.5, 84, 3.8], [59.9, 93, 3.1], [63.3, 102, 2.4]].reverse();
/** What stands on the hill, with the floor under it, which nobody sees. */
const UNDER = [[[[-20.5, -34], [-14, -39.5], [27.4, -39.5], [27.4, -13.5], [-14, -13.5], [-20.5, -18]], 0], [[[-1.5, -14], [29, -14], [31, 4], [33.4, 18], [34.4, 24], [18.8, 24], [18.8, 33.5], [15.8, 35.5], [9, 35.5], [5.3, 33.5], [5.3, 18], [-1.5, 18]], -2.2], [[[27.4, -37], [32.6, -37], [32.6, -58], [31, -58.5], [27.8, -57]], -0.4]];

const survey = (x, y) => { const { x0, y0, step, wide, heights } = SURVEY, u = (x - x0) / step, v = (y - y0) / step, i = floor(u), j = floor(v), a = u - i, b = v - j; if (i < 0 || j < 0 || i + 1 >= wide || (j + 2) * wide > heights.length) return null; const h = (p, q) => heights[(j + q) * wide + i + p] / 10; return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };
/** The nearest spot of a wall: how far behind it a spot lies (negative in front), the wall's top there and its direction. */
export function behind(wall, [x, y]) {
  let best = null;
  for (let i = 0; i + 1 < wall.length; i++) { const [a, b, s] = wall[i], [c, d, t] = wall[i + 1], L = hypot(c - a, d - b), q = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L / L)), p = [a + (c - a) * q, b + (d - b) * q], far = hypot(x - p[0], y - p[1]), side = (c - a) * (y - b) - (d - b) * (x - a) > 0 ? 1 : -1; if (!best || far < best.far) best = { far, by: far * side, top: s + (t - s) * q, spot: p, front: [(d - b) / L, -(c - a) / L] }; }
  return best;
}
/** The ground over the drive's level at a spot, or null outside the survey. */
export function level(x, y) {
  for (const [ring, z] of UNDER) if (inside([x, y], ring)) return z;
  for (const wall of [SOUTH_WALL, NORTH_WALL]) { const w = behind(wall, [x, y]); if (w.by > -4.5 && w.by < 3 && w.far < Math.max(3.01, -w.by + 0.01)) { const p = [w.spot[0] + w.front[0] * 5.5, w.spot[1] + w.front[1] * 5.5]; for (const [ring, z] of UNDER) if (inside(p, ring)) return z; return survey(...p); } }
  return survey(x, y);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const PLACE = process.argv[2] ?? fileURLToPath(new URL("../../../places/us/ephraim-and-manti/", import.meta.url)), file = join(PLACE, "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(join(PLACE, "place.json"), "utf8"));
  const { half, across, low = 0, steps } = scene.hills, cell = (2 * half) / (across - 1), small = cell / N, wide = 111320 * cos((center[0] * PI) / 180), k = cos((LAT * PI) / 180) / cos((center[0] * PI) / 180), dx = (LON - center[1]) * wide, dy = (LAT - center[0]) * 111320;
  let sum = 0; const up = steps.map((s) => (sum += s) / 10 + low), local = ([x, y]) => [(x - dx) / k, y - dy];
  // The usual grid may count from another level than the survey. The flat town around the hill says how far apart they are.
  const [X0, X1] = [SURVEY.x0, SURVEY.x0 + (SURVEY.wide - 1) * SURVEY.step], [Y0, Y1] = [SURVEY.y0, SURVEY.y0 + (SURVEY.heights.length / SURVEY.wide - 1) * SURVEY.step], node = (n) => local([(n % across) * cell - half, half - floor(n / across) * cell]), gaps = [];
  up.forEach((v, n) => { const [x, y] = node(n); if (x < X0 + 5 || x > X1 - 5 || y < Y0 + 5 || y > Y1 - 5) return; const s = survey(x, y), t = survey(x + 4, y + 4); if (Math.abs(s - t) < 0.6) gaps.push(v - s); });
  const zero = gaps.sort((a, b) => a - b)[gaps.length >> 1], edge = (x, y) => max(0, min(1, min(x - X0, X1 - x, y - Y0, Y1 - y) / 24));
  /** The survey in the middle, the usual ground at the edges, and a smooth change between them. */
  const usual = up.slice(), coarse = (X, Y) => { const c = max(0, min(across - 1.001, (X + half) / cell)), r = max(0, min(across - 1.001, (half - Y) / cell)), i = floor(c), j = floor(r), u = c - i, v = r - j, q = j * across + i, [a, b, d, e] = [usual[q], usual[q + 1], usual[q + across], usual[q + across + 1]]; return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
  const at = (i, j) => { const X = i * small - half, Y = half - j * small, [x, y] = local([X, Y]), t = edge(x, y), s = t ? level(x, y) : null; return s === null ? coarse(X, Y) : (s + zero) * t + coarse(X, Y) * (1 - t); };
  const chosen = []; for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) { const [x, y] = local([(c + 0.5) * cell - half, half - (r + 0.5) * cell]); if (x > X0 && x < X1 && y > Y0 && y < Y1) chosen.push(r * across + c); }
  for (const n of chosen) for (const q of [n, n + 1, n + across, n + across + 1]) up[q] = at((q % across) * N, floor(q / across) * N);
  const whole = (v) => round((v - low) * 10), squares = [], fine = []; let square = 0, before = 0;
  for (const n of chosen) { squares.push(n - square); square = n; const c = n % across, r = floor(n / across); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = i || j ? whole(at(c * N + i, r * N + j)) : whole(up[n]); fine.push(v - before); before = v; } }
  before = 0; const { fine: old, ...kept } = scene.hills; if (old) throw new Error("This ground is fine already. Build or measure the place again first, so the edges don't blend twice.");
  scene.hills = { ...kept, steps: up.map((v) => { const n = whole(v), s = n - before; before = n; return s; }), fine: { across: N, squares, steps: fine } }; finerOf(scene.hills, up);
  const models = join(PLACE, "models");
  writeFileSync(file, JSON.stringify((existsSync(models) ? readdirSync(models) : []).filter((f) => f.endsWith(".json")).reduce((s, f) => addToScene(s, JSON.parse(readFileSync(join(models, f), "utf8")), center), scene)));
  console.log(`${chosen.length} finer squares. The map counts from ${(SURVEY.sea - zero).toFixed(1)} m above the sea.`);
}
