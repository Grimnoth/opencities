import assert from "node:assert/strict";
import { test } from "node:test";
import { checkChristmas } from "../src/check.mjs";

const map = { center: [40.76, -111.87], reach: 5000 }, plan = { from: "11-20", to: "12-31", by: "someone", sources: ["https://example.org/lights"], notes: "Which homes are lit is made up." };

test("Christmas lights need their days, their maker, a source, a note and spots on the map", () => {
  assert.deepEqual(checkChristmas({ ...plan, center: { at: [40.77, -111.89], within: 700 }, trees: [{ at: [40.77, -111.89], high: 12, kind: "warm" }], strings: [{ kind: "red", every: 0.4, line: [[40.77, -111.89, 1], [40.7701, -111.89, 1]] }] }, map), []);
  assert.equal(checkChristmas({}, map).length, 5);
  assert.match(checkChristmas({ ...plan, to: "02-31" }, map).join(), /needs "to"/);
  assert.equal(checkChristmas({ ...plan, strings: [{ kind: "red", line: [[41.77, -111.89, 1], [40.7701, -111.89, 1]] }] }, map).length, 1);
  assert.equal(checkChristmas({ ...plan, trees: [{ at: [40.77, -111.89], high: 12, kind: "mauve" }] }, map).length, 1);
});
