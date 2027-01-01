import assert from "node:assert/strict";
import test from "node:test";
import { groundOf } from "../src/builder/blocked.mjs";
import { fillDips } from "../src/builder/hang.mjs";

// A bridge 1,000 m long that runs north from the middle of the map, 30 m up. Decks are in half meters.
const DEGREE = 111320, center = [0, 0], bridge = { ends: [[0, 0], [1000 / DEGREE, 0]], width: 20, deck: 30 };
const main = () => [12, 0, -300, 50, 0, -160, 53, 0, 0, 60, 0, 2000, 60], bank = (y = -320) => [12, 0, y, 56, 0, -300, 50];
const up = (d) => d.filter((_, i) => i && i % 3 === 0);

test("a road that sinks between its bank and the bridge runs straight up to the bridge", () => {
  const scene = { decks: [main(), bank()], posts: [[0, -160, 53, 0, 12]] };
  assert.equal(fillDips(scene, bridge, center), 3);
  assert.deepEqual(up(scene.decks[1]), [56, 56]);
  assert.deepEqual(up(scene.decks[0]), [56, 58, 60, 60]);
  // The post under it grows as much as the road.
  assert.equal(scene.posts[0][2], 58);
  assert.equal(fillDips(scene, bridge, center), 0);
});

test("a road that only goes down stays, and so does one with a junction in the dip", () => {
  const down = { decks: [main(), [12, 0, -420, 44, 0, -300, 50]] }, joined = { decks: [main(), bank(), [12, 200, -300, 50, 0, -300, 50]] };
  for (const scene of [down, joined]) { const was = structuredClone(scene); assert.equal(fillDips(scene, bridge, center), 0); assert.deepEqual(scene, was); }
});

test("a bridge whose road goes down a hill before it starts begins higher up the hill, on both roadways", () => {
  // A hill that begins 150 m before the bridge, 25 m high there, and climbs 1 m every 10 m. One roadway starts on a street from the south, and the other ends in one.
  const across = 21, height = (row) => (row < 13 ? 0 : 25 + (row - 13) * 5), rows = Array.from({ length: across }, (_, row) => height(row) * 10);
  const steps = rows.flatMap((h, row) => [h - (rows[row - 1] ?? 0), ...Array(across - 1).fill(0)]), hills = { half: 500, across, steps }, wide = { ...bridge, width: 40 };
  const scene = { hills, decks: [[12, -20, -300, 50, -20, -160, 53, -20, 0, 60, -20, 2000, 60], [12, 20, 2000, 60, 20, 0, 60, 20, -160, 53, 20, -300, 50]], roads: [[12, -20, -900, -20, -300], [12, 20, -300, 20, -900]], oneWay: { roads: [0, 1], decks: [0, 1] }, deckColors: ["", ""] }, streets = new Map();
  assert.ok(fillDips(scene, wide, center, streets) > 0);
  assert.equal(scene.decks.length, 4);
  assert.deepEqual(scene.banks, [2, 3]);
  assert.deepEqual(scene.oneWay.decks, [0, 1, 2, 3]);
  assert.deepEqual([...streets], [[2, 0], [3, 1]]);
  // Both rise alike, and each new piece runs the way its street does.
  assert.deepEqual(up(scene.decks[0]), up(scene.decks[1]).toReversed());
  assert.deepEqual(up(scene.decks[2]), up(scene.decks[3]).toReversed());
  assert.deepEqual(scene.decks[2].slice(-3), scene.decks[0].slice(1, 4));
  assert.deepEqual(scene.decks[3].slice(1, 4), scene.decks[1].slice(-3));
  assert.deepEqual(scene.roads[0].slice(-2), scene.decks[2].slice(1, 3));
  assert.deepEqual(scene.roads[1].slice(1, 3), scene.decks[3].slice(-3, -1));
  // Neither lies under the hill, and both meet it without a step.
  const ground = groundOf(hills);
  for (const d of scene.decks.slice(2)) for (let i = 1; i < d.length; i += 3) assert.ok(d[i + 2] / 2 > ground(d.slice(i, i + 2)) + 0.1);
  assert.ok(scene.decks[2][3] / 2 < ground(scene.decks[2].slice(1, 3)) + 0.25);
});
