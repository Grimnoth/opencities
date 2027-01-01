import assert from "node:assert/strict";
import { test } from "node:test";
import { capital, placeLandmarks, withLandmarks } from "../src/builder/tour.mjs";
import { checkBuried, checkLandmarks } from "../src/check.mjs";

const five = ["w1", "w2", "r3", "w4", "n5"].map((id) => ({ id, name: `The ${id}` })), known = new Set(["w1", "w2", "r3", "w4", "n5", "w6"]);
const check = (l) => checkLandmarks(l, known);

test("A place lists one to five landmarks", () => {
  for (const n of [1, 2, 3, 4, 5]) assert.deepEqual(check(five.slice(0, n)), []);
  for (const bad of [undefined, [], [...five, { id: "w6", name: "Six" }]]) assert.match(check(bad)[0], /List its landmarks/);
});
test("A one-sided landmark can face the camera toward its facade", () => {
  const stops = (facing) => five.with(0, { ...five[0], facing });
  assert.deepEqual(check(stops(0)), []);
  for (const invalid of [-1, 360, "90", null]) assert.match(check(stops(invalid))[0], /facing/);
});
test("Each landmark is on the map, named, and listed once", () => {
  assert.match(check(five.with(0, { id: "w9", name: "Gone" }))[0], /can't be clicked/);
  assert.match(check(five.with(0, { id: "w2", name: "Twice" }))[0], /repeats w2/);
  assert.match(check(five.with(0, { id: "w1", name: "One", also: ["w2"] }))[0], /repeats w2/);
  assert.match(check(five.with(0, { id: "w1" }))[0], /needs a "name"/);
  assert.match(check(five.with(0, { id: "w1", name: "One", picture: "x" }))[0], /isn't a field/);
  assert.match(check(five.with(0, { id: "w1", name: "One", names: { xx: "One" } }))[0], /"xx"/);
  assert.deepEqual(check(five.with(0, { id: "w1", name: "One", also: ["w6"], names: { ja: "一" }, wikidata: "Q1" })), []);
});
test("Writing the list leaves the rest of place.json as it was", () => {
  const text = '{\n  "name": "X",\n  "view": { "at": [1, 2] },\n  "sources": [\n    { "name": "A [b] \\"c\\"" }\n  ]\n}\n', once = withLandmarks(text, five);
  assert.deepEqual(JSON.parse(once).landmarks, five);
  assert.equal(withLandmarks(once, five), once);
  const odd = five.with(0, { id: "w1", name: 'A ] "quoted" [ name' }), twice = withLandmarks(once, odd);
  assert.deepEqual(JSON.parse(twice).landmarks, odd);
  assert.equal(withLandmarks(twice, five), once);
});
test("A sight's own spot is published with it", () => {
  const [l] = placeLandmarks({ landmarks: [five[4]], center: [45, 7] }, { buildings: [], parts: [] }, { n5: { at: [45.1, 7.1] } });
  assert.deepEqual(l.at, [45.1, 7.1]);
});
test("A landmark that isn't a building brings its own blocks", () => {
  const block = { ends: [[1, 1], [1, 1.01]], width: 30, low: 40, high: 50 }, bridge = (shape) => five.with(0, { id: "w1", name: "Bridge", shape });
  assert.deepEqual(check(bridge([block])), []);
  for (const bad of [[], {}, [{ ...block, width: 0 }], [{ ...block, high: 30 }], [{ ...block, ends: [[1, 1], [1, 1]] }], [{ ...block, ends: [[1, 1]] }], [{ ...block, color: "red" }], [null]]) assert.match(check(bridge(bad))[0], /needs a "shape"/, JSON.stringify(bad));
});
test("A bridge's pin stands in the middle of its first block", () => {
  const [l] = placeLandmarks({ landmarks: [{ id: "w1", name: "Bridge", shape: [{ ends: [[45, 7], [45.02, 7.04]], width: 30, low: 40, high: 50 }] }], center: [45, 7] }, { buildings: [], parts: [] });
  assert.deepEqual(l.at, [45.01, 7.02]);
});

test("a landmark's name starts with a capital in every language", () => {
  assert.equal(capital("tour Eiffel", "fr"), "Tour Eiffel");
  assert.equal(capital("istiklal", "tr"), "İstiklal");
  assert.equal(capital("برج إيفل", "ar"), "برج إيفل");
  assert.equal(capital(undefined, "vi"), undefined);
});
test("A landmark whose shape lies under the ground is named, with how much to add", () => {
  // A hill that is 700 m over the map's zero everywhere.
  const hills = { half: 1000, across: 2, steps: [7000, 0, 0, 0] }, block = { ends: [[45, 7], [45.0002, 7]], width: 16, low: 0, high: 20 }, stop = (...shape) => [{ id: "n1", name: "Bank", shape }];
  const [found, ...more] = checkBuried(stop(block), [45, 7], hills);
  assert.match(found, /Bank \(n1\) is 680 m under the ground.* 700\.0 m above it/); assert.equal(more.length, 0);
  assert.deepEqual(checkBuried(stop({ ...block, low: 700, high: 720 }), [45, 7], hills), []);
  assert.deepEqual(checkBuried(stop(block, { ...block, low: 700, high: 720 }), [45, 7], hills), [], "one block that shows is enough");
  assert.deepEqual(checkBuried(stop(block), [45, 7], undefined), [], "a flat map has its street at zero");
  assert.deepEqual(check(five.with(0, { id: "w1", name: "High town", shape: [{ ...block, low: 1500, high: 1530 }] })), [], "a town can lie far over the lowest ground of its map");
});
