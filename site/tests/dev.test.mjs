import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { barred } from "../src/lib/decisions.ts";
import { daysTo, flowsOf, groundOf, pulseOf, readPulls } from "../src/lib/metrics.ts";
import { filesFor, isGone, isOld, kindOf, landingOf, pullOf, questionFor, readLive, readQueue, shapeQueue, tabOf } from "../src/lib/queue.ts";
import { kindsOf } from "../scripts/kinds.mjs";
import { byItself, kindsBy, letsIn, offers } from "../src/lib/rules.ts";
import { soon, within } from "../src/lib/soon.ts";
import { titled } from "../src/lib/titled.ts";

// Answers as GitHub gives them, cut down to what the pages read.
const live = (id) => id === "us/boston";
const run = (name, conclusion, workflow = "Check") => ({ __typename: "CheckRun", name, conclusion, checkSuite: { app: { slug: "github-actions" }, workflowRun: { workflow: { name: workflow } } } });
const claude = (state, description = null, login = "github-actions", targetUrl = "https://github.com/william-wei-zhu/opencities/pull/1#review-1") => ({ __typename: "StatusContext", context: "claude-review", state, description, targetUrl, creator: { login } });
const PASSED = [run("places", "SUCCESS"), run("tests", "SUCCESS"), run("build", "SUCCESS")];
const node = (more = {}) => ({
  number: 1, headRefOid: "a".repeat(40), title: "Add a building", isDraft: false, mergeable: "MERGEABLE", createdAt: "2026-05-01T00:00:00Z", baseRefName: "main", author: { login: "ana" },
  labels: { nodes: [] }, assignees: { nodes: [] }, reviewRequests: { nodes: [] }, reviews: { nodes: [] },
  files: { totalCount: 1, nodes: [{ path: "places/us/boston/buildings/w1.json", changeType: "MODIFIED" }] },
  ...more,
  commits: { nodes: [{ commit: { status: more.mark ? { context: more.mark } : null, statusCheckRollup: { contexts: { nodes: more.contexts ?? [...PASSED, claude("SUCCESS", null, "github-actions", `https://github.com/william-wei-zhu/opencities/pull/${more.number ?? 1}#review-1`)] } } } }] },
});
const said = (state, login = "will", authorAssociation = "OWNER") => ({ state, authorAssociation, author: { login }, commit: { oid: "a".repeat(40) } });
const stateOf = (more) => { const p = pullOf(node(more), live); return [p.state, p.why]; };

test("Release hold and approve respects another maintainer's GitHub change request", () => {
  const held = pullOf(node({ labels: { nodes: [{ name: "hold" }] }, reviews: { nodes: [said("CHANGES_REQUESTED")] } }), live);
  assert.equal(held.state, "hold");
  const released = { ...held, state: "reviewer" };
  assert.deepEqual(barred(released, "andyszy", ["andyszy"]), { why: "changes", who: "will" });
  assert.equal(barred(released, "will", ["will"]), null);
});

const kinds = (paths, total = paths.length) => kindOf(paths.map((p) => typeof p === "string" ? { path: p, changeType: "MODIFIED" } : p), total, live);
const added = (path) => ({ path, changeType: "ADDED" });
test("a pull request is a building, a place or the whole site, by its files", () => {
  assert.equal(kinds(["places/us/boston/buildings/w1.json", "places/us/boston/models/w1.json", "places/us/boston/near/w1.bin"]), "building");
  assert.equal(kinds(["places/us/portland/place.json"]), "place");
  assert.equal(kinds(["places/us/boston/scene.json"]), "place");
  assert.equal(kinds(["places/us/boston/buildings/w1.json", "places/fr/paris/buildings/w2.json"]), "place");
  assert.equal(kinds(["site/src/app/page.tsx", "places/us/boston/buildings/w1.json"]), "site");
  assert.equal(kinds(["places/us/boston/buildings/w1.json"], 120), "site", "a list GitHub cut short");
  assert.equal(kinds([]), "site");
  assert.equal(kinds(["packages/opencities/src/builder/cities/us-boston.mjs"]), "site", "code alone is no place");
});

