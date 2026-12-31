// Finds the change that broke main, and takes it back only when nothing speaks against it.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { REPO } from "../scripts/pull-request.mjs";
import { touch } from "../scripts/check-neighbors.mjs";
import { after, alike, apartOf, changed, follow, full, fullFor, kind, logOf, lose, taken, landed, marks, next, pathOf, probes, read, refuse, same, undo } from "../scripts/take-back.mjs";

const pass = (sha, more) => ({ sha, passed: true, attempt: 1, at: 1, ...more }), fail = (sha, more) => ({ sha, failed: true, attempt: 2, again: ["tests: npm test"], at: 10, url: "u", ...more }), asked = (sha) => pass(sha, { asked: true, at: 20 });

test("a clear culprit failed twice, and the version before it still passes", () => {
  assert.equal(next(["a", "b"], [fail("b", { attempt: 1 })]).rerun.sha, "b");
  assert.deepEqual(next(["a", "b"], [fail("b")]), { check: "a" });
  assert.deepEqual(next(["a", "b"], [fail("b"), pass("a", { asked: true, at: 5 })]), { check: "a" });
  const { culprit, before } = next(["a", "b"], [fail("b"), asked("a")]);
  assert.deepEqual([culprit.sha, before], ["b", "a"]);
});
test("several merges between two checks are halved until one is left", () => {
  const path = ["a", "b", "c", "d", "e"];
  assert.deepEqual(next(path, [fail("e")]), { check: "c" });
  assert.deepEqual(next(path, [fail("e"), asked("c")]), { check: "d" });
  assert.equal(next(path, [fail("e"), asked("c"), asked("d")]).culprit.sha, "e");
  assert.equal(next(path, [fail("e"), asked("c"), fail("d", { attempt: 1, at: 20 })]).rerun.sha, "d");
  const { culprit, before } = next(path, [fail("e"), asked("c"), fail("d", { at: 20 })]);
  assert.deepEqual([culprit.sha, before], ["d", "c"]);
});
test("a check that passes the second time blames nobody", () => {
  assert.deepEqual(next(["a", "b"], [pass("b", { attempt: 2 })]), {});
  assert.match(next(["a", "b"], [fail("b", { again: [] })]).unclear, /same way twice/);
});
test("only a real failure of our own steps counts, and it has to be the same one", () => {
  const job = (name, step, conclusion = "failure") => ({ name, conclusion, steps: [{ name: "Set up job", conclusion: "success" }, { name: step, conclusion }] });
  assert.deepEqual(same([job("places", "Run npm run check")], [job("places", "Run npm run check")]), ["places: npm run check"]);
  assert.deepEqual(same([job("tests", "Run npm test")], [job("places", "Run npm run check")]), []);
  for (const step of ["Run npm ci", "Run actions/checkout@v4"]) assert.deepEqual(same([job("tests", step)], [job("tests", step)]), []);
  for (const how of ["cancelled", "timed_out", "skipped"]) assert.deepEqual(same([job("tests", "Run npm test")], [job("tests", "Run npm test", how)]), []);
});
test("only the same failures in both logs blame a version", () => {
  const done = "##[error]Process completed with exit code 1.", log = (...l) => [...l.flat(), done].map((x) => `2026-12-28T08:00:00.1234567Z ${x}`).join("\n"), job = (id, name = "tests", step = "Run npm test", conclusion = "failure") => ({ id, name, conclusion, steps: [{ name: step, conclusion }] });
  // What node --test prints for a failed test, as on GitHub.
  const tap = (n, name, more = ["  error: |-", "    Expected values to be strictly equal:", "    1 !== 2", "  code: 'ERR_ASSERTION'", "  name: 'AssertionError'"], pad = "") => [`${pad}not ok ${n} - ${name}`, `${pad}  ---`, `${pad}  duration_ms: 1.01`, `${pad}  type: 'test'`, `${pad}  location: '/home/runner/work/opencities/opencities/site/tests/x.test.mjs:2:1'`, ...(more[0]?.includes("failureType") ? [] : [`${pad}  failureType: 'testCodeFailure'`]), ...more.map((l) => pad + l), `${pad}    TestContext.<anonymous> (file:///home/runner/work/opencities/opencities/site/tests/x.test.mjs:2:30)`, `${pad}  ...`];
  const adds = tap(2, "adds up");
  assert.deepEqual(marks(log("ok 1 - fine", adds, tap(1, "inner", undefined, "    "), tap(3, "outer", ["  failureType: 'subtestsFailed'", "  error: '1 subtest failed'", "  code: 'ERR_TEST_FAILURE'"]), tap(4, "reads", ["  error: \"Cannot read properties of undefined (reading 'x')\"", "  code: 'ERR_TEST_FAILURE'", "  name: 'TypeError'"]), "##[error]places/us/boston: too tall", "✗ places/us/boston", "✗ us/boston and us/cambridge: ground 3.1 m apart", done, "x.ts(1,2): error TS2322: no")),
    ["adds up", "inner", "places/us/boston", "places/us/boston: too tall", "reads", "us/boston and us/cambridge: ground 3.1 m apart", "x.ts(1,2): error TS2322: no"]);
  assert.deepEqual(alike([job(1)], [job(2)], { 1: log(adds, done), 2: log(tap(5, "adds up"), done) }), ["tests: npm test"]);
  assert.deepEqual(alike([job(1)], [job(2)], { 1: log(adds), 2: log(tap(2, "other")) }), []);
  const two = (id) => ({ ...job(id), steps: [...job(id).steps, { name: "Post cleanup", conclusion: "failure" }] });
  assert.deepEqual(alike([two(1)], [two(2)], { 1: log(adds), 2: log(adds) }), []);
  const unused = { id: 3, name: "unused", conclusion: "skipped" };
  assert.deepEqual(alike([job(1), unused], [job(2), unused], { 1: log(adds), 2: log(adds) }), ["tests: npm test"]);
  assert.deepEqual(alike([{ id: 1, name: "tests", conclusion: "failure" }], [job(2)], {}), []);
  assert.deepEqual(alike([job(1)], [job(2)], { 1: log("npm error network"), 2: log("npm error network") }), []);
  assert.deepEqual(alike([job(1, "build", "Run npm run build")], [job(2, "build", "Run npm run build")], { 1: log("Build failed"), 2: log("Build failed"), }), []);
  // Only positive signs that the code failed count. A failed test without its details, an error the network threw, a test file whose process was ended, a time limit or an unknown error names nobody.
  const unreachable = log(tap(2, "reads the map", ["  error: 'connect ENETUNREACH 140.82.112.3:443'", "  code: 'ENETUNREACH'"]), done), fetched = log(tap(2, "reads the map", ["  error: 'fetch failed'", "  code: 'ERR_TEST_FAILURE'", "  name: 'TypeError'"]), done);
  const ended = log(tap(7, "site/tests/big.test.mjs", ["  exitCode: ~", "  signal: 'SIGKILL'", "  error: 'test failed'", "  code: 'ERR_TEST_FAILURE'"]), done);
  for (const l of [unreachable, fetched, ended, log("not ok 2 - adds up", done), log(tap(2, "adds up", ["  error: 'aborted'", "  code: 'ERR_TEST_FAILURE'", "  name: 'AbortError'"])), log(tap(2, "adds up", ["  failureType: 'hookFailure'", "  error: 'x'", "  code: 'ERR_TEST_FAILURE'"])), log(tap(2, "adds up", ["  exitCode: 1", "  error: 'test failed'", "  code: 'ERR_TEST_FAILURE'"])), log(adds, "##[error]Something else went wrong"), log(adds, "  failureType: 'testTimeoutFailure'"), log(adds, "FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory"), log(adds, "##[error]The runner has received a shutdown signal."), log(adds, "##[error]Process completed with exit code 137.")]) assert.deepEqual(marks(l), [], l);
  // A test whose details were cut off before they end shows nothing, also when the runner's error stands inside them.
  const cut = tap(2, "adds up").slice(0, -1), stop = "##[error]The operation was canceled.";
  for (const l of [log(cut), log(cut, done), log(cut, stop), log(adds, cut.slice(0, 7), stop, "  ...")]) assert.deepEqual(marks(l), [], l);
  assert.deepEqual(alike([job(1)], [job(2)], { 1: unreachable, 2: unreachable }), []);
  assert.deepEqual(alike([job(1)], [job(2)], { 1: ended, 2: ended }), []);
  // A job that failed without a clear error, or ran out of time, makes the whole attempt say nothing.
  assert.deepEqual(alike([job(1), job(3, "build", "Run npm run build")], [job(2), job(4, "build", "Run npm run build")], { 1: log(adds), 2: log(adds), 3: "", 4: "" }), []);
  for (const how of ["timed_out", "cancelled", "action_required", null]) assert.deepEqual(alike([job(1), job(3, "build", "Run npm run build", how)], [job(2), job(4, "build", "Run npm run build")], { 1: log(adds), 2: log(adds) }), [], how);
  assert.deepEqual(alike([job(1), job(3, "build", "Run npm run build", "skipped")], [job(2), job(4, "build", "Run npm run build", "success")], { 1: log(adds), 2: log(adds) }), ["tests: npm test"]);
});
test("a log with colors is read by a newer and an older gh, and one that can't be read is an error", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gh-")), path = process.env.PATH, option = "--allow-escape-sequences";
  const log = ["\x1b[36;1mnpm test\x1b[0m", "not ok 2 - adds up", "  ---", "  failureType: 'testCodeFailure'", "  code: 'ERR_ASSERTION'", "  name: 'AssertionError'", "  ...", "✗ us/boston: too tall", "##[error]Process completed with exit code 1."].map((l) => `2026-12-28T08:00:00.1234567Z ${l}`).join("\n");
  // Job 1 has the log, and nothing else can be read.
  const gh = (first) => { writeFileSync(join(dir, "gh"), `#!${process.execPath}\nconst a = process.argv.slice(2), told = a.includes("${option}"), stop = (s) => { console.error(s); process.exit(1); };\n${first}\nif (a[1] !== "repos/${REPO}/actions/jobs/1/logs") stop("gh: Not Found (HTTP 404)");\nconsole.log(${JSON.stringify(log)});\n`); chmodSync(join(dir, "gh"), 0o755); };
  process.env.PATH = `${dir}:${path}`;
  try {
    for (const first of [`if (!told) stop("the response contains terminal escape sequences; pass ${option}");`, `if (told) stop("unknown flag: ${option}\\n\\nUsage:  gh api <endpoint> [flags]");`]) {
      gh(first);
      const read = await logOf(1);
      assert.deepEqual(marks(read), ["adds up", "us/boston: too tall"]);
      await assert.rejects(logOf(2), /HTTP 404/);
    }
    // A log that was cut off, and one that says something else without its codes, name nothing.
    const cut = log.slice(0, log.lastIndexOf("\n")), end = log.slice(cut.length);
    assert.deepEqual(marks(cut), []);
    for (const l of ["SIGKILL\x1b[5CCleanup", "\x1b[31mSIGKILL\x1b[0m", "SIG\x1b[1mKILL", "SIG\x1b[1mKILL\x1b[5CCleanup", "\x1b[2K✗ stale"]) assert.deepEqual(marks(`${cut}\n${l}${end}`), [], l);
    for (const l of ["  error: EACCES\x1b[5Creading file", "  \x1b[31m...\x1b[0m\n  exitCode: 1", "  \x1b[31mexitCode: 1\x1b[0m"]) assert.deepEqual(marks(log.replace("  ...", `${l}\n  ...`)), [], l);
    assert.deepEqual(marks(log.replace("not ok", "\x1b[31mnot ok")), []);
  } finally { process.env.PATH = path; rmSync(dir, { recursive: true, force: true }); }
});
test("only checks that this script asked for in this search count", () => {
  const A = "a".repeat(40), F = "f".repeat(40), me = { login: "github-actions[bot]" }, first = { sha: F, id: 42, attempt: 2, at: Date.parse("2026-12-28T10:00:00Z") };
  const run = (more) => ({ id: 1, path: ".github/workflows/probe.yml", event: "workflow_dispatch", head_branch: "main", actor: me, triggering_actor: me, status: "completed", conclusion: "success", run_attempt: 1, created_at: "2026-12-28T11:00:00Z", display_title: `Check one version ${A} after ${F} run 42 attempt 2`, ...more });
  assert.deepEqual(probes([run()], first).map((c) => [c.sha, c.passed, c.asked]), [[A, true, true]]);
  for (const more of [{ path: ".github/workflows/check.yml" }, { head_branch: "other" }, { event: "push" }, { actor: { login: "ann" } }, { triggering_actor: { login: "ann" } }, { created_at: "2026-12-28T09:00:00Z" }, { display_title: `Check one version ${A} after ${A} run 42 attempt 2` }, { display_title: `Check one version ${A} after ${F} run 42 attempt 1` }, { display_title: `Check one version ${A} after ${F} run 41 attempt 2` }, { display_title: `Check one version ${A} after ${F}` }, { display_title: `Check ${A}` }]) assert.deepEqual(probes([run(more)], first), [], JSON.stringify(more));
  // An old failed check of one version must not make an older pass of the version before count.
  assert.deepEqual(next(["a", "b", "c"], [fail("c"), fail("b", { asked: true, at: 1 }), pass("a", { asked: true, at: 5 })]), { check: "a" });
});
test("the checks of one version run apart from the checks that let pull requests in", () => {
  const read = (f) => readFileSync(new URL(`../../.github/workflows/${f}`, import.meta.url), "utf8"), check = read("check.yml"), probe = read("probe.yml"), jobs = (y) => [...y.matchAll(/^  ([\w-]+):$/gm)].map((m) => m[1]), runs = (y) => [...y.matchAll(/^\s+- run: (.+)$/gm)].map((m) => m[1]);
  assert.doesNotMatch(check, /workflow_dispatch|inputs/);
  assert.equal(jobs(probe).filter((j) => jobs(check).includes(j)).length, 0);
  assert.doesNotMatch(probe, /secrets\.|cache:|: write/);
  assert.match(probe, /^permissions:\n  contents: read\n/m);
  assert.deepEqual(runs(probe), runs(check));
  // With less time than on main, a slow machine would stop the check of a good version, and nobody would learn which merge broke it.
  const limits = (y) => [...y.matchAll(/^    timeout-minutes: (\d+)/gm)].map((m) => m[1]);
  assert.equal(limits(check).length, runs(check).filter((r) => r === "npm ci").length);
  assert.deepEqual(limits(probe), limits(check));
});
test("a stopped check says nothing, and one still running is waited for", () => {
  assert.deepEqual(next(["a", "b"], [{ sha: "b", attempt: 1 }]), {});
  assert.ok(next(["a", "b"], [fail("b"), { sha: "a", running: true }]).wait);
  assert.ok(next(null, [{ sha: "b", running: true }]).wait);
  assert.match(next(["a", "b"], [fail("b"), { sha: "a", asked: true, url: "u" }]).unclear, /no answer/);
  assert.equal(next(["a", "b", "c"], [fail("c"), { sha: "b", attempt: 1 }]).check, "b");
});
test("a later pass ends it, and answers that contradict each other blame nobody", () => {
  assert.deepEqual(next(["a", "b", "c"], [fail("b"), pass("c")]), {});
  assert.match(next(["a", "b"], [fail("b"), fail("a")]).unclear, /outside/);
  assert.match(next(["a", "b", "c"], [fail("c"), asked("b"), fail("b")]).unclear, /once/);
});
test("a history that can't be read takes nothing back", () => { assert.match(next(null, [fail("b")]).unclear, /history/); });

