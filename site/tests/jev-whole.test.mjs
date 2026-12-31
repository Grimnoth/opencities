import assert from "node:assert/strict";
import { test } from "node:test";
import "../scripts/jev-test.mjs";
import { CHECKS } from "../scripts/jev-round-two.mjs";
import { around, descriptions, DRAWN, fate, ITEMS, KNOWN, mask, sentences, thirdPage } from "../scripts/jev-whole.mjs";

test("each pull request is there once, with whole commits, and each item has its question", () => {
  const all = [...DRAWN, ...KNOWN];
  assert.equal(new Set(all.map(([n]) => n)).size, all.length);
  for (const [, sha, base] of all) { assert.match(sha, /^[0-9a-f]{40}$/); assert.match(base, /^[0-9a-f]{40}$/); assert.notEqual(sha, base); }
  for (const i of [...ITEMS, ...KNOWN.map((k) => k[3])]) assert.ok(CHECKS[i], i);
});

test("a description becomes sentences, without the template, links, handles and numbers", () => {
  assert.deepEqual(sentences("<!-- What changed -->\n## What this adds\n\n- [x] It adds a tower. See https://example.org/a for @some-body.\n```\ncode here that is long\n```\nCall +1 555 010 0199 or write to me@example.org today."),
    ["What this adds", "It adds a tower.", "See LINK for @somebody.", "Call NUMBER or write to ADDRESS today."].filter((s) => s.length > 14));
  assert.deepEqual(sentences(null), []);
  assert.equal(mask("William Baker built it, and William said yes."), "William Baker built it, and Alex said yes.");
});

test("a piece has the lines around it, and a long line keeps the part that fits", () => {
  const lines = ["a", "b", "c", "flag(1)", "d", "e", "f", "g", "h", `${"x".repeat(3000)} flag(2)`];
  assert.deepEqual(around(lines, /flag\(/).map((p) => [p.includes("flag("), p.split("\n").length, p.length < 500]), [[true, 5, true], [true, 3, true]]);
});

test("the descriptions come page by page, and a refusal is tried again", async () => {
  const pages = [{ ok: false, status: 403 }, { ok: true, json: async () => [{ number: 3, body: "three" }] }, { ok: true, json: async () => [{ number: 1, body: null }] }], waits = [];
  const got = await descriptions([1, 3], { get: async () => pages.shift(), sleep: async (ms) => waits.push(ms) });
  assert.deepEqual([[...got], waits.length], [[[3, "three"], [1, ""]], 1]);
  await assert.rejects(descriptions([1], { get: async () => ({ ok: true, json: async () => [] }) }), /ended too early/);
});

test("one yes stops, one doubt asks, and only all noes clear", () => {
  const p = (...c) => c.map((x) => ({ items: ["copied"], state: { text: "a line" }, chances: { copied: x } }));
  assert.deepEqual([p(0.1, 0.8), p(0.1, 0.5), p(0.1, 0.3), []].map((x) => fate(x, "copied")), ["stop", "ask", "clear", ""]);
  const page = thirdPage({ drawn: [{ number: 1, pieces: p(0.1, 0.8) }, { number: 2, pieces: p(0.1) }], known: [{ number: 3, item: "copied", pieces: p(0.5) }], cost: 0 });
  assert.match(page, /Stopped by at least one item: 1\./);
  assert.match(page, /\| copied \| 2 \| 1 \| 0 \| 1 \| 3 \|/);
  assert.match(page, /- #3, copied: ask/);
});
