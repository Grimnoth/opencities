// The mounds of Gamla Uppsala. The map has a ground height every 32 m, which turns the three great burial mounds into soft swells, so the squares around them get heights 4 m apart from the same laser scan.
// Run with: node site/scripts/art/uppsala-mounds.mjs, right after npm run new and before uppsala.mjs. It changes only `hills` in scene.json, and always starts from the coarse heights, so it can run again.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { swedenGround } from "../../../packages/opencities/src/builder/sweden.mjs";

const folder = fileURLToPath(new URL("../../../places/se/uppsala/", import.meta.url)), file = `${folder}scene.json`, scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(`${folder}place.json`, "utf8")), { from } = project(center);
const { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), N = 8, small = cell / N;
/** The mounds, the church and the ridge around them, in meters east and north of the map's center. */
const AREA = [[-640, 3380], [-420, 3380], [-60, 3640], [-60, 3920], [-330, 3920], [-640, 3700]];
/** A square gets finer heights when its two flat triangles miss the ground by more than this, in meters. */
const ROUGH = 0.35;
const at = ([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; }, [s, w] = at([-760, 3260]), [n, e] = at([60, 4040]), survey = await swedenGround([s, w, n, e], console.log);
const spot = (k) => [(k % across) * cell - half, half - Math.floor(k / across) * cell], truth = (p) => { const z = survey(...at(p)); return z === null ? null : Math.round((z - low) * 10); };

let sum = 0;
const up = scene.hills.steps.map((v) => (sum += v)), finer = new Map();
for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
  const k = r * across + c, corners = [k, k + 1, k + across, k + across + 1];
  if (!corners.every((q) => inside(spot(q), AREA))) continue;
  const grid = Array.from({ length: (N + 1) ** 2 }, (_, i) => truth([(c * N + (i % (N + 1))) * small - half, half - (r * N + Math.floor(i / (N + 1))) * small]));
  if (grid.includes(null)) continue;
  const [a, b, d, g] = corners.map((q) => up[q]);
  const miss = grid.reduce((t, z, i) => { const u = (i % (N + 1)) / N, v = Math.floor(i / (N + 1)) / N, flat = u + v <= 1 ? a + (b - a) * u + (d - a) * v : g + (d - g) * (1 - u) + (b - g) * (1 - v); return t + (z - flat) ** 2; }, 0);
  if (Math.sqrt(miss / grid.length) > ROUGH * 10) finer.set(k, grid);
}
// A corner that a finer square uses is exactly the survey's, for its neighbors too.
for (const [k, grid] of finer) for (const [q, i] of [[k, 0], [k + 1, N], [k + across, N * (N + 1)], [k + across + 1, (N + 1) ** 2 - 1]]) up[q] = grid[i];
const squares = [], steps = [];
let last = 0, before = 0;
for (const k of [...finer.keys()].sort((a, b) => a - b)) { squares.push(k - last); last = k; const grid = finer.get(k); for (let i = 0; i < N * N; i++) { const z = grid[Math.floor(i / N) * (N + 1) + (i % N)]; steps.push(z - before); before = z; } }
before = 0;
scene.hills = { ...scene.hills, steps: up.map((v) => { const d = v - before; before = v; return d; }), fine: { across: N, squares, steps } };
writeFileSync(file, JSON.stringify(scene));
console.log(`${squares.length} squares of ${cell.toFixed(0)} m now have heights ${small.toFixed(0)} m apart.`);
