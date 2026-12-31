// Reapply the reviewed seasonal riverbed from SOURCES.md.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/massamagrell/", import.meta.url);
const file = new URL("scene.json", root), manifest = new URL("place.json", root);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(manifest, "utf8"), place = JSON.parse(text);
const ledger = JSON.parse(readFileSync(new URL("./massamagrell-carraixet.json", import.meta.url)));
assert.equal(place.id, "es/massamagrell");
assert.deepEqual([place.center, scene.reach], [ledger.center, ledger.reach]);
const hash = createHash("sha256").update(JSON.stringify([scene.water, scene.fields])).digest("hex");
assert.equal(hash, ledger.before, "Water or vegetation changed. Recheck the channel before applying the trace.");
for (const bed of ledger.beds) scene.fields.push([3, ...bed]); // Tall grass in the intermittent channel.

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
const updated = text.replace(/^  "sources": [\s\S]*?(?=,?\n(?:  "|}))/m, () => block);
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, updated);
