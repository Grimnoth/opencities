import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { laneOf, waitsFor } from "../scripts/train.mjs";
import { bothAdded, CHECKED, everChanged, joinOf, MOST, PARTS, STEP, confirm, fetchCars, historyOf, joinCars, joinsAs, keyOf, LATER, makeTrain, nameOf, nextTrain, readAs, readTrain, readWord, sinceRead, skillLink, stillRead } from "../scripts/train.mjs";
import { joinMain } from "../scripts/auto-merge.mjs";
import { noticeOf, byMain, land, mainSays, ours, stands, whileRed } from "../scripts/run-train.mjs";
import { bodyOf, standing, undo } from "../scripts/take-back.mjs";
import { checkOf, decide } from "../scripts/release.mjs";
// Taking back is switched on for these tests. One test switches it off.
process.env.TAKE_BACK = "on";

/** The first failure after the newest pass, by the time of the checks alone, for tests that have no versions of main to order them by. */
const byTime = async (runs) => decide(runs.map(checkOf)).blocked;

const at = 1_798_000_000, git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "protocol.file.allow=always", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
/** Two repositories: `far` is GitHub's, and `here` is the job's. `pull` makes a pull request from the first commit. */
async function repo(work) {
  const root = mkdtempSync(join(tmpdir(), "train-test-")), far = join(root, "far.git"), here = join(root, "here"), make = join(root, "make");
  try {
    git(root, "init", "-q", "--bare", "-b", "main", far); git(root, "init", "-q", "-b", "main", make); git(make, "remote", "add", "origin", far);
    const commit = (files) => { for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(make, f)), { recursive: true }); writeFileSync(join(make, f), text); } git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
    const base = commit({ a: "1\n" }); git(make, "push", "-q", "origin", "main"); git(root, "clone", "-q", far, here);
    const pull = (number, files, on = base) => { git(make, "checkout", "-q", "--detach", on); const sha = commit(files); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: `Add ${number}`, from: `ann/b${number}` }; };
    const onMain = (files) => { git(make, "checkout", "-q", "main"); const sha = commit(files); git(make, "push", "-q", "origin", "main"); git(here, "fetch", "-q", "origin", "main"); return sha; };
    await work({ far, here, make, base, pull, onMain });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test("they are joined one by one, and one that doesn't fit stays out", () => repo(async ({ here, far, base, pull }) => {
  const cars = [pull(1, { b: "2\n" }), pull(2, { a: "3\n" }), pull(3, { a: "4\n" }), pull(4, { c: "5\n" }), pull(5, { ".github/workflows/x.yml": "x" }), pull(6, { b: "2\n", d: "" })];
  assert.equal((await fetchCars(here, cars)).size, 0);
  const { train, out, changed } = await joinCars(here, { base, cars, at }), files = (m) => [...new Set([...m.values()].flat().map((c) => c.path))].sort();
  assert.deepEqual([train.cars.map((c) => c.number), [...out.keys()], files(changed)], [[1, 2, 4, 6], [3, 5], ["a", "b", "c", "d"]]);
  assert.match(out.get(3), /cleanly/); assert.match(out.get(5), /\.github/);
  const log = git(here, "log", "--first-parent", "--format=%P|%B|%ct", `${base}..${train.tip}`);
  assert.equal(log.split("\n")[0].split("|")[0].split(" ")[1], cars[5].sha);
  assert.match(log, /\|Merge pull request #4 from ann\/b4\n\nAdd 4\n\nChecked: by its merge train\n+\|1798000000/);
  assert.equal(git(here, "status", "--porcelain"), "");
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], base);
  assert.deepEqual((await joinCars(here, { base, cars, at })).train, train);
  assert.deepEqual(files(await confirm(here, readTrain(JSON.stringify(train)))), files(changed));
}));
test("main skips its checks only for the very version that a train checked", () => repo(async ({ here, base, pull, onMain }) => {
  const cars = [pull(1, { b: "2\n" }), { ...pull(2, { c: "3\n" }), title: `Add 2\n\n${CHECKED}` }], back = { ...pull(3, { d: "4\n" }), from: "ann/take-back/9" }, clash = { ...pull(4, { b: "5\n" }), from: "ann/take-back/8" };
  await fetchCars(here, [...cars, back, clash]);
  const last = async (more) => { const { train } = await joinCars(here, { base, cars, at, ...more }); return git(here, "log", "-1", "--format=%B", train.tip).split("\n").at(-1); };
  assert.equal(await last(), CHECKED);
  // Joined to a newer main, nobody checked it. A title can't say otherwise.
  assert.equal(await last({ base: onMain({ e: "6\n" }), moved: true }), LATER);
  // While main fails, only a real pass on main lets others land again.
  assert.equal(await last({ cars: [...cars, back] }), LATER); assert.equal(await last({ cars: [back, ...cars] }), LATER);
  // One that stays out changes nothing, so the next job builds the same train again.
  const { train, out } = await joinCars(here, { base, cars: [...cars, clash], at });
  assert.ok(out.has(4)); await confirm(here, train);
  const check = readFileSync(new URL("../../.github/workflows/check.yml", import.meta.url), "utf8"), email = git(here, "log", "-1", "--format=%ce", train.tip);
  const rule = `    if: "github.event_name != 'push' || github.event.head_commit.committer.email != '${email}' || !endsWith(github.event.head_commit.message, '${CHECKED}')"`;
  assert.equal(check.split("\n").filter((l) => l === rule).length, 3); assert.equal(check.match(/^ {4}if:/gm).length, 3);
}));
test("what a person cleared is read from git in full, and may only become ordinary files or programs, or go", () => repo(async ({ here, make, base, pull }) => {
  const many = pull(1, Object.fromEntries(Array.from({ length: 61 }, (_, i) => [`places/x/y/buildings/w${i}.json`, "{}"])));
  assert.equal((await joinsAs(here, base, 1)).changed.length, 61); assert.equal((await joinsAs(here, base, 1)).sha, many.sha);
  git(make, "checkout", "-q", "--detach", base); git(make, "mv", "a", "moved"); git(make, "commit", "-qm", "x"); git(make, "push", "-qf", "origin", "HEAD:refs/pull/2/head");
  assert.deepEqual((await joinsAs(here, base, 2)).changed.map((c) => c.path).sort(), ["a", "moved"]);
  const save = (number, work) => { git(make, "checkout", "-q", "--detach", base); work(); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: "x", from: "ann/b", cleared: true }; };
  const link = save(3, () => symlinkSync("a", join(make, "l"))), program = save(4, () => { writeFileSync(join(make, "run"), "x", { mode: 0o755 }); rmSync(join(make, "a")); });
  await fetchCars(here, [link, program]);
  const { train, out } = await joinCars(here, { base, cars: [link, program], at });
  assert.deepEqual(train.cars.map((c) => c.number), [4]); assert.match(out.get(3), /also change l,/);
}));
test("what a person read still counts when main changed nothing in it, or only another part of the file", () => repo(async ({ here, make }) => {
  const lines = (...own) => [...own, ...Array.from({ length: 30 }, (_, i) => `line ${i}`)].join("\n") + "\n", tail = (text, more) => `${text}${more}\n`;
  const put = (from, files) => { git(make, "checkout", "-q", "--detach", from); for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(make, f)), { recursive: true }); if (text === null) rmSync(join(make, f)); else writeFileSync(join(make, f), text); } git(make, "add", "-A"); git(make, "commit", "-qm", "x"); const sha = git(make, "rev-parse", "HEAD"); git(here, "fetch", "-q", make, sha); return sha; };
  const all = ["AGENTS.md", "code.mjs", "site/src/i18n/fr.json", "docs/reviewing.md", "site/scripts/train.mjs", "site/src/lib/sign-in.ts"], start = put("main", Object.fromEntries(all.map((f) => [f, lines()])));
  const says = (main, sha) => sinceRead(here, start.slice(0, 12), main, sha), told = (f) => `main has changed ${f} since someone read it`;
  for (const f of all) {
    const apart = !/reviewing|scripts|sign-in/.test(f), mine = put(start, { [f]: tail(lines(), "mine") }), top = put(start, { [f]: lines("theirs") });
    assert.equal(await says(top, mine), apart ? null : told(f), f);
    assert.equal(await says(put(top, { [f]: lines() }), mine), apart ? null : told(f), `${f}, taken back`);
    // The same place is a conflict, and a line that main already took over is no longer what was read.
    assert.equal(await says(put(start, { [f]: tail(lines(), "theirs") }), mine), told(f), `${f}, same place`);
    const two = put(start, { [f]: tail(lines("first"), "mine") });
    assert.equal(await says(put(start, { [f]: lines("first") }), two), told(f), `${f}, half of it is there`);
    // The very same file on main.
    assert.equal(await says(put(start, { [f]: tail(lines(), "mine"), other: "1\n" }), put(mine, { more: "1\n" })), null, `${f}, the same content`);
    assert.equal(await says(put(start, { [f]: null }), mine), told(f), `${f}, gone`);
  }
  // Git can be told that a page is binary. It is still compared line by line.
  const hidden = put(start, { ".gitattributes": "*.md binary\n", "AGENTS.md": tail(lines("first"), "mine") });
  assert.notEqual(await says(put(start, { "AGENTS.md": lines("first") }), hidden), null);
  // One file that is fine doesn't hide another that decides what lands.
  const wide = put(start, { "AGENTS.md": tail(lines(), "mine"), "docs/reviewing.md": tail(lines(), "mine") });
  assert.equal(await says(put(start, { "AGENTS.md": lines("theirs"), "docs/reviewing.md": lines("theirs") }), wide), told("docs/reviewing.md"));
  assert.deepEqual([...await stillRead(here, start, start, wide, ["AGENTS.md"])], []);
  // Two cleared ones with lines of their own in a file share a train, and two that change the same place in it, or a script that decides what lands, don't.
  const car = (number, files) => { const sha = put(start, files); return { number, sha, title: "x", from: "ann/b", cleared: true }; };
  const { train, out } = await joinCars(here, { base: start, at, cars: [car(1, { "code.mjs": lines("one"), "docs/reviewing.md": lines("one") }), car(2, { "code.mjs": tail(lines(), "two") }), car(3, { "code.mjs": tail(lines(), "three") }), car(4, { "docs/reviewing.md": tail(lines(), "four") })] });
  assert.deepEqual(train.cars.map((c) => c.number), [1, 2]); assert.match(out.get(3), /#1 in this train also changes code\.mjs/); assert.match(out.get(4), /#1 in this train also changes docs\/reviewing\.md/);
}));
test("a cleared pull request may link our own skill where Claude Code looks for it, and nothing else", () => repo(async ({ here, make, base }) => {
  const link = (number, path, to, cleared = true) => { git(make, "checkout", "-q", "--detach", base); mkdirSync(dirname(join(make, path)), { recursive: true }); symlinkSync(to, join(make, path)); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: "x", from: "ann/b", ...(cleared ? { cleared } : { files: [path] }) }; };
  const own = "../../.agents/skills/land", bad = [["land", "../../.agents/skills/submit-pr"], ["land", "/etc"], ["land", `${own}/../../..`], ["land", `${own}/`], ["Land", "../../.agents/skills/Land"], ["a/land", own]].map(([name, to], i) => link(i + 2, `.claude/skills/${name}`, to));
  const cars = [link(1, ".claude/skills/land", own), ...bad, link(20, "places/x/land", own), link(21, ".claude/skills/land", own, false)];
  await fetchCars(here, cars);
  for (const car of cars) { const { train } = await joinCars(here, { base, cars: [car], at }); assert.equal(!!train, car.number === 1, String(car.number)); }
  // Every skill in the project is linked like this, so the rule and the project agree.
  const top = join(import.meta.dirname, "../.."), links = git(top, "ls-files", "-s", "-z", "--", ".claude/skills").split("\0").map((l) => /^(120000) (\w+) \d\t([^]+)$/.exec(l)).filter(Boolean).map(([, mode, blob, path]) => ({ mode, blob, path }));
  assert.ok(links.length >= 3); for (const l of links) assert.ok(skillLink(l), l.path);
}));
test("what a person read on main stops counting once main changes one of its files", () => repo(async ({ here, base, pull, onMain }) => {
  const car = pull(1, { b: "2\n" }), read = base.slice(0, 12), since = (r, main) => sinceRead(here, r, main, car.sha);
  await fetchCars(here, [car]);
  assert.equal(await since(read, onMain({ c: "3\n" })), null);
  for (const r of [base.slice(0, 11), "ffffffffffff", car.sha.slice(0, 12), undefined]) assert.match(await since(r, git(here, "rev-parse", "FETCH_HEAD")), /isn't on main/, String(r));
  const main = onMain({ b: "9\n" });
  assert.equal(await since(read, main), "main has changed b since someone read it");
  assert.equal(await since(main.slice(0, 12), main), null);
}));
test("a branch that took in main before it landed changes only its own files, and a real change still counts wherever it came in", () => repo(async ({ here, make, base, pull, onMain }) => {
  const car = pull(1, { b: "2\n" }); await fetchCars(here, [car]);
  const commit = (path, text) => { writeFileSync(join(make, path), text); git(make, "add", "-A"); git(make, "commit", "-qm", path); }, head = () => git(make, "rev-parse", "HEAD");
  const merge = (ours, theirs, ...how) => { git(make, "checkout", "-q", "--detach", ours); git(make, "merge", "-q", "--no-ff", ...how, "-m", "merge", theirs); return head(); };
  const push = (sha) => { git(make, "push", "-q", "origin", `${sha}:refs/heads/main`); git(here, "fetch", "-q", "origin", "main"); return sha; }, since = (read, main) => sinceRead(here, read.slice(0, 12), main, car.sha);
  // Main changed b before someone read it. An older branch then takes that in, and lands.
  git(make, "checkout", "-q", "--detach", base); commit("d", "1\n"); const old = head();
  const read = onMain({ b: "9\n" }), landed = push(merge(read, merge(old, read)));
  assert.equal(await since(read, landed), null);
  assert.equal(await since(base, landed), "main has changed b since someone read it");
  // Main comes in as the second parent, with a change of b, and then with one that was taken back.
  const joined = (from, ...texts) => {
    git(make, "checkout", "-q", "--detach", from); commit("d", `${from}\n`); const side = head();
    git(make, "checkout", "-q", "--detach", from); for (const t of texts) commit("b", t);
    return push(merge(side, head()));
  };
  const real = joined(landed, "7\n"), back = joined(real, "5\n", "7\n");
  assert.equal(await since(landed, real), "main has changed b since someone read it");
  assert.equal(git(make, "diff", "--name-only", real, back), "d"); assert.equal(await since(real, back), "main has changed b since someone read it");
}));
test("a merge that throws away what main held counts as a change of it", () => repo(async ({ here, make, base, pull }) => {
  const car = pull(1, { b: "2\n" }); await fetchCars(here, [car]);
  const commit = (path, text) => { writeFileSync(join(make, path), text); git(make, "add", "-A"); git(make, "commit", "-qm", path); return git(make, "rev-parse", "HEAD"); };
  git(make, "checkout", "-q", "--detach", base); const start = commit("b", "1\n"), old = commit("d", "1\n");
  git(make, "checkout", "-q", "--detach", start); const read = commit("b", "9\n");
  for (const [ours, theirs] of [[old, read], [read, old]]) {
    git(make, "checkout", "-q", "--detach", ours); git(make, "merge", "-q", "--no-ff", "--no-commit", theirs); git(make, "checkout", old, "--", "b"); git(make, "commit", "-qm", "x");
    const main = git(make, "rev-parse", "HEAD"); git(make, "push", "-qf", "origin", `${main}:refs/heads/main`); git(here, "fetch", "-q", "origin", "main");
    assert.equal(await sinceRead(here, read.slice(0, 12), main, car.sha), "main has changed b since someone read it");
  }
}));
test("a merge counts by what it holds, not by which parent comes first", () => repo(async ({ here, make, base }) => {
  const commit = (path, text) => { writeFileSync(join(make, path), text); git(make, "add", "-A"); git(make, "commit", "-qm", path); return git(make, "rev-parse", "HEAD"); }, at = (sha) => git(make, "checkout", "-q", "--detach", sha);
  const merge = (ours, theirs, { how = [], b } = {}) => { at(ours); git(make, "merge", "-q", "--no-ff", "--no-commit", ...how, ...[theirs].flat()); if (b) writeFileSync(join(make, "b"), b); git(make, "add", "-A"); git(make, "commit", "-qm", "merge"); return git(make, "rev-parse", "HEAD"); };
  const ever = async (read, main) => { git(make, "push", "-qf", "origin", `${main}:refs/heads/main`); git(here, "fetch", "-q", "origin", "main"); return everChanged(here, read, main, [{ path: "b" }]); };
  at(base); const start = commit("b", "1\n"), old = commit("d", "1\n"); at(start); const read = commit("b", "9\n");
  // The branch took in main and became main itself, so the main that someone read is its second parent.
  assert.equal(await ever(read, merge(old, read)), undefined); assert.equal(await ever(read, merge(read, old)), undefined);
  // A merge that wrote b itself, thrown away again by a merge that has it as the second parent. Nothing differs at the end.
  const side = (from, file) => { at(from); return commit(file, "1\n"); }, wrote = merge(side(read, "e"), side(read, "f"), { b: "5\n" });
  const gone = merge(side(read, "g"), wrote, { how: ["-s", "ours"] });
  assert.equal(git(make, "show", `${gone}:b`), "9"); assert.equal(await ever(read, gone), "b"); assert.equal(await ever(read, wrote), "b");
  // An older version chosen by hand, then the right one again.
  const older = merge(old, read, { b: "1\n" }), again = merge(side(read, "h"), older, { how: ["-s", "ours"] });
  assert.equal(await ever(read, older), "b"); assert.equal(await ever(read, again), "b");
  // Two branches that each threw away an older main, joined one after the other: main goes from B to A and back to B, and both joins are git's own.
  const r = again; at(r); commit("b", "A\n"); const a1 = git(make, "rev-parse", "HEAD"), b1 = commit("b", "B\n"), a2 = commit("b", "A\n"), b2 = commit("b", "B\n");
  const f = merge(side(a1, "k"), b1, { how: ["-s", "ours"] }), z = merge(side(b1, "l"), a2, { how: ["-s", "ours"] }), g = merge(b2, f), h = merge(g, z);
  assert.deepEqual([b2, g, h].map((x) => git(make, "show", `${x}:b`)), ["B", "A", "B"]); assert.equal(await ever(b2, g), "b"); assert.equal(await ever(b2, h), "b");
  // Three parents at once.
  assert.equal(await ever(read, merge(read, [side(read, "i"), side(read, "j")])), undefined); assert.equal(await ever(read, merge(read, [side(read, "i"), side(read, "j")], { b: "5\n" })), "b");
}));
test("a merge that git couldn't make alone hides nothing, also when a person kept what git had left there", () => repo(async ({ here, make, base }) => {
  const at = (sha) => git(make, "checkout", "-q", "--detach", sha), head = () => git(make, "rev-parse", "HEAD"), done = () => { git(make, "add", "-A"); git(make, "commit", "-q", "--allow-empty", "-m", "x"); return head(); };
  const tries = {
    "two versions that aren't text": (v) => writeFileSync(join(make, "b"), Buffer.from([0, 1, 0, v === "A" ? 65 : 66])),
    "changed on one side and gone on the other": (v) => (v === "A" ? writeFileSync(join(make, "b"), "A\n") : rmSync(join(make, "b"), { force: true })),
  };
  for (const [name, put] of Object.entries(tries)) for (const [keep, drop] of [["A", "B"], ["B", "A"]]) {
    const merge = (one, two, v) => { at(one); git(make, "merge", "-q", "--no-ff", "-s", "ours", "-m", "x", two); put(v); git(make, "add", "-A"); git(make, "commit", "-q", "--amend", "--allow-empty", "-m", "x"); return head(); };
    at(base); put("A"); const a = done(); at(base); put("B"); const b = done(), of = { A: a, B: b };
    const read = merge(of[keep], of[drop], keep), side = merge(of[drop], of[keep], drop), changed = merge(side, read, drop), kept = merge(read, side, keep), tip = merge(kept, changed, keep);
    git(here, "fetch", "-q", make, tip); assert.equal(git(make, "diff", "--name-only", read, tip), ""); assert.equal(await everChanged(here, read, tip, [{ path: "b" }]), "b", `${name}, ${keep}`);
  }
}));
test("what counts is what main held, not how git would join it", () => repo(async ({ here, make, base }) => {
  const at = (sha) => git(make, "checkout", "-q", "--detach", sha), put = (path, text) => { writeFileSync(join(make, path), text); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
  const ever = (read, main) => { git(here, "fetch", "-q", make, main); return everChanged(here, read, main, [{ path: "b" }]); }, fork = (from, path, text) => { at(from); return put(path, text); };
  // Each merge holds the lines of both its sides, as git's `merge=union` leaves them, and main still goes from one order to another and back.
  const root = fork(base, "b", "root\n"), [A, B] = ["A\n", "B\n"].map((t) => fork(root, "b", t)), M = (x, y, t) => git(make, "commit-tree", "-m", "x", "-p", x, "-p", y, `${fork(root, "b", t)}^{tree}`);
  const read = M(A, B, "A\nB\n"), changed = M(read, M(B, A, "B\nA\n"), "B\nA\n"), tip = M(changed, M(A, B, "A\nB\n"), "A\nB\n");
  assert.equal(git(make, "diff", "--name-only", read, tip), ""); assert.equal(await ever(read, changed), "b"); assert.equal(await ever(read, tip), "b");
  // A file with a similar name is another file.
  const old = fork(base, "d", "1\n"), now = fork(base, "b", "9\n"); git(make, "merge", "-q", "--no-ff", "--no-commit", old); const beside = put("b~notes", "x\n");
  assert.equal(await ever(now, beside), undefined);
  // Main takes in a history that shares nothing with it.
  git(make, "checkout", "-q", "--orphan", "apart"); git(make, "rm", "-rqf", "."); const apart = put("q", "1\n"); at(now); git(make, "merge", "-q", "--allow-unrelated-histories", "-m", "x", apart);
  assert.equal(await ever(now, git(make, "rev-parse", "HEAD")), undefined); await assert.rejects(ever(apart, now));
}));
test("a file named like git's own answer counts, and a version that git can't read is an error", () => repo(async ({ make, base }) => {
  const put = (path, text) => { writeFileSync(join(make, path), text); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); }, pair = `${"a".repeat(40)} ${"b".repeat(40)}\n`;
  const ever = (read, path) => everChanged(make, read, git(make, "rev-parse", "HEAD"), [{ path }]);
  git(make, "checkout", "-q", "--detach", base);
  for (const path of [pair, `${pair}tail`]) { const read = git(make, "rev-parse", "HEAD"); put(path, "1\n"); git(make, "rm", "-qf", "--", path); git(make, "commit", "-qm", "x"); assert.equal(await ever(read, path), path); }
  const read = put("b", "1\n"), between = put("b", "2\n"); put("b", "1\n"); assert.equal(await ever(read, "b"), "b");
  const tree = git(make, "rev-parse", `${between}^{tree}`); rmSync(join(make, ".git", "objects", tree.slice(0, 2), tree.slice(2)), { force: true });
  await assert.rejects(ever(read, "b"), /every version/);
  put("b", "3\n"); await assert.rejects(ever(read, "b"), /every version/);
}));
test("a file with an odd name counts like any other, and thousands of files fit", () => repo(async ({ here, make, base }) => {
  const at = (sha) => git(make, "checkout", "-q", "--detach", sha), write = (path, text) => { writeFileSync(join(make, path), text); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
  for (const path of ["line\nbreak", "\n", "\x02", "a\x01b", " :100644", "\n:1", "東京"]) {
    at(base); const read = write(path, "1\n"), side = write("d", "1\n"); at(read); const plain = write(path, "2\n");
    // Only a merge changes it, and the next one takes that back.
    at(read); write("e", "1\n"); git(make, "merge", "-q", "--no-ff", "--no-commit", side); writeFileSync(join(make, path), "3\n"); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); const merged = git(make, "rev-parse", "HEAD");
    at(read); write("f", "1\n"); git(make, "merge", "-q", "-s", "ours", "-m", "x", merged); const gone = git(make, "rev-parse", "HEAD");
    for (const main of [plain, gone]) { git(here, "fetch", "-q", make, main); assert.equal(await everChanged(here, read, main, [{ path }]), path, JSON.stringify(path)); }
    assert.equal(await everChanged(here, read, gone, [{ path: "b" }]), undefined);
    // One merge that changes two of the files, and git's own join of two that both sides changed.
    at(read); writeFileSync(join(make, "z"), "1\n"); const two = write("y", "1\n"); git(make, "merge", "-q", "--no-ff", "-m", "x", side); const own = git(make, "rev-parse", "HEAD");
    git(make, "checkout", "-q", "--detach", side); git(make, "merge", "-q", "--no-ff", "-m", "x", two); const other = git(make, "rev-parse", "HEAD"); git(here, "fetch", "-q", make, own, other);
    assert.equal(await everChanged(here, two, own, [{ path }, { path: "y" }, { path: "z" }]), undefined); assert.equal(await everChanged(here, two, other, [{ path }, { path: "y" }, { path: "z" }]), undefined);
    const many = Array.from({ length: 20000 }, (_, i) => ({ path: `places/zz/a-long-name-for-a-place/buildings/w${i}-${"x".repeat(60)}.json` }));
    if (path === "東京") { assert.equal(await everChanged(here, read, gone, many), undefined); assert.equal(await everChanged(here, read, gone, [...many, { path }]), path); }
  }
  const long = Array.from({ length: 500 }, (_, i) => ({ path: `${`${"x".repeat(200)}/`.repeat(18)}${i}` })); at(base); const later = write("d", "2\n"); git(here, "fetch", "-q", make, later); assert.equal(await everChanged(here, base, later, long), undefined);
  await assert.rejects(everChanged(here, base, base, [{ path: "\ufffd" }]));
}));
test("what a person acknowledged is the head and the main they were shown, and main changing their files asks again", () => repo(async ({ here, base, pull, onMain }) => {
  const car = pull(1, { b: "2\n" }), shown = readWord(car.sha, base), as = (given, main) => readAs(here, given, car.sha, main);
  await fetchCars(here, [car]);
  assert.equal(await as(shown, base), null);
  for (const r of [car.sha, car.sha.slice(0, 12), `${base.slice(0, 12)}:${base.slice(0, 12)}`, undefined]) assert.match(await as(r, base), /nobody read/, String(r));
  assert.equal(await as(shown, onMain({ c: "3\n" })), null);
  assert.equal(await as(shown, onMain({ b: "9\n" })), "main has changed b since someone read it");
}));
test("one that a person read waits when an earlier one in the train changes the same file that decides what lands", () => repo(async ({ here, make, pull, onMain }) => {
  const lines = Array.from({ length: 20 }, (_, i) => `${i}\n`).join(""), base = onMain({ "package.json": lines });
  const edit = (number, files) => { git(make, "checkout", "-q", "--detach", base); for (const [f, text] of Object.entries(files)) writeFileSync(join(make, f), text); git(make, "add", "."); git(make, "commit", "-qm", "x"); const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: "x", from: `ann/b${number}` }; };
  const one = edit(1, { "package.json": `first\n${lines}` }), two = edit(2, { b: "2\n", "package.json": `${lines}last\n` });
  await fetchCars(here, [one, two]);
  // Two that hold the very same file don't wait for each other, because nobody would read anything new.
  const same = [pull(3, { d: "x\n" }), pull(4, { b: "2\n", d: "x\n" })]; await fetchCars(here, same);
  assert.deepEqual((await joinCars(here, { base, cars: [same[0], { ...same[1], cleared: true }], at })).train.cars.map((c) => c.number), [3, 4]);
  const read = await joinCars(here, { base, cars: [one, { ...two, cleared: true }], at });
  assert.deepEqual(read.train.cars.map((c) => c.number), [1]); assert.match(read.out.get(2), /#1 in this train also changes package\.json/);
  assert.deepEqual((await joinCars(here, { base, cars: [one, two], at })).train.cars.map((c) => c.number), [1, 2]);
  const { train } = await joinCars(here, { base, cars: [one, two], at }), before = new Map();
  await land(here, train, { why: (c, changed, main, b) => { before.set(c.number, b); return null; }, stops: () => null, tell: () => {} });
  assert.equal(before.get(1), base); assert.equal(git(here, "rev-parse", `${before.get(2)}^2`), one.sha);
  assert.equal(await sinceRead(here, base.slice(0, 12), before.get(2), two.sha), "main has changed package.json since someone read it");
}));
test("an edit that git carries to where main renamed the file asks again once main changes it there", () => repo(async ({ here, make, base, onMain }) => {
  const lines = Array.from({ length: 20 }, (_, i) => `${i}\n`).join(""), start = onMain({ a: lines });
  git(make, "checkout", "-q", "-b", "pr", start); writeFileSync(join(make, "a"), lines.replace("5\n", "five\n")); git(make, "commit", "-qam", "edit a"); const sha = git(make, "rev-parse", "HEAD");
  git(make, "checkout", "-q", "main"); git(make, "mv", "a", "b"); git(make, "commit", "-qm", "rename"); const shown = git(make, "rev-parse", "HEAD");
  git(make, "checkout", "-q", "--detach", sha); git(make, "merge", "-q", "--no-edit", shown); const merged = git(make, "rev-parse", "HEAD");
  const changed = git(make, "diff", "--no-renames", "--name-only", shown, merged).split("\n").map((path) => ({ path }));
  assert.deepEqual(changed, [{ path: "b" }]);
  git(make, "checkout", "-q", "main"); writeFileSync(join(make, "b"), lines.replace("15\n", "fifteen\n")); git(make, "commit", "-qam", "edit b"); const main = git(make, "rev-parse", "HEAD");
  assert.equal(await readAs(make, readWord(sha, shown), sha, main), null);
  assert.equal(await readAs(make, readWord(sha, shown), sha, main, changed), "main has changed b since someone read it");
}));
test("one that someone read waits behind an earlier one that changed its file and took it back", () => repo(async ({ here, make, base, pull }) => {
  git(make, "checkout", "-q", "--detach", base); writeFileSync(join(make, "c"), "x\n"); git(make, "add", "c"); git(make, "commit", "-qm", "c");
  git(make, "rm", "-q", "c"); writeFileSync(join(make, "d"), "y\n"); git(make, "add", "d"); git(make, "commit", "-qm", "back");
  const one = { number: 1, sha: git(make, "rev-parse", "HEAD"), title: "x", from: "ann/b1" }; git(make, "push", "-qf", "origin", `${one.sha}:refs/pull/1/head`);
  const two = pull(2, { c: "z\n" });
  await fetchCars(here, [one, two]);
  const { train, out } = await joinCars(here, { base, cars: [one, { ...two, cleared: true }], at });
  assert.deepEqual(train.cars.map((c) => c.number), [1]); assert.match(out.get(2), /#1 in this train also changes c/);
}));
test("a change never follows a file that main has moved", () => repo(async ({ here, make, pull }) => {
  const car = pull(1, { a: "1\n2\n" });
  git(make, "checkout", "-q", "main"); mkdirSync(join(make, "scripts")); git(make, "mv", "a", "scripts/a"); git(make, "commit", "-qm", "x"); git(make, "push", "-q", "origin", "main"); git(here, "fetch", "-q", "origin", "main");
  await fetchCars(here, [car]);
  const { train, out } = await joinCars(here, { base: git(make, "rev-parse", "HEAD"), cars: [car], at });
  assert.deepEqual([train, [...out.keys()]], [null, [1]]);
  // An older git, like the one trains are checked with, follows the move whatever its settings say. Then the list of files stops it
  assert.match((await joinMain(here, [car], () => null)).out.get(1), /cleanly|also change scripts\/a,/);
}));
test("a pull request never undoes something on main that it doesn't list", () => repo(async ({ here, make, base, onMain }) => {
  // Two of them share a change that each took back, and main made the same change for good.
  const save = (files) => { for (const [f, text] of Object.entries(files)) writeFileSync(join(make, f), text); git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
  git(make, "checkout", "-q", "--detach", base); const shared = save({ a: "2\n" });
  const cars = [[1, "b"], [2, "c"]].map(([number, f]) => { git(make, "checkout", "-q", "--detach", shared); const sha = save({ a: "1\n", [f]: "x" }); git(make, "push", "-q", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: "x", from: "ann/b" }; });
  const main = onMain({ a: "2\n", z: "" }); await fetchCars(here, cars);
  const { train, out } = await joinCars(here, { base: main, cars, at });
  assert.deepEqual(train.cars.map((c) => c.number), [1]); assert.match(out.get(2), /also change a,/);
  assert.equal(git(here, "show", `${train.tip}:a`), "2");
  const batch = await joinMain(here, cars, () => null);
  assert.deepEqual([[...batch.merged.keys()], [...batch.out.keys()]], [[1], [2]]);
  assert.equal(git(make, "ls-remote", "origin", "refs/heads/main").split("\t")[0], batch.merged.get(1));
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
test("once one of a failed train has gone, the others go with everybody again, and only once for each failure", () => {
  const h = [was("failed", 1, 2, 3, 4)];
  assert.deepEqual(next([1, 2, 3, 4], ...h), [1, 2]);
  // Number 1 got a new commit, or nobody has cleared it any more.
  assert.deepEqual(next([2, 3, 4, 5], ...h), [2, 3, 4, 5]);
  // It wasn't the cause, so the search by halves starts again.
  assert.deepEqual(next([2, 3, 4, 5], was("failed", 2, 3, 4, 5), ...h), [2, 3]);
  // One that has landed passed before, so it says nothing about the others.
  assert.deepEqual(next([2, 3, 4], was("passed", 1), ...h), [2, 3]);
  // A push to one that was on its way stops a train, and the others don't pay for it.
  assert.deepEqual(next([2, 3, 4], was("unclear", 1, 2, 3, 4)), [2, 3, 4]);
  // One that fails alone twice still stays out.
  assert.deepEqual(next([2], was("failed", 2), was("failed", 2), was("failed", 1, 2)), []);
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

/** A checked train of two buildings in two places, ready to land. */
const checked = (work) => repo(async (r) => {
  const cars = [r.pull(1, { "places/us/one/buildings/w1.json": "{}" }), r.pull(2, { "places/us/two/buildings/w2.json": "{}" })];
  await fetchCars(r.here, cars);
  const { train } = await joinCars(r.here, { base: r.base, cars, at }), said = [], main = () => git(r.here, "ls-remote", r.far, "refs/heads/main").split("\t")[0];
  await work({ ...r, train, main, said, go: (more) => land(r.here, train, { go: true, why: () => null, stops: () => null, last: () => null, tell: (l) => said.push(l), ...more }) });
});
test("a train that only reports pushes nothing", () => checked(async ({ base, main, said, go }) => {
  assert.equal(await go({ go: false }), null);
  assert.equal(main(), base);
  assert.match(said.at(-1), /would land now.*#1, #2.*nothing was pushed/);
}));
test("a train lands with one push, exactly as it was checked", () => checked(async ({ here, train, main, go }) => {
  const merged = await go();
  assert.equal(main(), train.tip);
  assert.deepEqual([...merged.keys()], [1, 2]);
  for (const c of train.cars) assert.equal(git(here, "rev-parse", `${merged.get(c.number)}^2`), c.sha);
  assert.equal(await go(), null);
  assert.equal(main(), train.tip);
}));
test("nothing lands when one of them has to wait, or when the train isn't the same", () => checked(async ({ here, base, train, main, said, go }) => {
  assert.equal(await go({ stops: () => "the checks on main itself fail" }), null);
  assert.match(said.at(-1), /main itself fail/);
  assert.equal(await go({ why: (c) => c.number === 2 ? "it has the label hold" : null }), null);
  assert.match(said.at(-1), /#2 has to wait because it has the label hold/);
  await assert.rejects(land(here, { ...train, tip: base }, { go: true, why: () => null, stops: () => null, last: () => null }));
  assert.equal(main(), base);
}));
test("when main moved, the same ones join the newest main, and nothing is forced", () => checked(async ({ here, main, onMain, train, said, go }) => {
  const moved = onMain({ "package.json": "{}" }), merged = await go();
  assert.equal(git(here, "rev-parse", `${merged.get(1)}^1`), moved);
  assert.equal(main(), merged.get(2));
  assert.equal(git(here, "log", "-1", "--format=%B", main()).trim().split("\n").at(-1), LATER, "nobody checked this mix, so main does");
  assert.deepEqual(train.cars.map((c) => git(here, "rev-parse", `${merged.get(c.number)}^2`)), train.cars.map((c) => c.sha));
  assert.match(said.at(-1), /checks on main will say/);
}));
/** Two edits of one file, far enough apart that git joins them. */
const twice = (r) => {
  const lines = (first, last) => `${first}\n${"x\n".repeat(12)}${last}\n`, start = r.onMain({ s: lines("1", "1") });
  const from = (first, last, n) => { git(r.make, "checkout", "-q", "--detach", start); writeFileSync(join(r.make, "s"), lines(first, last)); git(r.make, "commit", "-qam", "x"); const sha = git(r.make, "rev-parse", "HEAD"); git(r.make, "push", "-qf", "origin", `${sha}:refs/pull/${n}/head`); return { number: n, sha, title: "x", from: "ann/b" }; };
  return { start, one: from("2", "1", 1), two: from("1", "2", 2), other: () => r.onMain({ s: lines("1", "2") }) };
};
test("two edits of one file never land together unless they were checked together", () => repo(async (r) => {
  const { start, one, two, other } = twice(r), main = () => git(r.here, "ls-remote", r.far, "refs/heads/main").split("\t")[0], said = [];
  await fetchCars(r.here, [one, two]);
  // Within one train they are checked together.
  assert.equal((await joinCars(r.here, { base: start, cars: [one, two], at })).train.cars.length, 2);
  const { train } = await joinCars(r.here, { base: start, cars: [one], at }), moved = other();
  assert.equal(await land(r.here, train, { go: true, why: () => null, stops: () => null, last: () => null, tell: (l) => said.push(l) }), null);
  assert.match(said.at(-1), /s changed there too/);
  assert.match((await joinMain(r.here, [one], () => null)).out.get(1), /changed on main too/);
  assert.equal(main(), moved);
}));
test("today's batch takes only one of two edits of one file", () => repo(async (r) => {
  const { one, two } = twice(r), { merged, out } = await joinMain(r.here, [one, two], () => null);
  assert.deepEqual([[...merged.keys()], [...out.keys()]], [[1], [2]]);
}));
test("one that changes more than GitHub lists never holds the others up", () => repo(async ({ here, base, pull }) => {
  const { train, out } = await makeTrain(here, { base, history: [], at, ready: [{ ...pull(1, { b: "2\n", c: "2\n" }), files: ["b"] }, { ...pull(2, { d: "2\n" }), files: ["d"] }] });
  assert.deepEqual([train.cars.map((c) => c.number), "files" in train.cars[0]], [[2], false]);
  assert.match(out.get(1), /also change c/);
}));
test("one that changes more than it lists doesn't keep out one that shares that file", () => repo(async ({ here, base, pull }) => {
  const { train, out } = await makeTrain(here, { base, history: [], at, ready: [{ ...pull(1, { b: "2\n", c: "2\n" }), files: ["b"] }, { ...pull(2, { c: "3\n" }), files: ["c"] }] });
  assert.deepEqual([train.cars.map((c) => c.number), [...out.keys()]], [[2], [1]]);
}));
test("a file that main had and took back is compared too when main moved", () => repo(async ({ here, far, make, base, onMain }) => {
  // The first check had `a` from main already, so its train didn't change it.
  const save = (files) => { for (const [f, text] of Object.entries(files)) writeFileSync(join(make, f), text); git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
  const checkedOn = onMain({ a: "2\n" });
  git(make, "checkout", "-q", "--detach", base); const sha = save({ a: "2\n", b: "x" }); git(make, "push", "-q", "origin", `${sha}:refs/pull/1/head`);
  const car = { number: 1, sha, title: "x", from: "ann/b" }; await fetchCars(here, [car]);
  const { train, changed } = await joinCars(here, { base: checkedOn, cars: [car], at }), said = [];
  assert.deepEqual(changed.get(1).map((c) => c.path), ["b"]);
  const moved = onMain({ a: "1\n" });
  assert.equal(await land(here, train, { go: true, why: () => null, stops: () => null, last: () => null, tell: (l) => said.push(l) }), null);
  assert.match(said.at(-1), /a changed there too/);
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], moved);
}));
test("a file that comes out differently on the new main never lands unchecked", () => repo(async ({ here, far, make, base, onMain }) => {
  const lines = (top, low) => `${top}\n${"-\n".repeat(8)}${low}\n`;
  const save = (text) => { writeFileSync(join(make, "s"), text); git(make, "add", "."); git(make, "commit", "-qm", "its own"); return git(make, "rev-parse", "HEAD"); };
  // Main and the pull request both raise the top, and then the pull request takes that back and raises the foot.
  const start = onMain({ s: lines(10, 0) }), checkedOn = onMain({ s: lines(20, 0) });
  git(make, "checkout", "-q", "--detach", start); const early = save(lines(20, 0)), sha = save(lines(10, 15));
  git(make, "push", "-q", "origin", `${sha}:refs/pull/1/head`);
  const car = { number: 1, sha, title: "x", from: "ann/b" }; await fetchCars(here, [car]);
  const { train } = await joinCars(here, { base: checkedOn, cars: [car], at }), said = [];
  assert.equal(git(here, "show", `${train.tip}:s`), lines(20, 15).trim());
  // Then main takes in that early version, which leaves the file as it is there.
  git(make, "checkout", "-q", "--detach", checkedOn); git(make, "merge", "-q", "--no-ff", "-m", "early", early); git(make, "push", "-q", "origin", "HEAD:main");
  const moved = git(make, "rev-parse", "HEAD");
  assert.equal(git(make, "diff", "--name-only", checkedOn, moved), "");
  assert.equal(await land(here, train, { go: true, why: () => null, stops: () => null, last: () => null, tell: (l) => said.push(l) }), null);
  assert.match(said.at(-1), /s changed there too/);
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], moved);
}));
test("today's batch leaves out a file that main changed and took back", () => repo(async (r) => {
  // Its checks could have run on the version in between.
  const { one, other, start } = twice(r); other(); const back = r.onMain({ s: git(r.here, "show", `${start}:s`) + "\n" });
  assert.equal(git(r.here, "diff", "--name-only", start, back), "");
  assert.match((await joinMain(r.here, [one], () => null)).out.get(1), /s changed on main too/);
}));
test("one that no longer fits the newest main stays out, and the others land without it", () => checked(async ({ here, main, onMain, said, go }) => {
  const moved = onMain({ "places/us/two/buildings/w2.json": "[]" }), asked = [], merged = await go({ why: (c) => { asked.push(c.number); return null; }, last: (cars) => { asked.push(cars.length); return null; } });
  assert.deepEqual([[...merged.keys()], asked], [[1], [1, 1]]);
  assert.deepEqual([main(), git(here, "rev-parse", `${main()}^1`)], [merged.get(1), moved]);
  assert.equal(git(here, "log", "-1", "--format=%B", main()).trim().split("\n").at(-1), LATER, "nobody checked it without the other, so main does");
  assert.match(said.at(-1), /#2 stays out because it doesn't join/);
}));
test("nothing lands when none of them fits, or when one that fits has to wait", () => checked(async ({ main, onMain, said, go }) => {
  onMain({ "places/us/two/buildings/w2.json": "[]" });
  let now = main();
  assert.equal(await go({ why: () => "it has the label hold" }), null);
  assert.match(said.at(-1), /#1 has to wait/);
  assert.equal(main(), now);
  now = onMain({ "places/us/one/buildings/w1.json": "[]" });
  assert.equal(await go(), null);
  assert.match(said.at(-1), /#1 stays out because.*#2 stays out because/);
  assert.equal(main(), now);
}));
test("one that shares a file with another that stays out stays out too", () => repo(async (r) => {
  const { start, one, two } = twice(r), main = () => git(r.here, "ls-remote", r.far, "refs/heads/main").split("\t")[0], said = [];
  // The first also changes a file of its own, and that one changes on main.
  git(r.make, "checkout", "-q", "--detach", one.sha); writeFileSync(join(r.make, "own"), "1\n"); git(r.make, "add", "."); git(r.make, "commit", "-qm", "x");
  one.sha = git(r.make, "rev-parse", "HEAD"); git(r.make, "push", "-qf", "origin", `${one.sha}:refs/pull/1/head`);
  const cars = [one, two, r.pull(3, { d: "3\n" }, start)]; await fetchCars(r.here, cars);
  const { train } = await joinCars(r.here, { base: start, cars, at });
  r.onMain({ own: "2\n" });
  const merged = await land(r.here, train, { go: true, why: () => null, stops: () => null, last: () => null, tell: (l) => said.push(l) });
  assert.deepEqual([...merged.keys()], [3]);
  assert.match(said.at(-1), /#1 stays out because it doesn't join.*#2 stays out because s changed there too/);
  assert.equal(main(), merged.get(3));
}));
test("when main moves right before the push, everything is asked again, about the main that it goes onto", () => checked(async ({ here, base, main, onMain, go }) => {
  let asked = 0, moved;
  const onto = [], merged = await go({ why: (c, changed, at) => { onto.push(at); if (++asked === 1) moved = onMain({ "docs/a.md": "x" }); return null; } });
  assert.equal(asked, 4);
  assert.deepEqual(onto, [base, base, moved, moved]);
  assert.equal(git(here, "rev-parse", `${merged.get(1)}^1`), moved);
  assert.equal(main(), merged.get(2));
}));
test("a train gives up when main keeps moving", () => checked(async ({ main, onMain, said, go }) => {
  let n = 0, moved;
  assert.equal(await go({ why: (c) => { if (c.number === 1) moved = onMain({ [`docs/${++n}.md`]: "x" }); return null; } }), null);
  assert.equal(main(), moved);
  assert.match(said.at(-1), /kept moving/);
}));
test("only runs of main's own workflow tell what earlier trains did", () => {
  const run = (event, name) => ({ checkSuite: { branch: name && { name }, workflowRun: { event } } });
  assert.deepEqual([run("push", "main"), run("schedule", "main"), run("pull_request", "main"), run("push", "other"), run("workflow_run", null), {}].map(ours), [true, true, false, false, false, false]);
});
test("a push that lost its answer still counts, and one that GitHub refuses is an error", () => checked(async ({ far, base, main, train, go }) => {
  writeFileSync(join(far, "hooks/pre-receive"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  await assert.rejects(go(), /push didn't work/);
  assert.equal(main(), base);
  // This one updates main itself and then says no.
  writeFileSync(join(far, "hooks/pre-receive"), `#!/bin/sh\nunset GIT_QUARANTINE_PATH\nread old new ref\necho $new > "$GIT_DIR/refs/heads/main"\nmkdir -p "$GIT_DIR/objects/pack"\ncp -R "$GIT_OBJECT_DIRECTORY"/. "$GIT_DIR/objects/"\nexit 1\n`, { mode: 0o755 });
  assert.deepEqual([...(await go()).keys()], [1, 2]);
  assert.equal(main(), train.tip);
}));
test("when main moves to something inside the train, only the rest lands", () => checked(async ({ here, far, main, train, said, go }) => {
  const inside = git(here, "rev-parse", `${train.tip}^1`);
  let asked = 0;
  // Git alone would push here, because this version of main is already part of the train.
  const merged = await go({ why: () => { if (++asked === 1) git(here, "push", "-q", far, `${inside}:refs/heads/main`); return null; } });
  assert.deepEqual([[...merged.keys()], main()], [[2], merged.get(2)]);
  assert.equal(git(here, "rev-parse", `${main()}^1`), inside);
  assert.match(said.at(-1), /#1 stays out because it changes nothing/);
}));
test("no answer about main is never a pass", () => {
  let n = 9;
  const of = (conclusion, event = "push", head_branch = "main") => ({ conclusion, event, head_branch, created_at: new Date(1000 * n--).toISOString() });
  assert.equal(mainSays([of(null), of("cancelled"), of("failure"), of("success")].reverse()), "failure");
  assert.equal(mainSays([of(null), of("success"), of("failure")]), "success");
  assert.equal(mainSays([of("success", "pull_request"), of("success", "push", "other"), of("skipped")]), undefined);
});
test("ten that passed but keep missing their landing never keep a new one out", () => {
  const many = Array.from({ length: 11 }, (_, i) => ({ number: i + 1, sha: String(i).padStart(40, "a") })), before = [{ cars: many.slice(0, 10).map(keyOf), result: "passed", at: 0 }];
  assert.ok(nextTrain(many, before).cars.some((c) => c.number === 11));
});

/** What GitHub says of an open pull request that nobody has touched. */
const open = { state: "OPEN", isDraft: false, baseRefName: "main", lastEditedAt: null, labels: { nodes: [] } };
test("while main fails, only the pull request that takes back what broke it lands, alone", () => repo(async (r) => {
  const culprit = r.onMain({ "places/us/one/buildings/w1.json": "{}" }), later = r.onMain({ "places/us/two/buildings/w2.json": "{}" }), main = () => git(r.here, "ls-remote", r.far, "refs/heads/main").split("\t")[0];
  // What take-back.mjs pushes: one commit that undoes the merge, on a branch of its own.
  const head = (tip) => undo(r.here, { sha: culprit, before: r.base, number: 9 }, tip), back = await head(later), push = (sha, n) => git(r.here, "push", "-qf", "origin", `${sha}:refs/heads/take-back/9`, `${sha}:refs/pull/${n}/head`);
  push(back, 10);
  // What the checks on main blame now, from GitHub's own records. The pull request only says what to compare with it.
  const found = { blocked: { id: 55, attempt: 2, sha: culprit, failed: true }, step: { culprit: { sha: culprit }, before: r.base } }, apps = { 5: "taker", 6: "other" };
  const note = { of: 9, sha: culprit, head: back, first: culprit, run: 55, attempt: 2, why: "tests: npm test", url: "u" }, pr = (more = {}) => ({ ...open, body: bodyOf(note), headRefName: "take-back/9", headRefOid: back, author: { __typename: "Bot", login: "taker" }, ...more });
  const run = { id: 55, run_attempt: 2, status: "completed", conclusion: "failure" }, ran = (...more) => [{ ...run, head_branch: "main", event: "push", created_at: new Date(5000).toISOString() }, ...more], last = (p = pr(), r = run) => (cars, g) => stands(cars, { ...g, read: async () => p, runOf: async () => r, halt: () => null, cap: () => null, first: async () => byTime, runsOf: async () => ran() });
  const appOf = async (slug) => { const id = Object.keys(apps).find((k) => apps[k] === slug); if (!id) throw new Error("Not Found"); return { id: Number(id), slug }; };
  const car = { number: 10, sha: back, title: "Take back #9", from: "william/take-back/9" }, red = (cars, p = pr(), f = found, more = {}) => whileRed(r.here, cars, { read: async () => p, found: async () => f, app: "5", appOf, ...more });
  assert.equal(await red([car]), null);
  assert.equal(await red([car], pr({ author: { __typename: "Bot", login: "taker[bot]" } })), null);
  for (const [why, ...a] of [
    [/itself fail$/, [car, r.pull(1, { b: "2\n" })]],
    [/main moved after #10 was checked/, [car], pr(), found, { moved: true }],
    [/app that takes changes back/, [car], pr({ author: { __typename: "User", login: "taker" } })],
    [/app that takes changes back/, [car], pr({ author: { __typename: "Bot", login: "other" } })],
    [/app that takes changes back/, [car], pr({ author: { __typename: "Bot", login: "nobody" } })],
    [/app that takes changes back/, [car], pr(), found, { app: undefined }],
    [/app that takes changes back/, [car], pr(), found, { app: "" }],
    [/app that takes changes back/, [car], pr(), found, { appOf: async (slug) => ({ id: 5, slug: `${slug}-x` }) }],
    [/a pull request as this job makes them/, [car], pr({ body: "Take back #9" })],
    [/a pull request as this job makes them/, [car], pr({ body: bodyOf({ ...note, attempt: undefined }) })],
    [/just changed/, [car], pr({ headRefOid: later })],
    [/another attempt/, [car], pr(), { ...found, blocked: { ...found.blocked, attempt: 3 } }],
    [/another attempt/, [car], pr(), { ...found, blocked: { ...found.blocked, failed: false } }],
    [/another attempt/, [car], pr(), { ...found, blocked: { ...found.blocked, id: 56 } }],
    [/another attempt/, [car], pr(), { ...found, blocked: { ...found.blocked, sha: later } }],
    [/another attempt/, [car], pr(), {}],
    [/another attempt/, [car], pr(), null],
    [/don't blame/, [car], pr(), { ...found, step: { culprit: { sha: later }, before: culprit } }],
    [/don't blame/, [car], pr(), { ...found, step: { wait: "Checks are still running." } }],
  ]) assert.match(await red(...a), why);
  // When GitHub can't be read, nothing is blamed.
  assert.match(await whileRed(r.here, [car], { read: async () => pr(), found: async () => { throw new Error("no"); }, app: "5", appOf }), /another attempt/);
  // A look-alike made by hand that also changes something else.
  git(r.here, "checkout", "-q", "--detach", back); writeFileSync(join(r.here, "x"), "1\n"); git(r.here, "add", "."); git(r.here, "commit", "-qm", "x"); const more = git(r.here, "rev-parse", "HEAD");
  git(r.here, "checkout", "-q", "--detach", later); git(r.here, "commit", "-q", "--allow-empty", "-m", "y"); const two = git(r.here, "rev-parse", "HEAD");
  git(r.here, "merge", "-q", "--no-ff", "-m", "z", back); const joined = git(r.here, "rev-parse", "HEAD");
  for (const [sha, why] of [[more, /changes more/], [joined, /it changed after/]]) { push(sha, 10); assert.match(await red([{ ...car, sha }], pr({ headRefOid: sha, body: bodyOf({ ...note, head: sha }) })), why); }
  push(back, 10);
  // It still lands only as a train that was checked, and is asked again right before the push.
  const ordinary = r.pull(1, { "places/us/three/buildings/w3.json": "{}" }), said = [], go = async (cars, p) => { await fetchCars(r.here, cars); const { train } = await joinCars(r.here, { base: later, cars, at }); return land(r.here, train, { go: true, why: () => null, stops: (cwd, c, at) => red(c, p, found, at), last: last(p), tell: (l) => said.push(l) }); };
  assert.equal(await go([ordinary], pr({ author: { __typename: "User", login: "ann" }, headRefOid: ordinary.sha })), null);
  assert.equal(main(), later);
  assert.match(said.at(-1), /itself fail.*#1 can't mend them/);
  // A second failure lands on main after the train was checked: nothing lands, and the next train checks again.
  const train = await (async () => { await fetchCars(r.here, [car]); return (await joinCars(r.here, { base: later, cars: [car], at })).train; })(), worse = r.onMain({ "places/us/four/buildings/w4.json": "{}" });
  assert.equal(await land(r.here, train, { go: true, why: () => null, stops: (cwd, c, at) => red(c, pr(), found, at), last: last(), tell: (l) => said.push(l) }), null);
  assert.equal(main(), worse);
  assert.match(said.at(-1), /main moved after #10 was checked/);
  git(r.make, "reset", "-q", "--hard", later); git(r.make, "push", "-qf", "origin", "main"); git(r.here, "fetch", "-q", "origin", "+main:refs/remotes/origin/main");
  // Right before the push, after every other question, the failed run is read once more: another attempt or a finished rerun lands nothing.
  const asked = [], late = async (r2) => { const { train: t } = await joinCars(r.here, { base: later, cars: [car], at }); return land(r.here, t, { go: true, why: async () => { asked.push("why"); return null; }, stops: (cwd, c, at) => red(c, pr(), found, at), last: async (cars, g) => { asked.push("last"); return stands(cars, { ...g, read: async () => pr(), runOf: async () => r2, halt: () => null, cap: () => null, first: async () => byTime, runsOf: async () => ran() }); }, tell: (l) => said.push(l) }); };
  for (const r2 of [{ ...run, run_attempt: 3 }, { ...run, status: "in_progress" }, { ...run, conclusion: "success" }, { ...run, id: 56 }]) { assert.equal(await late(r2), null); assert.equal(main(), later); assert.match(said.at(-1), /#10 mends doesn't stand as it was any more/); }
  assert.deepEqual(asked.slice(0, 2), ["why", "last"]);
  // A newer version of main passed while the train was asked about, or GitHub can't say: then the take-back is no longer needed, or nobody knows.
  for (const runsOf of [async () => ran({ id: 57, run_attempt: 1, status: "completed", conclusion: "success", head_branch: "main", event: "push", created_at: new Date(6000).toISOString() }), async () => { throw new Error("no"); }, async () => undefined]) {
    const { train: t } = await joinCars(r.here, { base: later, cars: [car], at });
    assert.equal(await land(r.here, t, { go: true, why: () => null, stops: (cwd, c, at) => red(c, pr(), found, at), last: (cars, g) => stands(cars, { ...g, read: async () => pr(), runOf: async () => run, halt: () => null, cap: () => null, first: async () => byTime, runsOf }), tell: (l) => said.push(l) }), null);
    assert.equal(main(), later); assert.match(said.at(-1), /(pass now.*|couldn't say whether the checks on main still fail), and #10 would take a change back|#10 mends doesn't stand/);
  }
  // Once main passes again, a take-back stays out, also when it was checked.
  const { train: green } = await joinCars(r.here, { base: later, cars: [car], at });
  assert.equal(await land(r.here, green, { go: true, why: () => null, stops: (cwd, c, at) => byMain(cwd, c, "success", at), last: last(), tell: (l) => said.push(l) }), null);
  assert.equal(main(), later);
  assert.match(said.at(-1), /checks on main pass now.*#10 would take a change back/);
  assert.deepEqual([...(await go([car])).keys()], [10]);
  assert.equal(git(r.here, "ls-tree", "--name-only", "-r", main()).includes("places/us/one/buildings/w1.json"), false);
}));

test("the failed check a take-back mends has to be the first one after the newest pass on main, in main's order", () => repo(async ({ here, base, onMain }) => {
  const [A, B, C] = [onMain({ a: "A\n" }), onMain({ a: "B\n" }), onMain({ a: "C\n" })];
  const run = (sha, id, conclusion, more) => ({ head_sha: sha, id, run_attempt: 1, status: "completed", conclusion, created_at: new Date(id * 1000).toISOString(), head_branch: "main", event: "push", ...more });
  const pushes = async () => [[base, A], [A, B], [B, C]].map(([before, after]) => ({ before, after })), first = (b) => [run(C, 4, "failure"), b, run(A, 2, "failure", { run_attempt: 2 }), run(base, 1, "success")].filter(Boolean);
  const found = (b, p = pushes) => standing(here, p).then((judge) => judge(first(b))).then((c) => c && [c.id, c.attempt]);
  assert.deepEqual(await found(run(B, 3, "failure")), [2, 2]);
  // B passed meanwhile: C is the first failure after a pass now, and A isn't.
  assert.deepEqual(await found(run(B, 3, "success")), [4, 1]);
  assert.equal(await found(run(B, 3, null, { status: "in_progress" })), null);
  assert.equal(await found(run(B, 3, "cancelled")), null);
  // A train had checked B, so main skipped it. That says nothing and never will.
  assert.deepEqual(await found(run(B, 3, "skipped")), [2, 2]);
  assert.equal(await found(null), null);
  // A train pushes several versions at once, and only its last has a check.
  assert.deepEqual(await found(null, async () => [{ before: base, after: A }, { before: A, after: C }]), [2, 2]);
  assert.equal(await found(run(B, 3, "failure"), async () => [{ before: A, after: B }, { before: B, after: C }]), null);
  // The newest pass is found by main's order, not by when its check ran.
  const back = { number: 10, sha: "b", from: "william/take-back/9" }, note = '<!-- take-back {"of":9,"sha":"a","head":"b","first":"a","run":2,"attempt":2,"why":"w","url":"u"} -->';
  const gate = (b) => stands([back], { grant: { number: 10, sha: "b", run: 2, attempt: 2, base: "m", branch: "take-back/9", body: note }, base: "m", read: async () => ({ ...open, body: note, headRefName: "take-back/9", headRefOid: "b" }), runOf: async () => run(A, 2, "failure", { run_attempt: 2 }), halt: () => null, cap: () => null, runsOf: async () => first(b).map((r, i) => ({ ...r, created_at: new Date(9000).toISOString() - i })), first: () => standing(here, pushes) });
  assert.equal(await gate(run(B, 3, "failure")), null);
  for (const b of [run(B, 3, "success"), run(B, 3, null, { status: "in_progress" })]) assert.match(await gate(b), /#10 mends doesn't stand/);
  assert.equal(await (await standing(here, pushes))([run(C, 4, "failure"), run(B, 3, "failure"), run(A, 2, "failure", { run_attempt: 2, created_at: new Date(9000).toISOString() }), run(base, 1, "success")]).then((c) => c?.id), 2);
}));

test("only a take-back alone may delete a file, as taking back a merge that added it does", () => repo(async ({ here, make, base, pull }) => {
  git(make, "checkout", "-q", "--detach", base); git(make, "rm", "-q", "a"); git(make, "commit", "-qm", "x"); const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-qf", "origin", `${sha}:refs/pull/7/head`);
  const gone = { number: 7, sha, title: "Take back #6", from: "william/take-back/6", files: ["a"] }, other = { ...pull(1, { b: "2\n" }), files: ["b"] }, join = async (cars) => { await fetchCars(here, cars); return joinCars(here, { base, cars, at }); };
  assert.deepEqual((await join([{ ...gone, back: true }])).train.cars.map((c) => c.number), [7]);
  for (const cars of [[gone], [{ ...gone, back: true }, other], [other, { ...gone, back: true }]]) assert.match((await join(cars)).out.get(7), /isn't among its files/);
}));
test("the list of checks on main is read last, a switched off take-back stays, and the daily limit is asked again", async () => {
  const note = '<!-- take-back {"of":9,"sha":"a","head":"b","first":"a","run":55,"attempt":2,"why":"w","url":"u"} -->', run = { id: 55, run_attempt: 2, status: "completed", conclusion: "failure" };
  const back = { number: 10, sha: "b", from: "william/take-back/9" }, plain = { number: 1, sha: "b", from: "ann/fix" }, A = { ...run, head_branch: "main", event: "push", created_at: new Date(5000).toISOString() };
  const asked = [], check = (cars, more = {}) => stands(cars, { grant: cars.includes(back) ? { number: 10, sha: "b", run: 55, attempt: 2, base: "m", branch: "take-back/9", body: note } : null, base: "m", read: async () => ({ ...open, body: note, headRefName: "take-back/9", headRefOid: "b" }), runOf: async () => run, halt: () => null, cap: () => null, runsOf: async () => (asked.push("runs"), [A]), first: async () => (asked.push("pushes"), async () => (asked.push("judge"), { id: 55, attempt: 2 })), ...more });
  assert.equal(await check([back]), null);
  assert.deepEqual(asked, ["pushes", "runs", "judge"]);
  // Switched off, an open take-back lands nowhere, and the others go on as before.
  assert.match(await check([back], { on: false }), /switched off, and #10 would take a change back/);
  assert.equal(await check([plain], { read: async () => ({ ...open, body: "", headRefName: "fix", headRefOid: "b" }), runsOf: async () => [{ ...A, conclusion: "success" }], on: false }), null);
  assert.match(await whileRed(".", [back], { on: false, read: async () => assert.fail("not asked") }), /switched off/);
  // Too many landed within a day: it waits, and so it does when GitHub can't say.
  assert.match(await check([back], { cap: async () => "3 were taken back within a day already" }), /#10 has to wait: 3 were taken back/);
  assert.match(await check([back], { cap: async () => { throw new Error("no"); } }), /#10 has to wait: GitHub couldn't say/);
});
test("a take-back goes only while the failed run that it mends stands as it was, and only with a train", async () => {
  const note = '<!-- take-back {"of":9,"sha":"a","head":"b","first":"a","run":55,"attempt":2,"why":"w","url":"u"} -->', run = { id: 55, run_attempt: 2, status: "completed", conclusion: "failure" };
  const back = { number: 10, sha: "b", from: "william/take-back/9" }, plain = { number: 1, sha: "b", from: "ann/fix" }, A = { ...run, head_branch: "main", event: "push", created_at: new Date(5000).toISOString() }, passed = { ...A, id: 57, run_attempt: 1, conclusion: "success", created_at: new Date(6000).toISOString() }, check = (cars, p, r = run, more = {}) => stands(cars, { grant: cars.includes(back) ? { number: 10, sha: "b", run: 55, attempt: 2, base: "m", branch: "take-back/9", body: note } : null, base: "m", read: async () => ({ ...open, headRefName: "take-back/9", headRefOid: "b", ...p }), runOf: async () => { if (r instanceof Error) throw r; return r; }, halt: () => null, cap: () => null, first: async () => byTime, runsOf: async () => (cars.includes(back) ? [A] : [A, passed]), ...more });
  assert.equal(await check([back], { body: note, headRefName: "take-back/9" }), null);
  // Read last: the head, how many were taken back, and the newest answer of the checks on main.
  assert.match(await check([back], { body: note, headRefOid: "c" }), /changed after it was checked/);
  assert.match(await check([back], { body: note }, run, { halt: () => "Too many were taken back." }), /^Too many were taken back$/);
  assert.match(await check([back], { body: note }, run, { runsOf: async () => [A, passed] }), /pass now.*, and #10 would take/);
  // A was read failed, then somebody started attempt 3 while the rest was asked, and a later version B fails too: B's answer alone must not let it through.
  const rerun = [{ ...A, run_attempt: 3, status: "in_progress", conclusion: null }, { ...A, id: 60, run_attempt: 1, created_at: new Date(6000).toISOString() }];
  assert.match(await check([back], { body: note }, run, { runsOf: async () => rerun }), /#10 mends doesn't stand/);
  assert.match(await check([back], { body: note }, run, { runsOf: async () => [rerun[1]] }), /#10 mends doesn't stand/);
  // A failed, B's check still ran and C failed. When B passes meanwhile, A isn't the first failure after the newest pass, though it is in the list and main is red.
  const later = { ...A, id: 61, run_attempt: 1, created_at: new Date(7000).toISOString(), created_at: "2026-01-03" }, B = (more) => ({ ...A, id: 60, run_attempt: 1, created_at: new Date(6000).toISOString(), created_at: "2026-01-02", ...more });
  assert.match(await check([back], { body: note }, run, { runsOf: async () => [later, B({ conclusion: "success" }), { ...A, created_at: "2026-01-01" }] }), /#10 mends doesn't stand/);
  assert.equal(await check([back], { body: note }, run, { runsOf: async () => [later, B(), { ...A, created_at: "2026-01-01" }] }), null);
  assert.match(await check([back], { body: note }, run, { runsOf: async () => [later, B(), A], first: async () => null }), /#10 mends doesn't stand/);
  assert.match(await check([plain], { body: "", headRefName: "fix" }, run, { runsOf: async () => [A] }), /fail/);
  assert.match(await check([plain], { body: "", headRefName: "fix" }, run, { runsOf: async () => { throw new Error("no"); } }), /no answer now/);
  for (const [cars, p, r] of [[[back], { body: note }, { ...run, run_attempt: 3 }], [[back], { body: note }, { ...run, status: "in_progress", conclusion: null }], [[back], { body: note }, { ...run, conclusion: "success" }], [[back], { body: note }, { ...run, id: 56 }], [[back], { body: note }, new Error("no")], [[plain], { body: note, headRefName: "fix" }, { ...run, run_attempt: 3 }], [[plain], { body: "", headRefName: "take-back/9" }]]) assert.match(await check(cars, p, r), /mends doesn't stand|changed after it was checked|would take a change back/);
  assert.match(await stands([back], { read: async () => { throw new Error("no"); }, runOf: async () => run }), /couldn't say/);
  // Cleared while main passed, it gets a take-back's first line, and then main fails: nothing let it through in this try, so its text counts for nothing.
  for (const p of [{ body: note, headRefName: "take-back/9" }, { body: note, headRefName: "fix" }]) for (const cars of [[back], [plain]]) assert.match(await check(cars, p, run, { grant: null, runsOf: async () => [A] }), /, and #(10|1) would take a change back/);
  assert.match(await check([back], { body: note }, run, { grant: null }), /nothing that was checked in this try lets it mend them, and #10/);
  assert.match(await check([plain], { body: note, headRefName: "fix", author: { __typename: "User", login: "ann" } }, run, { grant: null, runsOf: async () => [A] }), /nothing that was checked in this try lets it mend them, and #1 would take/);
  // Somebody closed it, put it on hold or edited it after everything else was asked.
  for (const p of [{ state: "CLOSED" }, { state: undefined }, { isDraft: true }, { baseRefName: "release" }, { labels: { nodes: [{ name: "hold" }] } }, { labels: undefined }]) for (const [car, more] of [[back, { body: note }], [plain, { body: "", headRefName: "fix" }]]) assert.match(await check([car], { ...more, ...p }), /closed or put on hold/);
  for (const headRefOid of ["c", undefined]) assert.match(await check([plain], { body: "", headRefName: "fix", headRefOid }, run, { runsOf: async () => [A, passed] }), /#1 changed after it was checked/);
  for (const p of [{ body: "" }, { body: `${note} x` }, { lastEditedAt: "2026-01-01T00:00:00Z" }, { lastEditedAt: undefined }, { headRefName: "take-back/8" }]) assert.match(await check([back], { body: note, ...p }), /changed after it was checked/);
  // What was let through has to be this very car on this very main.
  for (const grant of [{ number: 10, sha: "c", run: 55, attempt: 2, base: "m", branch: "take-back/9", body: note }, { number: 11, sha: "b", run: 55, attempt: 2, base: "m", branch: "take-back/9", body: note }, { number: 10, sha: "b", run: 55, attempt: 2, base: "n", branch: "take-back/9", body: note }]) assert.match(await check([back], { body: note }, run, { grant }), /changed after it was checked/);
  assert.match(await check([back], { body: note }, run, { grant: { number: 10, sha: "b", run: 55, attempt: 3, base: "m", branch: "take-back/9", body: note } }), /mends doesn't stand/);
  assert.match(await check([back, plain], { body: note }, run), /changed after it was checked/);
  assert.equal(await stands([plain], { read: async () => ({ ...open, body: "", headRefName: "fix", headRefOid: "b" }), runOf: async () => assert.fail("an ordinary one needs no run"), halt: () => null, cap: () => null, first: async () => byTime, runsOf: async () => [{ head_branch: "main", event: "push", created_at: new Date(1000).toISOString(), conclusion: "success" }] }), null);
  assert.match(await byMain(".", [plain, back], "success"), /pass now.*, and #10 would take/);
  assert.equal(await byMain(".", [plain], "success"), null);
  assert.match(await byMain(".", [plain], undefined), /no answer yet/);
});

test("two lists that each gained their own lines are joined with both, only for one that a person cleared", () => repo(async ({ here, make, pull, onMain }) => {
  const list = (...more) => `import { A } from "./a.mjs";\n${more.map((m) => `import { ${m} } from "./${m.toLowerCase()}.mjs";\n`).join("")}\nexport const ALL = {\n  a: A,\n${more.map((m) => `  // Only around ${m}.\n  ${m.toLowerCase()}: ${m},\n`).join("")}};\n`;
  const start = onMain({ "list.mjs": list(), "data.json": "[\n  1\n]\n" }), from = (number, files) => pull(number, files, start);
  const cars = [from(1, { "list.mjs": list("Brussels") }), from(2, { "list.mjs": list("Florence") }), from(3, { "list.mjs": list().replace("a: A", "a: B") }), from(4, { "list.mjs": Buffer.from(list("Málaga"), "latin1") })].map((c) => ({ ...c, cleared: true }));
  const main = onMain({ "list.mjs": list("Berlin") }), join1 = async (car) => joinCars(here, { base: main, cars: [car], at });
  assert.equal((await fetchCars(here, cars)).size, 0);
  const { train, changed } = await join1(cars[0]), joined = git(here, "show", `${train.tip}:list.mjs`);
  assert.equal(`${joined}\n`, list("Berlin", "Brussels"));
  assert.deepEqual([changed.get(1).map((c) => c.path), train.cars[0].both, (await joinsAs(here, main, 1)).changed.map((c) => c.path)], [["list.mjs"], true, ["list.mjs"]]);
  // The next job builds the very same train from what this one wrote down.
  await confirm(here, readTrain(JSON.stringify(train)));
  assert.match((await join1({ ...cars[0], cleared: undefined })).out.get(1), /cleanly/, "nobody cleared it");
  assert.match((await join1({ ...cars[0], cleared: undefined, kinds: ["words"] })).out.get(1), /cleanly/, "a rule lands it, and no person has read it");
  assert.match((await join1(cars[2])).out.get(3), /cleanly/, "an edited line is left to a person");
  assert.match((await join1(cars[3])).out.get(4), /cleanly/, "letters that aren't UTF-8 would be lost");
  assert.equal((await land(here, train, { go: true, why: async () => null, stops: async () => null, last: async () => null })).size, 1);
}));
test("a join whose program failed or was stopped halfway never counts, and never empties a file", () => {
  assert.equal(joinOf({ code: 0, said: "a\nb\n" }), "a\nb\n");
  assert.equal(joinOf({ code: 2, said: "a\n" }), "a\n");
  for (const m of [{ code: 255, said: "" }, { code: 255, said: "a\n" }, { code: 128, said: "a\n" }, { code: null, said: "a\n" }, { said: "" }, { code: 0, said: "" }, { code: 1, said: "a\nhal" }]) assert.equal(joinOf(m), null, JSON.stringify(m));
});
test("joining and comparing never bring the whole project into a copy without its files", () => repo(async ({ far, here, make, pull, onMain }) => {
  const list = (...own) => ["export const LIST = {", ...own, "};", ""].join("\n"), many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`places/x/p${i}`, `${i}\n`]));
  const start = onMain({ ...many, "a.mjs": list(), "b.md": "1\n\n2\n\n3\n" }), edit = pull(2, { "b.md": "1\n\n2\n\n4\n" }, start);
  pull(1, { "a.mjs": list("  one: 1,") }, start);
  const main = onMain({ "a.mjs": list("  two: 2,"), "b.md": "0\n\n2\n\n3\n" });
  git(far, "config", "uploadpack.allowFilter", "true"); git(far, "config", "uploadpack.allowAnySHA1InWant", "true");
  const lean = join(here, "../lean"); git(make, "clone", "-q", "--filter=blob:none", "--no-checkout", `file://${far}`, lean);
  // A file of the project that neither side touches must still be missing afterwards.
  const missing = () => git(lean, "rev-list", "--objects", "--missing=print", start).split("\n").filter((l) => l.startsWith("?")).length, before = missing();
  const joined = await joinsAs(lean, main, 1);
  assert.deepEqual(joined.changed.map((c) => c.path), ["a.mjs"]); assert.equal(joined.tree, (await joinsAs(here, main, 1)).tree);
  await joinsAs(lean, main, 2); assert.deepEqual([...await stillRead(lean, start, main, edit.sha, ["b.md"])], ["b.md"]);
  assert.ok(before >= 30 && missing() >= 30, `${before} files were missing before, and ${missing()} after`);
}));
test("both sides are kept only where both added something of their own", () => {
  const m = (c) => c.repeat(60), said = (ours, base, theirs) => [`top`, `${m("<")} a`, ...ours, `${m("|")} b`, ...base, m("="), ...theirs, `${m(">")} c`, "end", ""].join("\n");
  assert.equal(bothAdded(said(["  be: B,"], [], ["  // Florence.", "  it: F,"])), "top\n  be: B,\n  // Florence.\n  it: F,\nend\n");
  assert.equal(bothAdded(said(["  be: B,"], ["  be: A,"], ["  it: F,"])), null, "a line was edited");
  assert.equal(bothAdded(said([], [], ["  it: F,"])), null);
  assert.equal(bothAdded(said(["  be: B,"], [], ["  // Mine.", "  be: C,"])), null, "both add the same name");
  assert.equal(bothAdded(said(["  a: {", "    source: S,", "  },"], [], ["  b: {", "    source: S,", "  },"])).split("\n").length, 9);
  assert.equal(bothAdded(said(['import { X } from "./x.mjs";'], [], ['import { X } from "./x.mjs";', "import y;"])), null);
  assert.equal(bothAdded(said(["export function dayFrom(a) {", "  return a;", "}"], [], ["export function dayFrom(b) {", "}"])), null);
});

test("places alone take the fast lane, and whatever else changes, or takes something back, the slow one", () => {
  const places = ["us/boston", "pl/krakow"], lane = (files, more = {}) => laneOf({ changed: files.map((path) => ({ path })), ...more }, places);
  assert.equal(lane(["places/us/boston/scene.json", "places/pl/krakow/place.json"]), "fast");
  assert.equal(lane(["places/us/boston/scene.json", "site/scripts/art/boston-lights.mjs", "packages/opencities/src/builder/cities/us-boston.mjs"]), "fast");
  for (const f of ["AGENTS.md", "site/src/lib/badge.ts", "packages/opencities/src/builder/scene.mjs", "site/scripts/art/krakow.mjs", ".github/workflows/check.yml"]) assert.equal(lane(["places/us/boston/scene.json", f]), "slow", f);
  assert.equal(lane(["places/us/boston/scene.json"], { back: true }), "slow");
  assert.equal(lane([]), "slow"); assert.equal(laneOf({ changed: null }, places), "slow");
});
test("the slow lane leaves with three, after an hour, or at once for one that waited already", () => {
  const now = Date.parse("2027-01-01T12:00:00Z"), one = (number, minutes, more = {}) => ({ number, sha: String(number).repeat(40), clearedAt: now - minutes * 60_000, ...more }), says = (ready, history = []) => waitsFor(ready, history, now);
  assert.match(says([one(1, 20)]), /^one is ready, and it leaves with 3 or in 40 minutes$/); assert.match(says([one(1, 20), one(2, 50)]), /^2 are ready.* 10 minutes$/);
  assert.equal(says([one(1, 1), one(2, 1), one(3, 1)]), null); assert.equal(says([one(1, 1), one(2, 60)]), null);
  assert.equal(says([one(1, 1, { back: true })]), null); assert.equal(says([one(1, 1, { clearedAt: undefined })]), null);
  assert.equal(says([one(1, 1)], [{ cars: [keyOf(one(1, 1))], result: "unclear", at: now }]), null);
});
test("the checks of a lane count by the names that GitHub gives them", () => {
  const car = keyOf({ number: 1, sha: "a".repeat(40) }), run = (before) => [{ at: 1, checks: PARTS.map((p) => ({ name: `${before}${p} of ${car}`, conclusion: "SUCCESS", steps: [{ name: STEP, conclusion: "SUCCESS" }] })) }];
  for (const before of ["", "train / "]) assert.equal(historyOf(run(before))[0]?.result, "passed", before);
  assert.deepEqual(historyOf(run("other / ")), []);
});
test("a job tells a page why each one stays out, in one line that no words of a pull request can break", () => {
  const line = noticeOf({ job: "compose", lane: "slow", notes: ["a 50% try"], reasons: new Map([[7, "b\n::error::c"]]), later: [{ number: 8, why: "the train is full" }] });
  assert.equal(line.split("\n").length, 1); assert.ok(line.startsWith("::notice title=Merge train::{"));
  assert.deepEqual(JSON.parse(line.slice(line.indexOf("{")).replaceAll("%25", "%")), { v: 1, job: "compose", lane: "slow", notes: ["a 50% try"], out: [{ number: 7, why: "b ::error::c" }], later: [{ number: 8, why: "the train is full" }] });
});
test("those that passed without landing keep half of the seats, however many new ones come", () => {
  const car = (number) => ({ number, sha: String(number).padStart(40, "0") }), old = Array.from({ length: 6 }, (_, i) => car(i + 1)), fresh = Array.from({ length: 12 }, (_, i) => car(i + 20)), passed = (cars, at) => ({ cars: cars.map(keyOf), result: "passed", at });
  const says = (ready, history) => nextTrain(ready, history).cars.map((c) => c.number);
  assert.deepEqual(says([...fresh, ...old], [passed(old, 1)]), [1, 2, 3, 4, 5, 20, 21, 22, 23, 24]);
  assert.deepEqual(says([...fresh.slice(0, 2), ...old], [passed(old, 1)]), [1, 2, 3, 4, 5, 6, 20, 21]);
  // Whoever missed it first goes first.
  assert.deepEqual(says(old.slice(0, 2), [passed([old[0]], 2), passed([old[1]], 1)]), [2, 1]);
});
test("both lanes land in the same way, and what runs a pull request's code never sees a secret", () => {
  const read = (f) => readFileSync(new URL(`../../.github/workflows/${f}.yml`, import.meta.url), "utf8"), [fast, slow, train] = ["fast-lane", "slow-lane", "train"].map(read), jobs = (y) => y.slice(y.indexOf("\njobs:"));
  assert.equal(jobs(fast).replace(/(lane|LANE): fast/g, "$1: slow"), jobs(slow));
  // GitHub hands no secret to a shared workflow, not even one of an environment that its job names, unless it is passed on. So the key stays with the lanes.
  assert.ok(!/secrets\.|secrets:|environment:/.test(train));
  for (const y of [fast, slow]) { assert.equal(y.match(/secrets/g).length, 1); assert.match(y, /needs\.train\.result == 'success' && needs\.train\.outputs\.cars != ''/); }
});
