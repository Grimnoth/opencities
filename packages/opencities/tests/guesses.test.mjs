import assert from "node:assert/strict";
import { test } from "node:test";
import { credited, guessesFor, shapesOver, recounted } from "../src/builder/guesses.mjs";
import { buildScene, HIGHEST, nearbyHeight, varied } from "../src/builder/scene.mjs";

const at = (x, height, more) => ({ c: [x, 0], size: 1000, height, ...more });

test("a guess is the fourth lowest of the nine nearest buildings of its size", () => {
  const guess = nearbyHeight([10, 12, 14, 16, 30, 60, 90, 120, 150].map((h, i) => at(i * 20, h)));
  assert.equal(guess({ c: [0, 0], size: 1000 }), 16);
  // Far away, or of another size, they say nothing.
  assert.equal(guess({ c: [5000, 0], size: 1000 }), null);
  assert.equal(guess({ c: [0, 0], size: 100 }), null);
});

test("only the nine nearest count, and three are too few", () => {
  const towers = Array.from({ length: 40 }, (_, i) => at(500 + i, 100)), low = Array.from({ length: 9 }, (_, i) => at(i * 10, 12));
  assert.equal(nearbyHeight([...towers, ...low])({ c: [0, 0], size: 1000 }), 12);
  assert.equal(nearbyHeight(low.slice(0, 3))({ c: [0, 0], size: 1000 }), null);
});

test("flats say nothing about other buildings", () => {
  const guess = nearbyHeight(Array.from({ length: 9 }, (_, i) => at(i, 50, { flats: true })));
  assert.equal(guess({ c: [0, 0], size: 1000 }), null);
  assert.equal(guess({ c: [0, 0], size: 1000, flats: true }), 50);
});

// Squares of 32 m, 40 m apart, in a row to the east of 0, 0.
const M = 1 / 111320, square = (i) => [[0, 0], [32, 0], [32, 32], [0, 32], [0, 0]].map(([x, y]) => ({ lat: y * M, lon: (x + i * 40) * M })), way = (id, i, tags = {}) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: square(i) });

test("a new map guesses from the neighbors, and never above the limit", () => {
  const map = (h) => ({ buildings: [...Array.from({ length: 9 }, (_, i) => way(100 + i, i, { height: String(h) })), way(7, 9)], parts: [], ground: [], coast: [] });
  const heightIn = (h) => buildScene({ center: [0, 0], reach: 1000, kind: "city", map: map(h) }).scene.buildings.find((b) => b[0] === "w7")[1] / 2;
  assert.ok(Math.abs(heightIn(10) - varied(10, 7)) <= 0.25);
  assert.ok(Math.abs(heightIn(80) - varied(HIGHEST, 7)) <= 0.25);
});

test("a finished map changes only what nobody recorded", () => {
  const row = (id, i, high) => [`w${id}`, Math.round(high * 2), ...square(i).flatMap(({ lat, lon }) => [Math.round(lon / M * 2), Math.round(lat / M * 2)])];
  const part = (id, group, high) => [Math.round(varied(high, id) * 2), 0, 0, 0, 0, 3, "#cfc3ac", "", group, `w${id}`, ...row(id, 9, high).slice(2)];
  const told = Array.from({ length: 9 }, (_, i) => way(100 + i, i, { height: "10" })), old = Array.from({ length: 30 }, (_, i) => way(200 + i, 10 + i));
  const scene = { buildings: [...told.map((b, i) => row(b.id, i, 10)), ...old.map((b, i) => row(b.id, 10 + i, varied(52, b.id))), row(300, 9, varied(52, 300)), row(301, 9, 33), row(302, 9, 44), [0, 20, 0, 0, 10, 0, 10, 10]], parts: [part(400, 1, 52), part(401, 2, 33), part(402, 3, 52), part(402, 3, 52)] };
  const { heights, parts } = guessesFor(scene, [...told, ...old, way(301, 9), way(302, 9)], { center: [0, 0], code: "xx", known: (id) => id === "w302" });
  for (let i = 0; i < 9; i++) assert.ok(!heights.has(i));
  assert.ok(Math.abs(heights.get(9) - varied(10, 200)) < 0.01);
  // Newer than the list of buildings, and as tall as the other guesses: guessed again. One that a script set to another height stays, and so does one that the site records.
  assert.ok(Math.abs(heights.get(39) - varied(10, 300)) < 0.01);
  assert.ok(!heights.has(40) && !heights.has(41) && !heights.has(42));
  // A school or a church has a color of its own, so it is a part. One in several sections was measured.
  assert.deepEqual([...parts.keys()], [0]);
  assert.ok(Math.abs(parts.get(0) - varied(10, 400)) < 0.01);
});

