import assert from "node:assert/strict";
import { test } from "node:test";
import { clean, comment } from "../scripts/speed-result.mjs";
import { readFileSync } from "node:fs";
import { fresh, save } from "../scripts/round-result.mjs";
import { PLACES } from "../scripts/round.mjs";
import { another, labeledSince, next, nextJob, nextRound, roundOf } from "../scripts/mini/fetch.mjs";
import { sizeOf, timesOf } from "../scripts/mini/run.mjs";

const sha = "a".repeat(40), base = "b".repeat(40), five = (n) => [n, n + 0.1, n, n + 0.2, n];
const good = (parts = {}) => ({ pr: 7, head: sha, base, night: false, places: [{ place: "us/miami", parts: { opens: { a: five(900), b: five(905) }, turn: { a: five(8), b: five(8) }, ...parts } }] });

test("only checked numbers get through, and nothing that a page wrote", () => {
  const made = clean({ ...good(), note: "@everyone", places: [{ ...good().places[0], text: "<img>", parts: { ...good().places[0].parts, "](x)": { b: [1] } } }] });
  assert.deepEqual(Object.keys(made), ["pr", "head", "base", "night", "places"]);
  assert.deepEqual(Object.keys(made.places[0].parts), ["opens", "turn"]);
  for (const wrong of [null, "x", { ...good(), pr: "7" }, { ...good(), head: "x" }, { ...good(), head: [sha] }, { ...good(), night: "yes" }, { ...good(), places: [] }, { ...good(), places: [{ ...good().places[0], place: "us/miami\n**x**" }] }, good({ low: { a: [1], b: ["1"] } }), good({ low: { a: [1], b: [NaN] } }), good({ low: { a: [1, 2], b: [1] } }), good({ low: { a: [1], b: Array(10).fill(1) } })]) assert.throws(() => clean(wrong), /wrong/);
});
test("the comment names what is slower, and the commit for the decision card", () => {
  const fine = comment(clean(good()));
  assert.match(fine, /^<!-- speed-test -->\n\*\*No slowdown found\.?\*\*/);
  assert.ok(fine.includes(`head \`${sha}\``));
  const late = comment(clean(good()), base);
  assert.match(late, /\*\*No slowdown found, in an earlier version\.\*\*/);
  assert.ok(late.includes(`head \`${sha}\``) && !late.includes(`head \`${base}\``), "a decision card must not take it for the newest version");
  assert.match(comment(clean(good({ low: { a: five(8), b: five(12) } }))), /\*\*Slower in us\/miami \(frame, low\)/);
  assert.match(comment(clean(good({ freeze: { a: [0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0] } }))), /No slowdown/);
  assert.match(comment(clean({ ...good(), places: [{ place: "us/new", parts: { opens: { b: five(900) } } }] })), /\| us\/new \| Opens \| new \| 900 \|/);
});
const noon = Date.parse("2026-12-31T12:00:00Z");
const art = (id, head_sha, more) => ({ id, name: "speed-test", expired: false, size_in_bytes: 1e8, created_at: new Date(noon - 3600000 + id * 1000).toISOString(), workflow_run: { head_sha }, ...more });
const pull = (number, head, repo = "william-wei-zhu/opencities", labels = []) => ({ number, state: "open", head: { sha: head, repo: repo && { full_name: repo } }, base: { ref: "main" }, labels: labels.map((name) => ({ name })) });
const current = (p) => ({ ...p, mergeable: true });
test("ready before drafts before holds, goes-first within each group, then longest waiting", () => {
  const pulls = [pull(1, "a", undefined, ["hold", "goes-first"]), { ...pull(2, "b"), draft: true }, pull(3, "c"), pull(4, "d"), pull(5, "e", undefined, ["goes-first"])];
  const packs = pulls.map((p) => art(p.number, p.head.sha)).reverse(), done = [];
  for (const id of [5, 3, 4, 2, 1]) {
    assert.equal(next(packs, pulls, done, assert.fail, current, noon).id, id);
    done.push(id);
  }
});
test("the oldest bundle goes by creation time, not id", () => {
  const packs = [art(1, "a"), art(2, "b", { created_at: "2026-12-31T10:00:00Z" })];
  assert.equal(next(packs, [pull(1, "a"), pull(2, "b")], [], assert.fail, current, noon).id, 2);
});
test("a failed lookup leaves the next candidate or the daily round free to run", () => {
  const packs = [art(1, "a"), art(2, "b")], pulls = [pull(1, "a"), pull(2, "b")];
  const latest = (p) => {
    if (p.number === 1) throw new Error("timeout");
    return current(p);
  };
  assert.equal(next(packs, pulls, [], assert.fail, latest, noon).id, 2);
  assert.equal(next(packs, pulls, [2], assert.fail, latest, noon), null);
  assert.equal(next(packs, pulls, [2], assert.fail, current, noon).id, 1);
});
test("a pull request closed or retargeted since listing is skipped", () => {
  for (const change of [{ state: "closed" }, { base: { ref: "other" } }]) {
    assert.equal(next([art(1, "a")], [pull(1, "a")], [], assert.fail, (p) => ({ ...current(p), ...change }), noon), null);
  }
});
test("only ask about candidates in order, skipping conflicts, unknown answers and changed heads", () => {
  const pulls = ["a", "b", "c", "d", "e"].map((head, i) => pull(i + 1, head)), asked = [];
  const latest = (p) => {
    asked.push(p.number);
    if (p.number === 3) return current(pull(3, "changed"));
    return { ...p, mergeable: [false, null, true, true, true][p.number - 1] };
  };
  const packs = pulls.map((p) => art(p.number, p.head.sha));
  assert.deepEqual(next(packs, pulls, [], assert.fail, latest, noon), { id: 4, pr: 4, head: "d" });
  assert.deepEqual(asked, [1, 2, 3, 4]);
  assert.equal(next(packs, pulls, [], assert.fail, current, noon).id, 1);
});
test("wait ten minutes for the latest pack, even when the same commit was packed before", () => {
  const packs = [art(1, "x"), art(2, "x", { created_at: new Date(noon).toISOString() })], pulls = [pull(1, "x")];
  assert.equal(next(packs, pulls, [], assert.fail, current, noon + 599999), null);
  assert.equal(next([packs[0], { ...packs[1], size_in_bytes: 2e9 }], pulls, [], assert.fail, current, noon), null);
  assert.equal(next(packs, pulls, [], assert.fail, current, noon + 600000).id, 2);
  assert.equal(next(packs, pulls, [2], assert.fail, current, noon + 600000), null);
});
test("only the current bundle of an open pull request, and a fork's only with the label", () => {
  assert.equal(next([art(2, "y")], [pull(6, "y")], [2]), null, "once only");
  assert.equal(next([art(2, "old")], [pull(6, "y")], []), null, "an older version");
  for (const repo of ["someone/opencities", null]) assert.equal(next([art(2, "y")], [pull(6, "y", repo)], [], () => true), null);
  const labeled = pull(6, "y", "someone/opencities", ["speed-test"]);
  assert.equal(next([art(2, "y")], [labeled], [], (p) => p.head.sha === "y", current, noon).pr, 6);
  assert.equal(next([art(2, "y")], [labeled], [], () => false, current, noon), null, "the label was for an older version");
  assert.equal(next([art(2, "y")], [pull(6, "y", null, ["speed-test"])], [], () => true), null, "the fork is gone");
  assert.equal(next([art(2, "y", { size_in_bytes: 2e9 }), art(1, "y", { expired: true })], [pull(6, "y")], []), null);
});
test("the label counts only for the version that was there when a maintainer added it", () => {
  const at = (time) => `2026-12-31T${time}:00Z`, label = (time, name = "speed-test", event = "labeled") => ({ event, label: { name }, created_at: at(time) }), push = (after, time) => ({ after, timestamp: at(time) });
  assert.equal(labeledSince("a", [label("11:00")], [push("a", "10:00")]), true);
  assert.equal(labeledSince("b", [label("11:00")], [push("b", "12:00"), push("a", "10:00")]), false, "a push after the label");
  assert.equal(labeledSince("b", [label("11:00")], [push("b", "11:00")]), false, "at the same moment");
  assert.equal(labeledSince("b", [label("11:00"), label("12:30", "speed-test", "unlabeled"), label("13:00")], [push("b", "12:00")]), true, "added again");
  // The author pushes b, takes it back, gets the label for a, and brings b back. Its first run is older than the label.
  assert.equal(labeledSince("b", [label("11:00")], [push("b", "12:00"), push("a", "10:00"), push("b", "09:00")]), false, "an old version that comes back");
  assert.equal(labeledSince("a", [label("13:00", "other"), label("13:00", "speed-test", "unlabeled")], [push("a", "10:00")]), false);
  assert.equal(labeledSince("a", [label("11:00")], []), false, "GitHub knows of no push");
  assert.equal(labeledSince("a", [label("13:00")], [push("b", "12:00")]), false, "the branch moved on");
});
test("a report becomes one number for each visit", () => {
  const visit = (n) => ({ opens: n, freeze: 1, parts: { turn: { middle: n / 100 } } });
  assert.deepEqual(timesOf([{ place: "us/miami", side: "a", visits: [visit(100)] }, { place: "us/miami", side: "b", visits: [visit(200)] }]), [{ place: "us/miami", parts: { opens: { a: [100], b: [200] }, freeze: { a: [1], b: [1] }, turn: { a: [1], b: [2] } } }]);
  assert.equal(sizeOf("  Length  Date\n     12  x\n---------                     -------\n  1234567                     12 files\n"), 1234567);
  assert.ok(Number.isNaN(sizeOf("nonsense")));
});

