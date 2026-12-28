import assert from "node:assert/strict";
import { test } from "node:test";
import { stepsOf } from "../src/builder/ground.mjs";
import { countsFromSea } from "../src/builder/records.mjs";
import { meetSea } from "../src/builder/shore.mjs";

test("ground by the sea comes down to the water, and the sea is flat", () => {
  // A coast that runs north and south through the middle, with land to the east.
  const half = 200, across = 21, up = new Array(across * across).fill(80);
  const { steps } = meetSea({ half, across, low: 0, steps: stepsOf(up, 0) }, [[[0, -400], [0, 400]]], ([x]) => x > 0);
  let sum = 0;
  const row = steps.map((s) => (sum += s) / 10).slice(10 * across, 11 * across);
  assert.ok(row.slice(0, 11).every((v) => v === 0));
  assert.deepEqual(row.slice(11, 15), [0.3, 20, 40, 60]);
  assert.equal(row.at(-1), 80);
});

test("only Phuket counts its heights from the sea", () => {
  assert.equal(countsFromSea([7.838, 98.345]), true);
  assert.equal(countsFromSea([-22.95, -43.19]), false);
});
