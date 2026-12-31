import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { boxesOf, insideOf, junctionsNear } from "../src/engine/explore/boxes.ts";
import { signalsNear } from "../src/engine/explore/posts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { armsOf, streetsOf } from "../src/engine/explore/streets.ts";

// Lines are in half meters. The carriageways are 24 m apart, and each piece ends at a crossing, as on the map.
const west = [[11, 400, 24, 24, 24], [11, 24, 24, -24, 24], [11, -24, 24, -400, 24]], east = [[11, -400, -24, -24, -24], [11, -24, -24, 24, -24], [11, 24, -24, 400, -24]];
const south = [[11, -24, 400, -24, 24], [11, -24, 24, -24, -24], [11, -24, -24, -24, -400]], north = [[11, 24, -400, 24, -24], [11, 24, -24, 24, 24], [11, 24, 24, 24, 400]];
const both = [...west, ...east, ...south, ...north], all = both.map((_, i) => i);

test("two divided roads make one junction, with nothing between the carriageways", () => {
  const { boxes, middles } = boxesOf(both, all);
  assert.equal(middles.length, 1);
  assert.deepEqual(middles[0].map(([x, z]) => `${x},${z}`).sort(), ["-12,-12", "-12,12", "12,-12", "12,12"]);
  assert.deepEqual([...boxes.keys()].map((r) => both.indexOf(r)).sort((a, b) => a - b), [1, 4, 7, 10]);
  for (const list of boxes.values()) assert.deepEqual(list, [[0, 24]]);
});

test("a plain street is quiet between the carriageways it crosses, also as one long line with a bend", () => {
  const street = [9, 0, -400, 0, -24, 2, 0, 0, 24, 0, 400], split = [[11, 400, 24, 0, 24], [11, 0, 24, -400, 24], [11, -400, -24, 0, -24], [11, 0, -24, 400, -24]];
  const [[from, to]] = boxesOf([...split, street], [0, 1, 2, 3]).boxes.get(street);
  const list = boxesOf([...split, street], [0, 1, 2, 3]).boxes.get(street);
  assert.equal(Math.min(from, ...list.map((b) => b[0])), 188);
  assert.ok(Math.abs(Math.max(to, ...list.map((b) => b[1])) - 212.04) < 0.1);
});

test("other crossings keep their crosswalks", () => {
  // Two-way streets, two one-way streets that go the same way, and carriageways far apart.
  assert.equal(boxesOf(both, []).boxes.size, 0);
  assert.equal(boxesOf(both.map(([w, ...l], i) => (i < 3 || (i > 5 && i < 9) ? [w, ...l.slice(2), ...l.slice(0, 2)] : [w, ...l])), all).boxes.size, 0);
  assert.equal(boxesOf(both.map(([w, ...l]) => [w, ...l.map((v) => (Math.abs(v) === 24 ? v * 2 : v))]), all).boxes.size, 0);
});

test("no crosswalk is painted and no light stands in the middle of the junction", () => {
  const junctions = boxesOf(both, all), inside = insideOf(junctions.boxes), net = roadsOf(both);
  const free = (given) => {
    const scene = new THREE.Scene(), streets = streetsOf(scene, both, [], () => 0, { defines: {}, uniforms: {} }, false, [], armsOf(both), false, given && (() => given));
    try {
      streets.follow(0, 0, []);
      const m = scene.children[1], p = m.geometry.attributes.position, r = m.geometry.attributes.aRoad, out = { middle: -99, outside: -99 };
      for (let i = 0; i < p.count; i++) {
        const x = Math.abs(m.position.x + p.getX(i) * m.scale.x), z = Math.abs(m.position.z + p.getZ(i) * m.scale.z), k = Math.max(x, z) > 18 ? "outside" : Math.min(x, z) < 6 ? "middle" : null;
        if (k) out[k] = Math.max(out[k], r.getZ(i) / 128);
      }
      return out;
    } finally { streets.dispose(); }
  };
  assert.ok(free().middle > 4);
  // The first stripes start 1 m from the crossing road.
  assert.ok(free(junctions).middle < 1);
  assert.ok(free(junctions).outside > 6);
  const before = signalsNear(net, 0, 0, 100), after = signalsNear(net, 0, 0, 100, false, inside);
  assert.ok(before.length > after.length);
  assert.ok(after.length >= 8);
  assert.ok(after.every((s) => Math.max(Math.abs(s.x), Math.abs(s.z)) > 17));
});

test("around someone the same junction is found, and only there", () => {
  const near = junctionsNear(both, all);
  assert.equal(near(50, 0).middles.length, 1);
  assert.equal(near(50, 0), near(50, 0));
  assert.equal(near(900, 900).middles.length, 0);
  assert.equal(junctionsNear(both)(0, 0).boxes.size, 0);
});
