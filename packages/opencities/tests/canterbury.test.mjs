import assert from "node:assert/strict";
import { test } from "node:test";
import { evened } from "../src/builder/cities/gb-canterbury.mjs";
import { paintListed } from "../src/builder/listed.mjs";

test("Canterbury's old town is one level, and the hills around it keep their height without a step", () => {
  assert.equal(evened(6), 11); assert.equal(evened(16), 11); assert.equal(evened(23), 23); assert.equal(evened(70), 70); assert.equal(evened(undefined), undefined);
  for (let z = 5; z < 40; z += 0.1) assert.ok(evened(z + 0.1) >= evened(z) && evened(z + 0.1) - evened(z) < 0.2, `a step at ${z} m`);
});

test("an old building on the list gets the colors of its kind, unless the map records its own", () => {
  const house = (id, lat, tags = {}) => ({ type: "way", id, tags: { building: "house", ...tags }, geometry: [[0, 0], [0, 2e-4], [1e-4, 2e-4], [1e-4, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a, lon: 1.08 + b })) });
  const old = house(1, 51.28), other = house(2, 51.284), colored = house(3, 51.282, { "building:colour": "#123456" });
  paintListed([old, other, colored], [[51.28005, 1.0801, "old"], [51.28205, 1.0801, "old"]], [51.28, 1.08], { old: { walls: ["#ebe5d6"], roofs: ["#95583f"] } });
  assert.equal(old.tags["building:colour"], "#ebe5d6"); assert.equal(other.tags["building:colour"], undefined); assert.equal(colored.tags["building:colour"], "#123456");
});
