import assert from "node:assert/strict";
import test from "node:test";
import { hutsIn, roofed } from "../src/engine/huts.ts";
import { cut } from "../src/engine/squares.ts";

/** A block of `wide` by `deep` meters whose first corner is `x`, `y` meters from the middle. */
const block = (id, x, y, wide = 7, deep = 5, height = 8) => [id, height, ...[[x, y], [x + wide, y], [x + wide, y + deep], [x, y + deep]].flat().map((v) => v * 2)];
const found = (buildings, { roads = [], parts = [], known } = {}) => [...hutsIn({ buildings, roads, parts }, known)].map((i) => buildings[i][0]);

test("a tiny structure far from buildings and roads is a hut", () => {
  assert.deepEqual(found([block("w1", 0, 0), block("w2", 300, 0, 12, 9)]), ["w1"]);
});

test("one with a neighbor, a road or a fact of its own stays a house", () => {
  assert.deepEqual(found([block("w1", 0, 0), block("w2", 50, 0)]), []);
  // The neighbor's near wall counts, however far away its middle is, and so does a long wall without corners close by.
  assert.deepEqual(found([block("w1", 0, 0), block("w2", 50, -300, 200, 600)]), []);
  assert.deepEqual(found([block("w1", 0, 0)], { parts: [[20, 0, 0, 0, 0, 0, "", "", 1, "w9", ...block("", 40, 0).slice(2)]] }), []);
  assert.deepEqual(found([block("w1", 0, 0)], { roads: [[6, -600, 60, 600, 60]] }), []);
  assert.deepEqual(found([block("w1", 0, 0)], { roads: [[6, -600, 100, 600, 100]] }), ["w1"]);
  assert.deepEqual(found([block("w1", 0, 0)], { known: () => 1 }), []);
  assert.deepEqual(found([block(0, 0, 0)]), []);
});

test("a hut has a flat roof and no windows, and nothing else changes", () => {
  const buildings = [block("w1", 0, 0), ...Array.from({ length: 30 }, (_, i) => block(`w${i + 10}`, 400 + i * 20, 0, 12, 9))], numbers = buildings.map((_, i) => i + 5);
  for (const tiles of [["#aa5533"], undefined]) {
    const with1 = roofed(buildings, tiles, numbers, new Set([0])), without = roofed(buildings.slice(1), tiles, numbers.slice(1), new Set());
    assert.deepEqual(with1.tiled.at(-1), [8, 0, 0, 0, 0, 3, "", "", 100_005, "w1", ...buildings[0].slice(2)]);
    assert.deepEqual([with1.flat, with1.tiled.slice(0, -1), with1.numbers], [without.flat, without.tiled, without.numbers]);
  }
  const rows = [...cut({ buildings, roads: [], reach: 2000 }, [21, -157], ["#aa5533"]).rows.values()];
  assert.deepEqual(rows.flatMap((r) => r.t).filter((p) => p[9] === "w1").map((p) => p.slice(0, 6)), [[8, 0, 0, 0, 0, 3]]);
});
