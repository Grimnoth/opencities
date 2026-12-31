import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { arrive, due, EVERY, goodIn, issue, MARK, missing, overall, PATHS, quote, report, twice, verdict, wanted, words } from "../scripts/live-check.mjs";
import { largeFiles } from "../scripts/maps.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const SITE = "https://opencities.dev", A = "a".repeat(40), B = "b".repeat(40);
const ok = { kind: "ok", why: [] }, broken = { kind: "broken", why: ["x"] }, unsure = { kind: "unsure", why: ["y"] }, slow = { kind: "slow", why: ["z"] };
const facts = (live = B, good = A) => ({ site: SITE, live, good, at: 0, run: "https://example.org/run" });
const found = { kind: "broken", failed: [{ path: "/boston", why: ["The map stayed blank."] }] };

test("it asks only for the site and its places, so no visit is counted and nothing costs money", () => {
  const is = (url, method = "GET") => wanted(url, method, SITE);
  assert.deepEqual([is(`${SITE}/boston`), is(`${SITE}/_next/static/a.js`), is("https://maps.example.org/places/us/boston/scene.json")], [true, true, true]);
  assert.deepEqual([is(`${SITE}/api/about`), is(`${SITE}/api/here`), is("https://us.i.posthog.com/e/"), is("https://us-assets.i.posthog.com/static/a.js"), is(`${SITE}/boston`, "POST")], [false, false, false, false, false]);
});

test("a map can't do without its files and the site's code", () => {
  assert.deepEqual([missing(`${SITE}/places/us/boston/scene.json`, 404), missing("https://maps.example.org/places/us/boston/trees.bin", 503), missing(`${SITE}/_next/static/a.js`, 500)], [true, true, true]);
  assert.deepEqual([missing(`${SITE}/places/us/boston/scene.json`, 200), missing(`${SITE}/places/us/boston/sights.json`, 404), missing(`${SITE}/avatars/a.webp`, 500)], [false, false, false]);
  assert.equal(missing(`${SITE}/places/us/boston/sights.json`, 500), true);
});

test("it knows the large files where the live site keeps them, by the names that maps.mjs gives them", () => {
  const folder = mkdtempSync(join(tmpdir(), "live-check-"));
  try {
    writeFileSync(join(folder, "scene.json"), "{}");
    const { names, made } = largeFiles(folder), url = `https://maps.opencities.dev/us/boston/${made}/${names[0]}`;
    assert.deepEqual([wanted(url, "GET", SITE), missing(url, 404), missing(url, 200)], [true, true, false]);
  } finally { rmSync(folder, { recursive: true }); }
});

test("the site is broken, or GitHub's machine had a problem", () => {
  const kind = (seen) => verdict({ status: 200, drawn: true, ...seen }).kind;
  assert.equal(kind({}), "ok");
  assert.deepEqual([kind({ errors: ["boom"] }), kind({ lost: ["/places/a.json (404)"] }), kind({ blank: true }), kind({ said: "The map couldn't load.", drawn: false }), kind({ status: 500 }), kind({ no: "net::ERR_CONNECTION_REFUSED" })], Array(6).fill("broken"));
  assert.deepEqual([kind({ crashed: true, errors: ["boom"] }), kind({ no: "timeout", online: false }), kind({ lost: ["/places/a.json"], online: false }), kind({ status: 403 }), kind({ status: 429 })], Array(5).fill("unsure"));
  // Speed is never judged: a map that didn't come, with nothing wrong, is broken only when this machine drew another one.
  assert.equal(kind({ drawn: false }), "slow");
  assert.equal(overall([slow, slow]).kind, "unsure");
  assert.deepEqual(overall([ok, slow]), { kind: "broken", failed: [{ kind: "broken", why: ["z"] }] });
  assert.equal(overall([ok, unsure]).kind, "unsure");
  assert.equal(overall([unsure, broken]).kind, "broken");
  assert.equal(overall([ok, ok]).kind, "ok");
  // Each file is named once, and only the first few.
  assert.deepEqual(verdict({ status: 200, drawn: true, lost: ["/a", "/a", "/a"] }).why, ["A file didn't load: `/a`"]);
  assert.deepEqual(verdict({ status: 200, drawn: true, lost: [1, 2, 3, 4, 5, 6, 7].map(String) }).why.slice(4), ["A file didn't load: `5`", "And 2 more."]);
});

test("broken takes two looks", () => {
  assert.deepEqual([twice(broken, ok).kind, twice(broken, broken).kind, twice(broken, unsure).kind, twice(unsure, broken).kind, twice(slow, slow).kind, twice(slow, ok).kind], ["ok", "broken", "unsure", "unsure", "slow", "ok"]);
  assert.equal(PATHS.length, 4);
  assert.ok(PATHS.includes("/") && PATHS.includes("/chicago"));
});

