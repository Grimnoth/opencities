import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { beamsNear, glintsOf } from "../src/engine/explore/glints.ts";

const car = (x, z, y = 0) => ({ x, y, z, sin: 0, cos: 1, pitch: 0, long: 2.4, wide: 1, tall: 1.4, kind: 0, seed: 0, rolled: 0, brake: 0 });
const sign = (x, z) => ({ x, y: 3, z, width: 1, color: new THREE.Color(1, 0, 0.5) });
const lightOf = (night, rain) => ({ uNight: { value: night }, uFrost: { value: new THREE.Vector3(1000, rain, rain) } });

test("the nearest lamps, signs and cars light up what falls past them", () => {
  const beams = beamsNear([[5, 8, 0, 6], [300, 8, 0, 6]], [sign(3, 0), sign(200, 0)], [car(4, 0), car(0, 5, -999)], null, 0, 0);
  assert.deepEqual(beams.map((b) => b.kind), ["lamp", "sign", "car"]);
  assert.deepEqual(beams[0].ahead, [0, -1, 0]);
  assert.ok(beams[2].z > 2 && beams[2].ahead[2] > 0.9, "a beam starts at the front of the car and points ahead");
});

test("the car someone drives always counts, and never makes it too many", () => {
  const cars = Array.from({ length: 9 }, (_, i) => car(i + 1, 0)), beams = beamsNear([], [], cars, car(0, 60), 0, 0);
  assert.equal(beams.length, 4);
  assert.ok(beams[0].z > 60);
});

test("drops light up only after dark, as rain in the warm and as snow in the cold", () => {
  const scene = new THREE.Scene(), snow = { value: 0 }, scale = { value: 600 };
  const seen = (night, rain, y) => {
    const g = glintsOf(scene, lightOf(night, rain), snow, scale, false), any = g.falling(0.1, y), out = scene.children.filter((o) => o.visible).map((o) => o.type);
    g.dispose();
    assert.equal(scene.children.length, 0);
    assert.equal(any, out.length > 0);
    return out;
  };
  assert.deepEqual(seen(0, 1, 0), []);
  assert.deepEqual(seen(1, 0, 0), []);
  assert.deepEqual(seen(1, 1, 0), ["LineSegments"]);
  assert.deepEqual(seen(1, 1, 2000), ["Points"]);
  snow.value = 1;
  assert.deepEqual(seen(1, 0, 0), ["Points"]);
});
