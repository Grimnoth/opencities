import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { closest, entry, find, metersTo, nearPlaces, shopList, shopRows, slips } from "../src/lib/find.ts";
import { distance, inMiles } from "../src/lib/language.ts";
import { grouped, titled } from "../src/lib/results.ts";
import { onSigns } from "../../packages/opencities/src/engine/named-streets.ts";

const root = new URL("../../places/", import.meta.url), names = (dir) => readdirSync(dir).filter((f) => !f.startsWith("."));
const places = names(root).flatMap((c) => names(new URL(`${c}/`, root)).map((p) => new URL(`${c}/${p}/`, root))).filter((d) => existsSync(new URL("place.json", d))).map((d) => JSON.parse(readFileSync(new URL("place.json", d), "utf8")));
const landmarks = places.flatMap((p) => (p.landmarks ?? []).map((l) => entry(`${l.name}, ${p.name}`, [l.name])));
const first = (q) => find(landmarks, q).found[0];

test("a landmark is found from anywhere, also with a typing mistake", () => {
  for (const q of ["Eiffel Tower", "eiffel", "Eifel Tower", "eifel", "Eiffle Tower", "eiffeltower", "tower eiffel"]) assert.equal(first(q), "Eiffel Tower, Paris", q);
  for (const q of ["statue of libery", "Satue of Liberty"]) assert.equal(first(q), "Statue of Liberty, New York", q);
  assert.equal(first("colloseum"), first("colosseum"));
});
test("short words and numbers must be right", () => {
  const list = ["Maui", "Pier 39", "Rome", "Bari"].map((n) => entry(n, [n]));
  for (const q of ["main", "pier 38", "pari", "xome"]) assert.deepEqual(find(list, q).found, [], q);
  // Two letters that changed places are clear enough.
  assert.deepEqual(find(list, "rmoe").found, ["Rome"]);
});
test("a name that fits as typed keeps near misses out", () => {
  const list = ["Marken Hall", "Market Hall", "The Market", "Market"].map((n) => entry(n, [n]));
  assert.deepEqual(find(list, "market"), { found: ["Market", "Market Hall", "The Market"], exact: true });
  assert.deepEqual(find(list, "markat", false).found, []);
});
test("places are found with a mistake, by their own names only", () => {
  const ids = (q) => nearPlaces(places, q).map((p) => p.id);
  for (const [q, id] of [["bostn", "us/boston"], ["Chigaco", "us/chicago"], ["Reykjavk", "is/reykjavik"], ["san fransisco", "us/san-francisco"], ["newyork", "us/new-york"]]) if (places.some((p) => p.id === id)) assert.equal(ids(q)[0], id, q);
  assert.deepEqual(ids("germny"), []);
});
test("the city on the screen comes first, unless a name elsewhere is typed in full", () => {
  const rows = (...names) => names.map((name) => ({ name })), add = rows("add"), order = (local, others, extra, q) => grouped({ title: "here", rows: rows(...local) }, { title: "others", rows: rows(...others) }, extra, q).map((g) => [g.title, ...g.rows.map((r) => r.name)]);
  assert.deepEqual(order(["Valencia Street", "The Valencia Room"], [], add, "valencia"), [["here", "Valencia Street", "The Valencia Room"], ["others", "add"]]);
  assert.deepEqual(order(["Paris Baguette"], ["Paris"], [], "paris"), [["others", "Paris"], ["here", "Paris Baguette"]]);
  assert.deepEqual(order(["Paris Baguette"], ["Paris"], [], "par"), [["here", "Paris Baguette"], ["others", "Paris"]]);
  // The same name here wins, and a long list here leaves the rest in sight.
  assert.deepEqual(order(["Lincoln"], ["Lincoln"], [], "lincoln")[0][0], "here");
  assert.equal(order(Array.from({ length: 12 }, (_, i) => `Cafe ${i}`), ["Cafe City"], [], "cafe")[0].length, 9);
  // A city beats a shop with its name, but not a landmark.
  const first = (here, there) => grouped({ title: "here", rows: [{ name: "Barcelona", look: here }] }, { title: "others", rows: [{ name: "Barcelona", look: there }] }, [], "barcelona")[0].title;
  assert.equal(first("shop", "city"), "others"); assert.equal(first("landmark", "city"), "here"); assert.equal(first("city", "landmark"), "here"); assert.equal(first("shop", "landmark"), "here");
  // Shops come last, and a long list keeps some of them.
  const mixed = grouped({ rows: [["landmark", 1], ["street", 3], ["building", 4], ["shop", 4]].flatMap(([look, n]) => Array.from({ length: n }, (_, i) => ({ name: `Union ${look} ${i}`, look }))) }, { rows: [{ name: "Union City", look: "city" }] }, [], "union")[0].rows;
  assert.deepEqual([mixed.length, mixed.filter((r) => r.look === "shop").length, mixed[0].look], [8, 2, "landmark"]);
  assert.deepEqual(order([], [], add, "atlantis"), [["others", "add"]]);
  assert.equal(titled("new york"), "New York");
});
test("of shops that fit equally well the closest comes first", () => {
  const at = [37.79, -122.4], list = [["Blue Bottle", [37.7, -122.4]], ["Blue Bird", [37.791, -122.4]], ["Old Blue", [37.79, -122.4]]].map(([name, spot]) => entry({ name, spot }, [name])), names = find(list, "blue", true, (s) => metersTo(s.spot, at)).found.map((s) => s.name);
  assert.deepEqual(names, ["Blue Bird", "Blue Bottle", "Old Blue"]);
});
test("distances are in miles only where roads are, and only in English", () => {
  assert.equal(distance(3218.7, "en", inMiles("us/boston", "en")), "2 mi"); assert.equal(distance(61, "en", true), "200 ft");
  assert.equal(distance(3218.7, "de", inMiles("us/boston", "de")), "3,2 km"); assert.equal(distance(344, "en", inMiles("fr/paris", "en")), "340 m");
});
test("streets come from the street signs where nothing else names them", () => {
  const streets = onSigns({ names: [["Valencia Street"], ["16th Street"], ["동소문로", "Dongsomun-ro"]], corners: [[37.7649, -122.4216, 0, 0, 1, 90], [37.7633, -122.4215, 0, 0, 2, 90], [1, 2, 0, 0, 0, 0]] });
  assert.deepEqual(streets.map((s) => [s.name, s.spots.length]), [["Valencia Street", 3], ["16th Street", 1], ["동소문로", 1]]);
  assert.equal(streets[2].also, "Dongsomun-ro");
});
test("scripts without spaces fit in the middle of a name", () => {
  const list = [entry("tower", ["東京タワー"])];
  assert.deepEqual(find(list, "タワー").found, ["tower"]);
});
test("counts mistakes in the beginning of a word", () => {
  assert.equal(slips("eifel", "eiffel", 1), 1);
  assert.equal(slips("starbcuks", "starbucks", 2), 1);
  assert.equal(slips("harrods", "harrisons", 1), null);
});
test("shops keep their names, kinds, spots and addresses in the small file", () => {
  const shops = [{ name: "B", kind: "cafe", at: [40.77403, -73.95976] }, { name: "A", kind: "bar", at: [40.7, -74], address: "1 Main Street" }, { name: "B", kind: "cafe", at: [40.75125, -73.97321] }];
  const rows = shopRows(JSON.parse(JSON.stringify(shopList(shops))));
  assert.deepEqual(rows, [{ name: "A", kind: "bar", spots: [[40.7, -74]], addresses: ["1 Main Street"] }, { name: "B", kind: "cafe", spots: [[40.77403, -73.95976], [40.75125, -73.97321]], addresses: [] }]);
  assert.deepEqual(closest(rows[1].spots, [40.7512, -73.973]), [40.75125, -73.97321]);
});
test("search keeps the English shop name when a storefront has a local label", () => {
  const list = shopList([{ name: "Insadong Geujib", signName: "인사동그집", kind: "restaurant", at: [37.57445, 126.98454] }]);
  assert.deepEqual(list.names, ["Insadong Geujib"]);
});
test("a large city's shops are searched within a few frames", () => {
  const { shops } = JSON.parse(readFileSync(new URL("fr/paris/street.json", root), "utf8")), list = shopRows(shopList(shops)).map((s) => entry(s.name, [s.name]));
  const start = performance.now();
  for (const q of ["starbcuks", "boulangerei", "monoprx"]) assert.ok(find(list, q).found.length, q);
  assert.ok((performance.now() - start) / 3 < 250);
});
