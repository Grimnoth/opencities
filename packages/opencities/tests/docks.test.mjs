import assert from "node:assert/strict";
import { test } from "node:test";
import { project } from "../src/builder/geo.mjs";
import { saltIn } from "../src/builder/records.mjs";
import { buildScene, isDock } from "../src/builder/scene.mjs";

const center = [53.43, -3], p = project(center);
const ring = [[0, 0], [400, 0], [400, 400], [0, 400], [0, 0]].map((q) => p.from(q));
const dock = (tags, geometry = ring) => ({ type: "way", id: 1, tags: { waterway: "dock", ...tags }, geometry });
const waterOf = (e) => buildScene({ center, reach: 1000, map: { buildings: [], parts: [], roads: [], ground: [e] } }).scene.water;

test("a harbor dock is water, and a dry dock or a line isn't", () => {
  assert.ok(isDock(dock({})) && isDock(dock({ dock: "wet_dock", name: "Canada Dock" })));
  for (const tags of [{ dock: "drydock" }, { dock: "dry_dock" }, { name: "Clarence Graving Docks" }, { name: "Dry Dock 3" }]) assert.ok(!isDock(dock(tags)), JSON.stringify(tags));
  assert.ok(!isDock(dock({}, ring.slice(0, 3))) && !isDock({ tags: { waterway: "river" } }) && !isDock({}));
});

test("a dock reaches the map as water", () => {
  assert.equal(waterOf(dock({})).length, 1);
  assert.equal(waterOf(dock({ dock: "drydock" })).length, 0);
});

test("the ponds of a salt works are water, where a city asks for them", () => {
  assert.equal(waterOf({ type: "way", id: 2, tags: { landuse: "salt_pond" }, geometry: ring }).length, 1);
  assert.ok(saltIn([38.027, 12.548]) && !saltIn(center));
});
