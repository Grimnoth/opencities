import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { asks, brakeOf, byAuthor, CHOICES, claudeReads, firstContext, firstWords, kindsIf, kindsOf, knownContext, readRules, readTakenBack, ruleContext, RULES_AT, RULES_URL, rulesOf as read, ruleWords, sentenceOf, textAsks, waitsForClaude } from "../scripts/kinds.mjs";

const people = new Map([["andyszy", "all"], ["mia", "places"]]), live = (id) => id === "us/boston";
const kinds = (files, author = "andyszy") => kindsOf(files, { author, people, live });
const rule = (kind, on, more = {}) => ({ context: ruleContext(kind), state: on ? "SUCCESS" : "FAILURE", description: ruleWords(kind, on, "andyszy"), targetUrl: RULES_URL, createdAt: "2026-12-30T08:00:00Z", creator: { login: "andyszy", __typename: "User" }, ...more });
/** As the trains read them, with who can merge. */
const rulesOf = (statuses, who = people) => read(statuses, who);
const all = (more) => rulesOf(CHOICES.map((k) => rule(k, true, more)));

test("the kind comes from the files, and whatever isn't known asks a person", () => {
  for (const [file, kind] of [
    ["places/us/boston/buildings/w1.json", "small"], ["places/us/boston/models/old-church.json", "models"], ["places/us/boston/near/old-church.bin", "models"],
    ["places/us/boston/scene.json", "map"], ["places/us/boston/near.webp", "map"], ["places/us/oslo/scene.json", "new"], ["places/us/oslo/buildings/w1.json", "new"],
    ["places/us/boston/run.mjs", "always"], ["places/us/boston/.env", "always"], ["places/index.json", "always"],
    ["BUILDING.md", "words"], ["docs/contributing/README.fr.md", "words"], ["site/src/i18n/fr.json", "words"], ["docs/reviewing.md", "always"], ["docs/decision-cards.md", "always"],
    ["site/tests/shaders.test.mjs", "tests"], ["site/scripts/art/christmas.mjs", "tests"], ["site/tests/auto-merge.test.mjs", "always"], ["site/tests/kinds.test.mjs", "always"],
    ["site/src/lib/badge.ts", "code"], ["site/src/components/header.tsx", "code"], ["site/src/app/[place]/page.tsx", "code"], ["packages/opencities/src/builder/scene.mjs", "code"], ["packages/opencities/src/engine/sky.ts", "always"], ["packages/opencities/src/engine/explore/cars.ts", "always"],
    ["packages/opencities/src/check.mjs", "always"], ["packages/opencities/bin/opencities.mjs", "always"], ["site/scripts/kinds.mjs", "always"], ["site/scripts/run-train.mjs", "always"],
    ["site/src/components/review.tsx", "always"], ["site/src/components/swipe.tsx", "always"], ["site/src/lib/sign-in.ts", "always"], ["site/src/lib/rule-desk.ts", "always"], ["site/src/lib/brand.ts", "always"], ["packages/opencities/src/engine/sea.mjs", "always"], ["site/src/lib/decide.ts", "always"], ["site/src/lib/rules.ts", "always"], ["site/src/app/api/ask/route.ts", "always"], ["site/src/app/dev/page.tsx", "always"], ["site/src/app/[place]/privacy/page.tsx", "always"],
    ["package.json", "always"], ["site/package.json", "always"], ["package-lock.json", "always"], ["site/next.config.ts", "always"], ["vercel.json", "always"], ["LICENSE", "always"], ["ATTRIBUTION.md", "always"], ["AGENTS.md", "always"], ["CLAUDE.md", "always"], ["site/src/AGENTS.md", "always"],
    [".github/workflows/check.yml", "always"], [".github/claude-review.md", "always"], ["live/src/rules.ts", "always"], ["CONTRIBUTING.md", "always"], ["site/src/instrumentation.ts", "always"], ["site/src/proxy.ts", "always"],
    ["places/us/boston/../../../LICENSE", "always"], ["site/src/lib/../../scripts/kinds.mjs", "always"], ["new-folder/x.ts", "always"],
  ]) assert.deepEqual(kinds([file]), [kind], file);
  assert.deepEqual(kinds(["BUILDING.md", "places/us/boston/scene.json", "LICENSE"]), ["words", "map", "always"]);
  assert.deepEqual([kinds([]), kinds(null)], [["always"], ["always"]]);
  assert.deepEqual(kinds(["places/us/boston/scene.json", "places/us/oslo/scene.json"]), ["map", "new", "always"]);
  assert.deepEqual(kindsOf(["places/us/boston/buildings/w1.json", "places/us/oslo/buildings/w1.json"], { author: "mia", people, live: () => true }), ["small", "always"]);
});

