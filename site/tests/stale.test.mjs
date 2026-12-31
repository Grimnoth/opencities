import assert from "node:assert/strict";
import test from "node:test";
import { CLOSE, goodbye, LABEL, MARK, next, placeOnly, REMIND, reminder, stale } from "../scripts/stale.mjs";

const DAY = 86_400_000, t0 = Date.parse("2026-12-01T00:00:00Z"), at = (days) => new Date(t0 + days * DAY).toISOString();
const files = [{ filename: "places/us/dallas/place.json" }, { filename: "site/scripts/art/dallas.mjs" }];
const pull = (change) => ({ files, labeled: t0, answered: t0 - DAY, ...change });

test("reminds at day 5 and closes at day 7", () => {
  assert.equal(next(pull(), t0 + REMIND * DAY - 1), "nothing");
  assert.equal(next(pull(), t0 + REMIND * DAY), "remind");
  const reminded = t0 + REMIND * DAY;
  assert.equal(next(pull({ reminded }), t0 + CLOSE * DAY - 1), "nothing");
  assert.equal(next(pull({ reminded }), t0 + CLOSE * DAY), "close");
});

test("a job that ran late still gives notice first", () => {
  const late = t0 + 20 * DAY;
  assert.equal(next(pull(), late), "remind");
  assert.equal(next(pull({ reminded: late }), late + DAY), "nothing");
  assert.equal(next(pull({ reminded: late }), late + 2 * DAY), "close");
});

test("an answer, no label or other files keep it open", () => {
  const late = t0 + 30 * DAY;
  assert.equal(next(pull({ answered: t0 + DAY, reminded: t0 + 5 * DAY }), late), "unlabel");
  assert.equal(next(pull({ labeled: 0 }), late), "nothing");
  assert.equal(next(pull({ moved: true, reminded: t0 + 5 * DAY }), late), "unlabel");
  assert.equal(next(pull({ unsure: true, reminded: t0 + 5 * DAY }), late), "unsure");
  for (const filename of ["site/src/components/walk.tsx", "packages/opencities/src/engine/view.ts"]) assert.equal(next(pull({ files: [...files, { filename }] }), late), "nothing");
  assert.equal(placeOnly([]), false);
  assert.equal(placeOnly([{ filename: "places/a.json", previous_filename: "site/a.mjs" }]), false);
});

/** A GitHub that holds one labeled pull request, and notes what is written to it. */
function fake({ comments = [], pushed = at(-1), events = [], edited = {} } = {}) {
  const wrote = [];
  const get = async (path, ...more) => {
    if (more.length) { wrote.push([more[1], path]); return {}; }
    const [p] = path.split("?");
    if (p === "issues") return [{ number: 7, pull_request: {} }];
    if (p === "pulls/7") return { state: "open", user: { login: "ana" }, head: { sha: "abc" }, labels: [{ name: LABEL }] };
    if (p === "pulls/7/files") return files;
    if (p === "issues/7/timeline") return [{ event: "labeled", label: { name: LABEL }, created_at: at(0) }, ...events];
    if (p === "issues/7/comments") return comments;
    if (p === "pulls/7/comments" || p === "pulls/7/reviews") return [];
    if (p === "commits/abc") return { commit: { committer: { date: at(-1) } } };
    if (p === "commits/abc/check-suites") return { check_suites: pushed ? [{ created_at: pushed }] : [] };
    throw new Error(`unexpected ${path}`);
  };
  return { get, wrote, edits: async () => ({ lastEditedAt: null, editor: null, reviews: { nodes: [] }, ...edited }) };
}
const run = async (github, days, go = true) => { const said = []; await stale({ go, get: github.get, edits: github.edits, now: t0 + days * DAY, say: (s) => said.push(s) }); return said; };
const note = { user: { login: "github-actions[bot]" }, body: reminder({ author: "ana", labeled: t0, sha: "abc" }, t0 + 5 * DAY), created_at: at(5) };

test("without --go it only says what it would do", async () => {
  const github = fake();
  assert.deepEqual(await run(github, 6, false), ["#7 by ana: remind"]);
  assert.deepEqual(github.wrote, []);
});

