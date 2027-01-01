// The trees of the center as they stand in the street, after brisbane-heritage-trees.mjs. Run from the repository root:
//   node site/scripts/art/brisbane-planting.mjs [place folder]
// Each brisbane-planting-*.mjs lists `felled`, rings of [lat, lon] where the map's typical trees go, and `planted`,
// rows of [lat, lon, height in meters] with a shape from tree-shapes.mjs. A felled ring never takes a planted tree.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const place = process.argv[2] ?? "places/au/brisbane", file = join(place, "trees.bin"), about = join(place, "place.json");
const { exact } = project(JSON.parse(readFileSync(about, "utf8")).center), spot = ([lat, lon]) => exact({ lat, lon });
const lists = [];
for (const area of ["squares", "towers", "mall", "gardens"]) {
  const list = new URL(`./brisbane-planting-${area}.mjs`, import.meta.url);
  if (existsSync(list)) lists.push(await import(list.href));
}
const data = readFileSync(file), old = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
const rings = lists.flatMap((l) => l.felled ?? []).map((f) => f.ring.map(spot));
const trees = [];
let felled = 0;
for (let i = 0; i < old.length; i += 3) {
  if (rings.some((r) => inside([old[i], old[i + 1]], r))) felled++;
  else trees.push([old[i], old[i + 1], old[i + 2]]);
}
let added = 0;
for (const { shape, at } of lists.flatMap((l) => l.planted ?? [])) for (const [lat, lon, high] of at) {
  const [x, y] = spot([lat, lon]).map(Math.round), tree = [x, y, withShape(Math.round(high * 10), shape)];
  // A typical tree within 2 m is the same tree, so it changes its shape and doesn't get a twin.
  const twin = trees.findIndex(([a, b]) => (a - x) ** 2 + (b - y) ** 2 <= 4 ** 2);
  if (twin < 0) { trees.push(tree); added++; } else trees[twin] = tree;
}
// Replacing a planting can change insertion order between builds.
trees.sort(([x, y, t], [a, b, u]) => x - a || y - b || t - u);
writeFileSync(file, Buffer.from(Int16Array.from(trees.flat()).buffer));
const said = readFileSync(about, "utf8");
writeFileSync(about, said.replace(/("trees": ?)\d+/, `$1${trees.length}`));
console.log(`Brisbane planting: ${felled} typical trees gone, ${added} new ones, ${trees.length} in all.`);
