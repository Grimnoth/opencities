import assert from "node:assert/strict";
import { test } from "node:test";
import { pack, packRows, squaresFrom, unpack, unpackRows } from "../src/engine/pack.ts";

const map = { reach: 900, green: [[1, 2, 5, -7, 9, 9], [-40, 3, 2, 2]], water: [[0, 0, 10, 10]], roads: [[9, 1, 2, 3, 4], [6, -5, 0, 7, 7]], hills: [1, 2] };

test("a packed map comes back exactly as it was", () => {
  const packed = pack(map);
  assert.deepEqual(packed.packed, ["green", "water", "roads"]);
  assert.deepEqual(packed.green[1], [-49, -6, 42, -1]);
  assert.equal(packed.roads[0][0], 9);
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(packed))), map);
});

test("a map without packed lists and lists that can't be packed stay the same", () => {
  assert.equal(unpack(map), map);
  const odd = { green: [[0.5, 1, 2, 3]], water: [], roads: [[9, 1, 2, 3]] };
  assert.deepEqual(pack(odd), odd);
});

const square = {
  b: [[4, "w1", 30, 0, 0, 40, 0, 40, 30], [9, 0, 12, 60, -8, 70, -8, 70, 5]], p: [[30, 0, 0, 0, 0, 1, "", "", 7, "w2", 0.5, 0, 9, 0, 9, 9]], t: [[16, 0, 1, 4, 0, 0, "", "#a2553f", 100_003, "w3", 5, 5, 25, 5, 25, 20]],
  m: [[2, { foot: 10, corners: [0, 0, 0, 10, 0, 0, 0, 10, 0], faces: [["#cdc3b1", "stone", 0, 1, 2], ["", "windows", 2, 1, 0]] }]], k: { w1: 2 },
};

test("a packed square comes back exactly as it was", () => {
  const packed = packRows(square);
  assert.deepEqual(packed.packed, ["b", "t", "m"]);
  assert.deepEqual(packed.b[1], [9, 0, 12, 20, -38, 10, 0, 0, 13]);
  assert.deepEqual(packed.m[0][1].faces, [["#cdc3b1", "stone", 0, 1, 1], ["", "windows", 0, -1, -1]]);
  assert.deepEqual(unpackRows(JSON.parse(JSON.stringify(packed))), square);
});

test("a square that isn't packed, or can't be, stays the same", () => {
  assert.equal(unpackRows(square), square);
  const odd = { b: [[1, "w1", 30, 0.5, 0, 4, 0, 4, 3]], p: [], t: [] };
  assert.deepEqual(packRows(odd), odd);
});

test("a square is read from its smaller file only where it has one", async () => {
  const asked = [], read = squaresFrom([{ key: "a", packed: true }, { key: "b" }], async (name) => { asked.push(name); return JSON.parse(JSON.stringify(name === "a-packed" ? packRows(square) : square)); });
  assert.deepEqual([await read("a"), await read("b"), await read("a-small")], [square, square, square]);
  assert.deepEqual(asked, ["a-packed", "b", "a-small"]);
});
