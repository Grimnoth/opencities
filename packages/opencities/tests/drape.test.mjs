import assert from "node:assert/strict";
import { test } from "node:test";
import { drape } from "../src/engine/explore/drape.ts";
import { groundOf } from "../src/engine/hills.ts";

// Heights are written as the difference from the one before, in decimeters.
const steps = (heights) => heights.map((h, i) => Math.round((h - (heights[i - 1] ?? 0)) * 10));
const hills = (height, fine) => ({ half: 100, across: 11, low: 0, steps: steps(Array.from({ length: 121 }, (_, i) => height(i % 11, Math.floor(i / 11)))), ...(fine && { fine }) });
const bumpy = (x, z) => (x * 7 + z * 3 + x * z) % 5;
const lay = (...all) => { for (const _ of drape(...all)); };
const FINE = { across: 4, squares: [36, 38], steps: steps(Array.from({ length: 32 }, (_, i) => (i * 7) % 4)) };
/** A strip of paving over the ground in one piece, 0.03 m up on the left and 0.19 m on the right. */
const strip = (ground) => {
  const at = [[-71, -33, 0.03], [64, -20, 0.03], [-73, -27, 0.19], [62, -14, 0.19]];
  return { position: at.flatMap(([x, z, up]) => [x, ground(x, z) + up, z]), index: [0, 1, 2, 1, 3, 2], mark: at.flatMap((_, i) => [i, 1]) };
};
const triangles = ({ position, index }) => Array.from({ length: index.length / 3 }, (_, t) => [0, 1, 2].map((k) => position.slice(index[t * 3 + k] * 3, index[t * 3 + k] * 3 + 3)));
const area = (all) => all.reduce((sum, [a, b, c]) => sum + ((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2, 0);
/** How far the ground sticks out over the paving at most. */
const out = (all, ground) => {
  let most = -Infinity;
  for (const [a, b, c] of all) for (let i = 0; i <= 12; i++) for (let k = 0; k <= 12 - i; k++) {
    const [u, v] = [i / 12, k / 12], at = [0, 1, 2].map((n) => a[n] * u + b[n] * v + c[n] * (1 - u - v));
    most = Math.max(most, ground(at[0], at[2]) - at[1]);
  }
  return most;
};

for (const [name, fine] of [["plain", undefined], ["finer", FINE]]) {
  test(`${name} ground never sticks up through the paving`, () => {
    const ground = groundOf(hills(bumpy, fine)), layer = strip(ground), before = triangles(layer);
    assert.ok(out(before, ground) > 0.5);
    lay(layer, [[layer.mark, 2]], ground.folds);
    const after = triangles(layer);
    assert.ok(out(after, ground) < 0, `${out(after, ground)}`);
    assert.ok(Math.abs(area(after) - area(before)) < 1e-6 * Math.abs(area(before)));
    assert.equal(layer.mark.length / 2, layer.position.length / 3);
    // What a corner has besides its place lies between that of its neighbors.
    for (let i = 0; i < layer.mark.length; i += 2) { assert.ok(layer.mark[i] >= 0 && layer.mark[i] <= 3); assert.ok(Math.abs(layer.mark[i + 1] - 1) < 1e-9); }
  });
}

for (const [name, height, fine] of [["plain", bumpy], ["gentle", (x, z) => bumpy(x, z) / 100], ["finer", bumpy, FINE]]) test(`on ${name} ground, two pieces of paving that share a side share every corner on it`, () => {
  const ground = groundOf(hills(height, fine)), layer = strip(ground);
  lay(layer, [], ground.folds);
  const sides = new Map();
  for (let i = 0; i < layer.index.length; i += 3) for (let k = 0; k < 3; k++) {
    const side = [layer.index[i + k], layer.index[i + ((k + 1) % 3)]].sort((a, b) => a - b).join();
    sides.set(side, (sides.get(side) ?? 0) + 1);
  }
  // A side with one triangle is the edge of the strip. A gap inside would leave more of them there.
  const edge = [...sides].filter(([, n]) => n === 1).map(([side]) => side.split(",").map((i) => [layer.position[i * 3], layer.position[i * 3 + 2]]));
  const length = edge.reduce((sum, [a, b]) => sum + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);
  assert.ok(Math.abs(length - 2 * Math.hypot(135, 13) - 2 * Math.hypot(2, 6)) < 1e-6, `${length}`);
});

test("paving on an even slope stays as it is", () => {
  const ground = groundOf(hills((x, z) => x * 2 + z)), at = [[-28, -33], [-15, -31], [-28, -29], [-15, -27]];
  const layer = { position: at.flatMap(([x, z]) => [x, ground(x, z) + 0.03, z]), index: [0, 1, 2, 1, 3, 2] };
  lay(layer, [], ground.folds);
  assert.deepEqual(layer.index, [0, 1, 2, 1, 3, 2]);
});

test("pieces keep the order of their triangles, because a later street covers an earlier one", () => {
  const ground = groundOf(hills(bumpy)), layer = strip(ground), first = layer.position.length / 3;
  const above = strip(ground);
  layer.position.push(...above.position);
  layer.index.push(...above.index.map((i) => i + first));
  layer.mark = Array(first).fill(0).concat(Array(first).fill(1));
  lay(layer, [[layer.mark, 1]], ground.folds);
  const order = layer.index.map((i) => layer.mark[i]);
  assert.ok(order.length > 24);
  assert.deepEqual(order, order.toSorted((a, b) => a - b));
});

test("a wide square follows every bump under it", () => {
  // One bump, far from the middle of the square and of its sides.
  const ground = groundOf(hills((x, z) => (x === 2 && z === 7 ? 3 : 0))), at = [[-90, -90], [90, -90], [90, 90], [-90, 90]];
  const layer = { position: at.flatMap(([x, z]) => [x, ground(x, z) + 0.03, z]), index: [0, 2, 1, 0, 3, 2] };
  lay(layer, [], ground.folds);
  const all = triangles(layer), high = Math.max(...all.flat().map(([, y]) => y));
  assert.ok(Math.abs(high - 3.03) < 1e-9, `${high}`);
  for (const three of all) for (const [x, y, z] of three) assert.ok(Math.abs(y - ground(x, z) - 0.03) < 1e-9);
});