test("nothing that lands by itself goes unread, whatever people choose", () => {
  for (const chosen of [rulesOf([]), all(), ...CHOICES.map((k) => rulesOf([rule(k, true)]))]) for (const list of [...CHOICES.map((k) => [k]), ["small", "map"], ["map", "code"], ["words", "tests"], ["always"], ["map", "always"], ["others"]]) {
    if (asks(7, list, chosen, []) === null) assert.ok(claudeReads(list, chosen), list.join());
  }
  for (const list of [[], ["always"], ["others"], ["new"], ["map", "new"], ["map", "always"]]) assert.equal(claudeReads(list, rulesOf([])), false, list.join());
});
test("a person's Go waits for Claude only where Claude reads it, and the files decide that, not the author", () => {
  const places = ["us/boston"], at = "places/us/boston/";
  for (const files of [[`${at}buildings/w1.json`], [`${at}scene.json`], [`${at}place.json`, `${at}LESSONS.md`]]) assert.equal(waitsForClaude(files, places), true, files.join());
  for (const files of [null, [], ["places/us/quincy/place.json"], [`${at}scene.json`, "places/us/quincy/place.json"], [`${at}scene.json`, "site/src/app/page.tsx"], ["docs/reviewing.md"]]) assert.equal(waitsForClaude(files, places), false, `${files}`);
  assert.equal(waitsForClaude(["places/us/quincy/place.json"], []), true, "without the places on main, Claude is asked for");
});
test("guides, tests and code are only those of somebody who can merge everything", () => {
  for (const author of ["mia", "stranger", null, undefined, ""]) for (const file of ["site/src/lib/badge.ts", "site/tests/shaders.test.mjs", "README.md", "BUILDING.md", "docs/contributing/README.fr.md"]) assert.deepEqual(kindsOf([file], { author, people, live }), ["others"], `${author} ${file}`);
  assert.deepEqual(kinds(["site/src/lib/badge.ts"], "AndySzy"), ["code"]);
  assert.deepEqual([kinds(["site/src/i18n/fr.json"], "stranger"), kinds(["site/src/i18n/fr.json", "BUILDING.md"], "stranger"), kinds(["site/src/i18n/fr.json", "BUILDING.md"])], [["words"], ["words", "others"], ["words"]]);
});

test("until somebody chooses, only small changes land by themselves", () => {
  const none = rulesOf([]);
  assert.deepEqual(CHOICES.filter((k) => !asks(1, [k], none, [])), ["small"]);
  assert.deepEqual(CHOICES.filter((k) => !asks(1, [k], all(), [])), CHOICES);
  assert.equal(asks(1, ["words", "map"], rulesOf([rule("words", true)]), []), "a place's map and facts ask a person");
  for (const k of ["new", "others", "always"]) assert.ok(asks(1, [k], all(), []), k);
  // Nobody could read them, so nothing lands.
  assert.deepEqual([asks(1, ["small"], null, []), asks(1, ["small"], rulesOf(null), []), asks(1, ["small"], none, null), asks(1, [], all(), [])].filter(Boolean).length, 4);
});

