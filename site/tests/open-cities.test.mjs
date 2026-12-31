import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildersOf, PARTS, stillOpen } from "../src/lib/cities.ts";

const cities = [["Small", "", 10, 10, 1.2, 0], ["Delhi", "", 28.67, 77.23, 15.9, 1, "in"], ["Tokyo", "", 35.69, 139.75, 35.7, 1], ["Suva", "", -18, 179.98, 1, 4]];

test("a city is open until a place on the map is close to it, also across the date line", () => {
  const { open, parts } = stillOpen(cities, [{ name: "Chiyoda", center: [35.68, 139.69] }, { name: "Suva", center: [-18.1, -179.99] }, { name: "Gurugram", center: [28.46, 77.03] }]);
  assert.deepEqual(open.map((c) => c.name), ["Delhi", "Small"]);
  assert.deepEqual(parts.map((p) => [p.lit, p.all]), [[0, 1], [1, 2], [0, 0], [0, 0], [1, 1], [0, 0]]);
});

test("the list has only cities of a million people or more, each in a part of the world", () => {
  const list = JSON.parse(readFileSync(new URL("../src/lib/cities.json", import.meta.url), "utf8"));
  assert.ok(list.length > 400 && list.every(([name, region, lat, lon, people, part, country]) => name && /^([a-z]{2})?$/.test(country) && typeof region === "string" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && people >= 1 && PARTS[part]));
  // Roughly where each part of the world lies: south, north, west, east.
  const around = { africa: [-36, 38, -20, 52], asia: [-12, 60, 26, 180], europe: [34, 70, -25, 60], north: [7, 72, -170, -52], oceania: [-50, 0, 110, 180], south: [-56, 13, -82, -34] };
  assert.deepEqual(list.filter(([, , lat, lon, , part]) => { const [s, n, w, e] = around[PARTS[part]]; return lat < s || lat > n || lon < w || lon > e; }), []);
});

test("a claim counts for one city only, and never for its namesake in another state or country", () => {
  const cities = [["Alexandria", "", "eg"], ["Birmingham", "Alabama", "us"], ["Brasília", "", "br"], ["Cairo", "", "eg"], ["Manchester", "Greater Manchester", "gb"], ["Suzhou", "Anhui", "cn"], ["Suzhou", "Jiangsu", "cn"], ["Valencia", "Carabobo", "ve"]].map(([name, region, country]) => ({ name, region, country }));
  const built = (name, full = name) => buildersOf(cities, [{ name, user: "ana", url: "", full }]).flatMap((c, i) => (c ? [`${cities[i].name}, ${cities[i].country}`] : []));
  // Claims from the form.
  assert.deepEqual(["Alexandria, Virginia", "Manchester, New Hampshire", "Valencia, Valencian Community", "Suzhou", "Delhi"].flatMap((n) => built(n)), []);
  assert.deepEqual(["Cairo, Cairo Governorate", "Brasilia", "Birmingham, Alabama"].flatMap((n) => built(n)), ["Cairo, eg", "Brasília, br", "Birmingham, us"]);
  assert.equal(buildersOf(cities, [{ name: "Suzhou, Jiangsu", user: "ana", url: "", full: "Suzhou, Jiangsu" }])[6].user, "ana");
  // Pull requests, which name the country.
  assert.deepEqual([built("Valencia", "Valencia, Spain, España"), built("Alexandria", "Alexandria, United States"), built("Birmingham", "Birmingham, United States, USA")], [[], [], ["Birmingham, us"]]);
});
