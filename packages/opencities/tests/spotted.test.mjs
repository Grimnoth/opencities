import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { spotter } from "../src/engine/spotted.ts";

// A street that runs east, a pond, a bridge and flat ground. Lists count in half meters, north up.
const data = { reach: 500, inland: true, roads: [[10, -400, 0, 400, 0]], decks: [[8, -100, 300, 20, 100, 300, 20]], water: [[100, 100, 200, 100, 200, 200, 100, 200]], land: [], islands: [], piers: [] };
const at = spotter(data, () => 0), down = (x, z, more = {}) => at(new THREE.Ray(new THREE.Vector3(x, 200, z), new THREE.Vector3(0, -1, 0)), { solids: [], trees: null, lights: [], posts: [], ...more });
const along = (from, to, more = {}) => at(new THREE.Ray(new THREE.Vector3(...from), new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize()), { solids: [], trees: null, lights: [], posts: [], ...more });

test("a tap finds the street, the sidewalk, the bridge, the water or the bare ground", () => {
  assert.deepEqual([down(20, 0)?.kind, down(20, 0)?.road], ["road", 0]);
  assert.equal(down(20, 7)?.kind, "road", "the sidewalk belongs to the street");
  assert.equal(down(20, 30)?.kind, "ground");
  assert.equal(down(75, -75)?.kind, "water");
  assert.deepEqual([down(0, -150)?.kind, down(0, -150)?.deck], ["road", 0]);
  assert.equal(along([0, 2, 50], [0, 60, 300]), null, "the sky is nothing");
});
test("a tap finds a tree from above and from the street, and nothing beside it", () => {
  const trees = new Int16Array([40, -60, 120]); // 20 m east, 30 m south, 12 m tall
  assert.deepEqual([down(20, 30, { trees })?.kind, down(20, 30, { trees })?.x, down(20, 30, { trees })?.z], ["tree", 20, 30]);
  assert.equal(along([20, 2, 60], [20, 9, 30], { trees })?.kind, "tree");
  assert.equal(along([20, 2, 60], [20, 1, 30], { trees })?.kind, "tree", "its trunk");
  assert.equal(down(28, 30, { trees })?.kind, "ground");
});
test("a tall thin post is a light, and a low one is a street item", () => {
  const posts = [{ x: 20, z: 30, r: 0.1, tall: 8 }, { x: 40, z: 30, r: 0.3, tall: 1 }, { x: 60, z: 30, r: 0.2, tall: 9, utility: true }];
  const seen = (x, y) => along([x, 2, 45], [x, y, 30], { posts })?.kind;
  assert.deepEqual([seen(20, 5), seen(40, 0.5), seen(60, 5)], ["light", "item", "item"]);
});
