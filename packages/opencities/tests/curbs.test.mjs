import assert from "node:assert/strict";
import test from "node:test";
import { clearTrees, keepOffRoads } from "../src/builder/curbs.mjs";

// A road 6 m wide that runs east, so its lanes reach 6 half meters each way.
const road = [6, -100, 0, 100, 0];

test("a tree in a lane moves to the nearest curb and keeps its height and shape", () => {
  assert.deepEqual(keepOffRoads([[0, 3, 12, "oval"], [10, -4, 9]], [road], [], []), [[0, 8, 12, "oval"], [10, -8, 9]]);
});

test("a tree beside the road stays where it is", () => {
  assert.deepEqual(keepOffRoads([[0, 7, 12], [0, 60, 8]], [road], [], []), [[0, 7, 12], [0, 60, 8]]);
});

test("a tree far inside a wide road, or without room on either side, is left out", () => {
  assert.deepEqual(keepOffRoads([[0, 2, 23]], [[30, -100, 0, 100, 0]], [], []), []);
  const row = (low, high) => ({ ring: [[-50, low], [50, low], [50, high], [-50, high]] });
  assert.deepEqual(keepOffRoads([[0, 3, 12]], [road], [], [row(5.5, 40), row(-40, -5.5)]), []);
});

test("a row of trees between two roads that lie side by side stays, and moves out of the way of cars", () => {
  // Two one-way roads 12 m wide whose drawn edges overlap by 4 m, with the middle of a boulevard at 10.
  const sides = [[12, -100, 0, 100, 0], [12, -100, 20, 100, 20]];
  assert.deepEqual(keepOffRoads([[0, 10, 9]], sides, [], []), [[0, 10, 9]]);
  const [[, y]] = keepOffRoads([[0, 5, 9]], sides, [], []);
  assert.ok(y >= 9 && y <= 11, `${y}`);
});

test("no tree moves to where another one stands", () => {
  const spots = keepOffRoads([[0, 8, 9], [0, 3, 12], [0, 4, 12]], [road], [], []);
  assert.equal(spots.length, 3);
  for (const a of spots) for (const b of spots) assert.ok(a === b || Math.hypot(a[0] - b[0], a[1] - b[1]) >= 2);
});

test("a tree on a raised road, or whose crown would grow through one, moves away or is left out", () => {
  const deck = [6, -100, 0, 5, 100, 0, 5];
  assert.deepEqual(keepOffRoads([[0, 3, 28]], [], [deck], []), []);
  assert.deepEqual(keepOffRoads([[0, 26, 28], [0, 26, 12]], [[6, -100, 30, 100, 30]], [deck], []), [[0, 36, 28], [0, 22, 12]]);
});

test("a tree that has no room at the nearest edge takes the nearest free spot", () => {
  // Two roads touch at 6, so the tree stands on the line between them, as on a narrow median.
  assert.deepEqual(keepOffRoads([[0, 3, 12]], [road, [6, -100, 12, 100, 12]], [], []), [[3, 6, 12]]);
  // A canal starts at the curb, and the other edge is too far.
  const canal = [{ ring: [[-50, 6.5], [50, 6.5], [50, 40], [-50, 40]] }];
  for (const [, y] of keepOffRoads([[0, 3, 12]], [road], [], [], { water: canal })) assert.ok(y >= 6 && y <= 6.5);
});

test("a tree may stand under a bridge that is taller than it", () => {
  const deck = [6, -100, 0, 60, 100, 0, 60], ground = () => 10;
  assert.deepEqual(keepOffRoads([[0, 3, 12]], [], [deck], [], { ground }), [[0, 3, 12]]);
  assert.deepEqual(keepOffRoads([[0, 3, 25]], [], [deck], [], { ground }), []);
});

test("the trees of a place stay in their order, off its roads and stairs, and over its tunnels", () => {
  const center = [10, 20], bytes = (rows) => Buffer.from(Int16Array.from(rows.flat()).buffer), north = (m) => center[0] + m / 111320;
  const stairs = { flights: [["w1", "steps", [Math.round(north(100) * 1e6), 20e6, 0, 100], 2]] };
  const trees = bytes([[0, 3, 1120], [40, 400, 90], [0, 200, 1068], [0, -400, 120]]), scene = { roads: [road, [6, -100, -400, 100, -400]], buildings: [] };
  const tunnel = { from: [north(-200), 19.999, 0], to: [north(-200), 20.001, 0], width: 8 }, made = clearTrees(trees, scene, { center, tunnels: [tunnel] }, { stairs });
  const rows = Array.from({ length: made.length / 6 }, (_, i) => [0, 2, 4].map((k) => made.readInt16LE(i * 6 + k)));
  assert.deepEqual([rows.length, rows[0], rows[1], rows[3]], [4, [0, 8, 1120], [40, 400, 90], [0, -400, 120]]);
  assert.ok(Math.abs(rows[2][1] - 200) >= 3 && rows[2][2] === 1068);
  // Doing it again changes nothing, so a place that is already clear keeps its file.
  assert.ok(clearTrees(made, scene, { center, tunnels: [tunnel] }, { stairs }).equals(made));
});
