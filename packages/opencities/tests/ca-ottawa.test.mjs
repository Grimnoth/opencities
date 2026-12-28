import assert from "node:assert/strict";
import { test } from "node:test";
import { newer, shapeIn } from "../src/builder/cities/ca-ottawa.mjs";
import { CONE, ROUND, USUAL } from "../src/engine/tree-shapes.mjs";

const square = (lat, lon, size) => [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a * size, lon: lon + b * size }));

test("a tower newer than the scan gets its listed height, and its base a share by floors", () => {
  const tower = { id: 7, tags: { "building:levels": "30" }, geometry: square(45.42, -75.7, 0.001) }, other = { id: 8, tags: { height: "12" }, geometry: square(45.43, -75.7, 0.001) };
  const high = { tags: { "building:levels": "30" }, geometry: square(45.4202, -75.6998, 0.0003) }, low = { tags: { "building:levels": "3" }, geometry: square(45.4206, -75.6998, 0.0003) }, away = { tags: { "building:levels": "5" }, geometry: square(45.4302, -75.6998, 0.0003) };
  newer([tower, other], [high, low, away], new Map([[7, 96]]));
  assert.deepEqual([tower, other, high, low, away].map((b) => b.tags.height), ["96", "12", "96.0", "9.6", undefined]);
});

test("the City's names for trees get their shapes", () => {
  assert.deepEqual(["Maple Norway", "Spruce Blue/Colorado", "Cedar Eastern White", "Unknown Species", undefined].map(shapeIn), [ROUND, CONE, CONE, USUAL, USUAL]);
});
