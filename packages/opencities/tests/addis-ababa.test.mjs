import assert from "node:assert/strict";
import test from "node:test";
import { addRecords } from "../src/builder/records.mjs";
import { coverFrom } from "../src/builder/greenery.mjs";
import { addTops, corrected, filesIn, manifestsFor, topIn, topOf, withTops } from "../src/builder/openbuildings.mjs";

test("land cover from two squares fills the gap that each leaves at 9° north", () => {
  // Two channels in each pixel, as the server may send them. Zero means the square doesn't reach there.
  const north = [Uint8Array.from([10, 255, 40, 255, 0, 0, 0, 0]), 2], south = [Uint8Array.from([0, 50, 10]), 1];
  assert.deepEqual([0, 1, 2, 3].map(coverFrom([north, [Uint8Array.from([0, 0, 50, 10]), 1]])), [10, 40, 50, 10]);
  assert.equal(coverFrom([south])(0), 0);
});

const LAT = 9.01, LON = 38.76, M = 111320, square = (east, north, side) => [[0, 0], [side, 0], [side, side], [0, side]].map(([x, y]) => [LON + (east + x) / (M * Math.cos((LAT * Math.PI) / 180)), LAT + (north + y) / M]);
const building = (id, ring, tags) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) });

test("a roof is read a quarter from its top, because its edges blur into the street", () => {
  assert.equal(topOf([0, 1, 9, 14, 14, 15, 15, 16]), 15);
  assert.equal(topOf([14, 14]), null, "too few spots to say");
  assert.equal(topOf([0, 0, 0, 0, 0, 0, 1, 1]), null, "nothing stood there yet");
});

test("satellite heights fill in only what the map doesn't say, and the panel never shows them", () => {
  const at = () => 24.6, plain = building(1, square(0, 0, 20)), told = building(2, square(40, 0, 20), { height: "9" }), floors = building(3, square(80, 0, 20), { "building:levels": "2" }), ruin = building(4, square(120, 0, 20), { building: "ruins" });
  assert.equal(addTops([plain, told, floors, ruin], at), 1);
  assert.equal(plain.tags.height, "24.6");
  assert.equal(plain.middle, "rough");
  assert.deepEqual([told.tags.height, floors.tags.height, ruin.tags.height], ["9", undefined, undefined]);
});

test("a tall house from elsewhere keeps its own shape, and a low one may join a block", () => {
  const [low, tall, gone] = withTops([{ ring: square(0, 0, 14) }, { ring: square(100, 0, 14) }, { ring: square(200, 0, 14) }], (lat, lon) => { const east = (lon - LON) * M; return east < 50 ? 4 : east < 150 ? 18 : 0; });
  assert.deepEqual([low.m, low.own], [4, undefined]);
  assert.deepEqual([tall.m, tall.own], [18, true]);
  assert.equal(gone.m, undefined);
});

test("only the files that reach the map are read", () => {
  const file = (name, translateX, translateY) => ({ uris: [name], affineTransform: { scaleX: 0.5, scaleY: -0.5, translateX, translateY }, dimensions: { width: 25000, height: 25000 } });
  const manifest = { uriPrefix: "gs://bucket/v1/geotiffs/16", tilesets: [{ sources: [file("4bc/a.tif", 460800, 1011324), file("4bc/far.tif", 560800, 1011324)] }] };
  assert.deepEqual(filesIn(manifest, [467000, 1000000, 470000, 1002000]), ["https://storage.googleapis.com/bucket/v1/geotiffs/164bc/a.tif"]);
});

test("a shed beside a tower doesn't get the tower's height, and a tower keeps its own", () => {
  assert.equal(topIn(square(0, 0, 10), () => 80), 30);
  assert.equal(topIn(square(0, 0, 20), () => 80), 80);
  assert.equal(topIn(square(0, 0, 10), () => 6), 6);
});

test("the lists of files say by their names which zone they cover", () => {
  const names = ["31_EPSG_32647_2023_06_30.json", "31_EPSG_32647_2022_06_30.json", "31_EPSG_32648_2023_06_30.json", "2f_EPSG_32747_2023_06_30.json"];
  assert.deepEqual(manifestsFor(names, [13.7, 100.4, 13.8, 100.6]), [{ manifest: names[0], zone: "47" }]);
  assert.deepEqual(manifestsFor(names, [-6, 101.9, -5.9, 102.1]), [{ manifest: names[3], zone: "47 +south" }]);
  // One map may lie in two zones.
  assert.equal(manifestsFor(names, [13, 101.9, 13.1, 102.1]).length, 2);
});

test("known heights correct a satellite that reads one size of building too low", () => {
  const at = () => 6, houses = (n, side, m) => Array.from({ length: n }, (_, i) => ({ ring: square(i * 50, 0, side), m }));
  const top = corrected([...houses(100, 12, 9), ...houses(99, 20, 12)], at);
  assert.equal(top(square(0, 0, 12)), 9);
  assert.equal(top(square(0, 0, 20)), 6, "99 known heights are too few");
  assert.equal(corrected(houses(200, 12, 30), at)(square(0, 0, 12)), 9.9, "never by more than the limit");
});

test("a new place anywhere gets the satellite's heights, and one without them says so or stops", async () => {
  const box = [LAT - 25, LON, LAT - 24.9, LON + 0.1], center = [LAT - 24.95, LON + 0.05], house = () => building(1, square(0, 0, 20)), said = [];
  const got = await addRecords([house()], center, box, "xx", (l) => said.push(l), [], [], { look: async () => () => 7 });
  assert.deepEqual([got.added, got.source.name.includes("Google"), got.tops(square(0, 0, 20))], [1, true, 7]);
  assert.equal(await addRecords([house()], center, box, "xx", () => {}, [], [], { look: async () => () => 7, hidden: () => true }), null);
  assert.equal(await addRecords([house()], center, box, "xx", () => {}, [], [], { look: async () => null }), null);
  const lost = async () => { throw new Error("no answer"); };
  assert.equal(await addRecords([house()], center, box, "xx", (l) => said.push(l), [], [], { look: lost }), null);
  assert.match(said.at(-1), /stay estimated: no answer/);
  await assert.rejects(addRecords([house()], center, box, "xx", () => {}, [], [], { look: lost, must: true }));
});

test("less than a floor says nothing about a building, and a correction keeps the limits", () => {
  assert.equal(topIn(square(0, 0, 50), () => 2.8), null);
  // Twice as high as the satellite says, so its heights are multiplied by the most that is allowed.
  const known = Array.from({ length: 120 }, (_, i) => ({ ring: square(i * 40, 0, 12), m: 20 })), tops = corrected(known, (_, lon) => (lon > LON + 0.09 ? 30 : 10));
  assert.equal(tops.by[0], 1.65);
  // A house 12 m wide beside a tower still gets at most three times its width.
  assert.ok(Math.abs(tops(square(11000, 0, 12)) - 36) < 0.2);
  const low = Array.from({ length: 120 }, (_, i) => ({ ring: square(i * 80, 0, 50), m: 3 }));
  assert.equal(corrected(low, () => 3.9)(square(0, 0, 50)), 3);
});

test("a block of apartments that reads one floor was still a building site", () => {
  const list = [building(1, square(0, 0, 50), { building: "apartments" }), building(2, square(0, 0, 50), {})];
  assert.equal(addTops(list, () => 4), 1);
  assert.deepEqual(list.map((b) => b.tags.height), [undefined, "4"]);
});