test("the queue says which commit and which review of Claude's it is about", () => {
  const p = pullOf(node(), live);
  assert.deepEqual([p.head, p.review], ["a".repeat(40), "https://github.com/william-wei-zhu/opencities/pull/1#review-1"]);
  assert.equal(pullOf(node({ contexts: [claude("SUCCESS", null, "someone")] }), live).review, null, "only the job's own check");
  assert.match(questionFor(null, "2026-05-01T00:00:00Z"), /nodes \{ number headRefOid /);
});

test("a new place brings its own code and stays a place, as the guide asks", () => {
  // #1034, Syracuse: its builder file, a new module for Sicily with its test, its art scripts and a lesson.
  assert.equal(kinds(["places/it/syracuse/place.json", "BUILDING.md", added("packages/opencities/src/builder/cities/it-syracuse.mjs"), added("packages/opencities/src/builder/sicily.mjs"), added("packages/opencities/tests/sicily.test.mjs"), added("site/scripts/art/syracuse-apollo.mjs"), added("site/scripts/art/syracuse-maniace.json")]), "place");
  // #948, Kofu, with a test named after it; #1062, Thalassery, changing its own builder file; #982, Bellevue, adding scripts named after Seattle's temple.
  assert.equal(kinds(["places/jp/kofu/place.json", added("packages/opencities/src/builder/cities/jp-kofu.mjs"), added("packages/opencities/tests/jp-kofu.test.mjs"), added("site/scripts/art/kofu.mjs")]), "place");
  assert.equal(kinds(["places/in/thalassery/scene.json", "packages/opencities/src/builder/cities/in-thalassery.mjs"]), "place");
  assert.equal(kinds(["places/us/bellevue/place.json", added("site/scripts/art/seattle-temple.mjs"), added("site/scripts/art/seattle-temple-grounds.json")]), "place");
  // #939, Vagamon, changes ground.mjs, which every place uses; #1003 changes the engine; another city's builder file is that city's.
  assert.equal(kinds(["places/in/vagamon/place.json", added("packages/opencities/src/builder/cities/in-vagamon.mjs"), "packages/opencities/src/builder/ground.mjs"]), "site");
  assert.equal(kinds(["places/jp/osaka/place.json", "packages/opencities/src/engine/build.ts", added("site/scripts/art/osaka-lights.mjs")]), "site");
  assert.equal(kinds(["places/ar/yerba-buena/place.json", "packages/opencities/src/builder/cities/ar-san-miguel-de-tucuman.mjs"]), "site");
  assert.equal(kinds(["places/us/boise/place.json", added("site/src/app/page.tsx")]), "site", "a new file of the site is the site's");
  assert.equal(kinds(["places/us/boise/place.json", "AGENTS.md"]), "site");
});

test("the label waits for the author, until they answer or push", () => {
  const at = (n) => `2026-05-02T0${n}:00:00Z`, talk = (login, n, authorAssociation = "MEMBER") => ({ authorAssociation, author: { login }, createdAt: at(n) });
  const of = (comments, pushed = 1, labels = ["waiting-on-contributor"]) => { const n = node({ comments: { nodes: comments }, labels: { nodes: labels.map((name) => ({ name })) } }); n.commits.nodes[0].commit.committedDate = at(pushed); const p = pullOf(n, live); return [p.state, p.why]; };
  assert.deepEqual(of([talk("will", 2)]), ["author", [{ k: "changes", who: "will", at: at(2) }]]);
  assert.equal(of([talk("will", 2), talk("ana", 3, "CONTRIBUTOR")])[0], "reviewer", "they answered");
  assert.equal(of([talk("will", 2)], 3)[0], "reviewer", "they pushed");
  assert.equal(of([talk("will", 2)], 1, [])[0], "reviewer", "a comment alone is only an answer");
});

test("each pull request waits for whoever has to act next", () => {
  assert.deepEqual(stateOf({ labels: { nodes: [{ name: "hold" }] }, isDraft: true }), ["hold", []], "hold comes first");
  assert.deepEqual(stateOf({ mark: { state: "SUCCESS", creator: { login: "andyszy" } } }), ["train", [{ k: "train", who: "andyszy" }]]);
  assert.equal(stateOf({ mark: { state: "ERROR", creator: { login: "andyszy" } } })[0], "ready", "a train mark that isn't green is no mark");
  assert.deepEqual(stateOf({ isDraft: true, mergeable: "CONFLICTING" }), ["author", [{ k: "draft" }, { k: "conflicts" }]]);
  assert.deepEqual(stateOf({ mergeable: "CONFLICTING" }), ["reviewer", [{ k: "conflicts" }]], "a conflict alone still waits for a person");
  assert.deepEqual(stateOf({ contexts: [run("places", "FAILURE"), run("tests", "SUCCESS"), run("build", "SUCCESS"), claude("SUCCESS")] }), ["author", [{ k: "check", name: "places" }]]);
  assert.deepEqual(stateOf({ contexts: [...PASSED, claude("FAILURE")] }), ["author", [{ k: "claude" }]]);
  assert.deepEqual(stateOf({ reviews: { nodes: [said("APPROVED"), said("CHANGES_REQUESTED", "andyszy", "MEMBER")] } }), ["author", [{ k: "changes", who: "andyszy" }]]);
  const later = { state: "PENDING", createdAt: "2026-05-02T00:00:00Z", creator: { __typename: "User", login: "will" } }, notYet = { k: "changes", who: "will", at: later.createdAt };
  assert.deepEqual([stateOf({ mark: later }), stateOf({ mark: later, reviews: { nodes: [said("CHANGES_REQUESTED")] } })], [["author", [notYet]], ["author", [notYet]]], "a Not yet from the review queue");
  assert.deepEqual([stateOf({ mark: later, labels: { nodes: [{ name: "hold" }] } }), stateOf({ isDraft: true, labels: { nodes: [{ name: "hold" }] } })], [["hold", [notYet]], ["hold", []]], "also on hold, so its card doesn't ask again");
  assert.equal(stateOf({ reviews: { nodes: [{ ...said("CHANGES_REQUESTED"), commit: { oid: "b".repeat(40) } }] } })[0], "reviewer", "the author has pushed since, so somebody has to look again");
  assert.deepEqual(stateOf({ reviews: { nodes: [said("CHANGES_REQUESTED"), said("APPROVED")] } }), ["ready", [{ k: "approved", who: "will" }]], "the latest say counts");
  assert.deepEqual(stateOf({ reviews: { nodes: [said("CHANGES_REQUESTED"), said("DISMISSED")] } }), ["reviewer", []], "a dismissed review asks nothing, but the job for small changes leaves one that a person started on to that person");
  assert.deepEqual(stateOf({ reviews: { nodes: [said("APPROVED", "ana")] }, files: { totalCount: 1, nodes: [{ path: "site/src/app/page.tsx" }] } }), ["reviewer", []], "nobody approves their own");
  assert.deepEqual(stateOf({ reviews: { nodes: [said("APPROVED", "bob", "CONTRIBUTOR")] }, files: { totalCount: 1, nodes: [{ path: "site/src/app/page.tsx" }] } }), ["reviewer", []], "only a maintainer's review counts");
  assert.deepEqual(stateOf({}), ["ready", [{ k: "small" }]], "a small change with everything passed");
  const talk = (login, authorAssociation = "MEMBER") => stateOf({ comments: { nodes: [{ authorAssociation, author: { login } }] } })[0];
  assert.deepEqual([talk("will"), talk("bob", "NONE"), talk("ana"), talk("github-actions")], ["reviewer", "ready", "ready", "ready"], "a maintainer's comment leaves a small change to them, and nobody else's does");
  assert.equal(stateOf({ contexts: [...PASSED, claude("PENDING", "Claude isn't sure, so a person decides")] })[0], "reviewer");
  assert.equal(stateOf({ contexts: [...PASSED] })[0], "reviewer", "no word from Claude yet");
  assert.equal(stateOf({ contexts: [...PASSED, claude("SUCCESS", null, "someone")] })[0], "reviewer", "only GitHub's own job speaks for Claude");
  assert.equal(stateOf({ contexts: [run("places", "SUCCESS"), run("tests", null), run("build", "SUCCESS"), claude("SUCCESS")] })[0], "reviewer", "a check still running");
  assert.equal(stateOf({ files: { totalCount: 1, nodes: [{ path: "places/us/boston/models/w1.json" }] } })[0], "reviewer", "a model is no small change");
  assert.equal(stateOf({ files: { totalCount: 1, nodes: [{ path: "places/us/boston/buildings/w1.json", changeType: "DELETED" }] } })[0], "reviewer", "a deletion is no small change");
  assert.equal(stateOf({ files: { totalCount: 1, nodes: [{ path: "places/us/portland/buildings/w1.json", changeType: "ADDED" }] } })[0], "reviewer", "nor a building in a place that isn't on the map yet");
  assert.deepEqual(stateOf({ mark: { state: "SUCCESS", creator: { login: "andyszy" } }, contexts: [...PASSED, claude("FAILURE")] }), ["author", [{ k: "claude" }]], "a train mark doesn't hide what the author has to do");
  assert.deepEqual(stateOf({ contexts: [run("places", "SKIPPED"), run("tests", "SUCCESS"), run("build", "NEUTRAL"), claude("SUCCESS")] }), ["author", [{ k: "check", name: "places" }, { k: "check", name: "build" }]], "only a success passes");
  const error = pullOf(node({ contexts: [...PASSED, claude("ERROR", "Claude couldn't review it, so a person decides")] }), live);
  assert.deepEqual([error.state, error.claude], ["reviewer", "unsure"], "an error leaves it to a person, it isn't a no");
  assert.equal(pullOf(node({ contexts: [...PASSED, claude("FAILURE", null, "github-actions", "https://github.com/william-wei-zhu/opencities/pull/7#review-1")] }), live).claude, "none", "an answer about another pull request doesn't count");
});

test("a person is asked only about what nothing else will move", () => {
  const T0 = Date.parse("2026-05-01T12:00:00Z"), at = (hours) => new Date(T0 + hours * 3600_000), SITE = { files: { totalCount: 1, nodes: [{ path: "site/src/app/page.tsx" }] } };
  const done = PASSED.map((c) => ({ ...c, completedAt: "2026-05-01T12:00:00Z" })), tab = (more, hours = 0) => { const p = pullOf(node(more), live, [], at(hours)); return p.slow ? `${tabOf(p)}, slow` : tabOf(p); };
  assert.equal(tab({}), "auto", "a small change that passed lands by itself");
  assert.equal(tab(SITE), "person");
  assert.equal(tab({ mergeable: "CONFLICTING" }), "person", "a small change with a conflict, which nothing lands by itself");
  assert.equal(tab({ contexts: [...PASSED, claude("PENDING", "Claude isn't sure, so a person decides")] }), "person", "a small change that Claude isn't sure of");
  assert.equal(tab({ contexts: [...PASSED, claude("PENDING", "Two reviews answered at once, so a person decides")] }), "person", "every wait that ends with a person");
  assert.equal(tab({ reviews: { nodes: [said("COMMENTED")] } }), "person", "the job leaves one that somebody reviewed to them");
  assert.equal(tab({ mark: { state: "FAILURE", creator: { login: "andyszy" } } }), "person", "nor does it land one that somebody took off a train");
  assert.equal(pullOf(node({ mark: { state: "FAILURE", creator: { login: "andyszy" } } }), live).helper, "andyszy", "so its card names them");
  assert.equal(tab({ ...SITE, labels: { nodes: [{ name: "hold" }] } }), "author");
  assert.equal(tab({ ...SITE, isDraft: true }), "author");
  assert.equal(tab({ ...SITE, mark: { state: "SUCCESS", creator: { login: "andyszy" } } }), "auto");
  assert.equal(tab({ contexts: done }, 0.9), "auto", "Claude still has time");
  assert.equal(tab({ contexts: done }, 1.1), "person, slow", "no word from Claude for an hour");
  assert.equal(tab({ contexts: [...done, claude("PENDING", "Claude is reading it")] }, 1.1), "person, slow");
  const NEW = { files: { totalCount: 1, nodes: [{ path: "places/us/quincy/place.json", changeType: "ADDED" }] } };
  for (const kind of [SITE, NEW]) for (const said of [[], [claude("PENDING", "Claude is reading it")], [claude("FAILURE")], [claude("SUCCESS", "Not read by Claude, a person decides", "github-actions", "https://github.com/x")]]) for (const hours of [0.1, 9]) {
    assert.equal(tab({ ...kind, contexts: [...done, ...said] }, hours), "person", "Claude doesn't read it, so nobody waits for that");
    assert.equal(pullOf(node({ ...kind, contexts: [...done, ...said] }), live).claude, "unread");
  }
  assert.equal(pullOf(node({ contexts: [...done, claude("SUCCESS", "Not read by Claude, a person decides", "github-actions", "https://github.com/x")] }), live).claude, "none", "a building that wasn't read yet waits");
  const cleared = (hours) => tab({ ...SITE, contexts: done, mark: { state: "SUCCESS", createdAt: "2026-05-01T12:00:00Z", creator: { login: "andyszy" } } }, hours);
  assert.deepEqual([cleared(1.9), cleared(2.1)], ["auto", "person, slow"], "a mark that no train has taken for two hours asks a person again");
  assert.equal(tab({ ...SITE, contexts: [done[0], done[1], run("build", null)] }, 9), "auto", "a check that still runs isn't slow: GitHub stops it");
  const none = (hours) => { const n = node({ ...SITE, contexts: [] }); n.commits.nodes[0].commit.committedDate = "2026-05-01T12:00:00Z"; return tabOf(pullOf(n, live, [], at(hours))); };
  assert.deepEqual([none(0.5), none(2)], ["auto", "person"], "checks that never started");
});

test("a second read leaves one to a person when it says anything but yes", () => {
  const read = (state, description, login) => pullOf(node({ contexts: [...PASSED, { ...claude(state, description, login), context: "claude-second-read" }] }), live).second;
  assert.equal(pullOf(node(), live).second, false);
  assert.deepEqual([read("SUCCESS", "Claude found nothing to stop it"), read("PENDING", "Claude is reading it again"), read("FAILURE", "Claude found something to change", "ana")], [false, false, false], "nor does anybody else's word count");
  assert.deepEqual([read("FAILURE", "Claude found something to change"), read("ERROR", "Claude couldn't review it, so a person decides"), read("PENDING", "Claude isn't sure, so a person decides")], [true, true, true]);
});

const mark = (state, login = "andyszy", type = "User") => ({ nodes: [{ commit: { status: { context: { state, creator: { login, __typename: type } } } } }] });
test("what landed says whose decision it was", () => {
  const how = (more) => { const { how, by } = landingOf({ mergedAt: "2026-05-04T03:00:00Z", mergedBy: { login: "will" }, ...more }); return [how, by]; };
  assert.deepEqual(how({ commits: mark("SUCCESS") }), ["go", "andyszy"], "the train pushes as whoever runs it, so the mark counts");
  assert.deepEqual(how({ labels: { nodes: [{ name: "merged-by-itself" }] } }), ["itself", null]);
  assert.deepEqual(how({ commits: mark("FAILURE") }), ["hand", "will"], "a Go that was taken off is none");
  assert.deepEqual(how({ commits: mark("SUCCESS", "github-actions", "Bot") }), ["hand", "will"], "nor is a job's");
});

test("an open page reads its list again by number, 25 at a time", async () => {
  const SITE = "c".repeat(40), was = Array.from({ length: 27 }, (_, i) => pullOf(node({ number: i + 1, contexts: [...PASSED, claude("SUCCESS", null, "github-actions", `https://github.com/william-wei-zhu/opencities/pull/${i + 1}#review-1`)] }), live)), asked = [];
  const again = { 2: { headRefOid: "b".repeat(40) }, 3: { state: "MERGED", mergedAt: "2026-05-04T03:00:00Z", mergedBy: { login: "will" }, mergeCommit: { oid: "new" } }, 4: { state: "CLOSED" } };
  const past = (...oids) => ({ history: { nodes: oids.map((oid) => ({ oid })) } }), ask = (onMain) => async (question) => {
    asked.push(question);
    const numbers = [...question.matchAll(/p(\d+): pullRequest\(number: \1\)/g)].map((m) => Number(m[1]));
    return { repository: { ...(question.includes("site: object") ? { main: { target: past(...onMain) }, site: past(SITE, "old") } : {}), ...Object.fromEntries(numbers.map((n) => [`p${n}`, n === 5 ? null : { state: "OPEN", ...node({ number: n }), ...again[n] }])) } };
  };
  const l = await readLive(ask(["train", SITE, "old"]), { at: "2026-05-04T00:00:00Z", pulls: was }, SITE);
  assert.deepEqual(asked.map((q) => q.match(/pullRequest\(/g).length), [25, 2]);
  assert.deepEqual(asked.map((q) => q.includes(`oid: "${SITE}"`)), [true, false], "the live commit is asked for once");
  assert.deepEqual([l.read, Object.keys(l.pulls).length], ["2026-05-04T00:00:00Z", 26], "one that GitHub no longer has is left out");
  assert.deepEqual(l.waiting, ["train", "new"], "what main has and the site doesn't, also what landed a moment later");
  assert.equal((await readLive(ask(["train", "old"]), { at: "", pulls: was }, SITE)).waiting, null, "a site that isn't one of main's versions says nothing");
  assert.deepEqual([1, 2].map((n) => l.pulls[n].small), [true, false], "new commits can bring other files, so it is no small change until the whole list is read");
  assert.deepEqual(l.pulls[3].landing, { at: "2026-05-04T03:00:00Z", how: "hand", by: "will", commit: "new" });
  assert.deepEqual([1, 3, 4].map((n) => l.pulls[n].closed), [false, false, true]);
  const settling = async (q) => (q.includes("{ mergeable }") ? { repository: { p1: { mergeable: "CONFLICTING" } } } : { repository: { p1: { state: "OPEN", ...node({ number: 1, mergeable: "UNKNOWN" }) } } });
  assert.deepEqual((await readLive(settling, { at: "", pulls: was.slice(0, 1) }, "", new Date(), 0)).pulls[1].why, [{ k: "conflicts" }], "a conflict that GitHub was still working out");
  const quiet = [];
  await readLive(async (q) => { quiet.push(q); return { repository: {} }; }, { at: "", pulls: was.slice(0, 1) }, "main; }");
  assert.doesNotMatch(quiet[0], /object/, "only a whole commit goes into the question");
});

test("checks, Claude and who is asked are read as they are", () => {
  const p = pullOf(node({ contexts: [...PASSED, run("tests", "FAILURE"), run("counts", "FAILURE", "Other"), run("places", "SUCCESS", "Other"), claude("PENDING")], assignees: { nodes: [{ login: "will" }] }, reviewRequests: { nodes: [{ requestedReviewer: { login: "andyszy" } }, { requestedReviewer: { login: "will" } }, { requestedReviewer: null }] } }), live);
  assert.deepEqual(p.checks, [{ name: "places", result: "pass" }, { name: "tests", result: "fail" }, { name: "build", result: "pass" }], "two runs of one job must both pass");
  assert.equal(p.claude, "reading");
  assert.deepEqual(p.assigned, ["will", "andyszy"]);
  assert.deepEqual(pullOf(node({ contexts: [] }), live).checks.map((c) => c.result), ["none", "none", "none"]);
});

test("titles are shown without a country, as on the contributors page", () => {
  assert.equal(pullOf(node({ title: "feat: Add Portland, Maine, United States" }), live).title, "Add Portland, Maine");
  assert.equal(pullOf(node({ title: "Add Kyoto 🇯🇵 landmarks" }), live).title, "Add Kyoto landmarks", "nor a flag");
});

const page = (pulls, more = {}) => ({ repository: { pullRequests: { nodes: pulls, pageInfo: { hasNextPage: false, endCursor: null } }, ...more.repository }, ...more.top });
test("the queue is grouped by state, oldest first, with main, release and what merged", () => {
  const history = { nodes: [
    { oid: "c3", parents: { nodes: [{ oid: "c2" }] }, statusCheckRollup: { contexts: { nodes: [run("places", null), run("tests", null), run("build", null)] } } },
    { oid: "theirs", statusCheckRollup: { contexts: { nodes: ["places", "tests", "build"].map((n) => run(n, "SUCCESS")) } } },
    { oid: "c2", parents: { nodes: [{ oid: "c1" }] }, statusCheckRollup: null },
    { oid: "c1", statusCheckRollup: { contexts: { nodes: [run("places", "SUCCESS"), run("tests", "FAILURE"), run("build", "SUCCESS")] } } },
  ] };
  const first = page([node({ number: 3, createdAt: "2026-05-03T00:00:00Z", files: { totalCount: 1, nodes: [{ path: "README.md" }] } }), node({ number: 2, createdAt: "2026-05-02T00:00:00Z" }), node({ number: 9, baseRefName: "release" })], {
    repository: { defaultBranchRef: { target: { history } }, ref: { compare: { aheadBy: 4 } } },
    top: { search: { issueCount: 140, nodes: [{ number: 7, title: "chore: Tidy", mergedAt: "2026-05-04T01:00:00Z", author: null }, { number: 8, title: "Add Turku", mergedAt: "2026-05-04T03:00:00Z", author: { login: "ana" } }, {}] } },
  });
  const q = shapeQueue([first, page([node({ number: 1, createdAt: "2026-05-04T00:00:00Z", isDraft: true }), node({ number: 4, createdAt: "2026-04-01T00:00:00Z" })])], live, "2026-05-05T00:00:00Z");
  assert.deepEqual(q.pulls.map((p) => [p.number, p.state]), [[1, "author"], [4, "ready"], [2, "ready"], [3, "reviewer"]], "a pull request to another branch isn't in the queue");
  assert.deepEqual(q.merged.map((m) => [m.number, m.title, m.author]), [[8, "Add Turku", "ana"], [7, "Tidy", null]]);
  assert.equal(q.mergedCount, 140, "the count is GitHub's, the list only the newest hundred");
  assert.deepEqual([q.main, q.running, q.behind], [{ result: "fail", sha: "c1" }, true, 4]);
  assert.deepEqual(shapeQueue([page([])], live, "x"), { at: "x", pulls: [], merged: [], mergedCount: 0, more: false, tip: null, main: null, running: false, behind: null });
});

test("the queue reads every page, and says when it is only a part", async () => {
  const HEAD = { repository: {} }, main = (question) => question.includes("defaultBranchRef");
  const asked = [], heads = [], more = (after, end) => ({ repository: { pullRequests: { nodes: [node({ number: asked.length })], pageInfo: { hasNextPage: !end, endCursor: `c${asked.length}` } } } });
  const q = await readQueue(async (question) => { if (main(question)) { heads.push(question); return HEAD; } asked.push(question); return more(null, asked.length === 2); }, live, new Date("2026-05-05T00:00:00Z"));
  assert.equal(asked.length, 2);
  assert.equal(heads.length, 1);
  assert.match(heads[0], /merged:>=2026-05-04T00:00:00Z/);
  assert.match(asked[1], /after: "c1"/);
  assert.equal(q.pulls.length, 2);
  assert.equal(q.more, false);
  for (const [n, listed, more, questions] of [[200, 200, false, 8], [201, 200, true, 8]]) {
    let i = 0;
    const part = await readQueue(async (question) => { if (main(question)) return HEAD; const from = 25 * i++; return { repository: { pullRequests: { nodes: Array.from({ length: Math.min(25, n - from) }, (_, j) => node({ number: from + j + 1 })), pageInfo: { hasNextPage: from + 25 < n, endCursor: `c${i}` } } } }; }, live);
    assert.deepEqual([part.pulls.length, part.more, i], [listed, more, questions], `${n} open`);
  }
  // #99 has 161 files: one more question reads the rest, so a place with many files is still a place.
  const big = { totalCount: 161, nodes: Array.from({ length: 100 }, (_, i) => ({ path: `places/us/portland/buildings/w${i}.json`, changeType: "ADDED" })), pageInfo: { hasNextPage: true, endCursor: "f1" } };
  const rest = { nodes: Array.from({ length: 61 }, (_, i) => ({ path: `places/us/portland/buildings/x${i}.json`, changeType: "ADDED" })), pageInfo: { hasNextPage: false, endCursor: "f2" } };
  const questions = [];
  const paged = await readQueue(async (question) => { if (main(question)) return HEAD; questions.push(question); return questions.length === 1 ? page([node({ number: 99, files: big }), node({ number: 5 })]) : { repository: { p99: { files: rest } } }; }, live);
  assert.equal(questions.length, 2);
  assert.match(questions[1], /p99: pullRequest\(number: 99\) \{ files\(first: 100, after: "f1"\)/);
  assert.doesNotMatch(questions[1], /p5:/);
  assert.equal(paged.pulls.find((p) => p.number === 99).kind, "place");
  assert.equal(filesFor([]).includes("pullRequest"), false);
  await assert.rejects(readQueue(async () => { throw new Error("GitHub answered 502"); }, live), /502/);
});

const rest = (number, created, more = {}) => ({ number, created_at: created, merged_at: null, closed_at: null, updated_at: created, user: { login: "ana", type: "User" }, labels: [], ...more });
test("the pulse counts each day, and people only once", () => {
  const now = new Date("2026-05-14T12:00:00Z"), days = daysTo(now);
  assert.deepEqual([days.length, days[0], days.at(-1)], [14, "2026-05-01", "2026-05-14"]);
  const open = [rest(10, "2026-05-14T06:00:00Z"), rest(11, "2026-05-12T00:00:00Z"), rest(12, "2026-05-09T00:00:00Z"), rest(13, "2026-03-01T00:00:00Z"), rest(14, "2026-05-14T00:00:00Z", { user: { login: "bot", type: "Bot" } })];
  const closed = [
    rest(20, "2026-05-02T00:00:00Z", { merged_at: "2026-05-02T10:00:00Z", user: { login: "Bob", type: "User" } }),
    rest(21, "2026-05-03T00:00:00Z", { merged_at: "2026-05-03T02:00:00Z", labels: [{ name: "merged-by-itself" }] }),
    rest(22, "2026-04-20T00:00:00Z", { merged_at: "2026-05-03T00:00:00Z", user: { login: "cy", type: "User" } }),
    rest(23, "2026-05-04T00:00:00Z", { closed_at: "2026-05-05T00:00:00Z" }),
    rest(24, "2026-04-01T00:00:00Z", { merged_at: "2026-04-02T00:00:00Z", user: { login: "dee", type: "User" } }),
    rest(25, "2026-05-05T00:00:00Z", { merged_at: "2026-05-05T01:00:00Z", user: { login: "dependabot[bot]", type: "Bot" } }),
  ];
  const saved = [{ number: 5, merged_at: "2026-01-01T00:00:00Z", user: { login: "ana" } }, { number: 6, merged_at: "2026-05-10T00:00:00Z", user: { login: "cy" } }];
  const p = pulseOf(open, closed, saved, [{ added: "2026-05-02" }, { added: "2026-05-02" }, { added: "2025-01-01" }, {}], now);
  assert.deepEqual([p.opened, p.merged, p.closed, p.byItself, p.open], [6, 3, 1, 1, 4], "bots count nowhere");
  assert.equal(p.hours, 10, "half merged within the middle of 2, 10 and 312 hours");
  assert.equal(p.people, 2, "Bob and cy are new, ana merged before and dee before the pulse");
  assert.deepEqual(p.ages, [1, 1, 1, 1]);
  assert.deepEqual(p.oldest, { number: 13, created: "2026-03-01T00:00:00Z" });
  const day = (d) => p.days.find((x) => x.day === d);
  assert.deepEqual(day("2026-05-02"), { day: "2026-05-02", opened: 1, merged: 1, places: 2, people: 1 });
  assert.deepEqual(day("2026-05-03"), { day: "2026-05-03", opened: 1, merged: 2, places: 0, people: 1 });
  assert.equal(pulseOf([], [], [], [], now).hours, null);
  assert.equal(pulseOf(open, closed, null, [], now).people, null, "without the saved list nobody can tell who is new");
});

test("the pulse reads closed pull requests only until the pulse began", async () => {
  const asked = [], full = (updated) => Array.from({ length: 100 }, (_, i) => rest(i, updated, { updated_at: updated }));
  const got = await readPulls(async (path) => { asked.push(path); return path.includes("state=open") ? [rest(1, "2026-05-01T00:00:00Z")] : asked.length === 2 ? full("2026-05-10T00:00:00Z") : full("2026-04-01T00:00:00Z"); }, new Date("2026-05-14T00:00:00Z"));
  assert.deepEqual(asked, ["pulls?state=open&per_page=100&page=1", "pulls?state=closed&sort=updated&direction=desc&per_page=100&page=1", "pulls?state=closed&sort=updated&direction=desc&per_page=100&page=2"]);
  assert.deepEqual([got.open.length, got.closed.length], [1, 200]);
});

test("a history too long to read leaves out only what is older", async () => {
  const now = new Date("2026-05-14T00:00:00Z"), at = (i) => new Date(now.getTime() - (i + 1) * 300_000).toISOString();
  // One pull request opened and merged every five minutes: 3,000 of them take a little over ten days.
  const github = (closed, open = 1) => async (path) => {
    const q = new URLSearchParams(path.split("?")[1]), size = +q.get("per_page"), from = (+q.get("page") - 1) * size, n = q.get("state") === "open" ? open : closed;
    return Array.from({ length: Math.max(0, Math.min(size, n - from)) }, (_, j) => q.get("state") === "open" ? rest(9000 + from + j, at(from + j)) : rest(from + j + 100, at(from + j), { merged_at: at(from + j), closed_at: at(from + j) }));
  };
  for (const [n, more] of [[2999, false], [3000, false], [3001, true]]) {
    const got = await readPulls(github(n), now);
    assert.deepEqual([got.closed.length, got.more, got.openMore, got.read.toISOString()], [Math.min(n, 3000), more, false, more ? "2026-05-03T13:55:01.000Z" : "2026-04-29T00:00:00.000Z"], `${n} closed`);
    const p = pulseOf(got.open, got.closed, null, [], now, got.read), week = flowsOf(got.open, got.closed, null, 7, now, got.read), day = flowsOf(got.open, got.closed, null, 1, now, got.read);
    assert.deepEqual([p.days[0].day, day.now.merged, day.before.merged, week.now.merged], [more ? "2026-05-04" : "2026-05-01", 288, 288, 2016]);
    assert.equal(week.before === null, more, "a week that was only partly read isn't compared");
  }
  // The first one left out was older than what the page asks for, so nothing is missing.
  const quiet = await readPulls(async (path) => path.includes("state=open") ? [] : path.includes("per_page=1&") ? [rest(1, "2026-04-20T00:00:00Z")] : Array.from({ length: 100 }, (_, i) => rest(i, at(0))), now);
  assert.equal(quiet.more, false);
  const back = [rest(3, at(0), { merged_at: at(0) })], old = [{ number: 1, merged_at: "2026-05-01T00:00:00Z", user: { login: "bo", type: "User" } }];
  assert.equal(pulseOf([], back, old, [], now, new Date("2026-05-10T00:00:00Z")).people, null, "nobody knows who merged first in between");
  const crowd = await readPulls(github(10, 401), now), p = pulseOf(crowd.open, crowd.closed, null, [], now, crowd.read, crowd.openMore);
  assert.deepEqual([crowd.open.length, crowd.openMore, p.openMore, p.oldest], [400, true, true, null]);
  assert.equal((await readPulls(github(10, 400), now)).openMore, false);
  assert.deepEqual(pulseOf([], [], null, [], new Date("2026-05-14T12:00:00Z"), new Date("2026-05-14T09:00:00Z")).days, [], "no whole day was read");
});

test("ground that two maps share counts once", () => {
  const one = groundOf([{ center: [0, 0], reach: 1000 }]), side = 2 * Math.round(1000 * 1.05) / 1000;
  assert.ok(Math.abs(one - side * side) < 0.05, `${one}`);
  assert.ok(Math.abs(groundOf([{ center: [0, 0], reach: 1000 }, { center: [0, 0], reach: 1000 }]) - one) < 1e-9);
  const apart = groundOf([{ center: [0, 0], reach: 1000 }, { center: [1, 1], reach: 1000 }]), half = groundOf([{ center: [0, 0], reach: 1000 }, { center: [0, 1.05 / 111.32], reach: 1000 }]);
  assert.ok(Math.abs(apart - 2 * one) < 0.05);
  assert.ok(Math.abs(half - 1.5 * one) < 0.05, `${half}`);
  assert.equal(groundOf([]), 0);
});


test("the newest that merged are listed, from every page of GitHub's search", async () => {
  const at = (n) => new Date(Date.UTC(2026, 4, 4, 1) + n * 60_000).toISOString(), hit = (n) => ({ number: n, title: `Fix ${n}`, mergedAt: at(n), author: null, files: { nodes: [] } });
  // GitHub gives them in an order of its own, so the newest of all is on the last page.
  const all = [...Array.from({ length: 229 }, (_, i) => hit(i + 1)), hit(230)], asked = [];
  const found = (i) => ({ issueCount: 230, pageInfo: { hasNextPage: i < 2, endCursor: `s${i}` }, nodes: all.slice(i * 100, i * 100 + 100) });
  const q = await readQueue(async (question) => { if (question.includes("OPEN")) return page([node()]); asked.push(question); const i = asked.length - 1; return { search: found(i), repository: {} }; }, live, new Date("2026-05-05T00:00:00Z"));
  assert.deepEqual([q.merged.length, q.merged[0].number, q.merged.at(-1).number, q.mergedCount, asked.length], [100, 230, 131, 230, 3]);
  assert.match(asked[1], /after: "s0"/);
  assert.match(asked[2], /after: "s1"/);
});
const KYOTO = { id: "jp/kyoto", name: "Kyoto", region: "Kyoto Prefecture", country: "Japan" }, PLACES = [KYOTO, { id: "sg/singapore", name: "Singapore", region: null, country: "Singapore" }, { id: "pl/krakow", name: "Kraków", region: null, country: "Poland" }];
test("a country leaves a title wherever it stands, and the place's own name takes over", () => {
  for (const [title, ids, says] of [
    ["Add Kyoto in Japan", ["jp/kyoto"], "Add Kyoto, Kyoto Prefecture"], ["Add Kyoto (Japan)", ["jp/kyoto"], "Add Kyoto, Kyoto Prefecture"], ["Add Kyoto, Japan: temples", ["jp/kyoto"], "Add Kyoto, Kyoto Prefecture: temples"],
    ["Shape Kinkaku-ji in Japan", ["jp/kyoto"], "Shape Kinkaku-ji in Kyoto, Kyoto Prefecture"], ["Japan: add Kyoto temples", ["jp/kyoto"], "Add Kyoto temples"], ["Add Kyoto, Japan", ["jp/kyoto"], "Add Kyoto, Kyoto Prefecture"], ["Add Kyoto (JP)", ["jp/kyoto"], "Add Kyoto, Kyoto Prefecture"], ["Improve maps in Japan and France", [], "Improve maps"], ["Improve maps (Japan and France)", [], "Improve maps"], ["Add Kyoto (Japan, JP)", ["jp/kyoto"], "Add Kyoto, Kyoto Prefecture"], ["Fix the roads in Indonesia and 12 more places", [], "Fix the roads in 12 more places"], ["Add Kraków Poland", ["pl/krakow"], "Add Kraków"],
    // A place that isn't on the map yet has no name here, so only the country goes.
    ["Add Osaka in Japan", ["jp/osaka"], "Add Osaka"], ["Add Osaka in the Netherlands with five landmarks", [], "Add Osaka with five landmarks"], ["Add Tbilisi in Georgia", ["ge/tbilisi"], "Add Tbilisi"],
  ]) assert.equal(titled(title, ids, PLACES), says, title);
  assert.equal(pullOf(node({ title: "Fix roads in Japan", files: { totalCount: 401, nodes: [{ path: "places/jp/kyoto/place.json" }] } }), live, PLACES).title, "Fix roads", "no place is guessed from a list that was cut off");
  const open = pullOf(node({ title: "Add Kyoto in Japan", files: { totalCount: 1, nodes: [{ path: "places/jp/kyoto/place.json" }] } }), live, PLACES);
  const { merged } = shapeQueue([page([], { top: { search: { nodes: [{ number: 1, title: "Add Kyoto in Japan", mergedAt: "2026-05-04T00:00:00Z", author: null, files: { nodes: [{ path: "places/jp/kyoto/place.json" }] } }] } } })], live, "2026-05-05T00:00:00Z", PLACES);
  assert.deepEqual([open.title, merged[0].title], ["Add Kyoto, Kyoto Prefecture", "Add Kyoto, Kyoto Prefecture"]);
});
test("a name that only holds a country's stays whole", () => {
  for (const [title, ...ids] of [["Add benches, litter bins and fire hydrants to Singapore", "sg/singapore"], ["Add benches, Singapore", "sg/singapore"], ["Add Portland, OR", "us/portland"], ["Add a 3D model of Raffles Hotel in Singapore", "sg/singapore"], ["Shape Chapultepec Castle in Mexico City", "mx/mexico-city"], ["Add Albuquerque, New Mexico", "us/albuquerque"], ["Add Delft, South Holland", "nl/delft"], ["Add Atlanta, Georgia", "us/atlanta"], ["Add a bridge in Atlanta, Georgia", "us/atlanta"],
    ["Give Fort Louis in Saint Martin its walls", "mf/saint-martin"], ["Let people walk in us", "us/boston"]]) assert.equal(titled(title, ids, PLACES), title);
});
test("a title that may still name a country isn't shown", () => {
  for (const [title, ids, says] of [
    ["Improve maps (Japan and France)", [], "Improve maps"], ["Improve maps [Japan、France]", [], ""], ["Improve maps [Japan / France]", [], ""], ["Add roads across Japan and France", [], ""],
    ["Fix Japan's roads", [], ""], ["Fix Japan’s roads", [], ""], ["Straighten the roads of Japan", [], ""], ["Straighten Dutch roads", [], ""], ["Fix roads [JP/FR]", [], ""], ["Fix the U.S. roads", [], ""], ["地图：日本和法国", [], ""], ["Fix UK roads", [], ""], ["Fix roads in JP", [], ""], ["Fix ｊａｐａｎ roads", [], ""], ["修台灣道路", [], ""], ["修臺灣道路", [], ""], ["Fix roads in ID", [], ""], ["Roads from (ID)", [], ""], ["Fix roads in mỹ", [], ""], ["Run CI for a PR with an ID", [], "Run CI for a PR with an ID"],
    ["Fix roads in the Republic of Georgia", ["us/atlanta"], ""], ["Straighten roads in the Republic  of Singapore", ["sg/singapore"], "Singapore"],
    // The place that it changes stands in, unless there are several.
    ["Add Japanese gardens", ["jp/kyoto"], "Kyoto, Kyoto Prefecture"], ["Move roads from Japan to Kyoto", ["jp/kyoto"], "Kyoto, Kyoto Prefecture"], ["Straighten roads across Japan and Poland", ["jp/kyoto", "pl/krakow"], ""], ["Straighten roads across Japan", ["jp/osaka"], ""],
    // Harmless, but nothing here can tell. It only makes the title plainer.
    ["Put a garden in Japan House", ["br/sao-paulo"], ""], ["Add Tokyo Station and Japan House", ["jp/kyoto"], "Kyoto, Kyoto Prefecture"],
    ["Add Savannah, Georgia", ["us/savannah"], "Add Savannah, Georgia"], ["Add Georgia", [], ""],
    ["Let us walk in it", [], "Let us walk in it"], ["Fix the OR gate, IDs and a TV tower", [], "Fix the OR gate, IDs and a TV tower"], ["Shape two towers on the island", [], "Shape two towers on the island"],
  ]) assert.equal(titled(title, ids, PLACES), says, title);
  assert.equal(titled("Straighten roads across Japan", ["jp/kyoto"], PLACES, false), "", "files that weren't read can be of other places");
  assert.equal(titled("Fix roads in Japan", ["jp/kyoto"], PLACES, false), "Fix roads");
  assert.equal(titled("Move roads from Georgia", ["us/atlanta"], PLACES, false), "");
});
test("a window is compared with the one before it, with or without pull request 1", () => {
  const now = new Date("2026-05-31T00:00:00Z"), read = new Date("2026-05-16T00:00:00Z"), merge = (n, day) => rest(n, `2026-05-${day}T00:00:00Z`, { merged_at: `2026-05-${day}T06:00:00Z` });
  const closed = [merge(50, 30), merge(49, 29), merge(48, 29), merge(47, 20)], saved = [{ number: 1, merged_at: "2026-03-01T00:00:00Z", user: { login: "ana", type: "User" } }, { number: 30, merged_at: "2026-05-05T00:00:00Z", user: { login: "bo", type: "User" } }, { number: 47, merged_at: "2026-05-20T06:00:00Z", user: { login: "ana", type: "User" } }];
  const day = flowsOf([], closed, saved, 1, now, read), week = flowsOf([], closed, null, 7, now, read);
  assert.deepEqual([day.now.merged, day.before.merged, day.since], [1, 2, "2026-05-29T00:00:00.000Z"]);
  assert.deepEqual([week.now.merged, week.before.merged, week.since], [3, 1, "2026-05-17T00:00:00.000Z"]);
  // Further back only the saved list knows, and only what merged and whose it was.
  const month = flowsOf([], closed, saved, 30, now, read), all = flowsOf([], closed, saved, Infinity, now, read);
  assert.deepEqual([month.now.merged, month.now.people, month.now.opened, month.now.hours, month.before.merged, all.now.merged, all.now.people, all.before], [5, 1, null, null, 0, 6, 2, null]);
  assert.equal(flowsOf([], closed, null, 30, now, read).now, null);
  assert.equal(flowsOf([], closed, saved.slice(0, 2), 30, now, read).now, null, "a list that ends before GitHub was asked leaves a gap");
  assert.equal(flowsOf([], closed, saved.slice(0, 2), 1, now, read).now.people, null, "someone could have merged first in that gap");
});

test("the lists show a newcomer's guide as asking a person, and their translation as landing by itself", () => {
  const now = (on) => ({ everything: ["ann"], back: [], secondRead: false, rules: { kinds: { words: { on, by: null, at: null } }, first: [], known: [] } });
  const guide = "BUILDING.md", french = "site/src/i18n/fr.json", one = (login, ...paths) => pullOf(node({ author: { login }, files: { totalCount: paths.length, nodes: paths.map((path) => ({ path, changeType: "MODIFIED" })) } }), live);
  for (const [who, paths, lands] of [["ana", [guide], false], ["Ann", [guide], true], ["ana", [french], true], ["ana", [french, guide], false], ["Ann", [french, guide], true]]) {
    const p = one(who, ...paths), said = `${who}: ${paths}`;
    assert.equal(byItself(p, now(true)), lands, said);
    assert.deepEqual([letsIn([p], now(false), ["words"]), offers(p, now(false))], lands ? [[1], ["words"]] : [[], null], said);
    // The same as what a merge train says about it.
    assert.deepEqual(kindsBy(p, now(true)), kindsOf(paths, { author: who, people: new Map([["ann", "all"]]), live }), said);
  }
});

test("the queue says when a maintainer spoke last about the newest commit, until its author answers", () => {
  const says = (login, hour, authorAssociation = "CONTRIBUTOR") => ({ createdAt: `2026-05-02T0${hour}:00:00Z`, authorAssociation, author: { login } });
  const spoke = (comments, reviews = []) => { const n = node({ comments: { nodes: comments }, reviews: { nodes: reviews } }); n.commits.nodes[0].commit.committedDate = "2026-05-02T02:30:00Z"; return pullOf(n, live).spoke; };
  const will = (hour) => says("will", hour, "MEMBER");
  assert.equal(spoke([]) ?? null, null);
  assert.deepEqual(spoke([will(3)]), { who: "will", at: "2026-05-02T03:00:00Z", yes: false });
  assert.equal(spoke([will(1)]) ?? null, null, "before the newest commit");
  assert.equal(spoke([will(3), says("ana", 4)]) ?? null, null, "its author answered");
  assert.equal(spoke([will(3), says("mallory", 4)])?.who, "will", "somebody else is no answer");
  assert.equal(spoke([says("mallory", 4)]) ?? null, null);
  assert.equal(spoke([], [{ ...said("APPROVED"), submittedAt: "2026-05-02T05:00:00Z" }])?.yes, true, "an approval");
});

test("the queue says how far a change reaches, and who holds it", () => {
  const p = (paths, more = {}) => pullOf(node({ files: { totalCount: paths.length, nodes: paths.map((path) => ({ path })) }, ...more }), live);
  assert.deepEqual([p(["places/us/boston/scene.json"]), p(["places/us/boston/scene.json", "BUILDING.md"]), p(["places/us/boston/scene.json", "AGENTS.md"]), p(["BUILDING.md"]), p(["BUILDING.md", ".github/workflows/check.yml"])].map((x) => x.reach), ["places", "places", "site", "site", "github"]);
  const own = (paths) => pullOf(node({ files: { totalCount: paths.length, nodes: paths.map((path) => ({ path })) } }), live, ["boston", "bath"].map((name) => ({ id: `us/${name}`, name, region: null, country: "US", names: {} }))).reach;
  assert.equal(own(["places/us/boston/scene.json", "site/scripts/art/boston.mjs", "packages/opencities/src/builder/cities/us-boston.mjs"]), "places", "with its own scripts"); assert.equal(own(["places/us/boston/scene.json", "site/scripts/art/bath.mjs"]), "site");
  assert.equal(p(["places/us/boston/scene.json"], { files: { totalCount: 200, nodes: [{ path: "places/us/boston/scene.json" }] } }).reach, "site", "a list GitHub cut short");
  assert.deepEqual(p(["BUILDING.md"], { assignees: { nodes: [{ login: "andyszy" }] }, reviewRequests: { nodes: [{ requestedReviewer: { login: "will" } }] } }).owners, ["andyszy"], "a person who was only asked for a review holds nothing");
});

test("a page drops what a newer list no longer has, and doesn't call an old list live", () => {
  const at = "2026-12-31T08:58:39Z", l = (read) => ({ read, waiting: null, pulls: { 1: { landing: null, closed: false }, 2: { landing: { at }, closed: false }, 3: { landing: null, closed: true } } });
  const gone = (now) => [1, 2, 3, 4].map((n) => isGone(now, n, at));
  assert.deepEqual(gone(l("2026-12-31T10:12:22Z")), [false, true, true, true], "the fourth landed before the newer list was read");
  assert.deepEqual(gone(l(at)), [false, true, true, false], "the same list only lacks what GitHub didn't answer about");
  assert.deepEqual(gone(null), [false, false, false, false]);
  assert.deepEqual(["2026-12-31T09:04:00Z", "2026-12-31T10:15:00Z"].map((now) => isOld(at, Date.parse(now))), [false, true]);
});

test("what is kept has one name for pages and for /api, and a page waits for it only a moment", async () => {
  const source = readFileSync(new URL("../src/lib/dev.ts", import.meta.url), "utf8");
  assert.match(source, /unstable_cache\(once\(read\)\.bind\(null\), /, "only a bound function has the same text in every part of the build");
  let answer;
  await soon(new Promise((done) => { answer = done; }), 5);
  answer();
  await soon(Promise.reject(new Error("refused")), 60_000);
});

test("main passed when a train had already checked exactly what it landed", () => {
  const three = (conclusion) => ["places", "tests", "build"].map((n) => run(n, conclusion)), BOT = "41898282+github-actions[bot]@users.noreply.github.com", DONE = "Merge pull request #1791 from x/y\n\nPave squares\n\nChecked: by its merge train\n";
  const commit = (oid, parent, contexts, more) => ({ oid, parents: { nodes: parent ? [{ oid: parent }] : [] }, statusCheckRollup: { contexts: { nodes: contexts } }, ...more });
  const says = (message, email, top = three("SKIPPED")) => { const q = shapeQueue([page([], { repository: { defaultBranchRef: { target: { history: { nodes: [commit("b", "a", top, { message, committer: { email } }), commit("a", null, three("SUCCESS"))] } } } } })], live, "x"); return [q.main?.sha, q.main?.result]; };
  assert.deepEqual(says(DONE, BOT), ["b", "pass"]);
  assert.deepEqual(says(DONE, "ana@example.org"), ["a", "pass"], "only a train may say so, and otherwise the next older one with a result counts");
  assert.deepEqual(says("Checked: on main, after it landed", BOT), ["a", "pass"]);
  assert.deepEqual(says(DONE, BOT, [run("places", "SKIPPED"), run("tests", "SUCCESS"), run("build", "SUCCESS")]), ["b", "fail"], "one skipped check is still no pass");
  const check = readFileSync(new URL("../../.github/workflows/check.yml", import.meta.url), "utf8");
  assert.equal(check.split(`committer.email != '${BOT}' || !endsWith(github.event.head_commit.message, 'Checked: by its merge train')`).length, 4, "the same rule as in check.yml, for each of its three jobs");
});

test("the checks of main are read for the commits that main was at", async () => {
  const asked = [], history = { nodes: [{ oid: "new", parents: { nodes: [{ oid: "old" }] } }, { oid: "theirs", parents: { nodes: [] } }, { oid: "old", parents: { nodes: [] } }] };
  const q = await readQueue(async (question) => {
    if (question.includes("defaultBranchRef")) return { repository: { defaultBranchRef: { target: { history } } } };
    if (!question.includes("object(oid")) return page([]);
    asked.push(question);
    return { repository: { c0: null, c1: { oid: "old", statusCheckRollup: { contexts: { nodes: ["places", "tests", "build"].map((n) => run(n, "SUCCESS")) } } } } };
  }, live);
  assert.deepEqual([asked.length, asked[0].includes("theirs"), q.main, q.tip], [1, false, { result: "pass", sha: "old" }, "new"]);
});

test("a page gives up on an answer that takes too long", async () => {
  await assert.rejects(within(new Promise(() => {}), 5), /no answer within/);
  assert.equal(await within(Promise.resolve(3)), 3);
});
