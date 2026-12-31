import assert from "node:assert/strict";
import { test } from "node:test";
import { flatten, lowered, slender, stays } from "../src/builder/cities/ph-cebu.mjs";

const square = (lat, lon, d = 0.00001) => ({ ring: [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d]] });

test("Cebu leaves out outlines that stand in water, and keeps the others", () => {
  for (const [lat, lon] of [[10.301254, 123.894506], [10.304232, 123.908843], [10.269685, 123.872324], [10.304627, 123.908993]]) assert.equal(stays(square(lat, lon)), false);
  assert.equal(stays(square(10.302254, 123.894506)), true);
});

/** A square of `side` meters around a spot. */
const LAT = 10.305, LON = 123.9, N = 1 / 111320, E = N / Math.cos((LAT * Math.PI) / 180);
const block = (side) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [LON + (x * side * E) / 2, LAT + (y * side * N) / 2]);

test("a shed beside a tower doesn't get the tower's height", () => {
  // The satellite sees 73 m in the western half, where the tower stands, and 6 m in the rest.
  const ring = block(60), tower = (lon) => lon < LON, at = (lat, lon) => (tower(lon) ? 73 : 6);
  assert.equal(lowered(ring, 73, at, (lat, lon) => tower(lon)), 6);
  assert.equal(lowered(ring, 73, at, () => false), 73);
  assert.equal(lowered(ring, 73, at, () => true), 12);
});

test("a small piece can't be a thin tower", () => {
  assert.equal(slender(block(6), 40), 10);
  assert.ok(slender(block(10), 80) <= 31);
  assert.equal(slender(block(40), 80), 80);
});

test("the false hill over the mall is gone, and the ground around it stays", () => {
  const was = (lat, lon) => (Math.hypot(lat - 10.3117, lon - 123.9187) < 0.001 ? 25 : 2), at = flatten(was);
  assert.ok(Math.abs(at(10.3117, 123.9187) - 2) < 0.01);
  assert.equal(at(10.33, 123.9), 2);
});
