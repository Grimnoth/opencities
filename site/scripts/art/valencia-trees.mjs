// Run after rebuilding Valencia. Only use the Benimaclet survey so trees elsewhere keep their shapes.
import { readFileSync, writeFileSync } from "node:fs";
import city from "../../../packages/opencities/src/builder/cities/es-valencia.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { shapeTrees } from "../../../packages/opencities/src/builder/tree-shapes.mjs";
import { shapeIn, SHAPES } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const folder = new URL("../../../places/es/valencia/", import.meta.url);
const file = new URL("trees.bin", folder), manifest = new URL("place.json", folder);
const text = readFileSync(manifest, "utf8"), place = JSON.parse(text), p = project(place.center);
const bytes = readFileSync(file), rows = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
const trees = await city.survey.read(), named = shapeTrees(rows, trees.map((t) => [...p.exact(t), t.shape]), true);
const counts = {};
for (let i = 2; i < rows.length; i += 3) {
  if (shapeIn(rows[i])) named[i] = rows[i];
  if (named[i] === rows[i]) continue;
  const kind = SHAPES[shapeIn(named[i])];
  counts[kind] = (counts[kind] ?? 0) + 1;
}
writeFileSync(file, Buffer.from(named.buffer));
if (!place.sources.some((s) => s.url === city.survey.source.url)) {
  const format = (sources) => JSON.stringify(sources, null, 2).replaceAll("\n", "\n  ");
  const updated = text.replace(format(place.sources), format([...place.sources, city.survey.source]));
  if (updated === text) throw new Error("Could not add the inventory credit to place.json");
  writeFileSync(manifest, updated);
}
console.log(trees.length, "inventory records in Benimaclet. New tree shapes:", counts);
