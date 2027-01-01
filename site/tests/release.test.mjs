import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ahead, behind, checkOf, decide, dueAt, dueNext, farEnough, FULL, issue, LEAD, mainChecks, minutes, minutesLeft, move, pages, plan, soon, still, times } from "../scripts/release.mjs";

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
  const left = (from, tip, every, now) => minutesLeft(dueAt(from, tip, every, now), now);
  assert.deepEqual([left(moves, "b", 60, at("09:13:05")), left(moves, "b", 60, at("10:12:30")), left(moves, "b", 60, at("10:13:05")), left(moves, "b", 0, at("09:13:05"))], [60, 1, 0, 0]);
  assert.deepEqual([left([], "b", 60), left([{}], "b", 60), left(moves, "c", 60, at("12:00:00"))], [60, 60, 60]);
  assert.deepEqual([undefined, "", "soon", "-5", "1.5", "0", "30"].map(minutes), [0, 0, 60, 60, 60, 0, 30]);
});
test("the job waits by itself only when that fits in its 10 minutes", () => {
  assert.deepEqual([0, 1, 8, 9, 60].map(soon), [false, true, true, false, false]);
  assert.match(readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8"), /timeout-minutes: 10\n/);
});

test("one full check of the newest version runs before each move, and not after every merge", () => {
  const now = 10 * HOUR, due = (left) => now + left * 60_000, light = (sha, ago) => ({ ...r(sha, "skipped", ago), skipped: true }), runs = (sha, ago) => ({ ...r(sha, "wait", ago), running: true });
  const step = (list, left, more) => plan({ from: "a", tip: list[0]?.sha ?? "a", list, due: due(left), ...more }, now);
  assert.equal(step([], 0), "stay");
  // Too soon even for the check, then time for it, then it runs, then it passed a little early.
  assert.deepEqual([600, LEAD + 1, LEAD, 0, -90].map((left) => step([light("c", 1), light("b", 2)], left)), ["early", "early", "ask", "ask", "ask"]);
  assert.equal(step([runs("c", 0.1), light("b", 2)], 10), "running");
  assert.equal(step([r("c", "pass", 0.3)], 5), "later"); assert.equal(step([r("c", "pass", 0.3)], 0), "move");
  // Main moved on during the check. What passed in this round goes, or it would never end, however late the job starts.
  assert.equal(step([light("d", 0.1), r("c", "pass", 0.3)], 0), "move"); assert.equal(step([light("d", 0.1), r("c", "pass", 3)], -180), "move");
  // An older pass waits for the newest version, and goes when that fails, or gives no answer twice.
  const old = r("b", "pass", 5);
  assert.equal(step([light("d", 0.1), old], 0), "ask"); assert.equal(step([runs("d", 0.1), old], 0), "running");
  assert.equal(step([r("d", "fail", 0.1), old], 0), "move"); assert.equal(step([light("d", 0.1), old], 0, { tries: 2 }), "move");
  assert.equal(step([light("d", 0.1)], 0, { tries: 2 }), "stay"); assert.equal(step([r("d", "fail", 0.1)], 0), "stay");
  // Trains wait while main fails, so whether a later one mended it is asked at once, and only then.
  assert.equal(step([light("d", 0.1), r("c", "fail", 0.5)], 600), "ask"); assert.equal(step([light("d", 0.1), { ...r("c", "fail", 0.5), running: true }], 600), "running");
  assert.equal(step([light("d", 0.1), r("c", "fail", 0.5)], 600, { tries: 2 }), "stay"); assert.equal(step([r("d", "pass", 0.1), r("c", "fail", 0.5)], 600), "later");
  // Without a time between moves, it asks as soon as something newer landed.
  assert.equal(plan({ from: "a", tip: "b", list: [light("b", 0)] }, now), "ask"); assert.equal(plan({ from: "a", tip: "b", list: [r("b", "pass", 0.3)] }, now), "move");
});
test("a skipped check is no answer, and only main's own checks count", async () => {
  const run = (sha, minute, more) => ({ head_sha: sha, head_branch: "main", event: "push", path: ".github/workflows/check.yml", status: "completed", conclusion: "skipped", created_at: `2026-12-31T02:${minute}:00Z`, ...more }), full = { event: "workflow_dispatch", path: `.github/workflows/${FULL}`, conclusion: "success" };
  const get = async (path) => ({ workflow_runs: path.includes(FULL) ? [run("b", 20, full), run("x", 21, { ...full, head_branch: "side" })] : [run("c", 25), run("b", 10), run("y", 30, { event: "pull_request", conclusion: "success" })] });
  const runs = (await mainChecks(undefined, get)).map(checkOf);
  assert.deepEqual(runs.map((c) => [c.sha, c.passed, c.failed, c.skipped]), [["c", false, false, true], ["b", true, false, false], ["b", false, false, true]]);
  assert.equal(decide(runs).to.sha, "b");
});
test("the full check does what the checks on main do, under names that let no pull request in", () => {
  const read = (f) => readFileSync(new URL(`../../.github/workflows/${f}`, import.meta.url), "utf8"), check = read("check.yml"), full = read(FULL), jobs = (y) => [...y.slice(y.indexOf("\njobs:")).matchAll(/^  ([\w-]+):$/gm)].map((m) => m[1]), runs = (y) => [...y.matchAll(/^\s+- run: (.+)$/gm)].map((m) => m[1]), limits = (y) => [...y.matchAll(/^    timeout-minutes: (\d+)/gm)].map((m) => m[1]);
  assert.deepEqual(runs(full), runs(check)); assert.deepEqual(limits(full), limits(check));
  assert.deepEqual(jobs(full), jobs(check).map((j) => `full-${j}`));
  assert.doesNotMatch(full, /secrets\.|cache:|: write|MAPS_URL|ONLY/);
  for (const f of ["release.yml", "take-back.yml", "auto-merge.yml", "fast-lane.yml", "slow-lane.yml"]) assert.match(read(f), /workflows: \[Check, Full check/, f);
  assert.match(read("release.yml"), /^  actions: write/m);
});

test("release can go out at fixed times in New York", () => {
  const at = times("07:00, 19:00"), z = (t) => Date.parse(t), moved = (t) => [{ after: "a", timestamp: t }, { after: "old", timestamp: "2027-01-01T00:00:00Z" }];
  assert.deepEqual(at, ["07:00", "19:00"]);
  const next = (t) => new Date(dueNext(moved(t), "a", at, z("2027-01-05T00:00:00Z"))).toISOString();
  // In winter, New York is 5 hours behind: 7 AM is 12:00 and 7 PM is 00:00.
  assert.equal(next("2027-01-02T12:00:20Z"), "2027-01-03T00:00:00.000Z");
  assert.equal(next("2027-01-03T00:04:00Z"), "2027-01-03T12:00:00.000Z");
  // In summer it is 4, also right after the clocks change on March 14, 2027.
  assert.equal(next("2027-03-14T00:01:00Z"), "2027-03-14T11:00:00.000Z");
  // A release that was missed is due at once, and GitHub's list may not have the last move yet.
  assert.equal(minutesLeft(z(next("2027-01-02T12:00:20Z")), z("2027-01-03T03:00:00Z")), 0);
  assert.equal(new Date(dueNext([], "a", at, z("2027-01-05T01:00:00Z"))).toISOString(), "2027-01-05T12:00:00.000Z");
  assert.equal(times(undefined), null);
  assert.equal(times(""), null);
  for (const bad of ["7:00", "07:00;19:00", "24:00", "07:00,"]) assert.throws(() => times(bad), /RELEASE_TIMES/);
});
