import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { byLand, frontOf as bostonFront } from "../src/builder/cities/us-boston.mjs";
import { frontOf } from "../src/builder/cities/us-new-york.mjs";
import { doubtful, matchRecords, outlinesOf } from "../src/builder/years.mjs";
import { mappedYears, recordsOf } from "../src/builder/years-file.mjs";
import { checkYears } from "../src/houses.mjs";

const square = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

test("a building takes the year of the record it stands in", () => {
  const outlines = new Map([["w1", [square(0, 0, 20)]], ["w2", [square(100, 0, 20)]], ["w3", [square(500, 0, 20)]]]);
  // The first record is a little beside the house, as two maps always are. The second is a whole plot of land.
  assert.deepEqual([...matchRecords(outlines, [{ year: 1884, ring: square(3, -2, 20) }, { year: 1902, ring: square(80, -40, 90) }])], [["w1", 1884], ["w2", 1902]]);
});

test("one outline over several houses has a year only if they are about as old", () => {
  const one = new Map([["w1", [square(0, 0, 40, 20)]]]), two = (a, b) => [{ year: a, ring: square(0, 0, 20) }, { year: b, ring: square(20, 0, 20) }];
  assert.equal(matchRecords(one, two(1884, 1886)).size, 1);
  assert.equal(matchRecords(one, two(1884, 1960)).size, 0);
});

test("a building in several sections is looked at as a whole, and one without a map id is left out", () => {
  const all = outlinesOf({ buildings: [[0, 10, 0, 0, 9, 0, 9, 9], ["w1", 10, 0, 0, 9, 0, 9, 9]], parts: [[9, 0, 0, 0, 0, 0, "", "", 4, "w2", 0, 0, 9, 0, 9, 9], [9, 0, 0, 0, 0, 0, "", "", 4, "w2", 9, 0, 18, 0, 18, 9]] });
  assert.deepEqual([...all].map(([id, r]) => [id, r.length]), [["w1", 1], ["w2", 2]]);
});

test("a year that the map contradicts is left out, and so is a famous building that nothing confirms", () => {
  const years = new Map([["w1", 2008], ["w2", 1930], ["w3", 1900], ["w4", 1900]]);
  assert.deepEqual(doubtful(years, { w1: { year: "1902" }, w2: { year: "1931", wikidata: "Q1" }, w3: { wikidata: "Q2" } }), ["w1", "w3"]);
});

test("New York's words for a row house become a front", () => {
  assert.deepEqual([["Row House", "Brownstone"], ["Row House", "Philadelphia Brick"], ["Town House", "Buff Brick"], ["Row House with Commercial", "Rusticated Limestone"], ["Row House", "Not determined"], ["Model Tenement", "Brick"]].map(([a, b]) => frontOf(a, b)), ["brownstone", "brick", "pale-brick", "limestone", "row", "other"]);
});

test("the check refuses anything but years and fronts in a years.json", () => {
  const from = [{ source: "City", license: "CC0", url: "https://example.org/list", years: { 1884: ["w1"] } }], good = { read: "2026-12-31", from, fronts: { brick: ["w1"] } };
  assert.deepEqual(checkYears(good), []);
  for (const [bad, words] of [[{ ...good, owners: {} }, /owner/], [{ ...good, from: [] }, /from/], [{ ...good, from: [{ ...from[0], url: "x" }] }, /url/], [{ ...good, from: [{ ...from[0], years: { 84: ["w1"] } }] }, /year/], [{ ...good, from: [from[0], from[0]] }, /twice/]]) assert.match(checkYears(bad).join("\n"), words);
});

test("a year on the map counts only if it is a real one", () => {
  const facts = { w1: { year: "1884" }, w2: { year: "1884-05" }, w3: { year: "1884-05-01" }, w4: { year: "1945-12-31" }, w5: { year: "1880..1890" }, w6: { year: "C19" }, w7: { year: "2031" }, w8: {} };
  assert.deepEqual([...mappedYears(facts, 2026)], [["w1", { year: 1884 }], ["w2", { year: 1884 }], ["w3", { year: 1884 }]]);
});

test("a round year that far too many buildings have is rough, or says nothing", () => {
  const facts = {}, add = (year, n) => { for (let i = 0; i < n; i++) facts[`w${year}${i}`] = { year: `${year}` }; };
  for (let y = 1896; y <= 1914; y++) add(y, 10);
  add(1900, 50); add(1650, 60);
  const years = mappedYears(facts, 2026);
  assert.deepEqual([years.get("w19000"), years.get("w19010"), years.has("w16500")], [{ year: 1900, about: true }, { year: 1901 }, false]);
});

test("a city's record comes before the map's year", () => {
  const folder = mkdtempSync(join(tmpdir(), "years-")), facts = { w1: { year: "1890" }, w2: { year: "1891" } };
  assert.equal(recordsOf(folder, {}), undefined);
  writeFileSync(join(folder, "years.json"), JSON.stringify({ read: "2026-12-31", from: [{ source: "City", license: "CC0", url: "https://example.org/list", years: { 1884: ["w1"] } }] }));
  const { years } = recordsOf(folder, facts);
  assert.deepEqual([years.get("w1").year, years.get("w1").by, years.get("w2")], [1884, "City", { year: 1891 }]);
  rmSync(folder, { recursive: true });
});

test("Boston's assessors: unknown years are left out, and flats that disagree give none", () => {
  const row = { type: "RM - Row Middle", outside: "B - Brick/Stone" }, of = (...years) => byLand(years.map((year) => ({ land: "1", year, ...row }))).get("1");
  assert.deepEqual(of("1890"), { year: 1890, front: "brick" });
  for (const y of ["1899", "1900", "1999", null]) assert.equal(of(y).year, 0);
  assert.equal(of("1890", "1900").year, 1890);
  assert.equal(of("1890", "1920").year, 0);
  assert.equal(bostonFront("RE - Row End", "M - Vinyl"), "wood");
  assert.equal(bostonFront("111 - APT 4-6 UNITS", "01 - Brick"), "flats");
  assert.equal(bostonFront("NoBld", ""), undefined);
  assert.equal(bostonFront("MR - Mid Rise", "B - Brick/Stone"), "other");
});
