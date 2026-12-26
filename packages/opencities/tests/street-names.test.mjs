import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { roadFactsOf } from "../src/engine/road-facts.ts";
import { namesNear, namesOn } from "../src/engine/street-names.ts";

const named = (...streets) => ({ roads: streets.map(([, ...road]) => road), road: (i) => ({ name: streets[i][0], drives: "left" }) });

const at = (name, x, weight = 40) => ({ name, x, z: 0, weight }), shown = (spots, distance = 1000, most = 9, seen) => namesNear(spots, 0, 0, distance, most, seen).map((s) => [s.name, s.x]);

test("a name stands on the longest straight stretch, and short or nameless streets have none", () => {
  const spots = namesOn(named(["Strand", 13, 0, 0, 40, 0, 440, 0], ["Short Street", 6, 0, 50, 100, 50], [undefined, 13, 0, 90, 800, 90]));
  assert.deepEqual(spots.map(({ name, x, z }) => [name, x, Math.abs(z)]), [["Strand", 120, 0]]);
});

test("the widest streets near the view come first, and no name fills the screen", () => {
  const spots = [at("Strand", 0), at("Strand", 100), at("Strand", 400), at("Strand", 800), at("Savoy Hill", 10, 12), at("Far Away", 9000, 90)];
  assert.deepEqual(shown(spots), [["Strand", 0], ["Strand", 400], ["Savoy Hill", 10]]);
  assert.equal(shown(spots, 1000, 1).length, 1);
});

test("a street out of view never takes the place of one that people can see", () => {
  const wide = Array.from({ length: 60 }, (_, i) => at(`Wide ${i}`, 300 + i, 90)), seen = (s) => Math.abs(s.x) < 200;
  assert.deepEqual(shown([...wide, at("Savoy Hill", 0, 16)], 1000, 48, seen), [["Savoy Hill", 0]]);
  assert.deepEqual(shown([at("Strand", -250), at("Strand", 0)], 1000, 48, seen), [["Strand", 0]], "also when it has the same name");
});

test("people find the Strand and Whitehall in London", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/gb/london/${f}`, import.meta.url))), names = new Set(namesOn(roadFactsOf(read("road-facts.json"), read("scene.json"))).map((s) => s.name));
  for (const name of ["Strand", "Whitehall", "The Mall"]) assert.ok(names.has(name), name);
});
