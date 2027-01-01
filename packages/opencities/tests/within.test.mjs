import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { test } from "node:test";
import { checkPlace, placeFolders } from "../src/check.mjs";
import { answerOf, checkWithin as check, introOf, placesIn } from "../src/within.mjs";

const fine = { day: () => null, link: () => null }, checkWithin = (place, all) => check(place, all, fine), root = fileURLToPath(new URL("../../..", import.meta.url));
const box = (lat, lon, r) => [[[lat - r, lon - r], [lat - r, lon + r], [lat + r, lon + r], [lat + r, lon - r]]];
const city = { id: "xx/city", name: "City", center: [10, 10], wikidata: "Q1", border: box(10, 10, 0.2) };
const part = { id: "xx/part", name: "Part", center: [10.1, 10.1], wikidata: "Q2", border: box(10.1, 10.1, 0.02) };
const town = { id: "xx/town", name: "Town", center: [10.5, 10], wikidata: "Q3", border: box(10.5, 10, 0.2) };
const yes = { city: "City", wikidata: "Q1", source: "https://en.wikipedia.org/wiki/Part", checked: "2026-12-30" }, no = { within: null, alone: { source: "https://en.wikipedia.org/wiki/Part", checked: "2026-12-30" } };

test("a place inside another's border has to say whether it is part of it, whichever came first", () => {
  assert.match(checkWithin(part, [city, town]).join(), /inside the border of City .*AGENTS\.md/);
  assert.match(checkWithin(city, [part, town]).join(), /xx\/part lies inside this place's border/);
  assert.deepEqual(checkWithin(town, [city, part]), [], "touching isn't inside");
  assert.deepEqual(checkWithin({ ...part, part: "xx/city" }, [city]), [], "a nameless second map says so already");
  for (const answer of [{ within: yes }, no]) { const p = { ...part, ...answer }; assert.deepEqual(checkWithin(p, [city, town]), []); assert.deepEqual(checkWithin(city, [p, town]), []); }
});

test("a city never has to be part of a district in its own middle", () => {
  const middle = { ...part, center: [10.01, 10], border: box(10, 10, 0.03) };
  assert.deepEqual(checkWithin(city, [{ ...middle, within: yes }]), []);
  assert.deepEqual(checkWithin({ ...city, border: null }, [{ ...middle, within: yes }]), [], "also when its own border isn't known");
  // Before the district has an answer, only the district is asked.
  assert.deepEqual(checkWithin(city, [middle]).map((m) => m.split(" ")[0]), ["xx/part"]);
  assert.match(checkWithin(middle, [city]).join(), /^lies inside the border of City/);
});

test("an answer needs its city, its page and its day, and names no district in between", () => {
  const says = (more, tools = fine) => check({ ...part, ...more }, [city], tools).length;
  assert.equal(says({ within: { ...yes, wikidata: "60" } }), 1); assert.equal(says({ within: { ...yes, city: " " } }), 1);
  assert.equal(says({ within: { ...yes, wikidata: "Q2" } }), 1); assert.equal(says({ within: yes, alone: no.alone }), 1);
  assert.equal(says({ within: "City" }), 1); assert.equal(says({ within: ["City"] }), 1); assert.equal(says({ alone: no.alone, center: [0, 0] }), 1);
  const strict = { day: () => "needs a day", link: () => "a bad page" };
  for (const x of [{ within: yes }, no, { within: null }]) assert.equal(says(x, strict), 2);
  const inner = { ...town, within: { ...yes, city: "Part", wikidata: "Q2" } }, middle = { ...part, within: yes };
  assert.match(checkWithin(inner, [city, middle]).join(), /Name City instead/);
  assert.match(checkWithin(middle, [city, inner]).join(), /xx\/town .*Name City there too/, "also when the one in between gets its answer later");
  assert.deepEqual(checkWithin({ ...town, within: { ...yes, wikidata: "Q99" } }, [city]), [], "the city may come later");
});

test("npm run check asks on both sides, and a broken border stops no other place", () => {
  const at = mkdtempSync(join(tmpdir(), "within-")), before = process.cwd(), about = (id) => checkPlace(`places/${id}`).bad.filter((m) => /within|border/.test(m)).join("\n");
  // Places are read once in a run, so each state gets a folder of its own.
  const state = (name, make) => { const to = join(at, name); for (const id of ["us/flatbush", "us/new-york"]) for (const f of ["place.json", "scene.json", "facts.json", "border.json"]) if (existsSync(join(root, "places", id, f))) cpSync(join(root, "places", id, f), join(to, "places", id, f)); make((id, f, x) => writeFileSync(join(to, "places", id, f), typeof x === "string" ? x : JSON.stringify({ ...JSON.parse(readFileSync(join(to, "places", id, f), "utf8")), ...x }))); process.chdir(to); };
  try {
    state("answered", () => {}); assert.equal(about("us/flatbush") + about("us/new-york"), "");
    state("silent", (put) => put("us/flatbush", "place.json", { within: undefined }));
    assert.match(about("us/flatbush"), /inside the border of New York/); assert.match(about("us/new-york"), /us\/flatbush lies inside/);
    state("closed", (put) => put("us/flatbush", "place.json", { within: { ...yes, city: "New York", wikidata: "Q60", source: "https://www.google.com/maps/x", checked: "2099-99-99" } }));
    assert.equal(about("us/flatbush").split("\n").length, 2);
    state("broken", (put) => put("us/new-york", "border.json", "{\"rings\": [[")); assert.equal(about("us/flatbush"), ""); assert.match(about("us/new-york"), /^border\.json/);
  } finally { process.chdir(before); rmSync(at, { recursive: true, force: true }); }
});

test("--within becomes what place.json keeps, and a rebuild keeps it", async () => {
  const known = { City: { name: "Greater City", wikidata: "Q1", kind: "city" }, Land: { name: "Land", wikidata: "Q7", kind: "city", town: false }, County: { name: "County", wikidata: "Q8", kind: "city", district: true }, Ward: { name: "Ward", wikidata: "Q9", kind: "city", district: true }, Far: { name: "Far", wikidata: "Q10", kind: "city" }, Part: { name: "Part", wikidata: "Q2", kind: "city", district: true } };
  const place = { ...town, osm: "node/1" }, tools = { find: async (q) => known[q] ?? null, intro: { source: yes.source }, today: "2026-12-30", all: [city, { ...part, within: yes }] };
  assert.deepEqual(await answerOf("City", place, null, tools), { within: yes }, "the name on our map wins");
  assert.equal((await answerOf("Far", place, null, tools)).within.city, "Far");
  assert.deepEqual(await answerOf("none", place, null, tools), no);
  assert.equal((await answerOf("none", place, null, { ...tools, intro: null })).alone.source, "https://www.openstreetmap.org/node/1");
  for (const [q, says] of [["Nowhere", /No city called/], ["Land", /isn't a city/], ["County", /isn't a city/], ["Ward", /isn't a city/], ["Part", /part of City itself/]]) await assert.rejects(answerOf(q, place, null, tools), says);
  await assert.rejects(answerOf("City", { ...place, wikidata: "Q1" }, null, tools), /within itself/);
  assert.deepEqual(await answerOf(undefined, place, { within: yes }, tools), { within: yes });
  assert.deepEqual(await answerOf(undefined, place, { ...no, name: "x" }, tools), no);
  assert.deepEqual([await answerOf(undefined, place, { name: "x" }, tools), await answerOf(undefined, place, null, tools)], [{}, {}]);
  assert.deepEqual(await answerOf("City", place, no, tools), { within: yes }, "a new answer replaces the old one");
  const command = readFileSync(join(root, "packages/opencities/bin/opencities.mjs"), "utf8");
  assert.match(command, /const part = await answerOf\(values\.within, place, old,/); assert.match(command, /wikidata: place\.wikidata \?\? old\?\.wikidata \?\? null, \.\.\.part,/);
});

test("the start of an article is optional, so a service that fails stops nothing", async () => {
  const ask = async (url) => (url.includes("wikidata") ? { entities: { Q2: { sitelinks: { commonswiki: { title: "x" }, enwiki: { title: "Part, City" } } } } } : { query: { pages: { 1: { extract: "Part is\na district of City." } } } });
  assert.deepEqual(await introOf("Q2", ask), { text: "Part is a district of City.", source: "https://en.wikipedia.org/wiki/Part,_City" });
  assert.equal(await introOf("Q2", async () => { throw new Error("busy"); }), null);
  assert.equal(await introOf(null, ask), null);
});

test("every place on the map answers where it has to", () => {
  const all = placesIn(placeFolders(join(root, "places")));
  assert.ok(all.length > 300);
  for (const p of all) assert.deepEqual(checkWithin(p, all), [], p.id);
});
