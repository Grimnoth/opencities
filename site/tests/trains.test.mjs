import assert from "node:assert/strict";
import test from "node:test";
import { againTab, GROUP, checksFor, historyFor, missed, noticeOf, placeOf, readTrains, runsFor, shapeTrains, trainOf, usual, usually } from "../src/lib/trains.ts";

// Runs as GitHub gives them, cut down to what the page reads.
const A = "a".repeat(12), at = (minute) => new Date(Date.parse("2026-12-31T05:00:00Z") + minute * 60_000).toISOString();
const check = (name, from, to, conclusion = "SUCCESS", more = {}) => ({ name, status: to === null ? "IN_PROGRESS" : "COMPLETED", conclusion: to === null ? null : conclusion, startedAt: at(from), completedAt: to === null ? null : at(to), permalink: `https://github.com/x/${name[0]}`, annotations: { nodes: [] }, ...more });
const notice = (said) => ({ annotations: { nodes: [{ title: "Merge train", message: JSON.stringify({ v: 1, ...said }) }] } });
const run = (id, checks, { file = "auto-merge", status = "COMPLETED", conclusion = "SUCCESS", from = 0 } = {}) => ({ file, createdAt: at(from), url: `https://github.com/x/runs/${id}`, checkSuite: { id, status, conclusion, checkRuns: { totalCount: checks.length } }, checks });
const car = (number, mergedAt = null, more = {}) => ({ number, title: `Pull ${number}`, state: mergedAt ? "MERGED" : "OPEN", mergedAt, author: { login: "ana" }, files: { totalCount: 1, nodes: [{ path: "places/us/boston/scene.json" }] }, ...more });
const cars = (...some) => new Map(some.map((c) => [c.number, c]));
const three = (numbers, from, results = ["SUCCESS", "SUCCESS", "SUCCESS"], ends = [from + 10, from + 10, from + 10]) => ["places", "tests", "build"].map((n, i) => check(`${n} of ${numbers.map((x) => `#${x}@${A}`).join(" ")}`, from, ends[i], results[i]));
const went = (id, numbers, from) => run(id, [check("compose", from, from + 1), ...three(numbers, from + 1), check("land", from + 11, from + 12)], { from });

test("a run is a train only once it carries something", () => {
  assert.equal(trainOf(run("a", [check("compose", 0, 1)]), cars()), null, "one that found nobody to take");
  assert.equal(trainOf(run("b", []), cars()), null);
  assert.equal(trainOf(run("c", [check("compose", 0, null)], { status: "IN_PROGRESS", conclusion: null }), cars()).state, "choosing");
  const running = trainOf(run("d", [check("compose", 0, 1), ...three([7, 3], 1, undefined, [5, null, null])], { status: "IN_PROGRESS", conclusion: null }), cars(car(3), car(7)));
  assert.deepEqual([running.state, running.cars, running.parts.map((p) => p.state), running.to], ["checks", [3, 7], ["pass", "runs", "runs"], null]);
  const lands = trainOf(run("e", [check("compose", 0, 1), ...three([3], 1), check("land", 11, null)], { status: "IN_PROGRESS", conclusion: null }), cars(car(3)));
  assert.equal(lands.state, "lands");
});

test("a train whose check failed is over, and says which of the others were stopped", () => {
  const t = trainOf(run("a", [check("compose", 0, 1), ...three([3, 4], 1, ["FAILURE", "SUCCESS", "CANCELLED"]), check("land", 11, 11, "SKIPPED")], { conclusion: "FAILURE" }), cars(car(3), car(4, at(300))));
  assert.deepEqual([t.state, t.parts.map((p) => p.state), t.landed], ["done", ["fail", "pass", "off"], []], "one that landed much later came with another train");
});

test("what somebody merged by hand while a train ran isn't its doing", () => {
  const by = (land) => trainOf(run("a", [check("compose", 0, 1), ...three([3, 4], 1), land], { conclusion: "FAILURE" }), cars(car(3, at(5)), car(4))).landed;
  assert.deepEqual([by(check("land", 11, 12, "FAILURE")), by(check("land", 11, 12))], [[], []]);
});

test("an approval that came while a train was reading answers what the train says", () => {
  const t = shapeTrains([run("a", [check("compose", 20, 24, "SUCCESS", notice({ out: [{ number: 1, why: "main has changed site/a.ts since someone read it" }] }))])], [], [], [], at(60)), p = (m) => ({ number: 1, state: "train", why: [], reach: "site", cleared: { who: "andyszy", at: at(m) } });
  assert.deepEqual([placeOf(p(10), t).part, placeOf(p(22), t).part], ["again", "next"]);
});

test("the jobs of a lane count under the workflow that called them", () => {
  const t = trainOf(run("a", [check("train / compose", 0, 1), ...three([3], 1).map((c) => ({ ...c, name: `train / ${c.name}` })), check("land", 11, 12)], { file: "fast-lane" }), cars(car(3, at(12))));
  assert.deepEqual([t.lane, t.landed, t.parts.length], ["fast", [3], 3]);
});

test("a notice is read only in its own format, and only as plain words", () => {
  assert.equal(noticeOf({ annotations: { nodes: [{ title: "Something else", message: "{\"v\":1}" }] } }), null);
  assert.equal(noticeOf({ annotations: { nodes: [{ title: "Merge train", message: "no json" }] } }), null);
  assert.equal(noticeOf({ annotations: null }), null);
  assert.equal(noticeOf(notice({ v: 2 })), null);
  assert.deepEqual(noticeOf(notice({ lane: "up", notes: ["a\u202eb", 5], out: [{ number: 3, why: " too\n long " }, { number: "4", why: "x" }, { number: 5 }, null], later: "all" })), { lane: null, notes: ["a b"], out: [{ number: 3, why: "too long" }], later: [] });
});

test("only the newest word about a pull request counts, and riding again ends it", () => {
  const said = (id, from, more, lane = "slow") => run(id, [check("train / compose", from, from + 1, "SUCCESS", notice({ lane, notes: [`note ${id}`], ...more }))], { file: `${lane}-lane`, from });
  const full = [{ number: 3, why: "the train is full" }], t = shapeTrains([said("b", 30, { out: [{ number: 3, why: "it is a draft" }] }), said("a", 20, { later: full }), went("t", [8], 0)], [car(8)], [], [], at(60));
  assert.deepEqual([t.words[3].why, t.words[3].later, t.lanes, t.says], ["it is a draft", false, true, [{ lane: "slow", note: "note b" }]]);
  assert.deepEqual(shapeTrains([said("a", 20, { later: full }), went("t", [3], 40)], [car(3)], [], [], at(60)).words, {});
});

test("what came into main without a train is listed by the minute, also a push without a pull request", () => {
  const merged = (number, m) => ({ number, title: `Pull ${number}`, author: "bo", at: at(m) }), commit = (oid, parent, m, messageHeadline, totalCount = 0) => ({ oid, committedDate: at(m), messageHeadline, parents: { nodes: parent ? [{ oid: parent }] : [] }, associatedPullRequests: { totalCount } });
  const history = [commit("d", "c", 40, "Raise the tracks"), commit("side", "x", 39, "A commit of a branch"), commit("c", "b", 30, "Merge pull request #5 from a/b"), commit("b", "a", 20, "Fix a road", 1), commit("a", null, -2000, "Old")];
  const t = shapeTrains([went("t", [3], 0)], [car(3, at(12))], [merged(5, 30), merged(6, 30), merged(3, 12), merged(2, -90)], history, at(60));
  assert.deepEqual(t.hand.map((h) => [h.pulls, h.pushed.map((p) => p.title)]), [[[], ["Raise the tracks"]], [[5, 6], []]]);
  assert.deepEqual(Object.keys(t.pulls), ["3", "5", "6"]);
});

test("what somebody merged by hand stays for a day, also when eight trains have come since", () => {
  const merged = (number, m, how) => ({ number, title: `Pull ${number}`, author: "bo", at: at(m), how }), all = Array.from({ length: 9 }, (_, i) => i + 1), end = 9 * 15;
  const t = shapeTrains(all.map((n) => went(`t${n}`, [n], n * 15)), all.map((n) => car(n, at(n * 15 + 12))), [...all.map((n) => merged(n, n * 15 + 12, "go")), merged(20, 5, "hand"), merged(21, 4, "go"), merged(22, 3, "itself"), merged(23, end - 25 * 60, "hand")], [], at(end));
  assert.equal(t.recent.length, 8);
  assert.deepEqual(t.hand.map((h) => h.pulls), [[20]], "the others rode on trains that are no longer read, or came earlier");
  assert.equal(t.pulls[20].title, "Pull 20");
});

test("where an approved one stands: riding, next, or stuck and why", () => {
  const p = (number, more = {}) => ({ number, state: "train", why: [], reach: "site", cleared: { who: "andyszy", at: at(10) }, ...more }), word = (why, later = false, m = 20) => ({ why, later, lane: "slow", at: at(m), said: at(m + 1) });
  const t = (words = {}, now = []) => ({ now, words }), changed = word("main has changed site/a.ts since someone read it");
  assert.equal(placeOf(p(1, { cleared: null }), t()), null, "nobody approved it");
  assert.deepEqual([placeOf(p(1), null).part, placeOf(p(1), null).lane, placeOf(p(1, { reach: "places" }), null).lane], ["next", "slow", "fast"]);
  assert.equal(placeOf(p(1), t({ 1: changed }, [{ cars: [1] }])).part, "rides");
  assert.deepEqual([placeOf(p(1), t({ 1: changed })).part, placeOf(p(1), t({ 1: changed })).file], ["again", "site/a.ts"]);
  assert.equal(placeOf(p(1, { cleared: { who: "andyszy", at: at(30) } }), t({ 1: changed })).part, "next", "approving it again answers that");
  assert.equal(placeOf(p(1), t({ 1: word("it doesn't join main cleanly") })).part, "conflicts");
  assert.equal(placeOf(p(1), t({ 1: word("it doesn't join main and the others cleanly") })).part, "next");
  assert.equal(placeOf(p(1), t({ 1: word("the train is full", true) })).part, "next");
  assert.equal(placeOf(p(1), t({ 1: word("it is a draft") })).part, "out");
  assert.equal(placeOf(p(1, { state: "author" }), t()).part, "out");
  assert.equal(placeOf(p(1, { reach: "github" }), t()).part, "out", "trains never take a workflow");
  const item = { ...p(1), tab: "auto", section: "go", ask: { k: "ready", who: "x" } }, again = againTab(item, t({ 1: changed }), at(25));
  assert.deepEqual([again.tab, again.section, again.ask], ["person", "again", { k: "changed", file: "site/a.ts" }], "it asks a person again");
  assert.equal(againTab(item, t({ 1: changed }), at(20)), item, "not before the page knows that newer main, or approving again would count for nothing");
  assert.equal(againTab(item, t(), at(25)), item);
  assert.equal(againTab(item, null, at(25)), item);
  const slow = { ...item, tab: "person", ask: { k: "slow" } };
  assert.equal(againTab(slow, t({}, [{ cars: [1] }]), at(25)).tab, "auto", "one that rides needs nobody, however long ago it was approved");
  assert.equal(againTab(slow, t({ 1: word("the train is full", true) }), at(25)).tab, "auto", "nor does one that a train said comes later");
  assert.equal(againTab(slow, t(), at(25)).tab, "person", "one that no train mentions asks again");
  for (const why of ["it goes in a train of its own group, because one of them failed", "a train that failed is tried again in parts first"]) assert.ok(GROUP.test(why));
});

test("a finished train says why one stayed behind only when it wrote that down", () => {
  const t = { out: [{ number: 1, why: "it is a draft" }], later: [{ number: 2, why: "the train is full" }] };
  assert.deepEqual([missed(t, 1), missed(t, 2), missed(t, 3)], ["it is a draft", "the train is full", null]);
});

test("how long it usually takes needs three trains", () => {
  assert.equal(usual([4, 5]), null);
  assert.deepEqual(usual([30, 10, 12, 14, 11]), [11, 14]);
  const recent = shapeTrains([went("a", [1], 0), went("b", [2], 20), went("c", [3], 40)], [car(1, at(12)), car(2, at(32)), car(3, at(52))], [], [], at(60)).recent;
  assert.deepEqual([usually({ recent }, null), usually({ recent }, "fast", "tests")], [[12, 12], [10, 10]], "a lane without enough of its own takes both");
});

test("only the workflows that main has are asked about, and only runs with a train are read in full", async () => {
  const asked = [], quiet = (id, totalCount) => ({ createdAt: at(1), url: "u", checkSuite: { id, status: "COMPLETED", conclusion: "CANCELLED", checkRuns: { totalCount } } }), t = went("T", [3], 0);
  const answer = async (q) => {
    asked.push(q);
    if (q.includes("defaultBranchRef")) return { repository: { fast_lane: null, slow_lane: null, auto_merge: { __typename: "Blob" }, defaultBranchRef: { target: { history: { nodes: [] } } } } };
    if (q.includes("runs(")) return { auto_merge: { runs: { nodes: [quiet("Q", 2), { createdAt: t.createdAt, url: t.url, checkSuite: { ...t.checkSuite, checkRuns: { totalCount: 8 } } }], pageInfo: { hasNextPage: false, endCursor: null } } } };
    if (q.includes("nodes(ids")) return { nodes: [{ id: "T", checkRuns: { nodes: t.checks } }] };
    return { repository: { p3: car(3, at(12)) } };
  };
  const got = await readTrains(answer, [], [], new Date(at(60)));
  assert.equal(asked.length, 4);
  assert.ok(!asked[1].includes("fast-lane") && !asked[2].includes("\"Q\""));
  assert.deepEqual([got.recent[0].landed, got.lanes, got.at], [[3], false, at(60)]);
  await assert.rejects(readTrains(async () => { throw new Error("refused"); }, []), /refused/, "an old answer is better than half of a new one");
  assert.ok(historyFor() && runsFor([["fast-lane", "x"]]).includes('after: "x"') && checksFor(["a"]).includes('["a"]'));
});
