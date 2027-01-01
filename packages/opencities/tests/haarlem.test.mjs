import assert from "node:assert/strict";
import { test } from "node:test";
import { roofColor } from "../src/builder/netherlands.mjs";
import haarlem, { CAST, groundAt, tidy, underSheds } from "../src/builder/cities/nl-haarlem.mjs";

test("Haarlem's greenish photo is evened out before clay and slate are told apart", () => {
  // Means in the photo of 2025: clay roofs in the old town, and the sunny slate of the Grote Kerk.
  const roof = (q) => Array.from({ length: 9 }, () => q), clay = roof([149, 138, 123]), slate = roof([137, 150, 141]);
  const red = (hex) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(5, 7), 16);
  assert.ok(red(roofColor(clay)) < 15);
  assert.ok(red(roofColor(clay, CAST)) > 60);
  assert.ok(Math.abs(red(roofColor(slate, CAST))) < 15);
});

test("Haarlem reads no data from Amsterdam's box", () => {
  const [, , , east] = haarlem.box;
  assert.ok(east < 4.73);
});

test("the supports of Haarlem's bridges are no houses in the river", () => {
  const map = [{ type: "way", id: 1, tags: { building: "service", "bridge:support": "pier" } }, { type: "way", id: 2, tags: { building: "house" } }, { type: "way", id: 511867023, tags: { building: "yes" } }];
  assert.deepEqual(tidy(map), [{ type: "way", id: 2, tags: { building: "house" } }, { type: "way", id: 511867023, tags: { building: "yes", height: "2" } }]);
});

test("Haarlem's old town is level, and its dunes are hills", () => {
  const n = 60, up = new Int16Array(n * n).fill(-32768);
  assert.equal(groundAt(up, n, 30, 30), 1.1, "no ground measured, as on water");
  assert.equal(groundAt(up.fill(17), n, 30, 30), 1.1, "the Grote Markt lies 1.7 m above the sea");
  assert.equal(groundAt(up.fill(241), n, 0, 59), 24.1, "a dune, also at the edge of the scan");
});

test("the bank under the station's sheds stays clear of the square in front", () => {
  assert.equal(underSheds(0, 0), true);
  assert.equal(underSheds(0, -45), false, "the square");
  assert.equal(underSheds(-200, 40), false, "the open tracks, which the scan sees");
});
