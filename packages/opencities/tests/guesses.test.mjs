import assert from "node:assert/strict";
import { test } from "node:test";
import { guessesFor } from "../src/builder/guesses.mjs";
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
