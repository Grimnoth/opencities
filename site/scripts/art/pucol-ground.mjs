// Replay the final height checks in SOURCES.md on the reviewed inputs.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const folder = new URL("../../../places/es/pucol/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file)), original = readFileSync(manifest, "utf8");
const place = JSON.parse(original);
let text = original;
function update(item, key, value) {
  const prefix = JSON.stringify(key) + ": ";
  text = text.replace(prefix + JSON.stringify(item[key]), () => prefix + JSON.stringify(value));
  item[key] = value;
}
assert.equal(place.id, "es/pucol");
assert.deepEqual(place.center, [39.60484,-0.31871]);
assert.deepEqual([place.counts.recorded, place.counts.floors, place.counts.guessed],
  [1059, 15944, 1829]);
assert.equal(place.heights, "PNOA laser surveys provide heights for 1058 buildings (857 from 2023, 201 from 2009). Catastro supplies 14 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");

const changes = [
  { table: "buildings", row: ["w790339042",14,-9702,-1622,-9682,-1627,-9711,-1760,-9341,-1853,-9346,-1878,-9136,-1929,-9067,-1606,-9077,-1582,-9087,-1568,-9103,-1564,-9109,-1594,-9368,-1534,-9359,-1497,-9655,-1425], height: 15.0 },
  { table: "buildings", row: ["w1180495257",14,9772,7741,9902,7541,10304,7803,10174,8002], height: 15.0 },
  { table: "parts", row: [8,0,0,0,0,0,"","#a9a39a",92,"w94352428",441,-3580,889,-3762,845,-3874,872,-3883,861,-3914,909,-3935,924,-3907,1036,-3940,1053,-3879,1034,-3874,1054,-3828,1040,-3819,1053,-3793,1030,-3785,1038,-3750,1067,-3754,1086,-3625,1100,-3561,808,-3441,749,-3594,633,-3553,637,-3535,484,-3476], height: 10.5 },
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
  [69721,630], [69722,634], [70073,626], [70074,634], [70075,634], [70076,634],
  [70077,636], [70424,626], [70425,626], [70426,630], [70427,634], [70428,635],
  [70429,636], [70430,637], [70431,637], [70776,628], [70777,628], [70778,629],
  [70779,636], [70780,636], [70781,637], [70782,637], [70783,637], [70784,636],
  [71128,634], [71129,632], [71130,637], [71131,637], [71132,637], [71133,636],
  [71134,637], [71135,637], [71136,636], [71480,635], [71481,635], [71482,636],
  [71483,636], [71484,636], [71485,636], [71486,634], [71487,630], [71488,635],
  [71836,636], [71837,635], [71838,631], [71839,627], [71840,630], [72190,626],
  [72191,628], [72192,626],
  // w1180495257
  [18286,79], [18636,78], [18637,80], [18638,75], [18639,74], [18987,78],
  [18988,78], [18989,77], [18990,72], [18991,74], [18992,73], [19337,80],
  [19338,78], [19339,77], [19340,77], [19341,63], [19342,63], [19343,63],
  [19689,74], [19690,75], [19691,67], [19692,63], [19693,64], [19694,63],
  [20042,74], [20043,63], [20044,63], [20394,72], [20395,63],
  // w94352428
  [81143,117], [81144,116], [81148,115], [81495,116], [81496,114], [81497,115],
  [81500,113], [81501,116], [81502,115], [81503,115], [81848,111], [81849,110],
  [81850,111], [81851,112], [81852,112], [81853,109], [81854,115], [81855,110],
  [81856,107], [82203,107], [82204,106], [82205,107], [82206,107], [82207,106],
  [82208,106], [82557,107], [82558,108], [82559,107], [82910,108], [82911,107],
  [83261,109], [83262,108], [83263,107],
];
assert.equal(createHash("sha256").update(JSON.stringify(scene.hills)).digest("hex"),
  "6d5600938eab044fe58cf7760679bd9f65828aafa0841164ce72313752791638");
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

update(place, "heights", "PNOA laser surveys provide heights for 1061 buildings (860 from 2023, 201 from 2009). Catastro supplies 14 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.");
update(place.counts, "recorded", 1062);
update(place.counts, "floors", 15944);
update(place.counts, "guessed", 1826);
assert.deepEqual(JSON.parse(text), place);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, text);
