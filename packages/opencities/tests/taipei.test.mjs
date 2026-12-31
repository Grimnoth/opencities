import assert from "node:assert/strict";
import { test } from "node:test";
import { isUndrawn } from "../src/builder/undrawn.mjs";
import { floorsIn, floorsOf, once, standsIn } from "../src/builder/taipei.mjs";

const box = (x, y, w, d, floors) => ({ ring: [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], floors });

test("a building that Taipei's plan holds twice is kept once, with the most floors", () => {
  assert.deepEqual(once([box(0, 0, 20, 20, 3), box(0.2, 0, 20, 20, 12), box(0, 0, 20, 20, 12)]).map((q) => q.floors), [12]);
});
test("a tower on its own podium and two houses side by side both stay", () => {
  assert.equal(once([box(0, 0, 40, 40, 4), box(10, 10, 20, 20, 30)]).length, 2);
  assert.equal(once([box(0, 0, 5, 5, 3), box(5, 0, 5, 5, 3)]).length, 2);
});
test("floors are read from a permit's number, also where its last dot is missing", () => {
  assert.deepEqual(["111.0056.14F", "107.005312F", "105.00151F", "097.035035F", "108.0140", "111.336.7F", "109.0105 .2F"].map(floorsIn), [14, 12, 1, 35, 0, 7, 2]);
});
test("a wing has its own floors, and an annex or a thin sliver doesn't get those of its tower", () => {
  assert.deepEqual(floorsOf([
    { number: "99.0109.7F", column: 33, size: 328 }, { number: "99.0109.25F", column: 33, size: 1978 },
    { number: "108.0140.24F", column: 24, size: 657 }, { number: "108.0140", column: 24, size: 490 },
    { number: "97.0340.", column: 20, size: 250 }, { number: "97.0566.2F", column: 13, size: 1338 },
    { number: "100.0668.26F", column: 26, size: 1667 }, { number: "100.0668.26F", column: 26, size: 16 },
  ]), [7, 25, 24, 0, 20, 13, 26, 0]);
});
test("a tower that isn't finished stays off the map", () => {
  const list = [{ number: "111.0300.74F", column: 0 }, { number: "110.0101.24F", column: 24 }, { number: "110.0101", column: 0 }, { number: "95.0012.3F", column: 0 }];
  assert.deepEqual(list.map(standsIn(list)), [false, true, true, true]);
});
test("a station below the ground isn't drawn as a block, and a house that is only mapped under another one is", () => {
  assert.ok(isUndrawn({ building: "transportation", layer: "-2" }) && isUndrawn({ building: "yes", layer: "-1", name: "西門地下街" }));
  assert.ok(!isUndrawn({ building: "transportation" }) && !isUndrawn({ building: "apartments", layer: "-1" }));
});
