import assert from "node:assert/strict";
import test from "node:test";
import { alone, ask, decide } from "../src/lib/ask.ts";
import { aged, BATCH, batchOf, closedSince, doesOf, doneGo, isSent, LATEST, saidOf, SPARE, submit, undo, undoOf, withoutGo } from "../src/lib/decide.ts";
import { leave } from "../src/lib/one.ts";
import { release, releaseOf } from "../src/lib/decide.ts";
import { lastHold } from "../src/lib/queue.ts";
import { recordOf } from "../src/lib/decisions.ts";
import { clearedBy, mergersOf, objection } from "../scripts/auto-merge.mjs";
import { answers, keptOf, MARKER, restore } from "../src/lib/decisions.ts";

const PR = "https://github.com/william-wei-zhu/opencities/pull", MAIN = "d".repeat(40), START = Date.parse("2026-12-30T10:00:00Z");
const GUIDE = "## Who can merge\n\n| Who | What |\n| --- | --- |\n| **Andy** (`andyszy`), **William** (`william-wei-zhu`) | Everything |\n| **Mia** (`mia`) | Cities and parks |\n\n## Next\n", PEOPLE = mergersOf(GUIDE);
const headOf = (n) => String(n).padStart(40, "a"), all = (nodes) => ({ totalCount: nodes.length, nodes }), iso = (at) => new Date(at).toISOString();
const checks = (result = "SUCCESS") => ["places", "tests", "build"].map((name) => ({ __typename: "CheckRun", name, status: "COMPLETED", conclusion: result, completedAt: iso(START - 9e6), checkSuite: { app: { slug: "github-actions" }, workflowRun: { workflow: { name: "Check" } } } }));
const claude = (n, state, description) => ({ __typename: "StatusContext", context: "claude-review", state, description, targetUrl: `${PR}/${n}#review-r1`, createdAt: iso(START - 8e6), creator: { __typename: "Bot", login: "github-actions" } });

/** A GitHub with these pull requests. It answers every question with all that it has, carries out what is written, and its clock goes on by itself. */
function hub(pulls, { me = "andyszy", main = [MAIN], before = () => {}, refuse = () => 0 } = {}) {
  const at = { now: START + 60_000 }, wrote = [], state = new Map(pulls.map((p) => [p.number, { state: "OPEN", author: "ana", files: ["site/src/lib/a.ts"], labels: [], released: [], comments: [], reviews: [], assigned: [], checks: checks(), claude: ["SUCCESS", "Nothing found"], mark: null, head: headOf(p.number), body: "", branch: "work", mergeable: "MERGEABLE", ...p }]));
  const word = (login, more) => ({ author: { __typename: "User", login }, editor: null, authorAssociation: PEOPLE.has(login) ? "MEMBER" : "NONE", lastEditedAt: null, ...more });
  const say = (n, login, body) => { const at0 = iso(at.now), c = word(login, { id: `c${wrote.length}`, body, url: `${PR}/${n}#issuecomment-${wrote.length}`, createdAt: at0, updatedAt: at0 }); state.get(n).comments.push(c); return c; };
  const shape = (s) => {
    const c = claude(s.number, ...s.claude), status = { mark: s.mark, claude: c, context: s.mark };
    return { number: s.number, headRefOid: s.head, isDraft: !!s.draft, mergeable: s.mergeable, author: { login: s.author }, labels: all(s.labels.map((name) => ({ name }))), assignees: all(s.assigned.map((login) => ({ login }))), reviewRequests: all([]), reviews: all(s.reviews), comments: all(s.comments),
      commits: { nodes: [{ commit: { committedDate: iso(START - 1e7), status, statusCheckRollup: { contexts: { nodes: [...s.checks, c] } } } }] }, state: s.state, baseRefName: s.base ?? "main", headRefName: s.branch, body: s.body, tags: all(s.labels.map((name) => ({ name }))), said: { ...all(s.comments), ...s.said }, judged: { ...all(s.reviews), ...s.judged }, released: all(s.released), shut: { nodes: s.shut ? [{ actor: { login: s.shut } }] : [] },
      holds: s.holds, changed: s.changed ?? all(s.files.map((path) => ({ path, changeType: "MODIFIED" }))), newest: { nodes: [{ commit: { oid: s.head, status, statusCheckRollup: { contexts: { totalCount: 4 } } } }] } };
  };
  /** A mark on a commit, as a train and this page write it. The commit keeps all of them. */
  const history = [], put = (sha, body, login, from = at.now) => { const m = { context: body.context ?? "train", state: body.state, description: body.description, createdAt: iso(from), creator: { __typename: "User", login } }; history.unshift({ sha, context: m.context, state: m.state, created_at: m.createdAt, creator: { login } }); for (const p of state.values()) if (p.head === sha) p.mark = { ...m, state: m.state.toUpperCase(), targetUrl: body.target_url }; };
  let looks = 0;
  const tools = {
    me, id: 7, now: () => at.now, wait: async (ms) => { at.now += ms; },
    files: async (n, page) => state.get(n).files.slice((page - 1) * 100, page * 100).map((f) => (typeof f === "string" ? { filename: f } : { filename: f.to, previous_filename: f.from })),
    ask: async (query) => {
      at.now += 300;
      if (query.includes("pageInfo")) { const nodes = [...state.values()].filter((s) => s.state === "OPEN").map((s) => ({ number: s.number, headRefOid: s.head })); return { repository: { pullRequests: { ...all(nodes), pageInfo: { hasNextPage: false } } } }; }
      before(++looks, state, { say, at, put });
      return { repository: { main: { target: { history: { nodes: main.map((oid) => ({ oid })) } } }, page: { text: GUIDE }, land: { entries: [{ name: "README.md", object: {} }, { name: "us", object: { entries: [{ name: "boston" }, { name: "bath" }] } }] }, ...Object.fromEntries([...query.matchAll(/p(\d+): pullRequest/g)].map(([, n]) => [`p${n}`, state.has(+n) ? shape(structuredClone(state.get(+n))) : null])) }, user: { databaseId: 7 } };
    },
    marks: async (sha, page = 1) => history.filter((m) => m.sha === sha).slice((page - 1) * 100, page * 100),
    write: async (method, path, body) => {
      const no = refuse(method, path, body, { put, at });
      if (no && no !== "lost") return { ok: false, status: no };
      wrote.push(`${method} ${path} ${body.body ?? body.state}`);
      const n = +/(?:issues|pulls)\/(\d+)/.exec(path)?.[1], s = state.get(n);
      let url;
      if (method === "DELETE" && path.endsWith("/labels/hold")) {
        s.labels = s.labels.filter((l) => l !== "hold");
        s.holds.nodes.push({ __typename: "UnlabeledEvent", id: "off", label: { name: "hold" }, createdAt: iso(at.now), actor: { login: me } });
      } else if (path.endsWith("/comments")) url = say(n, me, body.body).url;
      else if (path.endsWith("/reviews")) { url = `${PR}/${n}#pullrequestreview-1`; s.reviews.push(word(me, { state: "CHANGES_REQUESTED", body: body.body, url, submittedAt: iso(at.now), commit: { oid: body.commit_id } })); }
      else if (path.startsWith("statuses/")) put(path.slice(9), body, me);
      else { s.state = body.state.toUpperCase(); if (s.state === "CLOSED") s.shut = me; }
      if (no === "lost") throw new Error("timeout");
      return { ok: true, status: 201, url };
    },
  };
  /** What a train would say about a mark on this pull request now. */
  const train = (n) => { const s = state.get(n), by = clearedBy(s.mark, { number: n, author: s.author, files: s.files }, PEOPLE); return by ? objection({ author: s.author, comments: s.comments, reviews: s.reviews, released: all(s.released) }, by) ?? "takes it" : "no mark"; };
  return { tools, state, wrote, at, train, put, say };
}
const said = (number, choice = "Go", more = {}) => ({ number, sha: headOf(number), head: headOf(number), read: iso(START), main: MAIN, card: "", choice, note: "", ...more });
async function send(h, decisions, more = {}) {
  const got = [];
  await submit({ dry: false, asked: iso(h.at.now), decisions, ...more }, h.tools, (a) => got.push(a));
  assert.equal(new Set(got.map((a) => a.number)).size, decisions.length, "one answer for each"); assert.equal(got.length, decisions.length);
  return Object.fromEntries(got.map(({ number, ...a }) => [number, a]));
}
const card = (number, more = {}) => ({ author: { __typename: "User", login: "william-wei-zhu" }, editor: null, authorAssociation: "OWNER", lastEditedAt: null, id: "k", url: `${PR}/${number}#issuecomment-9`, createdAt: iso(START - 5e6), updatedAt: iso(START - 5e6), body: `${MARKER}\n**OpenCities decision card** for /dev/queue\n\n\`\`\`json\n${JSON.stringify({ sha: headOf(number), kind: "engine", summary: "Remembers roofs.", evidence: [], risk: "Memory.", recommendation: "Go", options: ["Go", "Not yet", "No"], ...more })}\n\`\`\`\n` });
const cardKey = (number) => `${PR}/${number}#issuecomment-9@${iso(START - 5e6)}`;

