import assert from "node:assert/strict";
import { test } from "node:test";
import { rowOf } from "../src/builder/sections.mjs";

test("a city's own file can ask for separate windows, and a pillar still has none", () => {
  const ring = [[0, 0], [40, 0], [40, 40], [0, 40]], tags = { "building:part": "yes", "building:material": "sandstone" };
  assert.equal(rowOf(tags, ring, 20)[5], 0);
  assert.equal(rowOf({ ...tags, windows: "separate" }, ring, 20)[5], 4);
  assert.equal(rowOf({ ...tags, windows: "separate" }, [[0, 0], [4, 0], [4, 4], [0, 4]], 20)[5], 3);
});
