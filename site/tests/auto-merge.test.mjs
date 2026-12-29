import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { resultOf } from "../scripts/claude-review.mjs";
import { backWhy, clearWords, joinMain, openHeads, mayClear, onlyMissing, mergers, mergersOf, ownReview, ownRuns, pullUrl, readOne, twinsFor, twinsNow, twinsOf, minutesLeft, readPull, reasonFor, broken, landed, smallOnes, still, stopped, toThank } from "../scripts/auto-merge.mjs";

const file = (path, more) => ({ path, change: "ADDED", mode: "100644", text: "{}", ...more });
const good = { draft: false, conflicts: false, labels: [], touched: undefined, review: "SUCCESS", checks: ["places", "tests", "build"].map((name) => ({ name, app: "github-actions", from: "pull_request /william-wei-zhu/opencities/actions/workflows/check.yml", result: "SUCCESS" })), files: [file("places/pl/krakow/buildings/w1.json"), file("places/pl/krakow/SOURCES.md", { change: "MODIFIED", text: "Sources" })] };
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
  // Taking back a merge that added a file deletes it, and nothing else may.
  assert.equal(why({ back: true, files: [file("places/pl/krakow/buildings/w1.json", { change: "DELETED", mode: "", text: "" })] }), null);
  for (const more of [{ change: "DELETED", mode: "100644" }, { change: "RENAMED" }, { mode: "120000" }]) assert.match(why({ back: true, files: [file("places/pl/krakow/buildings/w1.json", more)] }), /deletes or renames/);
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
  assert.match(why({ checks: good.checks.map((c) => ({ ...c, from: "push /william-wei-zhu/opencities/actions/workflows/check.yml" })) }), /hasn't passed/);
  // Another pull request can have the same version, and its pass says nothing about this one.
  for (const result of [null, "FAILURE"]) assert.match(why({ checks: [...good.checks, { ...good.checks[1], result }] }), /"tests"/);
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
test("only open ones for main go in", () => { assert.match(why({ state: "CLOSED" }), /open/); assert.match(why({ base: "other" }), /main/); });
test("everything is asked again right before the push", async () => {
  const pull = { number: 1, sha: "a" }, says = (now, changed = [{ path: "a.json", mode: "100644" }]) => still(pull, changed, async () => ({ files: ["a.json"], ...now }));
  assert.equal(await says({ sha: "a", why: null }), null);
  assert.match(await says({ sha: "a", why: "Claude hasn't passed it" }), /Claude/);
  assert.match(await says({ sha: "b", why: null }), /changed/);
  // What joining it changes has to be in the list that the rules looked at.
  for (const more of [{ path: "b.json", mode: "100644" }, { path: "a.json", mode: "000000" }, { path: "a.json", mode: "120000" }]) assert.match(await says({ sha: "a", why: null }, [{ path: "a.json", mode: "100644" }, more]), /isn't among its files/);
  assert.match(await still(pull, [], async () => { throw new Error("HTTP 502"); }), /502/);
  // A take-back may delete a file only when it goes alone.
  const gone = [{ path: "a.json", mode: "000000" }], back = async () => ({ files: ["a.json"], sha: "a", why: null, back: true });
  assert.equal(await still(pull, gone, back, true), null);
  assert.match(await still(pull, gone, back), /isn't among its files/);
  assert.match(await still(pull, gone, async () => ({ ...(await back()), back: false }), true), /isn't among its files/);
});
/** What GitHub says about a pull request that changes code, cleared by ann. */
const PAGE = "# Rules\n\n## Who can merge\n\n| Who | What they merge |\n| --- | --- |\n| **Ann** (`ann`) and **Ben** (`Ben-B`) | Cities and parks. Everything else goes to **Zed** (`zed`) |\n| **Cy** (`cy`) | Buildings |\n| **Bo** (`bo`) | Everything, also their own |\n\n## Next\n\n| **Eve** (`eve`) | Everything |\n";
const people = mergersOf(PAGE), list = (...nodes) => ({ totalCount: nodes.length, nodes }), day = (n) => `2026-12-${n}T10:00:00Z`;
const cleared = ({ creator = { login: "bo", __typename: "User" }, ...more } = {}) => ({ context: "train", state: "SUCCESS", createdAt: day(20), creator, targetUrl: pullUrl(7), description: clearWords(7, creator?.login, "0123456789ab"), ...more });
const pair = (...more) => list({ number: 7, headRefOid: "a" }, ...more);
/** GitHub's answer to the list of open pull requests, one page at a time, or to anything else. */
const pages = (twins, other) => async (q) => q.startsWith("pullRequests(") ? { pullRequests: twins && { ...twins, pageInfo: {} } } : other;
const claude = (state, description, createdAt = day(19)) => ({ context: "claude-review", state, description, createdAt, creator: { login: "github-actions" } });
const checkRuns = good.checks.map((c) => ({ name: c.name, conclusion: "SUCCESS", checkSuite: { app: { slug: c.app }, workflowRun: { event: "pull_request", workflow: { resourcePath: c.from.slice(13) } } } }));
const reads = async (mark, { says: answer = claude("SUCCESS", "Claude passed it"), oid = "a", trains = true, table = async () => people, checks = checkRuns, twins = pair(), changed = null, since = async () => null, ...more } = {}) => (await readPull(7, { quick: true, trains, changed, since, table: table ?? undefined, asks: pages(twins, { pullRequest: {
  number: 7, title: "New code", state: "OPEN", isDraft: false, mergeable: "MERGEABLE", baseRefName: "main", headRefName: "x", headRefOid: "a", author: { login: "cat" }, labels: list(), comments: list(), reviews: list(), files: list({ path: "site/x.mjs", changeType: "ADDED" }),
  commits: { nodes: [{ commit: { oid, status: mark && { context: mark }, statusCheckRollup: { contexts: list(...checks, answer) } } }] }, ...more,
} }) }));
const says = async (...a) => (await reads(...a)).why;
test("the people who may clear one are those in the table, and only its first column", () => {
  assert.deepEqual([...people], [["ann", "places"], ["ben-b", "places"], ["bo", "all"]]);
  assert.equal(mergersOf("nothing here").size, 0);
  const real = mergersOf(readFileSync(new URL("../../docs/reviewing.md", import.meta.url), "utf8"));
  assert.ok(real.size > 2); assert.deepEqual([real.get("andyszy"), real.get("william-wei-zhu"), real.get("grimnoth")], ["all", "all", "places"]);
  assert.ok([...real.values()].every((v) => v === "all" || v === "places"));
});
test("a maintainer clears one commit for a train, also when it is code", async () => {
  assert.equal(await says(cleared()), null);
  for (const mark of [null, undefined]) assert.match(await says(mark), /it changes site/);
  assert.match(await says(cleared(), { oid: "older" }), /just changed/);
});
test("a mark names the main that was read, and stops counting once main changed one of its files", async () => {
  for (const read of ["", "0123456789a", "0123456789AB", "0123456789ab "]) assert.match(await says(cleared({ description: `#7 cleared by bo for the next merge train${read && `, read on main ${read}`}` })), /it changes site/, read);
  const asked = [], since = async (...a) => { asked.push(a); return "main has changed site/x.mjs since someone read it"; };
  assert.match(await says(cleared(), { since, changed: [{ path: "site/x.mjs", mode: "100644" }] }), /main has changed site\/x\.mjs since someone read it/);
  assert.deepEqual(asked[0].slice(1, 3), ["0123456789ab", null]);
});
test("only a train looks at the mark", async () => {
  assert.match(await says(cleared(), { trains: false }), /it changes site/);
  const asks = async () => ({ pullRequests: { nodes: [{ number: 1, files: list({ path: "site/x.mjs" }), commits: { nodes: [{ commit: { status: { context: { state: "SUCCESS" } } } }] } }, { number: 2, files: list({ path: "site/x.mjs" }), commits: { nodes: [{ commit: { status: null } }] } }, { number: 3, files: list({ path: "places/pl/krakow/buildings/w1.json" }) }], pageInfo: {} } });
  assert.deepEqual(await smallOnes({ trains: true, asks }), [1, 3]);
  assert.deepEqual(await smallOnes({ asks }), [3]);
});
test("a mark from somebody else, a program or oneself doesn't count", async () => {
  for (const creator of [{ login: "cat", __typename: "User" }, { login: "zed", __typename: "User" }, { login: "cy", __typename: "User" }, { login: "bo", __typename: "Bot" }, { login: "bo" }, null]) assert.match(await says(cleared({ creator })), /it changes site/);
  for (const more of [{ createdAt: null }, { createdAt: "soon" }, { context: "other" }]) assert.match(await says(cleared(more)), /it changes site/);
  const ann = { login: "ann", __typename: "User" }, place = list({ path: "places/pl/krakow/LESSONS.md", changeType: "MODIFIED" });
  assert.equal(await says(cleared({ creator: ann }), { files: place }), null);
  assert.notEqual(await says(cleared({ creator: ann }), { author: { login: "Ann" }, files: place }), null);
  assert.equal(await says(cleared(), { author: { login: "bo" } }), null);
  assert.match(await says(cleared(), { table: async () => mergersOf("") }), /it changes site/);
});
test("a renamed file counts where it came from, as git says when the train lands, also where GitHub lists only where it went", async () => {
  const ann = { login: "ann", __typename: "User" }, files = list({ path: "places/pl/krakow/x.json", changeType: "RENAMED" });
  const moved = [{ path: "places/pl/krakow/x.json", mode: "100644" }, { path: "site/x.mjs", mode: "000000" }], lands = (creator) => still({ number: 7, sha: "a" }, moved, (n, changed) => reads(cleared({ creator }), { files, changed }));
  assert.ok((await reads(cleared({ creator: ann }), { files })).cleared);
  assert.equal((await reads(cleared({ creator: ann }), { files, changed: moved })).cleared, undefined);
  assert.notEqual(await lands(ann), null);
  assert.equal(await lands({ login: "bo", __typename: "User" }), null);
});
test("those who merge only cities and parks clear only files of places, all of them known", () => {
  const ok = (files, login = "ann", author = "cat") => mayClear(people, login, author, files);
  assert.ok(ok(["places/pl/krakow/buildings/w1.json", "places/pl/krakow/place.json"]));
  for (const files of [["places/pl/krakow/x.json", "site/x.mjs"], ["docs/reviewing.md"], [".github/workflows/x.yml"], ["packages/opencities/src/engine/x.ts"], ["places/pl/krakow/../../site/x.mjs"], ["places/README.md"], [], null, undefined]) assert.equal(ok(files), false, String(files));
  assert.equal(ok(["places/pl/krakow/x.json"], "ann", "ANN"), false);
  assert.equal(ok(["places/pl/krakow/x.json"], "cy"), false);
  assert.ok(ok(null, "bo", "bo") && ok(["site/x.mjs"], "BO"));
});
test("a mark counts only for the pull request that it names, and never on a commit that another open one has", async () => {
  for (const more of [{ targetUrl: pullUrl(8) }, { targetUrl: undefined }, { description: clearWords(8, "bo", "0123456789ab") }, { description: clearWords(7, "ann", "0123456789ab") }, { description: "Cleared by bo for the next merge train" }]) assert.match(await says(cleared(more)), /it changes site/);
  // A pull request from another copy of the repository shows only in the list of open ones, so an incomplete list counts as no answer.
  for (const twins of [pair({ number: 9, headRefOid: "a" }), { totalCount: 21, nodes: pair().nodes }, list({ number: 9, headRefOid: "b" }), null]) assert.match(await says(cleared(), { twins }), /can't count/);
  assert.equal(await says(cleared(), { twins: pair({ number: 9, headRefOid: "b" }) }), null);
  const asks = (oid, twins) => pages(twins, { pullRequest: { commits: { nodes: [{ commit: { oid } }] } } });
  assert.equal(await twinsNow("7", "a", asks("a", pair())), null);
  assert.match(await twinsNow("7", "a", asks("a", pair({ number: 9, headRefOid: "a" }))), /#9/);
  assert.match(await twinsNow("7", "a", asks("b", pair())), /changed/);
  // Every page is read, and a list that changes its length on the way counts as incomplete.
  const two = (second) => { const at = []; return [at, async (q) => { at.push(q.match(/after: (\S+),/)[1]); return { pullRequests: at.length === 1 ? { totalCount: 2, nodes: [{ number: 7, headRefOid: "a" }], pageInfo: { hasNextPage: true, endCursor: "x" } } : second } }]; };
  const [after, paged] = two({ totalCount: 2, nodes: [{ number: 9, headRefOid: "a" }], pageInfo: {} });
  assert.deepEqual(await openHeads(paged), { totalCount: 2, nodes: [{ number: 7, headRefOid: "a" }, { number: 9, headRefOid: "a" }] }); assert.deepEqual(after, ["null", '"x"']);
  assert.match(twinsOf(await openHeads(two({ totalCount: 3, nodes: [{ number: 9, headRefOid: "b" }], pageInfo: {} })[1]), 7, "a"), /didn't list/);
  // The list must name each pull request once, and this one at exactly the commit that lands.
  const heads = (...nodes) => ({ totalCount: nodes.length, nodes: nodes.map(([number, headRefOid]) => ({ number, headRefOid })) });
  assert.equal(twinsOf(heads([7, "a"], [9, "b"]), 7, "a"), null);
  assert.match(twinsOf(heads([7, "a"], [7, "a"]), 7, "a"), /didn't list/);
  assert.match(twinsOf(heads([7, "a"], [9, "b"], [9, "b"]), 7, "a"), /didn't list/);
  assert.match(twinsOf(heads([7, "c"], [9, "b"]), 7, "a"), /just changed/);
  assert.match(twinsOf(heads([9, "b"]), 7, "a"), /didn't list/);
  assert.match(twinsOf({ ...heads([7, "a"]), totalCount: 2 }, 7, "a"), /didn't list/);
  // An incomplete list is read once more, and only once.
  let reads = 0; const flaky = (...lists) => async () => lists[Math.min(reads++, lists.length - 1)];
  assert.equal(await twinsFor(7, "a", null, flaky(heads([9, "b"]), heads([7, "a"]))), null); assert.equal(reads, 2);
  reads = 0; assert.match(await twinsFor(7, "a", null, flaky(heads([9, "b"]))), /didn't list/); assert.equal(reads, 2);
  reads = 0; assert.match(await twinsFor(7, "a", null, flaky(heads([7, "a"], [9, "a"]))), /#9/); assert.equal(reads, 1);
});
test("who may clear comes from the exact main that is named, never from what is checked out", async () => {
  const at = mkdtempSync(join(tmpdir(), "mergers-")), git = (...a) => execFileSync("git", a, { cwd: at, encoding: "utf8" }).trim();
  try {
    git("init", "-q", "-b", "main"); mkdirSync(join(at, "docs"));
    const save = (text) => { writeFileSync(join(at, "docs/reviewing.md"), text); git("add", "."); git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "x"); return git("rev-parse", "HEAD"); };
    const old = save(PAGE); save(PAGE.replace("(`bo`)", "(`mal`)"));
    assert.deepEqual([...(await mergers(old, at)).keys()], ["ann", "ben-b", "bo"]);
    assert.ok((await mergers("HEAD", at)).has("mal"));
    for (const none of [undefined, null, ""]) assert.equal((await mergers(none, at)).size, 0);
    assert.match(await says(cleared(), { table: null }), /it changes site/);
  } finally { rmSync(at, { recursive: true, force: true }); }
});
test("a mark never counts for one that takes a change back, and a cleared one never gets the take-back's leave to delete", async () => {
  for (const more of [{ headRefName: "take-back/9" }, { body: '<!-- take-back {"of":9} -->' }]) { const r = await reads(cleared(), more); assert.equal(r.cleared, undefined); assert.notEqual(r.why, null); }
  const pull = { number: 7, sha: "a" }, gone = [{ path: "a.json", mode: "000000" }], tool = [{ path: "a.json", mode: "100755" }];
  assert.match(await still(pull, tool, async () => ({ files: ["a.json"], sha: "a", why: null, back: true }), true), /isn't among its files/);
  assert.equal(await still(pull, gone, async () => ({ files: ["a.json"], sha: "a", why: null, cleared: true })), null);
});
test("a later mark takes it back, also for a small change", async () => {
  for (const state of ["FAILURE", "ERROR", "PENDING", undefined]) for (const path of ["site/x.mjs", "places/pl/krakow/buildings/w1.json"]) assert.match(await says(cleared({ state }), { files: list({ path, changeType: "ADDED" }) }), /took it off/);
});
test("a cleared one still needs everything else", async () => {
  assert.match(await says(cleared(), { labels: list({ name: "hold" }) }), /hold/);
  assert.match(await says(cleared(), { isDraft: true }), /draft/);
  assert.match(await says(cleared(), { state: "CLOSED" }), /open/);
  assert.match(await says(cleared(), { mergeable: "CONFLICTING" }), /cleanly/);
  assert.match(await says(cleared(), { checks: checkRuns.slice(1) }), /hasn't passed/);
  assert.match(await says(cleared(), { comments: { totalCount: 101, nodes: [] } }), /too many/);
});
test("whoever speaks up after the clearing stops it", async () => {
  const comment = (login, authorAssociation, createdAt) => ({ comments: list({ author: { login }, authorAssociation, createdAt }) }), review = (login, authorAssociation, state, submittedAt) => ({ reviews: list({ author: { login }, authorAssociation, state, submittedAt }) });
  assert.match(await says(cleared(), comment("ben", "COLLABORATOR", day(21))), /ben said something/);
  for (const edited of [day(21), "soon"]) assert.match(await says(cleared(), { comments: list({ author: { login: "ben" }, authorAssociation: "MEMBER", createdAt: day(19), lastEditedAt: edited }) }), /ben said something/);
  assert.match(await says(cleared(), { reviews: list({ author: { login: "ben" }, authorAssociation: "MEMBER", state: "COMMENTED", submittedAt: day(19), lastEditedAt: day(22) }) }), /ben said something/);
  assert.match(await says(cleared(), { comments: list({ author: { login: "ben" }, authorAssociation: "MEMBER", createdAt: null, lastEditedAt: null }) }), /ben said something/);
  assert.equal(await says(cleared(), { comments: list({ author: { login: "ben" }, authorAssociation: "MEMBER", createdAt: day(19), lastEditedAt: day(19) }) }), null);
  for (const more of [comment("ben", "COLLABORATOR", day(19)), comment("cat", "NONE", day(21)), comment("github-actions", "COLLABORATOR", day(21))]) assert.equal(await says(cleared(), more), null);
  assert.match(await says(cleared(), review("dan", "NONE", "COMMENTED", day(21))), /dan said something/);
  assert.match(await says(cleared(), review("ben", "MEMBER", "CHANGES_REQUESTED", day(18))), /ben asked for changes/);
  for (const more of [review("bo", "MEMBER", "CHANGES_REQUESTED", day(18)), review("ben", "MEMBER", "COMMENTED", day(18))]) assert.equal(await says(cleared(), more), null);
});
test("clearing decides only where Claude read it all and wasn't sure before it, never a no, a failed review or none", async () => {
  const unsure = "Claude isn't sure, so a person decides";
  assert.equal(await says(cleared(), { says: claude("PENDING", unsure) }), null);
  assert.match(await says(cleared(), { says: claude("PENDING", unsure, day(21)) }), /hasn't passed it/);
  assert.match(await says(cleared(), { says: claude("PENDING", "Claude is reading it") }), /hasn't passed it/);
  for (const text of ["Claude couldn't read 2 large files, so a person decides", "Claude couldn't review it, so a person decides", "There is a newer version", unsure]) assert.match(await says(cleared(), { says: claude("ERROR", text) }), /hasn't passed it/);
  assert.match(await says(cleared(), { says: { context: "other" } }), /hasn't passed it/);
  assert.match(await says(cleared(), { says: claude("FAILURE", "Claude found something to change") }), /found something/);
});
test("what the review posts decides the train the same way: a mark overrules only a doubt about files that Claude read", () => {
  const gate = (verdict, unread = []) => { const { state, says } = resultOf({ verdict }, unread); return why({ review: state.toUpperCase(), answer: { text: says, at: day(19) }, cleared: { login: "bo", at: Date.parse(day(20)) } }); };
  assert.equal(gate("unsure"), null);
  for (const [verdict, unread] of [["unsure", ["a.mjs"]], ["pass", ["a.mjs"]], ["stop", []], ["stop", ["a.mjs"]]]) assert.notEqual(gate(verdict, unread), null, `${verdict} ${unread}`);
});
test("two mistakes stop everything", () => {
  assert.equal(stopped([["taken-back"], [], ["merged-by-itself", "taken-back"]]), true);
  assert.equal(stopped([["taken-back"], ...Array(9).fill([]), ["taken-back"]]), false);
});
test("people are thanked once, and not for what was taken back", () => {
  const p = (number, more = {}) => ({ number, author: { login: "ann" }, mergeCommit: { oid: `c${number}` }, labels: { nodes: [{ name: "merged-by-itself" }] }, comments: { nodes: [] }, ...more }), by = (login, body) => ({ comments: { nodes: [{ author: { login }, body }] } }), link = "https://opencities.dev/contributors/ann/";
  const list = [p(1), p(2), p(3, by("will", `Yours: ${link}3`)), p(4, by("github-actions", `Yours: ${link}4`)), p(5, by("ann", `Is it ${link}5?`)), p(6, { labels: { nodes: [{ name: "taken-back" }] } }), p(7, { author: null }), p(8, { author: { login: "william-wei-zhu" } }), p(9, { author: { __typename: "Bot", login: "take-back" } })];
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
    const none = await joinMain(here, [{ number: 1, sha: first, title: "x" }, { number: 2, sha: clash, title: "x" }], () => null);
    assert.deepEqual([none.merged.size, none.out.get(1), none.out.get(2)], [0, "it has just changed", "it doesn't join main cleanly"]);
    // The same with a git that speaks French.
    const path = process.env.PATH, french = join(at, "french"); mkdirSync(french);
    writeFileSync(join(french, "git"), `#!/bin/sh\nPATH="${path}"\ngit "$@" > "$0.out"; code=$?\nsed "s/^CONFLICT/CONFLIT/" "$0.out"; exit $code\n`, { mode: 0o755 });
    process.env.PATH = `${french}:${path}`;
    try { assert.equal((await joinMain(here, [{ number: 2, sha: clash, title: "x" }], () => null)).out.get(2), "it doesn't join main cleanly"); } finally { process.env.PATH = path; }
    assert.equal(git(far, "rev-parse", "main"), newer);
    writeFileSync(join(far, "hooks/post-receive"), "#!/bin/sh\necho push >> pushes\n", { mode: 0o755 });
    const held = await joinMain(here, [{ number: 1, sha: pull, title: "x" }], () => "Claude hasn't passed it");
    assert.deepEqual([held.merged.size, held.out.get(1)], [0, "Claude hasn't passed it"]);
    // A pull request that takes a change back lands only with a train, which asks first whether main still needs it.
    const back = await joinMain(here, [{ number: 1, sha: pull, title: "Take back #9", back: true }], () => null);
    assert.deepEqual([back.merged.size, back.out.get(1)], [0, "it takes a change back, and only a merge train lands that"]);
    const { merged, out } = await joinMain(here, [{ number: 1, sha: pull, title: "Add b" }, { number: 2, sha: clash, title: "x" }, { number: 3, sha: third, title: "Add c" }], () => null);
    assert.deepEqual([[...merged.keys()], [...out.keys()]], [[1, 3], [2]]);
    assert.equal(git(far, "rev-parse", "main"), merged.get(3));
    assert.equal(git(far, "log", "-1", "--format=%P|%s", "main"), `${merged.get(1)} ${third}|Merge pull request #3: Add c`);
    assert.equal(git(far, "log", "-1", "--format=%P|%s", merged.get(1)), `${newer} ${pull}|Merge pull request #1: Add b`);
    assert.equal(["a", "b", "c"].map((f) => git(far, "show", `main:${f}`)).join(""), "425");
    assert.equal(readFileSync(join(far, "pushes"), "utf8"), "push\n");
    const say = (labels) => (list) => list.map((n) => ({ number: n, state: "MERGED", mergedAt: new Date().toISOString(), mergeCommit: { oid: merged.get(n) }, labels: { nodes: (labels[n] ?? []).map((name) => ({ name })) } }));
    // Main itself says which were the last, so nobody needs the label "merged-by-itself" to be counted.
    assert.equal(await broken(here, say({ 1: ["taken-back"] })), false);
    assert.match(await broken(here, say({ 1: ["taken-back"], 3: ["taken-back"] })), /^Stopped/);
    await assert.rejects(broken(here, () => [null, null]), /didn't say/);
    // Someone who merges main into a branch and pushes that swaps the parents, and a commit that only looks like a landing doesn't count.
    const both = say({ 1: ["taken-back"], 3: ["taken-back"] });
    git(here, "checkout", "-q", "-B", "main", third); git(here, "merge", "-q", "--no-edit", merged.get(3));
    git(here, "-c", "user.name=github-actions[bot]", "commit", "-q", "--allow-empty", "-m", "Merge pull request #1: again"); git(here, "push", "-q", "origin", "main");
    assert.deepEqual((await landed(here, "", { read: both })).map((p) => p.number), [3, 1]);
    assert.match(await broken(here, both), /^Stopped/);
    // A number that no pull request has never stops it.
    git(here, "-c", "user.name=github-actions[bot]", "commit", "-q", "--allow-empty", "-m", "Merge pull request #99999999 from a/b"); git(here, "push", "-q", "origin", "main");
    assert.deepEqual((await landed(here, "", { read: (list) => list.map((n) => (n === 99999999 ? { number: n, state: "MISSING" } : both([n])[0])) })).map((p) => p.number), [3, 1]);
    // GitHub's time of the merge counts, and one it hasn't recorded yet stops everything.
    const left = (now, every = 60) => minutesLeft(here, now, every, say({})), soon = await left();
    assert.ok(soon >= 59 && soon <= 60); assert.equal(await left(undefined, 0), 0);
    await assert.rejects(broken(here, (list) => say({})(list).map((p) => (p.number === 3 ? { ...p, state: "OPEN", mergeCommit: null } : p))), /hasn't recorded/);
    assert.equal(await left(Date.now() + 61 * 60_000), 0);
  } finally { rmSync(at, { recursive: true, force: true }); }
});

test("checks count only when they ran for this very pull request", async () => {
  const pr = { number: 1, createdAt: "2026-12-28T10:00:00Z", headRefOid: "a", headRefName: "b", headRepository: { nameWithOwner: "ann/opencities" }, timelineItems: { totalCount: 4, filteredCount: 0 } }, r = { created_at: "2026-12-28T10:00:05Z", head_sha: "a", head_branch: "b", head_repository: { full_name: "ann/opencities" }, status: "completed", conclusion: "success" };
  const use = (more) => ({ number: 1, headRefOid: "a", updatedAt: "2026-12-28T10:00:00Z", baseRefName: "main", headRepository: { nameWithOwner: "ann/opencities" }, timelineItems: { filteredCount: 0 }, ...more });
  const says = (runs, total = runs.length, from = pr, uses = [use()], count = uses.length) => ownRuns(from, async () => ({ total_count: total, workflow_runs: runs }), async () => ({ totalCount: count, nodes: uses }));
  assert.equal(await says([r]), null);
  for (const runs of [[], [{ ...r, head_branch: "c" }], [{ ...r, head_repository: { full_name: "bob/opencities" } }], [{ ...r, head_repository: null }], [r, { ...r, status: "in_progress", conclusion: null }], [r, { ...r, conclusion: "failure" }]]) assert.match(await says(runs), /own checks/);
  assert.match(await says([r], 101), /too many/);
  assert.match(await says([r], 1, { ...pr, headRepository: null }), /own checks/);
  // Against another branch the checks compare it with other files.
  for (const other of [use({ baseRefName: "next" }), use({ timelineItems: { filteredCount: 1 } }), use({ timelineItems: undefined })]) assert.match(await says([r], 1, pr, [use(), other]), /also meant for another/);
  // A closed one with the same version may have had its checks in the same second.
  assert.match(await says([r], 1, pr, [use(), use({ number: 2 })]), /had this version too/);
  assert.equal(await says([r], 1, pr, [use(), use({ number: 2, headRefOid: "z" })]), null);
  const old = { baseRefName: "next", updatedAt: "2026-12-28T09:59:59Z" };
  for (const other of [use(old), use({ baseRefName: "next", headRepository: { nameWithOwner: "bob/opencities" } })]) assert.equal(await says([r], 1, pr, [use(), other]), null);
  assert.equal(await says([r], 1, pr, [use(), use(old)], 300), null);
  for (const [uses, count] of [[[], 0], [[use()], 2]]) assert.match(await says([r], 1, pr, uses, count), /doesn't say/);
  assert.match(await says([{ ...r, created_at: "2026-12-28T09:59:59Z" }]), /before it was opened/);
  for (const timelineItems of [{ filteredCount: 1 }, { totalCount: 0 }, undefined]) assert.match(await says([r], 1, { ...pr, timelineItems }), /another branch before/);
});
test("Claude's yes counts only for this pull request, and when no other review overlapped", async () => {
  const s = (state, minute, more) => ({ context: "claude-review", state, description: state === "pending" ? "Claude is reading it" : "x", creator: { login: "github-actions[bot]", id: 41898282 }, target_url: "https://github.com/william-wei-zhu/opencities/pull/7#review-b", created_at: new Date(minute * 60_000).toISOString(), ...more });
  const says = (...list) => ownReview({ number: 7, headRefOid: "a" }, async () => list), yes = s("success", 60), start = s("pending", 58);
  assert.equal(await says(yes, start), null);
  assert.equal(await says({ ...yes, context: "Vercel", state: "failure" }, yes, start, s("failure", 40), s("pending", 38)), null);
  assert.equal(await says(yes, start, s("pending", 20)), null, "one that stopped long ago");
  for (const list of [[yes, start, s("pending", 57)], [yes, s("failure", 59), start], [yes]]) assert.match(await says(...list), /overlapped/);
  assert.match(await says(yes, { ...start, target_url: start.target_url.replace("-b", "-c") }), /overlapped/, "a late yes of an older review");
  for (const target_url of [null, "https://github.com/william-wei-zhu/opencities/pull/7", "https://github.com/william-wei-zhu/opencities/pull/8#review-b", "https://github.com/william-wei-zhu/opencities/pull/70#review-b"]) assert.match(await says({ ...yes, target_url }, start), /about this pull request/);
  for (const list of [[], [start, yes], [{ ...yes, creator: { login: "ann" } }, start], [{ ...yes, creator: { login: "github-actions[bot]", id: 1 } }, start]]) assert.match(await says(...list), /hasn't passed/);
});
test("no answer about one pull request doesn't stop the others", async () => assert.deepEqual(await readOne(7, async () => { throw new Error("busy"); }), { number: 7, why: "GitHub couldn't say enough about it: busy" }));
test("a pull request that takes a change back lands by itself only as the job made it, and while nothing on main may build on that change", async () => {
  const home = mkdtempSync(join(tmpdir(), "auto-merge-")), main = join(home, "main"), here = join(home, "here");
  const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const save = (file, text) => { mkdirSync(join(main, file, ".."), { recursive: true }); writeFileSync(join(main, file), text); git(main, "add", "."); git(main, "commit", "-q", "-m", file); return git(main, "rev-parse", "HEAD"); };
  try {
    mkdirSync(main); git(main, "init", "-q", "-b", "main");
    // Quincy's map is 12 km from Boston's. The change made Boston's smaller, so taking it back makes the two overlap again.
    save("places/us/boston/place.json", JSON.stringify({ center: [42.36, -71.06], reach: 12000 })); save("places/us/quincy/place.json", JSON.stringify({ center: [42.25, -71.0], reach: 3000 }));
    save("places/fr/paris/place.json", JSON.stringify({ center: [48.86, 2.35], reach: 6000 }));
    const sha = save("places/us/boston/place.json", JSON.stringify({ center: [42.36, -71.06], reach: 3000 }));
    git(main, "checkout", "-q", "-b", "take-back/7"); git(main, "revert", "--no-edit", sha); const head = git(main, "rev-parse", "HEAD"); git(main, "checkout", "-q", "main");
    execFileSync("git", ["clone", "-q", main, here]);
    const pr = (more) => ({ headRefName: "take-back/7", headRefOid: head, lastEditedAt: null, commits: { totalCount: 1 }, body: `<!-- take-back ${JSON.stringify({ of: 7, sha, head })} -->\nText`, ...more });
    assert.equal(await backWhy({ headRefName: "fix", body: "Other" }, here), null);
    for (const more of [{ lastEditedAt: "2026-12-28T10:00:00Z" }, { commits: { totalCount: 2 } }, { headRefOid: "c".repeat(40) }, { body: "Text" }, { headRefName: "take-back/7/x" }]) assert.match(await backWhy(pr(more), here), /changed after the job made it/, JSON.stringify(more));
    // The note and GitHub agree on a head that the branch no longer has.
    const other = "c".repeat(40);
    assert.match(await backWhy(pr({ headRefOid: other, body: `<!-- take-back ${JSON.stringify({ of: 7, sha, head: other })} -->` }), here), /changed after the job made it/);
    assert.equal(await backWhy(pr(), here), null);
    save("places/fr/paris/scene.json", "{}");
    assert.equal(await backWhy(pr(), here), null);
    // Main has moved on since the job looked: Quincy is apart from Boston on main, but not once Boston's larger map is back.
    save("places/us/quincy/scene.json", "{}");
    assert.match(await backWhy(pr(), here), /may build on it/);
  } finally { rmSync(home, { recursive: true, force: true }); }
});
test("only a number that doesn't exist is left out of an answer, never an error", () => {
  const gone = { type: "NOT_FOUND", path: ["repository", "p9"] }, say = (errors, repository = { p1: { number: 1 }, p9: null }) => onlyMissing(JSON.stringify({ data: { repository }, errors }));
  assert.deepEqual(say([gone]), { repository: { p1: { number: 1 }, p9: null } });
  assert.deepEqual([say([]), say(undefined), say([gone, { type: "RATE_LIMITED" }]), say([{ ...gone, path: ["repository"] }]), say([gone], null), say([gone], { p9: { number: 9 } }), onlyMissing("<html>")], Array(7).fill(null));
});
