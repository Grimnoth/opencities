import assert from "node:assert/strict";
import { test } from "node:test";
import { likelyFloors, settle, stays, withinReason, withoutHuts } from "../src/builder/cities/es-gandia.mjs";
import { METERS } from "../src/builder/geo.mjs";

const KX = METERS * Math.cos((38.986 * Math.PI) / 180), town = [-0.1799 * KX, 38.9668 * METERS];

test("a hut in the groves stays off the map unless its floors were counted", () => {
  const ring = (side) => { const k = side / METERS; return [[-0.17, 38.98], [-0.17 + k, 38.98], [-0.17 + k, 38.98 + k], [-0.17, 38.98 + k]]; };
  assert.deepEqual(withoutHuts([{ ring: ring(5) }, { ring: ring(5), floors: 1 }, { ring: ring(20) }]).map((q) => q.floors ?? 0), [1, 0]);
});

test("a house in the old town gets two floors, a wider one three, and a shed one", () => {
  assert.equal(likelyFloors({ building: "yes" }, ...town, 80), 2);
  assert.equal(likelyFloors({ building: "yes" }, ...town, 300), 3);
  assert.equal(likelyFloors({ building: "shed" }, ...town, 300), 1);
  // A school or a bar on the sand doesn't follow the towers beside it.
  assert.equal(likelyFloors({ building: "school" }, 0, 0, 2000), 2);
  assert.equal(likelyFloors({ building: "yes", amenity: "bar" }, 0, 0, 100), 1);
});

test("the outline that stands in water is left out, and its neighbors stay", () => {
  const square = (lat, lon, d = 0.00001) => ({ ring: [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d]] });
  assert.equal(stays(square(38.976327, -0.170445)), false);
  assert.equal(stays(square(38.977327, -0.170445)), true);
});

test("a guess has at most five floors in town and seven at the beach", () => {
  assert.deepEqual([withinReason(3, 1000), withinReason(12, 1000), withinReason(12, 4000)], [3, 5, 7]);
});

test("the seabed is raised to 0, a lone spot on the plain is lowered, and a hill stays", () => {
  const flat = [2, 2, 2, 2, 23, 3, 2, 2, -5];
  assert.deepEqual(settle(flat, 3), [2, 2, 2, 2, 3, 3, 2, 2, 0]);
  assert.equal(settle([40, 40, 40, 40, 60, 40, 40, 40, 40], 3)[4], 60);
});
