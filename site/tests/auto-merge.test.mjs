import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { joinMain, minutesLeft, reasonFor, stopped, toThank } from "../scripts/auto-merge.mjs";

const file = (path, more) => ({ path, change: "ADDED", mode: "100644", text: "{}", ...more });
const good = { draft: false, conflicts: false, labels: [], touched: undefined, review: "SUCCESS", checks: ["places", "tests", "build"].map((name) => ({ name, app: "github-actions", result: "SUCCESS" })), files: [file("places/pl/krakow/buildings/w1.json"), file("places/pl/krakow/SOURCES.md", { change: "MODIFIED", text: "Sources" })] };
const why = (more) => reasonFor({ ...good, ...more });

test("a small change to one place goes in by itself", () => assert.equal(why({}), null));
test("code, maps, facts, models and other places wait for a person", () => {
  for (const path of ["package.json", ".github/workflows/check.yml", "places/pl/krakow/scene.json", "places/pl/krakow/facts.json", "places/pl/krakow/place.json", "places/pl/krakow/models/tower.json", "places/pl/krakow/buildings/../../../../x.json", "site/scripts/art/x.mjs"]) assert.match(why({ files: [...good.files, file(path)] }), /it changes/, path);
  assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json"), file("places/pl/warsaw/buildings/w2.json")] }), /more than one place/);
});
test("links, programs, deleted and large files wait for a person", () => {
  for (const more of [{ mode: "120000" }, { mode: "100755" }, { change: "DELETED" }, { change: "RENAMED" }]) assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json", more)] }), /deletes or renames/);
  assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json", { text: JSON.stringify("x".repeat(2_000_001)) })] }), /large/);
  assert.match(why({ files: Array.from({ length: 41 }, (_, i) => file(`places/pl/krakow/buildings/w${i}.json`)) }), /41 files/);
  assert.match(why({ files: [] }), /0 files/);
});
test("closed maps and private details wait for a person", () => {
  const says = (data) => why({ files: [file("places/pl/krakow/buildings/w1.json", { text: JSON.stringify(data) })] });
  assert.match(says({ notes: "From https://www.google.com/maps/x" }), /closed map/);
  assert.match(says({ name: "+48 501 234 567" }), /phone number/);
  assert.match(says({ notes: "me@example.org" }), /email/);
  assert.match(says({ notes: "A private home" }), /private home/);
  assert.equal(says({ name: "Sydney Opera House", notes: "Home of the opera" }), null);
  assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json", { text: "{" })] }), /can't be read/);
});
test("every check has to pass, and only GitHub's own count", () => {
  assert.match(why({ checks: [] }), /hasn't passed/);
  assert.match(why({ checks: good.checks.map((c) => (c.name === "tests" ? { ...c, result: "FAILURE" } : c)) }), /"tests"/);
  assert.match(why({ checks: good.checks.map((c) => ({ ...c, app: "somebody-else" })) }), /hasn't passed/);
});
test("Claude has to pass it too", () => {
  assert.match(why({ review: "FAILURE" }), /found something/);
  for (const review of [undefined, "PENDING", "ERROR"]) assert.match(why({ review }), /hasn't passed it/);
});
test("drafts, held ones and ones that a person started wait", () => {
  assert.match(why({ draft: true }), /draft/);
  assert.match(why({ labels: ["hold"] }), /hold/);
  assert.match(why({ touched: "Grimnoth" }), /Grimnoth/);
  assert.match(why({ conflicts: true }), /cleanly/);
});
test("two mistakes stop everything", () => {
  assert.equal(stopped([["taken-back"], [], ["merged-by-itself", "taken-back"]]), true);
  assert.equal(stopped([["taken-back"], ...Array(9).fill([]), ["taken-back"]]), false);
});
test("people are thanked once, and not for what was taken back", () => {
  const p = (number, more = {}) => ({ number, author: { login: "ann" }, mergeCommit: { oid: `c${number}` }, labels: { nodes: [{ name: "merged-by-itself" }] }, comments: { nodes: [] }, ...more }), by = (login, body) => ({ comments: { nodes: [{ author: { login }, body }] } }), link = "https://opencities.dev/contributors/ann/";
  const list = [p(1), p(2), p(3, by("will", `Yours: ${link}3`)), p(4, by("github-actions", `Yours: ${link}4`)), p(5, by("ann", `Is it ${link}5?`)), p(6, { labels: { nodes: [{ name: "taken-back" }] } }), p(7, { author: null }), p(8, { author: { login: "william-wei-zhu" } })];
  assert.deepEqual(toThank(list).map((x) => x.number), [1, 2, 5]);
});
test("a batch goes in with one push, never forces, and leaves out another commit or a conflict", async () => {
  const at = mkdtempSync(join(tmpdir(), "auto-merge-test-")), far = join(at, "far.git"), here = join(at, "here");
  const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const save = (name, text) => { writeFileSync(join(here, name), text); git(here, "add", "."); git(here, "commit", "-qm", name); return git(here, "rev-parse", "HEAD"); };
  try {
    git(at, "init", "-q", "--bare", "-b", "main", far); git(at, "init", "-q", "-b", "main", here); git(here, "remote", "add", "origin", far);
    const first = save("a", "1"); git(here, "push", "-q", "origin", "main");
    const pull = save("b", "2"); git(here, "push", "-q", "origin", `${pull}:refs/pull/1/head`);
    git(here, "checkout", "-q", "-B", "main", first); const clash = save("a", "3"); git(here, "push", "-q", "origin", `${clash}:refs/pull/2/head`);
    git(here, "checkout", "-q", "-B", "main", first); const newer = save("a", "4"); git(here, "push", "-q", "origin", "main");
    git(here, "checkout", "-q", "-B", "main", first); const third = save("c", "5"); git(here, "push", "-q", "origin", `${third}:refs/pull/3/head`);
    assert.equal(await minutesLeft(here), 0);
    const none = await joinMain(here, [{ number: 1, sha: first, title: "x" }, { number: 2, sha: clash, title: "x" }]);
    assert.deepEqual([none.merged.size, none.out.get(1), none.out.get(2)], [0, "it has just changed", "it doesn't join main cleanly"]);
    assert.equal(git(far, "rev-parse", "main"), newer);
    writeFileSync(join(far, "hooks/post-receive"), "#!/bin/sh\necho push >> pushes\n", { mode: 0o755 });
    const { merged, out } = await joinMain(here, [{ number: 1, sha: pull, title: "Add b" }, { number: 2, sha: clash, title: "x" }, { number: 3, sha: third, title: "Add c" }]);
    assert.deepEqual([[...merged.keys()], [...out.keys()]], [[1, 3], [2]]);
    assert.equal(git(far, "rev-parse", "main"), merged.get(3));
    assert.equal(git(far, "log", "-1", "--format=%P|%s", "main"), `${merged.get(1)} ${third}|Merge pull request #3: Add c`);
    assert.equal(git(far, "log", "-1", "--format=%P|%s", merged.get(1)), `${newer} ${pull}|Merge pull request #1: Add b`);
    assert.equal(["a", "b", "c"].map((f) => git(far, "show", `main:${f}`)).join(""), "425");
    assert.equal(readFileSync(join(far, "pushes"), "utf8"), "push\n");
    const soon = await minutesLeft(here);
    assert.ok(soon >= 59 && soon <= 60);
    assert.equal(await minutesLeft(here, Date.now() + 61 * 60_000), 0);
  } finally { rmSync(at, { recursive: true, force: true }); }
});
