import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import PLACES from "../src/engine/explore/wildlife-places.json" with { type: "json" };
import { LOOKS } from "../src/engine/explore/bird-looks.ts";
import { away, birdDay, eastOfRockies, STAYS, staysOf } from "../src/engine/explore/bird-ways.ts";

/** Where a place is, from its place.json, as the explorer hands it to the birds. */
const whereOf = (id) => { const { center: [lat, lon], region } = JSON.parse(readFileSync(new URL(`../../../places/${id}/place.json`, import.meta.url), "utf8")); return { country: id.split("/")[0], region: region ?? undefined, lat, lon }; };
const birdsOf = (id) => PLACES[id].birds.split(" ").map((b) => b.split(":")[0]);
/** The birds of a place that are away on a day. */
const gone = (id, day) => { const stays = staysOf(whereOf(id)); return birdsOf(id).filter((b) => away(stays, b, day)); };
const YEAR = Array.from({ length: 12 }, (_, m) => `${String(m + 1).padStart(2, "0")}-15`);

test("every row names birds that we draw, real days, its source and the day it was checked", () => {
  for (const row of STAYS) {
    for (const id of row.birds) assert.ok(id in LOOKS, id);
    for (const d of [row.from, row.to]) assert.match(d, /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
    assert.match(row.source, /^https:\/\/\S+$/);
    assert.match(row.checked, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("swifts and martins leave Paris in winter and come back in summer", () => {
  assert.ok(birdsOf("fr/paris").includes("swift"));
  assert.ok(gone("fr/paris", "12-31").includes("swift"));
  assert.ok(gone("fr/paris", "12-31").includes("house-martin"));
  assert.deepEqual(gone("fr/paris", "06-15"), []);
});

test("chimney swifts leave Boston in winter", () => {
  assert.ok(birdsOf("us/boston").includes("chimney-swift"));
  assert.ok(gone("us/boston", "12-31").includes("chimney-swift"));
  assert.ok(!gone("us/boston", "06-15").includes("chimney-swift"));
});

test("the dates follow the region: Texas sooner than Massachusetts, and Barcelona keeps its swallows", () => {
  assert.ok(!gone("us/austin", "04-01").includes("chimney-swift"));
  assert.ok(gone("us/boston", "04-01").includes("chimney-swift"));
  assert.ok(gone("es/barcelona", "12-31").includes("swift"));
  assert.ok(!gone("es/barcelona", "12-31").includes("barn-swallow"));
  assert.ok(!gone("es/barcelona", "12-31").includes("house-martin"));
});

test("Miami keeps its swallows, the west keeps its tree swallows, and Bangkok and Mumbai are the same all year", () => {
  for (const day of YEAR) {
    assert.ok(!gone("us/miami", day).includes("barn-swallow"), day);
    for (const id of ["us/seattle", "us/san-francisco", "us/logan", "ca/banff"]) assert.ok(!gone(id, day).includes("tree-swallow"), `${id} ${day}`);
    for (const id of ["th/bangkok", "in/mumbai", "hk/hong-kong"]) assert.deepEqual(gone(id, day), [], `${id} ${day}`);
  }
  assert.equal(staysOf(whereOf("th/bangkok")).size, 0);
  assert.ok(gone("us/boston", "01-15").includes("tree-swallow"));
  assert.ok(eastOfRockies(39.74, -104.99) && eastOfRockies(51.05, -114.07) && !eastOfRockies(51.18, -115.57) && !eastOfRockies(41.74, -111.83));
});

test("birds follow the day the visitor chose, or else today", () => {
  const stays = staysOf(whereOf("fr/paris"));
  assert.equal(birdDay("06-15"), "06-15");
  for (const none of [null, undefined, ""]) {
    assert.equal(birdDay(none, new Date(2026, 11, 31)), "12-31");
    assert.equal(away(stays, "swift", birdDay(none, new Date(2026, 11, 31))), true);
    assert.equal(away(stays, "swift", birdDay(none, new Date(2026, 5, 15))), false);
  }
  assert.equal(away(stays, "swift", birdDay("12-31", new Date(2026, 5, 15))), true);
  assert.equal(away(stays, "swift", birdDay("06-15", new Date(2026, 11, 31))), false);
});
