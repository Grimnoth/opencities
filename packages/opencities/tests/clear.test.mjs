import assert from "node:assert/strict";
import { test } from "node:test";
import { clear } from "../src/builder/clear.mjs";

const center = [25, 121.5], LAT = 1 / 111320, LON = LAT / Math.cos((25 * Math.PI) / 180);
const at = (x, y) => [center[1] + x * LON, center[0] + y * LAT], spot = ([x, y]) => { const [lon, lat] = at(x, y); return { lat, lon }; };
/** A square house, by its middle and its width in meters. */
const house = (x, y, wide = 10) => ({ ring: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at(x + (i * wide) / 2, y + (j * wide) / 2)) });
const street = (y, tags = {}) => ({ type: "way", id: 1, tags: { highway: "residential", width: "8", ...tags }, geometry: [[-100, y], [100, y]].map(spot) });
const pond = { type: "way", id: 2, tags: { natural: "water" }, geometry: [[40, 40], [80, 40], [80, 80], [40, 80], [40, 40]].map(spot) };
const left = (houses, ground) => clear(houses, { center, ground }).map((q) => houses.indexOf(q));

test("an outline on a street or in water goes, and one beside them stays", () => {
  assert.deepEqual(left([house(0, 0), house(0, 30), house(60, 60), house(20, 60)], [street(0), pond]), [1, 3]);
});

test("a street on a bridge or in a tunnel takes no house away", () => {
  assert.deepEqual(left([house(0, 0)], [street(0, { bridge: "yes" })]), [0]);
  assert.deepEqual(left([house(0, 0)], [street(0, { tunnel: "yes" })]), [0]);
  assert.deepEqual(left([house(0, 0)], [street(0, { tunnel: "no" })]), []);
});

test("an outline that has more than a third of itself in water goes, also with its middle on land", () => {
  assert.deepEqual(left([house(38.5, 60, 20), house(31.5, 60, 20)], [pond]), [1]);
});
