import assert from "node:assert/strict";
import { test } from "node:test";
import { copenhagenWays, platforms, streetPaths } from "../src/builder/copenhagen-streets.mjs";
import { streetNear } from "../src/engine/explore/street-near.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { deckGeometry } from "../src/engine/hills.ts";

const way = (highway, tags = {}, geometry = [[0, 0], [60, 0]]) => ({ tags: { highway, ...tags }, geometry });
const paths = (...ways) => streetPaths(ways, { to: (p) => p }, 100);

test("walking streets and paved squares are separate from car traffic", () => {
  const street = way("pedestrian", { name: "Østergade" }), road = way("primary");
  const square = way("pedestrian", { area: "yes" }, [[0, 0], [150, 0], [150, 20], [0, 20], [0, 0]]);
  assert.deepEqual(copenhagenWays([street, road, square]), [road]);
  const { walk, plazas } = paths(street, square, way("pedestrian", { area: "yes" }));
  assert.deepEqual(walk, [[7, 0, 0, 60, 0]]);
  assert.equal(plazas.length, 1);
  assert.equal(Math.max(...plazas[0]), 100);
  const roads = [[9, 0, -40, 60, -40]];
  assert.equal(streetNear(roads, [], 10, 1, undefined, walk).z, 0);
  assert.ok(streetNear(roads, [], 10, 1, { left: false, facing: 0 }, walk).z > 10);
});

test("mapped tracks appear once, and unmarked crossings stay asphalt", () => {
  const { cycles, blue } = paths(way("cycleway"), way("path", { bicycle: "designated", width: "3" }),
    way("cycleway", { cycleway: "crossing" }), way("cycleway", { cycleway: "crossing", "crossing:markings": "no" }),
    way("cycleway", { bridge: "yes" }), way("cycleway", { tunnel: "yes" }), way("cycleway", { access: "private" }),
    way("cycleway", {}, [null, [1, 0]]), way("primary", { "cycleway:both": "separate" }));
  assert.deepEqual(cycles.map(([width]) => width), [2.2, 3, 2.2]);
  assert.deepEqual(blue, [[2.2, 0, 0, 60, 0]]);
});

test("lanes follow the side of the directed way and respect explicit overrides", () => {
  const lanes = (tags) => paths(way("residential", tags)).cycles;
  assert.deepEqual(lanes({ "cycleway:both": "lane", "cycleway:left": "no" }), [[1.8, 0, -8, 60, -8]]);
  assert.equal(lanes({ cycleway: "lane", oneway: "yes" })[0][2], -8);
  assert.equal(lanes({ cycleway: "lane", oneway: "-1" })[0][2], 8);
  assert.deepEqual(lanes({ cycleway: "opposite_lane", oneway: "yes" }), [[1.8, 0, 8, 60, 8]]);
});

test("opposing lines on the Inner Harbour Bridge share a single span", () => {
  const a = { lat: 55, lon: 12 }, b = { lat: 55, lon: 12.01 };
  const joined = copenhagenWays([
    { id: 393218121, ...way("footway", { bridge: "yes" }, [a, b]) },
    { id: 393218122, ...way("cycleway", { bridge: "yes" }, [b, a]) },
  ]);
  assert.equal(joined.length, 1);
  assert.equal(joined[0].tags.surfaceKind, "shared");
  assert.deepEqual(joined[0].geometry, [b, a]);
  assert.equal(copenhagenWays([way("cycleway", { bridge: "yes", name: "Cykelslangen" })])[0].tags.surfaceKind, "orange");
});

test("foot decks have railings and no invisible 80 cm road shoulders", () => {
  const decks = [[4, 0, 0, 6, 40, 0, 6]], paths = { 0: "walk" };
  const mesh = deckGeometry(decks, "#606060", [], { banks: [], paths });
  mesh.computeBoundingBox();
  assert.equal(mesh.boundingBox.max.z, 2);
  assert.ok(mesh.boundingBox.max.y > 4);
  const world = worldOf([], () => 0, decks, undefined, [], [], paths);
  assert.equal(world.floor(4, 3, 1.99), 3);
  assert.equal(world.floor(4, 3, 2.01), 0);
});

test("a raised road has no low wall beside a floor that a landmark's own model draws at its height", () => {
  const road = [[8, 0, 0, 14, 80, 0, 14]], walls = (floors) => { const at = deckGeometry(road, "#606060", [], { banks: [], floors }).getAttribute("position"); return new Set(Array.from({ length: at.count }, (_, i) => (at.getY(i) > 7.5 ? Math.sign(at.getZ(i)) : 0)).filter(Boolean)); };
  assert.equal(walls().size, 2);
  assert.deepEqual([...walls([[4, 0, 13, 13.8, 80, 13, 13.8]])], [1]);
  assert.equal(walls([[4, 0, 13, 6, 80, 13, 6]]).size, 2);
});

test("Cirkelbroen supports walking across all five platforms including their outer edges", () => {
  const decks = [], paths = { 0: "circle" };
  platforms(decks, paths, [{ id: "cirkelbroen" }]);
  const world = worldOf([], () => 0, decks, undefined, [], [], paths);
  assert.equal(decks.length, 5);
  assert.equal(world.floor(304, 1, 729), 0.84);
  for (let i = 1; i < decks.length; i++) {
    const [, x, y] = decks[i - 1], [, u, v] = decks[i];
    for (let n = 0; n <= 20; n++) assert.ok(world.floor((x + (u - x) * n / 20) / 2, 1, -(y + (v - y) * n / 20) / 2) > 0);
  }
});

test("a measured footbridge is as wide as its city's table says", () => {
  const [bridge] = copenhagenWays([{ id: 1, tags: { highway: "footway", bridge: "yes", name: "Ponte", across: 4.6 }, geometry: [{ lat: 55.67, lon: 12.57 }, { lat: 55.6702, lon: 12.57 }] }]);
  assert.equal(bridge.tags.across, 4.6);
});
