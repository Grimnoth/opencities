import assert from "node:assert/strict";
import test from "node:test";
import { dayFrom, greenFrom } from "../src/builder/greenery.mjs";

test("two squares of the same day make one picture, and each fills what the other leaves empty", () => {
  // Infrared and red in the first two channels. The first square says how transparent a pixel is too, and leaves its second row empty.
  const north = [Uint8Array.from([90, 30, 5, 255, 80, 40, 5, 255, 0, 0, 0, 0, 0, 0, 0, 0]), 4], south = [Uint8Array.from([0, 0, 0, 10, 10, 7, 60, 20, 7, 50, 50, 7]), 3];
  const [photo, layers] = dayFrom([north, south], 4), green = greenFrom(photo, 2, layers, 1);
  assert.deepEqual([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => green(x, y)), [0.5, 40 / 120, 0.5, 0]);
});

test("one square stays as it came", () => {
  const only = [Uint8Array.from([90, 30, 5]), 3];
  assert.equal(dayFrom([only], 1), only);
});
