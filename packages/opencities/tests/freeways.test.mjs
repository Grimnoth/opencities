import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { roadGeometry } from "../src/engine/build.ts";
import { streetNear } from "../src/engine/explore/street-near.ts";
import { streetsOf } from "../src/engine/explore/streets.ts";
import { FREEWAY, sidesOf, walksOf } from "../src/engine/freeways.ts";
import { ROADS } from "../src/builder/roads.mjs";

const freeway = [FREEWAY, -120, 0, 120, 0], trunk = [ROADS.trunk, -120, 0, 120, 0];

/** How high the sidewalk is at a spot, on level ground at 0. */
function floorOf(roads, walks) {
  const streets = streetsOf(new THREE.Scene(), roads, [], () => 0, { defines: {}, uniforms: {} }, false, [], undefined, false, undefined, undefined, undefined, walks);
  streets.follow(0, 0, []);
  return (x, z) => streets.floor(x, 0, z);
}

test("only a freeway is as wide as one", () => {
  assert.deepEqual(Object.keys(ROADS).filter((k) => ROADS[k] === FREEWAY), ["motorway"]);
});

test("a freeway has no sidewalks, and a wide street keeps both", () => {
  const beside = floorOf([freeway]), wide = floorOf([trunk]);
  for (const z of [-11, 11]) { assert.ok(!(beside(0, z) > 0.1)); assert.ok(wide(0, z) > 0.15); }
});

test("a freeway keeps the one sidewalk that the map has", () => {
  // The right side of a road that runs east is in the south, which is +z.
  const floor = floorOf([freeway], [[0, 0, 1]]);
  assert.ok(floor(0, 11) > 0.15);
  assert.ok(!(floor(0, -11) > 0.1));
});

test("only a side that the map names counts on a freeway", () => {
  const said = [{ sidewalk: { right: true } }, { sidewalk: { left: false, right: false } }, undefined, { sidewalk: { left: true, right: true } }];
  assert.deepEqual(walksOf([freeway, freeway, freeway, trunk], (i) => said[i]), [[0, 0, 1]]);
  assert.deepEqual(sidesOf(FREEWAY, { right: true }), { left: false, right: true });
  assert.equal(sidesOf(ROADS.trunk), undefined);
});

test("the picture of the ground has the same sidewalks", () => {
  const width = (roads, walks) => { const g = roadGeometry(roads, true, walks); g.computeBoundingBox(); return g.boundingBox.max.z - g.boundingBox.min.z; };
  assert.equal(width([freeway]), 16);
  assert.equal(width([freeway], [[0, 0, 1]]), 23);
  assert.equal(width([trunk]), 21);
});

test("someone on foot arrives beside a street rather than a freeway at the same distance", () => {
  const street = [10, -120, 60, 120, 60];
  assert.ok(streetNear([freeway, street], [], 0, -14).z < -20);
});