test("where a satellite looked, its heights replace the guesses, also for blocks without a map id", () => {
  const row = (id, i, high) => [id ? `w${id}` : 0, Math.round(high * 2), ...square(i).flatMap(({ lat, lon }) => [Math.round(lon / M * 2), Math.round(lat / M * 2)])];
  const old = Array.from({ length: 60 }, (_, i) => way(200 + i, i)), scene = { buildings: [...old.map((b, i) => row(b.id, i, varied(52, b.id))), row(0, 60, 8), row(0, 61, 8), row(300, 62, 33)] };
  // Nothing stood at the last block's spot in the satellite's year.
  const tops = (ring) => (ring[0][0] / M > 61 * 40 - 4 ? null : 12), mapped = old.map((b, i) => (i ? { ...b, tags: { ...b.tags, height: "12" }, middle: "rough" } : b));
  const { heights, seen, named, guessed } = guessesFor(scene, mapped, { center: [0, 0], code: "xx", tops });
  assert.equal(heights.get(1), 12);
  assert.equal(heights.get(60), 12);
  assert.ok(!heights.has(61) && !heights.has(62));
  assert.deepEqual([seen, named], [60, 59]);
  // Over a house under a raised road the satellite saw the road, so its height is no record either.
  assert.ok(guessed.has("w201") && !guessed.has("w300"));
});

test("place.json keeps its layout when heights come from the satellite", () => {
  const text = '{\n  "center": [1, 2],\n  "counts": {\n    "recorded": 5,\n    "guessed": 10\n  },\n  "sources": [\n    {\n      "url": "https://a.example"\n    }\n  ],\n  "private": ["w1", "w2"]\n}\n', source = { name: "Satellite", url: "https://b.example" };
  const now = credited(recounted(text, 8), source), place = JSON.parse(now);
  assert.deepEqual(place.counts, { recorded: 13, guessed: 2 });
  assert.deepEqual(place.sources.map((q) => q.url), ["https://a.example", "https://b.example"]);
  assert.ok(now.includes('"private": ["w1", "w2"]'));
  assert.equal(credited(now, source), now);
  assert.equal(JSON.parse(recounted(text, 50)).counts.guessed, 0);
});

test("a block hidden in a drawn shape or a 3D model keeps its height, and one that stands out of it doesn't", () => {
  const spot = (x, y) => ({ lat: y * M, lon: x * M }), square = (x) => [spot(x, 0), spot(x + 20, 0), spot(x + 20, 20), spot(x, 20)], flat = (x) => square(x).flatMap(({ lat, lon }) => [Math.round(lon / M * 2), Math.round(lat / M * 2)]);
  const buildings = [{ id: "w1", sections: [{ outline: square(0).map((q) => [q.lat, q.lon]), top: 30 }] }];
  // One triangle, 25 m up, over the block that starts at 100 m.
  const models = [{ at: [0, 100 * M], corners: [-100, 250, -100, 600, 0, 0, -600, 0, 600], faces: [["#cccccc", "stone", 0, 1, 2]] }];
  const over = shapesOver([0, 0], { buildings, models }), scene = { buildings: [[0, 16, ...flat(0)], [0, 70, ...flat(0)], [0, 16, ...flat(100)], [0, 16, ...flat(300)]] };
  const { heights } = guessesFor(scene, [], { center: [0, 0], code: "xx", tops: () => 28, over });
  assert.deepEqual([...heights.keys()], [1, 3]);
});
