import assert from "node:assert/strict";
import { test } from "node:test";
import { faceDown, wrongWith } from "../../../site/scripts/art/stops.mjs";

/** The sides of a box around `[x, y]`, as triangles. */
const box = (x, y, half, low, high) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b], i, all) => { const [c, d] = all[(i + 1) % 4], at = (p, q, h) => [x + p * half, y + q * half, h]; return [at(a, b, low), at(c, d, low), at(c, d, high), at(a, b, low), at(c, d, high), at(a, b, high)]; });
const ring = (x, y, half) => [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]];

test("a paving with nothing on it needs no outlines", () => {
  assert.equal(wrongWith(box(0, 0, 40, 0, 0.24), box(0, 0, 40, 0, 0.24), []), undefined);
});

test("a post, a block or a pole that stops nobody is refused, and an umbrella or an arch overhead isn't", () => {
  for (const high of [1, 1.2, 6]) assert.match(wrongWith(box(5, 7, 0.1, 0.2, high), [], []), /people walk through it/);
  assert.match(wrongWith([...box(0, 0, 0.3, 0, 1), ...box(9, 0, 0.3, 0, 1)], box(0, 0, 0.3, 0, 1), [ring(0, 0, 0.2)]), /9\.3 m east|8\.7 m east/);
  assert.equal(wrongWith(box(0, 0, 1.5, 2.2, 3), [], []), undefined);
});

test("what stops people has to stand high enough in the light version, or they step over it", () => {
  const post = box(0, 0, 0.3, 0, 1);
  assert.match(wrongWith(post, box(0, 0, 0.3, 0, 0.7), [ring(0, 0, 0.2)]), /too low/);
  assert.equal(wrongWith(post, box(0, 0, 0.3, 0, 1), [ring(0, 0, 0.2)]), undefined);
});

test("paving that faces down is refused, and the underside of a table isn't", () => {
  const flat = (h) => [[0, 0, h], [4, 0, h], [4, 4, h], [0, 0, h], [4, 4, h], [0, 4, h]], over = (t) => t.toReversed();
  assert.equal(faceDown(flat(0.24)), undefined);
  assert.match(faceDown(over(flat(0.24))), /faces down/);
  assert.match(faceDown([...flat(0.24), ...over(flat(0.24))]), /faces down/);
  assert.equal(faceDown([...flat(0.24), ...over(flat(0.7))]), undefined);
});
