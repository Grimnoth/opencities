// The public laser scan of 2013 (USGS 3DEP) counts its heights from another zero than the terrain tiles, about 17 m lower, and Salt Lake City's map has the scan's level too. The scan of 2023 was lowered by the same 16.9 m before the map was measured, so the land inside the map is one piece.
// This lowers the country beyond the map's edge with it, so no false cliff stands around the map, and the few spots inside it where no scan saw the ground, which stood up like bumps. It changes only `hills` and `beyond` in scene.json. Run it right after `npm run measure`.
//   node site/scripts/art/draper-level.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { hillsFor } from "../../../packages/opencities/src/builder/ground.mjs";
const file = new URL("../../../places/us/draper/scene.json", import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { hills, beyond } = scene, { center } = JSON.parse(readFileSync(new URL("place.json", file), "utf8")), LOWER = 16.9;
if (hills.fine) throw new Error("Run this before the finer ground.");
const sums = (h) => { let s = 0; return h.steps.map((v) => (s += v) / 10 + (h.low ?? 0)); }, up = sums(hills), far = sums(beyond), at = (h, u, x, y) => { const c = (2 * h.half) / (h.across - 1); return u[Math.round((h.half - y) / c) * h.across + Math.round((x + h.half) / c)]; };
// The usual step along the edge, where both have a height.
const R = hills.half - 150, apart = []; for (let t = -R; t <= R; t += 100) for (const [x, y] of [[t, R], [t, -R], [R, t], [-R, t]]) apart.push(at(beyond, far, x, y) - at(hills, up, x, y));
apart.sort((a, b) => a - b); const step = apart[apart.length >> 1];
if (step < 8) console.log(`The country beyond the edge is level with the map already (${step.toFixed(1)} m).`);
else { beyond.steps[0] -= Math.round(step * 10); writeFileSync(file, JSON.stringify(scene)); console.log(`The country beyond the edge is ${step.toFixed(1)} m lower now.`); }
// A spot that still has the tiles' own height was never measured, because everything measured lies about 17 m lower.
const tiles = sums((await hillsFor(center, hills.half, (2 * hills.half) / (hills.across - 1))).hills), next = up.map((v, k) => (Math.abs(v - tiles[k]) < 5 ? tiles[k] - LOWER : v)), many = next.filter((v, k) => v !== up[k]).length; let b = 0;
if (many) { hills.steps = next.map((v) => { const t = Math.round((v - (hills.low ?? 0)) * 10), s = t - b; b = t; return s; }); writeFileSync(file, JSON.stringify(scene)); } console.log(`${many} of ${up.length} spots that no scan saw are level with the rest now.`);
