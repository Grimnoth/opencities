// Replay the final height checks in SOURCES.md on the reviewed inputs.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const folder = new URL("../../../places/es/alboraia/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file)), original = readFileSync(manifest, "utf8");
const place = JSON.parse(original);
let text = original;
function update(item, key, value) {
  const prefix = JSON.stringify(key) + ": ";
  text = text.replace(prefix + JSON.stringify(item[key]), () => prefix + JSON.stringify(value));
  item[key] = value;
}
assert.equal(place.id, "es/alboraia");
assert.deepEqual(place.center, [39.51,-0.342]);
assert.deepEqual([place.counts.recorded, place.counts.floors, place.counts.guessed],
  [2069, 2890, 4289]);
assert.equal(place.heights, "PNOA laser surveys provide heights for 2066 buildings (1815 from 2023, 1 from 2015, 250 from 2009). Catastro supplies 37 floor counts, 13 in the first pass and 24 in the follow-up. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");

const changes = [
  { table: "parts", row: [22,0,0,0,0,0,"","#bd8a70",3322,"w887921824",-976,3487,-954,3474,-923,3536,-941,3547], height: 10.5 },
];
for (const { table, row, height } of changes) {
  const part = table === "parts", key = part ? 9 : 0;
  const matches = scene[table].filter(r => r[key] === row[key]);
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0], row);
  matches[0][part ? 0 : 1] = height * 2;
}

update(place, "heights", "PNOA laser surveys provide heights for 2067 buildings (1816 from 2023, 1 from 2015, 250 from 2009). Catastro supplies 36 floor counts, 12 in the first pass and 24 in the follow-up. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");
update(place.counts, "recorded", 2070);
update(place.counts, "floors", 2889);
update(place.counts, "guessed", 4289);
assert.deepEqual(JSON.parse(text), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, text);
