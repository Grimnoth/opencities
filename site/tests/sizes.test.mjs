import assert from "node:assert/strict";
import { test } from "node:test";
import { placesIn, verdict } from "../scripts/sizes.mjs";

test("finds the changed places, and leaves out buildings and everything else", () => {
  assert.deepEqual(placesIn(["README.md", "places/gb/fareham/place.json", "places/de/oelde/scene.json", "places/de/oelde/place.json", "places/fr/paris/buildings/w1.json", "places/x$(id)/y/place.json", ""]), ["de/oelde", "gb/fareham"]);
});
test("says in words how a place compares with the limits", () => {
  assert.match(verdict({ "shapes MB": 60, "page MB": 20, "data to open MB": 0.9 }), /^Well within/);
  assert.match(verdict({ "shapes MB": 200, "page MB": 20, "data to open MB": 0.9 }), /on a Mac$/);
  assert.equal(verdict({ "shapes MB": 60, "page MB": 20, "data to open MB": 2.7 }), "Over the limit: data to open MB 2.7, at most 2.5");
  assert.match(verdict(null), /on a Mac$/);
});
