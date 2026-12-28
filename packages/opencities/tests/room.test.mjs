import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { backOf, PITCH } from "../src/engine/explore/views.ts";
import { cameraAt, ceilingAt, keepIn, keepOver, onFloor, tiltedIn, upward } from "../src/engine/room.ts";

// A square room, 10 m each way, with one column east of its middle.
const room = { outline: [[-5, -5], [5, -5], [5, 5], [-5, 5]], columns: [[2, 0, 1]], ceiling: { wall: 3 } };

test("people stay on the floor, and out of the columns", () => {
  assert.deepEqual(keepIn(room, { x: 0, z: 0 }, 0.35), { x: 0, z: 0 });
  assert.equal(keepIn(room, { x: 4.9, z: 0 }, 0.35).x, 4.65);
  assert.equal(keepIn(room, { x: -7, z: 0 }, 0.35).x, -4.65);
  const at = keepIn(room, { x: 1.2, z: 0 }, 0.35);
  assert.ok(Math.abs(at.x - 0.65) < 1e-9 && at.z === 0);
});

test("the camera stays in the room, and rises when there is no room behind", () => {
  const open = cameraAt(room, { x: 0, y: 1.5, z: 0 }, [0, 0, 1], 2);
  assert.deepEqual(open, { x: 0, y: 1.5, z: 2, slid: false });
  const near = cameraAt(room, { x: -4.5, y: 1.5, z: 0 }, [-1, 0, 0], 4.6);
  assert.ok(near.slid && onFloor(room, near.x, near.z) && near.y === 2.5, JSON.stringify(near));
  assert.equal(cameraAt(room, { x: 0, y: 1.5, z: 0 }, [0, 1, 0], 20).y, 2.5);
  assert.equal(cameraAt(room, { x: 0, y: 1.5, z: 0 }, [0, -1, 0], 20).y, 0.3);
});

test("a wall never stands between the camera and the person", () => {
  // Someone in a niche south of the room, near its side.
  const niched = { outline: [[-5, -5], [-1, -5], [-1, -8], [1, -8], [1, -5], [5, -5], [5, 5], [-5, 5]], ceiling: { wall: 3 } };
  const eye = cameraAt(niched, { x: 0.8, y: 1.5, z: 7 }, [Math.SQRT1_2, 0, -Math.SQRT1_2], 5);
  for (let i = 0; i <= 50; i++) assert.ok(onFloor(niched, 0.8 + ((eye.x - 0.8) * i) / 50, 7 + ((eye.z - 7) * i) / 50), JSON.stringify(eye));
});

test("a dome rises over the middle of a round hall", () => {
  const hall = { ceiling: { wall: 20, dome: 20, niche: 10 } };
  assert.equal(ceilingAt(hall, 0, 0), 40);
  assert.equal(ceilingAt(hall, 25, 0), 10);
});

test("someone can walk from the Pantheon's door to its middle", () => {
  const hall = JSON.parse(readFileSync(new URL("../../../places/it/rome/interiors/r3374342.json", import.meta.url), "utf8"));
  const at = { x: hall.start.at[0], z: -hall.start.at[1] };
  assert.ok(onFloor(hall, at.x, at.z));
  for (let i = 0; i < 200; i++) { at.z += 0.1; keepIn(hall, at, 0.35); }
  assert.ok(Math.abs(at.x) < 0.01 && Math.abs(at.z - 2) < 0.01, `stopped at ${at.x}, ${at.z}`);
});

test("someone who flies high slides along the wall over a niche, and can still walk into it", () => {
  const hall = { ceiling: { wall: 20, dome: 20, niche: 10 } }, high = keepOver(hall, { x: 0, z: 23 }, 20, 0.35);
  assert.ok(Math.abs(high.z - 19.65) < 1e-9 && high.x === 0);
  // The steep edge of the dome holds them too, and its flatter middle doesn't.
  const edge = keepOver(hall, { x: 0, z: 19 }, 32, 0.35);
  assert.ok(Math.abs(ceilingAt(hall, 0, edge.z) - 32) < 0.02, JSON.stringify(edge));
  assert.deepEqual(keepOver(hall, { x: 0, z: 14 }, 40, 0.35), { x: 0, z: 14 });
  assert.deepEqual(keepOver(hall, { x: 0, z: 23 }, 10, 0.35), { x: 0, z: 23 });
  assert.deepEqual(keepOver({ ceiling: { wall: 3 } }, { x: 0, z: 23 }, 25, 0.35), { x: 0, z: 23 });
  // The camera behind them stays over it too.
  const round = Array.from({ length: 48 }, (_, i) => [24 * Math.sin((i * Math.PI) / 24), 24 * Math.cos((i * Math.PI) / 24)]);
  assert.ok(cameraAt({ ...hall, outline: round }, { x: 0, y: 25, z: 19 }, [0, 0, 1], 4.6).y > 19);
});

test("with the person in view, people can look up at the top of a dome, and the camera stays in the room", () => {
  const up = tiltedIn("behind", -9);
  assert.ok(up < -1.4 && tiltedIn("first", -9) === PITCH.first[0] && tiltedIn("behind", 9) === PITCH.behind[1]);
  // As outside until they look up farther than they can there.
  assert.equal(upward(PITCH.behind[0]), 0);
  assert.equal(upward(up), 1);
  for (const at of [{ x: 0, y: 1.5, z: 0 }, { x: -4.5, y: 1.5, z: -4.5 }, { x: 4.6, y: 1.5, z: 0 }]) for (let yaw = 0; yaw < 6.3; yaw += 0.3) for (let pitch = -0.5; pitch >= up; pitch -= 0.05) {
    const eye = cameraAt(room, at, backOf(yaw, pitch), 4.6, upward(pitch));
    assert.ok(onFloor(room, eye.x, eye.z) && eye.y >= 0.3 && eye.y <= 2.5, JSON.stringify({ at, yaw, pitch, eye }));
  }
  // The person is under the picture, not in front of the ceiling.
  const eye = cameraAt({ outline: room.outline, ceiling: { wall: 40 } }, { x: 0, y: 21.5, z: 0 }, backOf(0, up), 4.6, 1);
  assert.ok(Math.atan2(21.8 - eye.y, eye.z) < -up - 0.57, JSON.stringify(eye));
});
