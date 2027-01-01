import assert from "node:assert/strict";
import { test } from "node:test";
import { reconstruct } from "../scripts/art/england-roof-repair.mjs";

const ring = [[0, 0], [10, 0], [10, 8], [0, 8]];
const cells = Array.from({ length: 80 }, (_, i) => {
  const x = i % 10 + 0.5;
  return [x, Math.floor(i / 10) + 0.5, 108 - 0.3 * x, 100];
});
const roof = { ring, cells, datum: 100, p: [16, 0, 4, 24, 90] };

test("a surveyed plane gives its own rise and direction even with a bad bearing and a chimney", () => {
  const noisy = cells.map((c, i) => i === 15 ? [c[0], c[1], 112, 100] : c);
  assert.deepEqual(reconstruct({ ...roof, cells: noisy, p: [16, 0, 4, 24, 180] }), { top: 16, rise: 6, turn: 90 });
  assert.deepEqual(reconstruct(roof), { top: 16, rise: 6, turn: 90 });
});

test("neither a false hill nor a handful of roof returns supports a repair", () => {
  assert.equal(reconstruct({ ...roof, datum: 104 }), undefined);
  assert.equal(reconstruct({ ...roof, cells: cells.slice(0, 7) }), undefined);
  const mixed = cells.map(([x, y, z, g]) => [x, y, x > 4 ? g : z, g]);
  assert.equal(reconstruct({ ...roof, cells: mixed }), undefined);
});

test("a doubled-back tip beyond the survey samples cannot set the slope span", () => {
  const spike = [[0, 0], [10, 0], [30, 0.01], [10, 0.02], [10, 8], [0, 8]];
  const repaired = reconstruct({ ...roof, ring: spike });
  assert.equal(repaired.rise, 6);
  assert.deepEqual(repaired.outline, [0, 0, 20, 0, 20, 0.04, 20, 16, 0, 16]);
  assert.equal(reconstruct({ ...roof, ring: spike, cells: [...cells, [20, 0.01, 102, 100]] }), undefined);
});
