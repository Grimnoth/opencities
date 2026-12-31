// The hill that the Bountiful Utah Temple stands on. The map's ground has a height every 20 m, so its terraces, the garage court below them and the plaza above came out as one slope.
// This gives the block a height every 2.5 m (`hills.fine`) from the bare ground of the public domain USGS 3DEP laser scan of 2013, and cuts the round court and the two ramps open (`pits` in place.json).
// It changes only `hills` in scene.json and `pits` in place.json, and can run again at any time.
//   node site/scripts/art/bountiful-ground.mjs   after `npm run measure`, and before the temple goes on the map
import { readFileSync, writeFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { EMPTY, readScan, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";
import { AT, C, pits, SEA } from "./bountiful.mjs";

const { abs, cos, floor, hypot, max, min, PI, round } = Math, folder = new URL("../../../places/us/bountiful/", import.meta.url), file = new URL("scene.json", folder), placeFile = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file, "utf8")), place = JSON.parse(readFileSync(placeFile, "utf8")), { center } = place, { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), SMALL = 8, MID = [AT[0] + 115 / 111320, AT[1]], R = 215, n = 2 * R;
const EAST = (AT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), NORTH = (AT[0] - center[0]) * 111320;
const names = (await scansFor(MID, R)).filter((s) => /2013/.test(typeof s === "string" ? s : s.name)), scan = await readScan(names[0], MID, R, { depth: 12 });
/** The scan's bare ground at a spot, or the lowest of what lies close to it where a building stood in the way. */
function bare(x, y) { const i = floor(x) + R, j = R - 1 - floor(y - 115); for (let q = 0; q < 16; q++) { let v0 = 1e9; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { if (max(abs(a), abs(b)) !== q || i + a < 0 || i + a >= n || j + b < 0 || j + b >= n) continue; const v = scan.ground[(j + b) * n + i + a]; if (v !== undefined && v !== EMPTY) v0 = min(v0, v / 10); } if (v0 < 1e9) return v0 - SEA; } return null; }

// Where the models draw the ground themselves, the land lies a little under them, so it can't come up through the paving.
const box = (x0, x1, y0, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, some = (...l) => (x, y) => l.some((f) => f(x, y));
const temple = box(-24.5, 24, -32.5, 33), terrace = some(box(-39.6, -22, -38, 27), box(-24, 12, -38, -31), box(-31, -22, 26, 46)), garage = box(-41, -29.5, 27.1, 37), bay = box(-46, -39.5, -8, 8.5), entrance = box(-24, 26, 31, 54), plaza = box(32.5, 57.5, -10.5, 11.5), court = some(box(-41.5, -27.6, 36.9, 50), box(-58, -33, 50, 57));
function land(x, y) {
  const r = hypot(x - C[0], y - C[1]); if (r < 32.5 && y < 94) return -0.12; if (r < 32.5) return min(-0.12, max(-1.1, -0.12 - (y - 94) * 0.08));
  if (temple(x, y)) return -0.3; if (garage(x, y)) return -7.2; if (court(x, y)) return min(bare(x, y) ?? -7, -6.5); if (terrace(x, y)) return -0.3; if (bay(x, y)) return -1.4; if (entrance(x, y)) return -0.12; if (plaza(x, y)) return 2.95; return bare(x, y);
}
let sum = 0; const up = scene.hills.steps.map((s) => (sum += s)), spot = (k) => [(k % across) * cell - half - EAST, half - floor(k / across) * cell - NORTH], squares = [], steps = [];
for (let k = 0; k < up.length; k++) {
  const [x, y] = spot(k); if (x < -96 || x + cell > 106 || y > 322 || y - cell < -84) continue;
  const own = []; for (let j = 0; j < SMALL; j++) for (let i = 0; i < SMALL; i++) own.push(land(x + ((i + 0.0) * cell) / SMALL, y - (j * cell) / SMALL));
  if (own.includes(null)) continue; squares.push(k); steps.push(...own.map((v) => round((v + SEA - low) * 10)));
}
// The scan's own meter and the map's corners can differ by a little, so the edges of the block keep the map's heights.
const has = new Set(squares), before = [...up]; for (const [i, k] of squares.entries()) if ([-1, -across, -across - 1].every((d) => has.has(k + d))) up[k] = steps[i * SMALL * SMALL]; else steps[i * SMALL * SMALL] = up[k];
const change = (list) => { let b = 0; return list.map((v) => { const s = v - b; b = v; return s; }); };
scene.hills.steps = change(up); scene.hills.fine = { across: SMALL, squares: change(squares), steps: change(steps) }; writeFileSync(file, JSON.stringify(scene));
place.pits = pits(); writeFileSync(placeFile, JSON.stringify(place, null, 2) + "\n"); void inside;
console.log(`${squares.length} squares cut finer, corners moved by up to ${(up.reduce((m, v, i) => max(m, abs(v - before[i])), 0) / 10).toFixed(1)} m, ${place.pits.reduce((t, p) => t + p.edge.length, 0)} corners of pits.`);