test("a rule counts only in a person's own words, whoever GitHub let write it", () => {
  for (const [what, more] of Object.entries({
    "by an app": { creator: { login: "andyszy", __typename: "Bot" } }, "by nobody": { creator: null }, "with other words": { description: "Lands by itself" }, "in somebody else's name": { description: ruleWords("small", true, "sze") },
    "with another link": { targetUrl: "https://example.com" }, "without a time": { createdAt: "" }, "that failed": { state: "FAILURE" }, "that waits": { state: "PENDING" },
  })) assert.ok(asks(1, ["small"], rulesOf([rule("small", true, more)]), []), what);
  assert.ok(asks(1, ["small"], rulesOf([rule("small", false)]), []));
  assert.equal(rulesOf([rule("small", false)]).kinds.small.by, "andyszy");
  // For GitHub it is the same context, so this one hides what somebody chose before.
  for (const context of ["Rule/small", "RULE/SMALL"]) assert.ok(asks(1, ["small"], rulesOf([rule("small", false, { context })]), []), context);
});

test("somebody can ask to decide about one of them, whatever its kind", () => {
  const first = (on, more = {}) => rulesOf([rule("words", true), { ...rule("words", true), context: firstContext(12), state: on ? "SUCCESS" : "FAILURE", description: firstWords(12, on, "andyszy"), ...more }]);
  assert.ok(asks(12, ["words"], first(true), []));
  assert.equal(asks(13, ["words"], first(true), []), null);
  assert.equal(asks(12, ["words"], first(false), []), null);
  assert.ok(asks(12, ["words"], first(true, { context: "First/12" }), []));
  // Whatever isn't plainly over goes on.
  for (const more of [{ creator: { login: "mia", __typename: "User" } }, { description: "over" }, { state: "PENDING" }, { creator: null }]) assert.ok(asks(12, ["words"], first(false, more), []));
});

test("only somebody who can merge everything lets more land, and anybody who can write may make more ask", () => {
  const by = (login, status) => ({ ...status, creator: { login, __typename: "User" } });
  const kind = (login, on, name = "map") => by(login, rule(name, on, { description: ruleWords(name, on, login) }));
  const first = (login, on) => by(login, { ...rule("small", true), context: firstContext(12), state: on ? "SUCCESS" : "FAILURE", description: firstWords(12, on, login) });
  const known = (login) => by(login, { ...rule("small", true), context: knownContext(12), description: "A road is fine here." });
  assert.equal(asks(1, ["map"], rulesOf([kind("AndySzy", true)]), []), null, "whatever the spelling of the name");
  assert.deepEqual(rulesOf([known("andyszy")]).known.length, 1);
  assert.deepEqual(rulesOf([first("andyszy", false)]).first, []);
  // GitHub took each of these, with our own words and our own link, from somebody who may clear cities and from somebody who isn't in the table.
  for (const login of ["mia", "ana"]) {
    for (const name of CHOICES) assert.ok(asks(1, [name], rulesOf([kind(login, true, name)]), []), `${login} ${name}`);
    assert.deepEqual(rulesOf([known(login)]).known, [], login);
    assert.deepEqual(rulesOf([first(login, false)]).first, [12], `${login} can't let one go that somebody wanted to be asked about`);
    // The other way counts, and is told in their name.
    assert.deepEqual([rulesOf([kind(login, false, "small")]).kinds.small.on, rulesOf([kind(login, false, "small")]).kinds.small.by], [false, login]);
    assert.deepEqual(rulesOf([first(login, true)]).first, [12]);
  }
  // Without the table nobody can tell who may, so everything asks, also small changes, and Claude is told nothing.
  for (const none of [null, undefined, new Map()]) {
    const now = read([kind("andyszy", true), known("andyszy")], none);
    assert.deepEqual([CHOICES.filter((k) => !asks(1, [k], now, [])), now.known], [[], []]);
  }
  assert.ok(asks(1, ["map"], rulesOf([kind("andyszy", true)], new Map([["mia", "places"]])), []), "whoever left the table no longer counts");
});

