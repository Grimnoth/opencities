import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { advice, ahead, behind, decide, farEnough, issue, minutes, minutesLeft, move, pages, soon, still, timing } from "../scripts/release.mjs";

const HOUR = 3_600_000;
const r = (sha, state, ago) => ({ sha, passed: state === "pass", failed: state === "fail", at: 10 * HOUR - ago * HOUR });
const at = (...runs) => { const d = decide(runs, 10 * HOUR); return [d.to?.sha ?? null, d.blocked?.sha ?? null, d.stuck?.sha ?? null]; };

test("release goes to the newest version that passed, and says what holds it", () => {
  assert.deepEqual(at(), [null, null, null]);
  assert.deepEqual(at(r("c", "wait", 0.1), r("b", "pass", 0.3), r("a", "pass", 0.5)), ["b", null, null]);
  // A later pass goes past a failure. A failure after the pass is named, the oldest first.
  assert.deepEqual(at(r("c", "pass", 0.1), r("b", "fail", 0.3)), ["c", null, null]);
  assert.deepEqual(at(r("d", "wait", 0.1), r("c", "fail", 2), r("b", "fail", 3), r("a", "pass", 4)), ["a", "b", null]);
  // Nothing passed: it stays, and after an hour that is worth an issue, also when the checks never finish.
  assert.deepEqual(at(r("b", "wait", 0.1), r("a", "fail", 0.9)), [null, "a", null]);
  assert.deepEqual(at(r("b", "wait", 0.1), r("a", "fail", 1.1)), [null, "a", "a"]);
  assert.deepEqual(at(r("a", "wait", 2)), [null, null, "a"]);
  // A check that somebody stopped is no pass, and nobody has to revert that version.
  assert.deepEqual(at(r("b", "stopped", 2), r("a", "stopped", 3)), [null, null, "a"]);
});

test("half a list is no answer", async () => {
  const full = Array.from({ length: 100 }, (_, i) => i), read = (last) => (page) => page < last ? full : [7];
  assert.equal((await pages(read(3))).length, 201);
  assert.equal(await pages(read(99)), null);
  assert.equal((await pages(read(99), undefined, { part: true })).length, 1000);
  assert.equal((await pages(read(99), (some) => some.includes(5))).length, 100);
  const page = [{ head_sha: "b", conclusion: "success" }, { head_sha: "c", conclusion: "failure" }];
  assert.deepEqual([farEnough("a")(page), farEnough("c")(page), farEnough(null)(page), farEnough(null)([page[1]])], [false, true, true, false]);
  await assert.rejects(pages(() => { throw new Error("busy"); }));
});

test("later pushes don't start the hour again, and a check that was started again isn't a pass", () => {
  const push = (before, hour) => ({ before, timestamp: `2026-12-28T0${hour}:00:00Z` }), pushes = [push("c", 4), push("b", 3), push("a", 2), push("z", 1)];
  assert.equal(behind(pushes, "a"), Date.parse("2026-12-28T02:00:00Z"));
  assert.equal(behind(pushes, "gone"), 0);
  // Two hours without checks, and then a failure ten minutes ago
  assert.equal(decide([r("b", "fail", 0.2)], 10 * HOUR, 8 * HOUR).stuck?.sha, "b");
  assert.equal(decide([r("b", "fail", 0.2)], 10 * HOUR, 9.5 * HOUR).stuck, null);
  const run = { head_sha: "a", status: "completed", conclusion: "success" };
  assert.deepEqual([still(run, "a"), still(run, "b"), still({ ...run, status: "in_progress", conclusion: null }, "a"), still({ ...run, conclusion: "failure" }, "a")], [true, false, false, false]);
});

