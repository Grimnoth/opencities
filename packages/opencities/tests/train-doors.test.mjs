import test from "node:test";
import assert from "node:assert/strict";
import { BufferGeometry, Matrix4 } from "three";
import { timeline } from "../src/engine/timetable.ts";
import { doorOpening, trainDoors } from "../src/engine/train-doors.ts";

const wait = { start: 20, end: 40 };
const platform = (from, to, side = -1, height = 0.76) => [
  { x: from, y: height, z: side * 1.7 }, { x: to, y: height, z: side * 1.7 },
  { x: to, y: height, z: side * 5 }, { x: from, y: height, z: side * 5 },
];
const facing = (east, x = 0) => new Matrix4().makeRotationY(east ? Math.PI / 2 : -Math.PI / 2).setPosition(x, 0.12, 0);
function cars(platforms, count = 1) {
  const doors = trainDoors(platforms), shape = new BufferGeometry();
  doors.add("cab", shape, count, 18);
  return { doors, openings: shape.getAttribute("aDoors") };
}

test("doors open smoothly after arrival, dwell and close before departure, not at a signal", () => {
  const at = (t) => doorOpening(t, wait);
  assert.equal(at(20.1), 0);
  assert.ok(0 < at(20.8) && at(20.8) < at(21.3) && at(21.3) < 1);
  assert.equal(at(30), 1);
  assert.ok(1 > at(38) && at(38) > at(39) && at(39) > 0);
  assert.equal(at(39.8), 0);
  assert.equal(doorOpening(30), 0);
  assert.equal(doorOpening(30, { start: 29, end: 31 }), 0);
});

test("a train starting at the platform stays still for its whole first stop", () => {
  const { at, waitAt } = timeline({ starts: true, long: 1000, stops: [[0, 20], [585.4, 20]] }, 111.6, 17);
  assert.equal(doorOpening(10, waitAt(10)), 1);
  for (const t of [0, 0.1, 10, 19.9, 20]) assert.equal(at(t), 111.6);
  assert.equal(waitAt(20), undefined);
  assert.ok(at(21) > at(20));
});

test("oppositely facing cabs open toward the same platform, even after seeking to another stop", () => {
  const { doors, openings } = cars([platform(-25, 25), platform(75, 125, 1)], 2);
  for (const [x, stop, sign] of [[0, wait, 1], [100, { start: 60, end: 80 }, -1], [0, wait, 1]]) {
    doors.set("cab", 0, facing(true, x - 9), stop.start + 5, stop);
    doors.set("cab", 1, facing(false, x + 9), stop.start + 5, stop);
    assert.deepEqual([...openings.array], [sign, sign, -sign, -sign]);
  }
  doors.set("cab", 0, facing(true), 45);
  assert.deepEqual([...openings.array], [0, 0, -1, -1]);
});

test("each doorway needs a platform at its level, beside both jambs, on the actual car", () => {
  const { doors, openings } = cars([platform(-4.8, 8), platform(-12, -1, 1, 7.76)], 3);
  doors.set("cab", 0, facing(true), 30, wait);
  doors.set("cab", 1, facing(false), 30, wait);
  doors.set("cab", 2, facing(true, 18.6), 30, wait);
  assert.deepEqual([...openings.array], [0, 1, -1, 0, 0, 0]);
});
