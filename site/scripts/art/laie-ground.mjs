// The ground under the gardens of the Laie Hawaii Temple. The map's own heights are 20 m apart, so the terrace, the four levels of pools and the steps came out as one long ramp.
// It cuts the squares under the gardens into smaller ones, 2.5 m across, and lays them a little under the gardens' own paving and lawns, so that nothing pokes through.
//   node site/scripts/art/laie-ground.mjs            after `npm run new` and `npm run measure`, and before the models
//   node site/scripts/art/laie-ground.mjs --floors   last, so that people walk on the lawns and paving that the model draws
import { readFileSync, writeFileSync } from "node:fs";
import { finerOf } from "../../../packages/opencities/src/engine/fine.ts";
import { en, GARDEN, LAIE, land, onTerrace, uv } from "./laie.mjs";
import { inside } from "./temple-kit.mjs";

const { cos, floor, hypot, max, min, PI, round } = Math, file = new URL(`../../../places/${LAIE[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL(`../../../places/${LAIE[0]}/place.json`, import.meta.url), "utf8"));
const { half, across, low = 0 } = scene.hills, cell = (2 * half) / (across - 1), N = 8, small = cell / N, UNDER = 0.35, EAST = (LAIE[1][1] - center[1]) * 111320 * cos((center[0] * PI) / 180), NORTH = (LAIE[1][0] - center[0]) * 111320;
/** How far inside the gardens a spot is, in meters. */
const deep = ([u, v]) => { if (!inside([u, v], GARDEN)) return 0; let d = Infinity; GARDEN.forEach((a, i) => { const b = GARDEN[(i + 1) % GARDEN.length], t = max(0, min(1, ((u - a[0]) * (b[0] - a[0]) + (v - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))); d = min(d, hypot(u - a[0] - (b[0] - a[0]) * t, v - a[1] - (b[1] - a[1]) * t)); }); return d; };

if (process.argv.includes("--floors")) {
  const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = Math.abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.04 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; }, floors = [];
  for (let v = -44.8; v < 51.5; v += 2.4) {
    let line = []; const end = () => { if (line.length > 1) floors.push([3, ...thin(line).flatMap(([u, z]) => { const [x, y] = en([u, v]); return [round((EAST + x) * 2), round((NORTH + y) * 2), round((z - low) * 20) / 10]; })]); line = []; };
    // A floor ends at the edge of the terrace, because nobody walks up its wall.
    let last = null; for (let u = -30; u <= 218; u += 0.75) { const on = onTerrace(u, v), z = land(u, v) + 0.1; if (deep([u, v]) < 0.8 || (last !== null && on !== last && u > 30)) end(); if (deep([u, v]) >= 0.8) line.push([u, z]); last = on; }
    end();
  }
  writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
} else {
  if (scene.hills.fine) throw new Error("This ground is fine already. Build the map again first, so that nothing is lowered twice.");
  let sum = 0; const up = scene.hills.steps.map((s) => (sum += s) / 10);
  const spot = (i, j) => uv([i * small - half - EAST, half - j * small - NORTH]);
  const at = (i, j) => { const p = spot(i, j), d = deep(p); let h = land(...p); if (d > 0) { for (let a = 0; a < 8; a++) for (const r of [1.3, 2.6]) h = min(h, land(p[0] + r * cos((a * PI) / 4), p[1] + r * Math.sin((a * PI) / 4))); h = land(...p) + (h - UNDER - land(...p)) * min(1, d / 2.6); } return h - low; };
  const chosen = []; for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) { let any = false; for (let j = 0; j <= N && !any; j++) for (let i = 0; i <= N && !any; i++) any = inside(spot(c * N + i, r * N + j), GARDEN); if (any) chosen.push(r * across + c); }
  const off = []; for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) { const v = at((q % across) * N, floor(q / across) * N); off.push(up[q] - v); up[q] = round(v * 10) / 10; }
  let before = 0, square = 0; const squares = [], steps = []; for (const k of chosen) { squares.push(k - square); square = k; const c = k % across, r = floor(k / across); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = i || j ? round(at(c * N + i, r * N + j) * 10) : round(up[k] * 10); steps.push(v - before); before = v; } }
  before = 0; scene.hills = { ...scene.hills, steps: up.map((v) => { const n = round(v * 10), s = n - before; before = n; return s; }), fine: { across: N, squares, steps } }; finerOf(scene.hills, up);
  writeFileSync(file, JSON.stringify(scene)); off.sort((a, b) => a - b); console.log(`${chosen.length} finer squares of ${cell.toFixed(1)} m, ${steps.length} heights. The map was ${off[off.length >> 1].toFixed(2)} m higher in the middle case.`);
}
