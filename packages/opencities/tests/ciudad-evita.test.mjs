import assert from "node:assert/strict";
import { test } from "node:test";
import { flatter, inTown, isHouse, once } from "../src/builder/cities/ar-ciudad-evita.mjs";

const K = 111320, KX = 91500, BOX = [-34.74, -58.53, -34.69, -58.5], square = (lat, lon, m) => ({ ring: [[0, 0], [m, 0], [m, m], [0, m]].map(([x, y]) => [lon + (x - m / 2) / KX, lat + (y - m / 2) / K]) });

test("a false hill under trees goes, and the slope of the land stays", () => {
  const land = (_lat, lon) => 12 - (lon + 58.515) * 300, hill = (lat, lon) => land(lat, lon) + (Math.hypot((lat + 34.72) * K, (lon + 58.515) * KX) < 90 ? 5 : 0), now = flatter(hill, BOX);
  for (const lon of [-58.518, -58.515, -58.512]) assert.ok(Math.abs(now(-34.72, lon) - land(-34.72, lon)) < 1, `${lon}: ${now(-34.72, lon)}`);
});
test("the ground beside the map of Buenos Aires stays as it is, and no height stays none", () => {
  const rough = (lat, lon) => 10 + 3 * Math.sin(lat * 9000) * Math.cos(lon * 9000); assert.equal(flatter(rough, BOX)(-34.695, -58.51), rough(-34.695, -58.51));
  assert.equal(flatter(() => null, BOX)(-34.72, -58.51), null);
});
test("houses in the town keep their outline, and sheds and shapes in a pool don't", () => {
  assert.ok(inTown(square(-34.7287, -58.525, 9))); assert.ok(!inTown(square(-34.7287, -58.525, 5))); assert.ok(!inTown(square(-34.7, -58.49, 9)));
  assert.ok(isHouse(square(-34.7287, -58.525, 9))); assert.ok(!isHouse(square(-34.728869, -58.518797, 9)));
});
test("a house stays once, and tanks of the water treatment plant are no houses", () => {
  const house = square(-34.7287, -58.525, 9); assert.equal(once([house, structuredClone(house), square(-34.7291, -58.525, 9)]).length, 2);
  assert.equal(once([square(-34.71409, -58.503691, 30)]).length, 0);
});
