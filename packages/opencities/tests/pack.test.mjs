import assert from "node:assert/strict";
import { test } from "node:test";
import { baseOf, floorSteps, pack, packRows, squaresFrom, unpack, unpackRows } from "../src/engine/pack.ts";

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
  assert.deepEqual([packed.packed, packed.fine], [["b", "p", "t", "m"], ["p"]]);
  assert.deepEqual(packed.b, [[4, 1, 30, 0, 0, 40, 0, 0, 30], [5, null, 12, 20, -38, 10, 0, 0, 13]]);
  assert.deepEqual(packed.p[0], [30, 0, 0, 0, 0, 1, "", "", 7, 2, 50, 0, 850, 0, 0, 900]);
  assert.deepEqual(packed.m[0][1].faces, [["#cdc3b1", "stone", 0, 1, 1], ["", "windows", 0, -1, -1]]);
  assert.deepEqual(unpackRows(JSON.parse(JSON.stringify(packed))), square);
});

test("every kind of id comes back, and sections of one building name it once", () => {
  const section = (nth, id, ...ring) => [30, 0, 0, 0, 0, 1, "", "", nth, id, ...ring], many = { b: [], t: [], p: [section(8, "r5", 1, 2, 3, 4, 5, 6), section(9, "w70", 1.25, -2.5, 3, 4, 5, 6.01), section(9, "w70", 0, 0, 1, 0, 1, 1), section(12, 0, 0, 0, 1, 0, 1, 1), section(12, "w70", 0, 0, 1, 0, 1, 1), section(3, "w9", 0, 0, 1, 0, 1, 1), section(4, "w012", 0, 0, 1, 0, 1, 1)] };
  const packed = packRows(many);
  assert.deepEqual(packed.p.map((r) => r[9]), ["r5", 70, 0, null, 0, -61, "w012"]);
  assert.deepEqual(unpackRows(JSON.parse(JSON.stringify(packed))), many);
  const finer = { ...many, p: [section(1, "w1", 0.125, 0, 1, 0, 1, 1)] };
  assert.deepEqual(packRows(finer), finer);
});

test("a square that isn't packed, or can't be, stays the same", () => {
  assert.equal(unpackRows(square), square);
  const odd = { b: [[1, "w1", 30, 0.5, 0, 4, 0, 4, 3]], p: [], t: [] };
  assert.deepEqual(packRows(odd), odd);
});

test("a square is read from its smaller file only where it has one", async () => {
  const asked = [], read = squaresFrom([{ key: "a", steps: true }, { key: "b" }, { key: "c", packed: true }], async (name) => { asked.push(name); return JSON.parse(JSON.stringify(/-steps$/.test(name) ? packRows(square) : name === "c-packed" ? { ...square, b: [[4, "w1", 30, 0, 0, 40, 0, 0, 30]], packed: ["b"] } : square)); });
  assert.deepEqual([await read("a"), await read("b"), await read("a-small")], [square, square, square]);
  assert.deepEqual((await read("c")).b, [square.b[0]]);
  assert.deepEqual(asked, ["a-steps", "b", "a-small", "c-packed"]);
});

test("walkway steps keep widths and the exact coordinates across rows, even without packed roads", () => {
  const floors = [[2.06, -524.48076, 686.28075, 33.77, -521.33835, 686.38539, 34.1], [2, -521.33835, 686.38539, 34.1, 0, 0, -1.002]];
  const before = structuredClone(floors);
  const steps = floorSteps(floors);
  assert.deepEqual(steps[1].slice(0, 4), [2, 0, 0, 0]);
  assert.deepEqual(floors, before);
  for (const data of [{ floors }, { ...map, floors }]) {
    const older = pack(data);
    assert.deepEqual(older.floors, before);
    const compact = { ...older, floors: steps, floorSteps: true };
    assert.deepEqual(unpack(JSON.parse(JSON.stringify(compact))), data);
    assert.deepEqual(unpack(older), data);
  }
});

test("skip a whole set of walkways if a coordinate would change", () => {
  const row = [2, -1, 0, 10, 20, 30, 40];
  for (const floors of [[], [[1]], [row, [1, 2, 3]], [row, [2, 1.000001, 2, 3, 4, 5, 6]], [[1, 1e15, 2, 3, 4, 5, 6]]]) assert.equal(floorSteps(floors), undefined);
});

test("choose the new base only when it exists", () => {
  assert.equal(baseOf({}), "base");
  assert.equal(baseOf({ packed: true }), "base-packed");
  assert.equal(baseOf({ packed: true, floorSteps: true }), "base-steps");
});