const held = () => ({ number: 1, labels: ["hold", "other"], holds: all([{ __typename: "LabeledEvent", id: "event", label: { name: "hold" }, createdAt: iso(START - 5000), actor: { login: "ana" } }]) });
const lift = (h, more = {}, permission = true) => release({ decision: said(1), event: "event", record: "", confirmed: true, approve: false, ...more }, h.tools, async () => permission);
test("a hold belongs to its latest label event and only the applying actor's own note", () => {
  const events = held().holds, hold = lastHold(events);
  const note = { createdAt: iso(START), author: { login: "ana" }, body: "Hold: Verify source\nOwner: @ana\nRelease when: confirmed", url: "url", updatedAt: "date" };
  assert.deepEqual(recordOf(hold, [note]), { event: "event", key: "url@date", reason: "Verify source", owner: "@ana", condition: "confirmed" });
  assert.equal(recordOf(hold, [{ ...note, createdAt: iso(START - 6000) }, { ...note, editor: { login: "other" } }, { ...note, author: { login: "other" } }]), undefined);
  events.nodes.push({ ...events.nodes[0], __typename: "UnlabeledEvent" });
  assert.equal(lastHold(events), null);
});
test("release compares the same 30 comments as the queue, while still checking all assignments", async () => {
  const note = { author: { login: "ana" }, createdAt: iso(START - 1000), lastEditedAt: null, body: "Hold: Verify source", url: "url", updatedAt: iso(START - 1000) };
  const comments = [note, ...Array(30).fill({ ...note, body: "Update" })];
  assert.deepEqual(await lift(hub([{ ...held(), comments }])), { released: true });
  assert.equal((await lift(hub([{ ...held(), comments: comments.slice(0, 30) }]))).blocked.why, "moved");
});
test("only explicit confirmed release removes the one label, with no approval", async () => {
  const h = hub([held()]);
  assert.equal(releaseOf({ release: { decision: said(1), event: "", confirmed: true, approve: false, record: "" } }), null);
  assert.equal((await send(h, [said(1)]))[1].why, "hold");
  assert.deepEqual(await lift(h, { confirmed: false }), { released: false });
  assert.deepEqual(h.wrote, []);
  assert.deepEqual(await lift(h), { released: true });
  assert.deepEqual(h.state.get(1).labels, ["other"]);
  assert.equal(h.wrote.length, 1);
});
test("plain release rechecks comments at confirmation and respects outstanding change requests", async () => {
  const h = hub([held()]);
  assert.deepEqual(await lift(h, { confirmed: false }), { released: false });
  h.say(1, "mia", "Still blocked, don't release.");
  assert.deepEqual(await lift(h), { released: false, blocked: { why: "spoke", who: "mia" } });
  assert.deepEqual(h.wrote, []);
  const asked = hub([{ ...held(), reviews: [{ author: { __typename: "User", login: "mia" }, authorAssociation: "MEMBER", state: "CHANGES_REQUESTED", submittedAt: iso(START - 1000), lastEditedAt: null }] }]);
  assert.deepEqual(await lift(asked), { released: false, blocked: { why: "changes", who: "mia" } });
  assert.deepEqual(asked.wrote, []);
});
test("release refuses stale evidence, permissions, assignments, changed heads and existing clearances", async () => {
  for (const change of [{ head: MAIN }, { holds: all([]) }, { assigned: ["other"] }, { mark: { state: "SUCCESS" } }, { labels: [] }]) {
    const h = hub([held()], { before: (n, s) => { if (n === 2) Object.assign(s.get(1), change); } });
    assert.ok((await lift(h)).blocked);
    assert.deepEqual(h.wrote, []);
  }
  const h = hub([held()]);
  assert.ok((await lift(h, {}, false)).blocked);
  assert.ok((await lift(h, { event: "previous" })).blocked);
  assert.ok((await lift(h, { record: "edited" })).blocked);
  assert.equal((await lift(hub([held()], { me: "mia" }))).blocked.why, "role");
  assert.deepEqual(h.wrote, []);
});
const BUILDING = ["places/us/boston/buildings/w1.json"];
test("release and approve checks Go before deleting, then runs a fresh Go after removal", async () => {
  const approve = { approve: true };
  for (const change of [{ draft: true }, { checks: checks("FAILURE") }, { files: BUILDING, claude: ["FAILURE", "No"] }, { files: [".github/workflows/check.yml"] }]) {
    const h = hub([{ ...held(), ...change }]);
    assert.ok((await lift(h, approve)).blocked);
    assert.deepEqual(h.wrote, []);
  }
  const h = hub([held()]);
  assert.deepEqual(await lift(h, approve), { released: true, approval: { number: 1, ok: "train" } });
  assert.equal(h.train(1), "takes it");
  assert.ok(h.state.get(1).mark.createdAt > h.state.get(1).holds.nodes.at(-1).createdAt);
  const changed = hub([held()], { before: (n, s) => { if (n === 3) s.get(1).head = MAIN; } });
  assert.deepEqual(await lift(changed, approve), { released: true, approval: { number: 1, why: "moved" } });
  assert.equal(changed.wrote.length, 1);
  const lost = hub([held()], { refuse: () => "lost" });
  assert.equal((await lift(lost, approve)).released, null);
  assert.equal(lost.wrote.length, 1);
});

test("a returning hold, a lost permission or refused approval is never reported as a successful Go", async () => {
  const h = hub([held()], { before: (n, s) => {
    if (n === 3) {
      const p = s.get(1);
      p.labels.push("hold");
      p.holds.nodes.push({ ...p.holds.nodes[0], id: "replacement" });
    }
  } });
  assert.deepEqual(await lift(h, { approve: true }), { released: null });
  assert.equal(h.wrote.length, 1);
  const refused = hub([held()], { refuse: (method) => method === "POST" ? 403 : 0 });
  assert.deepEqual(await lift(refused, { approve: true }), { released: true, approval: { number: 1, why: "look" } });
  const dropped = hub([held()]);
  let calls = 0;
  assert.deepEqual(await release({ decision: said(1), event: "event", record: "", confirmed: true, approve: true }, dropped.tools, async () => ++calls === 1), { released: true, blocked: { why: "role" } });
  assert.equal(dropped.wrote.length, 1);
});

test("each choice is carried out on GitHub in the person's own name, and a merge train takes the Go", async () => {
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }, { number: 4 }]);
  const got = await send(h, [said(1), said(2, "Not yet", { note: "Measure it on a phone.\r\nThen again." }), said(3, "No", { note: "We have one." }), said(4, "Go", { note: "Lovely." })]);
  assert.deepEqual([got[1].ok, got[2].ok, got[3].ok, got[4].ok], ["train", "author", "closed", "train"]);
  assert.deepEqual(h.wrote, ["POST pulls/2/reviews Measure it on a phone.\nThen again.", `POST statuses/${headOf(2)} pending`, "POST issues/3/comments We have one.", "PATCH pulls/3 closed", "POST issues/4/comments Lovely.", `POST statuses/${headOf(1)} success`, `POST statuses/${headOf(4)} success`]);
  assert.equal(h.train(1), "takes it"); assert.equal(h.train(4), "takes it", "a note with a Go doesn't hold it back");
  assert.equal(h.state.get(1).mark.description, `#1 cleared by andyszy for the next merge train, on main ${"d".repeat(12)}`);
  assert.match(got[2].url, /pullrequestreview/); assert.equal(h.state.get(2).reviews[0].commit.oid, headOf(2));
});

test("sending the same again writes nothing twice", async () => {
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }]), what = [said(1, "Go", { note: "Lovely." }), said(2, "Not yet", { note: "Measure it." }), said(3, "No", { note: "We have one." })];
  await send(h, what);
  const before = h.wrote.length, got = await send(h, what);
  assert.equal(h.wrote.length, before);
  assert.deepEqual([got[1].ok, got[2].ok, got[3].why], ["train", "author", "closed"]);
  // An answer that got lost halfway: the note is there, the mark isn't.
  h.state.get(1).mark = null;
  assert.equal((await send(h, [what[0]]))[1].ok, "train");
  assert.deepEqual(h.wrote.slice(before), [`POST statuses/${headOf(1)} success`]); assert.equal(h.train(1), "takes it");
});

test("a dry run says what can't be sent, and writes nothing", async () => {
  const cases = {
    moved: { head: "b".repeat(40) }, closed: { state: "CLOSED" }, merged: { state: "MERGED" }, draft: { draft: true }, hold: { labels: ["hold"] }, checks: { checks: checks("FAILURE") }, claude: { files: BUILDING, claude: ["FAILURE", "Found something"] }, waiting: { files: BUILDING, claude: ["PENDING", "Claude is reading it"] },
    github: { files: [".github/workflows/check.yml"] }, assigned: { assigned: ["mia"] }, card: { comments: [card(11)] },
  };
  const list = Object.values(cases).map((c, i) => ({ number: i + 1, ...c, ...(c.comments && { comments: [card(i + 1)] }) }));
  for (let i = 0; i < list.length; i += BATCH) {
    const h = hub(list), got = await send(h, list.slice(i, i + BATCH).map((p) => said(p.number)), { dry: true });
    for (const p of list.slice(i, i + BATCH)) assert.equal(got[p.number].why, Object.keys(cases)[p.number - 1]);
    assert.deepEqual(h.wrote, []);
  }
  const look = hub([{ number: 1, branch: "take-back/7" }, { number: 2, body: "<!-- take-back 7 -->" }, { number: 3, base: "release" }, { number: 4, changed: { totalCount: 101, nodes: [] } }, { number: 5 }]);
  const got = await send(look, [1, 2, 3, 4, 5].map((n) => said(n)), { dry: true });
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => got[n].why ?? got[n].ok), ["look", "look", "look", "look", "ready"]);
  const twins = hub([{ number: 1 }, { number: 2, head: headOf(1) }]);
  assert.deepEqual((await send(twins, [said(1)], { dry: true }))[1], { why: "twin", who: "#2" });
  for (const main of ["e".repeat(40), ""]) assert.equal((await send(hub([{ number: 1 }]), [said(1, "Go", { main })], { dry: true }))[1].why, "old", "a choice beside a main of long ago, or of nobody knows when, has to be made again");
});

test("a city or a building that is assigned to somebody else can be approved, unless they are keeping it", async () => {
  const files = ["places/us/bath/scene.json"], assigned = ["andyszy"], keeping = (login) => [{ id: "k", author: { __typename: "User", login }, editor: null, authorAssociation: "MEMBER", lastEditedAt: null, body: "Keeping this", url: `${PR}/1#issuecomment-1`, createdAt: iso(START - 1e6), updatedAt: iso(START - 1e6) }];
  const mia = async (more) => { const got = (await send(hub([{ number: 1, files, assigned, ...more }], { me: "mia" }), [said(1)], { dry: true }))[1]; return got.why ?? got.ok; };
  assert.equal(await mia({}), "ready");
  assert.equal(await mia({ comments: keeping("andyszy") }), "assigned");
  assert.equal(await mia({ comments: keeping("william-wei-zhu") }), "ready", "only for whom it is assigned to");
  assert.equal(await mia({ files: [...files, "site/src/lib/a.ts"] }), "role", "app-level");
  assert.equal(await mia({ author: "mia" }), "role", "their own");
  assert.equal(await mia({ reviews: [{ author: { __typename: "User", login: "andyszy" }, authorAssociation: "MEMBER", state: "CHANGES_REQUESTED", body: "", submittedAt: iso(START - 1e6), lastEditedAt: null, commit: { oid: headOf(1) } }] }), "changes");
});

