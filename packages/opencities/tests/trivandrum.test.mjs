import assert from "node:assert/strict";
import { test } from "node:test";
import { project } from "../src/builder/geo.mjs";
import { buildScene } from "../src/builder/scene.mjs";

const TRIVANDRUM = [8.4965, 76.945], FENGYUAN = [24.2524, 120.7222];
/** One hostel of 20 by 20 m that the map calls 100 m tall, with a section of the same height if asked. */
const build = (center, id, part) => {
  const p = project(center), geometry = [[0, 0], [40, 0], [40, 40], [0, 40], [0, 0]].map((q) => p.from(q)), tags = { height: "100", "building:levels": "4", name: "Hostel" };
  return buildScene({ center, reach: 1000, kind: "city", map: { buildings: [{ type: "way", id, tags: { building: "yes", ...tags }, geometry }], parts: part ? [{ type: "way", id, tags: { "building:part": "yes", ...tags }, geometry }] : [], ground: [] } }).scene;
};
const tallest = ({ buildings, parts }) => Math.max(...buildings.map((b) => b[1]), ...parts.map((q) => q[0])) / 2;

test("a height that the map has plainly wrong gives way to the floors, also in a section", () => {
  assert.ok(tallest(build(TRIVANDRUM, 798419406)) < 16);
  assert.ok(tallest(build(TRIVANDRUM, 798419406, true)) < 16);
  assert.equal(tallest(build(TRIVANDRUM, 5)), 100);
});

test("a city whose survey counts floors is built as before", () => assert.equal(tallest(build(FENGYUAN, 798419406)), 100));
