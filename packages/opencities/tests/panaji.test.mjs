import assert from "node:assert/strict";
import { test } from "node:test";
import { capped, flatten, noMast, onPaving, slender, stays } from "../src/builder/cities/in-panaji.mjs";

const square = (lat, lon, d = 0.00002) => ({ ring: [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d]] });

test("Panaji leaves out the four outlines that stand in water, and keeps the house beside one", () => {
  for (const [lat, lon] of [[15.45768, 73.80938], [15.539224, 73.896715], [15.534722, 73.877141], [15.556454, 73.868549]]) assert.equal(stays(square(lat, lon)), false);
  assert.equal(stays(square(15.45788, 73.80938)), true);
});

const block = (lat, lon, wide) => { const n = wide / 2 / 111320, e = n / Math.cos((lat * Math.PI) / 180); return [[lon - e, lat - n], [lon + e, lat - n], [lon + e, lat + n], [lon - e, lat + n]]; };

test("a small piece beside a tall building doesn't take its height", () => {
  assert.equal(slender({ ring: block(15.49, 73.83, 6), m: 30 }).m, 18);
  assert.equal(slender({ ring: block(15.49, 73.83, 20), m: 30 }).m, 30);
  assert.equal(slender({ ring: block(15.49, 73.83, 3), m: 12 }).m, 12);
});

test("satellite heights stop at 31 m", () => {
  assert.equal(capped({ m: 43 }).m, 31);
  assert.equal(capped({ m: 25 }).m, 25);
});

test("the building under a phone mast loses the mast's height, and paving is no house", () => {
  assert.equal(noMast({ ring: block(15.4870788, 73.8276261, 10), m: 56 }).m, undefined);
  assert.equal(noMast({ ring: block(15.4970788, 73.8276261, 10), m: 9 }).m, 9);
  assert.equal(onPaving({ ring: block(15.503945, 73.912721, 8) }), true);
  assert.equal(onPaving({ ring: block(15.504945, 73.912721, 8) }), false);
});

test("the ground under a large building follows the ground around it", () => {
  const lat = 15.5, lon = 73.9, bump = (la, lo) => 20 + (Math.hypot(la - lat, lo - lon) * 111320 < 40 ? 10 : 0), flat = flatten(bump, [[lat, lon, 80]]);
  assert.equal(Math.round(flat(lat, lon)), 20);
  assert.equal(flat(lat + 0.01, lon), 20);
});
