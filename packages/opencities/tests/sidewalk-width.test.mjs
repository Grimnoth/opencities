import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { streetNear } from "../src/engine/explore/street-near.ts";
import { streetsOf } from "../src/engine/explore/streets.ts";

const skin = { defines: {}, uniforms: {} };
const east = [10, -120, 0, 120, 0];
const south = [10, 120, -22, -120, -22]; // A metre between the two curbs.

function arrival(roads, sidewalk) {
  const streets = streetsOf(new THREE.Scene(), roads, [], () => 0, skin);
  try {
    streets.sidewalks(sidewalk);
    streets.follow(0, 0, []);
    const spot = streetNear(roads, [], 0, 0, undefined, undefined, sidewalk);
    assert.ok(streets.floor(spot.x, 0, spot.z) > 0.15, "arrive on the raised strip");
    return spot;
  } finally { streets.dispose(); }
}

test("a pedestrian fits on the only mapped sidewalk between parallel roads", () => {
  // With both sidewalks present, the nearest strip is only half a metre wide.
  const roads = [east, south];
  const onlyRight = () => ({ left: false, right: true });
  assert.equal(arrival(roads, onlyRight).z, 5.25);
  // A missing sidewalk across the gap leaves the whole metre available.
  assert.equal(arrival(roads, i => ({ left: false, right: i === 0 })).z, 5.5);
});

test("diagonal streets share the gap perpendicular to the road", () => {
  const roads = [[9, -72, -96, 72, 96], [9, 88, 84, -56, -108]];
  const spot = arrival(roads, () => ({ left: false, right: true }));
  assert.ok(Math.abs(spot.x - 3.8) < 0.001 && Math.abs(spot.z - 2.85) < 0.001);
});

test("reversing a road swaps the side that shares the gap", () => {
  const west = [10, 120, 0, -120, 0];
  const roads = [[8, 2000, 0, 2200, 0], west, south];
  // The distant road is omitted from the drawing and keeps its original index.
  assert.equal(arrival(roads, i => ({ left: i === 1, right: i === 2 })).z, 5.25);
});

test("use the other side if the usual spot is outside a clipped sidewalk", () => {
  assert.equal(arrival([east, south], () => undefined).z, -6.6);
  const touching = [10, 120, -20, -120, -20];
  assert.equal(arrival([east, touching], () => ({ left: true, right: true })).z, -6.6);
  // Without a sidewalk callback the original offset is unchanged.
  assert.equal(streetNear([east, south], [], 0, 0).z, 6.6);
});

test("nearby sidewalks do not shift cars, footpaths or bridge landings", () => {
  const roads = [east, south], sidewalk = () => ({ left: true, right: false });
  const path = [[2, -120, -2, 120, -2]], bridge = [[8, -120, -8, 12, 120, -8, 16]];
  const near = (z, lane, walk, read) => streetNear(roads, bridge, 0, z, lane, walk, read);
  assert.deepEqual(near(0, { left: false, facing: 0 }, path, sidewalk), near(0, { left: false, facing: 0 }, path));
  assert.equal(near(1, undefined, path, sidewalk).z, 1);
  assert.deepEqual(near(4, undefined, path, sidewalk), near(4, undefined, path));
  assert.equal(near(4, undefined, path, sidewalk).y, 7);
});

test("grass can ask where a sidewalk lies, and only the side that has one says so", () => {
  const streets = streetsOf(new THREE.Scene(), [east], [], () => 0, skin);
  try {
    streets.sidewalks(() => ({ left: false, right: true }));
    streets.follow(0, 0, []);
    // The road is 10 m wide, with 7 m of sidewalk on its right.
    assert.deepEqual([-8, -5.5, 5.5, 8, 11.5, 12.5].map((z) => streets.paved(0, z)), [false, false, true, true, true, false]);
    assert.deepEqual([12.2, 12.6].map((z) => streets.paved(0, z, 0.35)), [true, false]);
  } finally { streets.dispose(); }
});
