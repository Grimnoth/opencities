import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { costOf, groupOf, luck, MOST, nameFor, personFor, pick, readDeep, ready, report, shareOf, wouldMerge } from "../scripts/deep-reader.mjs";
import { closed, cut } from "../scripts/sandbox.mjs";

const page = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const model = "claude-sonnet-5-6", small = { input_tokens: 1000, output_tokens: 100 };
const text = (o) => ({ stop_reason: "end_turn", usage: small, content: [{ type: "text", text: JSON.stringify(o) }] });
const runs = (command, usage = small) => ({ stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "run", input: { command } }] });
const good = { verdict: "pass", summary: "Ran it", findings: [] };
/** Gives the prepared replies one after another, and keeps what was asked. */
const talk = (...replies) => { const asked = []; return { asked, ask: async (q) => { asked.push(structuredClone(q)); const r = replies.length > 1 ? replies.shift() : replies[0]; if (r instanceof Error) throw r; return r; } }; };
const read = (t, more) => readDeep({ ask: t.ask, run: async (c) => `ran ${c}`, model, system: "s", text: "t", ...more });

test("shared code, one place with a script, and data are told apart", () => {
  assert.equal(groupOf(["packages/opencities/src/engine/rails.ts"]), "shared");
  assert.equal(groupOf(["places/us/boston/scene.json", "packages/opencities/src/builder/scene.mjs"]), "shared");
  assert.equal(groupOf([".github/deep-reader.md"]), "shared");
  assert.equal(groupOf(["package-lock.json"]), "shared");
  assert.equal(groupOf(["places/fi/turku/scene.json", "packages/opencities/src/builder/cities/fi-turku.mjs", "site/tests/turku.test.mjs"]), "script");
  assert.equal(groupOf(["places/fi/turku/scene.json", "BUILDING.md"]), "data");
});

test("a person keeps deciding about rights, keys, privacy and licenses", () => {
  for (const f of [".github/workflows/check.yml", "package.json", "LICENSE", "places/gb/london/SOURCES.md", "live/src/rules.ts", "site/src/lib/sign-in.ts", "site/scripts/deep-reader.mjs", "site/scripts/train.mjs"]) assert.equal(personFor([f]).length, 1, f);
  assert.deepEqual(personFor(["packages/opencities/src/engine/rails.ts"]), []);
  assert.equal(wouldMerge({ verdict: "pass", person: [], whole: true }).would, true);
  for (const no of [{ verdict: "stop" }, { verdict: "unsure" }, { verdict: null }, { person: ["workflows"] }, { whole: false }]) assert.equal(wouldMerge({ verdict: "pass", person: [], whole: true, ...no }).would, false);
});

test("the choice stays the same for a commit, needs the key and is spread evenly", () => {
  assert.equal(luck("a", "k"), luck("a", "k"));
  assert.notEqual(luck("a", "k"), luck("a", "other"));
  const part = Array.from({ length: 4000 }, (_, i) => luck(`c${i}`, "k")).filter((n) => n < 0.1).length / 4000;
  assert.ok(part > 0.08 && part < 0.12, String(part));
  assert.equal(shareOf(""), 0.1);
  for (const bad of ["0", "2", "-1", "x"]) assert.throws(() => shareOf(bad));
});

const ok = ["places", "tests", "build"].map((name) => ({ name, conclusion: "success", app: { slug: "github-actions" } })), said = [{ context: "claude-review", state: "success" }];
test("only a version that passed everything else is read", () => {
  assert.equal(ready(said, ok), true);
  assert.equal(ready([], ok), false);
  assert.equal(ready([{ context: "claude-review", state: "failure" }], ok), false);
  assert.equal(ready(said, ok.slice(1)), false);
  assert.equal(ready(said, [...ok, { ...ok[0], conclusion: "failure" }]), false);
  assert.equal(ready(said, ok.map((r) => ({ ...r, app: { slug: "somebody" } }))), false);
});

test("it takes the one that waited longest, and none twice", async () => {
  const pull = (number, updated_at, draft = false) => ({ number, draft, updated_at, head: { sha: String(number).repeat(40).slice(0, 40) }, base: { ref: "main" } });
  const ours = { workflow_run: { head_branch: "main", head_repository_id: 1, repository_id: 1 } }, theirs = { workflow_run: { head_branch: "main", head_repository_id: 2, repository_id: 1 } };
  const github = (saved) => async (path) => path.startsWith("pulls?") ? [pull(1, "2026-12-03"), pull(2, "2026-12-01"), pull(3, "2026-12-02"), pull(4, "2026-11-01", true)]
    : path.includes("/files") ? [{ filename: "site/src/x.ts" }] : path.startsWith("actions/artifacts") ? { artifacts: Object.entries(saved).filter(([n]) => path.includes(`name=deep-reader-${n}-`)).map(([, a]) => a) }
    : path.includes("/status") ? { statuses: said } : path.includes("check-runs") ? { check_runs: ok } : assert.fail(path);
  assert.equal((await pick({ key: "k", share: 1, read: github({}) })).number, 2);
  assert.equal((await pick({ key: "k", share: 1, read: github({ 2: ours }) })).number, 3);
  assert.equal((await pick({ key: "k", share: 1, read: github({ 2: theirs }) })).number, 2, "a file that a pull request saved itself doesn't count");
  assert.equal(await pick({ key: "k", share: 1, read: github({ 1: ours, 2: ours, 3: ours }) }), null);
});

