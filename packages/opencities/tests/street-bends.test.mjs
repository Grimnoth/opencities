import assert from "node:assert/strict";
import test from "node:test";
import { armsOf, throughAt } from "../src/engine/explore/streets.ts";

test("both parts of a street that changes its name in a bend end along the same line", () => {
  // Two roads in half meters. The second starts at its far end.
  const roads = [[6, 0, 0, 0, 40], [6, 20, 80, 0, 40]], arms = armsOf(roads), arm = arms.get("0,40");
  const one = throughAt([0, 40], [0, 0], arm), two = throughAt([0, 40], [20, 80], arm);
  assert.ok(Math.abs(one.x * two.y - one.y * two.x) < 1e-9);
  assert.ok(Math.abs(one.x + two.x) < 1e-9);
});
test("a crossing, a dead end and a hairpin keep their own ends", () => {
  const cross = armsOf([[6, 0, 0, 0, 40], [6, 20, 80, 0, 40], [6, 0, 40, -40, 40]]);
  assert.equal(throughAt([0, 40], [0, 0], cross.get("0,40")), undefined);
  assert.equal(throughAt([0, 0], [0, 40], cross.get("0,0")), undefined);
  assert.equal(throughAt([0, 40], [0, 0], armsOf([[6, 0, 0, 0, 40], [6, 0, 40, 4, 0]]).get("0,40")), undefined);
});
