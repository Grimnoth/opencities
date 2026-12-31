import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { bedOf } from "../src/engine/explore/beds.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { streetsOf } from "../src/engine/explore/streets.ts";

// A street 10 m wide along x, with paving from 5 to 12 m on both sides.
const net = roadsOf([[10, -140, 0, 140, 0]]), paved = (x, z) => Math.abs(z) > 5 && Math.abs(z) < 12, tree = (z, r = 0.2) => ({ x: 3, z, r, tall: 4 });

test("a trunk in the paving gets a square of soil around it, on either side of the street", () => {
  for (const s of [-1, 1]) {
    const b = bedOf(tree(8 * s), net, paved);
    assert.ok(Math.abs(b.x - 3) < 1e-6 && Math.abs(b.z - 8 * s) < 1e-6);
    assert.ok(Math.abs(b.along - 0.84) < 1e-6 && Math.abs(b.across - 0.84) < 1e-6);
  }
  assert.ok(bedOf(tree(8, 0.7), net, paved).along >= 1, "a thick trunk still has soil around it");
});

test("a bed keeps off the curb stone and stops at the end of the paving", () => {
  for (const s of [-1, 1]) {
    const near = bedOf(tree(5.9 * s), net, paved), far = bedOf(tree(11.7 * s), net, paved);
    assert.ok(Math.abs(near.z) - near.across >= 5.37, `${near.z} ${near.across}`);
    assert.ok(Math.abs(far.z) + far.across <= 12, `${far.z} ${far.across}`);
  }
});

test("a tree on grass or in the road gets none", () => {
  assert.equal(bedOf(tree(14), net, paved), null);
  assert.equal(bedOf(tree(2), net, () => true), null);
});

test("beds lie on the drawn sidewalk, and are made again only after a walk or a new street", () => {
  const scene = new THREE.Scene(), roads = [[10, -280, 0, 280, 0]], streets = streetsOf(scene, roads, [], (x) => x * 0.02, { defines: {}, uniforms: {} });
  try {
    let asked = 0;
    const trees = () => { asked++; return [tree(8), tree(20)]; }, grown = {}, own = roadsOf(roads);
    streets.follow(0, 0, []);
    streets.plant(0, 0, grown, own, trees);
    const g = scene.children.at(-1).geometry, at = g.attributes.position;
    assert.equal(at.count, 4);
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(at.getY(i) - at.getX(i) * 0.02 - 0.19) < 0.01);
    streets.plant(5, 0, grown, own, trees);
    assert.equal(asked, 1);
    streets.plant(30, 0, grown, own, trees);
    assert.equal(asked, 2);
  } finally { streets.dispose(); }
  assert.equal(scene.children.length, 0);
});
