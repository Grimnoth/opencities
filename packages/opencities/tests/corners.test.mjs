import assert from "node:assert/strict";
import { test } from "node:test";
import { bounds, cornersOf } from "../src/engine/corners.ts";

const layout = { position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 }, about = [5, 0, 1, 20], paint = [0.5, 0.25, 1];
const square = [[0, 0], [9, 0], [9, 7], [0, 7]], roof = [[0, 1, 2], [0, 2, 3]];
const corner = (all, i) => all.put(square[i][0], 6, square[i][1], 0, 1, 0, 0, -1, about, paint, 4);
const read = (g) => [...g.index.array].map((i) => Object.values(g.attributes).map((a) => [...a.array.slice(i * a.itemSize, (i + 1) * a.itemSize)]));

test("a corner written at once is the same as one written in pieces", () => {
  const whole = cornersOf(layout), pieces = cornersOf(layout);
  for (const i of roof.flat()) {
    corner(whole, i);
    pieces.start(); pieces.add(square[i][0], 6, square[i][1]); pieces.add(0, 1, 0); pieces.add(0, -1); pieces.add(...about); pieces.add(...paint); pieces.end(4);
  }
  const a = whole.done(), b = pieces.done();
  assert.deepEqual(read(a), read(b));
  assert.equal(a.attributes.position.count, 4);
});

test("a roof puts each corner once and draws the same triangles, also when the lists must grow", () => {
  const searched = cornersOf(layout), covered = cornersOf(layout);
  for (let n = 0; n < 3000; n++) { for (const i of roof.flat()) corner(searched, i); covered.cover(roof, (i) => corner(covered, i)); }
  assert.deepEqual(read(covered.done()), read(searched.done()));
});

test("the box and the ball around a shape are the ones three.js finds", () => {
  const all = cornersOf(layout);
  all.cover(roof, (i) => corner(all, i));
  const own = bounds(all.done()), theirs = own.clone();
  theirs.computeBoundingBox(); theirs.computeBoundingSphere();
  assert.deepEqual(own.boundingBox, theirs.boundingBox);
  assert.deepEqual(own.boundingSphere, theirs.boundingSphere);
});