test("a push after the label counts, even of an older commit", async () => {
  assert.deepEqual(await run(fake({ pushed: at(2) }), 9, false), ["#7 by ana: unlabel"]);
  assert.deepEqual(await run(fake({ events: [{ event: "head_ref_force_pushed", created_at: at(3) }] }), 9, false), ["#7 by ana: unlabel"]);
});

test("only the job's own reminder since the label counts", async () => {
  assert.ok(note.body.startsWith(`${MARK}abc -->`));
  assert.deepEqual(await run(fake({ comments: [{ ...note, user: { login: "someone" } }] }), 9, false), ["#7 by ana: remind"]);
  assert.deepEqual(await run(fake({ comments: [{ ...note, created_at: at(-3) }] }), 9, false), ["#7 by ana: remind"]);
  assert.deepEqual(await run(fake({ comments: [note] }), 9, false), ["#7 by ana: close"]);
});

test("a push that GitHub gives no time for is never missed", async () => {
  // The reminder names the commit that it was written for.
  assert.deepEqual(await run(fake({ comments: [{ ...note, body: note.body.replace("abc", "older") }] }), 9, false), ["#7 by ana: unlabel"]);
  const github = fake({ pushed: null, comments: [note] });
  assert.match((await run(github, 9))[0], /^#7 by ana: unsure, /);
  assert.deepEqual(github.wrote, [["POST", "labels"]]);
});

test("an answer that was edited in counts, but only the contributor's", async () => {
  const old = { user: { login: "ana" }, created_at: at(-2), updated_at: at(6) }, by = (login) => ({ lastEditedAt: at(6), editor: { login } });
  assert.deepEqual(await run(fake({ comments: [note, old] }), 9, false), ["#7 by ana: unlabel"]);
  assert.deepEqual(await run(fake({ comments: [note], edited: by("ana") }), 9, false), ["#7 by ana: unlabel"]);
  assert.deepEqual(await run(fake({ comments: [note], edited: { reviews: { nodes: [by("ana")] } } }), 9, false), ["#7 by ana: unlabel"]);
  assert.deepEqual(await run(fake({ comments: [note], edited: by("ben") }), 9, false), ["#7 by ana: close"]);
  // GitHub gives the newest 100 reviews. An older one could hold the answer, so then nothing closes.
  const many = fake({ comments: [note], edited: { reviews: { pageInfo: { hasPreviousPage: true }, nodes: [] } } });
  assert.deepEqual(await run(many, 9), ["#7: left as it is, because too much to read in its reviews"]);
  assert.deepEqual(many.wrote, [["POST", "labels"]]);
});

test("one that was opened again stays open", async () => {
  const github = fake({ comments: [note], events: [{ event: "reopened", created_at: at(8) }] });
  assert.deepEqual(await run(github, 9), ["#7 by ana: unlabel"]);
  assert.deepEqual(github.wrote, [["POST", "labels"], ["DELETE", `issues/7/labels/${LABEL}`]]);
});

test("it says goodbye before it closes, never twice, and a failure closes nothing", async () => {
  const github = fake({ comments: [note] });
  await run(github, 9);
  assert.deepEqual(github.wrote, [["POST", "labels"], ["POST", "issues/7/comments"], ["PATCH", "pulls/7"]]);
  const said = fake({ comments: [note, { ...note, body: goodbye({ author: "ana" }), created_at: at(8) }] });
  await run(said, 9);
  assert.deepEqual(said.wrote, [["POST", "labels"], ["PATCH", "pulls/7"]]);
  const down = (github, fails) => ({ ...github, get: async (path, ...more) => { if (fails(path, more)) throw new Error("GitHub is down"); return github.get(path, ...more); } });
  const mute = fake({ comments: [note] });
  assert.match((await run(down(mute, (path, more) => more[1] === "POST" && path.endsWith("comments")), 9)).at(-1), /left as it is/);
  assert.deepEqual(mute.wrote, [["POST", "labels"]]);
  const broken = fake({ comments: [note] });
  await run(down(broken, (path) => path.startsWith("pulls/7/reviews")), 9);
  assert.deepEqual(broken.wrote, [["POST", "labels"]]);
});
