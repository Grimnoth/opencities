import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, heightOf, scaleOf, wholePicture } from "../src/builder/catalonia.mjs";
import { lightWells, slightCorners } from "../src/builder/records.mjs";
import { matched } from "../src/builder/matched.mjs";
import sharp from "sharp";
import { enclosed, withoutWells } from "../src/builder/wells.mjs";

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
  assert.equal(slightCorners([41.387, 2.1701]), 0.5);
  assert.equal(slightCorners([48.8566, 2.3522]), 0);
});

const box = (x, y, w, h, top = 40) => ({ ring: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], size: (w * h) / 4, base: 0, top });
test("a low section goes only when the rest of its building is all around it", () => {
  // A block of four wings around a shaft of 5 by 5 m, with a low porch at the street and a low wing at one corner.
  const wings = [box(0, 0, 40, 15), box(0, 25, 40, 15), box(0, 15, 15, 10), box(25, 15, 15, 10)], shaft = box(15, 15, 10, 10, 4), porch = box(10, -6, 10, 6, 4), corner = box(40, 0, 10, 10, 6);
  assert.deepEqual(withoutWells([...wings, shaft, porch, corner], { most: 40, under: 0.75 }), [...wings, porch, corner]);
  assert.equal(enclosed(shaft.ring, wings.map((w) => w.ring)), 1);
  assert.equal(enclosed([...shaft.ring].reverse(), wings.map((w) => w.ring)), 1);
  assert.ok(enclosed(porch.ring, wings.map((w) => w.ring)) < 0.5);
  // A shaft that is nearly as tall as its building, or a large courtyard hall, stays too.
  assert.equal(withoutWells([...wings, { ...shaft, top: 35 }], { most: 40, under: 0.75 }).length, 5);
  assert.equal(withoutWells([...wings, shaft], { most: 20, under: 0.75 }).length, 5);
});

test("a picture that was cut off isn't taken for a whole one", async () => {
  const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: "#456" } }).png().toBuffer();
  assert.equal(wholePicture(png), true);
  assert.equal(wholePicture(png.subarray(0, png.length - 5)), false);
  assert.equal(wholePicture(png.subarray(0, 30)), false);
  assert.equal(wholePicture(Buffer.from("<html>busy</html>")), false);
});
