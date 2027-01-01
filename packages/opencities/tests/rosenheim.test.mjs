import assert from "node:assert/strict";
import test from "node:test";
import { fitSections } from "../src/builder/cities/de-rosenheim.mjs";
import { inside } from "../src/builder/geo.mjs";

const M = 1 / 111320, at = ([x, y]) => ({ lat: 47.85 + y * M, lon: 12.12 + (x * M) / Math.cos((47.85 * Math.PI) / 180) });
const church = { type: "way", id: 7, geometry: [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]].map(at) }, line = church.geometry.map((q) => [q.lon, q.lat]);

test("a roof that reaches a little past the map's outline is moved onto it, so the church isn't left a block", () => {
  const roof = { type: "way", id: 7003, tags: { height: "18" }, geometry: [[-1, -1], [21, -1], [21, 5], [-1, 5], [-1, -1]].map(at) }, [moved] = fitSections([roof], [church]);
  assert.equal(roof.geometry.filter((q) => inside([q.lon, q.lat], line)).length, 0);
  assert.equal(moved.geometry.filter((q) => inside([q.lon, q.lat], line)).length, 5);
  assert.deepEqual(moved.tags, roof.tags);
});
test("a roof inside its building, and one whose building has no plain outline, stay as they are", () => {
  const roof = (id) => ({ type: "way", id, tags: {}, geometry: [[2, 2], [8, 2], [8, 8], [2, 2]].map(at) });
  for (const id of [7001, 9001]) fitSections([roof(id)], [church])[0].geometry.forEach((q, i) => { assert.ok(Math.abs(q.lat - roof(id).geometry[i].lat) < 1e-12 && Math.abs(q.lon - roof(id).geometry[i].lon) < 1e-12); });
});
