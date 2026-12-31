// The land under the grounds of the McAllen Texas Temple. The map's ground has a height every few dozen meters, so the terrace that the scan measured would lie there as a soft mound and come up through the walks. This lays the land inside the fence level, and the model of the gardens draws the terrace, steps and walls at their measured heights.
// Run it once after `npm run measure`, before the models are placed.
//   node site/scripts/art/mcallen-temple-ground.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { LAND, SPOT, back } from "./mcallen-temple-plan.mjs";

const at = (f) => new URL(`../../../places/us/mcallen/${f}`, import.meta.url), json = (f) => JSON.parse(readFileSync(at(f), "utf8")), scene = json("scene.json"), { center } = json("place.json"), { half, across, low = 0, steps } = scene.hills, cell = (2 * half) / (across - 1), up = [];
steps.reduce((s, v) => (up.push(s + v), s + v), 0);
const E = (SPOT[1] - center[1]) * 111320 * Math.cos((center[0] * Math.PI) / 180), N = (SPOT[0] - center[0]) * 111320, smooth = (t) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); }; let n = 0;
for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) {
  const [x, y] = back([i * cell - half - E, half - j * cell - N]), out = Math.max(Math.abs(x) - 54, y - 52, -50 - y), t = 1 - smooth((out - cell * 0.5) / (cell * 1.1)); if (t <= 0) continue;
  const k = j * across + i; up[k] = Math.round(up[k] + ((LAND - low) * 10 - up[k]) * t); n++;
}
let before = 0; scene.hills.steps = up.map((v) => { const s = v - before; before = v; return s; });
writeFileSync(at("scene.json"), JSON.stringify(scene)); console.log(`${n} heights, ${cell.toFixed(1)} m apart, lie level under the gardens.`);
