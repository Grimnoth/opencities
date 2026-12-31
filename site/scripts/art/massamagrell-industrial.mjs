// Split the industrial outlines reviewed in SOURCES.md after the height passes.
// The ledger stores heights and local coordinates in half metres.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ledger = readFileSync(new URL(import.meta.url.replace(/\.mjs$/, ".json")));
assert.equal(createHash("sha256").update(ledger).digest("hex"), "162fbdfffb20d95386163a6792deaf7060fbff7ab39ed5e2673769fca4f48a2f", "Review the roof partitions again");
const { slug, center, changes } = JSON.parse(ledger);
const folder = new URL("../../../places/es/" + slug + "/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file)), text = readFileSync(manifest, "utf8"), place = JSON.parse(text);
const facts = JSON.parse(readFileSync(new URL("facts.json", folder)));
assert.equal(place.id, "es/" + slug);
assert.deepEqual(place.center, center);
assert.equal(place.counts.sections, scene.parts.length);
const landmarks = new Set(place.landmarks.flatMap(item => [item.id, ...(item.also ?? [])]));
const moved = new Set();
let group = scene.parts.reduce((n, row) => Math.max(n, row[8]), 0);
for (const { table, source, sections } of changes) {
  const part = table === "parts", id = source[part ? 9 : 0];
  const matches = [...scene.parts.filter(row => row[9] === id), ...scene.buildings.filter(row => row[0] === id)];
  assert.deepEqual(matches, [source], "Expected the original industrial outline " + id);
  assert(!landmarks.has(id) && !existsSync(new URL("buildings/" + id + ".json", folder)));
  assert(facts[id]?.height == null && facts[id]?.floors == null);
  const index = scene[table].indexOf(matches[0]);
  assert(index >= 0);
  const style = part ? source.slice(1, 10) : [0, 0, 0, 0, 0, "", "", ++group, id];
  const rows = sections.map(([top, ...ring]) => [top, ...style, ...ring]);
  if (part) scene.parts.splice(index, 1, ...rows);
  else {
    assert(scene.joinedFrom == null || index < scene.joinedFrom);
    moved.add(id);
    scene.parts.push(...rows);
  }
}
// Preserve the original render numbers and the joined-house suffix.
if (moved.size) {
  const old = new Set(scene.gone ?? []), gone = [...old];
  let at = -1;
  scene.buildings = scene.buildings.filter(([id]) => {
    do at++; while (old.has(at));
    if (!moved.has(id)) return true;
    gone.push(at);
    return false;
  });
  scene.gone = gone.sort((a, b) => a - b);
  if (scene.joinedFrom != null) scene.joinedFrom -= moved.size;
}
// One OSM building remains one building. Keep it in the estimated count
// because some edge sections still retain their original height.
place.counts.sections = scene.parts.length;
const updated = text.replace(/"sections": \d+/, '"sections": ' + place.counts.sections);
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, updated);
