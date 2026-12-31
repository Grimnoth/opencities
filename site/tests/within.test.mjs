import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fullName, placeIn, search, where } from "../src/lib/brand.ts";
import { countryNames } from "../src/lib/countries.ts";
import { partsOf, whole } from "../src/lib/find.ts";
import { LANGUAGES } from "../src/lib/language.ts";

const root = new URL("../../places/", import.meta.url), names = (dir) => readdirSync(dir).filter((f) => !f.startsWith("."));
const raw = names(root).flatMap((c) => names(new URL(`${c}/`, root)).map((p) => new URL(`${c}/${p}/place.json`, root))).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, "utf8")));
/** The lines of prepare.mjs that make the list, run on any places. */
const code = readFileSync(new URL("../scripts/prepare.mjs", import.meta.url), "utf8"), from = code.indexOf("const cityOf = new Map("), lines = code.slice(from, code.indexOf("const first = [", from));
assert.ok(from > 0 && lines.includes("p.within"));
assert.match(code, /list\.push\(\{[^\n]* within: place\.within \?\? undefined,/, "the list of the site has what place.json says");
const resolved = (places) => { const list = places.map(({ id, name, region, country, names, kind, center, population, within }) => ({ id, name, region, country, names, kind, center, population, within: within ?? undefined })); new Function("known", "list", lines)(places, list); return list; };
const list = resolved(raw), by = (id, all = list) => all.find((p) => p.id === id), fake = (id, more) => ({ id, name: id, region: "Region", country: "Country", kind: "city", center: [0, 0], ...more });

test("a part of a city shows that city, in every language", () => {
  assert.deepEqual(["us/flatbush", "kr/songpa", "pl/wilanow", "tw/fengyuan"].map((id) => fullName(by(id))), ["Flatbush, New York", "Songpa, Seoul", "Wilanów, Warsaw", "Fengyuan, Taichung"]);
  for (const id of ["us/flatbush", "kr/songpa", "pl/wilanow"]) for (const l of Object.keys(LANGUAGES)) assert.equal(where(placeIn(by(id), l)), placeIn(by(by(id).within.id), l).name, `${id} in ${l}`);
  // Its city isn't on the map, but its region is that city and has a name in most languages.
  const f = by("tw/fengyuan"); if (!f.within.id) for (const [l, n] of Object.entries(f.names)) assert.equal(where(placeIn(f, l)), n.region ?? "Taichung", l);
  // The raw file reads the same, for the thank-you notes.
  assert.equal(fullName(raw.find((p) => p.id === "pl/wilanow")), "Wilanów, Warsaw");
});
test("a part of a city that shares its name with a country stands without it", () => {
  const names = Object.fromEntries(Object.keys(LANGUAGES).map((l) => [l, { name: new Intl.DisplayNames([l], { type: "region" }).of("SG") }]));
  const [, p] = resolved([fake("sg/singapore", { name: "Singapore", country: "Singapore", wikidata: "Q1", names }), fake("sg/queenstown", { name: "Queenstown", country: "Singapore", wikidata: "Q2", within: { city: "Singapore", wikidata: "Q1" }, names: { de: { name: "Queenstown" } } })]);
  for (const l of Object.keys(LANGUAGES)) { assert.equal(fullName(placeIn(p, l)), "Queenstown", l); assert.ok(countryNames("sg").includes(names[l].name)); }
});
test("every place is in the list or under its city, and a city with its parts counts once", () => {
  const cards = whole(list), parts = partsOf(list), seen = [...cards, ...cards.flatMap((p) => parts.get(p.id) ?? [])];
  assert.deepEqual(seen.map((p) => p.id).sort(), list.map((p) => p.id).sort());
  assert.deepEqual(parts.get("us/new-york").map((p) => p.id).includes("us/flatbush"), true);
  assert.ok(!cards.some((p) => p.id === "us/flatbush"));
});
test("the globe on Explore has one dot for each card, and a part only while someone points at its name", () => {
  const src = readFileSync(new URL("../src/components/explore.tsx", import.meta.url), "utf8"), body = /pins = useMemo\(\(\) => (\{.*?\}), \[parts, shown, hover\]\)/.exec(src)?.[1];
  assert.ok(body && /<Globe [^>]*shown=\{pins\}/.test(src), "the globe shows these dots");
  const dots = (hover) => new Function("parts", "shown", "hover", body)(partsOf(list), whole(list), hover);
  assert.deepEqual(dots(null), whole(list));
  assert.deepEqual(dots("us/new-york"), whole(list));
  assert.deepEqual(dots("us/flatbush").filter((p) => !whole(list).includes(p)).map((p) => p.id), ["us/flatbush"]);
});

test("a search still finds a part by its own name, its city and its state, and the city comes first", () => {
  for (const l of ["en", "zh", "ar", "de"]) { const shown = list.map((p) => placeIn(p, l)); for (const [q, id] of [["Flatbush", "us/flatbush"], ["Wilanow", "pl/wilanow"], ["wilanow warsaw", "pl/wilanow"], ["Masovian", "pl/wilanow"], ["Masovian Voivodeship", "pl/wilanow"], ["송파", "kr/songpa"]]) assert.ok(search(shown, q).some((p) => p.id === id), `${q} in ${l}`); }
  assert.equal(search(list, "new york")[0].id, "us/new-york"); assert.equal(search(list, "seoul")[0].id, "kr/seoul");
});
test("a city that comes later adopts its parts, and until then they stand in the list themselves", () => {
  const part = fake("xx/part", { wikidata: "Q2", within: { city: "City", wikidata: "Q1" } }), city = fake("xx/city", { name: "City", wikidata: "Q1", names: { de: { name: "Stadt" } } });
  const [alone] = resolved([part]);
  assert.deepEqual([fullName(alone), alone.within.id, whole([alone]).length], ["xx/part, City", undefined, 1]);
  // Its region is no city, so it never stands in for one. In some languages it could be a country.
  const names = { de: { name: "Didsbury", region: "England" }, fr: { name: "Didsbury", region: "Angleterre" }, zh: { name: "Didsbury", region: "英格兰" } };
  const [far] = resolved([fake("gb/didsbury", { name: "Didsbury", region: "England", country: "United Kingdom", within: { city: "Manchester", wikidata: "Q9" }, names })]);
  for (const l of ["en", "de", "fr", "zh"]) assert.equal(fullName(placeIn(far, l)), "Didsbury, Manchester", l);
  // But a region that is the city has its name in this language.
  const [near] = resolved([fake("xx/near", { name: "Near", region: "City", within: { city: "City", wikidata: "Q9" }, names: { de: { name: "Nah", region: "Stadt" } } })]);
  assert.equal(fullName(placeIn(near, "de")), "Nah, Stadt");
  const both = resolved([part, city]);
  assert.deepEqual([whole(both).map((p) => p.id), fullName(placeIn(both[0], "de"))], [["xx/city"], "xx/part, Stadt"]);
  // The name on our map wins over the one in the part's file.
  assert.equal(resolved([part, { ...city, name: "Our City" }])[0].within.city, "Our City");
  const park = fake("xx/park", { kind: "park", wikidata: "Q3", within: part.within });
  assert.deepEqual(whole(resolved([park, city])).length, 2, "a park keeps its card, for its own filter");
  // A build with fewer places can miss the city.
  assert.deepEqual(whole([both[0]]).map((p) => p.id), ["xx/part"]);
  const own = resolved([fake("xx/self", { wikidata: "Q1", within: { city: "Self", wikidata: "Q1" } })]);
  assert.equal(whole(own).length, 1);
});
test("a page that passes on only some of a place's fields keeps its city, or it would show and count it wrongly", () => {
  const src = new URL("../src/", import.meta.url), files = readdirSync(src, { recursive: true }).filter((f) => /\.tsx?$/.test(f));
  const copies = files.flatMap((f) => readFileSync(new URL(f, src), "utf8").split("\n").filter((l) => /\bregion\b/.test(l) && /\bcountry\b/.test(l) && /\bnames\b/.test(l) && /=> \(?\[?.*\{/.test(l)).map((l) => [f, l]));
  assert.ok(copies.some(([f]) => f === "app/contributors/page.tsx") && copies.some(([f]) => f === "lib/dev.ts"));
  for (const [f, l] of copies) assert.match(l, /\bwithin\b/, f);
});
