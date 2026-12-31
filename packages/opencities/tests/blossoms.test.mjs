import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkBlossoms } from "../src/check.mjs";
import { shapeOf } from "../src/builder/plants.mjs";
import { dayOf, grovesOf, inSeason, middleOf, momentsOf, NONE, noticed, thickest } from "../src/engine/season.ts";
import { CHERRY, KANZAN, RED, ROUND } from "../src/engine/tree-shapes.mjs";

const spring = { from: "03-22", to: "04-14" }, winter = { from: "11-20", to: "01-24" };

test("a season lasts from its first day through its last one, also over New Year, and a place without dates has none", () => {
  assert.deepEqual(["03-21", "03-22", "04-01", "04-14", "04-15", "12-26"].map((day) => inSeason(spring, day)), [false, true, true, true, false, false]);
  assert.deepEqual(["12-31", "01-05", "06-01"].map((day) => inSeason(winter, day)), [true, true, false]);
  assert.equal(inSeason(undefined, "04-01"), false);
  assert.equal(dayOf(new Date(2027, 2, 5)), "03-05");
});

test("with no time of the year picked nothing seasonal is out, also in a season over New Year", () => {
  assert.deepEqual([spring, winter, { from: "01-01", to: "12-31" }].map((s) => inSeason(s, NONE)), [false, false, false]);
});

test("picking a season goes to a day in the middle of it", () => {
  assert.equal(middleOf(spring), "04-02");
  for (const s of [spring, winter, { from: "02-01", to: "04-30" }, { from: "12-31", to: "01-01" }, { from: "05-05", to: "05-05" }]) assert.ok(inSeason(s, middleOf(s)), middleOf(s));
});

test("a place lists what is on now first, and then what comes next", () => {
  const place = { blossoms: spring, merry: winter }, order = (day) => momentsOf(place, day).map((m) => m.kind).join();
  assert.deepEqual(["12-26", "02-01", "04-01", "06-01"].map(order), ["christmas,cherry", "cherry,christmas", "cherry,christmas", "christmas,cherry"]);
  for (const tree of ["jacaranda", "ipe"]) assert.deepEqual(momentsOf({ blossoms: { ...spring, tree } }).map((m) => m.kind), [tree]);
  assert.deepEqual(momentsOf({}), []);
});

test("the badge needs enough flowering trees close enough to notice", () => {
  const rows = [], tree = (x, z, shape) => rows.push(x * 2, -z * 2, shape * 1000 + 80);
  for (let i = 0; i < 20; i++) tree(100 + i, 40, CHERRY);
  tree(100, 40, ROUND); tree(900, 40, KANZAN);
  const groves = grovesOf(rows, (s) => s === CHERRY || s === KANZAN);
  assert.deepEqual(groves.map((g) => g.count), [20, 1]);
  assert.ok(Math.abs(groves[0].x - 109.5) < 0.1 && groves[0].z === 40);
  assert.deepEqual([200, 300, 900].map((far) => noticed([{ count: 20, far }])), [true, true, false]);
  assert.equal(noticed([{ count: 1, far: 5 }]) && !noticed([{ count: 1, far: 200 }]), true);
  assert.equal(noticed([]), false);
});

test("the dates of a place need two real days, a source and the day someone looked", () => {
  const good = { from: "03-22", to: "04-14", source: "https://www.nps.gov/cherry", checked: "2026-12-26" };
  assert.deepEqual(checkBlossoms(good), []);
  for (const from of ["3-22", "02-31", "13-01", undefined, 322]) assert.match(checkBlossoms({ ...good, from }).join(), /needs "from"/, `${from}`);
  assert.match(checkBlossoms({ ...good, source: "a book" }).join(), /source of "blossoms"/);
  assert.match(checkBlossoms({ ...good, checked: undefined }).join(), /"blossoms" needs a "checked" date/);
});

test("flowering cherries are drawn as cherries, and wild ones and plums aren't", () => {
  for (const name of ["Flowering cherry", "Prunus x yedoensis", "Prunus yedoensis - Yoshino cherry", "Prunus 'Snow Goose'", "Prunus serrulata 'Snowgoose'", "Prunus subhirtella var. autumnalis"]) assert.equal(shapeOf(name), CHERRY, name);
  for (const name of ["Prunus serrulata 'Kwanzan'", "Prunus 'Kanzan'", "Prunus 'Okame'"]) assert.equal(shapeOf(name), KANZAN, name);
  for (const name of ["Prunus", "Prunus serotina", "Prunus virginiana", "Prunus avium"]) assert.equal(shapeOf(name), ROUND, name);
  assert.equal(shapeOf("Prunus cerasifera 'Thundercloud'"), RED);
});

test("no two of Washington's trees stand on the same spot", () => {
  const bytes = readFileSync(new URL("../../../places/us/washington/trees.bin", import.meta.url)), all = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), spots = new Set();
  for (let i = 0; i < all.length; i += 3) spots.add(`${all[i]},${all[i + 1]}`);
  assert.equal(all.length / 3 - spots.size, 0);
});

test("the map goes to the grove with the most flowering trees around it, not to the largest one alone", () => {
  const groves = [{ x: 0, z: 0, count: 30 }, { x: 2000, z: 0, count: 20 }, { x: 2100, z: 0, count: 25 }, { x: 2000, z: 5000, count: 1 }];
  assert.equal(thickest(groves).x, 2000);
  assert.equal(thickest([]), null);
});
