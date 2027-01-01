// Reapply the reviewed seasonal riverbed, dry-weather trace and tree corrections from SOURCES.md.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/alboraia/", import.meta.url);
const file = new URL("scene.json", root), manifest = new URL("place.json", root);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(manifest, "utf8"), place = JSON.parse(text);
const ledger = JSON.parse(readFileSync(new URL("./alboraia-carraixet.json", import.meta.url)));
assert.equal(place.id, "es/alboraia");
assert.deepEqual([place.center, scene.reach], [ledger.center, ledger.reach]);
const hash = createHash("sha256").update(JSON.stringify([scene.water, scene.fields])).digest("hex");
assert.equal(hash, ledger.before, "Water or vegetation changed. Recheck the channel before applying the trace.");
const treeFile = new URL("trees.bin", root);
const treeData = readFileSync(treeFile);
const digest = (data) => createHash("sha256").update(data).digest("hex");
assert.equal(digest(treeData), ledger.trees.before, "Tree file changed. Recheck the channel trees before applying the correction.");
const { trees, canopy, mappedTrees } = place.counts;
assert.deepEqual({ trees, canopy }, ledger.trees.counts);
assert.equal(treeData.length, trees * 6);
const keep = [];
let start = 0;
for (const [index, east, north, code] of ledger.trees.remove) {
  const offset = index * 6;
  assert.ok(Number.isInteger(index) && index >= mappedTrees && index < trees && offset >= start);
  assert.deepEqual([0, 2, 4].map((delta) => treeData.readInt16LE(offset + delta)), [east, north, code]);
  keep.push(treeData.subarray(start, offset));
  start = offset + 6;
}
keep.push(treeData.subarray(start));
const updatedTrees = Buffer.concat(keep);
assert.equal(digest(updatedTrees), ledger.trees.after);
place.counts.trees -= ledger.trees.remove.length;
place.counts.canopy -= ledger.trees.remove.length;
assert.equal(updatedTrees.length, place.counts.trees * 6);

scene.fields.push([3, ...ledger.bed]); // Tall grass in the intermittent channel.
scene.sand.push(ledger.channel); // Dry bed. Existing water covers the estuary.

// Match only the builder's reviewed 12 m defaults on intermittent river ways.
// Keep the non-intermittent mouth, all other water, and roads crossing the bed.
const removed = new Set();
for (const { index, sha256 } of ledger.dry) {
  assert.ok(Number.isInteger(index) && scene.water[index] && !removed.has(index));
  assert.equal(createHash("sha256").update(JSON.stringify(scene.water[index])).digest("hex"), sha256);
  removed.add(index);
}
scene.water = scene.water.filter((_, index) => !removed.has(index));
for (const { ring } of ledger.banks) scene.fields.push([3, ...ring]);

for (const credit of ledger.credits) {
  const earlier = place.sources.find((source) => source.url === credit.url);
  if (!earlier) place.sources.push(credit);
  else if (!earlier.used.includes(credit.used)) earlier.used += ". " + credit.used;
}
const block = JSON.stringify({ sources: place.sources }, null, 2).slice(2, -2);
const updated = text
  .replace(/^(    "trees": )\d+/m, (_, key) => key + place.counts.trees)
  .replace(/^(    "canopy": )\d+/m, (_, key) => key + place.counts.canopy)
  .replace(/^  "sources": [\s\S]*?(?=,?\n(?:  "|}))/m, () => block);
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(treeFile, updatedTrees);
writeFileSync(manifest, updated);
