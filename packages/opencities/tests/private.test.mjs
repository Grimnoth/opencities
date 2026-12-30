import assert from "node:assert/strict";
import { test } from "node:test";
import { buildScene, hidePrivate, keepShaped } from "../src/builder/scene.mjs";
import { checkPrivate } from "../src/check.mjs";

const box = (x, y, w) => [[0, 0], [w, 0], [w, w], [0, w], [0, 0]].map(([a, b]) => ({ lon: x + a, lat: y + b }));
const tags = { building: "house", height: "8", name: "Example Home", "name:en": "Example Home", "addr:street": "Main Street", "addr:housenumber": "1", "contact:phone": "1", website: "https://example.com", wikidata: "Q1" };

test("a private home keeps its building and height, and loses its name, address and contacts", () => {
  const map = { buildings: [{ type: "way", id: 1, tags: { ...tags }, geometry: box(0, 0, 0.0002) }, { type: "way", id: 2, tags: { ...tags }, geometry: box(0.001, 0, 0.0002) }], parts: [], ground: [], trees: [] };
  hidePrivate(map, ["w1"]);
  const { building, height, ...rest } = map.buildings[0].tags;
  assert.deepEqual([building, height], ["house", "8"]);
  assert.ok(!Object.keys(rest).some((k) => k in tags));
  assert.deepEqual(map.buildings[1].tags, tags);
  const { facts, scene } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map });
  assert.equal(facts.w1?.name, undefined);
  assert.equal(facts.w2.name, "Example Home");
  assert.ok(scene.buildings.some((b) => b[0] === "w1"));
});

test("the check names a private home whose details came back, and never repeats them", () => {
  const seen = { facts: { w1: { name: "Example Home" }, w2: { name: "Town Hall" } }, about: { w1: { address: "1 Main Street" } }, shops: [{ id: "w1" }] };
  assert.equal(checkPrivate(["w1"], seen).length, 3);
  assert.ok(checkPrivate(["w1"], seen).every((m) => m.includes("w1") && !/Example|Main Street/.test(m)));
  assert.deepEqual(checkPrivate(["w3"], seen), []);
  assert.equal(checkPrivate(["w3"], { landmarks: [{ id: "w3" }] }).length, 1);
  for (const wrong of ["w1", [], ["Example Home"], [1]]) assert.equal(checkPrivate(wrong).length, 1);
  assert.equal(checkPrivate(["w3", "w3"]).length, 1);
});

test("a private home stays itself on a crowded map, as it did with its name", () => {
  for (const count of [30, 200]) {
    const plain = Array.from({ length: count }, (_, i) => ({ type: "way", id: i + 10, tags: { building: "yes" }, geometry: box(0.0005 * (i % 15) - 0.003, 0.0005 * Math.floor(i / 15) - 0.003, 0.0003) }));
    const map = { buildings: [{ type: "way", id: 1, tags: { ...tags }, geometry: box(0.0065, 0.0065, 0.00008) }, ...plain], parts: [], ground: [], trees: [] };
    hidePrivate(map, ["w1"]);
    const { scene } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map, most: 20 });
    assert.ok(scene.buildings.some((b) => b[0] === "w1"), `${count} others`);
  }
});

test("broken files are left to their own checks", () => {
  for (const wrong of [null, 5, "no", [null], {}]) assert.deepEqual(checkPrivate(["w1"], { facts: wrong, about: wrong, shops: wrong, landmarks: wrong }), []);
  assert.equal(checkPrivate(["w1"], { facts: { w1: { website: "x", wikidata: "Q1" } }, about: { w1: { website: "x" } } }).length, 3);
});

test("a building that someone shaped stays itself on a crowded map", () => {
  const plain = Array.from({ length: 200 }, (_, i) => ({ type: "way", id: i + 10, tags: { building: "yes" }, geometry: box(0.0005 * (i % 15) - 0.003, 0.0005 * Math.floor(i / 15) - 0.003, 0.0003) }));
  const small = { type: "way", id: 1, tags: { building: "yes" }, geometry: box(0.0065, 0.0065, 0.00008) }, ids = (shaped) => {
    const map = { buildings: [small, ...plain].map((b) => ({ ...b, tags: { ...b.tags } })), parts: [], ground: [], trees: [] };
    keepShaped(map, shaped);
    return buildScene({ center: [0, 0], reach: 1000, kind: "city", map, most: 20 }).scene.buildings.map((b) => b[0]);
  };
  assert.ok(ids(["w1"]).includes("w1"));
  assert.ok(!ids([]).includes("w1"));
});

test("a building that someone shaped also stays when a city's own houses bring its map just over the limit", () => {
  const plain = Array.from({ length: 19 }, (_, i) => ({ type: "way", id: i + 10, tags: { building: "yes" }, geometry: box(0.0008 * (i % 5) - 0.003, 0.0008 * Math.floor(i / 5) - 0.003, 0.0003) }));
  const small = { type: "way", id: 1, tags: { building: "yes" }, geometry: box(0.005, 0.005, 0.00008) }, more = [{ ring: box(0.004, 0, 0.0003).map(({ lon, lat }) => [lon, lat]) }], ids = (shaped) => {
    const map = { buildings: [small, ...plain].map((b) => ({ ...b, tags: { ...b.tags } })), parts: [], ground: [], trees: [] };
    keepShaped(map, shaped);
    return buildScene({ center: [0, 0], reach: 1000, kind: "city", map, most: 20, more }).scene.buildings.map((b) => b[0]);
  };
  assert.ok(ids(["w1"]).includes("w1"));
  assert.ok(!ids([]).includes("w1"));
});
