import assert from "node:assert/strict";
import { test } from "node:test";
import { boxReason, countryNames, importsOf, dataReasons, judgeVersion, pathReasons, statusReasons, summaryOf } from "../scripts/place-lane.mjs";

const add = (path, text) => ({ path, change: "ADDED", mode: "100644", text });
const none = () => false;
const FROM = "pull_request /william-wei-zhu/opencities/actions/workflows/check.yml";
const green = { checks: ["places", "tests", "build"].map((name) => ({ name, result: "SUCCESS", app: "github-actions", from: FROM })), review: "SUCCESS" };
const landmarks = Array.from({ length: 5 }, (_, i) => ({ id: `w${i}`, name: `L${i}` }));
const place = (more = {}) => JSON.stringify({ name: "Turku", center: [60.45, 22.27], maintainers: ["ann"], landmarks, ...more });

test("a new place with only its own data files fits the paths", () => {
  const r = pathReasons([add("places/fi/turku/place.json"), add("places/fi/turku/scene.json"), add("places/fi/turku/buildings/w1.json"), add("places/fi/turku/near/w1-small.bin")], none);
  assert.deepEqual(r.reasons, []);
  assert.equal(r.id, "fi/turku");
  assert.equal(r.fresh, true);
});

test("anything outside the place, or a second place, needs a person", () => {
  assert.match(pathReasons([add("places/fi/turku/place.json"), add("site/src/x.ts")], none).reasons[0], /outside the place/);
  assert.match(pathReasons([add("places/fi/turku/place.json"), add("places/fi/oulu/place.json")], none).reasons[0], /2 places/);
  assert.match(pathReasons([add("README.md")], none).reasons[0], /no place/);
});

test("an unknown kind of file, a link or a deletion in a new place need a person", () => {
  const r = pathReasons([add("places/fi/turku/place.json"), add("places/fi/turku/run.sh"), { ...add("places/fi/turku/facts.json"), mode: "120000" }], none);
  assert.equal(r.reasons.length, 2);
  const live = pathReasons([{ path: "places/fi/turku/facts.json", change: "DELETED", mode: "" }], () => true);
  assert.match(live.reasons.join(), /deletes/);
  assert.match(pathReasons([{ path: "places/fi/turku/place.json", change: "MODIFIED", mode: "100644" }], none).reasons[0], /doesn't have yet/);
});

test("a place's own new code is allowed in place but always named for a person", () => {
  const r = pathReasons([add("places/fi/turku/place.json"), add("packages/opencities/src/builder/cities/fi-turku.mjs"), add("site/scripts/art/turku-castle.mjs")], none);
  assert.equal(r.code.length, 2);
  assert.ok(r.reasons.every((x) => /a person reads it/.test(x)));
  assert.match(pathReasons([add("places/fi/turku/place.json"), { ...add("packages/opencities/src/builder/cities/fi-turku.mjs"), change: "MODIFIED" }], none).reasons.join(), /other pull requests made/);
  assert.match(pathReasons([add("places/fi/turku/place.json"), add("packages/opencities/src/builder/cities/fi-oulu.mjs")], none).reasons[0], /outside the place/);
});

test("a builder file's box must hold its place alone", () => {
  const text = "export default {\n  box: [60.4, 22.2, 60.5, 22.4],\n};";
  assert.equal(boxReason(text, [60.45, 22.27], {}, {}), null);
  assert.match(boxReason(text, [61, 22.27], {}, {}), /center/);
  assert.match(boxReason(text, [60.45, 22.27], {}, { "fi/kaarina": [60.41, 22.38] }), /fi\/kaarina/);
  assert.match(boxReason(text, [60.45, 22.27], { "x.mjs": [60.49, 22.39, 60.6, 22.5] }, {}), /touches/);
  assert.match(boxReason("export default {}", [60.45, 22.27], {}, {}), /no box/);
});

test("data: five landmarks, its author as maintainer and credit, no private or closed things", () => {
  const ctx = { id: "fi/turku", fresh: true, author: "ann", country: "fi" };
  assert.deepEqual(dataReasons([add("places/fi/turku/place.json", place())], ctx), []);
  assert.match(dataReasons([add("places/fi/turku/place.json", place({ landmarks: landmarks.slice(1) }))], ctx).join(), /five/);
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

test("checks must pass on GitHub's own runs, and Claude must be sure", () => {
  assert.deepEqual(statusReasons(green), []);
  assert.match(statusReasons({ ...green, review: "PENDING", said: "Claude isn't sure, so a person decides" }).join(), /claude-review: unsure/);
  assert.match(statusReasons({ ...green, mergeable: "UNKNOWN" }).join(), /hasn't said/);
  assert.deepEqual(statusReasons({ ...green, mergeable: "MERGEABLE" }), []);
  assert.match(statusReasons({ ...green, asked: [{ state: "CHANGES_REQUESTED" }] }).join(), /asks for changes/);
  assert.match(statusReasons({ ...green, checks: green.checks.map((c) => ({ ...c, from: "push x" })) }).join(), /"places" didn't run/);
  assert.equal(statusReasons({ ...green, draft: true, labels: ["hold"], conflicts: true }).length, 3);
});

test("a whole version: in the lane only with no reason at all, and rules that changed on main count", () => {
  const main = { live: none, centers: {}, boxes: {} }, files = [add("places/fi/turku/place.json", place())];
  assert.equal(judgeVersion({ files, stale: [], main, author: "ann", status: green }).inLane, true);
  const old = judgeVersion({ files, stale: ["packages/opencities/src/check.mjs"], main, author: "ann", status: green });
  assert.equal(old.inLane, false);
  assert.match(old.kinds.rules[0], /run again on main/);
  assert.match(summaryOf([{ number: 1, title: "Add Turku", place: "fi/turku", fresh: true, inLane: true, reasons: [] }]), /1 of 1/);
});

test("the rules are what the checks import, followed file by file", () => {
  const files = { "a/check.mjs": 'import { x } from "./b/x.mjs";\nimport y from "../y.ts";', "a/b/x.mjs": 'export { z } from "./z.mjs";', "a/b/z.mjs": "", "y.ts": 'const k = await import("./k.ts");', "k.ts": "" };
  assert.deepEqual(importsOf((p) => files[p] ?? null, ["a/check.mjs"]).sort(), ["a/b/x.mjs", "a/b/z.mjs", "a/check.mjs", "k.ts", "y.ts"]);
});

test("deleting a file in a live place, or changing its style, goes to a person", () => {
  const live = () => true, gone = { path: "places/fi/turku/buildings/w1.json", change: "DELETED", mode: "100644" };
  assert.match(pathReasons([gone], live).reasons.join(), /deletes/);
  const files = [{ ...add("places/fi/turku/place.json", place({ style: "nordic" })), change: "MODIFIED" }];
  assert.match(dataReasons(files, { id: "fi/turku", fresh: false, author: "ann", country: "fi", before: { style: "warm" } }).join(), /style/);
  assert.doesNotMatch(dataReasons(files, { id: "fi/turku", fresh: false, author: "ann", country: "fi", before: { style: "nordic" } }).join(), /style/);
});

test("the summary keeps a pull request's own words on one line and lists those it couldn't read", () => {
  const s = summaryOf([{ number: 2, place: "fi/turku", inLane: false, reasons: ["x\n::error::y | z"] }, { number: 3, unread: true, inLane: false, reasons: ["it couldn't be read: boom"] }]);
  assert.doesNotMatch(s, /\n::error/);
  assert.match(s, /couldn't be read.*#3/);
});
