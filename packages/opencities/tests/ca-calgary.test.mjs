import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY } from "../src/builder/scotland.mjs";
import { draw, facesOf, joined, published } from "../src/builder/cities/ca-calgary.mjs";

const grid = () => new Int16Array(400).fill(EMPTY), at = (up, x, y) => up[(10 - Math.ceil(y)) * 20 + Math.floor(x) + 10];
const loop = (...corners) => corners.map((p, i) => [...p, ...corners[(i + 1) % corners.length]]);

test("the edges of each face are read from the City's text", () => {
  const faces = facesOf("GEOMETRYCOLLECTION Z (MULTILINESTRING Z ((-114.05 51.06 1084.9,-114.04 51.06 1084.8),(-114.04 51.06 1084.8,-114.04 51.05 1082.8)),MULTILINESTRING Z ((-114.1 51 1000,-114 51 1000)))");
  assert.equal(faces.length, 2);
  assert.deepEqual(faces[0][1], [-114.04, 51.06, 1084.8, -114.04, 51.05, 1082.8]);
});

test("a flat roof wins over the floor under it, whichever comes first, and a hole in it stays open", () => {
  const up = grid(), floor = loop([-5, -5, 100], [5, -5, 100], [5, 5, 100], [-5, 5, 100]), roof = floor.map(([a, b, , c, d]) => [a, b, 120, c, d, 120]), hole = loop([-1, -1, 120], [-1, 1, 120], [1, 1, 120], [1, -1, 120]);
  draw(up, 20, 10, [...roof, ...hole]);
  draw(up, 20, 10, floor);
  assert.equal(at(up, 3.5, 3.5), 1200);
  assert.equal(at(up, 0.5, 0.5), 1000);
  assert.equal(at(up, 7.5, 0.5), EMPTY);
});

test("a sloping roof rises evenly, and a wall draws nothing", () => {
  const up = grid();
  draw(up, 20, 10, loop([-5, -5, 100], [5, -5, 110], [5, 5, 110], [-5, 5, 100]));
  assert.equal(at(up, -4.5, 0.5), 1005);
  assert.equal(at(up, 4.5, 0.5), 1095);
  const wall = grid();
  draw(wall, 20, 10, loop([-5, 0, 100], [5, 0, 100], [5, 0, 130], [-5, 0, 130]));
  assert.ok(wall.every((v) => v === EMPTY));
});

test("the City's model takes over from the scan, and a pit from 2020 doesn't make a new tower taller", () => {
  const up = [50, 50, EMPTY, 50], ground = [10000, 9800, 10000, EMPTY], top = [EMPTY, 11000, 10300, 10400], foot = [EMPTY, 10000, 9995, 10000];
  assert.deepEqual([...joined(Int16Array.from(up), Int16Array.from(ground), { top: Int16Array.from(top), foot: Int16Array.from(foot) })], [50, 1000, 300, 400]);
});

test("a published height goes to the highest part, and lower parts keep their share", () => {
  const box = (d) => [[-d, -d], [-d, d], [d, d], [d, -d], [-d, -d]].map(([a, b]) => ({ lat: 51 + a / 1000, lon: -114 + b / 1000 })), tower = { id: 7, tags: { "building:levels": "40" }, geometry: box(1), official: { eaves: 9, rise: 0 } }, other = { id: 8, tags: { height: "20" }, geometry: box(1) };
  const parts = [{ id: 1, tags: { "building:levels": "40" }, geometry: box(0.5) }, { id: 2, tags: { height: "13.6" }, geometry: box(0.7) }];
  published([tower, other], parts, new Map([[7, 120]]));
  assert.equal(tower.tags.height, "120");
  assert.equal(tower.official, undefined);
  assert.equal(other.tags.height, "20");
  assert.deepEqual(parts.map((p) => p.tags.height), ["120.0", "12.0"]);
});
