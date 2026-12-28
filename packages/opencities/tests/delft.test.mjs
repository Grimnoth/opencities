import assert from "node:assert/strict";
import { test } from "node:test";
import { once, slate } from "../src/builder/cities/nl-delft.mjs";

test("the gray that mappers gave the churches of Delft is one the builder knows", () => {
  const parts = slate([{ tags: { "roof:colour": "light_grey" } }, { tags: { "roof:colour": "red" } }, {}]);
  assert.deepEqual(parts.map((p) => p.tags?.["roof:colour"]), ["#6e7174", "red", undefined]);
});

test("the library of Delft is on its map once, with its name", () => {
  const map = [{ type: "way", id: 1 }, { type: "relation", id: 6737536, tags: { name: "TU Delft Library" } }, { type: "way", id: 60302729 }];
  once(map);
  assert.deepEqual(map, [{ type: "way", id: 1 }, { type: "way", id: 60302729, tags: { name: "TU Delft Library" } }]);
  once(map);
  assert.equal(map.length, 2);
});
