import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import kelowna, { LEVEL, leveled } from "../src/builder/cities/ca-kelowna.mjs";
import { photoKey } from "../src/builder/ground.mjs";
import { blueLakesIn, groundStep } from "../src/builder/records.mjs";

test("Kelowna's own file covers its map", () => {
  const [s, w, n, e] = kelowna.box;
  for (const [lat, lon] of [[49.8421, -119.5647], [49.9319, -119.4253]]) assert.ok(lat > s && lat < n && lon > w && lon < e);
  assert.equal(kelowna.trees.every, true);
  assert.equal(blueLakesIn([(s + n) / 2, (w + e) / 2]), true);
});

test("only Kelowna gets its satellite photo", () => {
  assert.equal(photoKey("ca", [49.887, -119.495]), "kelowna");
  assert.notEqual(photoKey("ca", [49.28, -123.12]), "kelowna");
});

test("the holes in Kelowna's bare ground are filled, and only those", () => {
  const at = leveled(() => 330);
  for (const [lat, lon, , , up] of LEVEL) assert.equal(at(lat, lon), up);
  assert.equal(at(49.8853, -119.477432), 330);
});

test("the map's ground has none of those holes, and every outline read off the scan is on the map", () => {
  const { hills } = JSON.parse(readFileSync(new URL("../../../places/ca/kelowna/scene.json", import.meta.url), "utf8"));
  let up = 0, lowest = Infinity;
  for (const step of hills.steps) lowest = Math.min(lowest, (up += step) / 10);
  // The lake is about 12 m above the map's zero.
  assert.ok(lowest > 9, `the lowest ground is ${lowest} m`);
  assert.equal(JSON.parse(readFileSync(new URL("../src/builder/cities/ca-kelowna-scanned.json", import.meta.url), "utf8")).buildings.length, 73);
});

test("the boxes over the scan's holes cover the whole hole", () => {
  const at = leveled(() => 330);
  // The lowest spot of each hole. Three of them were just outside the first, smaller boxes.
  for (const [lat, lon] of [[49.884934, -119.477293], [49.879436, -119.440262], [49.879113, -119.443943], [49.87649, -119.476512], [49.87843, -119.433458], [49.885078, -119.488893]]) assert.ok(at(lat, lon) > 345, `${lat}, ${lon}`);
});

test("Kelowna's ground is light enough not to freeze the page, and finer at its bridges, streets and houses", () => {
  const { hills } = JSON.parse(readFileSync(new URL("../../../places/ca/kelowna/scene.json", import.meta.url), "utf8")), squares = hills.fine.squares.length;
  // Three corners of 4 bytes for each of a square's two triangles. A square that is cut finer has 64 times as many. At 10.1 MB, some first visits still froze.
  assert.ok(((hills.across - 1) ** 2 + squares * 63) * 24 < 9_800_000);
  assert.ok(squares > 100);
  assert.equal(groundStep([49.887, -119.495]), 20);
});
