import assert from "node:assert/strict";
import { test } from "node:test";
import { bases } from "../src/builder/cities/ca-montreal.mjs";

/** A square block of 60 m, 12 m high, with a tower of 100 m on 20 by 20 m of it. */
function block() {
  const half = 100, n = 200, up = new Int16Array(n * n), center = [45.5, -73.57];
  for (let r = 70; r < 130; r++) for (let c = 70; c < 130; c++) up[r * n + c] = r >= 75 && r < 95 && c >= 75 && c < 95 ? 1000 : 120;
  const kx = 111320 * Math.cos((45.5 * Math.PI) / 180), at = ([x, y]) => ({ lat: center[0] + y / 111320, lon: center[1] + x / kx });
  return { grid: { up, n, half, center }, outline: (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(at) };
}

test("a base gets its own height, and the tower on it becomes a section", () => {
  const { grid, outline } = block(), b = { type: "way", id: 7, tags: { building: "office" }, geometry: outline(-30, -30, 30, 30), official: { eaves: 95, rise: 9 } };
  const got = bases([b], [], grid);
  assert.equal(b.tags.height, "12.0");
  assert.equal(b.official, undefined);
  assert.equal(got.length, 1);
  assert.equal(got[0].tags.height, "100.0");
  assert.equal(got[0].id, 700);
});

test("a tower that a mapper already drew isn't drawn again, and its base still gets its own height", () => {
  const { grid, outline } = block(), b = { type: "way", id: 7, tags: { building: "office" }, geometry: outline(-30, -30, 30, 30), official: { eaves: 95, rise: 9 } };
  assert.deepEqual(bases([b], [], { ...grid, drawn: [{ tags: { "building:part": "yes" }, geometry: outline(-26, 4, -4, 26) }] }), []);
  assert.equal(b.tags.height, "12.0");
});

test("a building that already fits the scan, or is newer than it, stays as it is", () => {
  const { grid, outline } = block(), fits = { type: "way", id: 8, tags: { height: "12" }, geometry: outline(0, -30, 30, 0) }, newer = { type: "way", id: 9, tags: { height: "180" }, geometry: outline(-30, -30, 30, 30) };
  assert.deepEqual(bases([fits, newer], [], grid), []);
  assert.deepEqual([fits.tags.height, newer.tags.height], ["12", "180"]);
});

test("a low wing that is the smaller part of its building is split off too", () => {
  const { grid, outline } = block();
  for (let r = 70; r < 130; r++) for (let c = 70; c < 130; c++) grid.up[r * grid.n + c] = c < 112 ? 1000 : 120;
  const b = { type: "way", id: 7, tags: { building: "office" }, geometry: outline(-30, -30, 30, 30), official: { eaves: 91, rise: 9 } };
  const got = bases([b], [], grid);
  assert.equal(b.tags.height, "12.0");
  assert.equal(got[0].tags.height, "100.0");
});
