// Replay the final height checks in SOURCES.md on the reviewed inputs.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const folder = new URL("../../../places/es/massamagrell/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file)), original = readFileSync(manifest, "utf8");
const place = JSON.parse(original);
let text = original;
function update(item, key, value) {
  const prefix = JSON.stringify(key) + ": ";
  text = text.replace(prefix + JSON.stringify(item[key]), () => prefix + JSON.stringify(value));
  item[key] = value;
}
assert.equal(place.id, "es/massamagrell");
assert.deepEqual(place.center, [39.56391,-0.33529]);
assert.deepEqual([place.counts.recorded, place.counts.floors, place.counts.guessed],
  [2275, 10694, 3004]);
assert.equal(place.heights, "PNOA laser surveys provide heights for 2270 buildings (2004 from 2023, 266 from 2009). Catastro supplies 27 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");

const changes = [
  { table: "buildings", row: ["w532075259",8,5481,-4287,5206,-4102,5084,-4285,5358,-4469], height: 17.0 },
  { table: "buildings", row: ["w790339042",14,-6862,7490,-6841,7486,-6871,7352,-6501,7259,-6506,7235,-6295,7184,-6227,7507,-6237,7531,-6247,7545,-6262,7549,-6269,7519,-6528,7578,-6518,7616,-6815,7688], height: 15.0 },
  { table: "parts", row: [8,0,0,0,0,0,"","#a9a39a",24,"w94352428",3287,5532,3736,5351,3691,5239,3718,5230,3707,5198,3755,5178,3770,5206,3882,5173,3899,5233,3880,5239,3901,5285,3886,5294,3899,5320,3877,5327,3884,5362,3914,5359,3932,5487,3947,5552,3654,5671,3595,5519,3479,5559,3483,5578,3330,5636], height: 10.5 },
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
  // w532075259
  [62981,30], [63276,30], [63277,30], [63278,30], [63571,29], [63572,30],
  [63573,30], [63574,30], [63575,30], [63576,29], [63868,31], [63869,30],
  [63870,31], [63871,32], [63872,32], [64165,30], [64166,31], [64167,31],
  [64168,31], [64463,32],
  // w790339042
  [8329,626], [8330,634], [8331,634], [8625,626], [8626,630], [8627,635],
  [8628,634], [8629,635], [8921,626], [8922,626], [8923,635], [8924,635],
  [8925,636], [8926,637], [8927,637], [8928,637], [9217,630], [9218,630],
  [9219,637], [9220,636], [9221,637], [9222,637], [9223,637], [9224,637],
  [9513,635], [9514,637], [9515,637], [9516,637], [9517,636], [9518,636],
  [9519,637], [9520,636], [9521,636], [9809,634], [9810,636], [9811,636],
  [9812,635], [9813,636], [9814,635], [9815,630], [9816,634], [9817,635],
  [10109,635], [10110,634], [10111,626], [10112,627], [10113,630], [10408,626],
  [10409,629],
  // w94352428
  [17960,116], [17961,116], [17965,117], [17966,115], [18255,114], [18256,111],
  [18257,113], [18258,113], [18259,112], [18260,113], [18261,113], [18262,115],
  [18263,115], [18264,114], [18553,110], [18554,110], [18555,109], [18556,108],
  [18557,107], [18558,107], [18559,110], [18560,106], [18852,106], [18853,107],
  [18854,107], [18855,107], [18856,106], [19150,108], [19151,108], [19152,108],
  [19446,109], [19447,107], [19448,106], [19742,108], [19743,108], [19744,106],
];
assert.equal(createHash("sha256").update(JSON.stringify(scene.hills)).digest("hex"),
  "cc06837f06d09fc66a7a296f312b5a7527b9f74d228f27a7a63cf748a4be7ffc");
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

update(place, "heights", "PNOA laser surveys provide heights for 2273 buildings (2007 from 2023, 266 from 2009). Catastro supplies 27 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");
update(place.counts, "recorded", 2278);
update(place.counts, "floors", 10693);
update(place.counts, "guessed", 3002);
assert.deepEqual(JSON.parse(text), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, text);
