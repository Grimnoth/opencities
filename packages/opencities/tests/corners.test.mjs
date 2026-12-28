import assert from "node:assert/strict";
import { test } from "node:test";
import { bounds, compact, cornersOf } from "../src/engine/corners.ts";
import { roadGeometry } from "../src/engine/build.ts";

const layout = { position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 }, about = [5, 0, 1, 20], paint = [0.5, 0.25, 1];
const square = [[0, 0], [9, 0], [9, 7], [0, 7]], roof = [[0, 1, 2], [0, 2, 3]];
const corner = (all, i) => all.put(square[i][0], 6, square[i][1], 0, 1, 0, 0, -1, about, paint, 4);
const read = (g) => [...g.index.array].map((i) => Object.values(g.attributes).map((a) => [...a.array.slice(i * a.itemSize, (i + 1) * a.itemSize)]));

test("packing while splitting corners matches compact, including bare paint and wide indices", () => {
  const { aPaint, ...plain } = layout;
  for (const withPaint of [true, false]) {
    const all = cornersOf(withPaint ? layout : plain);
    for (let i = 0; i < (withPaint ? 6 : 65536); i++) {
      all.put(i, 1, -2, -0.6, 0, 0.8, 0.5, -1, [1.25, 3, 4, 19], withPaint ? (i % 2 ? paint : [-1, -1, -1]) : undefined);
    }
    all.again(0);
    const expected = compact(all.done()), actual = compact(all.done(true));
    assert.deepEqual(actual.index.array, expected.index.array);
    assert.deepEqual(Object.keys(actual.attributes), Object.keys(expected.attributes));
    for (const [name, a] of Object.entries(expected.attributes)) {
      const b = actual.attributes[name];
      assert.equal(b.normalized, a.normalized);
      assert.equal(b.itemSize, a.itemSize);
      assert.deepEqual(b.array, a.array);
    }
  }
});

test("road strips skip repeated points, extend bends and widen sidewalks at the threshold", () => {
  const roads = [[8, 0, 0, 0, 0, 20, 0], [9, 20, 0, 20, 20]];
  const positions = (lines, walk) => roadGeometry(lines, walk).attributes.position.array;
  assert.deepEqual(positions(roads), new Float32Array([
    -2.4, 0, 4, 12.4, 0, 4, 12.4, 0, -4, -2.4, 0, 4, 12.4, 0, -4, -2.4, 0, -4,
    14.5, 0, 2.7, 14.5, 0, -12.7, 5.5, 0, -12.7, 14.5, 0, 2.7, 5.5, 0, -12.7, 5.5, 0, 2.7,
  ]));
  assert.deepEqual(positions(roads, true), positions([[13, 0, 0, 20, 0], [16, 20, 0, 20, 20]]));
});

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