test("a choice counts only for the card that was on the page", async () => {
  const h = () => hub([{ number: 1, comments: [card(1)] }]), key = { card: cardKey(1) };
  assert.equal((await send(h(), [said(1)], { dry: true }))[1].why, "card");
  assert.equal((await send(h(), [said(1, "Go", key)], { dry: true }))[1].ok, "ready");
  assert.equal((await send(h(), [said(1, "Go: ship it", key)], { dry: true }))[1].why, "option", "words that the card doesn't offer");
  const older = hub([{ number: 1, head: "b".repeat(40), comments: [card(1)] }]), now = { ...key, head: "b".repeat(40) };
  assert.equal((await send(older, [said(1, "Go", now)], { dry: true }))[1].why, "stale", "a Go needs a card about the newest commit");
  assert.equal((await send(older, [said(1, "Not yet", { ...now, note: "Later." })]))[1].ok, "author", "the others don't");
  assert.equal(older.state.get(1).reviews[0].commit.oid, "b".repeat(40));
  const own = hub([{ number: 1, comments: [card(1, { options: ["Go: leave it off", "Go, but later", "No"], recommendation: "No" })] }]);
  assert.equal((await send(own, [said(1, "Go, but later", key)]))[1].why, "option", "only a person can carry out other words");
  assert.equal((await send(own, [said(1, "Go: leave it off", { ...key, note: "Thanks." })]))[1].ok, "train");
  assert.equal(own.wrote[0], "POST issues/1/comments Go: leave it off\n\nThanks."); 
  assert.deepEqual(["Go", "go", "Not yet: wait", "No", "Nope", "Go, but", "Nothing"].map(doesOf), ["go", "go", "not yet", "no", null, null, null]);
});

test("a Go is enough on its own, whatever its card asks", async () => {
  const h = hub([{ number: 1, comments: [card(1, { questions: ["May it use 4 MB more?"], first: "Land #2 before it." })] }]);
  assert.equal((await send(h, [said(1, "Go", { card: cardKey(1) })]))[1].ok, "train"); assert.equal(h.train(1), "takes it");
});

test("nobody can do more than Who can merge lets them", async () => {
  const place = ["places/us/boston/buildings/w1.json"], pulls = [{ number: 1 }, { number: 2, files: place }, { number: 3, files: place, author: "mia" }];
  const as = async (me) => { const h = hub(pulls, { me }), got = await send(h, [said(1), said(2), said(3)]); return [1, 2, 3].map((n) => got[n].why ?? got[n].ok); };
  assert.deepEqual(await as("mia"), ["role", "train", "role"]);
  assert.deepEqual(await as("andyszy"), ["train", "train", "train"]);
  assert.deepEqual(await as("mallory"), ["role", "role", "role"]);
  // A place with its own scripts, and one that brings another place's, a file of the engine or a workflow.
  const own = [...place, "packages/opencities/src/builder/cities/us-boston.mjs", "site/scripts/art/boston-ships.mjs"], mia = hub([own, [...own, "site/scripts/art/bath.mjs"], [...own, "packages/opencities/src/engine/x.ts"], [...own, ".github/x.yml"]].map((files, i) => ({ number: i + 1, files })).concat({ number: 5, files: own, author: "mia" }, { number: 6, files: own, changed: { totalCount: 200, nodes: own.map((path) => ({ path, changeType: "MODIFIED" })) } }), { me: "mia" });
  const got = await send(mia, [1, 2, 3, 4, 5, 6].map((n) => said(n)));
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => got[n].why ?? got[n].ok), ["train", "role", "role", "role", "role", "look"]);
  const h = hub([{ number: 1 }], { me: "mallory" });
  await send(h, [said(1, "No", { note: "x" })]); assert.deepEqual(h.wrote, []);
});

test("Not yet and No need a note, and nobody asks themselves for changes", async () => {
  const h = hub([{ number: 1, author: "andyszy" }, { number: 2 }, { number: 3 }]);
  assert.deepEqual(await send(h, [said(3, "Not yet"), said(2, "No", { note: "  " })]), { 3: { why: "note" }, 2: { why: "note" } });
  assert.equal((await send(h, [said(1, "Not yet", { note: "Later." })]))[1].ok, "author");
  assert.deepEqual(h.wrote, ["POST issues/1/comments Later.", `POST statuses/${headOf(1)} pending`]);
  assert.equal(h.state.get(1).mark.description, "#1 not yet, says andyszy", "no train takes that commit, also when it is a small change of one's own");
  h.at.now += 5000;
  assert.equal((await send(h, [said(1)]))[1].ok, "train", "a later Go of the same person counts"); assert.equal(h.train(1), "takes it");
});

test("when Claude isn't sure, a Go says so in a comment first, as a train asks for", async () => {
  const h = hub([{ number: 1, claude: ["PENDING", "Claude isn't sure, so a person decides"] }, { number: 2, claude: ["PENDING", "Claude isn't sure, so a person decides"] }]);
  const got = await send(h, [said(1), said(2, "Go", { note: "The sizes are fine." })]);
  assert.deepEqual([got[1].ok, got[2].ok], ["train", "train"]);
  assert.equal(h.wrote[0], `POST issues/1/comments Clearing ${headOf(1)}: andyszy decided it on the approvals queue, https://opencities.dev/dev/approvals-queue.`);
  assert.equal(h.wrote[1], `POST issues/2/comments Clearing ${headOf(2)}: The sizes are fine.`);
  assert.equal(h.train(1), "takes it");
});

test("what somebody else says stops a Go, however late it comes", async () => {
  // One Go is looked at when it comes in, before all marks, right before its own mark, and once more after it.
  const stop = (n) => hub([{ number: 1 }], { before: (look, _, { say }) => { if (look === n) say(1, "william-wei-zhu", "Wait, I found something."); } });
  for (const look of [1, 2, 3]) { const h = stop(look); assert.deepEqual((await send(h, [said(1)]))[1], { why: "spoke", who: "william-wei-zhu" }); assert.deepEqual(h.wrote, []); }
  const late = stop(4);
  assert.equal((await send(late, [said(1)]))[1].why, "spoke", "between the last look and the mark");
  assert.deepEqual(late.wrote.map((w) => w.split(" ").at(-1)), ["success", "failure"]); assert.equal(late.train(1), "no mark", "so the mark is taken off again");
  const asked = hub([{ number: 1, reviews: [{ author: { __typename: "User", login: "mia" }, authorAssociation: "MEMBER", state: "CHANGES_REQUESTED", submittedAt: iso(START - 9e6), lastEditedAt: null, body: "", url: "", commit: null }] }]);
  assert.deepEqual((await send(asked, [said(1)]))[1], { why: "changes", who: "mia" }, "an older no still stands");
  const pushed = hub([{ number: 1 }], { before: (look, state) => { if (look === 4) state.get(1).head = "b".repeat(40); } });
  assert.equal((await send(pushed, [said(1)]))[1].why, "moved");
});

test("one that fails leaves the others alone", async () => {
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }], { refuse: (_, path) => (path.includes(headOf(1)) ? 403 : path.startsWith("pulls/2") ? 500 : 0) });
  assert.deepEqual(await send(h, [said(1), said(2, "Not yet", { note: "Later." }), said(3)]), { 1: { why: "look" }, 2: { why: "down" }, 3: { ok: "train" } });
  const out = hub([{ number: 1 }], { refuse: () => 401 });
  assert.equal((await send(out, [said(1)]))[1].why, "signin");
  // GitHub did it, and its answer got lost.
  const lost = hub([{ number: 1 }], { refuse: () => "lost" });
  assert.equal((await send(lost, [said(1)]))[1].ok, "train");
  const away = hub([{ number: 1 }, { number: 2 }]); away.tools.ask = async () => { throw new Error("GitHub answered 502"); };
  assert.deepEqual(await send(away, [said(1), said(2)]), { 1: { why: "down" }, 2: { why: "down" } });
});

test("a mark that can't be checked again is taken off", async () => {
  const h = hub([{ number: 1 }], { before: (look) => { if (look === 4) throw new Error("GitHub answered 502"); } });
  assert.equal((await send(h, [said(1)]))[1].why, "down"); assert.equal(h.train(1), "no mark"); assert.equal(h.wrote.length, 2);
});

test("a mark that can't be taken off again says so, and doesn't say that nothing happened", async () => {
  const late = { before: (look, _, { say }) => { if (look === 4) say(1, "william-wei-zhu", "Stop."); } };
  let tries = 0;
  const h = hub([{ number: 1 }], { ...late, refuse: (_, __, body) => (body.state === "failure" ? (tries++, 502) : 0) });
  assert.deepEqual((await send(h, [said(1)]))[1], { why: "still" }); assert.equal(tries, 3); assert.equal(h.state.get(1).mark.state, "SUCCESS", "which is why the person has to know");
  tries = 0;
  const second = hub([{ number: 1 }], { ...late, refuse: (_, __, body) => (body.state === "failure" && tries++ < 1 ? 502 : 0) });
  assert.equal((await send(second, [said(1)]))[1].why, "spoke", "the second try worked"); assert.equal(second.train(1), "no mark");
});

