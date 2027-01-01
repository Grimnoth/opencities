import assert from "node:assert/strict";
import test from "node:test";
import { brick, CAST } from "../src/builder/cities/nl-utrecht.mjs";
import { roofColor } from "../src/builder/netherlands.mjs";

test("slate stays gray in Utrecht's greenish photo once it is evened out, and clay comes out as clay", () => {
  // The slate is the middle of the roofs of five churches in the photo of 2025.
  const roof = (q) => Array.from({ length: 9 }, () => q), slate = roof([115, 129, 125]), clay = roof([136, 125, 109]);
  assert.equal(roofColor(clay), "#6e7174");
  assert.match(roofColor(clay, CAST), /^#(a65f45|b56b4e|94553f|7d4a3a)$/);
  assert.equal(roofColor(slate, CAST), "#6e7174");
});

test("a church in Utrecht without a color is brick, and a recorded one stays", () => {
  const map = [{ id: 1, tags: { building: "church" } }, { id: 2, tags: { building: "church", "building:material": "stone" } }, { id: 3, tags: { building: "house" } }, { id: 4 }];
  assert.deepEqual(brick(map), [1]);
  assert.equal(map[0].tags["building:colour"], "#8d7966");
  assert.equal(map[1].tags["building:colour"], undefined);
});
