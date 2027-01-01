import assert from "node:assert/strict";
import { test } from "node:test";
import { oldStone } from "../src/builder/cities/gb-glasgow.mjs";
import { paintStone, stonesOf } from "../src/builder/stone.mjs";

const CENTER = [55.86, -4.26], KX = 111320 * Math.cos((CENTER[0] * Math.PI) / 180), spot = (x, y) => [CENTER[0] + y / 111320, CENTER[1] + x / KX];
/** A tenement of 14 by 14 m whose southwest corner is at x and y meters. */
const house = (id, x, y, { size = 14, ...tags } = {}, official = { eaves: 14, rise: 3 }) => ({ id, tags: { building: "apartments", ...tags }, official: { ...official }, geometry: [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]].map(([a, b]) => { const [lat, lon] = spot(a, b); return { lat, lon }; }) });
const stones = (buildings, listed, known) => stonesOf(buildings, listed, CENTER, oldStone, ["blond", "red"], known);

test("a described building has its own stone, and passes it to the row it stands in", () => {
  const row = [house(1, 0, 0), house(2, 14, 0), house(3, 28, 0)], got = stones(row, [["red", true, [spot(7, -4)]], ["blond", true, [spot(200, 7)]]]);
  assert.deepEqual(row.map((b) => got.get(b)), ["red", "red", "red"]);
});

test("a tenement by itself follows the described ones close by, and a new block doesn't", () => {
  const old = house(1, 60, 0), flats = house(2, 100, 0, { "building:levels": "5" }), dated = house(3, 140, 0, { start_date: "1998" }), got = stones([old, flats, dated], [["red", true, [spot(30, 0)]]]);
  assert.equal(got.get(old), "red");
  assert.equal(got.has(flats) || got.has(dated), false);
});

test("a tenement whose stone nobody named only counts half", () => {
  const under = house(1, 0, 0), between = house(2, 60, 0), got = stones([under, between], [["blond", false, [spot(7, 7)]], ["red", true, [spot(100, 7)]]], { 1: "red" });
  assert.equal(got.get(under), "red");
  assert.equal(stones([house(3, 0, 0)], [["blond", false, [spot(7, 7)]]]).size, 1);
});

test("a photo wins over the guess", () => {
  const one = house(1, 60, 0), got = stones([one], [["red", true, [spot(30, 0)]]], { 1: "blond" });
  assert.equal(got.get(one), "blond");
});

test("walls get their stone and roofs get slate, but the map's own colors stay", () => {
  const plain = house(1, 0, 0), own = house(2, 14, 0, { "building:colour": "#123456" }), wing = { id: 100, tags: {} }, stone = new Map([[plain, "red"], [own, "red"]]);
  assert.equal(paintStone([plain, own], stone, { red: ["#a06252"] }, ["#575d63"], [wing]), 1);
  assert.deepEqual([plain.tags["building:colour"], plain.tags["roof:colour"], plain.official.walls, plain.official.color], ["#a06252", "#575d63", "#a06252", "#575d63"]);
  assert.equal(own.tags["building:colour"], "#123456");
  assert.equal(wing.tags["building:colour"], "#a06252");
});
