// The public laser scan of 2013 (USGS 3DEP) doesn't reach Bountiful's west edge and its high mountains, and it counts its heights from another zero than the terrain tiles that fill them in. They stood about 17 m higher, so a false cliff ran along both.
// This lowers what the scan doesn't reach to the scan's level, which Salt Lake City's map has too, so the land is one piece and the two maps meet. The step is evened out over 400 m.
// It changes only `hills` and `beyond` in scene.json. Run it once, right after `npm run measure`, and then `npm run roads` and `npm run trains`.
//   node site/scripts/art/bountiful-level.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { hillsFor } from "../../../packages/opencities/src/builder/ground.mjs";
import { EMPTY, readScan, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";

const { abs, floor, hypot, max, min, round } = Math, folder = new URL("../../../places/us/bountiful/", import.meta.url), file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8")), { center, reach } = JSON.parse(readFileSync(new URL("place.json", folder), "utf8")), { half, across, low, fine } = scene.hills;
if (fine) throw new Error("Run this right after `npm run measure`, before the finer ground.");
const cell = (2 * half) / (across - 1), sums = (h) => { let s = 0; return h.steps.map((v) => (s += v) / 10 + (h.low ?? 0)); }, up = sums(scene.hills), tiles = sums((await hillsFor(center, half, cell)).hills);
if (tiles.length !== up.length) throw new Error("The terrain tiles came back with another grid.");
const span = round(reach * 1.05), scan = await readScan((await scansFor(center, span)).find((s) => /2013/.test(s.name)), center, span), n = scan.n;
/** Whether the scan saw bare ground close to a corner of the map's own grid. */
const seen = (k) => { const c = min(n - 1, max(0, round((k % across) * cell))), r = min(n - 1, max(0, round(floor(k / across) * cell))); for (let y = max(0, r - 10); y <= min(n - 1, r + 10); y += 2) for (let x = max(0, c - 10); x <= min(n - 1, c + 10); x += 2) if (scan.ground[y * n + x] !== EMPTY) return true; return false; };
// Where the map still has the tiles' own height and the scan saw no ground, nothing was measured.
const apart = up.map((v, k) => v - tiles[k]), measured = apart.map((v) => abs(v) > 4), all = apart.filter((_, k) => measured[k]).sort((a, b) => a - b), usual = all[all.length >> 1]; if (!(usual < -10)) throw new Error("There is no step to even out. Was it done already?");
const R = 20; let moved = 0; const next = [...up];
for (let k = 0; k < up.length; k++) {
  if (measured[k] || abs(apart[k]) > 4 || seen(k)) continue; const i = k % across, j = floor(k / across); let sum = usual * 0.004, weight = 0.004;
  for (let y = max(0, j - R); y <= min(across - 1, j + R); y++) for (let x = max(0, i - R); x <= min(across - 1, i + R); x++) { const q = y * across + x; if (!measured[q]) continue; const w = hypot(x - i, y - j) ** -3; sum += apart[q] * w; weight += w; }
  next[k] = tiles[k] + sum / weight; moved++;
}
const steps = (list) => { let b = 0; return list.map((v) => { const t = round((v - low) * 10), s = t - b; b = t; return s; }); };
scene.hills.steps = steps(next); if (scene.beyond) scene.beyond.steps[0] += round(usual * 10); writeFileSync(file, JSON.stringify(scene)); void low;
console.log(`${moved} of ${up.length} corners lowered by about ${(-usual).toFixed(1)} m, and the country beyond the edge with them.`);
