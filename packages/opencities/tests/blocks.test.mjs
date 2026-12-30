import assert from "node:assert/strict";
import { test } from "node:test";
import { betweenStreets, grain, lighter, mergeHouses, outlineOf, squared } from "../src/builder/blocks.mjs";
import { area, inside } from "../src/builder/geo.mjs";
import { ashore, buildScene } from "../src/builder/scene.mjs";
import { deckGeometry } from "../src/engine/hills.ts";
import { partGeometry } from "../src/engine/parts.ts";

const box = (x, y, w, d = w) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], turn = (r, a) => r.map(([x, y]) => [Math.round(x * Math.cos(a) - y * Math.sin(a)), Math.round(x * Math.sin(a) + y * Math.cos(a))]);

test("a row of houses becomes one block of about the same size", () => {
  for (const a of [0, 0.4, 1.2]) {
    const rings = [0, 1, 2, 3].map((i) => turn(box(i * 22, 0, 20), a)), out = outlineOf(rings);
    assert.equal(out.length, 1);
    assert.ok(out[0].length <= 8, `${out[0].length} corners`);
    assert.ok(Math.abs(area(out[0]) - 430) < 70, `${area(out[0])}`);
    assert.ok(Math.abs(Math.sin(2 * (grain(rings) - a))) < 0.1);
  }
});

test("blocks never cross a street", () => {
  const street = [[0, -200], [0, 200]], piece = betweenStreets([street], 200);
  assert.notEqual(piece([-50, 0]), piece([50, 0]));
  assert.equal(piece([0, 0]), -1);
  const houses = [-46, -24, 6, 28].map((x) => ({ ring: box(x, 0, 18), height: x < 0 ? 6 : 9 })), out = mergeHouses(houses, [street], 200, 1);
  assert.equal(out.length, 2);
  assert.deepEqual(out.map((b) => b.height).sort(), [6, 9]);
  assert.ok(out.every((b) => !inside([0, 9], b.ring)));
});

test("a jagged row of houses gives a block with few corners", () => {
  const rings = [0, 1, 2, 3, 4, 5].map((i) => box(i * 20, i % 2 ? 6 : 0, 20)), out = outlineOf(rings);
  assert.equal(out.length, 1);
  assert.ok(out[0].length <= 6, `${out[0].length} corners`);
});

test("stacked sections share a wall only up to the next floor, even when the upper section comes first", () => {
  const lower = [22, 0, 0, 0, 0, 0, "", "", 1, "w1", ...box(0, 0, 40).flat()];
  const upper = [124, 20, 0, 0, 0, 0, "", "", 1, "w1", ...box(0, 0, 40, 20).flat()];
  const { position, normal } = partGeometry([upper, lower], () => 0, () => 3).attributes;
  const heights = (direction) => Array.from({ length: position.count }, (_, i) => i)
    .filter((i) => normal.getZ(i) === direction).map((i) => position.getY(i)).sort((a, b) => a - b);
  assert.deepEqual(heights(1), [3, 3, 13, 13, 13, 13, 65, 65]);
  assert.deepEqual(heights(-1), [3, 3, 13, 13, 14, 14, 65, 65]);
});

test("raised roads and flat roofs store each corner once", () => {
  const road = deckGeometry([[8, 0, 0, 20, 200, 0, 20, 400, 40, 20]], "#666666", [""]);
  assert.equal(road.attributes.position.count, (road.index.count / 6) * 4);
  const ring = Array.from({ length: 12 }, (_, i) => [Math.round(60 * Math.cos(i * Math.PI / 6)), Math.round(60 * Math.sin(i * Math.PI / 6))]);
  const roof = partGeometry([[30, 0, 0, 0, 0, 4, "", "", 1, "w1", ...ring.flat()]], () => 0, () => 0), up = roof.attributes.normal;
  assert.equal(Array.from({ length: up.count }, (_, i) => up.getY(i)).filter((y) => y === 1).length, ring.length);
});

test("houses that another map adds stay apart where there is room, and are joined where there isn't", () => {
  // Four houses of 12 m, 2 m apart, a little north of the center.
  const M = 1 / 111320, house = (i) => ({ m: 4, ring: [[i * 14, 100], [i * 14 + 12, 100], [i * 14 + 12, 112], [i * 14, 112]].map(([x, y]) => [x * M, y * M]) });
  const built = (most, many = 4) => buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [] }, more: [0, 1, 2, 3, 4, 5].slice(0, many).map(house), most });
  const apart = built(4);
  assert.equal(apart.scene.buildings.length, 4);
  assert.deepEqual([apart.counts.drawn, apart.counts.recorded, apart.counts.guessed, apart.counts.joined], [4, 4, 0, undefined]);
  // One too many: the smallest is left out, and the others keep their shapes.
  const fewer = built(5, 6);
  assert.deepEqual([fewer.scene.buildings.length, fewer.counts.drawn, fewer.counts.joined], [5, 5, undefined]);
  const joined = built(3);
  assert.ok(joined.scene.buildings.length < 4, `${joined.scene.buildings.length}`);
  assert.equal(joined.counts.joined, 4);
});

