// The trees of all of Stockholm, one for each treetop in an open map of tree heights. The builder fills only the mapped woods and parks, evenly, so streets, yards, cliffs and shores stood bare.
// Run with: node site/scripts/art/stockholm-trees.mjs. It changes only trees.bin and the number of trees in place.json. Trees whose kind is on OpenStreetMap stay.
// It takes every tree with a kind for a mapped one, so run it on the trees that the builder wrote, not on its own.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { freeCrowns, STOCKHOLM_CROWNS } from "../../../packages/opencities/src/builder/crowns.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { boxOf, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { CONE, SHAPES, shapeIn, tallOf, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { pairs, shore } from "./stockholm-shore.mjs";

const folder = fileURLToPath(new URL("../../../places/se/stockholm/", import.meta.url)), json = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
/** The most trees on the map. The survey has three times as many, more than a phone can draw. */
const MOST = 175000;
/** Closer to the center than this every tree stands, in meters. Farther out those that stand close together make room, evenly, so that a wood stays a wood and a lone tree in a street stays too. */
const FULL = 2000;
const scene = json("scene.json"), place = json("place.json"), { to, from } = project(place.center), h = place.reach * 2, up = groundFrom(scene.hills);
const file = readFileSync(`${folder}trees.bin`), old = Array.from({ length: file.length / 6 }, (_, i) => [0, 2, 4].map((k) => file.readInt16LE(i * 6 + k)));
const known = old.filter((t) => shapeIn(t[2])).map(([x, y, t]) => Object.assign([x, y, tallOf(t) / 10], { shape: shapeIn(t) }));
const [a, b] = [from([-h, -h]), from([h, h])], crowns = await STOCKHOLM_CROWNS.read([a.lat, a.lon, b.lat, b.lon]);
const buildings = [...scene.buildings.map((r) => r.slice(2)), ...scene.parts.map((p) => p.slice(10)), ...scene.stadiums.map((s) => s.slice(2))].map((r) => ({ ring: pairs(r) }));
// New Slussen and its quay are younger than the pictures behind the survey, and the streets there are drawn by a script.
const NEW = [[-130, -540], [-100, -640], [-20, -660], [60, -740], [120, -740], [130, -660], [520, -830], [1340, -1060], [1340, -1030], [700, -870], [330, -680], [180, -520], [20, -470]].map((p) => p.map((v) => v * 2));
// Tracks in the open, in decimeters. Those in a tunnel lie under the trees.
const tracks = json("rails.json").tracks.flatMap(([, x, y, z, ...steps]) => {
  const lines = [];
  for (let i = 0; i < steps.length; i += 3) {
    const [u, v, w] = [x + steps[i], y + steps[i + 1], z + steps[i + 2]], p = [x / 5, y / 5], q = [u / 5, v / 5];
    if (z / 10 > up(p) - 2 || w / 10 > up(q) - 2) lines.push([5, ...p, ...q]);
    [x, y, z] = [u, v, w];
  }
  return lines;
});
// The landmarks stand in for their buildings, so their roofs and decks say where no tree can stand. In decimeters, with the height second. Each spot is a meter wide.
const roofs = new Set();
for (const { corners: c, faces } of scene.models) {
  const at = [], sum = [0, 0, 0];
  for (let i = 0; i < c.length; i += 3) at.push([0, 1, 2].map((k) => (sum[k] += c[i + k])));
  for (const [, , ...f] of faces) for (let i = 0; i < f.length; i += 3) {
    const t = [f[i], f[i + 1], f[i + 2]].map((k) => at[k]), ring = t.map(([x, , z]) => [x / 5, z / 5]);
    if (Math.min(...t.map((q) => q[1])) / 10 < up(ring[0]) + 2.5) continue;
    const [x0, y0, x1, y1] = boxOf(ring).map((v) => Math.round(v / 2));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (inside([x * 2, y * 2], ring)) roofs.add(x * 65536 + y);
  }
}
const roofed = ([x, y]) => { const u = Math.round(x / 2), v = Math.round(y / 2); return [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => roofs.has((u + i) * 65536 + v + j))); };
const wetAt = shore(scene), taken = (q) => wetAt(q) || inside(q, NEW) || roofed(q);
// Woods are filled between their treetops wherever the survey shows them, since many cliffs and yards aren't drawn as green on OpenStreetMap.
const { spots, groves, standing } = freeCrowns(crowns, { to, h, wetAt: taken, buildings, roads: [...scene.roads, ...tracks], decks: scene.decks, trees: known, green: [[[-h, -h], [h, -h], [h, h], [-h, h]]] });
/** Leaves out trees that stand too close to a taller one. The room between them grows to `wide`, in half meters. Within half a kilometer it is as wide as a small crown. */
function thinned(trees, wide) {
  const cells = new Map(), cell = 64, stay = [];
  for (const q of trees) {
    const away = Math.hypot(q[0], q[1]) / 2, far = Math.max(0, away - FULL), room = Math.min(wide, 14 * Math.min(1, far / 500) + Math.max(0, wide - 14) * far / 3000), i = Math.floor(q[0] / cell), j = Math.floor(q[1] / cell);
    let free = true;
    for (let u = i - 1; free && u <= i + 1; u++) for (let v = j - 1; free && v <= j + 1; v++) for (const p of cells.get(u * 4096 + v) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < room) { free = false; break; }
    if (!free) continue;
    const k = i * 4096 + j;
    if (cells.has(k)) cells.get(k).push(q); else cells.set(k, [q]);
    stay.push(q);
  }
  return stay;
}
const tallest = [...[...spots.values()].map((q) => [...q, false]), ...[...groves.values()].map((q) => [...q, true])].sort((p, q) => q[2] - p[2] || p[0] - q[0] || p[1] - q[1]);
let low = 0, high = 64;
for (let i = 0; i < 9; i++) { const mid = (low + high) / 2; if (thinned(tallest, mid).length + standing.length > MOST) low = mid; else high = mid; }
const stay = thinned(tallest, high);
/** The survey has only heights. Tall narrow kinds and broad ones are mixed in evenly, so a wood isn't one shape: birch, lime and oak are the usual ones here. The woods outside the inner city have pines and spruces as well. */
const kind = ([x, y, tall, deep]) => {
  const r = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  if (deep && tall >= 10 && r > 0.65 && Math.hypot(x, y) / 2 > FULL) return CONE;
  return SHAPES.indexOf(r < 0.16 ? "slender" : r < 0.4 ? "oval" : r < 0.55 ? "spreading" : "round");
};
const fresh = stay.map((q) => [Math.round(q[0]), Math.round(q[1]), withShape(Math.round(Math.max(4, q[2]) * 10), kind(q))]);
const all = [...standing.map((t) => [t[0], t[1], withShape(Math.round(t[2] * 10), t.shape)]), ...fresh], out = Buffer.alloc(all.length * 6);
all.forEach((t, i) => t.forEach((v, k) => out.writeInt16LE(v, i * 6 + k * 2)));
writeFileSync(`${folder}trees.bin`, out);
const text = readFileSync(`${folder}place.json`, "utf8"); writeFileSync(`${folder}place.json`, text.replace(/("trees": )\d+/, `$1${all.length}`));
console.log(`${old.length} trees became ${all.length}: ${fresh.length} of ${spots.size + groves.size} in the survey, and ${standing.length} from the map. Far out they stand ${(high / 2).toFixed(1)} m apart.`);
