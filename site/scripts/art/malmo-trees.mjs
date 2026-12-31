// The trees of Malmö, one for each treetop in an open map of tree heights. OpenStreetMap has few of them, so streets, yards, parks and the beach stood bare.
// Run with: node site/scripts/art/malmo-trees.mjs, after npm run new, malmo-ground.mjs and malmo.mjs. It changes only trees.bin and the number of trees in place.json. Trees whose kind is on OpenStreetMap stay, so run it on the trees that the builder wrote, not on its own.
import { readFileSync, writeFileSync } from "node:fs";
import { crownsIn, freeCrowns } from "../../../packages/opencities/src/builder/crowns.mjs";
import { boxOf, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { SHAPES, shapeIn, tallOf, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { chance, folder, from, ground, read, to } from "./malmo-kit.mjs";
import { pairs, shore } from "./stockholm-shore.mjs";

/** The most trees on the map, and how far from the center every one of them stands, in meters. Farther out they make room, evenly. */
const MOST = 80000, FULL = 1600;
const scene = read("scene.json"), h = read("place.json").reach * 2, file = readFileSync(`${folder}trees.bin`);
const old = Array.from({ length: file.length / 6 }, (_, i) => [0, 2, 4].map((k) => file.readInt16LE(i * 6 + k))), known = old.filter((t) => shapeIn(t[2])).map(([x, y, t]) => Object.assign([x, y, tallOf(t) / 10], { shape: shapeIn(t) }));
const [a, b] = [from([-h, -h]), from([h, h])], crowns = await crownsIn([a.lat, a.lon, b.lat, b.lon], ["1202100100", "1202100101", "1202100102", "1202100103"]);
const buildings = [...scene.buildings.map((r) => r.slice(2)), ...scene.parts.map((p) => p.slice(10)), ...scene.stadiums.map((s) => s.slice(2))].map((r) => ({ ring: pairs(r) }));
const tracks = read("rails.json").tracks.flatMap(([, x, y, z, ...steps]) => {
  const lines = [];
  for (let i = 0; i < steps.length; i += 3) { const [u, v, w] = [x + steps[i], y + steps[i + 1], z + steps[i + 2]], p = [x / 5, y / 5], q = [u / 5, v / 5]; if (z / 10 > ground(p) - 2 || w / 10 > ground(q) - 2) lines.push([5, ...p, ...q]); [x, y, z] = [u, v, w]; }
  return lines;
});
// The landmarks stand in for their buildings, so their roofs say where no tree can stand. In decimeters, with the height second. Each spot is a meter wide.
const roofs = new Set();
for (const { corners: c, faces } of scene.models) {
  const at = [], sum = [0, 0, 0]; for (let i = 0; i < c.length; i += 3) at.push([0, 1, 2].map((k) => (sum[k] += c[i + k])));
  for (const [, , ...f] of faces) for (let i = 0; i < f.length; i += 3) {
    const t = [f[i], f[i + 1], f[i + 2]].map((k) => at[k]), ring = t.map(([x, , z]) => [x / 5, z / 5]), [x0, y0, x1, y1] = boxOf(ring).map((v) => Math.round(v / 2));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (inside([x * 2, y * 2], ring)) roofs.add(x * 65536 + y);
  }
}
const roofed = ([x, y]) => { const u = Math.round(x / 2), v = Math.round(y / 2); return [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => roofs.has((u + i) * 65536 + v + j))); }, wetAt = shore(scene);
const { spots, groves, standing } = freeCrowns(crowns, { to, h, wetAt: (q) => wetAt(q) || roofed(q), buildings, roads: [...scene.roads, ...tracks], decks: scene.decks, trees: known, green: [[[-h, -h], [h, -h], [h, h], [-h, h]]] });
/** Leaves out trees that stand too close to a taller one. The room between them grows to `wide`, in half meters. */
function thinned(trees, wide) {
  const cells = new Map(), cell = 64, stay = [];
  for (const q of trees) {
    const far = Math.max(0, Math.hypot(q[0], q[1]) / 2 - FULL), room = Math.min(wide, 14 * Math.min(1, far / 500) + (Math.max(0, wide - 14) * far) / 2000), i = Math.floor(q[0] / cell), j = Math.floor(q[1] / cell); let free = true;
    for (let u = i - 1; free && u <= i + 1; u++) for (let v = j - 1; free && v <= j + 1; v++) for (const p of cells.get(u * 4096 + v) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < room) { free = false; break; }
    if (!free) continue; const k = i * 4096 + j; if (cells.has(k)) cells.get(k).push(q); else cells.set(k, [q]); stay.push(q);
  }
  return stay;
}
const tallest = [...spots.values(), ...groves.values()].sort((p, q) => q[2] - p[2] || p[0] - q[0] || p[1] - q[1]); let low = 0, high = 64;
for (let i = 0; i < 9; i++) { const mid = (low + high) / 2; if (thinned(tallest, mid).length + standing.length > MOST) low = mid; else high = mid; }
/** The survey has only heights. The usual kinds here are broad: lime, elm, beech, chestnut and maple, with some narrow ones. */
const kind = ([x, y]) => { const r = chance(x, y); return SHAPES.indexOf(r < 0.1 ? "slender" : r < 0.35 ? "oval" : r < 0.55 ? "spreading" : "round"); };
const fresh = thinned(tallest, high).map((q) => [Math.round(q[0]), Math.round(q[1]), withShape(Math.round(Math.max(3, q[2]) * 10), kind(q))]);
const all = [...standing.map((t) => [t[0], t[1], withShape(Math.round(t[2] * 10), t.shape)]), ...fresh], out = Buffer.alloc(all.length * 6);
all.forEach((t, i) => t.forEach((v, k) => out.writeInt16LE(v, i * 6 + k * 2))); writeFileSync(`${folder}trees.bin`, out);
writeFileSync(`${folder}place.json`, readFileSync(`${folder}place.json`, "utf8").replace(/("trees": )\d+/, `$1${all.length}`));
console.log(`${old.length} trees became ${all.length}: ${fresh.length} of ${spots.size + groves.size} in the survey, and ${standing.length} from the map. Far out they stand ${(high / 2).toFixed(1)} m apart.`);
