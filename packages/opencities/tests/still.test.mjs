import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { addTraveler, travelersIn } from "../src/engine/beside.ts";
import { pickAt } from "../src/engine/pick.ts";
import { cropOf, groundUnder, onScreen, without } from "../src/engine/still.ts";

test("a picture is cut around its middle, and only when it is too wide or too tall", () => {
  assert.deepEqual(cropOf(1200, 900), { x: 0, y: 0, width: 1200, height: 900 });
  assert.deepEqual(cropOf(3000, 1000), { x: 750, y: 0, width: 1500, height: 1000 });
  assert.deepEqual(cropOf(600, 1300), { x: 0, y: 250, width: 600, height: 800 });
  for (const [w, h] of [[1, 1], [375, 667], [667, 375], [1441, 733], [2880, 1301]]) {
    const c = cropOf(w, h), shape = c.width / c.height;
    assert.ok(shape >= 0.75 && shape <= 1.5 && c.x >= 0 && c.y >= 0 && c.x + c.width <= w && c.y + c.height <= h, `${w} x ${h}`);
  }
});
test("a spot on the cut picture is the same spot on the screen", () => {
  const crop = cropOf(3000, 1000), near = (a, b) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < 1e-9, `${a} is not ${b}`));
  near(onScreen(crop, 3000, 1000, 0.5, 0.5), [0, 0]);
  near(onScreen(crop, 3000, 1000, 0, 0), [-0.5, 1]);
  near(onScreen(crop, 3000, 1000, 1, 1), [0.5, -1]);
});
test("only people and what they ride leave the picture, and all of them come back as they were", () => {
  const scene = new THREE.Scene(), house = new THREE.Mesh(), me = new THREE.Group(), label = new THREE.Sprite(), other = new THREE.Group();
  scene.add(house);
  addTraveler(scene, me, label, other);
  label.visible = false;
  assert.deepEqual(travelersIn(scene), [me, label, other]);
  const seen = () => [house, me, label, other].map((o) => o.visible);
  assert.deepEqual(without(travelersIn(scene), seen), [true, false, false, false]);
  assert.deepEqual(seen(), [true, true, false, true]);
  assert.throws(() => without(travelersIn(scene), () => { throw new Error("no picture"); }), /no picture/);
  assert.deepEqual(seen(), [true, true, false, true]);
  other.removeFromParent();
  assert.deepEqual(travelersIn(scene), [me, label]);
});
test("a look down ends on the ground or on the hill in front of it, and one at the sky ends nowhere", () => {
  const from = (y, dy) => new THREE.Ray(new THREE.Vector3(0, y, 0), new THREE.Vector3(0, dy, -1).normalize());
  const flat = groundUnder(from(100, -1), () => 0, 5000);
  assert.ok(Math.abs(flat.z + 100) < 0.1 && Math.abs(flat.y) < 0.1, JSON.stringify(flat));
  const hill = groundUnder(from(100, -0.1), (_, z) => (z < -500 ? 90 : 0), 5000);
  assert.ok(Math.abs(hill.z + 500) < 1, JSON.stringify(hill));
  // A mountain higher than the eye is no sky.
  assert.ok(groundUnder(from(100, 0.05), (_, z) => (z < -900 ? 400 : 0), 5000));
  assert.equal(groundUnder(from(100, 0.05), () => 0, 5000), null);
  assert.equal(groundUnder(from(100, -0.01), () => 0, 5000), null);
});
test("a mark on a wall knows how far away the wall is", () => {
  const ring = [[-5, 40], [5, 40], [5, 50], [-5, 50]].map(([x, y]) => new THREE.Vector2(x, y)), wall = { id: "w1", low: 0, high: 30, ring, box: new THREE.Box3(new THREE.Vector3(-5, 0, -50), new THREE.Vector3(5, 30, -40)) };
  const found = pickAt(new THREE.Ray(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, 0, -1)), [wall]);
  assert.equal(found.solid.id, "w1");
  assert.ok(Math.abs(found.far - 40) < 1e-9);
});
