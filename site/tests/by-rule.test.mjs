import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { ownSecondRead, readPull, smallOnes } from "../scripts/auto-merge.mjs";
import { byRule, insideAsks, rulesOnce, worthReading } from "../scripts/by-rule.mjs";
import { READING } from "../scripts/claude-review.mjs";
import { clearWords, pullUrl } from "../scripts/clearing.mjs";
import { CHOICES, ruleContext, RULES_AT, RULES_URL, rulesOf, ruleWords } from "../scripts/kinds.mjs";

const day = (n) => `2026-12-${n}T10:00:00Z`, list = (...nodes) => ({ totalCount: nodes.length, nodes });
const rule = (kind, on = true) => ({ context: ruleContext(kind), state: on ? "SUCCESS" : "FAILURE", description: ruleWords(kind, on, "ann"), targetUrl: RULES_URL, createdAt: day(20), creator: { login: "ann", __typename: "User" } });
const people = new Map([["ann", "all"], ["mia", "places"]]);
/** What people chose: every kind in `on` lands by itself. */
const chose = (on, more = {}) => async () => ({ people, rules: { ...rulesOf([rule("small", on.includes("small")), ...on.filter((k) => k !== "small").map((k) => rule(k))], people), ...(more.first && { first: more.first }) }, back: more.back ?? [], secondRead: more.secondRead ?? true });

const pull = (paths, more = {}) => ({ number: 7, author: { login: "cat" }, headRefOid: "a", files: list(...paths.map((path) => ({ path, changeType: "MODIFIED" }))), ...more });
const ask = (paths, on, { chosen, texts = {}, old = {}, mode = "100644", second = async () => null, how = {}, ...more } = {}) => byRule(pull(paths, more), {
  rules: chose(on, chosen), changed: paths.map((path) => ({ path, mode: "100644" })), main: "m", have: async (_, __, ids) => new Set(ids.filter((id) => id !== "us/oslo")), second,
  read: async () => paths.map((path) => ({ path, change: "MODIFIED", mode, text: texts[path] ?? (path.endsWith(".json") ? "{}" : "words") })), texts: async () => new Map(Object.entries(old)), ...how,
});
const why = async (...a) => (await ask(...a))?.why ?? null;
/** A translation lands by itself whoever its author is, and a guide doesn't. */
const FRENCH = "site/src/i18n/fr.json";