test("a mark that no train takes any more is written again, and a note is never lost", async () => {
  const [M2, M1] = [MAIN, "e".repeat(40)], main = [M2, M1], go = (more) => said(1, "Go", { main: M1, ...more });
  const h = hub([{ number: 1 }], { main });
  await send(h, [go()]); assert.equal(h.state.get(1).mark.description.slice(-12), "e".repeat(12), "from the main beside which it was chosen, not the newest");
  const n = h.wrote.length;
  await send(h, [go()]); assert.equal(h.wrote.length, n);
  // main went on, and the person looked again.
  await send(h, [go({ main: M2 })]); assert.equal(h.wrote.length, n + 1); assert.equal(h.state.get(1).mark.description.slice(-12), "d".repeat(12));
  await send(h, [go()]); assert.equal(h.wrote.length, n + 1, "an older look doesn't take the place of a newer one");
  const c = { author: { __typename: "User", login: "william-wei-zhu" }, editor: null, authorAssociation: "OWNER", lastEditedAt: null, id: "w", body: "One more thing.", url: `${PR}/1#issuecomment-8`, createdAt: iso(h.at.now + 1000), updatedAt: iso(h.at.now + 1000) };
  h.state.get(1).comments.push(c); h.at.now += 60_000;
  assert.match(h.train(1), /said something/);
  assert.equal((await send(h, [go({ main: M2, read: iso(h.at.now) })]))[1].ok, "train"); assert.equal(h.train(1), "takes it");
  const m = h.wrote.length;
  assert.equal((await send(h, [go({ main: M2, read: iso(h.at.now), note: "Thanks." })]))[1].ok, "train");
  assert.deepEqual(h.wrote.slice(m), ["POST issues/1/comments Thanks.", `POST statuses/${headOf(1)} success`]); assert.equal(h.train(1), "takes it");
});

test("every file counts, also in a long list and under the name that a file had", async () => {
  const lots = Array.from({ length: 150 }, (_, i) => `places/us/boston/buildings/w${i}.json`), long = (files, count = files.length) => ({ files, changed: { totalCount: count, nodes: files.slice(0, 100).map((f) => ({ path: f.to ?? f, changeType: f.to ? "RENAMED" : "MODIFIED" })) } });
  const h = hub([{ number: 1, ...long(lots) }, { number: 2, ...long([...lots.slice(1), "site/src/lib/a.ts"]) }, { number: 3, ...long([{ from: "site/src/lib/a.ts", to: "places/us/boston/a.json" }]) }, { number: 4, ...long(lots, 151) }], { me: "mia" }), got = await send(h, [said(1), said(2), said(3), said(4)], { dry: true });
  assert.deepEqual([1, 2, 3, 4].map((n) => got[n].why ?? got[n].ok), ["ready", "role", "role", "look"]);
});

test("a Go can be taken back while it waits, and a closed one opened again", async () => {
  const h = hub([{ number: 1 }, { number: 2 }]);
  await send(h, [said(1), said(2, "No", { note: "We have one." })]);
  assert.deepEqual(await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools), { number: 1, ok: "back" });
  assert.equal(h.state.get(1).mark.description, "#1 isn't cleared for a merge train any more"); assert.equal(h.train(1), "no mark");
  assert.deepEqual(await undo({ number: 2, sha: headOf(2), what: "open" }, h.tools), { number: 2, ok: "open" }); assert.equal(h.state.get(2).state, "OPEN");
  const n = h.wrote.length;
  await undo({ number: 2, sha: headOf(2), what: "open" }, h.tools);
  assert.equal(h.wrote.length, n, "twice does it once");
  h.state.get(1).state = "MERGED";
  assert.equal((await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools)).why, "merged", "too late");
  assert.equal((await undo({ number: 2, sha: headOf(2), what: "open" }, { ...h.tools, me: "mallory" })).why, "role");
  h.state.get(2).state = "CLOSED"; h.state.get(2).shut = "ana";
  assert.equal((await undo({ number: 2, sha: headOf(2), what: "open" }, h.tools)).why, "look", "only what this person closed"); assert.equal(h.state.get(2).state, "CLOSED");
});

test("what a maintainer said after a choice stops that one, also when the page was read again since", async () => {
  const word = { author: { __typename: "User", login: "william-wei-zhu" }, editor: null, authorAssociation: "OWNER", lastEditedAt: null, id: "w", body: "Wait for me.", createdAt: iso(START - 60_000), updatedAt: iso(START - 60_000) };
  const h = hub([1, 2].map((number) => ({ number, comments: [{ ...word, url: `${PR}/${number}#issuecomment-8` }] })));
  assert.deepEqual(await send(h, [said(1, "Go", { read: iso(START - 120_000) }), said(2)]), { 1: { why: "spoke", who: "william-wei-zhu" }, 2: { ok: "train" } });
});

test("no choice counts for a newer commit, and no Go where GitHub doesn't show every word", async () => {
  const h = hub([{ number: 1, head: headOf(9) }, { number: 2, head: headOf(8) }, { number: 3, said: { totalCount: 101 } }, { number: 4, judged: { totalCount: 101 } }]);
  assert.deepEqual(await send(h, [said(1, "Not yet", { note: "Smaller, please." }), said(2, "No", { note: "We have one." }), said(3), said(4)]), { 1: { why: "moved" }, 2: { why: "moved" }, 3: { why: "look" }, 4: { why: "look" } });
  assert.deepEqual(h.wrote, []);
});

test("somebody else who has the name now can do nothing", async () => {
  const h = hub([{ number: 1 }, { number: 2, state: "CLOSED", shut: "andyszy" }]), other = { ...h, tools: { ...h.tools, id: 8 } };
  assert.deepEqual(await send(other, [said(1)]), { 1: { why: "signin" } });
  assert.deepEqual(await send(other, [said(1, "No", { note: "We have one." })]), { 1: { why: "signin" } });
  assert.equal((await undo({ number: 2, sha: headOf(2), what: "open" }, other.tools)).why, "signin");
  assert.deepEqual(h.wrote, []);
});

test("a choice keeps the main that was on the page when it was made, whatever the page reads later", async () => {
  const OLD = "e".repeat(40), item = { number: 1, head: headOf(1), card: null }, first = { at: iso(START), queue: { tip: OLD } }, later = { at: iso(START + 9e5), queue: { tip: MAIN } };
  const made = keptOf({ sha: headOf(1), card: "", head: headOf(1), choice: "Go", note: "" }, first), noted = keptOf({ ...made, note: "Lovely." }, later), again = restore([item], { 1: noted })[1];
  assert.ok(answers(again, item));
  assert.deepEqual(saidOf(item, again, later.at), said(1, "Go", { main: OLD, note: "Lovely." }));
  const { main, ...before } = noted;
  assert.equal(saidOf(item, restore([item], { 1: before })[1], later.at).main, "", "one that an older page kept has none");
  // Another choice is about what is on the page now, and each goes with its own.
  const next = saidOf({ ...item, number: 2, head: headOf(2) }, keptOf({ sha: headOf(2), card: "", head: headOf(2), choice: "Go", note: "" }, later), later.at), h = hub([{ number: 1 }, { number: 2 }], { main: [MAIN, OLD] });
  await send(h, [saidOf(item, again, later.at), { ...next, read: iso(START) }]);
  assert.deepEqual([1, 2].map((n) => clearedBy(h.state.get(n).mark, { number: n, author: "ana", files: h.state.get(n).files }, PEOPLE).read), [OLD.slice(0, 12), MAIN.slice(0, 12)]);
});

test("a Go that nobody sent for a long time has to be chosen again", () => {
  const item = { number: 1, head: headOf(1), card: null }, now = iso(START), hours = (n) => iso(START - n * 3_600_000);
  const kept = (choice, read) => aged(restore([item], { 1: { sha: headOf(1), card: "", head: headOf(1), choice, note: "Lovely.", ...(read && { read }), main: MAIN } }), now)[1];
  assert.ok(answers(kept("Go", hours(5)), item));
  // One that an older page kept doesn't say when.
  for (const read of [hours(7), undefined]) { const old = kept("Go", read); assert.equal(answers(old, item), false); assert.deepEqual([old.choice, old.note], ["Go", "Lovely."]); }
  for (const choice of ["Not yet", "No", ""]) assert.ok(answers(kept(choice, hours(70)), item), "what lands nothing stays");
});

test("one that somebody closed later doesn't go on waiting", () => {
  for (const ok of ["train", "author"]) { assert.equal(closedSince({ number: 7, ok }, { closed: true }), true); assert.equal(closedSince({ number: 7, ok }, { closed: false }), false); assert.equal(closedSince({ number: 7, ok }), false); }
  // What this person closed can be opened again, and a refusal keeps its reason.
  assert.equal(closedSince({ number: 7, ok: "closed" }, { closed: true }), false);
  assert.equal(closedSince({ number: 7, why: "still" }, { closed: true }), false);
});

test("two tabs never renew a sign-in at the same time", async () => {
  // The lock as a browser has it, one for all tabs. GitHub ends a refresh token as soon as it is used.
  let before = Promise.resolve(), cookie = 1, valid = 1, renewing = 0;
  const locks = { request: (name, work) => { assert.equal(name, "opencities-sign-in"); return (before = before.then(work)); } };
  const post = async () => {
    const sent = cookie;
    assert.equal(++renewing, 1, "one at a time");
    await new Promise((done) => setTimeout(done, 5));
    renewing--;
    if (sent !== valid) return new Response(null, { status: 401 });
    cookie = ++valid;
    return new Response("");
  };
  assert.deepEqual((await Promise.all([ask({}, post, locks), ask({}, post, locks)])).map((r) => r.status), [200, 200]);
  let n = 0;
  assert.equal((await ask({}, async () => new Response(null, { status: n++ ? 200 : 401 }), locks)).status, 200, "one more try when another tab renewed it");
  assert.equal(await ask({}, async () => { throw new Error("offline"); }, locks), null);
});

test("the server takes only what our page sends", () => {
  const good = { dry: false, asked: iso(START), decisions: [said(1)] };
  assert.ok(batchOf(good)); assert.equal(undoOf(good), null);
  assert.ok(batchOf({ ...good, decisions: [said(1, "Go", { settled: ["May it use 4 MB more?"] })] }), "a page from before the ticks went still works");
  for (const bad of [null, [], {}, { ...good, dry: "no" }, { ...good, asked: undefined }, { ...good, asked: "just now" }, { ...good, decisions: [said(1, "Go", { main: "main" })] }, { ...good, decisions: [said(1, "Go", { read: "yesterday" })] }, { ...good, decisions: [] }, { ...good, decisions: Array.from({ length: BATCH + 1 }, (_, i) => said(i + 1)) }, { ...good, decisions: [said(1), said(1)] }, { ...good, decisions: [null] }, { ...good, decisions: [said(1, "Go", { sha: "../../x" })] }, { ...good, decisions: [said(1.5)] }, { ...good, decisions: [said(1, "Go", { note: "x".repeat(4001) })] }]) assert.equal(batchOf(bad), null, JSON.stringify(bad)?.slice(0, 80));
  assert.deepEqual(undoOf({ undo: { number: 1, sha: MAIN, what: "back" } }), { number: 1, sha: MAIN, what: "back" });
  for (const bad of [{ undo: { number: 1, sha: MAIN, what: "merge" } }, { undo: { number: "1/merge", sha: MAIN, what: "open" } }, { undo: { number: 1, sha: "x", what: "back" } }]) assert.equal(undoOf(bad), null);
});

