import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { changesOf, privateIn, sharedOf } from "../scripts/findings.mjs";
import { memoryFor, mergeOf, must, pool, roomFor, stateOf, watch } from "../scripts/pull-request.mjs";
import { thanked, thanksOf, wordsFor } from "../scripts/thank.mjs";
import { nameOf, withTune } from "../scripts/tune-list.mjs";

test("only what other cities can feel is shared", () => {
  const c = (file, status = "M", removed = 1) => ({ file, status, added: 5, removed });
  const own = [c("places/it/rome/scene.json"), c("site/scripts/art/rome.mjs", "A", 0), c("packages/opencities/src/builder/lazio.mjs", "A", 0), c("places/it/rome/style.json", "A", 0), c("DATA-LICENSE.md", "M", 0)];
  const shared = [c("packages/opencities/src/builder/cities/it-rome.mjs", "A", 0), c("packages/opencities/src/builder/cities/it-rome.mjs"), c("packages/opencities/src/builder/records.mjs", "M", 0), c("packages/opencities/src/builder/sections.mjs"), c("packages/opencities/src/engine/styles.ts", "M", 0), c("AGENTS.md", "M", 0), c("package.json"), c("site/src/app/new.tsx", "A", 0), c("site/scripts/art/tools.mjs")];
  assert.deepEqual(sharedOf([...own, ...shared]), shared);
});
test("git's two lists become one", () => {
  assert.deepEqual(changesOf("M\0a b.md\0A\0x.bin\0", "3\t1\ta b.md\0-\t-\tx.bin\0"), [{ status: "M", file: "a b.md", added: 3, removed: 1 }, { status: "A", file: "x.bin", added: 0, removed: 0 }]);
  assert.deepEqual(changesOf("", ""), []);
});
test("phone numbers and email addresses in the wrong field are found", () => {
  const found = (shop) => privateIn({ shops: [shop] }).map(([where, what]) => `${where} ${what}`);
  assert.deepEqual(found({ website: "https://info@example.com/" }), ["shops.0.website info@example.com"]);
  assert.deepEqual(found({ address: "07701234567" }), ["shops.0.address 07701234567"]);
  assert.deepEqual(found({ name: "+971 50 123 4567" }), ["shops.0.name +971 50 123 4567"]);
  assert.deepEqual(found({ id: "n5457684468", name: "Lav@sciuga", address: "11 Via Montebello, 10001-1234", website: "https://medium.com/@example.cafe", at: [41.87468, 12.46612] }), []);
});
test("a tune is added once, and a replaced one gets a new name", () => {
  const text = 'export const THEMES = ["us/chicago", "us/scottsdale"];\nconst VERSIONS: Record<string, number> = { "us/scottsdale": 2 };\n', added = withTune(text, "it/rome");
  assert.match(added, /"us\/scottsdale", "it\/rome"\];/);
  assert.equal(nameOf(added, "it/rome"), "it-rome");
  assert.throws(() => withTune(added, "it/rome"), /already/);
  assert.throws(() => withTune(text, "it/rome", true), /no tune/);
  assert.equal(nameOf(withTune(text, "us/scottsdale", true), "us/scottsdale"), "us-scottsdale-3");
  assert.match(withTune(text, "us/chicago", true), /\{ "us\/scottsdale": 2, "us\/chicago": 2 \};/);
});
test("the real list of tunes can still be read", () => {
  const text = readFileSync(new URL("../src/lib/music.ts", import.meta.url), "utf8");
  assert.equal(nameOf(withTune(text, "xx/nowhere"), "xx/nowhere"), "xx-nowhere");
});
test("checks run a few at a time, and their answers keep the order", async () => {
  const waiting = [], started = [], turn = () => new Promise((r) => setImmediate(r));
  let running = 0, most = 0;
  const all = pool([0, 1, 2, 3, 4, 5, 6, 7, 8], (n) => { started.push(n); most = Math.max(most, ++running); return new Promise((done) => waiting.push(() => { running--; done({ n, ok: n !== 5 }); })); }, 4);
  assert.deepEqual(started, [0, 1, 2, 3]);
  // The last one that started ends first.
  while (waiting.length) { waiting.pop()(); await turn(); }
  const answers = await all;
  assert.equal(most, 4);
  assert.deepEqual(answers.map((a) => a.n), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(answers.filter((a) => !a.ok).map((a) => a.n), [5]);
  assert.deepEqual(await pool([], () => assert.fail(), 4), []);
  await assert.rejects(pool([1], async () => { throw new Error("broken"); }, 4), /broken/);
});
test("a small computer runs fewer checks at once", () => {
  assert.deepEqual([2, 7.7, 15.6, 24, 128].map((gb) => roomFor(gb * 2 ** 30)), [1, 2, 4, 4, 4]);
});
test("a container's own limit counts, not the memory of the computer around it", () => {
  // Node writes no limit as 0, as nothing, or as a number far above any memory.
  assert.deepEqual([undefined, 0, 2 ** 64, 8, 4].map((limit) => memoryFor(64, limit)), [64, 64, 64, 8, 4]);
});
test("the merge on main is found, also when main moved after the review", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "merge-of-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd }), save = async (m) => { await git("commit", "-q", "--allow-empty", "-m", m); return git("rev-parse", "HEAD"); };
  try {
    await git("init", "-q", "-b", "main"); await save("start");
    await git("checkout", "-q", "-b", "review"); const head = await save("their work");
    assert.equal(await mergeOf(head, "main", cwd), null);
    await git("checkout", "-q", "main"); await save("main moves");
    await git("checkout", "-q", "review"); await git("merge", "-q", "--no-edit", "main");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "the merge", "review"); const merge = await git("rev-parse", "HEAD");
    await save("later");
    assert.equal(await mergeOf(head, "main", cwd), merge);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
test("a thank-you names only what the pull request itself changed", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "words-for-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd });
  const save = async (id, file, data) => { mkdirSync(join(cwd, "places", id, "buildings"), { recursive: true }); writeFileSync(join(cwd, "places", id, file), JSON.stringify(data)); await git("add", "."); await git("commit", "-qm", file); return git("rev-parse", "HEAD"); };
  try {
    await git("init", "-q", "-b", "main"); await save("ee/tallinn", "place.json", { name: "Tallinn", region: "Harju County" });
    await git("checkout", "-q", "-b", "theirs"); const head = await save("ee/tallinn", "buildings/w1.json", { id: "w1", name: "St Olaf's Church" });
    await git("checkout", "-q", "-b", "other", "main"); await save("gb/bath", "place.json", { name: "Bath", region: "Somerset" }); await git("merge", "-q", "--no-ff", "-m", "their merge", "theirs");
    // Somebody brings all of it in at once.
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "both", "other");
    const words = await wordsFor("ann", "7", await git("rev-parse", "HEAD"), cwd, head);
    assert.match(words, /St Olaf's Church, Tallinn/); assert.doesNotMatch(words, /Bath/);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
test("a thank-you links the work and the certificate, once", () => {
  const place = { slug: "austin", name: "Austin", full: "Austin, Texas", added: true, landmarks: ["Texas State Capitol", "Congress Avenue Bridge", "UT Tower", "Zilker"], works: [] }, of = (places) => thanksOf({ user: "ann", number: "7", places });
  const city = of([place]);
  assert.match(city, /^Thank you, @ann! Austin, Texas is live now: https:\/\/opencities\.dev\/austin\n/);
  assert.match(city, /Texas State Capitol, Congress Avenue Bridge, and UT Tower\./);
  const building = of([{ ...place, added: false, works: [{ name: "Frost @bob [Tower](x)", building: "w12" }] }]);
  assert.match(building, /- Frost bob Tower\(x\), Austin: https:\/\/opencities\.dev\/austin\?building=w12\n/);
  assert.match(building, /live on the map now/); assert.doesNotMatch(building, /within the hour/);
  const soon = thanksOf({ user: "ann", number: "7", places: [{ ...place, added: false, works: [{ name: "Frost Tower", building: "w12" }] }], soon: true });
  assert.match(soon, /on its way to the map now:[\s\S]*contributors\/ann\/7\n\nThe links work as soon as your change is live, usually within the hour\./); assert.doesNotMatch(soon, /is live on/);
  assert.match(of([{ ...place, added: false }]), /improvements to Austin are live/);
  for (const words of [city, building, of([])]) assert.match(words, /https:\/\/opencities\.dev\/contributors\/ann\/7\n/);
  const by = (login, body) => [{ author: { login }, body }];
  assert.equal(thanked(by("will", "Yours: https://opencities.dev/contributors/ann/7"), "ann", "7", city), true);
  assert.equal(thanked(by("will", "Yours: https://opencities.dev/contributors/ann/71"), "ann", "7", city), false);
  assert.equal(thanked(by("ann", "Is it contributors/ann/7?"), "ann", "7", city), false);
});
const check = (name, status, conclusion = null) => ({ __typename: "CheckRun", name, status, conclusion }), status = (state, context = "Vercel") => ({ __typename: "StatusContext", context, state });
const answer = (...nodes) => ({ data: { repository: { object: { statusCheckRollup: { contexts: { nodes } } } } } });
test("GitHub's one answer keeps the deploy apart from the checks", () => {
  const nothing = { checks: null, deploy: null }, green = check("tests", "COMPLETED", "SUCCESS");
  for (const none of [undefined, {}, { data: { repository: { object: null } } }, { data: { repository: { object: { statusCheckRollup: null } } } }, answer()]) assert.deepEqual(stateOf(none), nothing);
  assert.deepEqual(stateOf(answer(green, check("build", "IN_PROGRESS"), status("PENDING"))), nothing);
  assert.deepEqual(stateOf(answer(green, status("PENDING"))), { checks: [{ name: "tests", result: "success" }], deploy: null });
  assert.deepEqual(stateOf(answer(check("build", "QUEUED"), status("SUCCESS"))), { checks: null, deploy: "success" });
  assert.deepEqual(stateOf(answer(check("build", "COMPLETED", "FAILURE"), status("SUCCESS"), status("ERROR", "Vercel 2"))), { checks: [{ name: "build", result: "failure" }], deploy: "error" });
  assert.equal(stateOf(answer(status("SUCCESS"), status("PENDING", "Vercel 2"))).deploy, null);
});
test("GitHub is asked every 30 seconds, and after a refusal only a minute later", async () => {
  const look = (answers, last) => {
    let clock = 0; const waits = [], words = [];
    const w = watch(async () => (answers.length ? answers.shift() : last), { sleep: async (ms) => { waits.push(ms / 1000); clock += ms; }, now: () => clock, say: (m) => words.push(m) });
    return { ...w, waits, words };
  };
  const none = { checks: null, deploy: null }, checks = [{ name: "tests", result: "success" }];
  // The deploy is known before the checks, and stays as it was first said.
  const usual = look([none, null, null, { checks: null, deploy: "success" }, { checks, deploy: null }]);
  assert.equal(await usual.deploy, "success");
  assert.deepEqual(await usual.checks, checks);
  assert.deepEqual(usual.waits, [30, 60, 60, 30]);
  assert.equal(usual.words.length, 1);
  // Nothing within 8 minutes is said as nothing, never as a pass.
  const slow = look([], none);
  assert.equal(await slow.deploy, null); assert.equal(await slow.checks, null);
  assert.equal(slow.waits.length, 17);
  const refused = look([], null);
  assert.equal(await refused.checks, null); assert.equal(await refused.deploy, null);
  assert.ok(refused.waits.every((s) => s === 60)); assert.equal(refused.words.length, 1);
});
