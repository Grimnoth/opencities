import assert from "node:assert/strict";
import test from "node:test";
import { companyOf, helpersIn, modelRanks, modelsOf } from "../src/lib/helpers.ts";
import { listToSave, readHelpers } from "../src/lib/merged.ts";

const signed = (...names) => names.map((n) => `Add a tower\n\nCo-Authored-By: ${n} <noreply@example.com>`);
test("a signature names the exact model", () => {
  assert.deepEqual(helpersIn(signed("Claude Opus 5.6", "Claude Opus 5.6 (1M context)", "Copilot")), ["Claude Opus 5.6", "GitHub Copilot"]);
  assert.deepEqual(helpersIn(signed("GPT-5.6 Sol", "Gemini 4 Pro", "Grok 4.7", "Devin AI", "Codex")), ["GPT-5.6 Sol", "Gemini 4 Pro", "Grok 4.7", "Devin", "Codex"]);
});
test("capital letters don't make another model", () => {
  assert.deepEqual(helpersIn(signed("codex", "Codex", "gpt-6.3 sol", "GPT-6.3 Sol", "claude opus 5.6", "GEMINI 4 pro", "Gemini 4 Pro")), ["Codex", "GPT-6.3 Sol", "Claude Opus 5.6", "Gemini 4 Pro"]);
});
test("a tool without its model counts only when no model of that company signed", () => {
  assert.deepEqual(helpersIn(signed("Claude")), ["Claude"]);
  assert.deepEqual(helpersIn(signed("Claude", "Claude Sonnet 5.6")), ["Claude Sonnet 5.6"]);
});
test("a tool can also sign with its branch or its line in the description", () => {
  assert.deepEqual(helpersIn([], "devin/123-tower", "Text\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)"), ["Claude", "Devin"]);
  assert.deepEqual(helpersIn([], "tower", "I reviewed what was generated with Claude Code"), []);
});
test("people, and words outside a signature, are never models", () => {
  assert.deepEqual(helpersIn([...signed("Claude Monet", "Ada Lovelace", "Devina Roy"), "Reviewed with Codex and Gemini 4"]), []);
});
test("every model belongs to its company", () => {
  assert.deepEqual(["Claude Opus 5.6", "GPT-5.6 Sol", "Codex", "Gemini 4 Pro", "Grok 4.7", "GitHub Copilot", "Devin", "Mistral Vibe"].map(companyOf), ["Anthropic", "OpenAI", "OpenAI", "Google", "xAI", "GitHub", "Cognition", "Mistral"]);
});
test("models rank by merged work, and count each person once", () => {
  const pull = (user, ai, files = []) => ({ user: { login: user }, ai, files });
  assert.deepEqual(modelRanks([pull("ada", ["Devin"]), pull("ada", ["Claude Opus 5.6"], ["+places/fi/turku/place.json", "+places/fi/turku/buildings/w1.json"]), pull("Ada", ["Claude Opus 5.6"]), pull("bo", ["Claude Opus 5.6", "Devin"]), pull("cy", undefined)]), [
    { name: "Claude Opus 5.6", company: "Anthropic", rank: 1, merged: 3, people: 2, places: ["fi/turku"] },
    { name: "Devin", company: "Cognition", rank: 2, merged: 2, people: 2, places: [] },
  ]);
});

const known = (number, more) => ({ number, title: "A", merged_at: "2026-12-10T00:00:00Z", user: { login: "ada", type: "User" }, files: ["+a"], ...more });
/** A commit that a model signed. Two parents make it a merge. */
const made = (model, login, totalCount = 1) => ({ commit: { message: signed(model)[0], parents: { totalCount }, author: { user: login && { login } } } });
test("only the contributor's own commits count, signatures are asked for once, and a refusal changes nothing else", async () => {
  const questions = [], ask = async (q) => { questions.push(q); return { repository: Object.fromEntries([...q.matchAll(/p(\d+):/g)].map((m) => [m[0].slice(0, -1), { commits: { nodes: [made("Devin", "Ada"), made("Grok 4.7", null), made("Claude Opus 5.6", "a-reviewer"), made("Claude Opus 5.6", "ada", 2)] } }])) }; };
  assert.deepEqual((await readHelpers(ask, [known(1), known(2, { ai: [] })])).map((p) => p.ai), [["Devin", "Grok 4.7"], []]);
  assert.equal(questions.length, 1);
  assert.doesNotMatch(questions[0], /p2:/);
  assert.deepEqual(await readHelpers(async () => { throw new Error("403"); }, [known(1)]), [known(1)]);
});
test("someone whose name starts like a tool is still a person, and a long pull request is read to its end", async () => {
  const page = (nodes, more) => ({ commits: { pageInfo: { hasNextPage: more, endCursor: "next" }, nodes } }), asked = [];
  const ask = async (q) => { asked.push(q); return { repository: { p1: q.includes('after:"next"') ? page([made("Devin", "ada")], false) : page([made("Gemini 4 Pro", "claude-smith"), made("Claude Opus 5.6", "claude")], true) } }; };
  assert.deepEqual((await readHelpers(ask, [known(1)]))[0].ai, ["Claude Opus 5.6", "Devin"]);
  assert.equal(asked.length, 2);
  // When a later page fails, nothing is saved, so the next version of the site asks again.
  assert.equal((await readHelpers(async (q) => { if (q.includes("after:")) throw new Error("502"); return ask(q); }, [known(1)]))[0].ai, undefined);
});
test("a new version keeps the signatures that the live site has", async () => {
  const list = { repository: { pullRequests: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ number: 1, title: "A", mergedAt: "2026-12-10T00:00:00Z", author: { __typename: "User", login: "ada" } }] } } };
  assert.deepEqual(await listToSave({ own: true, ask: async () => list, get: async () => Response.json([known(1, { ai: ["Devin"] })]), say: () => {}, wait: async () => {} }), [known(1, { ai: ["Devin"] })]);
});
test("work without an AI is counted too, and work that GitHub has not told about is left out", () => {
  const pull = (ai) => ({ user: { login: "ada" }, ai, files: [] }), { list, silent, total } = modelsOf([pull(["Devin"]), pull([]), pull([]), pull(undefined)]);
  assert.deepEqual([list.length, silent, total], [1, 2, 3]);
});