test("a Go that is taken back while it is being sent never lands", async () => {
  const off = (n) => [headOf(n), { state: "failure", description: "off" }, "andyszy"], back = { ok: "back" };
  // The page lost its connection, and the server went on: while it looked first, before its second look, and in the moment before its mark, which then hides the take-back.
  for (const at of [1, 2, 3]) { const h = hub([{ number: 1 }], { before: (look, _, { put }) => { if (look === at) put(...off(1)); } }); assert.deepEqual((await send(h, [said(1)]))[1], back, `look ${at}`); assert.deepEqual(h.wrote, []); }
  let crossed = false;
  const hidden = hub([{ number: 1 }], { refuse: (_, __, body, { put }) => { if (body.state === "success" && !crossed) { crossed = true; put(...off(1)); } return 0; } });
  assert.deepEqual((await send(hidden, [said(1)]))[1], back); assert.equal(hidden.train(1), "no mark");
  // Somebody else's Not yet in that moment counts as well.
  crossed = false;
  const theirs = hub([{ number: 1 }], { refuse: (_, __, body, { put }) => { if (body.state === "success" && !crossed) { crossed = true; put(headOf(1), { state: "pending" }, "mia"); } return 0; } });
  assert.deepEqual((await send(theirs, [said(1)]))[1], { why: "spoke", who: "mia" }); assert.equal(theirs.train(1), "no mark");
  // One from before doesn't stop a new Go of the same person, and nobody writes over somebody else's without having seen it.
  const again = hub([{ number: 1 }, { number: 2 }]);
  again.put(headOf(1), { state: "failure" }, "andyszy", START + 1000); again.put(headOf(2), { state: "failure" }, "mia", START + 1000);
  assert.deepEqual(await send(again, [said(1), said(2)]), { 1: { ok: "train" }, 2: { why: "spoke", who: "mia" } });
  assert.equal((await send(again, [said(2, "Go", { read: iso(again.at.now) })]))[2].ok, "train", "they have seen it now");
  // A train can take a mark at once, so one that comes after the last look is seen before the mark is there.
  const late = hub([{ number: 1 }]), { marks } = late.tools; late.tools.marks = async (sha) => { if (!late.wrote.length) late.put(...off(1)); return marks(sha); };
  assert.deepEqual((await send(late, [said(1)]))[1], back); assert.deepEqual(late.wrote, []);
  // GitHub doesn't list the marks, so nobody can tell, or its answer makes no sense. That stops it before the mark, or takes the mark off again.
  for (const broken of [async () => { throw new Error("GitHub answered 502"); }, async () => [null]]) for (const good of [0, 4]) {
    const h = hub([{ number: 1 }, { number: 2 }]), { marks } = h.tools; let asked = 0;
    h.tools.marks = (sha) => (asked++ < good ? marks(sha) : broken());
    assert.deepEqual(await send(h, [said(1), said(2)]), { 1: { why: "down" }, 2: { why: "down" } }); assert.equal(h.wrote.length, good); assert.equal(h.train(1), "no mark"); assert.equal(h.train(2), "no mark");
  }
});

test("a Submit that had to wait never undoes a Take back that came after its question", async () => {
  const h = hub([{ number: 1 }]); h.put(headOf(1), { state: "failure" }, "andyszy", START + 30_000);
  assert.deepEqual((await send(h, [said(1)], { asked: iso(START + 20_000) }))[1], { ok: "back" }); assert.deepEqual(h.wrote, []);
  assert.equal((await send(h, [said(1)], { asked: iso(START + 40_000) }))[1].ok, "train", "they were asked again since");
  const ahead = hub([{ number: 1 }], { before: (look, _, { put }) => { if (look === 2) put(headOf(1), { state: "failure" }, "andyszy"); } });
  assert.deepEqual((await send(ahead, [said(1)], { asked: iso(START + 9e7) }))[1], { ok: "back" }, "a clock that runs ahead");
  // The page sends the time that the server gave with its answers.
  const bodies = [], post = async (_, { body }) => { bodies.push(JSON.parse(body)); return new Response(null, { status: 503 }); }, locks = { request: (_, work) => work() };
  await decide(null, [said(1)], () => {}, { post, locks }); await decide(START, [said(1)], () => {}, { post, locks });
  assert.deepEqual(bodies.map((b) => [b.dry, b.asked]), [[true, undefined], [false, iso(START)]]); assert.ok(bodies.every(batchOf));
  assert.deepEqual([withoutGo({ choice: "Go: ship it", note: "Lovely." }), withoutGo({ choice: "No", note: "We have one." })], [{ choice: "", note: "Lovely." }, { choice: "No", note: "We have one." }], "the next Submit doesn't send it again either");
});

test("a newer Go doesn't hide that somebody else took it off since the page was read", async () => {
  const h = hub([{ number: 1 }], { main: [MAIN, "e".repeat(40)] }); h.put(headOf(1), { state: "failure" }, "mia", START + 10_000);
  h.put(headOf(1), { state: "success", target_url: `${PR}/1`, description: `#1 cleared by william-wei-zhu for the next merge train, on main ${"e".repeat(12)}` }, "william-wei-zhu", START + 20_000);
  assert.deepEqual((await send(h, [said(1)]))[1], { why: "spoke", who: "mia" }); assert.deepEqual(h.wrote, []);
  assert.equal((await send(h, [said(1, "Go", { read: iso(START + 11_000) })]))[1].ok, "train", "they have seen it");
});

test("a slow GitHub leaves time to check every mark again", async () => {
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], h = hub(numbers.map((number) => ({ number })), { refuse: (_, __, ___, { at }) => { at.now += 27_000; return 0; } }), start = h.at.now, got = await send(h, numbers.map((n) => said(n)));
  const landed = numbers.filter((n) => got[n].ok === "train");
  assert.ok(landed.length > 3 && landed.length < 10, `${landed.length}`); assert.ok(h.at.now - start < 240_000, "the server is stopped after 300 seconds");
  for (const n of numbers) assert.equal(h.train(n), landed.includes(n) ? "takes it" : "no mark");
  assert.ok(numbers.filter((n) => !landed.includes(n)).every((n) => got[n].why === "down"));
  assert.ok(Object.values(await send(h, numbers.map((n) => said(n)))).every((a) => a.ok === "train" || a.why === "down")); assert.equal(h.wrote.length, 10, "the second time does the rest, and nothing twice");
});

test("no mark comes too late to be taken off again, however long the wait right before it was", async () => {
  for (const slow of ["marks", "wait"]) {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], at = [], h = hub(numbers.map((number) => ({ number })), { refuse: (_, __, body, { at: { now } }) => { if (body.state === "success") at.push(now - start); return 0; } }), start = h.at.now, was = h.tools[slow];
    h.tools[slow] = async (x) => { if (x) h.at.now += 17_500; return was(x); };
    await send(h, numbers.map((n) => said(n)));
    assert.ok(at.length > 3 && at.length < 10 && at.every((t, n) => t <= LATEST - n * SPARE), `${slow}: ${at}`);
  }
});

test("when the last look fails on a slow GitHub, every mark still comes off in time", async () => {
  // Each write needs 9.5 seconds, the first two looks 24, and the last one fails after 40. The mark on #1 can't be taken off at all.
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], tried = [], h = hub(numbers.map((number) => ({ number })), { refuse: (_, path, body, { at }) => { at.now += 9500; if (body.state !== "failure") return 0; tried.push(numbers.find((n) => path.endsWith(headOf(n)))); return tried.at(-1) === 1 ? 502 : 0; } }), start = h.at.now, { ask } = h.tools;
  h.tools.ask = async (query) => {
    if ((query.match(/p\d+: pullRequest/g) ?? []).length < 2) return ask(query);
    h.at.now += h.wrote.length ? 40_000 : 24_000;
    if (h.wrote.length) throw new Error("GitHub answered 502");
    return ask(query);
  };
  const got = await send(h, numbers.map((n) => said(n))), marked = h.wrote.filter((w) => w.endsWith("success")).length;
  assert.ok(marked > 4 && marked < 10, `${marked}`); assert.ok(h.at.now - start < 285_000, `${h.at.now - start}`);
  assert.deepEqual(tried, [...numbers.slice(0, marked), 1, 1], "each is tried once before any is tried again");
  assert.deepEqual(numbers.map((n) => got[n].why), ["still", ...Array(9).fill("down")]);
  assert.ok(numbers.slice(1).every((n) => h.train(n) === "no mark"));
});

test("ten Goes get their marks in one Submit, at the pace that GitHub had on December 31", async () => {
  // Comments and marks came 3 to 4 seconds apart then, and with a limit of a minute, most of the eight that were sent got no mark.
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], h = hub(numbers.map((number) => ({ number, claude: ["PENDING", "Claude isn't sure, so a person decides"] }))), { ask } = h.tools;
  h.tools.ask = async (query) => { h.at.now += 2200; return ask(query); };
  const got = await send(h, numbers.map((n) => said(n)));
  assert.deepEqual(numbers.map((n) => got[n].ok), numbers.map(() => "train"));
});

