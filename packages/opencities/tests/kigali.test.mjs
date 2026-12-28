import assert from "node:assert/strict";
import test from "node:test";
import { gridOf } from "../src/builder/openbuildings.mjs";

test("south of the equator, Google's grid counts down from ten million", () => {
  const [x, y] = gridOf({ zone: 36, south: true }).forward([30.0928, -1.9546]), north = gridOf({ zone: 37 }).forward([38.76, 9.01]);
  assert.ok(x > 170000 && x < 180000, `${x}`);
  assert.ok(y > 9_780_000 && y < 9_790_000, `${y}`);
  assert.ok(north[1] > 990_000 && north[1] < 1_000_000);
});
