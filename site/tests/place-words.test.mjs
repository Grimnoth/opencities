import assert from "node:assert/strict";
import { test } from "node:test";
import { countryNames, dataReasons } from "../scripts/place-words.mjs";

const add = (path, text) => ({ path, change: "ADDED", mode: "100644", text });
const landmarks = Array.from({ length: 5 }, (_, i) => ({ id: `w${i}`, name: `L${i}` }));
const place = (more = {}) => JSON.stringify({ name: "Turku", center: [60.45, 22.27], maintainers: ["ann"], landmarks, ...more });

test("data: one to five landmarks, its author as maintainer and credit, no private or closed things", () => {
  const ctx = { id: "fi/turku", fresh: true, author: "ann", country: "fi" };
  assert.deepEqual(dataReasons([add("places/fi/turku/place.json", place())], ctx), []);
  assert.deepEqual(dataReasons([add("places/fi/turku/place.json", place({ landmarks: landmarks.slice(0, 1) }))], ctx), []);
  for (const wrong of [[], [...landmarks, ...landmarks]]) assert.match(dataReasons([add("places/fi/turku/place.json", place({ landmarks: wrong }))], ctx).join(), /one to five/);
  assert.match(dataReasons([add("places/fi/turku/place.json", place({ maintainers: ["bob"] }))], ctx).join(), /maintainers/);
  assert.match(dataReasons([add("places/fi/turku/buildings/w1.json", '{"by":"bob"}')], ctx).join(), /"by" in .* isn.t the pull request.s author/);
  assert.match(dataReasons([add("places/fi/turku/buildings/w1.json", '{"by":"ann","shapeSources":["https://www.google.com/maps/x"]}')], ctx).join(), /closed/);
  for (const path of ["buildings/facts.json", "businesses/about.json"]) assert.match(dataReasons([add(`places/fi/turku/${path}`, '{"by":"ann","shapeSources":["https://www.google.com/maps/x"]}')], ctx).join(), /closed/); // Only the place's own facts.json is made by a command
  assert.match(dataReasons([add("places/fi/turku/businesses/a.json", '{"by":"ann","name":"Cafe +1 555 123 4567"}')], ctx).join(), /phone/);
});

test("a country's name in a translated place name needs a person, unless the English name has it too", () => {
  assert.match(countryNames({ name: "Turku", names: { de: "Turku, Finnland" } }, "fi").join(), /"de"/);
  assert.deepEqual(countryNames({ name: "Singapore", names: { de: "Singapur" } }, "sg"), []);
  assert.deepEqual(countryNames({ name: "Turku", names: { de: "Turku" } }, "fi"), []);
  assert.match(countryNames({ name: "Turku", names: { de: { name: "Turku, Finnland", region: "Südwestfinnland" } } }, "fi").join(), /"de"/);
  assert.match(countryNames({ name: "Brasília", names: { pt: "Brasil" } }, "br").join(), /"pt"/);
  assert.deepEqual(countryNames({ name: "Brasília", names: { zh: "巴西利亞" }, landmarks: [{ name: "National Congress", names: { pt: "Congresso Nacional do Brasil" } }] }, "br"), []);
});

test("changing the style of a live place goes to a person", () => {
  const files = [{ ...add("places/fi/turku/place.json", place({ style: "nordic" })), change: "MODIFIED" }];
  assert.match(dataReasons(files, { id: "fi/turku", fresh: false, author: "ann", country: "fi", before: { style: "warm" } }).join(), /style/);
  assert.doesNotMatch(dataReasons(files, { id: "fi/turku", fresh: false, author: "ann", country: "fi", before: { style: "nordic" } }).join(), /style/);
});
