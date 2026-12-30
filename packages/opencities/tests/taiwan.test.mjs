import assert from "node:assert/strict";
import { test } from "node:test";
import { readList, tileNumber } from "../src/builder/taiwan.mjs";

test("a ground tile's number follows the smaller zooms and then the curve", () => {
  assert.equal(tileNumber(0, 0, 0), 0);
  assert.deepEqual([[0, 0], [0, 1], [1, 1], [1, 0]].map(([x, y]) => tileNumber(1, x, y)), [1, 2, 3, 4]);
  assert.equal(tileNumber(2, 0, 0), 5);
  // Every tile of a zoom has a number of its own, without a gap, and the next one is always a neighbor.
  const all = Array.from({ length: 256 }, (_, i) => [i % 16, i >> 4]).sort((a, b) => tileNumber(4, ...a) - tileNumber(4, ...b));
  assert.deepEqual(all.map((q) => tileNumber(4, ...q)), Array.from({ length: 256 }, (_, i) => 85 + i));
  for (let i = 1; i < 256; i++) assert.equal(Math.abs(all[i][0] - all[i - 1][0]) + Math.abs(all[i][1] - all[i - 1][1]), 1);
});

test("the list of tiles says where each one starts", () => {
  // Three tiles: numbers 5, 7 and 307, of 10, 200 and 30 bytes. The second follows right after the first, and the third starts at byte 1000.
  const list = readList(Buffer.from([3, 5, 2, 0xac, 0x02, 1, 2, 1, 10, 0xc8, 0x01, 30, 1, 0, 0xe9, 0x07]));
  assert.deepEqual(list, [{ id: 5, run: 1, long: 10, at: 0 }, { id: 7, run: 2, long: 200, at: 10 }, { id: 307, run: 1, long: 30, at: 1000 }]);
});
