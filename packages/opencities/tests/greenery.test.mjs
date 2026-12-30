import assert from "node:assert/strict";
import { test } from "node:test";
import { offPlazas, wildFrom } from "../src/builder/greenery.mjs";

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
