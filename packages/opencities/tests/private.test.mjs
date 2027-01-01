import assert from "node:assert/strict";
import { test } from "node:test";
import { buildScene, hidePrivate, keepShaped } from "../src/builder/scene.mjs";
import { fromMap } from "../src/builder/about.mjs";
import { shopsFrom } from "../src/builder/street.mjs";
import { checkAbout, checkPrivate, checkStreet } from "../src/check.mjs";
import { houseNumber, nameOnly, namesToRead } from "../src/private.mjs";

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

test("a phone number where the house number belongs is left out, in every alphabet", () => {
  for (const v of ["07701234567", "+971 50 123 4567", "04-1234567", "075-123-4567", "۰۹۱۲۳۴۵۶۷۸۹", "०९८७६५४३२१", "me@example.com"]) assert.equal(houseNumber(v), undefined, v);
  for (const v of ["10", "10-14", "10001-1234", "1001, 1003, 1005", "05-123 1002", "12/3", "99-01 23", "۱۲", undefined]) assert.equal(houseNumber(v), v);
  const at = { "addr:street": "Main Street", "addr:housenumber": "۰۹۱۲۳۴۵۶۷۸۹" };
  assert.equal(shopsFrom([{ type: "node", id: 1, lat: 1, lon: 1, tags: { name: "Cafe", shop: "tea", ...at } }])[0].address, "Main Street");
  assert.equal(fromMap({ building: "yes", ...at }).address, undefined);
});
test("a name loses its phone number and email address, and a shop without a name is left out", () => {
  assert.equal(nameOnly("Example Jewellers 051 1234567"), "Example Jewellers");
  assert.equal(nameOnly("shop@example.com Drogaria"), "Drogaria");
  assert.equal(nameOnly("Lav@sciuga 24"), "Lav@sciuga 24");
  assert.deepEqual(shopsFrom([{ type: "node", id: 1, lat: 1, lon: 1, tags: { name: "shop@example.com", shop: "tea" } }]), []);
});
test("the check names a phone number's place and never the number", () => {
  const file = { source: "OpenStreetMap contributors", read: "2026-12-30", timeZone: "Asia/Tehran", raised: {}, buried: [], shops: [{ id: "n1", name: "Cafe", kind: "cafe", at: [1, 1], address: "09121234567 Main Street" }] };
  const bad = checkStreet(file, { center: [1, 1], reach: 1000 });
  assert.equal(bad.length, 1);
  assert.match(bad[0], /^n1: its address holds a phone number/);
  assert.doesNotMatch(bad[0], /\d{4}/);
  assert.match(checkAbout({ license: "ODbL", read: "2026-12-30", buildings: { w1: { address: "09121234567 Main Street" } } })[0], /^w1: its address holds a phone number/);
});

test("the names to read are new ones on homes and shops, without chains and well-known buildings", () => {
  const facts = { w1: { name: "Example Home", use: "detached" }, w2: { name: "Example House", use: "house", wikidata: "Q1" }, w3: { name: "Example School", use: "school" }, w4: { name: "Old Cottage" }, w5: { height: 9 }, w6: { name: "Chain", use: "yes" } };
  const shops = [{ id: "n1", name: "Example's home", kind: "bakery" }, { id: "n2", name: "Chain", kind: "cafe" }, { id: "n3", name: "Old Shop", kind: "gift" }];
  const before = { facts: { w4: { name: "Old Cottage" } }, shops: [{ id: "n3", name: "Older Shop" }] };
  assert.deepEqual(namesToRead({ facts, shops }, before), { homes: [{ id: "w1", kind: "detached", name: "Example Home" }], shops: [{ id: "n1", kind: "bakery", name: "Example's home" }, { id: "n3", kind: "gift", name: "Old Shop" }] });
  assert.deepEqual(namesToRead({}), { homes: [], shops: [] });
});

test("new storefront names are listed for privacy review even when the English names are unchanged", () => {
  const old = { id: "n1", kind: "bakery", name: "Example Bakery" }, shop = { ...old, signName: "Local Bakery" };
  assert.deepEqual(namesToRead({ shops: [shop] }, { shops: [old] }).shops, [{ id: "n1", kind: "bakery", name: "Local Bakery" }]);
  assert.deepEqual(namesToRead({ shops: [shop] }, { shops: [shop] }).shops, []);
});
