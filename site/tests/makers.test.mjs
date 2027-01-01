import assert from "node:assert/strict";
import test from "node:test";
import { makersOf, withParts } from "../src/lib/makers.ts";

const s = "us/seattle";
const works = {
  "us/seattle/buildings/w1": { name: "Space Needle", id: "w1", size: 104, by: "Ana" }, "us/seattle/buildings/w2": { name: "Smith Tower", id: "w2", size: 4, by: "ana" },
  "us/seattle/buildings/w3": { name: "Library", id: "w3", size: 5, by: "ben" }, "us/seattle/models/library": { name: "Central Library", id: "w3", size: 900, by: "cleo" },
  "us/seattle/buildings/w4": { name: "Only facts", id: "w4", size: 0, by: "ben" }, "us/seattle/bridges/b": { name: "A bridge", id: "b", size: 0, by: "ben" },
  "us/seattle-north/buildings/w9": { name: "Elsewhere", id: "w9", size: 9, by: "dan" }, "us/seattle/buildings/w5": { name: "Bad name", id: "w5", size: 9, by: "../x" },
};
const made = () => makersOf(s, { added: ["ana"], works });

test("whoever added the place comes first, then whoever made the most", () => {
  assert.deepEqual(made().people, [
    { user: "ana", did: { added: 1, buildings: 2 }, names: ["Space Needle", "Smith Tower"] },
    { user: "ben", did: { buildings: 2, bridges: 1 }, names: ["Library", "Only facts", "A bridge"] },
    { user: "cleo", did: { buildings: 1 }, names: ["Central Library"] },
  ]);
});
test("a building names whoever made the more detailed shape, and nobody for facts alone", () => {
  assert.deepEqual(made().shapes, { w1: "Ana", w2: "ana", w3: "cleo" });
});
test("who built a part of a city stands beside it, and is never credited for the whole city", () => {
  const of = (id) => makersOf(id, { added: id === s ? ["ana"] : [], works }), part = (id, name) => ({ id, name, names: { de: { name: `${name} de` } } });
  const both = withParts(of(s), [part("us/seattle-north", "North"), part("us/seattle-south", "South")], of);
  assert.deepEqual(both.parts, [{ id: "us/seattle-north", name: "North", names: { de: { name: "North de" } }, users: ["dan"] }], "a part that nobody is credited for is left out");
  assert.deepEqual([both.people, both.shapes], [made().people, made().shapes]);
  assert.equal(withParts(of(s), [], of).parts, undefined);
});
