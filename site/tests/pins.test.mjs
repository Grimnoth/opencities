import assert from "node:assert/strict";
import { test } from "node:test";
import { squaresNear, standing, zoomed } from "../src/lib/pins.ts";

/** Spots spread evenly over the earth. */
const earth = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return { x: r * Math.cos(a), y, z: r * Math.sin(a) }; });

test("a map with every city shows no more columns than one with a few hundred", () => {
  const counts = [300, 7000].map((n) => standing(Array.from({ length: n }, (_, i) => ((i * 7919) % n) / n), earth(n), 1).size);
  assert.deepEqual(counts, [60, 60]);
});

test("the places that count most stand, and a lesser neighbor stays a light on the ground until the camera comes closer", () => {
  const a = { x: 0, y: 0, z: 1 }, beside = { x: Math.sin(0.05), y: 0, z: Math.cos(0.05) }, away = { x: 1, y: 0, z: 0 }, share = [0.5, 0.9, 0.1, 0];
  assert.deepEqual([...standing(share, [a, beside, away, { x: 0, y: 1, z: 0 }], 1)], [1, 2]);
  assert.deepEqual([...standing(share, [a, beside, away, { x: 0, y: 1, z: 0 }], 0.25)], [1, 0, 2]);
});

test("zooming in and out again leads back, and never into the ground or out of sight", () => {
  assert.equal(zoomed(4.5, 0.5), 2.75);
  assert.ok(Math.abs(zoomed(zoomed(4.5, 0.6), 1 / 0.6) - 4.5) < 1e-9);
  assert.equal(zoomed(1.4, 0.01), 1.08);
  assert.equal(zoomed(5, 100), 6);
});

test("up close only the sharp squares in view load, also across the date line", () => {
  assert.deepEqual(squaresNear(13.75, 100.5, 3), [[12, 3]]);
  assert.deepEqual(squaresNear(10, 179.5, 3).sort(), [[0, 3], [15, 3]]);
  assert.equal(squaresNear(10, 180 + 360, 3).length, 2);
  for (const lat of [-75, 0, 60, 75]) assert.ok(squaresNear(lat, 20, 14).length <= 6);
});
