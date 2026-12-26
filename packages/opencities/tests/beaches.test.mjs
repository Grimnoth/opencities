import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { project } from "../src/builder/geo.mjs";
import { refreshBeaches } from "../src/builder/refresh.mjs";
import { isSand, sandIn } from "../src/builder/sand.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { sandOnIslands } from "../src/engine/islets.ts";

const center = [21.27, -157.82], p = project(center);
const ring = (...corners) => [...corners, corners[0]].map((q) => p.from(q));
const beach = (id, tags, ...corners) => ({ type: "way", id, tags: { natural: "beach", ...tags }, geometry: ring(...corners) });
const box = (x, y, size = 100) => [[x, y], [x + size, y], [x + size, y + size], [x, y + size]];

test("sand is any beach the map doesn't call stony", () => {
  assert.ok(isSand({ natural: "beach" }) && isSand({ natural: "beach", surface: "sand" }));
  for (const surface of ["gravel", "fine_gravel", "pebblestone", "shingle", "rock"]) assert.ok(!isSand({ natural: "beach", surface }), surface);
  assert.ok(!isSand({ natural: "sand" }) && !isSand());
});

test("a beach in two halves is joined, and one past the edge is cut", () => {
  const [a, b, c, d] = box(0, 0).map((q) => p.from(q)), way = (...geometry) => ({ type: "way", role: "outer", geometry });
  const whole = { type: "relation", id: 1, tags: { natural: "beach", type: "multipolygon" }, members: [way(a, b, c), way(c, d, a)] };
  const [joined, cut, ...rest] = sandIn([whole, beach(2, {}, ...box(1950, 0))], p, 2000);
  assert.equal(joined.length, 4);
  assert.equal(Math.max(...cut.map(([x]) => x)), 2000);
  assert.equal(rest.length, 0);
});

test("a new map holds its beaches, and one without any has no list", () => {
  const make = (ground) => buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground } }).scene;
  const scene = make([beach(1, {}, ...box(0, 0)), beach(2, { surface: "gravel" }, ...box(300, 0))]);
  assert.equal(scene.sand.length, 1);
  assert.equal(scene.green.length, 0);
  assert.ok(!("sand" in make([])));
});

test("reading beaches again changes nothing else", async () => {
  const folder = mkdtempSync(join(tmpdir(), "beaches-")), before = { reach: 1000, buildings: [], green: [[0, 0, 9, 0, 9, 9]], roads: [[8, 0, 0, 50, 50]] };
  const now = () => JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  try {
    writeFileSync(join(folder, "place.json"), JSON.stringify({ kind: "city", center, reach: 1000 }));
    writeFileSync(join(folder, "scene.json"), JSON.stringify(before));
    await refreshBeaches(folder, () => {}, async () => [beach(1, {}, ...box(0, 0))]);
    const { sand, ...rest } = now();
    assert.equal(sand.length, 1);
    assert.deepEqual(rest, before);
    await refreshBeaches(folder, () => {}, async () => []);
    assert.deepEqual(now(), before);
  } finally { rmSync(folder, { recursive: true }); }
});

test("only beaches on an island are painted again above the water", () => {
  const island = box(0, 0).flat(), sandbar = box(0, 0).flat(), partly = box(80, 80).flat(), shore = box(500, 0).flat(), beside = box(100, 0).flat();
  assert.deepEqual(sandOnIslands([sandbar, partly, shore, beside], [island]), [sandbar, partly]);
  assert.deepEqual(sandOnIslands(undefined, [island]), []);
  assert.deepEqual(sandOnIslands([shore], undefined), []);
});
