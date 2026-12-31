import assert from "node:assert/strict";
import { test } from "node:test";
import { floorsAround, metersOf, outside, surveyed } from "../src/builder/spain-floors.mjs";

const square = (side, x = -0.17, y = 38.98) => { const k = side / 111320, w = k / Math.cos((y * Math.PI) / 180); return [[x, y], [x + w, y], [x + w, y + k], [x, y + k], [x, y]]; };
const row = (extra = {}, side = 10) => ({ sources: [{ dataset: "Instituto Geográfico Nacional (España)" }], geometry: { type: "Polygon", coordinates: [square(side)] }, num_floors: 3, ...extra });

test("the survey's outlines keep their floors, and other sources are left alone", () => {
  assert.equal(Math.round(metersOf(square(10))), 100);
  const q = surveyed(row());
  assert.equal(q.floors, 3);
  assert.equal(q.ring.length, 4);
  assert.equal(surveyed(row({ sources: [{ dataset: "OpenStreetMap" }] })), null);
  assert.equal(surveyed(row({ is_underground: true })), null);
  for (const num_floors of [0, null, 90]) assert.equal("floors" in surveyed(row({ num_floors })), false);
});

test("a building that is partly OpenStreetMap's is left out, in either order", () => {
  const survey = { dataset: "Instituto Geográfico Nacional (España)" }, map = { dataset: "OpenStreetMap" }, microsoft = { dataset: "Microsoft ML Buildings" };
  assert.equal(surveyed(row({ sources: [survey, map] })), null);
  assert.equal(surveyed(row({ sources: [map, survey] })), null);
  assert.equal(surveyed(row({ sources: [microsoft] })), null);
  assert.equal(surveyed(row({ sources: undefined })), null);
  assert.equal(surveyed(row({ sources: [microsoft, survey] })).floors, 3);
});

test("a part of a file is skipped only when its numbers show that it is elsewhere", () => {
  const box = [38.9, -0.3, 39.1, 0], columns = (x0, y0, x1, y1) => Object.entries({ xmin: x0, ymin: y0, xmax: x1, ymax: y1 }).map(([k, v]) => ({ meta_data: { path_in_schema: ["bbox", k], statistics: v && { min_value: v[0], max_value: v[1] } } }));
  const at = (x, y) => columns([x, x], [y, y], [x, x], [y, y]);
  assert.equal(outside(box, at(-0.17, 38.98)), false);
  assert.equal(outside(box, at(2, 38.98)), true);
  assert.equal(outside(box, at(-0.17, 41)), true);
  assert.equal(outside(box, columns()), false);
  assert.equal(outside(box, []), false);
  assert.equal(outside(box, columns([null, null], [null, null], [null, null], [null, null])), false);
  // One number is enough, when it says so.
  assert.equal(outside(box, columns([2, 3])), true);
});

test("a tall count of floors on a very wide outline isn't believed", () => {
  assert.equal(surveyed(row({ num_floors: 16 }, 40)).floors, 16);
  assert.equal(surveyed(row({ num_floors: 16 }, 80)).floors, undefined);
  assert.equal(surveyed(row({ num_floors: 4 }, 80)).floors, 4);
});

test("of several pieces the largest counts", () => {
  assert.equal(Math.round(metersOf(surveyed(row({ geometry: { type: "MultiPolygon", coordinates: [[square(5)], [square(20)]] } })).ring)), 400);
});

test("a guess follows the buildings nearby, and needs four of them", () => {
  const at = (n, floors, size = 100) => Array.from({ length: n }, (_, i) => ({ x: i * 5, y: 0, size, floors }));
  assert.equal(floorsAround(at(3, 5))(0, 0, 100), null);
  assert.equal(floorsAround(at(9, 5))(0, 0, 100), 5);
  assert.equal(floorsAround(at(9, 5))(5000, 0, 100), null);
  // A wide building looks more like the other wide one next to it than like the small houses.
  assert.equal(floorsAround([...at(9, 2, 50), ...at(9, 8, 2000)])(0, 0, 2000), 8);
});
