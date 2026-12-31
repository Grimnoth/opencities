import assert from "node:assert/strict";
import { test } from "node:test";
import { area } from "../src/builder/geo.mjs";
import { fieldsFrom, offPlazas, treesFrom, wildFrom } from "../src/builder/greenery.mjs";

const plaza = [[0, 0], [200, 0], [200, 200], [0, 200]], other = [[1000, 0], [1200, 0], [1200, 200], [1000, 200]];

test("without a plaza, every guessed tree stays as it was", () => {
  const guess = () => true;
  assert.equal(offPlazas([], guess), guess);
});

test("no tree is guessed on a plaza, and those beside it stay", () => {
  const asked = [], tree = offPlazas([plaza, other], (...a) => asked.push(a) > 0);
  assert.equal(tree([100, 100], 0.5), false);
  assert.equal(tree([1100, 100], 0.5), false);
  assert.equal(tree([500, 100], 0.5), true);
  // The guess still hears how many trees the spot should have.
  assert.deepEqual(asked, [[[500, 100], 0.5]]);
});

test("wild trees keep off a plaza too, and off farmland and water as before", () => {
  const TREES = 10, FARMED = 40, WATER = 80, shares = [], wild = (kind, dry, plazas = [plaza]) => wildFrom(offPlazas(plazas, (q, share) => { shares.push(share); return true; }), () => kind, dry);
  assert.equal(wild(TREES)([100, 100]), false);
  assert.equal(wild(TREES, false, [])([100, 100]), true);
  assert.equal(wild(TREES)([500, 100]), true);
  assert.equal(wild(0)([500, 100]), true);
  assert.deepEqual(shares, [1, 1, 0.3]);
  assert.equal(wild(FARMED)([500, 100]), false);
  assert.equal(wild(WATER, true)([500, 100]), false);
  assert.equal(wild(WATER, false)([500, 100]), true);
});

test("a city in its dry season can say how green its trees are", () => {
  const spots = Array.from({ length: 2000 }, (_, i) => [i * 15, i * 7]), share = (green, range) => spots.filter((q) => treesFrom(() => green, range)(q)).length / spots.length;
  assert.equal(share(0.35), 0);
  assert.ok(Math.abs(share(0.45, [0.28, 0.62]) - 0.5) < 0.05);
  assert.equal(share(0.27, [0.28, 0.62]), 0);
  assert.equal(share(0.7, [0.28, 0.62]), 1);
});

test("green ground with plainer outlines has far fewer corners and about the same size", () => {
  // Big patches with a ragged edge, as a satellite sees gardens.
  const green = (x, y) => 0.4 + 0.3 * Math.sin(x / 600) * Math.cos(y / 700) + 0.04 * Math.sin(x / 31 + y / 47), total = (rings) => rings.reduce((sum, r) => sum + area(r), 0), corners = (rings) => rings.flat().length;
  const exact = fieldsFrom(green, 1500, 15), plain = fieldsFrom(green, 1500, 15, 4);
  assert.deepEqual(fieldsFrom(green, 1500, 15, 0), exact);
  assert.equal(plain.length, exact.length);
  assert.ok(corners(plain) < corners(exact) * 0.6);
  assert.ok(Math.abs(total(plain) / total(exact) - 1) < 0.03);
});
