import assert from "node:assert/strict";
import { test } from "node:test";
import { paintListed } from "../src/builder/listed.mjs";

const CENTER = [52.2, 0.12], PAINTS = { brick: { walls: ["#c3b184"], roofs: ["#666a70"] } };
const house = (id, lat, lon, tags = {}) => ({ type: "way", id, tags: { building: "house", ...tags }, geometry: [[0, 0], [0, 2e-4], [1e-4, 2e-4], [1e-4, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a, lon: lon + b })) });

test("a listed building gets the colors of its kind, and so do its parts", () => {
  const listed = house(1, 52.2, 0.12), far = house(2, 52.21, 0.12), sections = [{ id: 101, tags: {} }, { id: 202, tags: {} }];
  assert.equal(paintListed([listed, far], [[52.20005, 0.1201, "brick"]], CENTER, PAINTS, sections), 1);
  assert.equal(listed.tags["building:colour"], "#c3b184"); assert.equal(listed.tags["roof:colour"], "#666a70");
  assert.equal(far.tags["building:colour"], undefined); assert.equal(sections[0].tags["building:colour"], "#c3b184"); assert.deepEqual(sections[1].tags, {});
});

test("a color or material on the map stays, and an unknown kind is left alone", () => {
  const colored = house(1, 52.2, 0.12, { "building:colour": "#123456" }), roofed = house(2, 52.202, 0.12, { "roof:material": "thatch" }), other = house(3, 52.204, 0.12);
  assert.equal(paintListed([colored, roofed, other], [[52.20005, 0.1201, "brick"], [52.20205, 0.1201, "brick"], [52.20405, 0.1201, "stone"]], CENTER, PAINTS), 1);
  assert.equal(colored.tags["building:colour"], "#123456"); assert.equal(roofed.tags["roof:colour"], undefined); assert.equal(other.tags["building:colour"], undefined);
});

test("Cambridge's low ground becomes one level, and its hills keep their height without a step", async () => {
  const { evened } = await import("../src/builder/cities/gb-cambridge.mjs");
  assert.deepEqual([4, 9, 11, 15].map(evened), [11, 11, 11, 11]);
  assert.deepEqual([22, 60].map(evened), [22, 60]);
  for (let z = 14; z < 24; z += 0.1) assert.ok(evened(z + 0.1) >= evened(z) && evened(z + 0.1) - evened(z) < 0.2, `${z}`);
  assert.equal(evened(undefined), undefined);
});
