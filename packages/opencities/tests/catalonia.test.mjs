import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, heightOf, scaleOf } from "../src/builder/catalonia.mjs";
import { lightWells } from "../src/builder/records.mjs";
import { matched } from "../src/builder/matched.mjs";

const colorOf = (n) => [n >> 16, (n >> 8) & 255, n & 255];

test("each color of the scale starts at its own height", () => {
  const scale = scaleOf("a-layer", -100, 2, 300);
  assert.match(scale, /<Name>a-layer<\/Name>/);
  assert.match(scale, /color="#000001" quantity="-10\.0"/);
  assert.match(scale, /color="#000101" quantity="41\.2"/);
  assert.equal(scale.match(/<ColorMapEntry /g).length, 301);
});

test("a color gives back the middle of its step of height", () => {
  assert.equal(heightOf(...colorOf(1), -100, 2), -99);
  assert.equal(heightOf(...colorOf(626), -100, 2), 1151);
  assert.equal(heightOf(...colorOf(5), 4, 1), 8);
});

test("a spot without a color is empty, and one above the scale is asked for again", () => {
  assert.equal(heightOf(0, 0, 0, -100, 2), EMPTY);
  assert.equal(heightOf(255, 255, 255, -100, 2), EMPTY);
  assert.equal(heightOf(...colorOf(301), -100, 2, 300), Infinity);
});

test("a mapped tree keeps its place and shape and takes the height of the treetop beside it", () => {
  assert.deepEqual(matched([[0, 0, 7, "palm"], [100, 0, 6]], [[3, 0, 15], [40, 0, 9]]), [[0, 0, 15, "palm"], [100, 0, 6], [40, 0, 9]]);
});

test("one treetop belongs to the nearest mapped tree only", () => {
  assert.deepEqual(matched([[0, 0, 7], [6, 0, 7]], [[5, 0, 12]]), [[0, 0, 7], [6, 0, 12]]);
});

test("only Barcelona leaves out the light wells inside its blocks", () => {
  assert.deepEqual(lightWells([41.387, 2.1701]), { most: 40, under: 0.75 });
  assert.equal(lightWells([48.8566, 2.3522]), undefined);
});