test("a Go that no answer came for can be taken back, and nothing else says that it may land", async () => {
  const all = [said(1), said(2), said(3, "Not yet", { note: "Later." })], locks = { request: (_, work) => work() };
  const told = async (dry, post) => { const got = {}, ended = await decide(dry ? null : START, all, ({ number, ...a }) => { got[number] = a.why ?? a.ok; }, { post, locks, looks: [0] }); return [got[1], got[2], got[3], ended]; };
  const broken = () => new Response(new ReadableStream({ pull(to) { if (this.n) return to.error(new Error("connection lost")); this.n = 1; to.enqueue(new TextEncoder().encode('\n{"number":1,"ok":"train"}\n{"numb')); } }), { headers: { date: new Date(START).toUTCString() } });
  assert.deepEqual(await told(false, async () => broken()), ["train", "still", "down", false]);
  assert.deepEqual(await told(true, async () => broken()), ["train", "down", "down", false], "a dry run writes nothing");
  assert.deepEqual(await told(false, async () => { throw new Error("offline"); }), ["still", "still", "down", false]);
  assert.deepEqual(await told(false, async () => new Response(null, { status: 504 })), ["still", "still", "down", false]);
  for (const status of [400, 403, 413, 503]) assert.deepEqual(await told(false, async () => new Response(null, { status })), ["down", "down", "down", false], `with ${status} our server did nothing`);
  assert.deepEqual(await told(false, async () => new Response(null, { status: 401 })), ["signin", "signin", "signin", true]);
});

/** The server of a hub, which goes on when the page hears nothing after `most` lines: the connection ends, or stays open and silent. */
function server(h, { most = Infinity, silent = false } = {}) {
  let n = 0;
  const bodies = [], post = async (_, { body }) => {
    const batch = JSON.parse(body), cut = n++ === 0 ? most : Infinity, lines = [];
    bodies.push(batch);
    const line = (a) => lines.push(`${JSON.stringify(a)}\n`);
    await submit(batch, h.tools, line, (wrote) => line({ wrote }));
    return new Response(new ReadableStream({ start(to) { for (const l of lines.slice(0, cut)) to.enqueue(new TextEncoder().encode(l)); if (lines.length <= cut) to.close(); else if (!silent) setTimeout(() => to.error(new Error("connection lost")), 5); } }), { headers: { date: new Date(h.at.now).toUTCString() } });
  };
  return { post, bodies, locks: { request: (_, work) => work() } };
}

test("a phone that loses the connection asks GitHub what became of the rest, and nothing is written twice", async () => {
  for (const silent of [false, true]) {
    const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }, { number: 4 }, { number: 5, claude: ["PENDING", "Claude isn't sure, so a person decides"] }, { number: 6, author: "andyszy" }]), got = {}, wrote = [];
    const all = [said(1), said(2, "Not yet", { note: "Measure it." }), said(3, "Not yet", { note: "Later." }), said(4, "Go", { note: "Lovely." }), said(5), said(6, "Not yet")], { post, locks, bodies } = server(h, { most: 1, silent });
    await decide(h.at.now, all, ({ number, ...a }) => { assert.ok(!got[number], "one answer for each"); got[number] = a.why ?? a.ok; }, { post, locks, quiet: 40, looks: [0, 0], wrote: (n) => wrote.push(n) });
    assert.deepEqual(got, { 1: "train", 2: "author", 3: "author", 4: "train", 5: "train", 6: "author" });
    assert.deepEqual(bodies.map((b) => b.dry), [false, true], "it only looks, and sends nothing again"); assert.equal(new Set(h.wrote).size, h.wrote.length);
  }
});

test("what isn't on GitHub after a lost connection is never told as sent, and the page stops waiting", async () => {
  const h = hub([{ number: 1 }, { number: 2 }]), all = [said(1), said(2, "Not yet", { note: "Later." })], got = {}, locks = { request: (_, work) => work() };
  const tell = ({ number, ...a }) => { got[number] = a.why ?? a.ok; };
  let n = 0;
  const lost = async (_, { body }) => { if (n++ === 0) throw new Error("offline"); const lines = []; await submit(JSON.parse(body), h.tools, (a) => lines.push(`${JSON.stringify(a)}\n`)); return new Response(lines.join(""), { headers: { date: new Date(h.at.now).toUTCString() } }); };
  await decide(h.at.now, all, tell, { post: lost, locks, looks: [0, 0] });
  assert.deepEqual([got, h.wrote], [{ 1: "still", 2: "down" }, []]);
  const many = Array.from({ length: 12 }, (_, i) => said(i + 1)), sent = [];
  await decide(START, many, tell, { post: (_, { body }) => { sent.push(JSON.parse(body)); return new Promise(() => {}); }, locks, quiet: 10, looks: [0] });
  assert.deepEqual([got[1], got[11], got[12], sent.filter((b) => !b.dry).length], ["still", "down", "down", 1], "when nothing answers, the next few are never sent");
  const wrote = []; await decide(h.at.now, [said(1)], tell, { ...server(h), wrote: (k) => wrote.push(k) }); assert.deepEqual([wrote, got[1]], [[1], "train"]);
});

test("what goes wrong with one is told, leaves the others alone, and never skips the last look", async () => {
  // Looking again right before a note fails for the first of them.
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }], { before: (look) => { if (look === 2) throw new Error("GitHub answered 502"); } });
  assert.deepEqual(await send(h, [said(1, "No", { note: "We have one." }), said(2, "Go", { note: "Lovely." }), said(3)]).then((got) => [got[1].why, got[2].ok, got[3].ok]), ["down", "train", "train"]);
  assert.equal(h.state.get(1).state, "OPEN");
  // Somebody speaks right after the first mark, and from then on GitHub needs ten seconds to say that it can't list the marks.
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], slow = hub(numbers.map((number) => ({ number }))), { marks } = slow.tools, start = slow.at.now; let asked = 0;
  slow.tools.marks = async (sha) => { if (++asked < 3) return marks(sha); if (asked === 3) slow.state.get(1).comments.push({ ...card(1), body: "Wait.", createdAt: iso(slow.at.now), updatedAt: iso(slow.at.now) }); slow.at.now += 10_000; throw new Error("timeout"); };
  const got = await send(slow, numbers.map((n) => said(n)));
  assert.deepEqual(slow.wrote.map((w) => w.split(" ").at(-1)), ["success", "failure"], "the first got its mark and lost it again"); assert.ok(numbers.every((n) => got[n].why === "down")); assert.equal(slow.train(1), "no mark"); assert.ok(slow.at.now - start < 210_000, `${slow.at.now - start}`);
});

test("every mark counts, also behind a hundred newer ones", async () => {
  const h = (checks) => { const x = hub([{ number: 1 }]); x.put(headOf(1), { state: "failure" }, "andyszy", START + 30_000); for (let n = 0; n < checks; n++) x.put(headOf(1), { state: "success", context: "lint" }, "ana", START + 31_000); x.state.get(1).mark = null; return x; }, asked = { asked: iso(START + 20_000) };
  const many = h(150); assert.deepEqual((await send(many, [said(1)], asked))[1], { ok: "back" }); assert.deepEqual(many.wrote, []);
  const more = h(700); assert.deepEqual((await send(more, [said(1)], asked))[1], { why: "down" }, "nobody knows what the rest says"); assert.deepEqual(more.wrote, []);
});

test("a Go that still lands is never passed off as refused because of what came before it", async () => {
  const E = "e".repeat(40), h = hub([{ number: 1 }], { main: [MAIN, E] }); h.put(headOf(1), { state: "failure" }, "mia", START + 10_000);
  h.put(headOf(1), { state: "success", description: `#1 cleared by andyszy for the next merge train, on main ${E.slice(0, 12)}` }, "andyszy", START + 20_000); h.state.get(1).mark.targetUrl = `${PR}/1`;
  assert.equal(h.train(1), "takes it"); assert.deepEqual((await send(h, [said(1)]))[1], { why: "still" }); assert.deepEqual(h.wrote, []);
  // The same when the person took it back and cleared it again while this one was on its way.
  const both = hub([{ number: 1 }], { main: [MAIN, E], before: (look, state, { put, at }) => { if (look !== 3) return; put(headOf(1), { state: "failure" }, "andyszy"); put(headOf(1), { state: "success", description: `#1 cleared by andyszy for the next merge train, on main ${E.slice(0, 12)}` }, "andyszy", at.now + 1); state.get(1).mark.targetUrl = `${PR}/1`; } });
  assert.deepEqual((await send(both, [said(1)]))[1], { why: "still" }); assert.deepEqual(both.wrote, []); assert.equal(both.train(1), "takes it");
  // One's own note after it means that no train takes it any more, so nobody is told that it may land.
  assert.deepEqual((await send(h, [said(1, "Go", { note: "Lovely." })]))[1], { why: "spoke", who: "mia" }); assert.notEqual(h.train(1), "takes it");
});

test("an answer is only about the very choice that was sent", () => {
  const sent = said(1, "Not yet", { note: "Add a picture." }), kept = { sha: sent.sha, head: sent.head, card: "", choice: "Not yet", note: "Add a picture. " };
  assert.equal(isSent(kept, sent), true); assert.equal(isSent(undefined, sent), false);
  for (const newer of [{ head: headOf(2) }, { sha: headOf(2) }, { card: "x@y" }, { choice: "No" }, { note: "Two pictures." }]) assert.equal(isSent({ ...kept, ...newer }, sent), false, JSON.stringify(newer));
});

