import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { CITIES } from "../src/builder/records.mjs";

const at = (path) => new URL(path, import.meta.url), files = readdirSync(at("../src/builder/cities/")).filter((f) => f.endsWith(".mjs"));

test("each city's file is named after its place, and its box holds that place", async () => {
  assert.equal(files.length, CITIES.length);
  for (const f of files) {
    const { default: city } = await import(at(`../src/builder/cities/${f}`)), [, country, place] = /^([a-z]{2})-(.+)\.mjs$/.exec(f), [s, w, n, e] = city.box;
    const { center: [lat, lon] } = JSON.parse(readFileSync(at(`../../../places/${country}/${place}/place.json`), "utf8"));
    assert.ok(lat > s && lat < n && lon > w && lon < e, `${f}: its box doesn't hold ${place}`);
  }
});
test("no two cities' boxes overlap, so it never matters which is read first", () => {
  for (const [i, { box: [s, w, n, e] }] of CITIES.entries()) for (const { box: [a, b, c, d] } of CITIES.slice(i + 1)) assert.ok(s >= c || a >= n || w >= d || b >= e, `[${[s, w, n, e]}] overlaps [${[a, b, c, d]}]`);
});
