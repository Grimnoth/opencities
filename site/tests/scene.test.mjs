import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LANGUAGES } from "../src/lib/language.ts";
import { saysOf } from "../src/lib/scene.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8"), TIMES = ["sunrise", "noon", "afternoon", "sunset", "night"];

test("the button for the view says what the city looks like, in every language", () => {
  const words = JSON.parse(read("../src/i18n/en.json")), says = (falls) => TIMES.map((time) => words[saysOf(falls, time)]);
  assert.deepEqual(says(null), ["Sunrise", "Daytime", "Daytime", "Sunset", "Night"]);
  assert.deepEqual(says("rain"), ["Rainy sunrise", "Rainy day", "Rainy day", "Rainy sunset", "Rainy night"]);
  assert.deepEqual(says("snow"), ["Snowy sunrise", "Snowy day", "Snowy day", "Snowy sunset", "Snowy night"]);
  for (const l of Object.keys(LANGUAGES)) {
    const own = JSON.parse(read(`../src/i18n/${l}.json`)), all = [null, "rain", "snow"].flatMap((falls) => ["sunrise", "noon", "sunset", "night"].map((time) => own[saysOf(falls, time)]));
    assert.equal(new Set(all).size, 12, `${l}: two looks have the same words: ${all}`);
    // It shares a row with the search and the tour.
    for (const w of all) assert.ok(w && w.length <= 26, `${l}: ${w}`);
  }
});
test("a new time of the year needs no change to the panel", () => {
  assert.doesNotMatch(read("../src/components/scene.tsx"), /cherry|jacaranda|christmas/i);
});
