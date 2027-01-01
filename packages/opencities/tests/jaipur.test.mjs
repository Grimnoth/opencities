import assert from "node:assert/strict";
import { test } from "node:test";
import { isTank, slender, towerIn, withoutRocks, withRidge } from "../src/builder/cities/in-jaipur.mjs";

const LAT = 26.92, LON = 75.8, N = 1 / 111320, E = N / Math.cos((LAT * Math.PI) / 180);
/** A rectangle of `wide` by `deep` meters whose lower left corner lies `x` and `y` meters from the start. */
const block = (x, y, wide, deep) => [[x, y], [x + wide, y], [x + wide, y + deep], [x, y + deep]].map(([a, b]) => [LON + a * E, LAT + b * N]);

test("a piece is at most three times as tall as it is wide, or 12 m", () => {
  assert.equal(slender({ ring: block(0, 0, 8, 8), m: 40 }).m, 24);
  assert.equal(slender({ ring: block(0, 0, 3, 3), m: 40 }).m, 12);
  assert.equal(slender({ ring: block(0, 0, 30, 30), m: 40 }).m, 40);
});

test("a tall small block on a water tank is left out, and a house or a hall there isn't", () => {
  const at = (d, m) => ({ ring: [[-d, -d], [d, -d], [d, d], [-d, d]].map(([x, y]) => [75.7942939 + x * E, 26.8952914 + y * N]), m });
  assert.equal(isTank(at(5, 25)), true);
  assert.equal(isTank(at(5, 9)), false);
  assert.equal(isTank(at(20, 25)), false);
  assert.equal(isTank({ ring: block(0, 0, 10, 10), m: 25 }), false);
});

test("a tower takes only its own part of a large outline", () => {
  const ring = block(0, 0, 60, 40), at = (lat, lon) => ((lon - LON) / E < 20 ? 32 : 5), two = towerIn(ring, 32, at);
  assert.equal(two.tower.m, 32);
  assert.equal(two.rest, 5);
  assert.ok(Math.abs((two.tower.ring[1][0] - two.tower.ring[0][0]) / E - 20) < 3);
  assert.equal(towerIn(ring, 32, () => 32), null);
  assert.equal(towerIn(block(0, 0, 15, 15), 32, at), null);
});

test("rocks on a steep ridge go, and houses and pieces beside missing ground stay", () => {
  const steep = (lat) => ((lat - LAT) / N) * 0.6, rock = { ring: block(0, 0, 8, 8) }, house = { ring: block(12, 0, 8, 8), m: 5 };
  assert.deepEqual(withoutRocks([rock], steep), []);
  assert.deepEqual(withoutRocks([rock], () => 400), [rock]);
  assert.deepEqual(withoutRocks([rock, house], steep), [rock, house]);
  assert.deepEqual(withoutRocks([rock], (lat) => (lat > LAT ? null : 400)), [rock]);
});

test("the ridge under Amber Fort comes from the tiles, and the ground far from it stays", () => {
  const at = withRidge(() => 440, Array(53 * 53).fill(480));
  assert.equal(at(26.986069, 75.850402), 480);
  assert.equal(at(26.92, 75.8), 440);
  assert.equal(withRidge(() => null, Array(53 * 53).fill(480))(26.986069, 75.850402), null);
});