test("one issue says it is stuck, and closes only when release has moved", () => {
  const stuck = decide([r("b", "fail", 2)], 10 * HOUR), waits = decide([r("b", "wait", 0.1)], 10 * HOUR), moves = decide([r("c", "pass", 1)], 10 * HOUR);
  const { create } = issue(undefined, "a", stuck);
  assert.match(create, /first version whose checks failed is \[b\]/);
  assert.match(issue(undefined, "a", decide([{ ...r("b", "stopped", 2), url: null }], 10 * HOUR)).create, /No version has a clear answer/);
  const open = { number: 5, body: create };
  assert.equal(issue(open, "a", stuck), null); assert.equal(issue(open, "a", waits), null);
  assert.deepEqual(issue(open, "c", moves), { close: 5 });
  // The issue step can fail after a move, so a later run closes it.
  assert.deepEqual(issue(open, "c", waits), { close: 5 });
  // Deleting the branch is no move.
  assert.equal(issue(open, null, waits), null);
  assert.equal(issue(undefined, "a", waits), null); assert.equal(issue(undefined, "c", moves), null);
});

test("the timing is told and holds nothing back", () => {
  assert.match(timing([]), /nothing/);
  const say = (state) => timing([{ context: "other", state: "failure" }, { context: "OpenCities / butter", state, description: "3% slower [x](http://y)" }]);
  assert.match(say("failure"), /would have held this back/); assert.match(say("success"), /wouldn't have held/); assert.match(say("pending"), /isn't a clear answer/);
  assert.doesNotMatch(say("failure"), /\]\(/);
});
test("a timing that can't be read holds nothing back", async () => {
  assert.match(await advice(async () => { throw new Error("busy"); }), /couldn't be read/);
  assert.match(await advice(async () => []), /nothing/);
});

test("release only ever goes forward on main", async () => {
  const dir = mkdtempSync(join(tmpdir(), "release-")), far = join(dir, "far"), here = join(dir, "here");
  const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const save = (m) => { git(here, "commit", "-q", "--allow-empty", "-m", m); return git(here, "rev-parse", "HEAD"); };
  try {
    git(dir, "init", "-q", "--bare", "-b", "main", far); git(dir, "init", "-q", "-b", "main", here); git(here, "remote", "add", "origin", far);
    const a = save("a"), b = save("b"), c = save("c"); git(here, "push", "-q", "origin", "main"); git(here, "fetch", "-q");
    git(here, "checkout", "-q", "-b", "side", a); const side = save("side");
    const runs = [c, side, b, b, a].map((sha) => ({ sha })), shas = async (from) => (await ahead(here, runs, from)).map((x) => x.sha);
    assert.deepEqual(await shas(null), [c, b, a]);
    assert.deepEqual(await shas(b), [c]);
    assert.deepEqual(await shas(side), []);
    await assert.rejects(ahead(here, [{ sha: "0".repeat(40) }], a));
    await move(here, b);
    await assert.rejects(move(here, a)); await assert.rejects(move(here, side));
    assert.equal(git(far, "rev-parse", "release"), b);
    await move(here, c);
    assert.equal(git(far, "rev-parse", "release"), c);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("it can wait between two moves, also when GitHub doesn't say when it moved to where it is", () => {
  const moves = [{ after: "b", timestamp: "2026-12-28T09:13:05Z" }, { after: "a", timestamp: "2026-12-28T09:08:36Z" }], at = (t) => Date.parse(`2026-12-28T${t}Z`);
  assert.deepEqual([minutesLeft(moves, "b", 60, at("09:13:05")), minutesLeft(moves, "b", 60, at("10:12:30")), minutesLeft(moves, "b", 60, at("10:13:05")), minutesLeft(moves, "b", 0, at("09:13:05"))], [60, 1, 0, 0]);
  assert.deepEqual([minutesLeft([], "b", 60), minutesLeft([{}], "b", 60), minutesLeft(moves, "c", 60, at("12:00:00"))], [60, 60, 60]);
  assert.deepEqual([undefined, "", "soon", "-5", "1.5", "0", "30"].map(minutes), [0, 0, 60, 60, 60, 0, 30]);
});
test("the job waits by itself only when that fits in its 10 minutes", () => {
  assert.deepEqual([0, 1, 8, 9, 60].map(soon), [false, true, true, false, false]);
  assert.match(readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8"), /timeout-minutes: 10\n/);
});
