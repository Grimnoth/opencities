import assert from "node:assert/strict";
import { test } from "node:test";
import { once, settle, stays } from "../src/builder/cities/it-trapani.mjs";

const square = (lat, lon, d = 0.00001) => ({ ring: [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d]] });

test("Trapani leaves out outlines in water and on buildings that are drawn already, and keeps the others", () => {
  for (const [lat, lon] of [[37.980162, 12.510604], [38.019919, 12.564846], [38.040057, 12.616632], [37.978617, 12.562469]]) assert.equal(stays(square(lat, lon)), false);
  assert.equal(stays(square(37.981162, 12.510604)), true);
});

test("a house that the towns' map holds twice is drawn once", () => {
  const a = { ring: [[0, 0], [1, 0], [1, 1]], m: 6 }, taller = { ...a, m: 9 };
  assert.deepEqual(once([a, { ...a }, taller]), [a, taller]);
});

test("a house with an impossible height among low ones is left out, and its neighbors stay", () => {
  assert.equal(stays(square(38.01222, 12.59039)), false);
  assert.equal(stays(square(38.01242, 12.59039)), true);
});

test("the salt pans never lie below the sea, and the land keeps its heights", () => {
  assert.deepEqual(settle([-1.4, 0, 2.5, 750]), [0, 0, 2.5, 750]);
});
