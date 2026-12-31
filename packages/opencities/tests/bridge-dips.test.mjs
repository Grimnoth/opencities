import assert from "node:assert/strict";
import test from "node:test";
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
