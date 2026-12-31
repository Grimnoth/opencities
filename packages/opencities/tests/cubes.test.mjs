import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cubesOf, pergolas } from "../src/engine/cubes.ts";
import { partGeometry, ROOF } from "../src/engine/parts.ts";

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

test("a pergola stands on a terrace, inside its walls, and only on some of them", () => {
  let terraces = 0, shaded = 0;
  many(16, 12, 7, 0.4).forEach((cubes, n) => {
    const all = pergolas(cubes, n, 0.3);
    terraces += cubes.filter((c) => c.roof === ROOF.terrace).length;
    shaded += all.length;
    for (const p of all) assert.ok(p.base - p.deck > 2 && p.top > p.base && cubes.some((c) => c.top - c.rise === p.deck && area(c.ring) > area(p.ring)));
    assert.equal(pergolas(cubes, n, 0).length, 0);
  });
  assert.ok(shaded > terraces * 0.05 && shaded < terraces * 0.4);
});

test("the walls of a cube carry the height of the ground and count whole openings, also at the end of a vault", () => {
  for (const roof of [ROOF.terrace, ROOF.vault]) {
    const g = partGeometry([[8, 0, roof, 2, 0, 3, "#ffffff", "#ffffff", 100_001, 0, 0, 0, 16, 0, 16, 10, 0, 10]], () => 0, (x) => x / 4);
    const low = g.attributes.aBuild.array, wall = g.attributes.aWall.array, bays = new Set();
    let walls = 0;
    // The ground rises 2 m along the house, so it is 1 m over the lowest corner on average, and the gutter is 3 m above that.
    for (let i = 0; i < low.length / 4; i++) if (low[i * 4 + 3] < 0) { walls++; assert.equal(low[i * 4 + 3], -(10 + 30 * 1000)); bays.add(wall[i * 2]); }
    assert.ok(walls >= 16);
    assert.ok(Math.max(...bays) === 2 * (Math.round(8 / 3) + Math.round(5 / 3)));
  }
});
