import assert from "node:assert/strict";
import { test } from "node:test";
import { PAIRS } from "../scripts/jev-test.mjs";
import { both, cases, caught, CHECKS, jobsOf, NEW_PAIRS, secondPage, SPOTS, tally } from "../scripts/jev-round-two.mjs";

test("the second round uses pull requests that the first one didn't, each once", () => {
  const all = NEW_PAIRS.flatMap((p) => [p.fault, p.sound]), old = new Set(PAIRS.flatMap((p) => [p.fault[0], p.sound[0]]));
  assert.equal(new Set(all.map(([n]) => n)).size, all.length);
  for (const [n, sha, base] of all) { assert.ok(!old.has(n), String(n)); assert.match(sha, /^[0-9a-f]{40}$/); assert.match(base, /^[0-9a-f]{40}$/); }
});

test("every question says what yes and no mean, and is also asked without that", () => {
  for (const q of [...Object.values(SPOTS), ...Object.values(CHECKS)]) assert.ok(q.ask.endsWith("?") && q.yes && q.no);
  const asked = both(SPOTS);
  assert.equal(asked.flat.criteria, undefined);
  assert.deepEqual(Object.keys(asked["flat+"].criteria), ["true", "false"]);
  assert.equal(asked.flat.instructions, asked["flat+"].instructions);
});

test("every item has cases for yes and no, each once, without links or handles", () => {
  assert.deepEqual(new Set([...Object.keys(cases()), "untested"]), new Set(Object.keys(CHECKS)));
  for (const [k, c] of Object.entries(cases())) {
    const texts = [...c.yes, ...c.no].map(([t]) => t);
    assert.ok(c.yes.length >= 8 && c.no.length >= 8, k);
    assert.equal(new Set(texts).size, texts.length, k);
    for (const t of texts) assert.doesNotMatch(t, /https?:\/\/(?!stats\.example)|@(?!somebody|context)[a-z]+[\w-]*\w{3}/i, t);
  }
});

test("one lost yes keeps an item with Claude, and so do too few cleared", () => {
  assert.equal(tally([0.9, 0.5], [0.1, 0.1, 0.1, 0.1, 0.9]).good, true);
  assert.equal(tally([0.9, 0.3], [0.1, 0.1, 0.1, 0.1, 0.1]).good, false);
  assert.equal(tally([0.9], [0.1, 0.1, 0.1, 0.5]).good, false);
});

test("a caught mistake counts only while few others are stopped", () => {
  const pr = (n) => ({ spots: [{ chances: { flat: 0.1, "flat+": n } }] }), pairs = (bad, good) => Array.from({ length: 6 }, (_, i) => ({ fault: pr(bad[i]), sound: pr(good[i]) }));
  const good = pairs([0.9, 0.9, 0, 0, 0, 0], [0.9, 0, 0, 0, 0, 0]);
  assert.deepEqual([caught(good, "+").good, caught(good, "").good], [true, false]);
  assert.equal(caught(pairs([0.9, 0.9, 0, 0, 0, 0], [0.9, 0.9, 0, 0, 0, 0]), "+").good, false);
  assert.equal(caught([{ fault: { spots: [] }, sound: { spots: [] } }], "+").found, 0);
});

test("a change is asked about with its own tests and with another's, and the page names what went wrong", () => {
  const tested = [1, 2, 3].map((number) => ({ number, changed: `code ${number}`, tested: `test ${number}` })), { jobs, checks } = jobsOf(new Map(), tested);
  const mine = jobs.filter((j) => j.state.new_tests);
  assert.deepEqual(mine.map((j) => [j.state.changed_code.at(-1), j.state.new_tests.at(-1)].join("")), ["12", "23", "31", "11", "22", "33"]);
  assert.deepEqual(Object.keys(mine[0].questions), ["untested", "untested+"]);
  for (const j of jobs) j.into.chances = Object.fromEntries(Object.keys(j.questions).map((k) => [k, 0.9]));
  assert.match(secondPage({ pairs: [], checks, cost: 0 }), /\| untested \| no \| 3 of 3 \| 0 \| 0 of 3 \| 3 \|[^]*false alarm, 0\.90/);
});
