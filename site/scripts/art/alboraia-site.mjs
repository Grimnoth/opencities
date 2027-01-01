// Replay the Alcampo survey check in SOURCES.md last.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../places/es/alboraia/", import.meta.url);
const file = new URL("scene.json", root), metadata = new URL("place.json", root);
const data = readFileSync(file), text = readFileSync(metadata, "utf8");
const scene = JSON.parse(data), place = JSON.parse(text);
assert.equal(place.id, "es/alboraia");
assert.equal(createHash("sha256").update(data).digest("hex"),
  "91f04ed0d1411f47f986a40e446e79d4a2250a1f6bbab9040a0b674e2a85e6d7");
const row = scene.buildings.find(b => b[0] === "w30093279");
assert.equal(row[1], 8);
row[1] = 17; // 8.5 m in half-metre units

// Terrain index, expected level and corrected level in decimetres above the datum.
const changes = [
  [22259,120,41], [22260,125,40], [22261,128,40], [22460,120,42], [22461,125,42],
  [22462,129,42], [22660,117,40], [22661,121,41], [22662,126,42], [22663,115,42],
  [22861,118,40], [22862,123,40], [22863,127,42], [22864,104,42], [23062,119,40],
  [23063,124,41], [23064,128,42], [23065,97,42], [23264,60,41], [23265,128,41],
  [23266,64,41],
];
let level = 0;
const grid = scene.hills.steps.map(step => level += step);
for (const [index, before, after] of changes) {
  assert.equal(grid[index], before);
  grid[index] = after;
}
scene.hills.steps = grid.map((z, i) => z - (grid[i - 1] ?? 0));

const factsFile = new URL("facts.json", root);
const factsText = readFileSync(factsFile, "utf8"), facts = JSON.parse(factsText);
assert.equal(facts.w30093279.height, 4);
facts.w30093279.height = 8.5;
const revised = factsText.replace('"w30093279":{"name":"Alcampo","height":4,',
  '"w30093279":{"name":"Alcampo","height":8.5,');
assert.deepEqual(JSON.parse(revised), facts);

assert.equal(place.counts.recorded, 2071);
assert.equal(place.counts.floors, 2889);
place.counts.recorded++;
place.counts.floors--;
place.heights = "PNOA laser surveys provide heights for 2069 buildings (1818 from 2023, 1 from 2015, 250 from 2009). Catastro supplies 36 floor counts, 12 in the first pass and 24 in the follow-up. Other heights use mapped values, floors or estimates. Older surveys may predate construction.";
const updated = text.replace(/^  "(counts|heights)": [\s\S]*?(?=,?\n(?:  "|}))/gm,
  (_, key) => JSON.stringify({ [key]: place[key] }, null, 2).slice(2, -2));
assert.deepEqual(JSON.parse(updated), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(metadata, updated);
writeFileSync(factsFile, revised);
