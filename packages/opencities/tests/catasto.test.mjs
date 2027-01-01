import assert from "node:assert/strict";
import { test } from "node:test";
import { divide, laid } from "../src/builder/catasto.mjs";

const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], area = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0)) / 2;
const total = (l) => l.reduce((t, q) => t + area(q.ring) - q.holes.reduce((s, h) => s + area(h), 0), 0);

test("a block is cut along the plots, up to its own edge", () => {
  const got = divide(box(0, 0, 120, 40), [], [box(2, -2, 41, 38), box(41, -2, 80, 38), box(80, -2, 118, 38)]);
  assert.deepEqual(got.map((q) => area(q.ring)).sort((a, b) => a - b), [1560, 1600, 1640]);
  assert.equal(total(got), 4800);
});

test("houses around a courtyard leave it open", () => {
  const got = divide(box(0, 0, 120, 40), [box(50, 10, 70, 30)], [box(0, 0, 60, 40), box(60, 0, 120, 40)]);
  assert.equal(got.length, 2);
  assert.equal(total(got), 4400);
  const apart = divide(box(0, 0, 120, 40), [box(20, 10, 40, 30)], [box(0, 0, 60, 40), box(60, 0, 120, 40)]);
  assert.equal(apart.length, 2);
  assert.equal(total(apart), 4400);
});

test("a plot that crosses others at an angle leaves no gap and no overlap", () => {
  const got = divide(box(0, 0, 200, 80), [], [[[0, 0], [90, 0], [63, 80], [0, 80]], [[90, 0], [200, 0], [200, 37], [77, 41]], [[77, 41], [200, 37], [200, 80], [63, 80]]]);
  assert.equal(got.length, 3);
  assert.equal(total(got), 16000);
});

test("a scrap joins the neighbor it shares most of its wall with, and a block without plots stays whole", () => {
  const got = divide(box(0, 0, 120, 40), [], [box(0, 0, 60, 40), box(60, 0, 116, 40), box(116, 0, 120, 10)]);
  assert.equal(got.length, 2);
  assert.equal(total(got), 4800);
  assert.equal(divide(box(0, 0, 120, 40), [], []), null);
  assert.equal(divide(box(0, 0, 120, 40), [], [box(-10, -10, 130, 50)]), null);
});

test("a sheet turns around its middle and then moves", () => {
  const [[lon, lat]] = laid([[12.5, 38.001]], { at: [38, 12.5], east: 111.32, north: 0, turn: 90 });
  assert.ok(Math.abs(lat - 38) < 1e-6 && Math.abs(lon - 12.5) < 1e-6, `${lat}, ${lon}`);
});