test("a Go from before the label hold came off lands nothing, and a new one does", async () => {
  const h = hub([{ number: 1 }]);
  h.put(headOf(1), { state: "success", target_url: `${PR}/1`, description: `#1 cleared by andyszy for the next merge train, on main ${MAIN.slice(0, 12)}` }, "andyszy", START - 1000);
  assert.equal(h.train(1), "takes it");
  h.state.get(1).released.push({ createdAt: iso(START - 500), label: { name: "hold" } });
  assert.match(h.train(1), /hold came off/);
  await send(h, [said(1)]);
  assert.equal(h.wrote.filter((w) => w.endsWith("success")).length, 1); assert.equal(h.train(1), "takes it");
});
test("a Go from before that still lands is told as such, whatever goes wrong with a new one", async () => {
  const E = "e".repeat(40), old = (more = {}, pull = {}) => { const h = hub([{ number: 1, ...pull }], { main: [MAIN, E], ...more }); h.put(headOf(1), { state: "success", description: `#1 cleared by andyszy for the next merge train, on main ${E.slice(0, 12)}` }, "andyszy", START - 1000); h.state.get(1).mark.targetUrl = `${PR}/1`; assert.equal(h.train(1), "takes it"); return h; };
  const refused = old({ refuse: () => 403 }); assert.deepEqual((await send(refused, [said(1)]))[1], { why: "still" }); assert.equal(refused.train(1), "takes it");
  assert.deepEqual((await send(old({ refuse: () => 502 }), [said(1, "Go", { note: "Lovely." })]))[1], { why: "still" }, "its note failed");
  const unread = old(); unread.tools.marks = async () => { throw new Error("timeout"); }; assert.deepEqual((await send(unread, [said(1)]))[1], { why: "still" }, "nobody knows its marks");
  // Once somebody else took it off, it doesn't land any more.
  const off = old(); const { marks } = off.tools; off.tools.marks = async (...a) => { off.put(headOf(1), { state: "failure" }, "mia"); return marks(...a); };
  assert.deepEqual((await send(off, [said(1)]))[1], { why: "spoke", who: "mia" }); assert.deepEqual(off.wrote, []);
  const spoke = old({ before: (look, _, { say }) => { if (look === 4) say(1, "mia", "Wait."); } });
  assert.deepEqual((await send(spoke, [said(1)]))[1], { why: "spoke", who: "mia" }); assert.equal(spoke.train(1), "no mark", "and neither does the new one");
});

test("a Go is looked at right before its own mark, however long the ones before it took", async () => {
  const h = hub([{ number: 1 }, { number: 2 }]), { marks } = h.tools;
  h.tools.marks = async (sha, page) => { if (sha === headOf(1)) { h.state.get(2).labels = ["hold"]; h.at.now += 9000; } return marks(sha, page); };
  const got = await send(h, [said(1), said(2)]);
  assert.equal(got[1].ok, "train"); assert.deepEqual(got[2], { why: "hold" }); assert.deepEqual(h.wrote, [`POST statuses/${headOf(1)} success`]);
  // Reading more than a hundred marks takes long too, and a Take back comes meanwhile.
  const many = hub([{ number: 1 }]), read = many.tools.marks; for (let n = 0; n < 250; n++) many.put(headOf(1), { state: "success", context: "lint" }, "ana", START - 1000); many.state.get(1).mark = null;
  many.tools.marks = async (sha, page) => { const some = await read(sha, page); if (page === 2) many.put(headOf(1), { state: "failure" }, "andyszy"); many.at.now += 9000; return some; };
  assert.deepEqual((await send(many, [said(1)]))[1], { ok: "back" }); assert.deepEqual(many.wrote, []);
  // So does a word from somebody else.
  const word = hub([{ number: 1 }]), pages = word.tools.marks, from = word.at.now; for (let n = 0; n < 250; n++) word.put(headOf(1), { state: "success", context: "lint" }, "ana", START - 1000); word.state.get(1).mark = null; let spoke = false;
  word.tools.marks = async (...a) => { word.at.now += 5000; if (!spoke && word.at.now - from > 6500) { spoke = true; word.say(1, "mia", "Wait."); } return pages(...a); };
  assert.deepEqual((await send(word, [said(1)]))[1], { why: "spoke", who: "mia" }); assert.deepEqual(word.wrote, []);
});

test("reading many marks never uses up the time for the last look", async () => {
  const numbers = [1, 2, 3, 4, 5], h = hub(numbers.map((number) => ({ number }))), start = h.at.now, times = [], full = Array.from({ length: 100 }, () => ({ context: "lint", state: "success", created_at: iso(START), creator: null }));
  h.tools.marks = async (_, page) => { times.push(h.at.now - start); h.at.now += 28_500; return page < 4 ? full : []; };
  const got = await send(h, numbers.map((n) => said(n)));
  assert.equal(got[1].ok, "train"); assert.equal(got[5].why, "down"); assert.ok(times.filter((t) => t > LATEST).length <= 5, "only the last look reads after that"); assert.ok(times.find((t) => t > LATEST) < LATEST + 45_000, `${times}`);
  // The last look needs only the newest marks, so a long list never keeps it from taking ours off again.
  const long = hub([{ number: 1 }, { number: 2 }]), read = long.tools.marks, began = long.at.now; for (let n = 0; n < 310; n++) long.put(headOf(1), { state: "success", context: "lint" }, "ana", START - 1000); for (let n = 0; n < 110; n++) long.put(headOf(2), { state: "success", context: "lint" }, "ana", START - 1000);
  for (const s of long.state.values()) s.mark = null;
  long.tools.marks = async (sha, page) => { long.at.now += 28_500; return read(sha, page); };
  const { write } = long.tools; long.tools.write = async (...a) => { const r = await write(...a); if (long.wrote.length === 1) long.say(1, "mia", "Stop."); return r; };
  assert.deepEqual((await send(long, [said(1), said(2)]))[1], { why: "spoke", who: "mia" }); assert.equal(long.train(1), "no mark"); assert.ok(long.at.now - began < 300_000, `${long.at.now - began}`);
  // Nor does one with a long list that comes after others are marked.
  const third = hub([{ number: 1 }, { number: 2 }, { number: 3 }]), { marks } = third.tools, open = third.at.now; for (let n = 0; n < 480; n++) third.put(headOf(3), { state: "success", context: "lint" }, "ana", START - 1000); third.state.get(3).mark = null;
  third.tools.marks = async (...a) => { third.at.now += 27_000; return marks(...a); };
  const three = await send(third, [said(1), said(2), said(3)]); assert.deepEqual([three[1].ok, three[2].ok, three[3].why], ["train", "train", "down"]); assert.ok(third.at.now - open < 285_000, `${third.at.now - open}`);
  // The same when every look is slow: once that time is over, only the last one is left.
  const slow = hub(numbers.map((number) => ({ number }))), { ask } = slow.tools, from = slow.at.now; let after = 0;
  slow.tools.ask = async (query) => { if (slow.at.now - from > LATEST && !query.includes("pageInfo")) after++; slow.at.now += 27_000; return ask(query); };
  assert.equal((await send(slow, numbers.map((n) => said(n))))[1].ok, "train"); assert.equal(after, 1);
});

test("William's Go on his own pull request needs no review by Claude, and nobody else's Go on it, nor his on another, does without", async () => {
  const unread = { files: BUILDING, claude: ["PENDING", "William's own, so Claude doesn't read it and a person decides"] }, go = async (author, me, more = {}) => (await send(hub([{ number: 1, author, ...unread, ...more }], { me }), [said(1)]))[1];
  assert.equal((await go("william-wei-zhu", "william-wei-zhu")).ok, "train");
  assert.equal((await go("william-wei-zhu", "andyszy")).why, "waiting");
  assert.equal((await go("andyszy", "andyszy")).why, "waiting");
  assert.equal((await go("ana", "william-wei-zhu")).why, "waiting");
  assert.equal((await go("william-wei-zhu", "william-wei-zhu", { checks: checks("FAILURE") })).why, "checks");
});
test("a Go on a new city or code needs no review by Claude, and one on a live place still does", async () => {
  const go = async (files, claude) => (await send(hub([{ number: 1, files, claude }]), [said(1)]))[1], answers = [["SUCCESS", "Not read by Claude, a person decides"], ["PENDING", "Claude is reading it"], ["FAILURE", "Found something"]];
  for (const files of [["places/us/quincy/place.json"], ["places/us/boston/scene.json", "places/us/bath/scene.json"], ["site/src/lib/a.ts"]]) for (const answer of answers) assert.equal((await go(files, answer)).ok, "train", `${files} ${answer}`);
  for (const files of [BUILDING, ["places/us/boston/scene.json"]]) for (const answer of answers.slice(1)) assert.match((await go(files, answer)).why, /^(waiting|claude)$/, `${files} ${answer}`);
});
test("a pull request that changed since is never closed, and Claude's new answer never makes a note go out twice", async () => {
  const h = hub([{ number: 1 }], { refuse: (_, path) => { if (path.endsWith("/comments")) h.state.get(1).head = "b".repeat(40); return 0; } });
  assert.equal((await send(h, [said(1, "No", { note: "We have one." })]))[1].why, "moved"); assert.equal(h.state.get(1).state, "OPEN");
  const turns = hub([{ number: 1 }], { before: (look, state) => { if (look === 2) state.get(1).claude = ["PENDING", "Claude isn't sure, so a person decides"]; } }), go = said(1, "Go", { note: "Lovely." });
  assert.equal((await send(turns, [go]))[1].why, "waiting"); assert.deepEqual(turns.wrote, []);
  assert.equal((await send(turns, [go]))[1].ok, "train"); assert.equal(turns.wrote.filter((w) => w.includes("Lovely.")).length, 1);
});

test("nothing is written on what changed a moment before", async () => {
  const push = (look, state) => { if (look === 2) state.get(1).head = "b".repeat(40); }, shut = (look, state) => { if (look === 2) state.get(1).state = "CLOSED"; };
  for (const [choice, note] of [["No", "We have one."], ["Not yet", "Measure it."], ["Go", "Lovely."]]) for (const [before, why] of [[push, "moved"], [shut, "closed"]]) {
    const h = hub([{ number: 1 }], { before }); assert.deepEqual((await send(h, [said(1, choice, { note })]))[1], { why }); assert.deepEqual(h.wrote, []);
  }
});

test("without the server's time nothing can be submitted", async () => {
  const say = async (headers) => { const got = []; await decide(null, [said(1)], (a, at) => got.push(a.why ?? a.ok, at), { post: async () => new Response('{"number":1,"ok":"ready"}\n', { headers }), locks: { request: (_, work) => work() } }); return got; };
  assert.deepEqual(await say({ date: new Date(START).toUTCString() }), ["ready", START]);
  assert.equal((await say({}))[0], "down"); assert.equal((await say({ date: "soon" }))[0], "down");
});

