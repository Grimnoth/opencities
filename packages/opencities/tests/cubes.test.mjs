import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cubesOf } from "../src/engine/cubes.ts";
import { ROOF } from "../src/engine/parts.ts";

const box = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]].map(([x, y]) => new THREE.Vector2(x, y)), area = (r) => Math.abs(THREE.ShapeUtils.area(r));
const many = (w, d, height, vaults, chapel) => Array.from({ length: 200 }, (_, n) => cubesOf(box(w, d), height, n, 0, vaults, chapel));

test("cubes cover the outline once and never pass the height by more than a low wall", () => {
  for (const cubes of many(16, 12, 7, 0.4)) {
    assert.ok(Math.abs(cubes.reduce((n, c) => n + area(c.ring), 0) - 192) < 6);
    assert.ok(cubes.length > 1 && cubes.length <= 7);
    assert.ok(cubes.every((c) => c.top <= 7.7 && c.top - c.rise > 1.5));
  }
});

test("a small room is one low cube, and a hotel has more cubes than a house", () => {
  assert.ok(many(5, 5, 9, 0.4).every((c) => c.length === 1 && c[0].top < 5.5));
  assert.ok(many(40, 25, 9, 0.4).every((c) => c.length > 7 && c.length <= 26));
});

test("the share of vaults is kept, and a chapel always has one", () => {
  const round = (list) => list.flat().filter((c) => c.roof === ROOF.vault).length / list.flat().length;
  assert.equal(round(many(5, 6, 4, 0)), 0);
  assert.ok(Math.abs(round(many(5, 6, 4, 0.42)) - 0.42) < 0.12);
  assert.equal(round(many(6, 9, 5, 0.42, true)), 1);
});