test("a building keeps its number when the map is built again, so its walls don't change", () => {
  const house = (id, x, tags = {}) => ({ type: "way", id, tags: { building: "house", height: "8", ...tags }, geometry: [[0, 0], [0, 10], [10, 10], [10, 0], [0, 0]].map(([a, b]) => ({ lat: b / 111320, lon: (a + x) / 111320 })) });
  const built = (buildings, numbers) => buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings, parts: [], ground: [], numbers } }).scene, gable = { "roof:shape": "gabled" };
  const first = built([house(2, 40, gable), house(3, 80, gable)]), old = new Map(first.parts.map((p) => [p[9], p[8]]));
  const again = built([house(1, 0, gable), house(2, 40, gable), house(3, 80)], old), now = new Map(again.parts.map((p) => [p[9], p[8]]));
  assert.deepEqual([now.get("w2"), now.get("w3")], [old.get("w2"), old.get("w3")]);
  assert.equal(new Set(now.values()).size, 3);
  // A flat roof that someone recorded doesn't become a typical pitched one.
  assert.deepEqual([built([house(1, 0)]), built([house(1, 0, { "roof:shape": "flat" })])].map((s) => s.parts.length), [0, 1]);
});

test("a house from a city's own list keeps the roof that a laser measured, when there is room for every house", () => {
  const ring = [[0.001, 0.001], [0.0012, 0.001], [0.0012, 0.0011], [0.001, 0.0011]], more = [{ ring, m: 8, official: { eaves: 5, rise: 3, shape: 1, across: 0 } }, { ring: ring.map(([x, y]) => [x + 0.001, y]), m: 6 }];
  const { scene } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [] }, more, most: 100 });
  assert.equal(scene.buildings.length, 1);
  assert.equal(scene.parts.length, 1);
  assert.equal(scene.parts[0][9], 0);
});

test("a river that runs on into the sea ends at the coast, and one that crosses a spit is cut on both sides", () => {
  assert.deepEqual(ashore([0, 0, 10, 0, 20, 0], ([x]) => x < 13), [[0, 0, 10, 0, 13, 0]]);
  assert.deepEqual(ashore([20, 0, 8, 0, 0, 0], ([x]) => x > 4 && x < 13), [[13, 0, 8, 0, 5, 0]]);
  assert.deepEqual(ashore([0, 0, 5, 0], () => false), []);
});

test("a houseboat stays itself where small houses are joined into blocks", () => {
  // Twelve houses of 12 m and three smaller boats beside them, far more than the map may draw.
  const M = 1 / 111320, way = (id, x, y, w, d, building) => ({ type: "way", id, tags: { building }, geometry: [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([e, n]) => ({ lat: 52.37 + n * M, lon: 4.89 + (e * M) / Math.cos((52.37 * Math.PI) / 180) })) });
  const houses = Array.from({ length: 12 }, (_, i) => way(i + 1, (i % 6) * 14, 100 + Math.floor(i / 6) * 14, 12, 12, "house")), boats = [0, 1, 2].map((i) => way(50 + i, i * 20, 80, 16, 4, "houseboat"));
  const built = (buildings) => buildScene({ center: [52.37, 4.89], reach: 1000, kind: "city", map: { buildings, parts: [], ground: [] }, most: 8 }).scene.buildings, own = (list) => list.map((b) => b[0]).filter(Boolean);
  const all = built([...houses, ...boats]);
  assert.deepEqual(own(all).filter((id) => /^w5\d$/.test(id)).sort(), ["w50", "w51", "w52"]);
  assert.ok(all.filter((b) => b[0] === 0).every((b) => b.filter((_, i) => i > 1 && i % 2).every((y) => y > 180)), "a block reaches the boats");
  assert.ok(built(houses).some((b) => b[0] === 0));
});

test("a small block keeps four corners where a place asks for it, and is as before elsewhere", () => {
  const rings = [box(0, 0, 9, 8)], thin = [box(0, 0, 40, 7)], big = [0, 1, 2, 3].map((i) => box(i * 22, 0, 20));
  assert.ok(outlineOf(rings, undefined, true).every((r) => r.length >= 4));
  assert.equal(outlineOf(rings, undefined, true).length, 1);
  assert.ok(outlineOf(rings).every((r) => r.length < 4), "the plain rule cuts it to a triangle or nothing");
  assert.ok(outlineOf(thin, undefined, true)[0].length >= 4);
  assert.deepEqual(outlineOf(big, undefined, true), outlineOf(big));
});

test("an outline that nearly fills a rectangle becomes one of the same size, and a ragged one doesn't", () => {
  const nearly = [[0, 0], [40, 0], [40, 20], [30, 20], [30, 18], [0, 18]], ragged = [[0, 0], [40, 0], [40, 4], [4, 4], [4, 40], [0, 40]];
  const box = squared(nearly, 0.8);
  assert.equal(box.length, 4);
  assert.ok(Math.abs(area(box) - area(nearly)) < 1e-6);
  assert.equal(squared(ragged, 0.6), undefined);
  assert.ok(Math.abs(area(squared([...nearly].reverse(), 0.8)) + area(nearly)) < 1e-6, "it keeps the direction of its walls");
  const [b] = lighter([{ ring: nearly, height: 5 }], { stray: 2, least: 10, box: 0.8 });
  assert.ok(b.ring.length === 4 && b.ring.flat().every((v) => v % 2 === 0));
});
