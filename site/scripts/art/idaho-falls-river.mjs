// The Snake River at the Idaho Falls: calm water behind the long low dam, the drop, and the rocky bed below it.
// The map's ground has a height every 32 m and lets the river run downhill as one ramp, so the falls would vanish. This puts the water above the dam at its measured level, and gives the falls a height every 4 m (`hills.fine`), all from the public 2023 laser scan (US Geological Survey 3DEP, ID_SouthernGaps_1_D23).
// The block of the temple gets the same finer ground, so its terraces, walls and stairs meet the land around them.
// It changes only `hills` in scene.json, and can run again at any time.
//   node site/scripts/art/idaho-falls-river.mjs   after `npm run measure`, and before the falls, the temple and its grounds go on the map
import { readFileSync, writeFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { EMPTY, readScan, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";
import { AT, DAM, LEVEL } from "./idaho-falls-dam.mjs";
import { IDAHO_FALLS, SCAN_ZERO } from "./idaho-falls.mjs";

const { abs, cos, floor, hypot, max, min, PI, round } = Math, folder = new URL("../../../places/us/idaho-falls/", import.meta.url), file = new URL("scene.json", folder);
const scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL("place.json", folder), "utf8")), { half, across } = scene.hills, cell = (2 * half) / (across - 1);
const EAST = (AT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), NORTH = (AT[0] - center[0]) * 111320, R = 330, SMALL = 8;
const scan = await readScan((await scansFor(AT, R))[0], AT, R, { depth: 12 }), n = 2 * R;
const river = scene.water.map((w) => { const r = []; for (let i = 0; i + 1 < w.length; i += 2) r.push([w[i] / 2 - EAST, w[i + 1] / 2 - NORTH]); return r; }).filter((r) => r.length > 2), wet = (p) => river.some((r) => inside(p, r));
/** Which side of the dam a spot is on, and how far from it: more than 0 is above the falls. */
export function side([x, y]) { let best = 1e9, s = 1; for (let i = 0; i + 1 < DAM.length; i++) { const [a, b] = [DAM[i], DAM[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l / l)), d = hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y); if (d < best) { best = d; s = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0 ? 1 : -1; } } return best * s; }
/** The scan's bare ground at a spot, or the lowest of what lies close to it where water gave no answer. */
function bare(x, y) { const i = floor(x) + R, j = R - 1 - floor(y); for (let q = 0; q < 14; q++) { let low = 1e9; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { if (max(abs(a), abs(b)) !== q) continue; const v = scan.ground[(j + b) * n + i + a]; if (i + a >= 0 && i + a < n && j + b >= 0 && j + b < n && v !== undefined && v !== EMPTY) low = min(low, v / 10); } if (low < 1e9) return low; } return null; }

let sum = 0; const up = scene.hills.steps.map((s) => (sum += s)), spot = (k) => [(k % across) * cell - half - EAST, half - floor(k / across) * cell - NORTH], old = [...up]; let moved = 0;
for (let k = 0; k < up.length; k++) {
  const p = spot(k); if (p[1] > 1500 || p[1] < -300 || p[0] < -500 || p[0] > 900 || !wet(p)) continue;
  const s = side(p); if (s > 0 && p[1] > DAM.at(-1)[1]) { const t = max(0, min(1, (p[1] - 1100) / 400)), v = LEVEL * 10 * (1 - t) + up[k] * t; if (abs(v - up[k]) > 1) { up[k] = round(v); moved++; } }
  else if (abs(p[0]) < R - 20 && abs(p[1]) < R - 20) { const v = bare(...p); if (v !== null && v < LEVEL + 0.5) { up[k] = round(v * 10); moved++; } }
}
// Finer squares along the falls and the bed below them.
const squares = [], steps = [], want = (x, y) => { const p = [x, y], s = side(p); if (s > 0 && wet(p)) return LEVEL; const v = bare(x, y); return v === null ? null : s > -2.5 && wet(p) ? min(v, LEVEL - 1.2) : v; };
for (let k = 0; k < up.length; k++) {
  const [x, y] = spot(k), mid = [x + cell / 2, y - cell / 2]; if (k % across === across - 1 || abs(mid[0]) > R - 30 || mid[1] > 300 || mid[1] < -295) continue; const s = side(mid); if (s > 22 || s < -150) continue;
  const own = []; let near = false; for (let j = 0; j < SMALL; j++) for (let i = 0; i < SMALL; i++) { const p = [x + (i * cell) / SMALL, y - (j * cell) / SMALL]; near ||= wet(p); own.push(want(...p)); }
  if (!near || own.includes(null)) continue; squares.push(k); steps.push(...own.map((v) => round(v * 10)));
}
// The temple's block, from the bare ground that its gardens use. Rooms and pits that were open to the scan are filled.
{
  const { ground } = JSON.parse(readFileSync(new URL("./idaho-falls-temple-grounds.json", import.meta.url), "utf8")), [x0, y0] = ground.from, [, at] = IDAHO_FALLS, E = (at[1] - center[1]) * 111320 * cos((center[0] * PI) / 180) - EAST, N = (at[0] - center[0]) * 111320 - NORTH;
  const land = (x, y) => { const a = (x - E - x0) / ground.step, b = (y0 - (y - N)) / ground.step, i = floor(a), j = floor(b), f = a - i, g = b - j, v = (p, q) => max(ground.dm[q][p], -10); return SCAN_ZERO + ((v(i, j) * (1 - f) + v(i + 1, j) * f) * (1 - g) + (v(i, j + 1) * (1 - f) + v(i + 1, j + 1) * f) * g) / 10; };
  for (let k = 0; k < up.length; k++) { const [x, y] = spot(k); if (x - E < -76 || x - E + cell > 108 || y - N > 106 || y - N - cell < -108 || squares.includes(k)) continue; squares.push(k); for (let j = 0; j < SMALL; j++) for (let i = 0; i < SMALL; i++) steps.push(round(land(x + (i * cell) / SMALL, y - (j * cell) / SMALL) * 10)); }
}
// The list of squares runs from the northwest.
{ const all = squares.map((k, i) => [k, steps.slice(i * SMALL * SMALL, (i + 1) * SMALL * SMALL)]).sort((a, b) => a[0] - b[0]); squares.length = steps.length = 0; for (const [k, own] of all) { squares.push(k); steps.push(...own); } }
for (const k of squares) up[k] = steps[squares.indexOf(k) * SMALL * SMALL];
const change = (list) => { let b = 0; return list.map((v) => { const s = v - b; b = v; return s; }); };
scene.hills.steps = change(up.map(round)); scene.hills.fine = { across: SMALL, squares: change(squares), steps: change(steps) }; writeFileSync(file, JSON.stringify(scene));
console.log(`${moved} corners of the land moved, by up to ${(max(...up.map((v, i) => abs(v - old[i]))) / 10).toFixed(1)} m, and ${squares.length} squares cut finer.`);
