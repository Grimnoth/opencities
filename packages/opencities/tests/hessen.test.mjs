import assert from "node:assert/strict";
import { test } from "node:test";
import { photoKey } from "../src/builder/ground.mjs";
import { listed, middleOf, readBuilding, roofColor } from "../src/builder/hessen.mjs";

const solid = (m, x, tag, type = 1000) => `<bldg:${tag} gml:id="a"><bldg:roofType>${type}</bldg:roofType><bldg:measuredHeight uom="urn:adv:uom:m">${m}</bldg:measuredHeight><bldg:boundedBy><bldg:GroundSurface gml:id="g"><gml:exterior><gml:LinearRing gml:id="r"><gml:posList srsDimension="3">${x} 5614000 200 ${x + 10} 5614000 200 ${x + 10} 5614010 200 ${x} 5614010 200 ${x} 5614000 200</gml:posList></gml:LinearRing></gml:exterior></bldg:GroundSurface></bldg:boundedBy></bldg:${tag}>`;

test("a building gives its height and outline, and one in parts gives each part", () => {
  assert.deepEqual(readBuilding(solid(12.5, 450000, "Building")).map((q) => [q.m, q.ring.length]), [[12.5, 4]]);
  const church = readBuilding(`<bldg:Building gml:id="c"><bldg:consistsOfBuildingPart>${solid(14, 450000, "BuildingPart")}</bldg:consistsOfBuildingPart><bldg:consistsOfBuildingPart>${solid(38, 450010, "BuildingPart")}</bldg:consistsOfBuildingPart></bldg:Building>`);
  assert.deepEqual(church.map((q) => q.m), [14, 38]);
  assert.equal(readBuilding(solid(0.4, 450000, "Building")).length, 0);
  // A spot in the west of Herborn, on both grids.
  const [lon, lat] = church[0].ring[0];
  assert.ok(Math.abs(lon - 8.29) < 0.01 && Math.abs(lat - 50.67) < 0.01, `${lon} ${lat}`);
});

test("the end of a zip lists its files", () => {
  const name = "dgm1_32_450_5614_1_he.tif", row = Buffer.alloc(46 + name.length), end = Buffer.alloc(22);
  row.writeUInt32LE(0x02014b50, 0); row.writeUInt16LE(8, 10); row.writeUInt32LE(2000, 20); row.writeUInt16LE(name.length, 28); row.writeUInt32LE(77, 42); row.write(name, 46);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(row.length, 12);
  assert.deepEqual(listed(Buffer.concat([Buffer.alloc(100), row, end])), [{ name, packed: true, size: 2000, from: 77 }]);
  assert.throws(() => listed(Buffer.alloc(50)), /isn't a zip/);
});

test("a roof takes its color from its sunny side, not from the shade or a tree", () => {
  const ring = [[0, 0], [12, 0], [12, 12], [0, 12]], roof = (c) => (x, y) => (y > 10 ? [60, 110, 50] : x < 8 ? c : [30, 34, 44]), rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const slate = rgb(roofColor(ring, roof([192, 184, 172]))), tiles = rgb(roofColor(ring, roof([205, 150, 122]))), hall = rgb(roofColor(ring, roof([192, 184, 172]), false));
  assert.ok(Math.max(...slate) - Math.min(...slate) <= 12 && slate[0] < 125, `${slate}`);
  assert.ok(tiles[0] > tiles[2] + 50, `${tiles}`);
  assert.ok(hall[0] > slate[0] + 40, `${hall}`);
  assert.equal(roofColor(ring, () => [30, 34, 44]), undefined);
  assert.equal(roofColor(ring, () => null), undefined);
});

test("Herborn has Hesse's photo, not the one of the state next to it", () => {
  assert.equal(photoKey("de", [50.683, 8.303]), "hessen");
  assert.equal(photoKey("de", [51.82, 8.14]), "nrw");
});

test("a bridge's height leaves out a lamp, and the uneven top of a tree is no road", () => {
  let n = 0;
  const from = (list) => { n = 0; return middleOf(() => list[n++])(50.68, 8.3); };
  assert.equal(from([95, 95.1, 95, 101, 95.1, 95, 95.2, 95.1, 95]), 95.1);
  assert.equal(from([95, 88, 97, 101, 93, 79, 99, 94, 90]), null);
  assert.equal(from([95, 95, 95, 95, null, 95, 95, 95, 95]), null);
});
