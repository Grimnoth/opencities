// Replay the final height checks in SOURCES.md on the reviewed inputs.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const folder = new URL("../../../places/es/montcada/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file)), original = readFileSync(manifest, "utf8");
const place = JSON.parse(original);
let text = original;
function update(item, key, value) {
  const prefix = JSON.stringify(key) + ": ";
  text = text.replace(prefix + JSON.stringify(item[key]), () => prefix + JSON.stringify(value));
  item[key] = value;
}
assert.equal(place.id, "es/montcada");
assert.deepEqual(place.center, [39.56152,-0.40926]);
assert.deepEqual([place.counts.recorded, place.counts.floors, place.counts.guessed],
  [1709, 15291, 2024]);
assert.equal(place.heights, "PNOA laser surveys provide heights for 1700 buildings (1308 from 2023, 392 from 2009). Catastro supplies 35 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");

const changes = [
  { table: "buildings", row: ["w790339042",14,5834,8022,5855,8018,5825,7884,6195,7791,6190,7767,6401,7716,6469,8039,6459,8063,6449,8077,6434,8081,6427,8051,6169,8110,6178,8148,5881,8220], height: 15.0 },
  { table: "buildings", row: ["w439649532",14,2371,8258,2457,7996,2758,8095,2712,8235,2780,8257,2752,8340,2700,8323,2687,8363], height: 11.0 },
];
for (const { table, row, height } of changes) {
  const part = table === "parts", key = part ? 9 : 0;
  const matches = scene[table].filter(r => r[key] === row[key]);
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0], row);
  matches[0][part ? 0 : 1] = height * 2;
}

// Pairs of vertex index and corrected decimetres above the grid datum.
const pads = [
  // w790339042
  [4540,506], [4541,514], [4542,514], [4543,514], [4827,506], [4828,509],
  [4829,515], [4830,514], [4831,516], [5114,506], [5115,507], [5116,515],
  [5117,515], [5118,516], [5119,517], [5120,517], [5121,517], [5401,510],
  [5402,510], [5403,517], [5404,516], [5405,517], [5406,517], [5407,517],
  [5408,517], [5688,516], [5689,517], [5690,517], [5691,517], [5692,516],
  [5693,516], [5694,516], [5695,516], [5696,516], [5976,517], [5977,516],
  [5978,515], [5979,516], [5980,514], [5981,509], [5982,513], [5983,514],
  [6267,513], [6268,507], [6269,507], [6270,509], [6556,506], [6557,508],
  // w439649532
  [3912,594], [3913,593], [3914,593], [3915,593], [3916,594], [3917,594],
  [4199,594], [4200,593], [4201,593], [4202,591], [4203,587], [4486,594],
  [4487,594], [4488,593], [4489,588], [4490,587], [4773,594], [4774,594],
  [4775,593], [4776,593], [4777,593], [5061,593], [5062,592],
];
assert.equal(createHash("sha256").update(JSON.stringify(scene.hills)).digest("hex"),
  "915c16ee25688a30858540614eed922d2669a94382f9e9e0ef94a72761499117");
const steps = scene.hills.steps;
let elevation = 0;
const grid = steps.map(delta => elevation += delta);
for (const [index, level] of pads) {
  assert.ok(grid[index] - level > 10);
  grid[index] = level;
}
scene.hills.steps = grid.map((level, i) => level - (grid[i - 1] ?? 0));
const survey = place.sources.find(s => s.url?.endsWith("Serie=LIDA3"));
update(survey, "used", survey.used + ". Local ground corrections beneath industrial roofs");

update(place, "heights", "PNOA laser surveys provide heights for 1702 buildings (1310 from 2023, 392 from 2009). Catastro supplies 35 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");
update(place.counts, "recorded", 1711);
update(place.counts, "floors", 15291);
update(place.counts, "guessed", 2022);
assert.deepEqual(JSON.parse(text), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, text);
