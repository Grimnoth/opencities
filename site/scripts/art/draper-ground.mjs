// Finer ground for three places in Draper: the hill of the Draper Utah Temple, the plaza at the aquarium, and the gully under the Bear Canyon Suspension Bridge. The map's ground has a height every 20 m, so the terrace came out as one slope, and the gully hardly showed.
// This gives them a height every 2.5 m (`hills.fine`) from the bare ground of the public domain USGS 3DEP laser scans of 2023. It changes only `hills` in scene.json, and can run again at any time.
//   node site/scripts/art/draper-ground.mjs   after `npm run measure`, and before the temple goes on the map
import { readFileSync, writeFileSync } from "node:fs";
import { EMPTY, readScan } from "../../../packages/opencities/src/builder/scan.mjs";
import { AT, COURT, COURT_LOW, terrace, UNDER } from "./draper.mjs";
import { AT as BRIDGE } from "./draper-bridge.mjs";
import { AT as PLAZA, land as plaza } from "./draper-plaza.mjs";
import { inside } from "./temple-kit.mjs";

const { abs, cos, floor, max, min, PI, round } = Math, folder = new URL("../../../places/us/draper/", import.meta.url), file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL("place.json", folder), "utf8"));
const { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), SMALL = 8, R = 175, n = 2 * R, NAME = "NV_USFSR4_2_D23", scan = await readScan({ name: NAME }, AT, R, { depth: 12 }), canyon = await readScan({ name: NAME }, BRIDGE, R, { depth: 12 }), EAST = (AT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), NORTH = (AT[0] - center[0]) * 111320;
/** The scan's height of the paving before the doors, in its own meters, and how much lower the map counts, as the scan of 2013 does. */
const DOORS = 1571.05, LOWER = 16.9;
/** The scan's bare ground at a spot over the paving, or the lowest of what lies close to it where a building stood in the way. */
function bare(x, y, scan0 = scan) { const i = floor(x) + R, j = R - 1 - floor(y); for (let q = 0; q < 16; q++) { let v0 = 1e9; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { if (max(abs(a), abs(b)) !== q || i + a < 0 || i + a >= n || j + b < 0 || j + b >= n) continue; const v = scan0.ground[(j + b) * n + i + a]; if (v !== undefined && v !== EMPTY) v0 = min(v0, v / 10); } if (v0 < 1e9) return v0 - DOORS; } return null; }
const wide = (r, d) => { const c = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]); return r.map(([x, y]) => [x + Math.sign(x - c[0]) * d, y + Math.sign(y - c[1]) * d]); }, COURT2 = wide(COURT, 0.4);
// Where the models draw paving, the land lies a good hand under it.
function land(x, y) { if (inside([x, y], COURT2)) return COURT_LOW - UNDER; const t = terrace(x, y); if (t !== null) return t - UNDER; if (x > -26 && x < 31 && y > -20 && y < 20) return -5.6; return bare(x, y); }

const SEA = DOORS - LOWER;

const spotOf = ([lat, lon]) => [(lon - center[1]) * 111320 * cos((center[0] * PI) / 180), (lat - center[0]) * 111320], [PE, PN] = spotOf(PLAZA), [BE, BN] = spotOf(BRIDGE);
/** The new height above the map's zero at a spot on the map, or null where nothing changes. */
function level(e, m) {
  const x = e - EAST, y = m - NORTH; if (x > -112 && x < 132 && y < 104 && y > -152) { const v = land(x, y); return v === null ? null : v + SEA; }
  const a = e - PE, b = m - PN; if (a > -104 && a < 104 && b > -96 && b < 104) return plaza(a, b); const c = e - BE, d = m - BN; if (abs(c) < 80 && abs(d) < 80) { const v = bare(c, d, canyon); return v === null ? null : v + SEA; } return null;
}
let sum = 0; const up = scene.hills.steps.map((s) => (sum += s)), spot = (k) => [(k % across) * cell - half, half - floor(k / across) * cell], squares = [], steps = [];
for (let k = 0; k < up.length; k++) {
  const [e, m] = spot(k); if (level(e, m) === null || level(e + cell, m - cell) === null) continue;
  const own = []; for (let j = 0; j < SMALL; j++) for (let i = 0; i < SMALL; i++) own.push(level(e + (i * cell) / SMALL, m - (j * cell) / SMALL)); if (own.includes(null)) continue; squares.push(k); steps.push(...own.map((v) => round((v - low) * 10)));
}
// The edges of each block keep the map's heights.
const has = new Set(squares), before = [...up]; for (const [i, k] of squares.entries()) if ([-1, -across, -across - 1].every((d) => has.has(k + d))) up[k] = steps[i * SMALL * SMALL]; else steps[i * SMALL * SMALL] = up[k];
const change = (list) => { let b = 0; return list.map((v) => { const s = v - b; b = v; return s; }); };
scene.hills.steps = change(up); scene.hills.fine = { across: SMALL, squares: change(squares), steps: change(steps) }; writeFileSync(file, JSON.stringify(scene));
console.log(`${squares.length} squares cut finer. Corners moved by up to ${(up.reduce((m, v, i) => max(m, abs(v - before[i])), 0) / 10).toFixed(1)} m.`);
