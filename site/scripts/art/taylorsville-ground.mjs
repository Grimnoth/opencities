// Finer ground around the Taylorsville Utah Temple. The map's ground has a height every 20 m, so the terrace, its curved wall and the slope to 4700 South came out as one soft hill.
// This gives it a height every 2.5 m (`hills.fine`) from taylorsville-temple-land.json, and cuts the garage ramp, two stairwells and the sunken yard open (`pits` in place.json). It changes only those, and can run again at any time.
//   node site/scripts/art/taylorsville-ground.mjs   after `npm run measure` and taylorsville-level.mjs, and before the temple goes on the map
import { readFileSync, writeFileSync } from "node:fs";
import { mapGround, pits, SEA, under } from "./taylorsville.mjs";

const { abs, floor, max, round } = Math, folder = new URL("../../../places/us/taylorsville/", import.meta.url), file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8")), { east, north } = mapGround(), { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), SMALL = 8;
const level = (e, n) => { const x = e - east, y = n - north; return x > -168 && x < 108 && y > -126 && y < 91 ? under(x, y) + SEA : null; };
let sum = 0; const up = scene.hills.steps.map((s) => (sum += s)), spot = (k) => [(k % across) * cell - half, half - floor(k / across) * cell], squares = [], steps = [];
for (let k = 0; k < up.length; k++) {
  const [e, n] = spot(k); if (abs(e - east) > 260 || abs(n - north) > 260 || level(e, n) === null || level(e + cell, n - cell) === null) continue;
  const own = []; for (let j = 0; j < SMALL; j++) for (let i = 0; i < SMALL; i++) own.push(round((level(e + (i * cell) / SMALL, n - (j * cell) / SMALL) - low) * 10)); squares.push(k); steps.push(...own);
}
// The edges of the block keep the map's heights.
const has = new Set(squares), before = [...up]; for (const [i, k] of squares.entries()) if ([-1, -across, -across - 1].every((d) => has.has(k + d))) up[k] = steps[i * SMALL * SMALL]; else steps[i * SMALL * SMALL] = up[k];
const change = (list) => { let b = 0; return list.map((v) => { const s = v - b; b = v; return s; }); };
scene.hills.steps = change(up); scene.hills.fine = { across: SMALL, squares: change(squares), steps: change(steps) }; writeFileSync(file, JSON.stringify(scene));
const page = new URL("place.json", folder), place = JSON.parse(readFileSync(page, "utf8")); place.pits = pits(); writeFileSync(page, JSON.stringify(place, null, 2) + "\n");
console.log(`${squares.length} squares cut finer. Corners moved by up to ${(up.reduce((m, v, i) => max(m, abs(v - before[i])), 0) / 10).toFixed(1)} m. ${place.pits.length} holes with ${place.pits.reduce((n, p) => n + p.edge.length, 0)} corners.`);
