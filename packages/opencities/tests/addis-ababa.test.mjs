import assert from "node:assert/strict";
import test from "node:test";
import { coverFrom } from "../src/builder/greenery.mjs";
import { addTops, filesIn, topOf, withTops } from "../src/builder/openbuildings.mjs";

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
