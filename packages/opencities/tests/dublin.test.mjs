import assert from "node:assert/strict";
import { test } from "node:test";
import { DUBLIN_SCAN, fromIrishGrid, irishGrid, piecesAround, placer, sortGround } from "../src/builder/dublin.mjs";
import { METERS } from "../src/builder/geo.mjs";

const EMPTY = -32768;
test("the Irish Grid lands on the Spire, there and back", () => {
  // The Spire's middle in the scan, and its spot on OpenStreetMap.
  const [lat, lon] = fromIrishGrid(315903.5, 234672.2), off = Math.hypot((lat - 53.34981) * METERS, (lon + 6.26026) * METERS * Math.cos((lat * Math.PI) / 180));
  assert.ok(off < 5, `${off} m away`);
  const [east, north] = irishGrid(lat, lon);
  assert.ok(Math.hypot(east - 315903.5, north - 234672.2) < 0.01);
});
test("the scan's pieces are named by their southwest corner", () => {
  const names = piecesAround([53.34981, -6.26026], 50);
  assert.ok(names.includes("315500_234500"), names.join());
  assert.ok(names.length <= 4);
  assert.equal(DUBLIN_SCAN.unsorted, true, "the scan calls roofs and trees ground too, so its labels can't be used");
});
test("a point in a piece lands where the map expects it", () => {
  const center = [53.345, -6.268], [x, y] = placer("315500_234500", center)(...irishGrid(53.34981, -6.26026));
  assert.ok(Math.hypot(x - (-6.26026 + 6.268) * METERS * Math.cos((center[0] * Math.PI) / 180), y - (53.34981 - center[0]) * METERS) < 0.05);
});
test("a roof isn't ground, and a gentle slope is", () => {
  // A street that climbs 3 m over 96 m, with a house 10 m tall in the middle. Heights are in decimeters.
  const n = 96, ground = new Int32Array(n * n), house = (x, y) => x > 40 && x < 60 && y > 40 && y < 60;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) ground[y * n + x] = 40 + Math.round((x * 30) / n) + (house(x, y) ? 100 : 0);
  const other = ground.slice(), bridge = new Int32Array(n * n).fill(EMPTY);
  sortGround({ ground, other, bridge }, n);
  assert.equal(ground[50 * n + 50], EMPTY);
  assert.notEqual(ground[10 * n + 90], EMPTY);
  assert.ok(other[50 * n + 50] > 140, "the roof is still there for the building");
});
