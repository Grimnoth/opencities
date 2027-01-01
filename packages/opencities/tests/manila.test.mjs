import assert from "node:assert/strict";
import { test } from "node:test";
import { joined, stays, truer } from "../src/builder/cities/ph-manila.mjs";

const square = (lat, lon, d = 0.00001) => ({ ring: [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d]] });

test("Manila leaves out outlines that stand in water, and keeps the others", () => {
  for (const [lat, lon] of [[14.584221, 120.958806], [14.583498, 120.958425], [14.562845, 120.994318], [14.583587, 120.958486]]) assert.equal(stays(square(lat, lon)), false);
  assert.equal(stays(square(14.585221, 120.958806)), true);
});

test("low readings are lowered, and towers and missing ones are left alone", () => {
  assert.equal(truer(null), null);
  assert.ok(Math.abs(truer(7.4) - 6.9) < 1e-9);
  assert.ok(Math.abs(truer(28) - 23.5) < 1e-9);
  assert.equal(truer(44), 44);
  assert.equal(truer(0.2), 0);
});

/** A home of `side` meters whose corner lies `x` and `y` meters from the start. Rings are in half meters. */
const home = (x, y, side = 4, height = 5) => ({ ring: [[x, y], [x + side, y], [x + side, y + side], [x, y + side]].map((q) => q.map((v) => v * 2)), height });

test("homes that touch become one outline, and only as many as needed", () => {
  const { blocks, used } = joined([home(0, 0), home(4, 0)], 1);
  assert.equal(blocks.length, 1);
  assert.equal(used.length, 2);
  assert.equal(blocks[0].height, 5);
  assert.equal(joined([home(0, 0), home(4, 0)], 0).blocks.length, 0);
});

test("homes apart, or of very different heights, stay as they are", () => {
  assert.equal(joined([home(0, 0), home(10, 0)], 1).blocks.length, 0);
  assert.equal(joined([home(0, 0), home(4, 0, 4, 12)], 1).blocks.length, 0);
});
