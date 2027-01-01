import assert from "node:assert/strict";
import test from "node:test";
import { backOf, ORBIT, PITCH, pulled, spinFrom, tilted, turned, zoomed, roomy } from "../src/engine/explore/views.ts";

test("a picture starts with what they were seeing", () => {
  const up = spinFrom("first", 1, -1.1, 4.6);
  assert.deepEqual([up.yaw, up.pitch, up.eyes], [1, -1.1, true]);
  assert.equal(spinFrom("behind", 1, 0.3, 7).far, 7);
  assert.equal(spinFrom("behind", 1, 0.3, 7).eyes, false);
});

test("a picture through their eyes stays there until they zoom out, and then circles them", () => {
  const eyes = spinFrom("first", 0, -1.1, 4.6), near = pulled(eyes, 0.5), out = pulled(eyes, 1.1);
  assert.equal(near.eyes, true);
  assert.equal(turned(eyes, 0, -1000).pitch, PITCH.first[0]);
  assert.equal(out.eyes, false);
  assert.ok(out.far >= ORBIT.near && out.pitch >= PITCH.orbit[0]);
  assert.equal(turned(out, 0, 1000).pitch, PITCH.orbit[1]);
});

test("through their own eyes they look up higher than from behind", () => {
  assert.equal(tilted("first", -5), PITCH.first[0]);
  assert.ok(PITCH.first[0] < PITCH.behind[0]);
  assert.equal(tilted("behind", 0.3), 0.3);
});

test("the circling camera comes no nearer and goes no farther than its limits", () => {
  assert.equal(zoomed(4, 0.01), ORBIT.near);
  assert.equal(zoomed(4, 1000), ORBIT.far);
  assert.equal(zoomed(4, 2), 8);
});

test("the camera is south of someone who looks north, and above them when they look down", () => {
  const [x, y, z] = backOf(0, 0.5);
  assert.ok(Math.abs(x) < 1e-9 && y > 0 && z > 0);
  assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
});

test("someone who arrives with their back to a wall turns until the camera fits behind them", () => {
  const near = (a, b) => assert.ok(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-9, `${a} is not ${b}`);
  near(roomy(0.3, () => 4.6, 4.6), 0.3);
  // Half the room is enough to keep looking the same way.
  near(roomy(0.3, () => 2.5, 4.6), 0.3);
  // A lane that runs along x, with houses 1 m away on both sides.
  const lane = (yaw) => Math.min(4.6, 1 / Math.max(1e-6, Math.abs(Math.cos(yaw))));
  near(roomy(0, lane, 4.6), Math.PI / 2);
  // Closed in all around, the most room wins.
  near(roomy(0, (yaw) => 1 + Math.max(0, Math.cos(yaw - Math.PI)), 4.6), Math.PI);
});
