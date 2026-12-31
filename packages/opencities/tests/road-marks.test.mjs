import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { armsOf, streetsOf } from "../src/engine/explore/streets.ts";
import { CITIES, COUNTRIES, marksOf, markUniforms, PLAIN } from "../src/engine/road-marks.ts";

const places = new URL("../../../places/", import.meta.url);

test("every country and city in the list is one that we have", () => {
  for (const id of [...Object.keys(COUNTRIES), ...Object.keys(CITIES)]) assert.ok(existsSync(new URL(id, places)), id);
});

test("each place gets the marks of its city, then of its country", () => {
  assert.deepEqual([marksOf("us/washington").lights.kind, marksOf("us/salt-lake-city").lights.kind, marksOf("us/denver").lights.kind], ["ladder", "lines", "bars"]);
  assert.equal(marksOf("us/denver").centre.paint, "yellow");
  assert.deepEqual([marksOf("gb/london", true).lights.kind, marksOf("gb/london", true).other.kind, marksOf("gb/london", true).left], ["dots", "none", true]);
  assert.deepEqual([marksOf("hk/hong-kong").lights.paint, marksOf("hk/hong-kong").other.paint], ["yellow", "white"]);
  assert.deepEqual(marksOf("xx/new-place"), PLAIN);
});

test("the shader gets as many numbers as it reads, and never a period of zero", () => {
  for (const id of [...Object.keys(COUNTRIES), ...Object.keys(CITIES), "xx/new-place"]) {
    const u = markUniforms(marksOf(id)), sizes = { uBars: 6, uEdges: 6, uCentre: 8, uLane: 2, uGold: 3 };
    for (const [name, n] of Object.entries(sizes)) { assert.equal(u[name].value.length, n, `${id} ${name}`); assert.ok(u[name].value.every(Number.isFinite), id); }
    for (const i of [0, 3]) assert.ok(u.uBars.value[i] + u.uBars.value[i + 1] > 0, id);
  }
});

test("two main streets that cross have lights, and a side street doesn't", () => {
  const main = [12, -400, 0, 0, 0, 400, 0], cross = [12, 0, -400, 0, 0, 0, 400], side = [7, 200, 0, 200, 300];
  const arms = armsOf([main, cross, [12, -400, 0, 0, 0, 200, 0, 400, 0], side]);
  assert.equal(arms.get("0,0").signals, true);
  assert.ok(!arms.get("200,0").signals);
});

test("asphalt knows its stop lines and one-way streets", () => {
  const scene = new THREE.Scene(), main = [12, -200, 0, 0, 0, 200, 0], cross = [12, 0, -200, 0, 0, 0, 200];
  const streets = streetsOf(scene, [main, cross], [], () => 0, { defines: {}, uniforms: {} }, false, [], undefined, false, undefined, marksOf("gb/london", true), new Set([cross]));
  try {
    streets.follow(0, 0, []);
    const { aMark, position } = scene.children.find((m) => m.geometry.attributes.aMark).geometry.attributes, seen = new Set();
    assert.equal(aMark.count, position.count);
    for (let i = 0; i < aMark.count; i++) seen.add([aMark.getX(i), aMark.getY(i), aMark.getZ(i)].join());
    for (const want of ["2,1,0", "2,-1,0", "2,1,1", "2,-1,1"]) assert.ok(seen.has(want), want);
  } finally { streets.dispose(); }
});
