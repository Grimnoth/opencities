import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { addTraveler, travelersIn } from "../src/engine/beside.ts";
import { pickAt, solidsOf, standing } from "../src/engine/pick.ts";
import { listed } from "../src/engine/squares.ts";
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
test("a spot keeps its building, whatever comes, leaves or changes after the picture", () => {
  // A square with one house, 10 m wide and so far to the north, in half meters.
  const ring = (away) => [-10, away, 10, away, 10, away + 20, -10, away + 20], house = (id, away, high = 60) => ({ rows: { b: [[0, id, high, ...ring(away)]], p: [], t: [] } }), part = (id, away, high) => [high, 0, 0, high, 0, 0, 0, 0, 1, id, ...ring(away)];
  const read = (rows, all) => solidsOf({ buildings: [], ...listed(rows) }, () => 0, all), at = (stood, up = 0) => pickAt(new THREE.Ray(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, up, -1).normalize()), stood())?.solid.id;
  for (const known of [false, true]) {
    const far = house("w1", 400), squares = new Map([["far", far]]);
    // Someone may have tapped there before.
    if (known) Object.assign(far, { solids: read(far.rows), walls: read(far.rows, true) });
    const then = standing([], squares.values(), read), asked = standing([], squares.values(), read);
    assert.equal(at(asked), "w1");
    squares.set("near", house("w2", 80));
    for (const stood of [then, asked]) assert.equal(at(stood), "w1", "one came");
    assert.equal(at(standing([], squares.values(), read)), "w2");
    squares.clear();
    for (const stood of [then, asked]) assert.equal(at(stood), "w1", "all left");
  }
  // Up close a building gets its real walls: here a tower where the picture shows a low house.
  const low = { rows: { b: [], p: [part("w3", 80, 10)], t: [] } }, then = standing([], [low], read);
  low.rows.p = [part("w3", 80, 200)];
  assert.equal(at(then, 0.5), undefined);
  assert.equal(at(standing([], [low], read), 0.5), "w3");
  // What was worked out already, such as a bridge's blocks, isn't worked out again, and a list that grows later changes nothing.
  const ready = read(house("w4", 200).rows), stood = standing(ready, [], () => assert.fail("nothing to read"));
  ready.push(...read(house("w5", 80).rows));
  assert.equal(at(stood), "w4");
});
