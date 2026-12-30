import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cornersOf } from "../src/engine/corners.ts";
import { groundOf } from "../src/engine/hills.ts";
import { furnishRoofs, holds, plantOf } from "../src/engine/rooftops.ts";
import { lookOf } from "../src/engine/styles.ts";

const ground = groundOf(undefined), look = lookOf({ style: "city", id: "kr/seoul" });
const outline = (x, y, wide, deep) => [x, y, x + wide, y, x + wide, y + deep, x, y + deep].map((v) => v * 2);
/** Forty rows of forty houses, 12 by 10 m and about 12 m high. */
const town = { b: Array.from({ length: 1600 }, (_, i) => [i, 0, 20 + (i % 9), ...outline((i % 40) * 14 - 280, Math.floor(i / 40) * 12 - 240, 12, 10)]), p: [], t: [] };
const run = (rows, x = 0, z = 0) => {
  const mesh = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 }), steps = furnishRoofs(mesh, rows, ground, x, z, look);
  let step, longest = 0;
  do { const at = performance.now(); step = steps.next(); longest = Math.max(longest, performance.now() - at); } while (!step.done);
  return { drew: step.value, g: step.value ? mesh.done() : null, longest };
};

test("roofs get the same things on every visit", () => {
  const a = run([town]).g, b = run([town]).g;
  assert.deepEqual(a.attributes.position.array, b.attributes.position.array);
  assert.ok(a.attributes.position.array.every(Number.isFinite));
});
test("everything stays on its own roof", () => {
  const ring = outline(0, 0, 12, 10), { g } = run([{ b: Array.from({ length: 300 }, (_, i) => [i, 0, 24, ...ring]), p: [], t: [] }]), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), -p.getZ(i)];
    assert.ok(x > -0.01 && x < 12.01 && z > -0.01 && z < 10.01, `${x}, ${z} is off the roof`);
    assert.ok(y > 10.9 && y < 18, `${y} m is not on a roof 11 m high`);
  }
});
test("the number of pieces has a limit, and far roofs get none", () => {
  const { g } = run([town]);
  assert.ok(g.index.count / 6 <= 9200, `${g.index.count / 6} pieces`);
  assert.equal(run([town], 3000, 0).drew, false);
});
test("large roofs keep their lift housing and air handlers inside the edge", () => {
  const ring = [[0, 0], [60, 0], [60, 40], [0, 40]].map(([x, y]) => new THREE.Vector2(x, y)), { boxes } = plantOf(7, ring, 2400, 30);
  assert.ok(boxes.length > 1);
  for (const [x, y] of boxes) assert.ok(holds(ring, x, y));
  assert.equal(plantOf(7, ring, 2400, 30, false).boxes.length, 1);
  assert.equal(plantOf(7, ring, 200, 30).boxes.length, 0);
});
