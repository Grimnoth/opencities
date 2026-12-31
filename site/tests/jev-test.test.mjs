import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { above, ask, half, judge, newOptions, page, PAIRS, PART, parts, QUESTIONS } from "../scripts/jev-test.mjs";

const answer = (noul) => ({ ok: true, status: 200, json: async () => ({ answers: Object.fromEntries(Object.keys(QUESTIONS).map((q) => [q, { type: "noul", noul }])), usage: { input_tokens: 1000 } }) });
const all = (n) => Object.fromEntries(Object.keys(QUESTIONS).map((q) => [q, n]));
const pair = (i, bad, good) => ({ fault: { number: i, lines: 10, parts: [all(0.1), all(bad)] }, sound: { number: 100 + i, lines: 10, parts: [all(good)] } });

test("each pull request is in the test once, with whole commits", () => {
  const cases = PAIRS.flatMap((p) => [p.fault, p.sound]);
  assert.equal(new Set(cases.map(([n]) => n)).size, cases.length);
  for (const [, sha, base] of cases) { assert.match(sha, /^[0-9a-f]{40}$/); assert.match(base, /^[0-9a-f]{40}$/); assert.notEqual(sha, base); }
  assert.equal(PAIRS.filter((_, i) => half(i) === "check").length, PAIRS.length / 2);
});

test("a long change is cut into parts, and nothing that changed gets lost", () => {
  const hunk = (n, size) => `@@ -${n},1 +${n},1 @@\n around\n${`+line ${n} ${"x".repeat(80)}\n`.repeat(size)}`;
  const diff = `diff --git a/x b/x\n--- a/x\n+++ b/x\n${hunk(1, 5)}${hunk(9, 700)}${hunk(20, 3)}@@ -90,1 +90,1 @@\n only around\n`, cut = parts(diff);
  assert.ok(cut.length > 2 && cut.every((p) => p.length <= PART), String(cut.map((p) => p.length)));
  assert.equal(cut.join("").match(/^\+line/gm).length, 708);
  assert.doesNotMatch(cut.join(""), /diff --git/);
  assert.deepEqual(parts("Binary files differ\n"), []);
});

test("a new option of a function is found, and a new function isn't one", () => {
  assert.deepEqual(newOptions("-export async function finer(a, { b = 1 } = {}) {\n+export async function finer(a, { b = 1, rough = OLD } = {}) {\n+function fresh(z) {\n"), [{ name: "finer", option: "rough" }]);
});

test("it waits when Jev is busy, and stops at any other error without its words", async () => {
  const replies = [{ status: 429 }, { status: 529 }, answer(0.4)], waits = [], sent = [];
  const a = await ask({ change: "+x" }, "secret", { get: async (url, o) => { sent.push(o); return replies.shift(); }, sleep: async (ms) => waits.push(ms) });
  assert.equal(a.chances.fault, 0.4);
  assert.ok(Math.abs(a.cost - 0.000042) < 1e-9);
  assert.deepEqual(waits, [1000, 2000]);
  assert.doesNotMatch(sent[0].body, /secret/);
  await assert.rejects(ask({}, "secret", { get: async () => ({ ok: false, status: 401, text: async () => "secret" }) }), /^Error: Jev answered 401$/);
  for (const bad of [2, null, "0.5"]) await assert.rejects(ask({}, "k", { get: async () => answer(bad) }), /wasn't whole/);
});

test("the line comes from one half and the result from the other", () => {
  assert.equal(above([1, 1], [0, 0]), 1);
  assert.equal(above([0.5], [0.5]), 0.5);
  const list = (make) => Array.from({ length: 12 }, (_, i) => make(i)), well = judge(list((i) => pair(i, 0.9, 0.2)));
  assert.deepEqual([well.good, well.missed, well.saved, well.of], [true, 0, 6, 6]);
  // Perfect on the half that chooses and wrong on the other one is no success.
  const lucky = judge(list((i) => (half(i) === "choose" ? pair(i, 0.9, 0.2) : pair(i, 0.2, 0.9))));
  assert.deepEqual([lucky.good, lucky.missed, lucky.saved], [false, 6, 0]);
  assert.match(page(list((i) => pair(i, 0.5, 0.5)), 0.01), /Not well enough/);
});

test("the workflow starts by hand only and may write nothing", () => {
  const w = readFileSync(new URL("../../.github/workflows/jev-test.yml", import.meta.url), "utf8"), on = w.split(/^on:$/m)[1].split(/^permissions:/m)[0];
  assert.deepEqual(on.match(/^ {2}\w+/gm), ["  workflow_dispatch"]);
  assert.doesNotMatch(w, /: write|pull_request:|npm (ci|install)/);
  assert.match(w, /github\.ref == 'refs\/heads\/main'/);
});
