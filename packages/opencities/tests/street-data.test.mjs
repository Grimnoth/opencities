import assert from "node:assert/strict";
import { test } from "node:test";
import { liftedFrom, shopsFrom } from "../src/builder/street.mjs";
import { checkStreet } from "../src/check.mjs";

test("street paths need four lists of valid shapes and any sett counts must fit their lists", () => {
  const check = (paths) => checkStreet({ source: "OpenStreetMap", read: "2026-12-28", shops: [], paths }, { center: [49, 1], reach: 1000 });
  const paths = { walk: [[4.5, 0, 0, 20, 0]], plazas: [[0, 0, 0, 10, 10, 0]], cycles: [[2.2, 0, -4, 20, -4]], blue: [] };
  assert.deepEqual(check(), []);
  assert.deepEqual(check(paths), []);
  assert.deepEqual(check({ ...paths, setts: [1, 0] }), []);
  for (const key of Object.keys(paths)) assert.match(check({ ...paths, [key]: undefined })[0], /paths/);
  for (const bad of [{ walk: [[0, 0, 0, 20, 0]] }, { plazas: [[0, 0, 0, 10]] }, { blue: [[2, 0, 0, 10, 0, 8]] }, { cycles: [[2, 0.5, 0, 20, 0]] }, { walk: [[4, 0, 0, 9000, 0]] }]) {
    assert.match(check({ ...paths, ...bad })[0], /paths/);
  }
  for (const setts of [null, [1], [1, 0, 0], [0.5, 0], [0, -1], [2, 0], [0, 2]]) assert.match(check({ ...paths, setts })[0], /setts/);
});

test("only buildings that really stand above the street are raised", () => {
  const b = (id, tags) => ({ type: "way", id, tags: { building: "yes", ...tags } });
  const { raised, buried } = liftedFrom([b(1, { layer: "1", building: "government" }), b(2, { layer: "3", building: "train_station" }), b(3, { building: "bridge" }), b(4, { min_height: "6" }), b(5, { "building:min_level": "2" }), b(6, { min_height: "1" }), b(7, { location: "underground" })]);
  assert.deepEqual(raised, { w2: 0, w3: "bridge", w4: 6, w5: 6.8 });
  assert.deepEqual(buried, ["w7"]);
});

test("shops keep what the map says and drop what is gone", () => {
  const at = { lat: 41.88, lon: -87.63 }, shops = shopsFrom([
    { type: "node", id: 1, ...at, tags: { name: "A", amenity: "cafe", website: "example.com", opening_hours: "24/7" } }, { type: "way", id: 2, center: at, tags: { name: "A", shop: "coffee" } },
    { type: "node", id: 3, ...at, tags: { name: "B", shop: "vacant" } }, { type: "node", id: 4, ...at, tags: { name: "C", "disused:shop": "yes", shop: "shoes" } }, { type: "node", id: 5, ...at, tags: { name: "D", shop: "books", website: "https://www.yelp.com/d" } },
  ]);
  assert.deepEqual(shops.map((s) => [s.id, s.kind, s.website]), [["n1", "cafe", "https://example.com/"], ["n5", "books", undefined]]);
});

test("shops use either usable name and keep a separate sign name only when needed", () => {
  const node = (id, tags) => ({ type: "node", id, lat: 1, lon: 1, tags: { shop: "books", ...tags } });
  const shops = shopsFrom([
    node(1, { name: " Local books ", "name:en": " English books " }),
    node(2, { name: "Local tea", "name:en": " " }),
    node(3, { "name:en": "English tea" }),
    node(4, { name: "Same name", "name:en": "Same name" }),
    node(5, { name: "Local cafe, shop@example.com", "name:en": "English cafe" }),
    node(6, { name: "shop@example.com" }),
    node(7, { name: "Local bakery", "name:en": "shop@example.com" }),
  ]);
  assert.deepEqual(shops.map(({ id, name, signName }) => [id, name, signName]), [
    ["n1", "English books", "Local books"],
    ["n2", "Local tea", undefined],
    ["n3", "English tea", undefined],
    ["n4", "Same name", undefined],
    ["n5", "English cafe", "Local cafe"],
    ["n7", "Local bakery", undefined],
  ]);
  const file = { source: "OpenStreetMap", read: "2026-12-30", shops }, place = { center: [1, 1], reach: 1000 };
  assert.deepEqual(checkStreet(file, place), []);
  assert.match(checkStreet({ ...file, shops: [{ ...shops[0], signName: " " }] }, place)[0], /valid storefront name/);
  const bad = checkStreet({ ...file, shops: [{ ...shops[0], signName: "Local books shop@example.com" }] }, place);
  assert.match(bad[0], /storefront name holds a phone number or an email address/);
  assert.doesNotMatch(bad[0], /shop@example\.com/);
});

