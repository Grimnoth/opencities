import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { streetsOf } from "../src/engine/explore/streets.ts";
import { groundOf } from "../src/engine/hills.ts";

const across = 41, heights = Array.from({ length: across * across }, (_, i) => ((i * 7) % 5) * 5);
const ground = groundOf({ half: 400, across, low: 0, steps: heights.map((h, i) => h - (heights[i - 1] ?? 0)) });
const roads = [[10, -700, 0, 700, 0], [8, 0, 0, 0, 500], [8, 150, -400, 150, 400], [14, -600, 200, 600, 260]];
const make = () => { const scene = new THREE.Scene(); return { scene, streets: streetsOf(scene, roads, [], ground, { defines: {}, uniforms: {} }) }; };
const drawn = ({ scene }) => scene.children.map((m) => [m.position.toArray(), Array.from(m.geometry.index.array), ...Object.values(m.geometry.attributes).map((a) => Array.from(a.array))]);

test("new paving comes in small steps, shows only when it is complete, and is the same as all at once", () => {
  const solids = [], slow = make(), fast = make();
  slow.streets.follow(0, 0, solids, 0);
  const first = drawn(slow);
  assert.ok(first[1][1].length > 0, "the first paving is there right away");
  let frames = 0;
  const near = slow.scene.children[1].geometry;
  while (slow.scene.children[1].geometry === near) {
    assert.deepEqual(drawn(slow), first);
    slow.streets.follow(75, 0, solids, 0);
    assert.ok(++frames < 1000);
  }
  assert.ok(frames > 10, `${frames}`);
  fast.streets.follow(75, 0, solids);
  assert.deepEqual(drawn(slow), drawn(fast));
  for (const x of [60, 75, 90]) assert.equal(slow.streets.floor(x, ground(x, 7), 7), fast.streets.floor(x, ground(x, 7), 7));
});

test("someone who lands far away finds the paving there at once", () => {
  const { streets, scene } = make(), solids = [];
  streets.follow(-300, 0, solids);
  streets.follow(-220, 0, solids, 0);
  streets.follow(200, 0, solids, 0);
  assert.equal(scene.children[1].position.x, 200);
});

test("streets that change are laid again while the old ones stay", () => {
  const { streets, scene } = make(), solids = [];
  streets.follow(0, 0, solids, 0);
  const old = scene.children[0].geometry;
  streets.sidewalks((i) => (i === 0 ? { left: false, right: false } : undefined));
  streets.follow(0, 0, solids, 0);
  assert.equal(scene.children[0].geometry, old);
  for (let i = 0; i < 1000; i++) streets.follow(0, 0, solids, 0);
  assert.ok(scene.children[0].geometry.index.count < old.index.count);
});

test("on hilly ground people stand on asphalt and on paved squares, not in them", () => {
  const { streets } = make(), base = (x, z) => streets.floor(x, ground(x, z), z) - ground(x, z);
  streets.paths({ walk: [], cycles: [], blue: [], plazas: [[60, 60, 160, 60, 160, 160, 60, 160]] });
  streets.follow(0, 0, []);
  for (let k = 0; k <= 40; k++) {
    assert.ok(Math.abs(base(-40 + k * 0.9, 1.3) - 0.03) < 0.005, `street, ${k}`);
    assert.ok(Math.abs(base(31 + k * 0.8, -(33 + k * 1.1)) - 0.03) < 0.005, `square, ${k}: ${base(31 + k * 0.8, -(33 + k * 1.1))}`);
  }
  assert.equal(base(-40, -60), 0);
  // Paving that a landmark's own model draws holds people by itself, as on Lisbon's Pink Street. The two never add up.
  assert.equal(streets.floor(-30, ground(-30, 1.3) + 0.24, 1.3), ground(-30, 1.3) + 0.24);
  streets.dispose();
});
