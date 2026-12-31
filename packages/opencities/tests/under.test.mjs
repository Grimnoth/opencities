import assert from "node:assert/strict";
import { test } from "node:test";
import { buildScene } from "../src/builder/scene.mjs";
import { pitched } from "../src/engine/parts.ts";
import { numbersOf } from "../src/engine/squares.ts";
import { lowerUnder, roomUnder } from "../src/builder/under.mjs";

// In half meters: a house 20 m by 20 m, and a road 8 m above the ground through its middle.
const HOUSE = [0, 0, 40, 0, 40, 40, 0, 40], ring = [[0, 0], [40, 0], [40, 40], [0, 40]], flat = () => 0, road = (z, wide = 9, y = 20) => [wide, -100, y, z * 2, 140, y, z * 2];

test("a house has room up to the road that crosses it, less the road's own thickness", () => {
  assert.equal(roomUnder([road(8)], flat)(ring), 7);
  // The lower of two roads counts, and so does the ground.
  assert.equal(roomUnder([road(12), road(8)], flat)(ring), 7);
  assert.equal(roomUnder([road(8)], () => 2)(ring), 5);
});

test("a road beside a house, over its corner or too low to go under says nothing", () => {
  assert.equal(roomUnder([road(8, 9, 60)], flat)(ring), null);
  assert.equal(roomUnder([road(8, 4)], flat)(ring), null);
  assert.equal(roomUnder([road(3)], flat)(ring), null);
  assert.equal(roomUnder([], flat)(ring), null);
});

test("only a guessed height is lowered, and one with room for a tile roof stays", () => {
  const scene = { decks: [road(8)], buildings: [["w1", 28, ...HOUSE], ["w2", 28, ...HOUSE], ["w3", 6, ...HOUSE], ["w6", 10, ...HOUSE]], gone: [0], parts: [[28, 0, 0, 10, 0, 0, "", "", 1, "w4", ...HOUSE], [28, 0, 0, 0, 0, 0, "", "", 2, "w5", ...HOUSE], [36, 28, 0, 0, 0, 0, "", "", 2, "w5", ...HOUSE]] };
  assert.deepEqual(lowerUnder(scene, new Set(["w1", "w3", "w4", "w5", "w6"])), ["w4", "w1", "w6"]);
  assert.deepEqual(scene.buildings.map((b) => b.slice(0, 2)), [["w2", 28], ["w3", 6]]);
  assert.deepEqual(scene.parts.map((r) => [r[9], r[0], r[3]]), [["w4", 14, 6], ["w5", 28, 0], ["w5", 36, 0], ["w1", 14, 0], ["w6", 10, 0]]);
  // Number 0 was gone before. The two that stay keep the numbers they had, which decide their colors.
  assert.deepEqual(numbersOf(2, scene.gone), [2, 3]);
  // Nothing is left to do the second time.
  assert.deepEqual(lowerUnder(scene, new Set(["w1", "w3", "w4", "w5", "w6"])), []);
});

test("the viewer puts no tile roof on a house under a road", () => {
  const scene = { decks: [road(8)], buildings: [["w1", 28, ...HOUSE]], parts: [] }, tall = (s) => Math.max(...s.parts.map((r) => r[0]), ...pitched(s.buildings, { colors: ["#a0522d"], share: 1 }).tiled.map((r) => r[0])) / 2;
  assert.ok(tall({ parts: [], buildings: [["w1", 14, ...HOUSE]] }) > 8);
  lowerUnder(scene, new Set(["w1"]));
  assert.equal(tall(scene), 7);
});

test("a new map keeps a house without a height under the viaduct above it", () => {
  const M = 1 / 111320, at = (x, y) => ({ lat: y * M, lon: x * M }), way = (id, tags, points) => ({ type: "way", id, tags, geometry: points.map(([x, y]) => at(x, y)) });
  const square = (x) => [[x - 9, -9], [x + 9, -9], [x + 9, 9], [x - 9, 9], [x - 9, -9]];
  // Its neighbors are 30 m tall, and so would its guess be. The other one under the road has a height on the map.
  const near = Array.from({ length: 9 }, (_, i) => way(100 + i, { building: "yes", height: "30" }, square(i * 25 - 100).map(([x, y]) => [x, y + 60])));
  const nodes = (line, first) => ({ ...line, nodes: line.geometry.map((_, i) => first + i) });
  const bridge = nodes(way(1, { highway: "primary", bridge: "yes", layer: "1" }, [[-150, 0], [0, 0], [150, 0]]), 10), under = nodes(way(2, { highway: "primary" }, [[60, -200], [60, 200]]), 20);
  const { scene } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: [...near, way(7, { building: "yes" }, square(0)), way(8, { building: "yes", height: "30" }, square(-40))], parts: [], ground: [bridge, under], coast: [] } });
  const high = (id) => (scene.buildings.find((b) => b[0] === id)?.[1] ?? scene.parts.find((r) => r[9] === id)[0]) / 2, deck = Math.max(...scene.decks.flatMap(([, ...f]) => f.filter((_, i) => i % 3 === 2))) / 2;
  assert.ok(deck > 4, `the road is ${deck} m up`);
  assert.ok(high("w7") <= deck - 1 && high("w7") > 2, `${high("w7")} m under a road at ${deck} m`);
  assert.equal(high("w8"), 30);
});