test("it runs what Claude asks for, and keeps the conversation as it was", async () => {
  const t = talk(runs("npm test"), text({ ...good, verdict: "stop", findings: [{ file: "a", problem: "b", checked: "c" }] })), a = await read(t);
  assert.equal(a.verdict, "stop");
  assert.equal(a.commands, 1);
  const [one, two] = t.asked;
  assert.deepEqual(two.messages[0], one.messages[0]);
  assert.deepEqual(two.messages[1].content, runs("npm test").content);
  assert.equal(two.messages[2].content[0].content, "ran npm test");
  assert.deepEqual({ ...two, messages: 0 }, { ...one, messages: 0 });
});

test("no whole answer is never a pass", async () => {
  for (const stop_reason of ["refusal", "max_tokens", "pause_turn"]) assert.equal((await read(talk({ ...text(good), stop_reason }))).verdict, null);
  assert.equal((await read(talk({ stop_reason: "end_turn", usage: small, content: [{ type: "text", text: "{" }] }))).verdict, null);
  assert.equal((await read(talk(text({ ...good, verdict: "fine" })))).verdict, null);
  const wrong = { stop_reason: "schema_enforcement_failed", usage: small, content: [] };
  assert.equal((await read(talk(wrong, text(good)))).verdict, "pass");
  assert.equal((await read(talk(wrong))).verdict, null);
});

test("it stops at the limit for money and for questions", async () => {
  assert.equal(costOf(model, { input_tokens: 1e6, output_tokens: 1e6, cache_read_input_tokens: 1e6, cache_creation_input_tokens: 1e6 }), 14.6);
  const dear = talk(runs("x", { input_tokens: 50_000, output_tokens: 0 })), a = await read(dear);
  assert.equal(a.verdict, null);
  assert.ok(a.cost <= MOST, String(a.cost));
  assert.match(dear.asked.at(-1).messages.at(-1).content.at(-1).text, /last answer/);
  const many = talk(runs("x"));
  await read(many, { turns: 5 });
  assert.equal(many.asked.length, 5);
});

test("words from a pull request can't do anything in the summary", () => {
  const r = report({ number: 1, sha: "a".repeat(40), would: false, why: ["it found something to change"], summary: "x\n# Big @somebody [a](https://evil.example)", findings: [], group: "shared", model, commands: 1, cost: 0.1 });
  assert.doesNotMatch(r, /^# Big/m);
  assert.doesNotMatch(r, /@somebody|\]\(https/);
});

test("the container has no network, no rights and nothing from our settings", () => {
  const a = closed("n", [["/tmp/a/new", "/work/new", true], ["/tmp/m", "/work/new/node_modules", false]], { user: "1001:1001" }), after = (flag) => a[a.indexOf(flag) + 1];
  assert.equal(after("--network"), "none");
  assert.equal(after("--cap-drop"), "ALL");
  assert.equal(after("--security-opt"), "no-new-privileges");
  assert.equal(after("--user"), "1001:1001");
  assert.ok(a.includes("--read-only") && a.includes("/tmp/m:/work/new/node_modules:ro"));
  assert.deepEqual(a.filter((x, i) => a[i - 1] === "--env"), ["HOME=/tmp"]);
  assert.doesNotMatch(a.join(" "), /docker\.sock|privileged(?!$)|--env-file|KEY|TOKEN/);
  assert.throws(() => closed("n", [["/tmp/a:/etc", "/work", true]]));
  assert.ok(cut("a".repeat(50_000)).length < 12_100);
});

test("the workflow is off, may write nothing and has a key of its own", () => {
  const w = page(".github/workflows/deep-reader.yml");
  assert.match(w, /vars\.DEEP_READER == 'trial'/);
  assert.doesNotMatch(w, /: write/);
  assert.doesNotMatch(w, /secrets\.(?!DEEP_READER_KEY)/);
  assert.doesNotMatch(w, /pull_request/);
  assert.match(w, /npm ci --ignore-scripts/);
  // The step that holds the key for Claude has no token for GitHub.
  assert.doesNotMatch(w.split("--read ")[1].split("- if:")[0], /GH_TOKEN/);
  assert.ok(w.includes("name: deep-reader-${{ steps.pick.outputs.number }}-${{ steps.pick.outputs.sha }}") && nameFor(1, "a") === "deep-reader-1-a");
  assert.ok(page(".github/deep-reader.md").includes("## The task"));
});