test("a take-back that GitHub refuses or doesn't answer says that the Go can still land", async () => {
  for (const status of [403, 404, 422, 502, "lost"]) {
    const h = hub([{ number: 1 }, { number: 2, state: "CLOSED", shut: "andyszy" }], { refuse: () => status }), say = async (number, what) => (await undo({ number, sha: headOf(number), what }, h.tools)).why;
    assert.equal(await say(1, "back"), "still", `${status}`);
    assert.equal(await say(2, "open"), [403, 404, 422].includes(status) ? "look" : "down", "opening again lands nothing");
  }
  const h = hub([{ number: 1 }]);
  assert.equal((await undo({ number: 9, sha: headOf(9), what: "back" }, h.tools)).why, "still");
  assert.equal((await undo({ number: 1, sha: headOf(1), what: "back" }, { ...h.tools, write: async () => ({ ok: false, status: 401 }) })).why, "signin");
});

test("Take back always takes a mark off, whatever stands there and wherever the branch is now", async () => {
  for (const state of [null, "failure", "pending", "success"]) {
    const h = hub([{ number: 1 }]); if (state) h.put(headOf(1), { state }, "andyszy");
    assert.deepEqual(await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools), { number: 1, ok: "back" }); assert.deepEqual(h.wrote, [`POST statuses/${headOf(1)} failure`], `${state}`);
  }
  // Somebody pushed, and later the branch goes back to the commit that was cleared.
  const h = hub([{ number: 1 }]);
  await send(h, [said(1)]); const s = h.state.get(1), { mark } = s; Object.assign(s, { head: "b".repeat(40), mark: null });
  assert.equal((await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools)).ok, "back"); assert.equal(h.wrote.at(-1), `POST statuses/${headOf(1)} failure`); assert.equal(mark.state, "SUCCESS");
  // The same push while it is being sent, and GitHub refuses to take the mark off.
  const stuck = hub([{ number: 1 }], { before: (look, state) => { if (look === 4) state.get(1).head = "b".repeat(40); }, refuse: (_, __, body) => (body.state === "failure" ? 502 : 0) });
  assert.equal((await send(stuck, [said(1)]))[1].why, "still");
});

test("a Go from before that would still land is never passed off as refused", async () => {
  const word = (login) => ({ author: { __typename: "User", login }, editor: null, authorAssociation: "NONE", lastEditedAt: null, id: "w", body: "It breaks my phone.", url: `${PR}/1#issuecomment-8`, createdAt: iso(START + 120_000), updatedAt: iso(START + 120_000) });
  for (const [login, why] of [["andyszy", "still"], ["william-wei-zhu", "spoke"]]) {
    const h = hub([{ number: 1 }]); h.put(headOf(1), { state: "success", target_url: `${PR}/1`, description: `#1 cleared by ${login} for the next merge train, on main ${"d".repeat(12)}` }, login);
    h.at.now = START + 300_000; h.state.get(1).comments.push(word("stranger"));
    assert.equal(h.train(1), "takes it", "a train leaves aside what a stranger says");
    for (const dry of [true, false]) assert.equal((await send(h, [said(1, "Go", { note: "Lovely." })], { dry }))[1].why, why, "only one's own can be taken back here");
    assert.deepEqual(h.wrote, []);
  }
});

test("what anybody wrote since the page was read stops a Go, but no bot does", async () => {
  const at = iso(START + 30_000), by = (login, more) => ({ author: login && { __typename: login === "vercel" ? "Bot" : "User", login }, editor: null, authorAssociation: "NONE", lastEditedAt: null, id: "w", body: "It breaks my phone.", url: `${PR}/1#issuecomment-8`, createdAt: at, updatedAt: at, ...more }), old = iso(START - 60_000), review = (more) => by("stranger", { state: "COMMENTED", submittedAt: at, commit: null, ...more });
  const why = async (more, read) => { const h = hub([{ number: 1, ...more }]), [a] = Object.values(await send(h, [said(1, "Go", read && { read })])); if (a.why) assert.deepEqual(h.wrote, []); return a.why ? `${a.why} ${a.who}` : a.ok; };
  assert.equal(await why({ comments: [by("stranger")] }), "spoke stranger"); assert.equal(await why({ comments: [by(null)] }), "spoke somebody", "an account that is gone");
  assert.equal(await why({ reviews: [review()] }), "spoke stranger"); assert.equal(await why({ reviews: [review({ submittedAt: old, lastEditedAt: at })] }), "spoke stranger");
  assert.equal(await why({ comments: [by("stranger", { createdAt: old, lastEditedAt: at })] }), "spoke stranger");
  assert.equal(await why({ comments: [by("stranger")] }, iso(START + 31_000)), "train", "read before they chose"); assert.equal(await why({ comments: [by("andyszy")] }), "train");
  assert.equal(await why({ comments: [by("vercel")] }), "train"); assert.equal(await why({ reviews: [{ ...review(), author: by("vercel").author }] }), "train");
  // Its own author counts like anybody else.
  for (const more of [{}, { submittedAt: old, lastEditedAt: at }]) assert.equal(await why({ reviews: [{ ...review(more), author: { __typename: "User", login: "ana" } }] }), "spoke ana");
  assert.equal(await why({ reviews: [review({ state: "CHANGES_REQUESTED", authorAssociation: "MEMBER", submittedAt: old })] }), "changes stranger", "from before, and it still stands");
});

test("a Go counts in spite of a conflict with main, and the page says so", async () => {
  const h = hub([{ number: 1, mergeable: "CONFLICTING" }, { number: 2 }, { number: 3, mergeable: "UNKNOWN" }]);
  assert.deepEqual((await send(h, [said(1), said(2)], { dry: true })), { 1: { ok: "ready", conflicts: true }, 2: { ok: "ready" } });
  assert.deepEqual(await send(h, [said(1), said(2), said(3)]), { 1: { ok: "train", conflicts: true }, 2: { ok: "train" }, 3: { ok: "train" } });
  assert.equal(h.wrote.length, 3);
});
test("nobody has to write a note to themselves", async () => {
  const h = hub([{ number: 1, author: "andyszy" }, { number: 2, author: "andyszy" }, { number: 3 }]), got = await send(h, [said(1, "Not yet"), said(2, "No"), said(3, "Not yet")]);
  assert.deepEqual([got[1].ok, got[2].ok, got[3].why], ["author", "closed", "note"]);
  assert.deepEqual(h.wrote, [`POST statuses/${headOf(1)} pending`, "PATCH pulls/2 closed"]);
});

test("a note goes out once, also on a commit that says it is from tomorrow", async () => {
  const h = hub([{ number: 1 }]), { ask: look } = h.tools;
  h.tools.ask = async (q) => { const a = await look(q); for (const p of Object.values(a.repository)) if (p?.commits) p.commits.nodes[0].commit.committedDate = iso(START + 9e7); return a; };
  for (let n = 0; n < 2; n++) assert.equal((await send(h, [said(1, "Go", { note: "Lovely." })]))[1].ok, "train");
  assert.equal((await send(h, [said(1, "Go", { note: "Lovely.", read: iso(h.at.now) })]))[1].ok, "train", "after See it");
  assert.equal(h.wrote.filter((w) => w.includes("Lovely.")).length, 1);
});

test("what another device posts while this one waits to write isn't posted twice", async () => {
  const h = hub([{ number: 1 }, { number: 2 }], { before: (look, state, { say, at }) => {
    if (look !== 2) return;
    say(1, "andyszy", "Lovely."); state.get(2).reviews.push({ author: { __typename: "User", login: "andyszy" }, authorAssociation: "MEMBER", state: "CHANGES_REQUESTED", body: "Measure it.", url: `${PR}/2#pullrequestreview-1`, submittedAt: iso(at.now), lastEditedAt: null, commit: { oid: headOf(2) } });
  } });
  const got = await send(h, [said(1, "Go", { note: "Lovely." }), said(2, "Not yet", { note: "Measure it." })]);
  assert.deepEqual([got[1].ok, got[2].ok], ["train", "author"]); assert.deepEqual(h.wrote, [`POST statuses/${headOf(2)} pending`, `POST statuses/${headOf(1)} success`]);
});

test("one Submit at a time in all tabs, and Take back never waits for it", async () => {
  const last = {}, locks = { request: (name, ...more) => (last[name] = (last[name] ?? Promise.resolve()).then(more.at(-1), more.at(-1))) }, did = [];
  let end;
  const first = alone(async () => { did.push("first"); await new Promise((r) => { end = r; }); did.push("first ends"); }, locks), second = alone(async () => { did.push("second"); }, locks);
  await ask({ undo: 1 }, async () => { did.push("back"); return new Response(""); }, locks);
  assert.deepEqual(did, ["first", "back"]);
  end(); await Promise.all([first, second]); assert.deepEqual(did, ["first", "back", "first ends", "second"]);
});

test("nobody is signed in again by a renewal that answers after they left", async () => {
  const last = {}, locks = { request: (name, work) => (last[name] = (last[name] ?? Promise.resolve()).then(work, work)) }, did = [];
  let answer;
  const renewal = ask({}, async () => { await new Promise((r) => { answer = r; }); did.push("renewed"); return new Response(""); }, locks), left = leave(async (path) => { did.push(path); return new Response(""); }, locks);
  await new Promise(setImmediate); answer(); await Promise.all([renewal, left]);
  assert.deepEqual(did, ["renewed", "/api/auth/sign-out"]); assert.equal(await leave(async () => { throw new Error("offline"); }, locks), null);
});

test("a Go kept for a commit that is cleared already is forgotten, not sent again", () => {
  const head = headOf(1664), go = { sha: head, card: "", choice: "Go", note: "", head }, on = { head, state: "train", tab: "auto" };
  assert.equal(doneGo(go, on), true);
  assert.equal(doneGo(go, { ...on, tab: "person" }), false, "one that needs a person again, as after two hours or a change on main, keeps its Go");
  assert.equal(doneGo(go, { ...on, state: "ready" }), false, "one that isn't cleared keeps it");
  assert.equal(doneGo(go, { ...on, head: headOf(1665) }), false, "and so does a Go for an older commit");
  assert.equal(doneGo({ ...go, note: "only after #1090" }, on), false, "words somebody wrote are never lost");
  assert.equal(doneGo({ ...go, choice: "Not yet" }, on), false, "Not yet still takes it off the train");
  assert.equal(doneGo(undefined, on), false);
});
