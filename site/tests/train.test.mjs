import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { MOST, PARTS, STEP, confirm, fetchCars, historyOf, joinCars, keyOf, makeTrain, nameOf, nextTrain, readTrain } from "../scripts/train.mjs";

const at = 1_798_000_000, git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "protocol.file.allow=always", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
/** Two repositories: `far` is GitHub's, and `here` is the job's. `pull` makes a pull request from the first commit. */
async function repo(work) {
  const root = mkdtempSync(join(tmpdir(), "train-test-")), far = join(root, "far.git"), here = join(root, "here"), make = join(root, "make");
  try {
    git(root, "init", "-q", "--bare", "-b", "main", far); git(root, "init", "-q", "-b", "main", make); git(make, "remote", "add", "origin", far);
    const commit = (files) => { for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(make, f)), { recursive: true }); writeFileSync(join(make, f), text); } git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
    const base = commit({ a: "1\n" }); git(make, "push", "-q", "origin", "main"); git(root, "clone", "-q", far, here);
    const pull = (number, files) => { git(make, "checkout", "-q", "--detach", base); const sha = commit(files); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: `Add ${number}`, from: `ann/b${number}` }; };
    const onMain = (files) => { git(make, "checkout", "-q", "main"); const sha = commit(files); git(make, "push", "-q", "origin", "main"); git(here, "fetch", "-q", "origin", "main"); return sha; };
    await work({ far, here, make, base, pull, onMain });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test("they are joined one by one, and one that doesn't fit stays out", () => repo(async ({ here, far, base, pull }) => {
  const cars = [pull(1, { b: "2\n" }), pull(2, { a: "3\n" }), pull(3, { a: "4\n" }), pull(4, { c: "5\n" }), pull(5, { ".github/workflows/x.yml": "x" }), pull(6, { b: "2\n", d: "" })];
  assert.equal((await fetchCars(here, cars)).size, 0);
  const { train, out, files } = await joinCars(here, { base, cars, at });
  assert.deepEqual([train.cars.map((c) => c.number), [...out.keys()], files.sort()], [[1, 2, 4, 6], [3, 5], ["a", "b", "c", "d"]]);
  assert.match(out.get(3), /cleanly/); assert.match(out.get(5), /\.github/);
  const log = git(here, "log", "--first-parent", "--format=%P|%B|%ct", `${base}..${train.tip}`);
  assert.equal(log.split("\n")[0].split("|")[0].split(" ")[1], cars[5].sha);
  assert.match(log, /\|Merge pull request #4 from ann\/b4\n\nAdd 4\n+\|1798000000/);
  assert.equal(git(here, "status", "--porcelain"), "");
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], base);
  assert.deepEqual((await joinCars(here, { base, cars, at })).train, train);
  assert.deepEqual((await confirm(here, readTrain(JSON.stringify(train)))).sort(), files);
}));
test("a change never follows a file that main has moved", () => repo(async ({ here, make, pull }) => {
  const car = pull(1, { a: "1\n2\n" });
  git(make, "checkout", "-q", "main"); mkdirSync(join(make, "scripts")); git(make, "mv", "a", "scripts/a"); git(make, "commit", "-qm", "x"); git(make, "push", "-q", "origin", "main"); git(here, "fetch", "-q", "origin", "main");
  await fetchCars(here, [car]);
  const { train, out } = await joinCars(here, { base: git(make, "rev-parse", "HEAD"), cars: [car], at });
  assert.deepEqual([train, [...out.keys()]], [null, [1]]);
}));
test("only the very same train counts", () => repo(async ({ here, base, pull }) => {
  const cars = [pull(1, { b: "2\n" }), pull(2, { c: "3\n" })];
  await fetchCars(here, cars);
  const { train } = await joinCars(here, { base, cars, at });
  await assert.rejects(confirm(here, { ...train, tip: base }), /same train/);
  await assert.rejects(confirm(here, { ...train, cars: [...cars].reverse() }), /same train/);
  await assert.rejects(confirm(here, { ...train, cars: [{ ...cars[0], title: "Other" }, cars[1]] }), /same train/);
  pull(2, { c: "4\n" });
  await assert.rejects(confirm(here, train), /#2 left the train: it has just changed/);
}));
test("a pull request that is on main already, or adds another repository, stays out", () => repo(async ({ here, make, base, pull }) => {
  const same = pull(1, { b: "2\n" });
  git(make, "checkout", "-q", "--detach", base); git(make, "update-index", "--add", "--cacheinfo", `160000,${base},other`); git(make, "commit", "-qm", "x");
  const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-q", "origin", `${sha}:refs/pull/2/head`);
  git(make, "push", "-q", "origin", `${same.sha}:refs/pull/3/head`);
  const cars = [same, { ...same, number: 3 }, { number: 2, sha, title: "x", from: "ann/x" }];
  await fetchCars(here, cars);
  const { train, out } = await joinCars(here, { base, cars, at });
  assert.deepEqual([train.cars.map((c) => c.number), out.get(3), out.get(2)], [[1], "it changes nothing on main", "it adds another repository"]);
  assert.equal((await joinCars(here, { base, cars: [cars[2]], at })).train, null);
}));
test("a broken download is an error, not a conflict", () => repo(async ({ here, base }) => {
  await assert.rejects(joinCars(here, { base, cars: [{ number: 1, sha: "f".repeat(40), title: "x", from: "a/b" }], at }), /#1 couldn't be joined/);
  await assert.rejects(fetchCars(here, [{ number: 9, sha: base }]));
}));
test("no program from the repository's settings runs", () => repo(async ({ here, base, pull }) => {
  const cars = [pull(1, { a: "2\n", ".gitattributes": "a merge=evil filter=evil diff=evil\n" })], ran = join(here, "ran");
  for (const hook of ["reference-transaction", "post-checkout", "post-index-change"]) writeFileSync(join(here, ".git/hooks", hook), `#!/bin/sh\necho ran >> ${ran}\n`, { mode: 0o755 });
  await fetchCars(here, cars); await joinCars(here, { base, cars, at });
  assert.equal(existsSync(ran), false);
}));
test("an odd train is refused", () => {
  const sha = "a".repeat(40), car = { number: 1, sha, title: "x", from: "a/b" }, good = { base: sha, tip: sha, at, cars: [car] }, says = (t) => () => readTrain(JSON.stringify(t));
  assert.deepEqual(readTrain(JSON.stringify(good)), good);
  for (const bad of [null, {}, { ...good, tip: "main" }, { ...good, base: "--upload-pack=x" }, { ...good, at: "now" }, { ...good, cars: [] }, { ...good, cars: [car, car] }, { ...good, cars: [car, { ...car, number: 2 }] }, { ...good, cars: [{ ...car, number: "1" }] }, { ...good, cars: [{ ...car, title: "x\ny" }] }, { ...good, cars: Array.from({ length: MOST + 1 }, (_, i) => ({ ...car, number: i + 1, sha: String(i).padStart(40, "0") })) }]) assert.throws(says(bad), /isn't a train/);
});

const cars = Array.from({ length: 12 }, (_, i) => ({ number: i + 1, sha: String(i + 1).padStart(12, "0").padEnd(40, "0") })), was = (result, ...n) => ({ cars: n.map((i) => keyOf(cars[i - 1])), result, at: 0 });
const next = (ready, ...history) => nextTrain(ready.map((n) => cars[n - 1]), history).cars.map((c) => c.number);
test("whatever is ready goes together, up to a limit", () => {
  assert.deepEqual(next([]), []);
  assert.deepEqual(next([1, 2, 3], was("failed", 4)), [1, 2, 3]);
  assert.equal(next(cars.map((c) => c.number)).length, MOST);
});
test("after a failure the others go first, then the suspects by halves until one fails alone twice", () => {
  const h = [], go = (result, ready) => { const t = next(ready, ...h); h.unshift(was(result, ...t)); return t; }, bad = [1, 2, 3, 4], all = [...bad, 5];
  assert.deepEqual(go("failed", bad), bad);
  assert.deepEqual(go("passed", all), [5]);
  assert.deepEqual(go("failed", bad), [1, 2]);
  assert.deepEqual(go("passed", bad), [3]);
  assert.deepEqual(go("passed", [1, 2, 4]), [4]);
  assert.deepEqual(go("passed", [1, 2]), [1]);
  assert.deepEqual(go("failed", [2]), [2]);
  assert.deepEqual(go("failed", [2]), [2]);
  const { cars: none, out } = nextTrain([cars[1]], h);
  assert.deepEqual([none, out.get(2)], [[], "its checks failed twice when it was alone"]);
  assert.deepEqual(next([2]), [2], "a new version starts again");
});
test("no clear answer is no pass, and never a failure", () => {
  assert.deepEqual(next([1, 2], was("unclear", 1, 2)), [1]);
  assert.deepEqual(next([1], was("unclear", 1), was("unclear", 1)), [1]);
  const three = [was("unclear", 1), was("unclear", 1), was("unclear", 1)];
  assert.match(nextTrain([cars[0]], three, 3_000_000).out.get(1), /rests for an hour/);
  assert.equal(nextTrain([cars[0]], three, 4_000_000).cars.length, 1);
});
test("new ones that fail never keep the suspects waiting", () => {
  assert.deepEqual(next([1, 2, 3, 4, 5, 6], was("failed", 3, 4), was("failed", 1, 2)), [1]);
  assert.deepEqual(next([1, 2, 5, 6], was("failed", 1), was("failed", 1, 2)), [5, 6]);
});
test("two that only fail together never keep another suspect waiting", () => {
  const turns = [was("failed", 1, 2, 3)];
  for (let i = 0; i < 30; i++) { const ns = next([1, 2, 3], ...turns); turns.unshift(was(ns.includes(1) && ns.includes(2) ? "failed" : "passed", ...ns)); }
  assert.ok(turns.slice(0, 10).some((t) => t.cars.includes(keyOf(cars[2]))));
});
test("one that keeps conflicting never holds the others up", () => repo(async ({ here, pull, onMain }) => {
  const ready = [pull(1, { a: "2\n" }), pull(2, { b: "2\n" }), pull(3, { c: "2\n" })], base = onMain({ a: "9\n" });
  const history = [{ cars: ready.slice(0, 2).map(keyOf), result: "failed", at: 0 }], make = (list) => makeTrain(here, { base, ready: list, history, at });
  assert.deepEqual((await make(ready.slice(0, 2))).train.cars.map((c) => c.number), [2]);
  const alone = await make(ready.slice(0, 1));
  assert.deepEqual([alone.train, [...alone.out.keys()]], [null, [1]]);
  pull(3, { c: "3\n" });
  assert.match((await make([ready[2]])).out.get(3), /just changed/);
}));
test("what earlier trains did is read from their checks", () => {
  const run = (...answers) => PARTS.map((part, i) => { const [conclusion, step] = answers[i] ?? answers[0]; return { name: `${part} of ${nameOf(cars.slice(0, 2))}`, conclusion, steps: [{ name: "Set up", conclusion: "SUCCESS" }, { name: STEP, conclusion: step }] }; });
  const ok = ["SUCCESS", "SUCCESS"], no = ["FAILURE", "FAILURE"], result = (r) => historyOf([{ checks: r, at: 0 }])[0]?.result;
  assert.deepEqual(historyOf([{ checks: run(ok), at: 0 }]), [was("passed", 1, 2)]);
  assert.equal(result(run(ok, no, ok)), "failed");
  for (const r of [run(ok, ["CANCELLED", "CANCELLED"], ok), run(ok, ["TIMED_OUT", "FAILURE"], ok), run(ok, ["FAILURE", "SKIPPED"], ok), run(ok, ok, [null, null]), run(ok, ["SUCCESS", "SKIPPED"], ok), run(ok).map((c) => ({ ...c, steps: [] })), run(ok).slice(1), [...run(ok), run(ok)[0]]]) assert.equal(result(r), "unclear");
  assert.deepEqual(historyOf([{ checks: [{ name: "merge", conclusion: "SUCCESS", steps: [] }] }, { checks: [] }]), []);
});

test("ten that passed but keep missing their landing let the others go first", () => {
  const many = Array.from({ length: 11 }, (_, i) => ({ number: i + 1, sha: String(i).padStart(40, "a") })), before = [{ cars: many.slice(0, 10).map(keyOf), result: "passed", at: 0 }];
  assert.equal(nextTrain(many, before).cars[0].number, 11);
});
