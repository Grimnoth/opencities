import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { askNames, NAMES, namesRead, namesRules, resultOf } from "../scripts/claude-review.mjs";
import { homesFound, newNames, withHomes } from "../scripts/names-read.mjs";

const at = "places/us/example", file = (name, status = "modified") => ({ filename: `${at}/${name}.json`, status, sha: name });
const HEAD = { facts: { w1: { name: "The Doe Family", use: "house" }, w2: { name: "Old Mill", use: "house" }, w3: { name: "Town Hall", use: "townhall" } }, street: { shops: [{ id: "n4", name: "Jane Doe", kind: "shop" }] } };
const MAIN = { [`${at}/facts.json`]: { w2: { name: "Old Mill", use: "house" } } };
const reads = (more = {}) => ({ on: "on", rules: () => "R", now: async (f) => JSON.stringify(HEAD[f.sha]), main: async (p) => (MAIN[p] ? JSON.stringify(MAIN[p]) : null), ...more });

test("only names that main doesn't have are read, of homes and shops", async () => {
  const { ids, lines } = await newNames([file("facts"), file("street", "added")], reads());
  assert.deepEqual([...ids.keys()], ["w1", "n4"]);
  assert.doesNotMatch(JSON.stringify(lines), /Old Mill|Town Hall/);
});

test("nothing is read or asked unless NAMES_READ is exactly on, or when no file holds names", async () => {
  delete process.env.NAMES_READ;
  const never = async () => assert.fail("asked");
  for (const on of [undefined, "", "off", "ON"]) assert.deepEqual(await namesRead([file("facts")], reads({ on, now: never, main: never, ask: never })), []);
  assert.deepEqual(await namesRead([file("scene"), file("facts", "removed")], reads({ now: never, main: never, ask: never })), []);
  assert.deepEqual(await namesRead([file("facts")], reads({ now: async () => JSON.stringify(MAIN[`${at}/facts.json`]), ask: never })), [], "no new names, so no question");
});

test("a doubtful name makes a pass a doubt, by its id and never by its name", async () => {
  const found = await namesRead([file("facts"), file("street")], reads({ ask: async (_, lines) => { assert.equal(lines[0].line, '["w1","house","The Doe Family"]'); return ["w1", "w1", "n4", "Jane Doe", "w999"]; } }));
  assert.match(found[0].problem, /^2 names may .*: w1, n4\.$/);
  assert.doesNotMatch(JSON.stringify(found), /Doe|w999/);
  const pass = { verdict: "pass", findings: [], summary: "Fine" };
  assert.equal(resultOf(withHomes(pass, found), []).state, "pending");
  assert.equal(withHomes({ ...pass, verdict: "stop" }, found).verdict, "stop");
  assert.equal(withHomes(pass, []), pass);
});

test("one Claude reads every name, and the other only the doubtful ones", async () => {
  const lines = Array.from({ length: 9000 }, (_, i) => ({ id: `w${i}`, line: JSON.stringify([`w${i}`, "house", `House number ${i} on a street`]) })), asked = [];
  const ask = async (who, rules, text) => { asked.push({ who, text }); return who === NAMES.all ? ["w5", "w8999", "w99999"].filter((id) => text.includes(`"${id}"`)) : ["w5"]; };
  assert.deepEqual(await askNames("R", lines, ask), ["w5"]);
  const all = asked.filter((a) => a.who === NAMES.all), last = asked.at(-1);
  assert.ok(all.length > 1 && all.every((a) => a.text.length <= 150_000));
  assert.deepEqual(all.flatMap((a) => a.text.split("\n")), lines.map((l) => `| ${l.line}`), "every name once, with its mark");
  assert.deepEqual([last.who, last.text.split("\n").length], [NAMES.doubtful, 2]);
  assert.deepEqual(await askNames("R", lines.slice(10, 20), async (who) => { assert.equal(who, NAMES.all); return []; }), [], "no doubt, so no second question");
});

test("names that can't be read leave it to a person, and the log never quotes the file", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  for (const more of [{ all: false }, { ask: async () => { throw new Error("overloaded"); } }, { now: async () => "Jane Doe{" }, { main: async () => { throw new Error("GitHub answered 502 for it"); } }]) {
    const found = await namesRead([file("facts")], reads(more));
    assert.equal(withHomes({ verdict: "pass", findings: [] }, found).verdict, "unsure");
  }
  const many = Object.fromEntries(Array.from({ length: 30_000 }, (_, i) => [`w${i}`, { name: `A rather long name of a house, number ${i}`, use: "house" }]));
  assert.match((await namesRead([file("facts")], reads({ now: async () => JSON.stringify(many) })))[0].problem, /too many/);
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((c) => c.arguments)), /Jane/);
});

test("many ids are cut, and each place has its own line", () => {
  const ids = new Map([...Array.from({ length: 40 }, (_, i) => [`w${i}`, "places/a/b"]), ["n1", "places/c/d"]]);
  const found = homesFound([...ids.keys()], ids);
  assert.equal(found.length, 2);
  assert.match(found[0].problem, /w29 and 10 more\.$/);
});

test("the names have a part of their own in the rules, and the job can load what it needs", () => {
  const root = join(import.meta.dirname, "../..");
  assert.match(namesRules(readFileSync(join(root, ".github/claude-review.md"), "utf8")), /who lives in a home/);
  assert.match(readFileSync(join(root, ".github/workflows/claude-review.yml"), "utf8"), /\n            packages\/opencities\/src\n[\s\S]*NAMES_READ: \$\{\{ vars\.NAMES_READ \}\}/);
  // Trains load claude-review.mjs, and their checkout has no packages/.
  for (const f of ["names-read", "claude-review"]) assert.doesNotMatch(readFileSync(join(root, `site/scripts/${f}.mjs`), "utf8"), /^import .*packages\//m);
});
