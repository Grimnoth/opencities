import assert from "node:assert/strict";
import test from "node:test";
import { keepOffRoads } from "../src/builder/curbs.mjs";

// A road 6 m wide that runs east, so its lanes reach 6 half meters each way.
const road = [6, -100, 0, 100, 0];

test("a tree in a lane moves to the nearest curb and keeps its height and shape", () => {
  assert.deepEqual(keepOffRoads([[0, 3, 12, "oval"], [10, -4, 9]], [road], [], []), [[0, 8, 12, "oval"], [10, -8, 9]]);
});

test("a tree beside the road stays where it is", () => {
  assert.deepEqual(keepOffRoads([[0, 7, 12], [0, 60, 8]], [road], [], []), [[0, 7, 12], [0, 60, 8]]);
});

test("a tree far inside a wide road, or without room at the curb, is left out", () => {
  assert.deepEqual(keepOffRoads([[0, 2, 23]], [[16, -100, 0, 100, 0]], [], []), []);
  assert.deepEqual(keepOffRoads([[0, 3, 12]], [road, [6, -100, 12, 100, 12]], [], []), []);
  assert.deepEqual(keepOffRoads([[0, 3, 12]], [road], [], [{ ring: [[-10, 6], [10, 6], [10, 20], [-10, 20]] }]), []);
});

test("a tree on a raised road, or whose crown would grow through one, is left out", () => {
  const deck = [6, -100, 0, 5, 100, 0, 5];
  assert.deepEqual(keepOffRoads([[0, 3, 12]], [], [deck], []), []);
  assert.deepEqual(keepOffRoads([[0, 26, 28], [0, 26, 12]], [[6, -100, 30, 100, 30]], [deck], []), [[0, 22, 12]]);
});