const lines = (date = "2026-12-31") => PLACES.flatMap((place) => ["open", "freeze", "frame"].map((metric) => ({ place, metric, value: 5, machine: "mac-mini", date, commit: sha, runs: 9, each: Array(9).fill(5) })));
const run = { path: ".github/workflows/daily-round.yml", event: "schedule" };
const pack = (id, more, from) => ({ id, name: "daily-round", expired: false, size_in_bytes: 1e8, created_at: "2026-12-31T10:30:00Z", workflow_run: { id: 1, head_branch: "main", head_sha: sha, repository_id: 1, head_repository_id: 1, ...from }, ...more });
test("the daily round goes first, then the usual pull request order resumes", () => {
  const pulls = [pull(1, "a"), pull(2, "b", undefined, ["goes-first"])];
  let looked = false;
  const api = (path) => {
    if (path.includes("name=daily-round")) return { artifacts: [pack(3)] };
    if (path.endsWith("/actions/runs/1")) return run;
    looked = true;
    if (path.includes("name=speed-test")) return { artifacts: [art(1, "a"), art(2, "b")] };
    if (path.includes("/pulls?")) return pulls;
    return current(pulls.find((p) => path.endsWith(`/pulls/${p.number}`)));
  };
  assert.deepEqual(nextJob([], api, noon), { id: 3, round: true, head: sha });
  assert.equal(looked, false);
  assert.equal(nextJob([3], api, noon).pr, 2);
  assert.equal(nextJob([], api, noon + 12 * 3600000).pr, 2);
  assert.equal(nextJob([3, 2], api, noon).pr, 1);
});
test("only a pack that the daily run on main made is timed, once and on its own day", () => {
  const now = noon;
  assert.deepEqual(nextRound([pack(1), pack(2)], [], () => run, now), { id: 2, round: true, head: sha });
  assert.equal(nextRound([pack(1), pack(2)], [2], () => run, now), null, "not yesterday's once today's is done");
  assert.equal(nextRound([pack(1, { created_at: "2026-12-30T10:30:00Z" })], [], () => run, now), null);
  assert.equal(nextRound([pack(1, {}, { head_branch: "a-branch" }), pack(2, {}, { head_repository_id: 2 })], [], () => run, now), null);
  for (const other of [{ ...run, event: "pull_request" }, { ...run, path: ".github/workflows/frames.yml" }]) assert.equal(nextRound([pack(1)], [], () => other, now), null);
  assert.equal(roundOf({ timings: lines() }, sha).length, 9);
  assert.throws(() => roundOf({ timings: lines() }, base), /asked for/);
});
test("a round changes timings.json on its own branch and nothing else", async () => {
  const now = Date.parse("2026-12-31T12:00:00Z"), round = fresh({ timings: lines() }, now), blob = (text) => ({ content: Buffer.from(text).toString("base64") });
  for (const date of ["2026-12-28", "2027-01-01"]) assert.throws(() => fresh({ timings: lines(date) }, now), /today/);
  const run = async (answers) => { const sent = []; await save(round, async (path, method, body) => { if (method) sent.push([method, path, body]); return method ? { sha: "new" } : answers[path] ?? null; }); return sent; };
  const main = { [`compare/${sha}...main`]: { status: "ahead" } }, first = await run(main);
  assert.deepEqual(first.map(([, path]) => path), ["git/trees", "git/commits", "git/refs"]);
  assert.deepEqual(first[2][2], { ref: "refs/heads/measurements", sha: "new" });
  const old = first[0][2].tree[0].content, later = { ...main, "git/ref/heads/measurements": {}, "contents/timings.json?ref=measurements": { sha: "old" }, "git/blobs/old": blob(old.replaceAll("2026-12-31", "2026-12-30")) };
  const [[method, path, body], ...rest] = await run(later);
  assert.deepEqual([method, path, body.branch, body.sha, rest.length], ["PUT", "contents/timings.json", "measurements", "old", 0]);
  assert.equal(JSON.parse(Buffer.from(body.content, "base64")).timings.length, 18);
  assert.equal((await run({ ...later, "contents/timings.json?ref=measurements": undefined }))[0][2].sha, undefined, "another file made the branch");
  await assert.rejects(run({ [`compare/${sha}...main`]: { status: "diverged" } }), /isn't on main/);
});
test("the pack holds the places of the round", () => {
  assert.ok(readFileSync(new URL("../scripts/pack-round.sh", import.meta.url), "utf8").includes(`places="${PLACES.join(" ")}"`));
});

test("the mini gives a download that fails three chances, and no more", () => {
  let starts = {};
  const last = [1, 2, 3].map(() => { const a = another(starts, 7); starts = JSON.parse(JSON.stringify(a.starts)); return a.last; });
  assert.deepEqual(last, [false, false, true]);
  assert.equal(another(starts, 8).last, false, "another test starts from the beginning");
});
