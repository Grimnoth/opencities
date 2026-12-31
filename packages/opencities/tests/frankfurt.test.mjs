import assert from "node:assert/strict";
import { test } from "node:test";
import { FRANKFURT, SIGHTS } from "../src/builder/frankfurt.mjs";
import { photoKey } from "../src/builder/ground.mjs";

test("Frankfurt uses its own reader of Hesse's aerial photo, and Herborn keeps the other", () => {
  assert.equal(photoKey("de", [50.1835, 8.662]), "frankfurt");
  assert.equal(photoKey("de", [50.683, 8.303]), "hessen");
});

test("every sight of Frankfurt lies on its map", () => {
  const [s, w, n, e] = FRANKFURT;
  for (const [lat, lon] of SIGHTS) assert.ok(lat > s && lat < n && lon > w && lon < e);
});
