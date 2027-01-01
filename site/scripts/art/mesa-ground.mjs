// The map's own ground under the gardens of the Mesa Arizona Temple, with a height every 2 m. The usual grid has one every 32 m, which turned the terrace and the sunken court of the north pool into soft slopes.
// The level of the terrace, the court and the lawns is from the public 2020 laser scan. It changes only `hills` in scene.json. Run it once after `npm run new` and `npm run measure`, and then the temple, its gardens and mesa-floors.mjs.
//   node site/scripts/art/mesa-ground.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { TEMPLE, UNDER, land, lift } from "./mesa.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const { floor, min, round } = Math, file = new URL(`../../../places/${TEMPLE[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { half, across, steps } = scene.hills, N = 16, cell = (2 * half) / (across - 1);
if (scene.hills.fine) { console.log("The ground is fine already. Nothing changed."); process.exit(0); }
const k = grounds(...TEMPLE), [east, north] = k.center, z0 = lift(), shape = land(); let sum = 0; const up = steps.map((s) => (sum += s) / 10), zero = k.bare(0, 0);
const base = up[floor((half - north) / cell) * across + floor((east + half) / cell)] - k.bare(floor((east + half) / cell) * cell - half - east, half - floor((half - north) / cell) * cell - north);
/** The height at a spot. Beside a wall it is the lower one, so the ground never leans up in front of the stones. */
const at = (x, y) => { let v = Infinity; for (const [a, b] of [[0, 0], [2.1, 0], [-2.1, 0], [0, 2.1], [0, -2.1], [1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) v = min(v, shape(k.bare(x + a, y + b), x + a, y + b)); return v - UNDER; };
const squares = [], own = []; let last = 0;
for (let i = 0; i < (across - 1) * across; i++) { const c = i % across, r = floor(i / across); if (c === across - 1) continue; const x = c * cell - half - east, y = half - r * cell - north; if (x + cell < -84 || x > 104 || y < -68 || y - cell > 150) continue; squares.push(i - last); last = i; for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) own.push(round((base + at(x + (u * cell) / N, y - (v * cell) / N)) * 10)); }
let before = 0; scene.hills.fine = { across: N, squares, steps: own.map((v) => { const s = v - before; before = v; return s; }) }; void zero;
writeFileSync(file, JSON.stringify(scene)); console.log(`${squares.length} squares of ${round(cell)} m have a height every ${(cell / N).toFixed(1)} m now. The lawns lie ${z0.toFixed(1)} m over the spot of the temple.`);
