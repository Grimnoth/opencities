import assert from "node:assert/strict";
import test from "node:test";
import { ownOf, plain, sizeOf, tell, withoutImports } from "../src/lib/pull.ts";

const places = [{ id: "ca/vancouver", name: "Vancouver" }, { id: "us/boston", name: "Boston" }];
const works = { "ca/vancouver/buildings/w1": { name: "Vancouver House", id: "w1", size: 9 }, "ca/vancouver/models/vh": { name: "Vancouver House", id: "w1", size: 50 }, "ca/vancouver/buildings/w2": { name: "The Stack", id: "w2", size: 3 }, "ca/vancouver/buildings/w3": { name: "Canada Place", id: "w3", size: 20 }, "ca/vancouver/bridges/lions-gate": { name: "Lions Gate Bridge", id: "lions-gate", size: 0 }, "us/boston/businesses/cafe": { name: "Example Cafe", id: "cafe", size: 0 } };
const say = (files, title = "A title") => { const t = tell("ana", title, files.map(([status, f]) => ({ status, filename: f })), works, places); return [t.title, t.made, t.place]; };
const v = (f) => `places/ca/vancouver/${f}.json`;

test("a new place is put on the map, with its most detailed building named", () => {
  assert.deepEqual(say([["added", v("place")], ["added", v("buildings/w2")], ["added", v("buildings/w3")], ["added", v("scene")]]), ["ana put Vancouver on the map", "Canada Place and 1 more, in 3D", "ca/vancouver"]);
});
test("a place that came in from main stays with the person who made it", () => {
  const files = ["ca/vancouver/place", "ca/vancouver/buildings/w3", "us/boston/place", "us/boston/buildings/w9"].map((f) => ({ status: "added", filename: `places/${f}.json` }));
  const maker = (user, id, pulls = [1]) => ({ user, pulls, places: [{ place: { id }, did: { added: 1 } }] }), ana = maker("Ana", "ca/vancouver"), kept = (...people) => ownOf("ana", files, people).length;
  assert.deepEqual(ownOf("ana", files, [ana, maker("ben", "us/boston")]), files.slice(0, 2));
  assert.equal(tell("ana", "Add Vancouver", ownOf("ana", files, [ana, maker("ben", "us/boston")]), works, places).title, "ana put Vancouver on the map");
  assert.equal(kept(ana, maker("ben", "us/boston"), maker("ana", "us/boston")), 4, "two people made it together");
  assert.equal(kept(ana, maker("Ana Lima", "us/boston", [])), 4, "a name without pull requests may be theirs");
  assert.equal(kept(ana), 4, "nobody is credited");
});
test("one building is named, whether it is new or polished", () => {
  assert.deepEqual(say([["added", v("buildings/w1")], ["added", v("models/vh")]]), ["ana built Vancouver House", "Vancouver, in 3D", "ca/vancouver"]);
  assert.equal(say([["modified", v("buildings/w1")], ["modified", v("scene")]])[0], "ana polished Vancouver House");
  assert.equal(say([["added", "places/us/boston/businesses/cafe.json"]])[0], "ana added Example Cafe");
});
test("several are counted, and the first two named", () => {
  assert.deepEqual(say([["added", v("buildings/w1")], ["added", v("buildings/w2")], ["added", v("buildings/w3")]]), ["ana built 3 buildings in Vancouver", "Canada Place, Vancouver House and 1 more, in 3D", "ca/vancouver"]);
  assert.equal(say([["added", v("buildings/w1")], ["modified", v("bridges/lions-gate")]])[0], "ana improved 2 landmarks in Vancouver");
});
test("everything else says what the pull request was called", () => {
  assert.deepEqual(say([["modified", "packages/opencities/src/engine/build.ts"], ["modified", v("scene")]], "Add a night view"), ["ana improved OpenCities", "Add a night view", null]);
  assert.deepEqual(say([["modified", v("scene")]], "Raise the bridges"), ["ana improved Vancouver", "Raise the bridges", "ca/vancouver"]);
  assert.ok(say([], "word ".repeat(60))[1].length <= 85);
  assert.equal(say([["removed", v("buildings/w1")]])[0], "ana improved OpenCities");
});
test("long names get smaller letters on a certificate", () => {
  assert.equal(sizeOf("gdilla", "put Vancouver on the map"), 92);
  assert.equal(sizeOf("Grimnoth", "put Philadelphia on the map"), 78);
  assert.equal(sizeOf("gdilla", "built Vancouver House"), 78);
  assert.ok(sizeOf("ana", "built the Philadelphia Museum of Art and Rodin Sculpture Garden Pavilion") < 78);
  assert.ok(sizeOf("ana", `built ${"x".repeat(30)}`) < 62);
});
test("a title loses a programmer's prefix, and nothing else", () => {
  assert.equal(plain("fix(roam): keep bridge crossings on the road"), "Keep bridge crossings on the road");
  assert.equal(plain("feat!: add Oakland"), "Add Oakland");
  for (const title of ["Boston: add shops", "Fix the bridges", "Add a night view", "fix:"]) assert.equal(plain(title), title);
});

test("a postcard shows the thing the headline names first, a new place's opening view, or nothing in particular", () => {
  const shows = (files) => tell("ana", "A title", files.map(([status, f]) => ({ status, filename: f })), works, places).shows;
  // The model is the more detailed file of Vancouver House, so the postcard frames it.
  assert.deepEqual(shows([["modified", v("buildings/w1")], ["added", v("models/vh")], ["added", v("buildings/w2")]]), { place: "ca/vancouver", work: "ca/vancouver/models/vh" });
  assert.deepEqual(shows([["added", v("place")], ["added", v("buildings/w3")]]), { place: "ca/vancouver" });
  // Its words name the place, not what changed in it, so no picture could show what changed.
  assert.deepEqual(shows([["modified", v("scene")]]), { places: ["ca/vancouver"] });
  assert.deepEqual(shows([["modified", v("signs")], ["modified", "places/us/boston/signs.json"], ["modified", "site/src/app/page.tsx"]]), { places: ["ca/vancouver", "us/boston"] });
  assert.deepEqual(shows([["modified", "site/src/app/page.tsx"]]), { places: [] });
});
test("an imported building is its maker's work, not that of whoever opened the pull request", () => {
  const file = (status, f) => ({ status, filename: `places/us/boston/${f}.json` }), all = { "us/boston/models/hall": { name: "Hall", id: "w5", size: 9, by: "Some-Studio", imported: true }, "us/boston/buildings/w6": { name: "Inn", id: "w6", size: 2, by: "ana" } };
  const hall = file("added", "models/hall"), inn = file("added", "buildings/w6"), map = file("modified", "scene"), details = file("modified", "place"), code = { status: "modified", filename: "site/x.ts" };
  const left = (user, ...files) => withoutImports(user, files, all);
  assert.equal(left("ana", hall, map, details), null, "she only brought it here");
  assert.deepEqual(left("ana", hall, inn, map), [inn, map], "her own building stays");
  assert.deepEqual(left("ana", hall, code), [code]);
  assert.deepEqual(left("some-studio", hall, map), [hall, map], "the maker brought it");
  assert.deepEqual(left("ana", file("modified", "models/hall")), [file("modified", "models/hall")], "she improved it later");
  assert.deepEqual(left("ana", map, details), [map, details], "nothing was imported");
});
