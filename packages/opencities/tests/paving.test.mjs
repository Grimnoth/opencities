import assert from "node:assert/strict";
import { test } from "node:test";
import { along, replaced, rows } from "../../../site/scripts/art/paving.mjs";

test("strips reach both edges, however wide the paving is", () => {
  for (const wide of [0.5, 3, 5.4, 41.7, 100]) {
    const all = rows(0, wide);
    // Each strip holds people up to 1.8 m to both sides, and none reaches far past an edge.
    assert.ok(all[0] <= 1.8 && all.at(-1) >= wide - 1.8, `${wide} m`);
    if (wide > 3.2) assert.ok(all[0] >= 1.6 && all.at(-1) <= wide - 1.6 + 1e-9, `${wide} m`);
    for (let i = 1; i < all.length; i++) assert.ok(all[i] - all[i - 1] <= 0.9 + 1e-9);
  }
});

test("a line goes straight on past both ends", () => {
  const line = along([[0, 0], [10, 0], [10, 20]]), near = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9, `${a} is not ${b}`);
  near(line.at(30, 0), [10, 20]);
  near(line.at(32, 0), [10, 22]);
  near(line.at(-2, 0), [-2, 0]);
});

test("an old strip makes way only where new ones lie all along it", () => {
  const fresh = [[2, 0, 0, 5, 100, 0, 5], [2, 100, 0, 5, 200, 0, 5]];
  assert.equal(replaced([2, 10, 1, 5, 190, 1, 5], fresh), true);
  assert.equal(replaced([2, 10, 1, 5, 230, 1, 5], fresh), false);
  assert.equal(replaced([2, 10, 9, 5, 190, 9, 5], fresh), false);
  assert.equal(replaced([2, 10, 1, 5, 190, 1, 5], []), false);
});
