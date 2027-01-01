import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { blocksOf } from "../src/engine/pick.ts";
import { buildRails, carShape, carTop } from "../src/engine/rails.ts";
import { followTrain, pickTrain, trainInView } from "../src/engine/train-follow.ts";
import { wallCache } from "../src/engine/view.ts";

const coach = { long: 18, nose: 0.9 }, shape = carShape(coach).attributes.position;
const car = (at = {}) => ({
  name: "Green", shape,
  mover: { x: 0, y: 0, z: 0, sin: 0, cos: 1, pitch: 0, long: 9, wide: 1.43, top: (ahead, side) => carTop(coach, ahead, side), ...at },
});
const ray = (from, direction) => new THREE.Ray(new THREE.Vector3(...from), new THREE.Vector3(...direction).normalize());

test("a tap hits the nearest visible coach, not a train with the same name or the gap between cars", () => {
  const near = car({ y: 8 }), away = car({ y: -1e4 }), cars = [car(), away, near];
  const hit = pickTrain(ray([0, 30, 0], [0, -1, 0]), cars);
  assert.equal(hit.mover, near.mover);
  assert.ok(Math.abs(hit.distance - 18.1) < 0.01);
  assert.equal(pickTrain(ray([0, 30, 0], [0, -1, 0]), [away]), null);
  assert.equal(pickTrain(ray([0, 30, 9.25], [0, -1, 0]), cars), null);
  assert.equal(pickTrain(ray([1.42, 30, 8.98], [0, -1, 0]), cars), null, "beside the narrowing nose");
});

test("the ends and sides follow the drawn coach up a slope and around a turn", () => {
  const pitch = 0.14, train = car({ sin: 1, cos: 0, pitch });
  const side = ray([7, 3, -8], [0, 0, 1]);
  assert.ok(Math.abs(pickTrain(side, [train]).distance - 6.57) < 0.01);
  assert.equal(pickTrain(ray([7, 0.8, -8], [0, 0, 1]), [train]), null, "below the high end");
  assert.equal(pickTrain(ray([-15, 0.8, 0], [1, 0, 0]), [train]).mover, train.mover);
});

test("a coach still drawn at a tunnel mouth can only be tapped above the ground", () => {
  const down = ray([0, 30, 0], [0, -1, 0]), group = new THREE.Group();
  const visible = (y) => trainInView(down, pickTrain(down, [car({ y })]).distance, [], () => 0, group);
  assert.equal(visible(-5), false);
  assert.equal(visible(-3), true);
});

test("a tap reaches a coach below street level only in an open cutting", async (t) => {
  const ground = () => 0;
  const data = { tracks: [[1, -400, 0, -60, 400, 0, 0], [9, 0, 0, -60, 400, 0, 0]], platforms: [], cars: {}, trains: {}, trips: [], routes: [], period: 120 };
  const rails = await buildRails(data, ground, { defines: {}, uniforms: {} }, async () => {}, "", { flat: true, color: "#aaaaaa" });
  t.after(() => rails.dispose());
  const visible = (x, y) => trainInView(ray([x, 30, 0], [0, -1, 0]), 30 - y, [], ground, rails.group, rails.footing.cut);
  assert.equal(visible(-20, -2), true);
  assert.equal(visible(-20, -7), false);
  assert.equal(visible(20, -2), false);
});

test("taps don't pass through buildings or platform roofs", () => {
  const down = ray([0, 50, 0], [0, -1, 0]), group = new THREE.Group();
  const inView = (distance, walls) => trainInView(down, distance, walls, () => 0, group);
  const walls = blocksOf([{ id: "tower", shape: [{ ends: [[-10, 0], [10, 0]], width: 12, low: 0, high: 20 }] }], (p) => p);
  assert.equal(inView(40, walls), false);
  assert.equal(inView(25, walls), true);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 20).translate(0, 20, 0));
  group.add(roof);
  assert.equal(inView(40, []), false);
  assert.equal(inView(25, []), true);
  roof.geometry.dispose(); roof.material.dispose();
});

test("a train tap before the next square arrives does not leave walking with missing walls", () => {
  const block = (id) => blocksOf([{ id, shape: [{ ends: [[-10, 0], [10, 0]], width: 12, low: 0, high: 20 }] }], (p) => p);
  const squares = [block("opening")], walls = wallCache(squares, (square) => square);
  assert.deepEqual(walls.read().map((wall) => wall.id), ["opening"]);
  squares.push(block("late"));
  assert.equal(walls.ready(), false, "walking must still prepare its walls");
  assert.deepEqual(walls.read().map((wall) => wall.id), ["opening", "late"]);
});

test("following takes the short turn across north and ends when the selected coach vanishes or restarts", () => {
  const { mover } = car({ sin: 0.01, cos: -1 }), step = followTrain(mover, Math.PI);
  const start = step();
  Object.assign(mover, { x: 1, z: -3, sin: -0.01 });
  const next = step();
  assert.deepEqual([next.x, next.z, next.dx, next.dz], [1, -3, 1, -3]);
  assert.ok(Math.abs(next.angle - start.angle) < 0.03);
  assert.equal(step().dz, 0, "waits at the station");
  const other = followTrain(mover, next.angle);
  mover.y = -1e4;
  assert.equal(step(), null);
  mover.y = 0; mover.x = 1000;
  assert.equal(other(), null);
});
