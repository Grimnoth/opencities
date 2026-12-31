import assert from "node:assert/strict";
import { test } from "node:test";
import { aroundYards, openYards, shareOn } from "../src/builder/cities/es-terrassa.mjs";
import { area, inside, METERS, middle } from "../src/builder/geo.mjs";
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

test("a building's own yard doesn't make it look less mapped", () => {
  const block = at([[0, 0], [60, 0], [60, 50], [0, 50]]), yard = at([[8, 8], [52, 8], [52, 42], [8, 42]]);
  const houses = [at([[0, 0], [60, 0], [60, 8], [0, 8]]), at([[0, 42], [60, 42], [60, 50], [0, 50]]), at([[0, 8], [8, 8], [8, 42], [0, 42]]), at([[52, 8], [60, 8], [60, 42], [52, 42]])], share = shareOn(houses);
  assert.ok(share(block) < 0.6);
  assert.equal(share(block, [yard]), 1);
});

test("a yard with a roof over it isn't open, unless that roof is on the map or far below the building's", () => {
  const center = [41.5635, 2.012], half = 50, n = 100, kx = METERS * Math.cos((center[0] * Math.PI) / 180), square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => [center[1] + x / kx, center[0] + y / METERS]);
  const house = { ring: square(20), yards: [square(10)] }, none = shareOn([]);
  const grid = (yard, walls) => ({ up: Int16Array.from({ length: n * n }, (_, k) => (Math.max(Math.abs((k % n) + 0.5 - half), Math.abs(Math.floor(k / n) + 0.5 - half)) < 10 ? yard : walls)), n, half });
  assert.equal(openYards(house, none, grid(45, 45), center).length, 0);
  assert.equal(openYards(house, none, grid(45, 0), center).length, 0);
  assert.equal(openYards(house, shareOn(house.yards), grid(45, 45), center).length, 1);
  assert.equal(openYards(house, none, grid(45, 260), center).length, 1);
  assert.equal(openYards(house, none, grid(0, 45), center).length, 1);
  assert.equal(openYards(house, none, grid(-32768, 45), center).length, 1);
  assert.deepEqual(openYards({ ring: square(20), yards: [] }, none, grid(0, 45), center), []);
});

test("the way in to a yard crosses no other yard", () => {
  const ring = [[0, 0], [100, 0], [100, 60], [0, 60]], cross = (a, b, c, d) => { const t = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return t(a, b, c) * t(a, b, d) < 0 && t(c, d, a) * t(c, d, b) < 0; };
  const box = (x, y, X, Y) => [[x, y], [X, y], [X, Y], [x, Y]];
  for (const yards of [[box(3, 7, 17, 19), box(25, 14, 35, 22)], [box(25, 14, 35, 22), box(3, 7, 17, 19), box(40, 5, 60, 50)]]) {
    const line = aroundYards(ring, yards), walls = line.map((p, i) => [p, line[(i + 1) % line.length]]);
    assert.equal(area(line), area(ring) - yards.reduce((sum, y) => sum + area(y), 0));
    for (const [a, b] of walls) for (const [c, d] of walls) assert.equal(cross(a, b, c, d), false);
  }
});
