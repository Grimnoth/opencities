import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { cityOn, DAILY, dailyOf } from "../src/lib/daily.ts";

const places = [{ id: "us/boston" }, ...DAILY.map((id) => ({ id }))], on = (...day) => cityOn(places, Date.UTC(...day));

test("each city that takes turns is on the map, once", () => {
  assert.equal(new Set(DAILY).size, DAILY.length);
  for (const id of DAILY) assert.ok(existsSync(new URL(`../../places/${id}/place.json`, import.meta.url)), id);
});
test("a new city comes at midnight UTC, and none comes back before all had their day", () => {
  assert.equal(on(2026, 11, 29), "us/new-york");
  assert.equal(on(2026, 11, 29, 23, 59, 59), "us/new-york");
  assert.equal(on(2026, 11, 30), "fr/paris");
  assert.deepEqual(DAILY.map((_, i) => on(2027, 5, 1 + i)).sort(), [...DAILY].sort());
  assert.ok(DAILY.includes(on(2020, 0, 1)), "a clock that is wrong still opens a city");
});
test("a copy of the site with other places opens on one of its own", () => {
  assert.equal(cityOn([{ id: "us/boston" }, { id: "us/austin" }], Date.now()), "us/boston");
  assert.deepEqual(dailyOf([{ id: "us/boston" }, { id: "kr/seoul" }]), ["kr/seoul"]);
});
