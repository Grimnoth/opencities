import assert from "node:assert/strict";
import test from "node:test";
import { hitsOf, isAddress, placeAt, streetIn } from "../src/lib/address.ts";
import { plain } from "../src/lib/brand.ts";

const maps = [
  { id: "us/honolulu", center: [21.298, -157.84], reach: 6000 },
  { id: "kahala", center: [21.272, -157.775], reach: 2000, link: true, part: "us/honolulu" },
  { id: "us/oakland", center: [37.8044, -122.2712], reach: 6000 },
  { id: "us/berkeley", center: [37.8716, -122.2727], reach: 5000 },
  { id: "bridge", center: [37.82, -122.35], reach: 4000, link: true },
];
const house = { lat: 21.2585, lon: -157.7935, address_line1: "223 Kaalawai Place", housenumber: "223", street: "Kaalawai Place", city: "Honolulu", state: "Hawaii", country: "United States", country_code: "us", result_type: "building" };

test("a number beside a word is an address", () => {
  for (const s of ["223 kaalawai pl", "Hauptstraße 5", "12b Baker St", "1600 Pennsylvania Ave NW"]) assert.ok(isAddress(s), s);
  for (const s of ["223", "honolulu", "pier 39a7", "new york"]) assert.ok(!isAddress(s), s);
});
test("finds the street in an address", () => {
  assert.equal(streetIn("223 Kaalawai Pl"), "kaalawai pl");
  assert.equal(streetIn("Hauptstraße 5"), "hauptstraße");
  assert.equal(streetIn("12 Diamond Head Rd"), "diamond head road");
  assert.equal(streetIn("Market Street"), null);
  assert.equal(streetIn("42"), null);
});
test("the ʻokina and the macron don't matter", () => assert.equal(plain("Kaʻalāwai Place"), "kaalawai place"));
test("the city on the screen comes first, and a second map belongs to its city", () => {
  assert.equal(placeAt(maps, [21.272, -157.775]), "us/honolulu");
  assert.equal(placeAt(maps, [37.838, -122.272], "us/oakland"), "us/oakland");
  assert.equal(placeAt(maps, [37.838, -122.272], "us/berkeley"), "us/berkeley");
  assert.equal(placeAt(maps, [37.82, -122.375]), undefined);
});
test("says the city and state, never the country", () => {
  assert.deepEqual(hitsOf([house, house], maps, "us/honolulu"), [{ name: "223 Kaalawai Place", note: "Honolulu, Hawaii", city: "Honolulu", at: [21.2585, -157.7935], place: "us/honolulu" }]);
  const [de] = hitsOf([{ lat: 52.5, lon: 13.4, address_line1: "Hauptstraße 5", housenumber: "5", street: "Hauptstraße", city: "Berlin", state: "Berlin", country: "Germany", result_type: "building" }], maps);
  assert.deepEqual([de.name, de.note], ["Hauptstraße 5", "Berlin"]);
  const [uk] = hitsOf([{ lat: 51.5, lon: -0.1, name: "Big Ben", address_line1: "Big Ben", street: "Bridge Street", city: "London", state: "England", country: "United Kingdom", result_type: "amenity" }], maps);
  assert.deepEqual([uk.name, uk.note], ["Big Ben", "Bridge Street, London"]);
});
test("leaves out cities, states and countries, which our own list has", () => {
  for (const result_type of ["city", "county", "state", "country"]) assert.deepEqual(hitsOf([{ lat: 46, lon: 2, address_line1: "Somewhere", result_type }], maps), []);
  assert.equal(hitsOf([{ lat: 21.29, lon: -157.84, address_line1: "96815", city: "Honolulu", result_type: "postcode" }], maps).length, 1);
});
test("an address that no map shows names the closest city", () => {
  const [h] = hitsOf([{ ...house, lat: 38.58, lon: -121.49, city: "Sacramento", state: "California" }], maps);
  assert.equal(h.place, undefined);
  assert.equal(h.nearest.id, "us/berkeley");
  assert.ok(h.nearest.far > 90_000 && h.nearest.far < 120_000);
});
