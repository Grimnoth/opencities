import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { nameInFacts } from "../src/builder/tour.mjs";
import { adviseOn, asBefore, checkContribution, citesWiki, isImported, placesTouched, swellAt } from "../src/changed.mjs";
import { sizeLine } from "../src/check.mjs";

const height = { value: 20, source: "https://example.org/a", checked: "2026-12-25" }, year = { ...height, value: 1931 };
const b = { id: "w1", name: "Hall", by: "someone", facts: { height }, shapeSources: ["https://commons.wikimedia.org/wiki/File:Hall.jpg"] };
const said = (x, old, who) => checkContribution(x, old, who).join("; ");

test("new facts are left to the site, unless they correct it", () => {
  assert.equal(said(b), "");
  assert.match(said({ ...b, facts: { height, year } }), /remove year/);
  assert.equal(said({ ...b, facts: { height, year: { ...year, corrects: "the site said 1913" } } }), "");
  assert.match(said({ ...b, facts: { height, year: { ...year, corrects: " " } } }), /remove year/);
});

test("facts from before the rule stay, and a changed one counts as new", () => {
  const old = { ...b, facts: { height, year } };
  assert.equal(said({ ...old, name: "Town Hall" }, old), "");
  assert.match(said({ ...old, facts: { height, year: { ...year, value: 1932 } } }, old), /remove year/);
});

test("Wikipedia is noticed and never fails", () => {
  const wiki = "https://en.wikipedia.org/wiki/Hall", cites = { ...b, facts: { height: { ...height, source: wiki } } };
  assert.equal(said(cites), "");
  assert.ok(citesWiki(cites));
  assert.ok(citesWiki({ ...b, shapeSources: [wiki] }));
  assert.ok(citesWiki({ source: "https://www.wikidata.org/wiki/Q1" }));
  assert.ok(!citesWiki(cites, cites), "it was there before");
  assert.ok(!citesWiki(b), "photos on Commons are fine");
  assert.ok(!citesWiki({ ...b, shapeSources: ["https://notwikipedia.org/a"] }));
});

test("a landmark without a name gets the one from the tour", () => {
  const folder = mkdtempSync(join(tmpdir(), "names-")), read = () => JSON.parse(readFileSync(join(folder, "facts.json"), "utf8"));
  writeFileSync(join(folder, "place.json"), JSON.stringify({ landmarks: [{ id: "w1", name: "Hall", wikidata: "Q1" }, { id: "w2", name: "Tower" }, { id: "w3", name: "Bridge" }] }));
  writeFileSync(join(folder, "facts.json"), JSON.stringify({ w1: { height: 5 }, w2: { name: "Old Tower" } }));
  assert.deepEqual(nameInFacts(folder), ["Hall", "Bridge"]);
  assert.deepEqual(read(), { w1: { name: "Hall", height: 5, wikidata: "Q1" }, w2: { name: "Old Tower" }, w3: { name: "Bridge" } });
  assert.deepEqual(nameInFacts(folder), []);
  rmSync(folder, { recursive: true });
});

test("the author gets the credit", () => {
  assert.equal(said(b, null, { author: "Someone" }), "");
  assert.match(said(b, null, { author: "other" }), /"by" is someone, but other/);
  assert.equal(said(b, null, { author: "other", maintainers: ["other", "someone"] }), "");
  assert.equal(said({ ...b, by: "william-wei-zhu" }, null, { author: "other" }), "");
  // A 3D model that someone else imported credits its maker, and only when the repository is theirs.
  const model = { id: "hall", by: "Some-Studio", source: "https://github.com/some-studio/city-3d", faces: [] };
  assert.equal(said(model, null, { author: "other" }), "");
  assert.equal(isImported(model), true);
  for (const x of [{ ...model, by: "someone" }, { ...model, source: "https://github.com/some-studio/opencities/blob/main/hall.mjs" }, { ...b, source: undefined }]) assert.equal(isImported(x), false);
  for (const x of [{ ...model, by: "someone" }, { ...model, source: "https://github.com/some-studio" }, { ...model, source: "https://example.org/?https://github.com/some-studio/city-3d" }, { ...b, by: "some-studio", source: model.source }]) assert.match(said(x, null, { author: "other" }), /"by" is/);
  assert.equal(said(b, b, { author: "other" }), "");
});

test("a false hill is seen, and a slope isn't", () => {
  const across = 41, half = 1000, grid = (f) => { let last = 0; return { half, across, steps: Array.from({ length: across * across }, (_, k) => { const h = Math.round(f(k % across, Math.floor(k / across)) * 10), d = h - last; last = h; return d; }) }; };
  assert.equal(Math.round(swellAt(grid((i, j) => (Math.hypot(i - 20, j - 20) < 3 ? 30 : 0)), [0, 0])), 30);
  assert.ok(swellAt(grid((i) => i * 5), [0, 0]) <= 0);
});

