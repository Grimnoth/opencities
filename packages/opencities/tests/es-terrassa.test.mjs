import assert from "node:assert/strict";
import { test } from "node:test";
import { aroundYards, shareOn } from "../src/builder/cities/es-terrassa.mjs";
import { area, inside, middle } from "../src/builder/geo.mjs";
import { unmapped } from "../src/builder/rio.mjs";

const at = (list) => list.map(([x, y]) => [2.012 + x / 83000, 41.5635 + y / 111320]);
const bent = at([[0, 0], [60, 0], [60, 50], [50, 50], [50, 10], [10, 10], [10, 50], [0, 50]]);

test("a building that bends around a yard is on the map already, though its middle isn't", () => {
  // The same building, drawn twice.
  assert.equal(unmapped([{ ring: bent, main: true }], [bent]).length, 1);
  assert.equal(shareOn([bent])(bent), 1);
  // Its houses are on the map one by one.
  const houses = [at([[0, 0], [60, 0], [60, 10], [0, 10]]), at([[0, 10], [10, 10], [10, 50], [0, 50]]), at([[50, 10], [60, 10], [60, 50], [50, 50]])];
  assert.ok(shareOn(houses)(bent) > 0.95);
});

test("a house in the yard of another one, or beside it, isn't on the map yet", () => {
  assert.equal(shareOn([bent])(at([[20, 20], [40, 20], [40, 40], [20, 40]])), 0);
  assert.equal(shareOn([bent])(at([[61, 0], [80, 0], [80, 50], [61, 50]])), 0);
  assert.equal(shareOn([])(bent), 0);
});

test("an outline around yards leaves them open", () => {
  const ring = [[0, 0], [100, 0], [100, 60], [0, 60]], yards = [[[10, 10], [30, 10], [30, 50], [10, 50]], [[60, 10], [90, 10], [90, 50], [60, 50]]];
  for (const turned of [ring, [...ring].reverse()]) for (const list of [yards, yards.map((y) => [...y].reverse())]) {
    const line = aroundYards(turned, list);
    assert.equal(area(line), area(ring) - (20 * 40 + 30 * 40) / 4);
    for (const y of yards) assert.equal(inside(middle(y), line), false);
    for (const p of [[5, 30], [45, 30], [95, 30], [45.5, 5]]) assert.equal(inside(p, line), true);
  }
});
