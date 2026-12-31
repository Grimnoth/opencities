// Straightens Glasgow's road bridges over the Kelvin and beside the Riverside Museum. The map's ground has a height every 32 m, too coarse for the river's narrow valley, so these bridges sagged into it, and Belmont Street's was a ramp of 58%.
// Each now runs straight from one end to the other, as in Scotland's laser scan (LiDAR for Scotland Phase 5, 2020 and 2021), where none falls or climbs more than 3 m.
// Run it after `npm run new` or `npm run roads`, and it can run again without harm: node site/scripts/art/glasgow-bridges.mjs places/gb/glasgow
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { heightsOf } from "../../../packages/opencities/src/builder/refresh.mjs";

/** The middle of each bridge, how wide its road is on the map, and for one whose bank came out too high, the scan's height at its `north` end, in meters above the map's zero. `clear` lifts the road over a bump in the map's ground, by that many meters across its whole width, because the river is painted on the ground and would show on the road. */
const BRIDGES = [
  { name: "Belmont Street", at: [55.8777, -4.2795], width: 6, north: 36.2 },
  { name: "Great Western Road", at: [55.87473, -4.27965], width: 14.5 },
  { name: "Queen Margaret Drive", at: [55.87943, -4.28646], width: 7.5 },
  { name: "Castlebank Street", at: [55.8673, -4.30505], width: 14.5, clear: 0.9 },
];
/** How fast a street comes back down to the ground behind an end that was lowered, in meters for each meter. */
const FALL = 0.06;

const file = join(process.argv[2], "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(join(process.argv[2], "place.json"), "utf8")), ground = groundFrom(scene.hills), banks = new Set(scene.banks);
// A raised road is its width, and then two halves of a meter and twice the height for each point.
const points = (d) => Array.from({ length: (d.length - 1) / 3 }, (_, i) => d.slice(1 + i * 3, 4 + i * 3)), apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, twice = (meters) => Math.round(meters * 20) / 10;
const moved = [];
/** Gives a point its new height on every raised road that shares it. */
const put = ([x, y], meters) => { for (const d of scene.decks) for (let i = 1; i < d.length; i += 3) if (d[0] > 3 && d[i] === x && d[i + 1] === y) d[i + 2] = twice(meters); moved.push([x, y]); };

for (const { name, at, width, north, clear = 0 } of BRIDGES) {
  const mid = [(at[1] - center[1]) * METERS * Math.cos((center[0] * Math.PI) / 180) * 2, (at[0] - center[0]) * METERS * 2];
  const found = scene.decks.filter((d, i) => d[0] === width && !banks.has(i) && points(d).some((p) => apart(p, mid) < 25));
  if (found.length !== 1) throw new Error(`Found ${found.length} bridges for ${name}, so look at its spot again.`);
  const line = points(found[0]), far = line.map((p, i) => line.slice(1, i + 1).reduce((s, q, k) => s + apart(line[k], q), 0)), ends = [line[0], line.at(-1)], up = ends.map((p) => p[2] / 2), before = steepest(line);
  if (north) {
    const k = ends[0][1] > ends[1][1] ? 0 : 1, from = up[k];
    up[k] = Math.min(from, north);
    // The streets behind that end were raised to meet it, so they come down with it, and never under the ground.
    const near = scene.decks.filter((d, i) => banks.has(i)).flatMap(points).filter((p) => apart(p, ends[k]) < 100 && p[1] >= ends[k][1] - 10);
    for (const p of near) put(p, Math.max(ground(p) + 0.1, Math.min(p[2] / 2, up[k] + 0.2 + apart(p, ends[k]) * FALL)));
  }
  // The highest ground under a point, from one side of the road to the other.
  const under = (i) => { const [a, b] = [line[i - 1], line[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.max(...[-1, -0.5, 0, 0.5, 1].map((s) => ground([line[i][0] - ((b[1] - a[1]) / long) * width * s, line[i][1] + ((b[0] - a[0]) / long) * width * s]))); };
  // The ends stay where the streets meet them, apart from one that was lowered. A point that has to be higher takes the road on both sides of it along, so there is no hump.
  const need = line.map((p, i) => { if (i === 0 || i === line.length - 1) return up[i && 1]; const straight = up[0] + ((up[1] - up[0]) * far[i]) / far.at(-1); return clear ? Math.max(straight, under(i) + clear) : Math.max(straight, ground(p) + 0.1); });
  const over = (i) => { let best = need[i]; for (let a = 0; a < i; a++) for (let b = i + 1; b < need.length; b++) best = Math.max(best, need[a] + ((need[b] - need[a]) * (far[i] - far[a])) / (far[b] - far[a])); return best; };
  line.forEach((p, i) => put(p, over(i)));
  console.log(`${name}: at most ${before}% steep before, and ${steepest(points(found[0]))}% now`);
}
function steepest(line) { return Math.round(Math.max(...line.slice(1).map((q, i) => Math.abs(q[2] - line[i][2]) / 2 / apart(line[i], q))) * 100); }

// Supports move with the road they hold up.
const high = heightsOf(scene.decks);
for (const q of scene.posts ?? []) if (moved.some((p) => apart(p, q) < 25)) q[2] = twice(high(q[0] / 2, q[1] / 2, q[2] / 2) ?? q[2] / 2);
writeFileSync(file, JSON.stringify(scene));
