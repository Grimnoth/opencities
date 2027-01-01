import assert from "node:assert/strict";
import test from "node:test";
import { gizaLevels } from "../src/builder/giza.mjs";
import { heightIn, toUtm } from "../src/builder/giza-heights.mjs";

// A plain at 18 m with a dense quarter that the model takes for a hill of 34 m, and a desert plateau at 60 m in the southwest with a pyramid on it.
const raw = (lat, lon) => {
  if (Math.hypot(lat - 29.97917, (lon - 31.13421) * 0.866) < 0.0012) return 110;
  if (lat < 29.99 && lon < 31.137) return 60;
  return Math.hypot(lat - 30.01, lon - 31.19) < 0.01 ? 34 : 18;
};

test("the ground of Giza keeps the plateau, and drops the pyramids and the city", () => {
  const ground = gizaLevels(raw);
  assert.equal(ground(29.97917, 31.13421), 60);
  assert.equal(ground(29.97917, 31.1352), 60);
  assert.equal(ground(30.01, 31.19), 19);
  assert.equal(ground(30.03, 31.15), 19);
  assert.ok(Math.abs(ground(29.955, 31.11) - 60) < 0.5);
  assert.equal(ground(29.97528, 31.1379), 20);
});

test("a building takes the middle height of what the satellite saw", () => {
  const ring = [[31.2, 30], [31.2003, 30], [31.2003, 30.0003], [31.2, 30.0003]];
  assert.equal(heightIn(ring, () => 12), 12);
  assert.equal(heightIn(ring, () => 0), null);
  // A tall neighbor over a corner doesn't count, and neither does a building that is barely seen.
  assert.equal(heightIn(ring, (lat, lon) => (lon > 31.20026 ? 40 : 12)), 12);
  assert.equal(heightIn(ring, (lat, lon) => (lon > 31.20026 ? 40 : 0)), null);
});

test("turns a latitude and longitude into meters in a UTM zone", () => {
  // The middle line of zone 36 is 33 degrees east.
  const [east, north] = toUtm(30, 33, 36);
  assert.ok(Math.abs(east - 500000) < 0.01);
  assert.ok(Math.abs(north - 3318785.35) < 0.5);
});