test("a kind that somebody chose goes on to the checks, and any other asks a person", async () => {
  assert.deepEqual(await ask([FRENCH], ["words"]), { why: null, kinds: ["words"] });
  assert.deepEqual(await ask([FRENCH, "places/us/boston/scene.json"], ["words", "map"]), { why: null, kinds: ["words", "map"] });
  assert.equal(await ask(["places/us/boston/buildings/w1.json"], ["small"]), null);
  assert.match(await why(["places/us/boston/buildings/w1.json"], []), /small changes ask a person/);
  assert.match(await why([FRENCH], ["map"]), /guides and words ask/);
  assert.match(await why([FRENCH, "places/us/boston/scene.json"], ["words"]), /map and facts ask/);
  for (const path of ["LICENSE", "package.json", "docs/reviewing.md", ".github/workflows/check.yml", "site/scripts/by-rule.mjs"]) assert.match(await why([path], CHOICES), /always asks/, path);
  assert.match(await why(["places/us/oslo/scene.json"], CHOICES), /adds a place/);
  for (const login of ["cat", "mia"]) assert.match(await why(["site/src/lib/badge.ts"], CHOICES, { author: { login } }), /can't merge everything/);
});
test("a guide lands by itself only by somebody who can merge everything, and a translation by anybody", async () => {
  const lands = { why: null, kinds: ["words"] }, guides = ["README.md", "BUILDING.md", "STYLE.md", "docs/package.md", "docs/contributing/README.fr.md"];
  for (const path of guides) {
    for (const login of ["cat", "mia"]) assert.match(await why([path], CHOICES, { author: { login } }), /changes a guide.*can't merge everything/, `${login} ${path}`);
    assert.deepEqual(await ask([path], ["words"], { author: { login: "Ann" } }), lands, path);
  }
  for (const login of ["cat", "mia", "ann"]) assert.deepEqual(await ask([FRENCH], ["words"], { author: { login } }), lands, login);
  assert.match(await why([FRENCH, "BUILDING.md"], CHOICES), /can't merge everything/);
  assert.deepEqual(await ask([FRENCH, "BUILDING.md"], ["words"], { author: { login: "ann" } }), lands);
});
test("one that somebody wants to see first waits, also when it takes a change back, and so does a kind after one of it was taken back", async () => {
  for (const paths of [[FRENCH], ["places/us/boston/buildings/w1.json"]]) assert.match(await why(paths, CHOICES, { chosen: { first: [7] } }), /asked about it first/);
  assert.match(await why(["LICENSE"], [], { chosen: { first: [7] }, how: { back: true } }), /asked about it first/);
  assert.equal(await ask(["LICENSE"], [], { how: { back: true } }), null);
  assert.match(await why([FRENCH], ["words"], { chosen: { back: [{ number: 5, kinds: ["words"], at: Date.parse(day(21)) }] } }), /#5 was taken back/);
});
test("only plain files that GitHub lists in full, and that git agrees with", async () => {
  const one = [FRENCH], says = (more) => why(one, ["words"], more), node = { path: one[0], changeType: "MODIFIED" };
  assert.match(await says({ files: { totalCount: 61, nodes: [node] } }), /always asks/);
  for (const changeType of ["DELETED", "RENAMED", "COPIED", "CHANGED", null]) assert.match(await says({ files: list({ ...node, changeType }) }), /always asks/, changeType);
  for (const mode of ["100755", "120000", ""]) assert.match(await says({ mode }), /link or a program/);
  assert.match(await says({ how: { changed: null } }), /cleanly/);
  assert.match(await says({ how: { changed: [{ path: FRENCH, mode: "100644" }, { path: "package.json", mode: "100644" }] } }), /package\.json, which isn't among/);
  assert.match(await says({ how: { changed: [{ path: FRENCH, mode: "000000" }] } }), /isn't among/);
  assert.match(await says({ how: { read: async () => [] } }), /just changed/);
});
test("site and map code needs the second read too", async () => {
  const code = ["site/src/lib/badge.ts"], mine = { author: { login: "Ann" } };
  assert.deepEqual(await ask(code, ["code"], mine), { why: null, kinds: ["code"] });
  assert.match(await why(code, ["code"], { ...mine, second: async () => "the second read hasn't passed it" }), /second read hasn't/);
  let asked = 0; const second = async () => { asked++; return null; };
  assert.match(await why(code, ["code"], { ...mine, second, chosen: { secondRead: false } }), /switched off/);
  await ask([FRENCH], ["words"], { second }); await ask(code, ["code"], { ...mine, second, how: { quick: true } });
  assert.equal(asked, 0);
});

const inside = (path, text, old, author = "cat") => insideAsks([{ path, text }], new Map(old === undefined ? [] : [[path, old]]), author);
test("what is inside the files of a place can ask a person", () => {
  const at = "places/us/boston/", place = { name: "Boston", style: "boston", landmarks: [1, 2, 3, 4, 5], maintainers: ["ann"], private: ["w1"], country: "us" }, says = (more) => inside(`${at}place.json`, JSON.stringify({ ...place, ...more }), JSON.stringify(place));
  assert.equal(says({ view: { rise: 0.3 } }), null);
  for (const [key, value] of [["private", []], ["private", undefined], ["maintainers", ["cat"]], ["approved", "x"], ["country", "ca"]]) assert.match(says({ [key]: value }), new RegExp(`changes "${key}"`));
  assert.match(says({ style: "other" }), /style/); assert.match(says({ landmarks: [] }), /one to five landmarks/);
  assert.match(inside(`${at}place.json`, "{", JSON.stringify(place)), /changes "text"/);
  assert.match(inside(`${at}about.json`, JSON.stringify({ a: "me@example.org" }), "{}"), /email/);
  assert.match(inside(`${at}style.json`, JSON.stringify({ a: "https://www.google.com/maps/x" }), "{}"), /closed map/);
  const by = (who) => JSON.stringify({ by: who });
  assert.equal(inside(`${at}models/tower.json`, by("mia"), by("mia")), null);
  assert.equal(inside(`${at}models/tower.json`, by("Cat")), null);
  for (const old of [undefined, by("cat")]) assert.match(inside(`${at}models/tower.json`, by("mia"), old), /isn't the pull request's author/);
  assert.equal(insideAsks([{ path: `${at}border.json`, text: null }], new Map(), "cat"), null);
  assert.match(insideAsks([{ path: `${at}scene.json`, text: null }], new Map(), "cat"), /scene\.json can't be read/);
});
test("a name, an address or other free text that main doesn't have for a building asks a person, whoever the author is, and never says it", () => {
  const at = "places/us/boston/", NAME = "The Zebulon Quimby House", STREET = "7 Made-up Lane";
  const main = {
    [`${at}facts.json`]: { w1: { name: "Town Hall", height: 20, website: "https://hall.example" }, w2: { name: "Old Mill", use: "house" } },
    [`${at}street.json`]: { source: "OpenStreetMap contributors", read: "2026-12-01", raised: { w3: 4 }, buried: [], shops: [{ id: "n1", name: "Example Cafe", kind: "cafe", at: [1, 2], address: "1 Main Street" }] },
    [`${at}about.json`]: { read: "2026-12-01", buildings: { w1: { address: "2 Main Street" } }, areas: [{ name: "Harbor", in: ["w1"] }] },
  };
  /** What a change to main's file `name` says, by the rule. */
  const says = (name, change, author) => { const now = structuredClone(main); change(now[`${at}${name}.json`]); return insideAsks([{ path: `${at}${name}.json`, text: JSON.stringify(now[`${at}${name}.json`]) }], new Map(Object.entries(main).map(([path, o]) => [path, JSON.stringify(o)])), author ?? "cat"); };
  for (const author of ["cat", "ann"]) for (const [name, change, id] of [
    ["facts", (o) => { o.w9 = { name: NAME, use: "house" }; }, "w9"], ["facts", (o) => { o.w2.name = NAME; }, "w2"], ["facts", (o) => { o.w2.name = "Town Hall"; }, "w2"], ["facts", (o) => { o.w2.alt_name = NAME; }, "w2"], ["facts", (o) => { o.w2.names = { fr: [NAME] }; }, "w2"],
    // The page of a building shows a use it has no word for as it is written, and the tools for agents pass on all three.
    ["facts", (o) => { o.w9 = { use: NAME }; }, "w9"], ["facts", (o) => { o.w2.use = NAME; }, "w2"], ["facts", (o) => { o.w2.use = "zebulon_quimby"; }, "w2"], ["facts", (o) => { o.w1.year = `1890, ${NAME}`; }, "w1"], ["facts", (o) => { o.w1.wikidata = NAME; }, "w1"],
    ["street", (o) => { o.shops.push({ id: "n9", name: NAME, kind: "shop", at: [1, 2] }); }, "n9"], ["street", (o) => { o.shops[0].address = STREET; }, "n1"], ["street", (o) => { o.raised.w3 = NAME; }, "w3"],
    ["about", (o) => { o.buildings.w2 = { address: STREET }; }, "w2"], ["about", (o) => { o.buildings.w1.address = STREET; }, "w1"], ["about", (o) => { o.areas.push({ name: NAME, in: ["w2"] }); }, ""],
  ]) {
    const no = says(name, change, author);
    assert.match(no, new RegExp(`${name}\\.json has a new name, address or description${id && ` for ${id}`}, and somebody`)); assert.doesNotMatch(no, /Quimby|Made-up/i);
  }
  for (const [name, change] of [
    ["facts", (o) => { o.w1.height = 31; o.w1.website = "https://new.example"; o.w1.wikidata = "Q1"; delete o.w2; }], ["facts", (o) => { delete o.w2.name; o.w5 = { height: 9, use: "yes", year: "1801...1850" }; }],
    ["street", (o) => { o.read = "2026-12-30"; o.raised.w4 = "bridge"; o.buried.push("w8"); o.shops[0].hours = "24/7"; delete o.shops[0].address; }], ["street", (o) => { o.shops = []; }],
    ["about", (o) => { o.buildings.w1.website = "https://hall.example"; o.buildings.w1.hours = "Mo-Fr"; o.areas[0].in.push("w2"); }], ["about", (o) => { o.buildings = {}; }],
  ]) assert.equal(says(name, change), null, name);
  // A place that has no such file yet gets every name for the first time.
  assert.match(inside(`${at}about.json`, JSON.stringify(main[`${at}about.json`])), /new name, address or description/);
  assert.equal(inside(`${at}about.json`, JSON.stringify({ buildings: {} })), null);
  assert.match(insideAsks([{ path: `${at}street.json`, text: null }], new Map(), "cat"), /street\.json can't be read/);
});
test("a new name asks a person in every file of a place that can hold one, unless main's facts have it", () => {
  const at = "places/us/boston/", NAME = "The Zebulon Quimby House", facts = new Map([[`${at}facts.json`, JSON.stringify({ w1: { name: "Town Hall" } })]]);
  const place = { name: "Boston", country: "us", sources: [], landmarks: [1, 2, 3, 4, 5].map((i) => ({ id: `w${i}`, name: `Sight ${i}` })) };
  const says = (name, now, old) => insideAsks([{ path: `${at}${name}.json`, text: JSON.stringify(now) }], new Map([...facts, ...(old ? [[`${at}${name}.json`, JSON.stringify(old)]] : [])]), "cat");
  const landmark = (name) => ({ ...place, landmarks: [{ id: "w1", name }, ...place.landmarks.slice(1)] }), NEW = /has a new name or other text/;
  for (const [name, now, old] of [
    ["place", landmark(NAME), place], ["place", { ...place, name: NAME }, place], ["place", { ...place, completed: [{ id: "w9", why: NAME }] }, place],
    ["models/tower", { id: "w1", name: NAME, by: "cat" }], ["signs", { names: ["Main St", NAME] }, { names: ["Main St"] }], ["road-facts", { names: [NAME] }, { names: [] }],
    ["scene", { labels: [NAME] }, { labels: [] }], ["lights", { verticals: [NAME] }, {}], ["rails", { lines: [{ name: NAME }] }, { lines: [] }], ["christmas", { [NAME]: 1 }, {}], ["scene", { labels: ["+1 555 123 4567"] }, {}],
    ["sights", { n5: { name: NAME } }, {}], ["interiors/w9", { id: "w9", name: NAME }], ["style", { walls: NAME }, {}], ["a-new-kind", { x: [NAME] }],
  ]) { const no = says(name, now, old); assert.match(no, NEW, name); assert.doesNotMatch(no, /Quimby/); }
  for (const [name, now, old] of [
    ["place", landmark("Town Hall"), place], ["place", { ...place, sources: [{ name: "Ann Example", used: "A photo" }] }, place],
    ["models/tower", { id: "w1", name: "Town Hall", by: "cat", notes: "Drawn by Ann from the plans", faces: [["#cdc3b1", "stone", 0, 1, 2]] }],
    ["scene", { models: [{ name: "town-hall" }, { name: "w-123-456-7890" }], deckPaths: [1], wall: "#cdc3b1" }, {}], ["signs", { names: ["Main St"] }, { names: ["Main St", "Elm St"] }],
  ]) assert.equal(says(name, now, old), null, name);
});
test("a building, bridge or business that comes with more than a small change asks about its new names", async () => {
  const at = "places/us/boston/", NAME = "The Zebulon Quimby House", old = { [`${at}facts.json`]: JSON.stringify({ w1: { name: "Town Hall" } }), [`${at}scene.json`]: "{}" };
  const said = { by: "cat", shapeSources: ["https://example.org/plans"], notes: "Drawn from the plans", facts: { height: { value: 9, source: "https://example.org/a", checked: "2026-12-01" } }, sections: [{ top: 9, wall: "#cdc3b1", windows: "auto" }] };
  for (const kind of ["buildings/w1", "bridges/old-bridge", "businesses/cafe"]) {
    const path = `${at}${kind}.json`, one = (name) => ({ [path]: JSON.stringify({ ...said, name }) });
    // Alone it is a small change, and those rules decide as they do today.
    assert.equal(await ask([path], CHOICES, { texts: one(NAME), old }), null, kind);
    const no = await why([path, `${at}scene.json`], ["small", "map"], { texts: one(NAME), old });
    assert.match(no, /has a new name or other text/, kind); assert.doesNotMatch(no, /Quimby/);
    assert.deepEqual(await ask([path, `${at}scene.json`], ["small", "map"], { texts: one("Town Hall"), old }), { why: null, kinds: ["small", "map"] }, kind);
  }
  // A whole place, with buildings of its own, always asks.
  assert.match(await why(["places/us/oslo/place.json", "places/us/oslo/buildings/w1.json"], CHOICES), /adds a place/);
});
test("words and code can ask a person too, but not for what main had before", () => {
  assert.match(inside("BUILDING.md", "a\nSee https://www.google.com/maps/x", "a"), /closed map/);
  assert.equal(inside("BUILDING.md", "b\nSee https://www.google.com/maps/x", "a\nSee https://www.google.com/maps/x"), null);
  for (const text of ["write to me@example.org", "call +48 501 234 567"]) assert.match(inside("STYLE.md", text, ""), /phone number or an email/);
  assert.match(inside("site/src/lib/badge.ts", "const k = process.env.KEY", ""), /settings/);
  assert.match(inside("site/src/i18n/fr.json", '{"privacy.live":"b"}', '{"privacy.live":"a"}'), /privacy/);
  assert.match(inside("site/src/i18n/fr.json", '{"account.in":"b"}', '{"account.in":"a"}'), /signing in/);
  // People paste these into a coding agent, which then does what they say.
  assert.match(inside("site/src/i18n/fr.json", '{"prompt.clone":"b"}', '{"prompt.clone":"a"}'), /coding agents/);
  assert.equal(inside("site/src/i18n/fr.json", '{"copy.prompt":"b","prompt.clone":"a"}', '{"copy.prompt":"a","prompt.clone":"a"}'), null);
  assert.match(insideAsks([{ path: "BUILDING.md", text: null }], new Map(), "cat"), /can't be read/);
  assert.match(inside("BUILDING.md", "x".repeat(2_000_001), ""), /large/);
});

/** GitHub's answers about the rules and what was taken back. */
const answers = (on, count = []) => async (q) => { count.push(q); return q.startsWith("object(") ? { object: { oid: RULES_AT, status: { contexts: on.map((k) => rule(k)) } } } : { pullRequests: { nodes: [], pageInfo: {} } }; };
test("without the variable RULES there are no rules, and with it each is asked once", async () => {
  const table = async () => people, count = [];
  for (const RULES of [undefined, "", "On", "off", "true"]) assert.equal(rulesOnce(table, answers([]), { RULES }), null);
  const rules = rulesOnce(table, answers(["words"], count), { RULES: "on" }), now = await rules(); await rules();
  assert.deepEqual([count.length, now.rules.kinds.words.on, now.rules.kinds.map.on, now.secondRead], [2, true, false, false]);
  assert.equal((await rulesOnce(table, answers([]), { RULES: "on", SECOND_READ: "on" })()).secondRead, true);
  // The trains read who may choose from the same table.
  const others = async () => new Map([["ann", "places"]]);
  assert.equal((await rulesOnce(others, answers(["words"]), { RULES: "on" })()).rules.kinds.words.on, false);
  await assert.rejects(rulesOnce(async () => { throw new Error("no table"); }, answers(["words"]), { RULES: "on" })(), /no table/);
});
test("a round also reads the ones whose kinds land by themselves", async () => {
  const seen = [], node = (number, path, author = "cat") => ({ number, author: { login: author }, files: list({ path }), commits: { nodes: [{ commit: { status: null } }] } });
  const asks = async (q) => { seen.push(q); return { pullRequests: { nodes: [node(1, FRENCH), node(2, "site/src/lib/badge.ts"), node(3, "places/pl/krakow/buildings/w1.json"), node(4, "site/src/lib/badge.ts", "ann"), node(5, "BUILDING.md"), node(6, "BUILDING.md", "ann")], pageInfo: {} } }; };
  assert.deepEqual(await smallOnes({ trains: true, asks, rules: chose(["words", "code"]) }), [1, 3, 4, 6]);
  assert.deepEqual(await smallOnes({ trains: true, asks }), [3]);
  assert.deepEqual(await smallOnes({ asks, rules: chose(["words"]) }), [3], "only trains know the rules");
  assert.deepEqual(await smallOnes({ trains: true, asks, rules: async () => { throw new Error("HTTP 502"); } }), [3]);
  assert.deepEqual(seen.map((q) => q.includes("author { login }")), [true, false, false, false]);
  assert.equal(worthReading({ ...node(1, FRENCH), files: { totalCount: 2, nodes: [{ path: FRENCH }] } }, await chose(CHOICES)()), false);
});

const checks = ["places", "tests", "build"].map((name) => ({ name, conclusion: "SUCCESS", checkSuite: { app: { slug: "github-actions" }, workflowRun: { event: "pull_request", workflow: { resourcePath: "/william-wei-zhu/opencities/actions/workflows/check.yml" } } } }));
const claude = (state) => ({ context: "claude-review", state, description: "Claude passed it", createdAt: day(19), creator: { login: "github-actions" } });
const mark = { context: "train", state: "SUCCESS", createdAt: day(20), creator: { login: "ann", __typename: "User" }, targetUrl: pullUrl(7), description: clearWords(7, "ann", "0123456789ab") };
/** What `readPull` says about one that changes the building guide. */
const reads = ({ rules = chose(["words"]), by = async () => ({ why: null, kinds: ["words"] }), says = claude("SUCCESS"), trains = true, cleared, changed = null, ...more } = {}) => readPull(7, { quick: true, trains, rules, by, changed, since: async () => null, table: async () => people, asks: async (q) => q.startsWith("pullRequests(") ? { pullRequests: { ...list({ number: 7, headRefOid: "a" }), pageInfo: {} } } : { pullRequest: {
  number: 7, title: "Words", state: "OPEN", isDraft: false, mergeable: "MERGEABLE", baseRefName: "main", headRefName: "x", headRefOid: "a", author: { login: "cat" }, labels: list(), released: list(), comments: list(), reviews: list(), files: list({ path: "BUILDING.md", changeType: "MODIFIED" }),
  commits: { nodes: [{ commit: { oid: "a", status: cleared && { context: mark }, statusCheckRollup: { contexts: list(...checks, says) } } }] }, ...more,
} } });
test("a rule only lifts the limits for small changes, and everything else still has to pass", async () => {
  const good = await reads(); assert.deepEqual([good.why, good.cleared, good.files], [null, undefined, ["BUILDING.md"]]);
  assert.match((await reads({ rules: null })).why, /it changes BUILDING\.md/);
  assert.match((await reads({ by: async () => ({ why: "guides and words ask a person" }) })).why, /ask a person/);
  assert.match((await reads({ by: async () => null })).why, /it changes BUILDING\.md/);
  for (const [more, no] of [
    [{ says: claude("PENDING") }, /hasn't passed/], [{ says: claude("FAILURE") }, /found something/], [{ isDraft: true }, /draft/], [{ labels: list({ name: "hold" }) }, /hold/], [{ mergeable: "CONFLICTING" }, /cleanly/], [{ state: "CLOSED" }, /open/],
    [{ comments: list({ author: { login: "bo" }, authorAssociation: "COLLABORATOR" }) }, /bo/], [{ reviews: list({ author: { login: "eve" } }) }, /eve/],
  ]) assert.match((await reads(more)).why, no);
  // Only a person's Go counts in spite of a conflict, also when a train knows what joining it changes.
  const clash = { mergeable: "CONFLICTING", changed: [{ path: "BUILDING.md", mode: "100644" }] };
  assert.deepEqual([/cleanly/.test((await reads(clash)).why), (await reads({ ...clash, cleared: true })).why], [true, null]);
});
test("a person's Go wins over every rule, and nothing asks the rules then", async () => {
  const no = async () => { throw new Error("nobody should ask"); }, now = await reads({ cleared: true, rules: no, by: no });
  assert.deepEqual([now.why, !!now.cleared], [null, true]);
});

test("a second read counts only from GitHub's own job, alone, and about the newest first review", async () => {
  const bot = { login: "github-actions[bot]", id: 41898282 }, link = `${pullUrl(7)}#review-1`, at = (n) => `2026-12-20T10:${n}:00Z`;
  const first = { context: "claude-review", state: "success", creator: bot, target_url: link, created_at: at(10) }, start = { context: "claude-second-read", state: "pending", description: READING, creator: bot, target_url: link, created_at: at(20) }, yes = { ...start, state: "success", description: "Claude found nothing to stop it", created_at: at(25) };
  const says = (...all) => ownSecondRead({ headRefOid: "a" }, async () => all);
  assert.equal(await says(yes, start, first), null);
  assert.equal(await says(yes, start, { ...start, created_at: "2026-12-20T09:00:00Z" }, first), null, "one that stopped long before");
  for (const [all, no] of [
    [[first], /hasn't passed/], [[start, first], /hasn't passed/], [[{ ...yes, state: "failure" }, start, first], /found something/], [[{ ...yes, creator: { login: "ann", id: 1 } }, start, first], /hasn't passed/], [[{ ...yes, creator: { ...bot, id: 2 } }, start, first], /hasn't passed/],
    [[yes, start], /older/], [[yes, start, { ...first, state: "pending" }], /older/], [[yes, start, { ...first, target_url: `${pullUrl(7)}#review-2` }], /older/], [[yes, start, { ...first, creator: { login: "ann", id: 1 } }], /older/],
    [[yes, first], /overlapped/], [[yes, { ...start, target_url: "x" }, first], /overlapped/], [[yes, start, { ...start, created_at: at(18) }, first], /overlapped/],
  ]) assert.match(await says(...all), no);
});

test("main's own texts and places come from git, at the main that the train starts from", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "by-rule-")), git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...a], { cwd, encoding: "utf8" }).trim();
  const save = (files) => { for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(cwd, f)), { recursive: true }); writeFileSync(join(cwd, f), text); } git("add", "."); git("commit", "-qm", "x"); return git("rev-parse", "HEAD"); };
  try {
    git("init", "-q");
    const place = { name: "Boston", landmarks: [1, 2, 3, 4, 5] }, at = "places/us/boston/", main = save({ [`${at}place.json`]: JSON.stringify(place), "BUILDING.md": "one\nme@example.org" }); save({ "places/us/oslo/place.json": "{}", "BUILDING.md": "later" });
    const says = (path, text, where = main) => byRule(pull([path], path === "BUILDING.md" ? { author: { login: "ann" } } : {}), { rules: chose(["map", "words"]), changed: [{ path, mode: "100644" }], main: where, cwd, second: async () => null, read: async () => [{ path, mode: "100644", text }] });
    assert.deepEqual(await says(`${at}place.json`, JSON.stringify({ ...place, view: {} })), { why: null, kinds: ["map"] });
    assert.match((await says(`${at}place.json`, JSON.stringify({ ...place, private: ["w1"] }))).why, /"private"/);
    assert.deepEqual(await says("BUILDING.md", "two\nme@example.org"), { why: null, kinds: ["words"] });
    assert.match((await says("BUILDING.md", "two\nme@example.org", "HEAD")).why, /email/);
    assert.match((await says("places/us/oslo/facts.json", "{}")).why, /adds a place/);
    assert.equal((await says("places/us/oslo/facts.json", "{}", "HEAD")).why, null);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