const now = Date.parse("2026-12-28T12:00:00Z"), hours = (n) => now - n * 3_600_000;
const why = (more = {}) => refuse({ parents: ["p", "h"], before: "p", number: 7, pull: { title: "Add a tower", merged_at: "2026-12-28", head: { sha: "h" } }, words: "A tower", files: ["places/us/boston/buildings/w1.json"], later: [], apart: new Set(["places/fr/paris/", "places/gb/london/"]), mine: [], ...more }, now);
test("an ordinary merge can be taken back, and anything else waits for a person", () => {
  assert.equal(why(), null);
  for (const more of [{ parents: ["h", "p"] }, { parents: ["p"] }, { number: null, pull: null }, { before: "x" }, { pull: { title: "x", merged_at: null, head: { sha: "h" } } }, { pull: { title: "x", merged_at: "2026", head: { sha: "other" } } }]) assert.match(why(more), /plain merge/);
  assert.match(why({ files: ["site/b.ts", ".github/workflows/check.yml"] }), /\.github/);
  assert.match(why({ files: [] }), /nobody can tell/);
});
test("something that takes a change back is never taken back", () => {
  for (const title of ["Take back #5", 'Revert "Add a tower"']) assert.match(why({ pull: { title, merged_at: "2026", head: { sha: "h" } } }), /itself/);
  assert.match(why({ words: "Fix\n\nThis reverts commit abc." }), /itself/);
});
test("only later work in other places' own folders, whose maps don't overlap, lets it go back by itself", () => {
  assert.equal(why({ later: [["places/fr/paris/scene.json"], []] }), null);
  assert.match(why({ later: [["places/us/cambridge/scene.json"]] }), /later version/);
  for (const f of ["places/us/boston/buildings/w2.json", "site/a.ts", "places/index.json"]) assert.match(why({ later: [["places/fr/paris/scene.json"], [f]] }), /later version/);
  for (const files of [["places/us/boston/a.json", "site/b.ts"], ["places/us/boston/a.json", "places/fr/paris/b.json"]]) {
    assert.equal(why({ files }), null);
    assert.match(why({ files, later: [["places/gb/london/a.json"]] }), /may build on it/);
  }
});
test("one at a time, two within a day, and never the same one twice", () => {
  assert.match(why({ mine: [{ of: 5, open: true, at: hours(30) }] }), /another/);
  assert.match(why({ mine: [{ of: 5, merged: hours(2) }, { of: 6, merged: hours(23) }] }), /within a day/);
  assert.equal(why({ mine: [{ of: 5, merged: hours(2) }, { of: 6, merged: hours(25) }] }), null);
  assert.match(why({ mine: [{ of: 7, at: hours(90) }] }), /already/);
  // They count from when they landed, not when they were opened, and one closed without landing doesn't count.
  assert.match(why({ mine: [{ of: 5, at: hours(30), merged: hours(1) }, { of: 6, at: hours(40), merged: hours(3) }] }), /within a day/);
  assert.equal(why({ mine: [{ of: 5, at: hours(1) }, { of: 6, at: hours(2), merged: hours(1) }] }), null);
  // Right before one lands, those still open count as well, but not that one itself.
  assert.match(full([{ number: 1, open: true }, { number: 2, merged: hours(5) }, { number: 3, open: true }], now, 3), /within a day/);
  assert.equal(full([{ number: 2, merged: hours(5) }, { number: 3, open: true }], now, 3), null);
});
test("those taken back are counted by who opened them and from which branch, never by a body that can be edited", async () => {
  const at = (h) => new Date(hours(h)).toISOString(), asked = [];
  const issue = (number, merged, state = "closed") => ({ number, state, body: "Somebody edited this", pull_request: { merged_at: merged } }), pull = (number, merged, more = {}) => ({ number, state: merged ? "closed" : "open", merged_at: merged, user: { login: "taker[bot]" }, head: { ref: `take-back/${number - 10}`, repo: { full_name: REPO } }, ...more });
  const pulls = { 11: pull(11, at(2)), 12: pull(12, at(5)), 13: pull(13, null), 14: pull(14, at(1), { head: { ref: "take-back/4", repo: { full_name: "someone/fork" } } }), 15: pull(15, at(1), { head: { ref: "fix", repo: { full_name: REPO } } }) };
  const get = async (path) => { asked.push(path); return path.startsWith("issues") ? [issue(11, at(2)), issue(12, at(5)), issue(13, null, "open"), issue(14, at(1)), issue(15, at(1)), issue(16, at(30))] : pulls[path.split("/")[1]]; };
  // Two landed today, and their bodies lost the first line: the third waits all the same.
  assert.match(await fullFor("taker", 13, now, get), /2 were taken back within a day/);
  assert.equal(asked[0].includes("creator=taker%5Bbot%5D"), true);
  assert.equal(asked.includes("pulls/16"), false);
  assert.deepEqual((await taken("taker", now, get)).map((t) => [t.number, t.of]), [[11, 1], [12, 2], [13, 3]]);
  pulls[12] = pull(12, at(5), { user: { login: "ann" } });
  assert.equal(await fullFor("taker[bot]", 13, now, get), null);
  for (const login of [undefined, "", "a b"]) assert.match(await fullFor(login, 13, now, get), /couldn't say/);
  assert.match(await fullFor("taker", 13, now, async () => { throw new Error("no"); }), /couldn't say/);
  // When the job asks whether to take one back, the same count holds.
  assert.match(why({ mine: [], taken: [{ number: 11, merged: hours(2) }, { number: 12, merged: hours(5) }] }), /within a day/);
  assert.match(why({ mine: [], taken: [{ number: 13, open: true }] }), /another/);
});
test("a landed take-back whose first line was edited away or changed is told to a person, and nothing more goes back meanwhile", () => {
  const h = "a".repeat(40), note = { of: 7, sha: h, head: h, first: h, run: 5, attempt: 1, why: "tests", url: "https://x" }, pr = (number, n) => ({ number, state: "closed", created_at: "2026-12-28T01:00:00Z", pull_request: { merged_at: "2026-12-28T02:00:00Z" }, body: `<!-- take-back ${JSON.stringify(n)} -->` });
  const mine = read([pr(11, note), { ...pr(12, note), body: '<!-- take-back {"of":8 -->' }, pr(16, { ...note, of: 9 }), pr(17, { of: 7, head: h }), pr(18, { ...note, run: "5" })]);
  const at = (number) => ({ number, of: 7, merged: hours(10) });
  const { tell, lost } = follow([at(11), at(12), { ...at(13), merged: hours(30) }, { number: 14, of: 7, open: true }, { ...at(15), merged: hours(200) }, at(16), at(17), at(18)], mine, now);
  assert.deepEqual([tell.map((t) => t.number), lost], [[11], [12, 13, 16, 17, 18]]);
  assert.match(why({ lost }), /#12 took something back, and its first line can't be read/);
});
test("a person is asked once on the take-back itself, and only the job's own comment counts as asked", async () => {
  const said = [], wrote = [], on = { 12: [{ user: { login: "ann" }, body: "<!-- take-back lost -->" }], 13: [{ user: { login: "github-actions[bot]" }, body: "<!-- take-back lost -->\nThis" }] };
  await lose([12, 13], true, async (n) => on[n], async (path, token, body) => wrote.push([path, token, body]), (t) => said.push(t));
  assert.deepEqual(wrote.map(([path, token]) => [path, token]), [["issues/12/comments", null]]);
  assert.match(wrote[0][2], /^body=<!-- take-back lost -->\n.*by hand/s);
  assert.equal(said.length, 2);
  await lose([12], false, async () => [], async () => wrote.push("no"), () => {});
  assert.equal(wrote.length, 1);
});
test("its own pull requests are known by their first line, and the comment is kind", () => {
  const [t, ...rest] = read([{ number: 9, state: "closed", created_at: "2026-12-28T10:00:00Z", pull_request: { merged_at: "2026-12-28T11:00:00Z" }, body: '<!-- take-back {"of":7,"sha":"s","why":"tests: npm test","url":"https://x"} -->\nText' }, { number: 10, state: "open", created_at: "2026-12-28T10:00:00Z", pull_request: {}, body: "Other" }]);
  assert.deepEqual([t.of, t.number, t.open, t.merged, rest.length], [7, 9, false, hours(1), 0]);
  const said = kind(t, "ann", "abc");
  assert.equal(read([{ number: 9, state: "closed", created_at: "2026-12-28T10:00:00Z", pull_request: {}, body: '<!-- take-back {"of":7,"head":"h"} -->' }])[0].head, "h");
  for (const part of [/^<!-- take-back #9 -->/, /@ann, thank you/, /\[tests: npm test\]\(https:\/\/x\)/, /git revert abc/]) assert.match(said, part);
});

test("undoing a merge restores changed and removed files, drops added ones, and refuses when later work changed one of them", async () => {
  const dir = mkdtempSync(join(tmpdir(), "take-back-"));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  try {
    git("init", "-q", "-b", "main"); writeFileSync(join(dir, "a"), "1\n2\n3\n4\n5\n"); writeFileSync(join(dir, "x"), "1\n"); git("add", "."); git("commit", "-q", "-m", "a"); const a = git("rev-parse", "HEAD");
    git("checkout", "-q", "-b", "side"); writeFileSync(join(dir, "a"), "0\n2\n3\n4\n5\n"); writeFileSync(join(dir, "y"), "1\n"); git("rm", "-q", "x"); git("add", "."); git("commit", "-q", "-m", "side"); git("checkout", "-q", "main");
    git("merge", "-q", "--no-ff", "-m", "Merge", "side"); const b = git("rev-parse", "HEAD");
    writeFileSync(join(dir, "z"), "1\n"); git("add", "."); git("commit", "-q", "-m", "z"); const c = git("rev-parse", "HEAD");
    const back = await undo(dir, { sha: b, before: a, number: 7 }, c);
    assert.deepEqual([git("ls-tree", "--name-only", back).split("\n"), git("show", `${back}:a`)], [["a", "x", "z"], "1\n2\n3\n4\n5"]);
    // Another line of the same file: newer git would merge it, the git the checks run wouldn't always, so a person decides.
    writeFileSync(join(dir, "a"), "0\n2\n3\n4\n6\n"); git("add", "."); git("commit", "-q", "-m", "a again");
    assert.equal(await undo(dir, { sha: b, before: a, number: 7 }, git("rev-parse", "HEAD")), null);
    // A file that it added and later work moved would live on under its new name.
    git("reset", "-q", "--hard", c); git("mv", "y", "w"); git("commit", "-q", "-m", "move");
    assert.equal(await undo(dir, { sha: b, before: a, number: 7 }, git("rev-parse", "HEAD")), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("git finds the way between two versions, and undoes a whole merge without touching later work", async () => {
  const dir = mkdtempSync(join(tmpdir(), "take-back-"));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const save = (file, text) => { writeFileSync(join(dir, file), text); git("add", "."); git("commit", "-q", "-m", file); return git("rev-parse", "HEAD"); }, join2 = (from) => { git("merge", "-q", "--no-ff", "-m", "Merge", from); return git("rev-parse", "HEAD"); };
  try {
    git("init", "-q", "-b", "main"); const a = save("a", "1\n");
    git("checkout", "-q", "-b", "side"); save("b", "1\n"); save("c", "1\n"); git("checkout", "-q", "main");
    const b = join2("side"), c = save("d", "1\n"), d = save("e", "1\n");
    assert.deepEqual(await pathOf(dir, [a, d]), [a, b, c, d]);
    assert.deepEqual(await changed(dir, a, b), ["b", "c"]);
    const back = await undo(dir, { sha: b, before: a, number: 7 }, d);
    assert.deepEqual([git("rev-parse", `${back}^`), git("ls-tree", "--name-only", back).split("\n")], [d, ["a", "d", "e"]]);
    git("revert", "-m", "1", "--no-edit", b); assert.equal(git("rev-parse", "HEAD^{tree}"), git("rev-parse", `${back}^{tree}`));
    assert.equal(await undo(dir, { sha: b, before: a, number: 7 }, git("rev-parse", "HEAD")), null);
    git("reset", "-q", "--hard", d);
    assert.equal(await undo(dir, { sha: b, before: a, number: 7 }, save("b", "2\n")), null);
    git("reset", "-q", "--hard", d);
    // A maintainer brings their branch up to date and pushes that: main is then the second parent.
    git("checkout", "-q", "-b", "theirs", c); save("f", "1\n"); const e = join2("main"); git("branch", "-f", "main", e); git("checkout", "-q", "main"); const f = save("g", "1\n");
    assert.deepEqual(await pathOf(dir, [d, e, f]), [d, e, f]);
    assert.equal(await pathOf(dir, [d, f]), null);
    assert.deepEqual(await after(dir, d, f), [["g"], ["e"], ["f"]]);
    // The pull request that took it back counts only while it is the one commit that was made.
    const t = { head: back }, pull = (more) => ({ head: { sha: back }, commits: 1, merge_commit_sha: null, ...more });
    git("branch", "-f", "landed", back); git("checkout", "-q", "-b", "with", f); join2("landed");
    assert.equal(await landed(dir, t, pull(), "with"), back);
    assert.equal(await landed(dir, t, pull({ head: { sha: f } }), "with"), null);
    assert.equal(await landed(dir, t, pull({ commits: 2 }), "with"), null);
    assert.equal(await landed(dir, {}, pull(), "with"), null);
    // Squashed, its commit on main is another one, with the same change.
    git("checkout", "-q", "-b", "squashed", d); git("cherry-pick", "--allow-empty", back); const s = git("rev-parse", "HEAD");
    assert.equal(await landed(dir, t, pull({ merge_commit_sha: s }), "squashed"), s);
    assert.equal(await landed(dir, t, pull({ merge_commit_sha: e }), "squashed"), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("whether two maps overlap doesn't depend on which one is asked about first", () => {
  const a = { center: [60, 0], reach: 3000 }, b = { center: [60.04, 0.10786], reach: 3000 };
  assert.deepEqual([touch(a, b), touch(b, a)], [true, true]);
  assert.deepEqual([touch(a, { ...b, center: [60.04, 0.2] }), touch({ ...b, center: [60.04, 0.2] }, a)], [false, false]);
});
test("the maps of places are apart only when npm run neighbors wouldn't compare them", async () => {
  const dir = mkdtempSync(join(tmpdir(), "take-back-"));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8" }).trim();
  const place = (f, p) => { mkdirSync(join(dir, f), { recursive: true }); writeFileSync(join(dir, f, "place.json"), JSON.stringify(p)); };
  try {
    git("init", "-q", "-b", "main");
    place("places/us/boston", { center: [42.36, -71.06], reach: 3000 }); place("places/us/cambridge", { center: [42.37, -71.11], reach: 3000 });
    place("places/fr/paris", { center: [48.86, 2.35], reach: 6000 }); place("places/gb/london", { center: [51.5, -0.12] });
    git("add", "."); git("commit", "-q", "-m", "places");
    const later = [["places/us/cambridge/scene.json", "places/fr/paris/scene.json"], ["places/gb/london/scene.json", "places/jp/new/scene.json"]];
    assert.deepEqual([...await apartOf(dir, ["HEAD"], ["places/us/boston/buildings/w1.json"], later)], ["places/fr/paris/"]);
    assert.deepEqual([...await apartOf(dir, ["HEAD"], ["places/us/gone/buildings/w1.json"], later)], []);
    // Taking back a change that made Boston's map smaller makes it reach Quincy, 12 km away, again.
    place("places/us/quincy", { center: [42.25, -71.0], reach: 3000 }); place("places/us/boston", { center: [42.36, -71.06], reach: 12000 }); git("add", "."); git("commit", "-q", "-m", "larger");
    place("places/us/boston", { center: [42.36, -71.06], reach: 3000 }); git("add", "."); git("commit", "-q", "-m", "smaller");
    const near = [["places/us/quincy/scene.json", "places/fr/paris/scene.json"]], files = ["places/us/boston/place.json"];
    assert.deepEqual([...await apartOf(dir, ["HEAD"], files, near)].sort(), ["places/fr/paris/", "places/us/quincy/"]);
    assert.deepEqual([...await apartOf(dir, ["HEAD", "HEAD~1"], files, near)], ["places/fr/paris/"]);
    // A place that only one version has is compared where it is.
    assert.deepEqual([...await apartOf(dir, ["HEAD", "HEAD~2"], files, near)].sort(), ["places/fr/paris/", "places/us/quincy/"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