test("a landmark without its own shape is only an idea", () => {
  const landmarks = ["w1", "w2", "w3"].map((id) => ({ id, name: id, wikidata: "Q1", names: { es: id } })), square = (x) => [[[x, 0], [x + 20, 0], [x + 20, 20], [x, 20]]];
  const { look, ideas } = adviseOn({ kind: "city", center: [40, -75], landmarks }, {}, { outlines: new Map([["w1", square(0)], ["w2", square(100)], ["w3", square(5000)]]), shaped: new Set(["w1"]) });
  assert.deepEqual(ideas, ["w2", "w3"]);
  assert.equal(look.length, 1);
  assert.match(look[0], /w1 and w2 are 50 m apart/);
});

test("a map that left out many of its houses says so, and one that joined them into blocks doesn't", () => {
  const advice = (counts, scene) => adviseOn({ kind: "city", center: [40, -75], counts }, scene, { outlines: new Map(), shaped: new Set() }).look.length;
  assert.deepEqual([advice({ mapped: 159179, drawn: 40625 }, {}), advice({ mapped: 159179, drawn: 40625 }, { joinedFrom: 40000 }), advice({ mapped: 45000, drawn: 40625 }, {}), advice(undefined, {})], [1, 0, 0, 0]);
});

test("a pull request checks its own places, and every place once shared code changes", () => {
  assert.deepEqual(placesTouched(["places/th/nan/scene.json", "places/th/nan/models/w1.json", "places/it/rome/place.json", "packages/opencities/src/builder/cities/th-nan.mjs", "BUILDING.md", "site/src/app/page.tsx"]), ["places/it/rome", "places/th/nan"]);
  assert.deepEqual(placesTouched(["AGENTS.md"]), []);
  for (const shared of ["packages/opencities/src/check.mjs", "packages/opencities/src/engine/styles.ts", "examples/links.json", "package-lock.json", ".github/workflows/check.yml"]) assert.equal(placesTouched(["places/th/nan/scene.json", shared]), null, shared);
});

test("a changed place says how large it is, what the change adds and what is allowed", () => {
  const limits = { download: 10, shapes: 250 };
  assert.equal(sizeLine({ download: 3.44, shapes: 84 }, { download: 3.1, shapes: 96.5 }, limits), "To open it, a visitor downloads 3.4 MB, 0.3 MB more than before (goal: at most 10). Its shapes take 84.0 MB, 12.5 MB less than before (at most 250) of graphics memory.");
  assert.match(sizeLine({ download: 3.44, shapes: 84 }, { download: 3.42, shapes: 84 }, limits), /3\.4 MB, as before \(.*84\.0 MB, as before/);
  assert.doesNotMatch(sizeLine({ download: 3.44, shapes: 84 }, null, limits), /before/, "a new place has nothing to compare with");
});

test("a place is read as it was, and neither the files nor what git has staged change", () => {
  const at = mkdtempSync(join(tmpdir(), "changed-")), back = process.cwd(), git = (...a) => execFileSync("git", ["-c", "user.name=a", "-c", "user.email=a@example.com", ...a], { cwd: at, encoding: "utf8" });
  const put = (f, text) => { mkdirSync(join(at, f, ".."), { recursive: true }); writeFileSync(join(at, f), text); };
  try {
    git("init", "-q"); put("places/us/a/place.json", "old"); put("places/us/a/buildings/w1.json", "gone later"); put("places/us/b/place.json", "other"); git("add", "-A"); git("commit", "-qm", "1");
    put("places/us/a/place.json", "new"); rmSync(join(at, "places/us/a/buildings"), { recursive: true }); put("places/us/c/place.json", "added"); git("add", "places/us/a/place.json");
    const status = git("status", "--porcelain"); process.chdir(at);
    let was;
    assert.deepEqual(asBefore("HEAD", "places/us/a", (f) => { was = f; return [readdirSync(f).sort(), readFileSync(join(f, "place.json"), "utf8")]; }), [["buildings", "place.json"], "old"]);
    assert.ok(!existsSync(was), "nothing is left behind");
    assert.equal(asBefore("HEAD", "places/us/c", () => assert.fail("it is new")), null);
    assert.equal(git("status", "--porcelain"), status); assert.equal(readFileSync(join(at, "places/us/a/place.json"), "utf8"), "new");
  } finally { process.chdir(back); rmSync(at, { recursive: true, force: true }); }
});
