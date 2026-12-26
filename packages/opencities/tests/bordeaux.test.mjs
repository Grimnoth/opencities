import assert from "node:assert/strict";
import { test } from "node:test";
import { lambert93, LIDAR } from "../src/builder/france.mjs";
import { groundCredit, needsCalm, wholeGround } from "../src/builder/records.mjs";

test("France's grid starts where the survey office says, and leans in the west", () => {
  const near = (p, q, off) => p.forEach((v, i) => assert.ok(Math.abs(v - q[i]) < off, `${p}`));
  // Where the grid begins.
  near(lambert93(46.5, 3), [700000, 6600000], 0.01);
  // A step due north from Bordeaux drifts to the side by the grid's lean.
  const [a, b] = [lambert93(44.84, -0.57), lambert93(44.85, -0.57)];
  assert.ok(Math.abs((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI - 2.59) < 0.02);
  assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - 1111) < 2);
});

test("Bordeaux stands on the laser scan's ground, and Paris keeps its own", () => {
  assert.equal(groundCredit([44.8465, -0.565]), LIDAR);
  assert.ok(wholeGround([44.8465, -0.565]));
  assert.ok(needsCalm([44.8465, -0.565]));
  assert.equal(groundCredit([48.8635, 2.3225]), null);
  assert.equal(needsCalm([48.8635, 2.3225]), false);
});
