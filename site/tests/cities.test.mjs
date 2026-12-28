import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { hereOf, sendCities } from "../scripts/cities.mjs";
import { named } from "../src/lib/world.ts";
import { isTown } from "../scripts/town-kinds.mjs";

const world = [["Q1", "Springfield", "Illinois", "US", 39.8, -89.6], ["Q2", "Lisbon", "Lisboa", "PT", 38.72, -9.14], ["Q3", "Springfield", "Missouri", "US", 37.2, -93.3], ["Q4", "Osaka", "Osaka", "JP", 34.69, 135.5]];
const own = new Map([["Q4", "大阪市"], ["Q2", "Lisboa"]]);

test("a city is found by its whole name, in English or the visitor's language", () => {
  assert.deepEqual(named(world, own, "lisboa").map((c) => c.id), ["Q2"]);
  assert.deepEqual(named(world, own, " LISBON ").map((c) => c.name), ["Lisboa"]);
  assert.deepEqual(named(world, own, "大阪市").map((c) => c.id), ["Q4"]);
  assert.deepEqual(named(world, own, "Springfield").map((c) => c.label), ["Springfield, Illinois", "Springfield, Missouri"]);
  for (const x of ["", "L", "Lisb", "Gotham"]) assert.deepEqual(named(world, own, x), []);
});
test("a city is found by another name too, after the ones that have it as their own", () => {
  const list = [["Q5", "Kolkata", "", "IN"], ["Q6", "Calcutta", "Ohio", "US"]], also = [["Q5", "Calcutta", "Kalikata"]];
  assert.deepEqual(named(list, new Map(), "calcutta", also).map((c) => c.id), ["Q6", "Q5"]);
  assert.deepEqual(named(list, new Map(), "Calcut", also), []);
});
test("cities of one name are told apart, and never by a country", () => {
  // The list as visitors get it, which has less in it than ours.
  const sent = mkdtempSync(join(tmpdir(), "cities-")); sendCities(fileURLToPath(new URL("../assets/cities", import.meta.url)), sent, []);
  const en = JSON.parse(readFileSync(join(sent, "en.json"))), of = new Intl.DisplayNames("en", { type: "region" }), rows = new Map(en.map((r) => [r[0], r])), names = new Map(); let picks = 0;
  for (const [, name] of en) names.set(name, (names.get(name) ?? 0) + 1);
  for (const [name, n] of names) if (n > 1) {
    const found = named(en, new Map(), name); picks++;
    assert.equal(new Set(found.map((c) => c.label)).size, found.length, name);
    for (const c of found) { const land = rows.get(c.id)[3] && of.of(rows.get(c.id)[3]); assert.ok(!land || !new RegExp(`(, |\\()${land}\\)?$`).test(c.label), c.label); }
  }
  assert.deepEqual(named(en, new Map(), "Mwanza").map((c) => c.label), ["Mwanza (Kampala)", "Mwanza (Blantyre)"]);
  // In every other language too, also for cities that are only called the same there.
  const sentRows = (f) => JSON.parse(readFileSync(join(sent, f))), also = sentRows("also.json"), nearIn = (rows) => new Map(rows.flatMap(([id, , near]) => (near ? [[id, near]] : [])));
  for (const f of readdirSync(sent)) if (!["en.json", "also.json", "here.json"].includes(f)) {
    const rows = sentRows(f), own = new Map(rows), near = nearIn(rows), count = new Map();
    for (const [id, name] of en) { const n = own.get(id) ?? name; count.set(n, (count.get(n) ?? 0) + 1); }
    for (const [name, n] of count) if (n > 1) { const labels = named(en, own, name, also, near).map((c) => c.label); assert.equal(new Set(labels).size, labels.length, `${f} ${name}`); }
  }
  const ja = sentRows("ja.json"); assert.deepEqual(named(en, new Map(ja), "Mwanza", also, nearIn(ja)).map((c) => c.label), ["ムワンザ (カンパラ)", "ムワンザ (ブランタイヤ)"]);
  rmSync(sent, { recursive: true });
  assert.ok(picks > 100);
  const list = [["Q3", "Panama City", "Panama", "PA"], ["Q4", "Panama City", "Florida", "US"]];
  assert.deepEqual(named(list, new Map(), "Panama City").map((c) => c.label), ["Panama City", "Panama City, Florida"]);
});
test("well-known cities are in the list, by their English and other names", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../assets/cities/${f}.json`, import.meta.url))), en = read("en"), also = read("also"), find = (typed, own = []) => named(en, new Map(own), typed, also).map((c) => c.id);
  for (const [typed, id] of Object.entries({ Lisbon: "Q597", Lisboa: "Q597", Madrid: "Q2807", Cairo: "Q85", Mumbai: "Q1156", Bombay: "Q1156", Calcutta: "Q1348", Saigon: "Q1854", Kiev: "Q1899", Peking: "Q956", København: "Q1748", Cuttack: "Q207324", Mansoura: "Q223587", Astana: "Q1520", Mississauga: "Q50816", Salé: "Q466046", Yiwu: "Q1011138", Cixi: "Q706161", Saipan: "Q51679", Cannes: "Q39984", Whistler: "Q203122", "Jersey City": "Q26339", Tromso: "Q26087" })) assert.equal(find(typed)[0], id, typed);
  assert.equal(find("Lissabon", read("de"))[0], "Q597"); assert.equal(find("มาดริด", read("th"))[0], "Q2807");
});
test("only towns come into the list: no camps, ruins, ghost towns or whole regions", () => {
  for (const kinds of [["Nazi concentration camp", "museum"], ["human settlement", "refugee camp"], ["department of Colombia", "human settlement", "region"], ["city", "ghost town"], ["battlefield"], ["island", "tourist destination"], ["central business district"], ["township of Myanmar", "ancient city"], ["former municipality"], ["depopulated Palestinian village"], []]) assert.ok(!isTown(kinds), kinds.join());
  for (const kinds of [["city", "archaeological site"], ["urban municipality in Germany"], ["district of Austria", "statutory city of Austria"], ["urban area in Sweden"], ["şəhər"], ["island", "capital city"], ["city", "depopulated Palestinian village"], ["state city of Latvia"]]) assert.ok(isTown(kinds), kinds.join());
  const en = JSON.parse(readFileSync(new URL("../assets/cities/en.json", import.meta.url))), ids = new Set(en.map(([id]) => id));
  for (const id of ["Q152802", "Q268729", "Q987729", "Q29317", "Q30990", "Q55342984", "Q3851905"]) assert.ok(!ids.has(id), id);
});
test("names have no broken letters and no crude words", () => {
  for (const f of readdirSync(new URL("../assets/cities/", import.meta.url))) for (const [id, ...names] of JSON.parse(readFileSync(new URL(`../assets/cities/${f}`, import.meta.url)))) for (const n of names) if (typeof n === "string") assert.ok(!/[?\uFFFD<>]|putetes/.test(n), `${f} ${id} ${n}`);
  // An ending like that is often a country. Only English names have some that belong to them, such as Halle (Saale).
  for (const f of readdirSync(new URL("../assets/cities/", import.meta.url))) if (f !== "en.json") for (const [id, ...names] of JSON.parse(readFileSync(new URL(`../assets/cities/${f}`, import.meta.url)))) for (const n of names) assert.ok(!/[,،、，(（]/.test(n), `${f} ${id} ${n}`);
});
test("a city is on the map by its number, or by its name when it is close", () => {
  const here = hereOf(world, [{ id: "pt/lisbon", name: "Lisbon", center: [38.7, -9.1], wikidata: "Q2", walk: { at: [1, 2] } }, { id: "us/springfield", name: "Springfield", center: [39.8, -89.65] }]);
  assert.deepEqual(here, { Q2: { id: "pt/lisbon", name: "Lisbon", at: [1, 2] }, Q1: { id: "us/springfield", name: "Springfield", at: [39.8, -89.65] } });
});
test("another spelling of a name is still the same city", () => {
  const list = [["Q61", "Washington", "", "US", 38.9, -77.04], ["Q8", "Buri Ram", "", "TH", 15, 103.1], ["Q9", "Hamburg", "", "DE", 53.55, 10]];
  const here = hereOf(list, [{ id: "us/washington", name: "Washington, DC", center: [38.89, -77.02] }, { id: "th/buriram", name: "Buriram", center: [14.99, 103.1] }, { id: "de/wedel", name: "Wedel", center: [53.58, 9.7] }]);
  assert.deepEqual(Object.values(here).map((p) => p.id), ["us/washington", "th/buriram"]);
});
test("the list holds each city once, with a number", () => {
  const folder = new URL("../assets/cities/", import.meta.url), en = JSON.parse(readFileSync(new URL("en.json", folder))), ids = new Set(en.map(([id]) => id));
  assert.equal(ids.size, en.length); assert.ok(en.length > 7000 && en.every(([id, name]) => /^Q\d+$/.test(id) && name));
  for (const f of readdirSync(folder)) assert.ok(JSON.parse(readFileSync(new URL(f, folder))).every(([id, name]) => ids.has(id) && name), f);
});
