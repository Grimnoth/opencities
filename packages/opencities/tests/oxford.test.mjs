import assert from "node:assert/strict";
import { test } from "node:test";
import { evened, lowerHuts, paintListed } from "../src/builder/cities/gb-oxford.mjs";

const CENTER = [51.753, -1.253];
const house = (id, lat, lon, tags = {}) => ({ type: "way", id, tags: { building: "house", ...tags }, geometry: [[0, 0], [0, 2e-4], [1e-4, 2e-4], [1e-4, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a, lon: lon + b })) });

test("Oxford's listed buildings get the color of their kind, and nothing else changes", () => {
  const listed = house(1, 51.753, -1.253), far = house(2, 51.76, -1.253), known = house(3, 51.755, -1.253, { "building:colour": "#123456" }), sections = [{ id: 101, tags: {} }, { id: 202, tags: {} }];
  assert.equal(paintListed([listed, far, known], [[51.75305, -1.2529, "stone"], [51.75505, -1.2529, "villa"]], CENTER, sections), 1);
  assert.match(listed.tags["building:colour"], /^#/); assert.match(listed.tags["roof:colour"], /^#/);
  assert.equal(far.tags["building:colour"], undefined); assert.equal(known.tags["building:colour"], "#123456");
  assert.equal(sections[0].tags["building:colour"], listed.tags["building:colour"]); assert.deepEqual(sections[1].tags, {});
  assert.equal(paintListed([house(4, 51.7541, -1.2531), house(5, 51.77, -1.2531)], [], CENTER, [], [[51.75, -1.26], [51.75, -1.25], [51.76, -1.25], [51.76, -1.26]]), 1);
});

test("Oxford's low ground is one level, and its hills keep their height without a step", () => {
  assert.equal(evened(55), evened(66)); assert.equal(evened(90), 90); assert.equal(evened(undefined), undefined);
  for (let z = 66; z < 78; z += 0.5) assert.ok(evened(z + 0.5) >= evened(z) && evened(z + 0.5) - evened(z) < 1.5);
});

test("A hut under a tree gets one floor instead of the height of the tree", () => {
  const hut = { ...house(993452213, 51.7514, -1.2464), official: { eaves: 13 } }, other = { ...house(7, 51.7514, -1.2464), official: { eaves: 13 } };
  assert.deepEqual(lowerHuts([hut, other], [{ id: 99345221301 }, { id: 701 }]), [{ id: 701 }]);
  assert.equal(hut.tags.height, "3.5"); assert.equal(hut.official, undefined); assert.equal(other.official.eaves, 13);
});