test("it looks at a new version, a few times a day, and while something is wrong", () => {
  const state = { at: 1000, checked: A };
  assert.deepEqual([due({}, A, 1000), due(state, B, 1001), due(state, null, 1001), due(state, A, 1001), due(state, A, 1000 + EVERY)], [true, true, true, false, true]);
  assert.deepEqual([due({ ...state, failing: true }, A, 1001), due({ ...state, unsure: 1 }, A, 1001)], [true, true]);
});

test("it waits for the version on release, also when that moves on, and not forever", async () => {
  const run = async (live, next) => {
    let at = 0, asked = 0;
    const came = await arrive(async () => live[Math.min(asked, live.length - 1)], async () => next[Math.min(asked++, next.length - 1)], { most: 100, every: 20, now: () => at, pause: async (ms) => { at += ms; } });
    return [came, asked];
  };
  assert.deepEqual(await run([A], [A]), [true, 1]);
  assert.deepEqual(await run([A, A, B], [B]), [true, 3]);
  assert.deepEqual(await run([A, B, SITE], [B, SITE, SITE]), [true, 3]);
  assert.deepEqual(await run([A], [B]), [false, 6]);
  assert.deepEqual(await run([null], [null]), [false, 6]);
});

test("one issue, which names both versions and the way back, and closes by itself", () => {
  const open = issue(undefined, found, facts(), undefined);
  assert.ok(open.create.startsWith(`${MARK}${A} -->`));
  assert.equal(goodIn(open.create), A);
  for (const part of [B.slice(0, 7), A.slice(0, 7), "`/boston`: The map stayed blank.", "Instant Rollback", "Undo Rollback", "When a change breaks main", `compare/${A}...${B}`]) assert.ok(open.create.includes(part), part);
  const mine = { number: 7, body: open.create };
  // The same trouble is said once. A new version or another page adds to the same issue.
  assert.equal(issue(mine, found, facts(), open.said), null);
  const more = issue(mine, found, facts("c".repeat(40)), open.said);
  assert.equal(more.number, 7);
  assert.ok(more.comment.startsWith("Still broken. ") && !more.comment.includes(MARK));
  assert.equal(issue(mine, { kind: "ok", failed: [] }, facts(), open.said).close, 7);
  assert.equal(issue(undefined, { kind: "ok", failed: [] }, facts(), undefined), null);
  assert.equal(issue(mine, { kind: "unsure", failed: [] }, facts(), open.said), null);
  assert.match(report({ ...facts(B, B), failed: found.failed }), /may be outside the code/);
  assert.match(report({ ...facts(null, null), failed: found.failed }), /Live version: not known/);
});

test("nobody is mentioned by what a page says", () => {
  assert.equal(quote("@someone `x`\nboo"), "`@someone x boo`");
  const body = report({ ...facts(), failed: [{ path: "/", why: [`An error was thrown: ${quote("@someone")}`] }] });
  assert.doesNotMatch(body.replace(/`[^`\n]*`/g, ""), /@\w/);
});

test("it knows the words of a map that loads or failed", () => {
  const { loading, wrong } = words(), en = JSON.parse(read("../src/i18n/en.json"));
  assert.match(en["map.loading"].replace("{place}", "Boston"), loading);
  for (const key of ["map.failed", "map.no3d", "map.tilesFailed"]) assert.ok(wrong.some((w) => w.test(en[key])), key);
});

test("the job is off unless a maintainer turns it on, and can only write issues", () => {
  const job = read("../../.github/workflows/live-check.yml");
  assert.match(job, /\n {4}if: .*&& \(vars\.LIVE_CHECK == 'on' \|\| vars\.LIVE_CHECK == 'dry'\) && \(github\.event_name != 'workflow_run' \|\| github\.event\.workflow_run\.conclusion == 'success'\)\n/);
  assert.match(job, /\n {2}workflow_run:[^\n]*\n {4}workflows: \[Release\]\n {4}types: \[completed\]\n {4}branches: \[main\]\n/);
  // Without it, a run that "Release" starts forgets what it found.
  assert.match(job, /\n {2}live-check:\n(?: {4}(?!steps:).*\n)* {4}cache-mode: write\n/);
  assert.match(job, /\npermissions:\n {2}issues: write[^\n]*\nconcurrency:/);
  assert.match(job, /\n {10}ref: main\n {10}persist-credentials: false\n/);
  assert.doesNotMatch(job, /secrets\.\w|pull_request|repository_dispatch|\n {2}push:/);
  assert.match(job, /vars\.LIVE_CHECK == 'on' && '--go' \|\| '--dry'/);
  const { devDependencies } = JSON.parse(read("../package.json"));
  assert.ok(job.includes(`playwright-core@${devDependencies["playwright-core"]}\n`));
});
