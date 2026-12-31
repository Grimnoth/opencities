// Apply the reviewed OSM plot outlines after the other local edits in LESSONS.md.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/massamagrell/", import.meta.url);
const file = new URL("scene.json", root), manifest = new URL("place.json", root);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(manifest, "utf8"), place = JSON.parse(text);
const ledger = JSON.parse(readFileSync(new URL("./massamagrell-plots.json", import.meta.url)));
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
assert.equal(place.id, "es/massamagrell");
assert.deepEqual([place.center, scene.reach], [ledger.center, ledger.reach]);
assert.equal(digest(scene.fields), ledger.before, "Expected the original plots. Recheck borders and the dry riverbed before applying the field pass.");
const removed = new Set(ledger.drop);
assert.equal(removed.size, ledger.drop.length);
for (const index of removed) {
  const plot = scene.fields[index];
  // Never erase a reviewed seasonal riverbed or a non-rectangular plot.
  assert.ok(Number.isInteger(index) && plot?.length === 9 && [0, 1, 2].includes(plot[0]));
}
scene.fields = scene.fields.filter((_, i) => !removed.has(i));
for (const row of [...ledger.fragments, ...Object.values(ledger.mapped)]) {
  assert.ok(row.length >= 7 && row.length % 2 === 1 && [0, 1, 2].includes(row[0]) && row.every(Number.isInteger));
  scene.fields.push(row);
}
assert.equal(digest(scene.fields), ledger.after, "Plot geometry differs from the checked result.");

for (const [url, note] of ledger.credits) {
  const source = place.sources.find(s => s.url === url);
  assert.ok(source, "Retain the original plot credits.");
  if (!source.used.includes(note)) source.used += ". " + note;
}
const block = JSON.stringify({ sources: place.sources }, null, 2).slice(2, -2);
const updated = text.replace(/^  "sources": [\s\S]*?(?=,?\n(?:  "|}))/m, () => block);
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, updated);
