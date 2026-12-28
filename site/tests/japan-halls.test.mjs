import assert from "node:assert/strict";
import { test } from "node:test";
import { shape } from "../scripts/art/tools.mjs";
import { hall, pagoda, torii } from "../scripts/art/japan-halls.mjs";

const points = (s) => [...s.sets.values()].flatMap((p) => Array.from({ length: p.length / 3 }, (_, i) => p.slice(i * 3, i * 3 + 3)));
const size = (s, k) => { const v = points(s).map((p) => p[k]); return [Math.min(...v), Math.max(...v)]; };

test("a hall is as wide as its eaves, and its ridge runs along x", () => {
  const s = shape();
  hall(s, 40, 20, 8, 18);
  const [west, east] = size(s, 0), [north, south] = size(s, 2), [, top] = size(s, 1);
  assert.ok(Math.abs(east - west - 40) < 0.5, `${east - west} m long`);
  assert.ok(Math.abs(south - north - 20) < 0.5, `${south - north} m deep`);
  assert.ok(top >= 18 && top < 20, `${top} m high`);
  assert.ok(points(s).flat().every(Number.isFinite));
});

test("a torii stands where it is put, at the height it is given", () => {
  const s = shape();
  torii(s, [100, 5, -30], 6, 8);
  const [west, east] = size(s, 0), [foot, top] = size(s, 1);
  assert.ok(Math.abs((west + east) / 2 - 100) < 0.5);
  assert.ok(Math.abs(foot - 5) < 1.5 && top > 12 && top < 15, `${foot} to ${top} m`);
});

test("a pagoda reaches its full height with the spire, above its stone base", () => {
  const s = pagoda({ base: [8.6, 1], floors: [[7.2, 13, 5.8], [12.8, 12.2, 5.2], [18.4, 11.4, 4.6]], top: 22.3, total: 30 }), [foot, top] = size(s, 1);
  assert.equal(foot, 0);
  assert.ok(Math.abs(top - 30) < 0.5, `${top} m high`);
});