test("a list that doesn't know who can merge is put right by its author", () => {
  assert.deepEqual(byAuthor(["words", "tests", "code", "always"], "AndySzy", people), ["words", "tests", "code", "always"]);
  for (const author of ["mia", null]) assert.deepEqual([byAuthor(["words", "code"], author, people), byAuthor(["tests", "always"], author, people), byAuthor(["map"], author, people)], [["words", "others"], ["others", "always"], ["map"]]);
  // Until then a guide isn't the same as a translation.
  const list = [["BUILDING.md"], ["site/src/i18n/fr.json"], ["BUILDING.md", "site/src/i18n/fr.json"]].map((files) => kindsIf(files, true));
  assert.deepEqual(["andyszy", "mia", null].map((author) => list.map((k) => byAuthor(k, author, people))), [[["words"], ["words"], ["words"]], ...Array(2).fill([["others"], ["words"], ["words", "others"]])]);
});

test("one taken back makes its own kind ask, until somebody chooses again", () => {
  const at = Date.parse("2026-12-30T08:00:00Z"), back = (kinds, late) => [{ number: 7, kinds, at: at + late }];
  assert.match(asks(1, ["words"], all(), back(["words"], 1)), /#7 was taken back/);
  assert.equal(asks(1, ["words"], all(), back(["words"], -1)), null);
  assert.equal(asks(1, ["words"], all(), back(["map"], 1)), null);
  assert.equal(asks(1, ["small"], all(), back(["small"], 1)), null);
  assert.ok(brakeOf("map", all().kinds.map, back(["map"], NaN)));
});

test("a sentence that Claude knows is one short line in a person's name", () => {
  const known = (words, more = {}) => rulesOf([{ ...rule("words", true), context: knownContext(12), description: words, ...more }]).known;
  assert.deepEqual(known("A road that moves less than a meter is fine.").map((k) => [k.number, k.words, k.by]), [[12, "A road that moves less than a meter is fine.", "andyszy"]]);
  assert.deepEqual([known("short"), known("x".repeat(141)), known("Two lines\nof words here"), known("A road is fine here.", { state: "FAILURE" }), known("A road is fine here.", { creator: { login: "mia", __typename: "Bot" } }), known("A road is fine here.", { context: "known/x" })], [[], [], [], [], [], []]);
  assert.equal(sentenceOf("  A road\n that\tmoves\u202e is fine. "), "A road that moves is fine.");
  assert.deepEqual([sentenceOf("x".repeat(141)), sentenceOf(3), sentenceOf("")], [null, null, null]);
});

test("code that reads the computer's settings asks, and so do words about privacy and decisions", () => {
  assert.equal(textAsks("site/src/lib/badge.ts", "export const a = 1;", "export const a = 2;"), null);
  for (const t of ["process.env.KEY", "process?.env", "process [\"env\"]", "process?.[\"env\"]", "import.meta.env.X", "const { env } = process;", "const {\n  env: e,\n} = globalThis.process", "import { env } from \"node:process\";", "require('process')"]) assert.ok(textAsks("site/src/lib/badge.ts", t, ""), t);
  assert.ok(textAsks("site/src/lib/badge.ts", "", "process.env.KEY"));
  const words = (now, before) => textAsks("site/src/i18n/fr.json", JSON.stringify(now), before && JSON.stringify(before));
  assert.equal(words({ "home.open": "b", "privacy.live": "x" }, { "home.open": "a", "privacy.live": "x" }), null);
  assert.ok(words({ "privacy.live": "y" }, { "privacy.live": "x" }));
  assert.ok(words({}, { "privacy.live": "x" }));
  assert.ok(words({ "dev.submit.live": "y" }, { "dev.submit.live": "x" }));
  assert.ok(words({ "privacy.live": "y" }, null));
  for (const key of ["privacyNotice", "accountSettings", "dev_queue", "prompts.clone"]) assert.ok(words({ [key]: "b" }), key);
  assert.ok(textAsks("site/src/i18n/fr.json", "{", "{}"));
  assert.equal(textAsks("BUILDING.md", "process.env", ""), null);
});

test("the rules and what was taken back are read from GitHub", async () => {
  const at = { oid: RULES_AT, status: { contexts: [rule("words", true)] } };
  assert.equal((await readRules(async () => ({ object: at }), people)).kinds.words.on, true);
  assert.equal((await readRules(async () => ({ object: { oid: RULES_AT, status: null } }), people)).kinds.small.on, true);
  for (const object of [null, {}, { ...at, oid: "f".repeat(40) }]) assert.equal((await readRules(async () => ({ object }), people)).kinds.small.on, false);
  const page = (nodes, next) => ({ pullRequests: { nodes, pageInfo: { hasNextPage: !!next, endCursor: next } } }), one = (number, paths, total = paths.length) => ({ number, mergedAt: "2026-12-30T08:00:00Z", files: { totalCount: total, nodes: paths.map((path) => ({ path })) } });
  const back = await readTakenBack(async (q) => (q.includes('after: "b"') ? page([one(3, ["site/src/lib/badge.ts"])]) : page([one(1, ["BUILDING.md"]), one(2, ["BUILDING.md"], 101)], "b")));
  assert.deepEqual(back.map((b) => [b.number, b.kinds]), [[1, ["words"]], [2, [...CHOICES]], [3, ["code"]]]);
});

/** Every file that these run, following their imports. */
function importsOf(read, starts) {
  const seen = new Set(), todo = [...starts];
  while (todo.length) {
    const path = todo.pop();
    if (seen.has(path)) continue;
    const text = read(path);
    if (text == null) continue;
    seen.add(path);
    for (const [, a, b] of text.matchAll(/(?:^|\s)(?:import|export)\b[^;'"]*?from\s*["'](\.{1,2}\/[^"']+)["']|\bimport\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/gm)) {
      const parts = [...path.split("/").slice(0, -1), ...(a ?? b).split("/")], out = [];
      for (const p of parts) p === ".." ? out.pop() : p !== "." && out.push(p);
      todo.push(out.join("/"));
    }
  }
  return [...seen];
}
test("the imports are followed file by file", () => {
  const files = { "a/check.mjs": 'import { x } from "./b/x.mjs";\nimport y from "../y.ts";', "a/b/x.mjs": 'export { z } from "./z.mjs";', "a/b/z.mjs": "", "y.ts": 'const k = await import("./k.ts");', "k.ts": "" };
  assert.deepEqual(importsOf((p) => files[p] ?? null, ["a/check.mjs"]).sort(), ["a/b/x.mjs", "a/b/z.mjs", "a/check.mjs", "k.ts", "y.ts"]);
});
test("what the jobs with a key run always asks, down to everything it imports", () => {
  const root = new URL("../../", import.meta.url), read = (path) => { try { return readFileSync(new URL(path, root), "utf8"); } catch { return null; } };
  const jobs = readdirSync(new URL(".github/workflows/", root)).map((f) => read(`.github/workflows/${f}`)).filter((text) => /\bsecrets\.|\bwrite\b/.test(text));
  const starts = [...new Set(jobs.flatMap((text) => [...text.matchAll(/(?:site|packages\/opencities)\/[\w/.-]+\.mjs/g)].map(([path]) => path)))].filter((path) => read(path) !== null);
  for (const path of ["site/scripts/auto-merge.mjs", "site/scripts/run-train.mjs", "site/scripts/claude-review.mjs"]) assert.ok(starts.includes(path), path);
  const runs = importsOf(read, [...starts, "site/scripts/finish.mjs", "site/scripts/decided.mjs", "site/scripts/kinds.mjs"]).filter((path) => !path.endsWith(".json"));
  assert.ok(runs.includes("site/src/lib/brand.ts") && runs.length > 20);
  assert.deepEqual(runs.filter((path) => kinds([path])[0] !== "always"), []);
});
