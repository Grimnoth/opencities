// Apply after the recorded surveys. Each original OSM row stays one selectable building.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("../../../places/es/alboraia/", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const bytes = readFileSync(new URL("./alboraia-blocks.json", import.meta.url));
assert.equal(createHash("sha256").update(bytes).digest("hex"), "d5eb32bb5a83558976554aac28972829ffdb4b91228628e020e563ebb2585c46");
const ledger = JSON.parse(bytes);
const scene = JSON.parse(read("scene.json")), manifest = read("place.json");
const place = JSON.parse(manifest), facts = JSON.parse(read("facts.json"));
const protectedIds = new Set(place.landmarks.flatMap(item => [item.id, ...(item.also ?? [])]));
const expected = new Set(Object.keys(ledger));
const matches = new Map();
for (const [table, index] of [[scene.buildings, 0], [scene.parts, 9]]) {
  for (const row of table) {
    const id = row[index];
    if (!expected.has(id)) continue;
    if (matches.has(id)) throw Error("Expected the original aggregate footprint for " + id);
    matches.set(id, row);
  }
}
assert.equal(place.id, "es/alboraia");
assert.equal(place.counts.sections, scene.parts.length);
assert.equal(matches.size, expected.size);
let group = scene.parts.reduce((n, r) => Math.max(n, r[8]), 0);
const remove = new Set();
function twiceArea(points) {
  let a = 0;
  assert(points.length >= 6 && points.length % 2 === 0 && points.every(Number.isInteger));
  for (let i = 0; i < points.length; i += 2) {
    const j = (i + 2) % points.length;
    a += points[i] * points[j + 1] - points[i + 1] * points[j];
  }
  assert(a !== 0);
  return Math.abs(a);
}
const replacements = new Map();
for (const [id, {before, sections, fallback}] of Object.entries(ledger)) {
  const row = matches.get(id);
  assert.deepEqual(row, before, "Expected the original aggregate footprint for " + id);
  assert(/^w[0-9]+$/.test(id) && !protectedIds.has(id) && !facts[id]);
  assert(!existsSync(new URL("buildings/" + id + ".json", root)));
  const plain = id === row[0];
  const finish = plain ? [0, "", "", ++group, id] : row.slice(5, 10);
  if (!plain) assert(row.slice(1, 5).every(n => n === 0));
  assert(fallback.every(i => Number.isInteger(i) && i >= 0 && i < sections.length));
  let area = 0;
  const output = sections.map(([high, ...ring]) => {
    assert(Number.isInteger(high) && high >= 6 && high <= 72);
    area += twiceArea(ring);
    return [high, 0, 0, 0, 0, ...finish, ...ring];
  });
  assert.equal(area, twiceArea(row.slice(plain ? 2 : 10)));
  if (plain) {
    assert(scene.joinedFrom == null || scene.buildings.indexOf(row) < scene.joinedFrom, "Cannot move a joined building");
    remove.add(row);
    scene.parts.push(...output);
  } else replacements.set(row, output);
}
scene.parts = scene.parts.flatMap(row => replacements.get(row) ?? [row]);
// Retain the renderer's variation seed for every unaffected neighbour.
const old = new Set(scene.gone ?? []), gone = [...old];
let at = -1;
scene.buildings = scene.buildings.filter(row => {
  do at++; while (old.has(at));
  if (!remove.has(row)) return true;
  gone.push(at);
  return false;
});
if (remove.size) scene.gone = gone.sort((a, b) => a - b);
if (scene.joinedFrom != null) scene.joinedFrom -= remove.size;
const updated = manifest.replace(/"sections": \d+/, '"sections": ' + scene.parts.length);
assert.equal(JSON.parse(updated).counts.sections, scene.parts.length);
writeFileSync(new URL("scene.json", root), JSON.stringify(scene) + (read("scene.json").endsWith("\n") ? "\n" : ""));
writeFileSync(new URL("place.json", root), updated);
