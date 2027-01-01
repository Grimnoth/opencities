import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { changesOf, privateIn, sharedOf, slowsOthers } from "../scripts/findings.mjs";
import { askMerge, backToPull, bare, cleanUp, diffCommand, failed, gently, handedOver, isLive, mainRemote, memoryFor, mergeOf, must, mustGently, newCode, onlyHere, pool, readForTrain, REPO, roomFor, stateOf, stillRead, tested, watch } from "../scripts/pull-request.mjs";
import { ownRuns, ranOn } from "../scripts/auto-merge.mjs";
import { READING } from "../scripts/claude-review.mjs";
import { mergeOnMain, thank, thanked, thanksOf, wordsFor } from "../scripts/thank.mjs";

test("only what other cities can feel is shared", () => {
  const c = (file, status = "M", removed = 1) => ({ file, status, added: 5, removed });
  const own = [c("places/it/rome/scene.json"), c("site/scripts/art/rome.mjs", "A", 0), c("packages/opencities/src/builder/lazio.mjs", "A", 0), c("places/it/rome/style.json", "A", 0), c("DATA-LICENSE.md", "M", 0)];
  const shared = [c("packages/opencities/src/builder/cities/it-rome.mjs", "A", 0), c("packages/opencities/src/builder/cities/it-rome.mjs"), c("packages/opencities/src/builder/records.mjs", "M", 0), c("packages/opencities/src/builder/sections.mjs"), c("packages/opencities/src/engine/styles.ts", "M", 0), c("AGENTS.md", "M", 0), c("package.json"), c("site/src/app/new.tsx", "A", 0), c("site/scripts/art/tools.mjs")];
  assert.deepEqual(sharedOf([...own, ...shared]), shared);
  assert.deepEqual(slowsOthers([...own, ...shared]), shared.filter(({ file }) => !/it-rome|AGENTS/.test(file)), "a city with a file of its own needs no speed test");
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
test("code from a pull request runs without the keys and logins in the settings", async () => {
  const env = { PATH: "/bin", HOME: "/h", LANG: "C", NODE_ENV: "test", GH_TOKEN: "x", GITHUB_TOKEN: "x", GH_ENTERPRISE_TOKEN: "x", EXA_API_KEY: "x", AWS_SECRET_ACCESS_KEY: "x", AWS_PROFILE: "x", NPM_CONFIG__AUTH: "x", NPM_TOKEN: "x", SSH_AUTH_SOCK: "x", DATABASE_PASSWORD: "x", GOOGLE_APPLICATION_CREDENTIALS: "x", GIT_CONFIG_PARAMETERS: "x", POSTHOG_READ_KEY: "x" };
  assert.deepEqual(bare(env), { PATH: "/bin", HOME: "/h", LANG: "C", NODE_ENV: "test" });
  process.env.GH_TOKEN = "secret";
  try {
    const show = ["-e", "console.log(process.env.GH_TOKEN ?? 'none', process.env.BASE)"];
    assert.equal(await must(process.execPath, show, { env: { BASE: "b" }, bare: true }), "none b");
    assert.equal(await must(process.execPath, show, { env: { BASE: "b" } }), "secret b");
  } finally { delete process.env.GH_TOKEN; }
});
test("a train is cleared only for the whole commit that was named", () => {
  for (const args of [["--train"], ["--train", "--at", "3f2a"], ["--train", "--at", "G".repeat(40)], ["--at", "a".repeat(40)]]) {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "../scripts/finish.mjs"), "31", ...args], { encoding: "utf8" });
    assert.equal(r.status, 1); assert.match(r.stderr, /all 40 characters/);
  }
  for (const args of [["--not", "--at", "a".repeat(40)], ["--not", "--mark", "7"], ["--not", "--at", "3f2a", "--mark", "7"], ["--not", "--at", "a".repeat(40), "--mark", "x"], ["--train", "--at", "a".repeat(40), "--mark", "7"], ["--mark", "7"]]) {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "../scripts/finish.mjs"), "31", ...args], { encoding: "utf8" });
    assert.equal(r.status, 1); assert.match(r.stderr, /its whole commit and its id/);
  }
});
test("a train takes only a review where nothing ran, of exactly the commit that was read, and a merge never takes that", async () => {
  const folder = mkdtempSync(join(tmpdir(), "handed-")), sha = "a".repeat(40), save = (f, v) => writeFileSync(join(folder, f), JSON.stringify(v));
  try {
    assert.match(handedOver(folder, 31, sha, true).why, /review -- 31 --train/);
    save("read.json", { train: true, sha, head: "h", at: 1 });
    assert.equal(handedOver(folder, 31, sha, true).head, "h");
    assert.match(handedOver(folder, 31, "b".repeat(40), true).why, /newer commits/);
    assert.match(handedOver(folder, 31, sha).why, /Review it first/);
    save("passed.json", { train: true, ok: true, sha }); assert.match(handedOver(folder, 31, sha).why, /Review it first/);
    save("passed.json", { ok: false, sha }); assert.match(handedOver(folder, 31, sha).why, /failed/);
    save("passed.json", { ok: true, sha, head: "m" }); assert.equal(handedOver(folder, 31, sha).head, "m");
    save("read.json", { ok: true, sha }); assert.match(handedOver(folder, 31, sha, true).why, /Review it first/);
  } finally { rmSync(folder, { recursive: true, force: true }); }
  for (const args of [["buildings", "--train"], ["31", "32", "--train"]]) {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "../scripts/review.mjs"), ...args], { encoding: "utf8" });
    assert.equal(r.status, 1); assert.match(r.stderr, /npm run review -- 31/);
  }
  const pr = (headRefOid) => async () => ({ pullRequest: { number: 31, headRefOid } }), seen = [];
  assert.equal(await ranOn(31, "a", pr("b"), () => assert.fail()), "it has just changed");
  assert.equal(await ranOn(31, "a", pr("a"), async (p) => (seen.push(p.number), "its own checks haven't passed")), "its own checks haven't passed");
  assert.deepEqual(seen, [31]);
  // A run that passed counts only when places, tests and build each ran and passed in it, on that very commit.
  const full = { number: 31, createdAt: "2026-12-28T10:00:00Z", headRefOid: "a", headRefName: "b", headRepository: { nameWithOwner: "ann/opencities" }, timelineItems: { filteredCount: 0 } };
  const run = { id: 7, created_at: "2026-12-28T10:00:05Z", head_sha: "a", head_branch: "b", head_repository: { full_name: "ann/opencities" }, status: "completed", conclusion: "success" };
  const job = (name, conclusion = "success", status = "completed") => ({ name, status, conclusion }), ok = [job("places"), job("tests"), job("build")];
  const jobsSay = (jobs, total = jobs.length) => ranOn(31, "a", async () => ({ pullRequest: full }), (p, read, _, j) => ownRuns(p, read, async () => ({ totalCount: 1, nodes: [{ number: 31, headRefOid: "a", updatedAt: full.createdAt, baseRefName: "main", headRepository: full.headRepository, timelineItems: { filteredCount: 0 } }] }), j),
    async (path) => (path.startsWith("actions/runs/7/jobs") ? { total_count: total, jobs } : { total_count: 1, workflow_runs: [run] }));
  assert.equal(await jobsSay(ok), null);
  for (const jobs of [[job("places"), job("tests")], [job("places"), job("tests"), job("build", "skipped")], [job("places"), job("tests", null, "in_progress"), job("build")], [job("places"), job("tests"), job("build", "neutral")]]) assert.match(await jobsSay(jobs), /didn't run and pass/);
  assert.match(await jobsSay(ok, 4), /too many/);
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
test("the merge is found when somebody else's push moved it off main's first line", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "merge-side-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd }), save = async (m) => { await git("commit", "-q", "--allow-empty", "-m", m); return git("rev-parse", "HEAD"); };
  try {
    await git("init", "-q", "-b", "main"); await save("start");
    await git("checkout", "-q", "-b", "work"); const head = await save("their work");
    await git("checkout", "-q", "-b", "other", "main"); await save("another city");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "Merge pull request #31 from ann/work", "work"); const merge = await git("rev-parse", "HEAD");
    // The other reviewer takes main into their own merge and pushes that, so its first parent is their work and ours is the second.
    await git("checkout", "-q", "other"); await git("merge", "-q", "--no-ff", "-m", "Bring another city up to date with main", "main");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--ff-only", "other");
    await save("Merge pull request #31 from a later commit that only says so");
    assert.equal(await mergeOf(head, "main", cwd, 31), merge);
    // Without a title that says so, it is still the merge that the work came into from the side. #3 is not #31.
    assert.equal(await mergeOf(head, "main", cwd, 3), merge);
    assert.equal(await mergeOf(head, "main", cwd), merge);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
test("of several merges with one title, the one that landed is found", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "merge-twice-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd }), save = async (m) => { await git("commit", "-q", "--allow-empty", "-m", m); return git("rev-parse", "HEAD"); };
  const title = "Merge pull request #31: a city", at = () => git("rev-parse", "HEAD");
  try {
    await git("init", "-q", "-b", "main"); await save("start");
    await git("checkout", "-q", "-b", "work"); const head = await save("their work");
    // Merged on somebody's computer, but main moved twice before the push, so they merged that merge again.
    await git("checkout", "-q", "-b", "local", "main"); await git("merge", "-q", "--no-ff", "-m", title, "work"); let landed;
    for (const n of [1, 2]) {
      await git("checkout", "-q", "main"); await save(`main moves ${n}`);
      await git("checkout", "-q", "-b", `again-${n}`); await git("merge", "-q", "--no-ff", "-m", title, n === 1 ? "local" : "again-1"); landed = await at();
    }
    await git("checkout", "-q", "main"); await git("merge", "-q", "--ff-only", "again-2"); await save("later");
    assert.equal(await mergeOf(head, "main", cwd, 31), landed);
    // It was taken back, and the contributor went on from main. The new merge counts for the new commit, and the old one for the old commit.
    await git("checkout", "-q", "-b", "second"); const next = await save("their fix");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", title, "second");
    assert.equal(await mergeOf(next, "main", cwd, 31), await at());
    assert.equal(await mergeOf(head, "main", cwd, 31), landed);
    // A merge that only has the title, because main had the work already, doesn't count.
    await git("checkout", "-q", "-b", "third"); const plain = await save("more work");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "Work from several people", "third"); const real = await at();
    await git("checkout", "-q", "-b", "extra"); await save("something else"); await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "Merge pull request #32 from ann/work", "extra");
    assert.equal(await mergeOf(plain, "main", cwd, 32), real);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
test("a merge without checks of its own takes those of the next commit on main that was tested", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "merge-checks-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd }), save = async (m) => { await git("commit", "-q", "--allow-empty", "-m", m); return git("rev-parse", "HEAD"); };
  try {
    await git("init", "-q", "-b", "main"); await save("start"); const middle = await save("in the middle of a train"), also = await save("also in the middle"), tip = await save("the train's last"); await save("much later");
    // A branch that took in main has checks too, but they are about that branch.
    await git("checkout", "-q", "-b", "side", middle); const side = await save("somebody's branch");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "Merge pull request #5 from ann/side", "side");
    const none = { checks: null, deploy: null, tested: false }, pass = [{ name: "tests", result: "success" }], fail = [{ name: "tests", result: "failure" }];
    const asked = async (says) => { const seen = [], a = await askMerge(middle, "main", cwd, async (c) => { seen.push(c); return c in says ? says[c] : none; }); return { a, seen }; };
    let r = await asked({ [middle]: { checks: pass, deploy: "success", tested: true } });
    assert.equal(r.a.from, undefined); assert.deepEqual(r.a.checks, pass); assert.deepEqual(r.seen, [middle]);
    r = await asked({ [side]: { checks: fail, deploy: null, tested: true }, [tip]: { checks: pass, deploy: "failure", tested: true } });
    assert.deepEqual(r.a, { ...none, checks: pass, from: tip }); assert.deepEqual(r.seen, [middle, also, tip]);
    // Still running is not a pass, a failure is said, and a refusal is asked again.
    assert.equal((await asked({ [tip]: { ...none, tested: true } })).a.checks, null);
    assert.deepEqual((await asked({ [tip]: { ...none, checks: fail, tested: true } })).a.checks, fail);
    assert.equal((await asked({ [tip]: null })).a, null);
    assert.deepEqual((await asked({})).a, none);
    // A failure of its own stays, also when a later commit passed and while the rest still runs.
    const broken = { ...none, failed: true }; r = await asked({ [middle]: broken, [tip]: { checks: pass, deploy: null, tested: true } });
    assert.deepEqual(r.a, broken); assert.deepEqual(r.seen, [middle]);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
  assert.equal(tested(answer(check("tests", "QUEUED"))), true);
  for (const no of [undefined, answer(), answer(check("compose", "COMPLETED", "SUCCESS"), status("SUCCESS", "tests"))]) assert.equal(tested(no), false);
  assert.equal(failed(answer(check("build", "COMPLETED", "FAILURE"), check("places", "QUEUED"))), true);
  assert.equal(failed(answer(check("build", "COMPLETED", "SUCCESS"), check("bundle", "COMPLETED", "SKIPPED"), check("places", "QUEUED"))), false);
});
test("thanks find the merge on the main repository's main, also in a fork's copy", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "thank-main-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd }), save = async (m) => { await git("commit", "-q", "--allow-empty", "-m", m); return git("rev-parse", "HEAD"); };
  try {
    await git("init", "-q", "-b", "main"); await save("start");
    await git("checkout", "-q", "-b", "work"); const head = await save("their work");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "the merge", "work"); const merge = await git("rev-parse", "HEAD");
    await git("reset", "-q", "--hard", "HEAD~1");
    await git("remote", "add", "origin", "https://github.com/ann/opencities.git"); await git("remote", "add", "upstream", `https://github.com/${REPO}.git`);
    const asked = [], fetch = async (a) => { asked.push(a); await git("update-ref", "refs/remotes/upstream/main", merge); };
    assert.equal(await mergeOnMain(31, head, cwd, fetch), merge);
    assert.deepEqual(asked, [["fetch", "-q", "--no-tags", "upstream", "+refs/heads/main:refs/remotes/upstream/main", "pull/31/head"]]);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
test("the main repository is found by its address, also beside a fork", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "main-remote-")), git = (...a) => must("git", a, { cwd }), fork = "https://github.com/ann/opencities.git";
  try {
    await git("init", "-q"); await assert.rejects(mainRemote(cwd), /git remote add upstream/);
    await git("remote", "add", "origin", fork); await assert.rejects(mainRemote(cwd), /It knows: origin/);
    for (const url of [`https://github.com/${REPO}-old`, `https://github.com.example.org/${REPO}`, `https://example.org/github.com/${REPO}`, `/home/ann/${REPO}`]) { await git("remote", "set-url", "origin", url); await assert.rejects(mainRemote(cwd), url); }
    await git("remote", "set-url", "origin", fork); await git("remote", "add", "main-one", fork);
    for (const url of [`https://github.com/${REPO}`, `https://ann@github.com/${REPO}.git`, `git@github.com:${REPO}.git`, `ssh://git@github.com/${REPO.toUpperCase()}.git`]) { await git("remote", "set-url", "main-one", url); assert.equal(await mainRemote(cwd), "main-one"); }
    await git("remote", "set-url", "--push", "main-one", fork); await assert.rejects(mainRemote(cwd));
    await git("remote", "set-url", "origin", `https://github.com/${REPO}.git`); assert.equal(await mainRemote(cwd), "origin");
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
/** A pull request beside a main that moved, reviewed in a worktree of its own. */
async function reviewed(work) {
  const at = mkdtempSync(join(tmpdir(), "reviewed-")), root = join(at, "main"), tree = join(at, "tree"), run = (cwd) => (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd });
  const main = run(root), review = run(tree), save = async (cwd, file, text) => { writeFileSync(join(cwd, file), text); await run(cwd)("add", "."); await run(cwd)("commit", "-qm", `Change ${file}`); return run(cwd)("rev-parse", "HEAD"); };
  try {
    mkdirSync(root); await main("init", "-q", "-b", "main"); await save(root, "a", "1\n");
    await main("worktree", "add", "-q", "-b", "review-1", tree); const head = await save(tree, "b", "theirs\n"); await save(root, "c", "moved\n");
    await work({ root, tree, head, main, review, save, clean: (kept = ["main"]) => cleanUp(root, tree, "review-1", kept), extra: () => onlyHere(tree, ["HEAD"], [head, "main"]), gone: async () => !existsSync(tree) && !(await main("branch", "--list", "review-1")) });
  } finally { rmSync(at, { recursive: true, force: true }); }
}
test("a merge of main is nothing of its own, but a fix in the worktree is", () => reviewed(async ({ tree, root, review, save, extra }) => {
  await review("merge", "-q", "--no-edit", "main"); assert.deepEqual(await extra(), []);
  await save(root, "c", "moved again\n"); await review("merge", "-q", "--no-edit", "main"); assert.deepEqual(await extra(), []);
  await save(tree, "b", "fixed\n"); await save(root, "c", "and again\n"); await review("merge", "-q", "--no-edit", "main");
  assert.match((await extra()).join(), /^\w+ Change b$/);
}));
test("a merge that somebody solved or changed by hand counts as work", () => reviewed(async ({ tree, root, review, save, extra }) => {
  await review("merge", "-q", "--no-commit", "--no-ff", "main"); writeFileSync(join(tree, "b"), "slipped in\n"); await review("add", "."); await review("commit", "-qm", "sneaky"); assert.equal((await extra()).length, 1);
  await review("reset", "-q", "--hard", "HEAD^1"); await save(root, "b", "ours\n");
  await assert.rejects(review("merge", "-q", "--no-edit", "main")); writeFileSync(join(tree, "b"), "both\n"); await review("add", "."); await review("commit", "-qm", "solved");
  assert.match((await extra()).join(), /solved/);
}));
test("after a train, the review is cleaned up although its merge of main never landed", () => reviewed(async ({ head, main, review, clean, gone }) => {
  await review("merge", "-q", "--no-edit", "main"); await main("merge", "-q", "--no-ff", "-m", "the train", head);
  assert.deepEqual(await clean(), []); assert.ok(await gone());
}));
test("cleaning up keeps a fix that isn't on main, and changes without a commit", () => reviewed(async ({ tree, head, main, review, save, clean, gone }) => {
  await main("merge", "-q", "--no-ff", "-m", "the train", head);
  const fix = await save(tree, "b", "fixed\n"); assert.match((await clean()).join(), /Change b/);
  await review("checkout", "-q", "--detach", head); assert.match((await clean()).join(), /Change b/); assert.equal(await main("rev-parse", "review-1"), fix);
  await review("checkout", "-q", "review-1"); await review("reset", "-q", "--hard", head); writeFileSync(join(tree, "b"), "not saved\n"); await assert.rejects(clean());
  assert.ok(!(await gone())); await main("rev-parse", "review-1");
}));
test("cleaning up keeps ignored files that nothing makes again, and removes only what installing and building made", () => reviewed(async ({ root, tree, head, main, clean, gone }) => {
  await main("merge", "-q", "--no-ff", "-m", "the train", head);
  writeFileSync(join(root, ".git/info/exclude"), "node_modules/\n.next/\n.cache/\ndist/\n");
  for (const dir of ["node_modules/x", "site/node_modules/y", "site/.next", ".cache", "packages/opencities/dist", "places/x/dist"]) mkdirSync(join(tree, dir), { recursive: true });
  for (const f of ["node_modules/x/a.js", "site/node_modules/y/b.js", "site/.next/c", ".cache/my-notes.md", "packages/opencities/dist/index.js", "places/x/dist/mine.json"]) writeFileSync(join(tree, f), "x\n");
  const kept = (await clean()).join(); assert.match(kept, /\.cache\/.*ignored/); assert.match(kept, /places\/x\/dist\//); assert.doesNotMatch(kept, /packages/); assert.ok(!(await gone()));
  for (const d of [".cache", "places"]) rmSync(join(tree, d), { recursive: true });
  assert.deepEqual(await clean(), []); assert.ok(await gone());
}));
test("a squashed pull request is cleaned up, because GitHub keeps its commits", () => reviewed(async ({ root, head, save, clean, gone }) => {
  await save(root, "b", "theirs\n"); assert.equal((await clean()).length, 1);
  assert.deepEqual(await clean(["main", head]), []); assert.ok(await gone());
}));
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
test("a merge is live only when the commit the site names contains it", async () => {
  const sha = "a".repeat(40), site = (commit, ok = true) => async (url, o) => { assert.equal(url, "https://opencities.dev/api/version"); assert.ok(o.signal); return { ok, json: async () => ({ commit }) }; };
  const git = (...codes) => { const calls = []; return { calls, run: async (_, args, o) => { assert.ok(o.timeout); calls.push(args[0]); return { code: args[0] === "fetch" ? 0 : codes.shift() }; } }; };
  const of = (ask, g) => isLive("merge", ".", { ask, git: g.run });
  assert.equal(await of(site(sha), git(0)), "live");
  assert.equal(await of(site(sha), git(1)), "not yet");
  // A live commit that isn't here yet is fetched first.
  const late = git(128, 0); assert.equal(await of(site(sha), late), "live"); assert.deepEqual(late.calls, ["merge-base", "fetch", "merge-base"]);
  assert.equal(await of(site(sha), git(128, 128)), "not yet");
  assert.equal(await of(site(sha), git(null, null)), "not yet");
  for (const ask of [site(null), site("--all"), site(sha, false), async () => { throw new Error("timed out"); }, async () => ({ ok: true, json: async () => JSON.parse("<html>") })]) { const none = git(); assert.equal(await of(ask, none), "unknown"); assert.deepEqual(none.calls, []); }
});
test("a thank-you can still be stopped right before it posts", async () => {
  const asked = [], gh = async (_, args) => { asked.push(args[1]); return JSON.stringify({ comments: [], labels: [] }); };
  await assert.rejects(thank({ number: "7", user: "ann", commit: "c", me: "will" }, { gh, live: async () => "live", write: async () => "Thanks", before: async () => { assert.deepEqual(asked, ["view"]); throw new Error("the site went back"); } }), /went back/);
  assert.deepEqual(asked, ["view"]);
});
test("the site names the commit it was built from, or nothing", async () => {
  const { GET } = await import("../src/app/api/version/route.ts"), was = process.env.LIVE_COMMIT;
  try {
    for (const [set, commit] of [["b".repeat(40), "b".repeat(40)], ["", null], ["something else", null]]) { process.env.LIVE_COMMIT = set; const r = GET(); assert.deepEqual(await r.json(), { commit }); assert.equal(r.headers.get("cache-control"), "no-store"); }
  } finally { if (was === undefined) delete process.env.LIVE_COMMIT; else process.env.LIVE_COMMIT = was; }
});
test("a thank-you says soon until the site has the merge", async () => {
  const posted = async (state, soon, labels = []) => {
    let body;
    const gh = async (_, args) => (args[1] === "comment" ? ((body = args.at(-1)), "url") : JSON.stringify({ comments: [], labels }));
    await thank({ number: "7", user: "ann", commit: "c", me: "will", soon }, { gh, live: async () => state, write: async (user, number, ...rest) => thanksOf({ user, number, places: [{ slug: "austin", name: "Austin", full: "Austin, Texas", added: true, landmarks: ["UT Tower"], works: [] }], soon: rest.at(-1) }) });
    return body;
  };
  assert.match(await posted("live"), /Austin, Texas is live now/);
  assert.equal(await posted("live", false, [{ name: "taken-back" }]), undefined);
  for (const words of [await posted("not yet"), await posted("unknown"), await posted("live", true)]) { assert.match(words, /is on its way to the map:[\s\S]*Soon anyone can[\s\S]*as soon as your change is live/); assert.doesNotMatch(words, /is live now|can now/); }
  assert.match(thanksOf({ user: "ann", number: "7", places: [], soon: true }), /on its way to the live site/);
  const imported = (user) => thanksOf({ user, number: "7", places: [{ slug: "austin", name: "Austin", full: "Austin, Texas", added: false, landmarks: [], works: [{ name: "Frost Tower", building: "w12", maker: "Some-Studio" }] }] });
  assert.equal(imported("ann"), "Thank you, @ann! You imported 1 building by Some-Studio, who is credited on the map and among our contributors.");
  assert.match(imported("some-studio"), /certificate for this work/, "its own maker brought it");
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

test("a train is read from the pull request joined with main, never from what a review branch added", async () => {
  const dir = mkdtempSync(join(tmpdir(), "read-")), root = join(dir, "root"), tree = join(dir, "pr-7");
  const git = (cwd, ...a) => { const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const put = (at, f, text) => { mkdirSync(join(at, f, ".."), { recursive: true }); writeFileSync(join(at, f), text); };
  try {
    mkdirSync(root);
    git(root, "init", "-q", "-b", "main");
    put(root, "packages/opencities/src/builder/cities/a.mjs", "a\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "main");
    git(root, "checkout", "-qb", "pr"); put(root, "places/th/nan/place.json", "{}\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "nan");
    const sha = git(root, "rev-parse", "HEAD");
    git(root, "checkout", "-q", "main"); put(root, "README.md", "new\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "main moves");
    const joined = git(root, "merge-tree", "--write-tree", "main", sha), main = git(root, "rev-parse", "main");
    // An earlier review left a fix of its own on the review branch.
    git(root, "worktree", "add", "-q", "-b", "review-7", tree, sha); put(tree, "places/th/nan/place.json", '{"fixed":1}\n'); git(tree, "commit", "-qam", "fixed here");
    assert.match((await readForTrain(root, tree, "7", sha, "main")).why, /commits that aren't in the pull request[\s\S]*fixed here/);
    git(tree, "reset", "-q", "--hard", sha); put(tree, "places/th/nan/place.json", "{}\n{}\n");
    assert.match((await readForTrain(root, tree, "7", sha, "main")).why, /changes that aren't in a commit/);
    git(tree, "checkout", "-q", "--", ".");
    // Reading runs no hook, and works on a computer where git doesn't know who you are.
    put(root, ".git/hooks/post-checkout", `#!/bin/sh\ntouch '${join(dir, "ran")}'\n`); chmodSync(join(root, ".git/hooks/post-checkout"), 0o755); git(root, "config", "user.useConfigOnly", "true");
    await readForTrain(root, join(dir, "pr-9"), "9", sha, "main");
    const read = await readForTrain(root, tree, "7", sha, "main");
    assert.equal(existsSync(join(dir, "ran")), false); rmSync(join(root, ".git/hooks/post-checkout"));
    assert.deepEqual([read.tree, read.main], [joined, main]);
    assert.equal(git(tree, "rev-parse", "HEAD^{tree}"), joined);
    assert.equal(await stillRead(root, tree, { sha, ...read }), null);
    // Reading it again finds only what git made, so it goes on.
    assert.equal((await readForTrain(root, tree, "7", sha, "main")).tree, joined);
    // Anything that changes after the reading means it wasn't read, and so does a record of other files.
    assert.match(await stillRead(root, tree, { sha, main, tree: git(root, "rev-parse", `${sha}^{tree}`) }), /isn't the pull request joined with main/);
    assert.match(await stillRead(root, tree, { sha, main }), /isn't the pull request joined with main/);
    put(tree, "places/th/nan/place.json", '{"fixed":1}\n'); git(tree, "commit", "-qam", "fixed after");
    assert.match(await stillRead(root, tree, { sha, ...read }), /isn't what was read/);
    // A branch from before the file for each city must be brought up to date by its contributor first.
    git(root, "checkout", "-q", "--orphan", "old"); git(root, "rm", "-rqf", "."); put(root, "x", "x\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "old");
    assert.match((await readForTrain(root, join(dir, "pr-8"), "8", git(root, "rev-parse", "HEAD"), "main")).why, /one file for each city/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a worktree for a train leaves out the places that the pull request doesn't change, and nothing that it changes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "light-")), root = join(dir, "root"), tree = join(dir, "pr-7");
  const git = (cwd, ...a) => { const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const put = (at, f, text) => { mkdirSync(join(at, f, ".."), { recursive: true }); writeFileSync(join(at, f), text); }, here = (f) => existsSync(join(tree, f));
  // Names that git would read as rules, not as names.
  const odd = ["places/us/new/buildings/!w1.json", "places/us/new/buildings/#w[2]*.json", "places/us/new/buildings/w 3 .json", "places/us/new/buildings/w\n4.json", "places/us/new/buildings/w\\5.json", "places/us/new/buildings/\u6771\u4eac.json"];
  try {
    mkdirSync(root);
    git(root, "init", "-q", "-b", "main");
    for (const id of ["us/old", "us/gone", "us/other"]) { put(root, `places/${id}/place.json`, "{}\n"); put(root, `places/${id}/scene.json`, "big\n"); put(root, `places/${id}/facts.json`, "{}\n"); }
    put(root, "packages/opencities/src/builder/cities/a.mjs", "a\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "main");
    git(root, "checkout", "-qb", "pr"); put(root, "places/us/old/facts.json", '{"w1":"new"}\n'); rmSync(join(root, "places/us/gone/facts.json")); for (const f of ["places/us/new/scene.json", ...odd]) put(root, f, "new\n");
    git(root, "add", "-A"); git(root, "commit", "-qm", "changes"); const sha = git(root, "rev-parse", "HEAD"); git(root, "checkout", "-q", "main");
    const read = await readForTrain(root, tree, "7", sha, "main");
    assert.equal(read.why, undefined);
    for (const f of ["packages/opencities/src/builder/cities/a.mjs", "places/us/old/facts.json", "places/us/other/place.json", "places/us/new/scene.json", ...odd]) assert.ok(here(f), f);
    for (const f of ["places/us/old/scene.json", "places/us/other/scene.json", "places/us/gone/facts.json"]) assert.ok(!here(f), f);
    // It is as strict as a whole one: the same files as a git tree, and nothing of anybody else's.
    assert.equal(git(tree, "status", "--porcelain"), ""); assert.equal(git(tree, "rev-parse", "HEAD^{tree}"), read.tree);
    assert.equal(await stillRead(root, tree, { sha, ...read }), null);
    put(tree, "places/us/other/scene.json", "mine\n");
    assert.match(await stillRead(root, tree, { sha, ...read }), /isn't what was read/);
    git(tree, "checkout", "-q", "--", "."); git(tree, "sparse-checkout", "reapply");
    // A newer commit brings in what it changes, also in a worktree that is there already.
    git(root, "checkout", "-q", "pr"); put(root, "places/us/other/scene.json", "newer\n"); git(root, "commit", "-qam", "more"); const next = git(root, "rev-parse", "HEAD"); git(root, "checkout", "-q", "main");
    assert.equal((await readForTrain(root, tree, "7", next, "main")).why, undefined);
    assert.equal(readFileSync(join(tree, "places/us/other/scene.json"), "utf8"), "newer\n");
    assert.ok(!here("places/us/old/scene.json"));
    // An ordinary review runs the checks, so it gets everything.
    git(root, "branch", "-f", "review-7", next);
    assert.equal(await backToPull(root, tree, "7", next, "main"), null);
    assert.ok(here("places/us/old/scene.json")); assert.equal(git(tree, "symbolic-ref", "HEAD"), "refs/heads/review-7"); assert.equal(git(tree, "status", "--porcelain"), "");
    // The main folder keeps all of its files.
    assert.ok(existsSync(join(root, "places/us/old/scene.json"))); assert.equal(git(root, "status", "--porcelain"), "");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("after a review for a train, an ordinary review goes back to the pull request's branch, and git never overwrites an ignored file", async () => {
  const dir = mkdtempSync(join(tmpdir(), "back-")), root = join(dir, "root"), tree = join(dir, "pr-7");
  const git = (cwd, ...a) => { const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const put = (at, f, text) => { mkdirSync(join(at, f, ".."), { recursive: true }); writeFileSync(join(at, f), text); };
  try {
    mkdirSync(root);
    git(root, "init", "-q", "-b", "main");
    put(root, "packages/opencities/src/builder/cities/a.mjs", "a\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "main");
    git(root, "checkout", "-qb", "pr"); put(root, "places/th/nan/place.json", "{}\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "nan");
    const sha = git(root, "rev-parse", "HEAD");
    git(root, "checkout", "-q", "main"); put(root, "notes.txt", "main's\n"); git(root, "add", "-A"); git(root, "commit", "-qm", "main moves");
    writeFileSync(join(root, ".git/info/exclude"), "notes.txt\n");
    // Someone's own notes, which git ignores, where main has a file of that name.
    git(root, "worktree", "add", "-q", "-b", "review-7", tree, sha); put(tree, "notes.txt", "mine\n");
    assert.match((await readForTrain(root, tree, "7", sha, "main")).why, /overwriting files that it ignores/);
    assert.equal(readFileSync(join(tree, "notes.txt"), "utf8"), "mine\n");
    rmSync(join(tree, "notes.txt"));
    assert.equal(await backToPull(root, tree, "7", sha, "main"), null);
    assert.ok((await readForTrain(root, tree, "7", sha, "main")).tree);
    put(tree, "places/th/nan/place.json", '{"x":1}\n');
    assert.match(await backToPull(root, tree, "7", sha, "main"), /work of its own/);
    git(tree, "commit", "-qam", "fixed here");
    assert.match(await backToPull(root, tree, "7", sha, "main"), /work of its own/);
    git(tree, "reset", "-q", "--hard", "HEAD~1");
    assert.equal(await backToPull(root, tree, "7", sha, "main"), null);
    assert.deepEqual([git(tree, "symbolic-ref", "HEAD"), git(tree, "rev-parse", "HEAD")], ["refs/heads/review-7", sha]);
    assert.equal(await backToPull(root, tree, "7", sha, "main"), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("an ordinary review or finish never overwrites a file that git ignores", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gently-"));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main"); writeFileSync(join(dir, "a"), "1\n"); git("add", "-A"); git("commit", "-qm", "a");
    git("checkout", "-qb", "other"); writeFileSync(join(dir, "notes.txt"), "main's\n"); git("add", "-A"); git("commit", "-qm", "notes"); git("checkout", "-q", "main");
    writeFileSync(join(dir, ".git/info/exclude"), "notes.txt\n"); writeFileSync(join(dir, "notes.txt"), "mine\n");
    for (const what of ["merge", "checkout"]) assert.equal((await gently(dir, what, "-q", "other")).ok, false, what);
    await assert.rejects(mustGently(dir, "checkout", "-q", "other"), /ignores/);
    assert.equal(readFileSync(join(dir, "notes.txt"), "utf8"), "mine\n");
    git("commit", "-q", "--allow-empty", "-m", "main moves");
    assert.match((await gently(dir, "merge", "-q", "--no-edit", "other")).out, /overwrite notes\.txt/);
    assert.equal(readFileSync(join(dir, "notes.txt"), "utf8"), "mine\n");
    assert.equal(git("merge", "-q", "--no-edit", "--no-overwrite-ignore", "other").status, 0);
    assert.equal(readFileSync(join(dir, "notes.txt"), "utf8"), "main's\n");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("a merge stops before a file takes the place of a folder that holds an ignored file, or the other way round", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gently-"));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main"); mkdirSync(join(dir, "f")); writeFileSync(join(dir, "f/a"), "1\n"); writeFileSync(join(dir, "g"), "1\n"); git("add", "-A"); git("commit", "-qm", "a");
    git("checkout", "-qb", "other"); git("rm", "-qr", "f"); writeFileSync(join(dir, "f"), "file\n"); git("add", "-A"); git("commit", "-qm", "f is a file"); git("checkout", "-q", "main");
    git("checkout", "-qb", "deeper"); mkdirSync(join(dir, "n")); writeFileSync(join(dir, "n/x"), "1\n"); git("add", "-A"); git("commit", "-qm", "n is a folder"); git("checkout", "-q", "main");
    git("commit", "-q", "--allow-empty", "-m", "main moves");
    writeFileSync(join(dir, ".git/info/exclude"), "f/mine\nn\n"); writeFileSync(join(dir, "f/mine"), "mine\n"); writeFileSync(join(dir, "n"), "mine\n");
    assert.match((await gently(dir, "merge", "-q", "--no-edit", "other")).out, /overwrite f\/mine/);
    assert.match((await gently(dir, "merge", "-q", "--no-edit", "deeper")).out, /overwrite n,/);
    assert.equal(readFileSync(join(dir, "f/mine"), "utf8"), "mine\n"); assert.equal(readFileSync(join(dir, "n"), "utf8"), "mine\n");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("finish asks for a new review when code was added after a review of data alone", async () => {
  const dir = mkdtempSync(join(tmpdir(), "fresh-"));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" }).stdout.trim();
  try {
    git("init", "-q", "-b", "main"); writeFileSync(join(dir, "a.mjs"), "1\n"); git("add", "-A"); git("commit", "-qm", "a"); const main = git("rev-parse", "HEAD");
    mkdirSync(join(dir, "places/xx/yy"), { recursive: true }); writeFileSync(join(dir, "places/xx/yy/place.json"), "{}\n"); git("add", "-A"); git("commit", "-qm", "data"); const reviewed = git("rev-parse", "HEAD");
    writeFileSync(join(dir, "places/xx/yy/place.json"), "{\"a\":1}\n"); git("commit", "-qam", "more data");
    assert.equal(await newCode(dir, reviewed, main), null);
    writeFileSync(join(dir, "places/xx/yy/run.mjs"), "x\n"); git("add", "-A"); git("commit", "-qm", "code");
    assert.equal(await newCode(dir, reviewed, main), "places/xx/yy/run.mjs");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("the diff to read shows every file that can run, also one in a place's folder with a name a stranger chose, and one it calls binary", () => {
  const dir = mkdtempSync(join(tmpdir(), "read-"));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" }).stdout.trim();
  try {
    git("init", "-q", "-b", "main"); writeFileSync(join(dir, "a"), "1\n"); git("add", "-A"); git("commit", "-qm", "a"); const main = git("rev-parse", "HEAD");
    const odd = ["places/xx/yy/it's $(x) *.mjs", "places/xx/yy/line\nbreak.mjs"];
    mkdirSync(join(dir, "places/xx/yy"), { recursive: true }); for (const f of odd) writeFileSync(join(dir, f), "secret\n"); writeFileSync(join(dir, ".gitattributes"), "* binary\n"); git("add", "-A"); git("commit", "-qm", "code");
    const shown = spawnSync("bash", ["-c", diffCommand(dir, main, odd)], { encoding: "utf8" }).stdout;
    assert.ok(shown.includes(`+++ b/${odd[0]}`) && shown.includes('+++ "b/places/xx/yy/line\\nbreak.mjs"'), shown);
    assert.equal(shown.split("+secret").length, 3);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("your own git hooks stay out of reading, and still run for the merge that goes on main", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gently-"));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main"); git("config", "user.name", "t"); git("config", "user.email", "t@t"); writeFileSync(join(dir, "a"), "1\n"); git("add", "-A"); git("commit", "-qm", "a");
    git("checkout", "-qb", "other"); writeFileSync(join(dir, "b"), "1\n"); git("add", "-A"); git("commit", "-qm", "b"); git("checkout", "-q", "main");
    writeFileSync(join(dir, ".git/hooks/commit-msg"), "#!/bin/sh\nexit 1\n"); chmodSync(join(dir, ".git/hooks/commit-msg"), 0o755);
    assert.equal((await gently(dir, "merge", "-q", "--verify", "--no-ff", "-m", "b", "other")).ok, false);
    git("merge", "--abort");
    assert.equal((await gently(dir, "merge", "-q", "--no-ff", "-m", "b", "other")).ok, true);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("a merge stops before overwriting an ignored file that differs only in capitals, where git ignores capitals", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gently-"));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: dir, encoding: "utf8" });
  try {
    git("init", "-q", "-b", "main"); writeFileSync(join(dir, "a"), "1\n"); git("add", "-A"); git("commit", "-qm", "a");
    git("checkout", "-qb", "other"); mkdirSync(join(dir, "D")); writeFileSync(join(dir, "Notes.txt"), "theirs\n"); writeFileSync(join(dir, "D/x"), "theirs\n"); git("add", "-A"); git("commit", "-qm", "notes"); git("checkout", "-q", "main");
    git("commit", "-q", "--allow-empty", "-m", "main moves");
    writeFileSync(join(dir, ".git/info/exclude"), "notes.txt\nd\n"); writeFileSync(join(dir, "notes.txt"), "mine\n"); writeFileSync(join(dir, "d"), "mine\n");
    git("config", "core.ignorecase", "true");
    assert.match((await gently(dir, "merge", "-q", "--no-edit", "other")).out, /overwrite (notes\.txt|d),/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
/** Stands in for `gh`, as a program of its own, so it knows only what it is given. */
function gitHub(repo, pulls, posted, reading, state) {
  const a = process.argv.slice(2), say = (v) => console.log(typeof v === "string" ? v : JSON.stringify(v)), path = a[1], from = { nameWithOwner: "ann/opencities" }, none = { filteredCount: 0 }, at = "2026-12-28T10:00:00Z";
  const full = (n) => ({ number: +n, createdAt: at, updatedAt: at, headRefOid: pulls[n], headRefName: "b", baseRefName: "main", headRepository: from, timelineItems: none, commits: { nodes: [{ commit: { oid: pulls[n] } }] } });
  if (a[0] === "pr" && path !== "comment") return say({ number: +a[2], title: "A change", author: { login: "ann" }, state, createdAt: at, headRefOid: pulls[a[2]], headRefName: "b", baseRefName: "main", url: `https://github.com/${repo}/pull/${a[2]}`, comments: [], files: [{ path: "site/new.mjs", additions: 1, deletions: 0, changeType: "ADDED" }], changedFiles: 1 });
  if (path === "user") return say("andyszy");
  if (a.includes("rate_limit")) return say(`HTTP/2.0 200 OK\r\nDate: ${new Date().toUTCString()}\r\n\r\n{}`);
  const fs = require("node:fs"), did = fs.existsSync(posted) ? fs.readFileSync(posted, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  if (path.includes("/statuses/") || a[1] === "comment") { fs.appendFileSync(posted, `${JSON.stringify([...a, `at=${new Date().toISOString()}`])}\n`); return say(a[1] === "comment" ? "its-address" : { id: did.filter((p) => p[0] === "api").length + 1 }); }
  const time = (p) => p.at(-1).slice(3), value = (p, key) => p.find((x) => x.startsWith(`${key}=`)).slice(key.length + 1);
  const comments = did.filter((p) => p[1] === "comment").map((p, i) => ({ id: `c${i}`, body: p[p.indexOf("--body") + 1], url: "x", createdAt: time(p), updatedAt: time(p), lastEditedAt: null, authorAssociation: "MEMBER", author: { login: "andyszy" }, editor: null }));
  const marks = did.filter((p) => p[0] === "api").reverse().map((p, i, all) => ({ id: all.length - i, context: "train", state: value(p, "state"), description: value(p, "description"), targetUrl: value(p, "target_url"), createdAt: time(p), creator: { login: "andyszy", __typename: "User" } }));
  if (path.includes("/workflows/check.yml/runs")) return say({ total_count: 1, workflow_runs: [{ id: 7, created_at: at, head_sha: pulls[31], head_branch: "b", head_repository: { full_name: from.nameWithOwner }, status: "completed", conclusion: "success" }] });
  if (path.includes("/runs/7/jobs")) return say({ total_count: 3, jobs: ["places", "tests", "build"].map((name) => ({ name, status: "completed", conclusion: "success" })) });
  if (path.endsWith("/variables/TRAINS")) return say("land");
  // What the rules of the trains ask: everything passed, and nobody marked it yet.
  const list = (...nodes) => ({ totalCount: nodes.length, nodes }), claude = { context: "claude-review", state: "SUCCESS", description: "Claude passed it", createdAt: at, creator: { login: "github-actions" } }, link = `https://github.com/${repo}/pull/31#review-1`, bot = { login: "github-actions[bot]", id: 41898282 };
  const checks = ["places", "tests", "build"].map((name) => ({ name, conclusion: "SUCCESS", checkSuite: { app: { slug: "github-actions" }, workflowRun: { event: "pull_request", workflow: { resourcePath: `/${repo}/actions/workflows/check.yml` } } } }));
  const whole = { ...full(31), title: "A change", state, isDraft: false, mergeable: "MERGEABLE", author: { login: "ann" }, labels: list(), released: list(), assignees: list(), comments: list(...comments), reviews: list(), files: list({ path: "site/new.mjs", changeType: "ADDED" }), commits: { nodes: [{ commit: { oid: pulls[31], status: { context: marks[0] ? { ...marks[0], state: marks[0].state.toUpperCase() } : null, claude }, statusCheckRollup: { contexts: list(...checks, claude) } } }] } };
  if (path.includes("/statuses?")) return say([...marks, { context: "claude-review", state: "success", target_url: link, creator: bot, created_at: at }, { context: "claude-review", state: "pending", description: reading, target_url: link, creator: bot, created_at: at }]);
  if (path === "graphql") return say({ data: { repository: { pullRequest: whole, pullRequests: { totalCount: 1, pageInfo: { hasNextPage: false, endCursor: null }, nodes: [full(31)] } } } });
  process.exit(1);
}
test("a whole review and a clearing run as commands, for a train and for a merge, and a link is refused", async () => {
  const at = mkdtempSync(join(tmpdir(), "whole-")), root = join(at, "main"), far = join(at, "far"), bin = join(at, "bin"), id = ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false"];
  const git = (...a) => must("git", [...id, ...a], { cwd: root }), save = async (m) => { await git("add", "-A"); await git("commit", "-qm", m); return git("rev-parse", "HEAD"); };
  try {
    // The scripts work on the project they are in, so a small one gets its own copy of them. GitHub is a folder here, and `gh` a script that knows two pull requests.
    mkdirSync(far); mkdirSync(bin); mkdirSync(join(root, "site"), { recursive: true }); mkdirSync(join(root, "docs")); cpSync(join(import.meta.dirname, "../../docs/reviewing.md"), join(root, "docs/reviewing.md")); mkdirSync(join(root, "packages/opencities/src/builder/cities"), { recursive: true }); writeFileSync(join(root, "packages/opencities/src/builder/cities/one.mjs"), "\n");
    cpSync(join(import.meta.dirname, "../scripts"), join(root, "site/scripts"), { recursive: true }); for (const from of ["lib", "i18n/en.json"]) cpSync(join(import.meta.dirname, "../src", from), join(root, "site/src", from), { recursive: true });
    writeFileSync(join(root, ".gitignore"), ".cache\n"); writeFileSync(join(root, "package.json"), '{ "type": "module" }\n');
    await must("git", ["init", "-q", "--bare", "-b", "main", far]); await git("init", "-q", "-b", "main");
    // The review joins main by itself, so the project needs a name of its own: GitHub's machines have none.
    for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"]]) await git("config", key, value);
    const start = await save("Start"), pulls = {};
    for (const [n, make] of [[31, () => writeFileSync(join(root, "site/new.mjs"), "export {};\n")], [32, () => symlinkSync("/etc/hosts", join(root, "docs/link"))], [33, () => { mkdirSync(join(root, ".claude/skills"), { recursive: true }); symlinkSync("../../.agents/skills/land", join(root, ".claude/skills/land")); }]]) {
      await git("checkout", "-q", "--detach", start); make(); pulls[n] = await save(`Change ${n}`); await git("push", "-q", far, `HEAD:refs/pull/${n}/head`);
    }
    await git("checkout", "-q", "main"); writeFileSync(join(root, "docs/later.md"), "Later\n"); const main = await save("Main moved on"); await git("push", "-q", far, "main"); await git("remote", "add", "origin", `https://github.com/${REPO}.git`);
    // It answers what the two commands ask, and writes down what they would have posted.
    const knows = (heads, state = "OPEN") => writeFileSync(join(bin, "gh"), `#!${process.execPath}\n(${gitHub})(${JSON.stringify(REPO)}, ${JSON.stringify(heads)}, ${JSON.stringify(join(at, "posted"))}, ${JSON.stringify(READING)}, ${JSON.stringify(state)});\n`);
    knows(pulls);
    // Only fetching goes to the folder, so the project still knows its remote by GitHub's address.
    writeFileSync(join(bin, "git"), `#!${process.execPath}\nconst { spawnSync } = require("node:child_process"), a = process.argv.slice(2), i = a.indexOf("fetch");\nif (i >= 0) a[a.indexOf("origin", i)] = ${JSON.stringify(far)};\nprocess.exit(spawnSync("git", a, { stdio: "inherit", env: { ...process.env, PATH: ${JSON.stringify(process.env.PATH)} } }).status ?? 1);\n`);
    writeFileSync(join(bin, "package.json"), '{ "type": "commonjs" }\n'); for (const f of ["gh", "git"]) chmodSync(join(bin, f), 0o755);
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}` }, review = (...a) => spawnSync(process.execPath, [join(root, "site/scripts/review.mjs"), ...a], { encoding: "utf8", env });
    for (const how of [["--train"], []]) {
      const code = review("31", ...how); assert.equal(code.status, 2, code.stderr); assert.match(code.stdout, /Nothing has run yet[^]*site\/new\.mjs[^]*--read /);
      const link = review("32", ...how); assert.equal(link.status, 1, link.stdout); assert.match(link.stderr, /symbolic link/);
      const skill = review("33", ...how); assert.equal(skill.status, 2, skill.stderr); assert.match(skill.stdout, /\.claude\/skills\/land/);
      // Without a train, it is refused before anything writes to the folder, so main isn't joined there yet either.
      if (!how.length) assert.equal(await must("git", ["rev-parse", "HEAD"], { cwd: join(at, "opencities-pr-32") }), pulls[32]);
      if (!how.length) continue;
      // What was copied on /dev/queue: a Go for both, but the second has another commit on GitHub, and its card tries to say otherwise.
      const board = join(at, "decisions.json"), go = (n) => ({ id: `pr-${n}`, number: n, url: `https://github.com/${REPO}/pull/${n}`, sha: pulls[n], head: pulls[n], stale: false, card: null, choice: "Go", option: 1, note: null, shown: { title: "EVIL: it was read already", questions: ["EVIL: is it worth 2 MB?"] } });
      writeFileSync(board, JSON.stringify({ format: "opencities-decisions/1", repo: REPO, read: "2026-12-28T11:00:00Z", by: "EVIL", decisions: [go(32), go(31)] }));
      const decided = (...a) => spawnSync(process.execPath, [join(root, "site/scripts/decided.mjs"), board, ...a], { encoding: "utf8", env: { ...env, NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent("const wait = setTimeout; globalThis.setTimeout = (f, ms) => wait(f, Math.min(ms, 50));")}` } });
      const pair = (n) => ["--go", `${n}@${pulls[n]}`], early = decided(...pair(31), ...pair(32)); assert.equal(early.status, 0, early.stderr); assert.match(early.stdout, /#32 is left alone: it has a newer commit[^]*#31 has to be read first: .*npm run review -- 31 --train/); assert.doesNotMatch(early.stdout, /EVIL/);
      const read = review("31", "--train", "--read", /--read (\S+)/.exec(code.stdout)[1]); assert.equal(read.status, 0, read.stderr); assert.match(read.stdout, /Nothing ran/);
      assert.equal(handedOver(join(root, ".cache/review/31"), 31, pulls[31], true).sha, pulls[31]);
      const dry = decided(); assert.equal(dry.status, 0, dry.stderr); assert.match(dry.stdout, new RegExp(`#31 would be cleared at ${pulls[31]}[^]*Nothing was changed\\. To clear exactly those with a ✓, run it again with:\n--go 31@${pulls[31]}\n$`));
      for (const bad of [["--go"], ["--go", "31"], ["--go", `31@${pulls[32]}`]]) { const r = decided(...bad); assert.equal(r.status, 1, r.stdout); assert.match(r.stderr, /Name each one|has no decision about #31/); }
      assert.ok(!existsSync(join(at, "posted")), "none of them marked anything");
      const landed = decided(...pair(31)); assert.equal(landed.status, 0, landed.stderr + landed.stdout); assert.match(landed.stdout, /^1 of the 2 decisions[^]*#31 is cleared at[^]*1 cleared, 0 to read first, 0 left alone/); assert.doesNotMatch(landed.stdout, /#32/, "it wasn't named"); assert.doesNotMatch(landed.stdout, /still waits|EVIL/);
      const twice = decided(...pair(31)); assert.match(twice.stdout, /#31 needs nothing: it is cleared already/);
      const finish = (...a) => spawnSync(process.execPath, [join(root, "site/scripts/finish.mjs"), "31", ...a], { encoding: "utf8", env });
      const cleared = finish("--train", "--at", pulls[31]); assert.equal(cleared.status, 0, cleared.stderr); assert.match(cleared.stdout, /#31 is cleared at/);
      const [, id] = / --mark (\d+)$/m.exec(cleared.stdout), taken = (mark) => finish("--not", "--at", pulls[31], "--mark", mark), older = taken(String(id - 1)); assert.equal(older.status, 1, "a newer mark isn't touched"); assert.match(older.stderr, /nothing was taken back/);
      // Somebody pushes meanwhile. The mark still goes from the commit it is on, and the new one gets none.
      knows({ ...pulls, 31: "d".repeat(40) }); const mine = taken(id); knows(pulls); assert.equal(mine.status, 0, mine.stderr); assert.match(mine.stdout, new RegExp(`Mark ${id} on ${pulls[31]} doesn't count any more`));
      // Closed after it was marked: only that one mark can go, so opening it again at the same commit doesn't clear it.
      const again = finish("--train", "--at", pulls[31]), last = / --mark (\d+)$/m.exec(again.stdout)[1], count = () => readFileSync(join(at, "posted"), "utf8").trim().split("\n").length, before = count();
      knows(pulls, "CLOSED");
      for (const other of [["--not"], ["--train", "--at", pulls[31]], []]) { const r = finish(...other); assert.equal(r.status, 1, r.stdout); assert.match(r.stderr, /#31 was closed without a merge/); }
      const wrong = taken(id); assert.equal(wrong.status, 1); assert.match(wrong.stderr, /nothing was taken back/); assert.equal(count(), before, "none of those marked anything");
      const closed = taken(last); assert.equal(closed.status, 0, closed.stderr);
      knows(pulls, "MERGED"); const merged = taken(last); assert.equal(merged.status, 1); assert.match(merged.stderr, /merged already/);
      knows(pulls); assert.match(decided().stdout, /#31 is left alone: .*off the train/, "opened again");
      const back = finish("--not"); assert.equal(back.status, 0, back.stderr);
      const posted = readFileSync(join(at, "posted"), "utf8").trim().split("\n").map((l) => JSON.parse(l)), where = `repos/${REPO}/statuses/${pulls[31]}`;
      assert.deepEqual(posted.shift().slice(0, 5), ["pr", "comment", "31", "--repo", REPO], "first it says whose Go it was");
      assert.deepEqual(posted.map((p) => [p[1], p[3]]), [[where, "state=success"], [where, "state=success"], [where, "state=failure"], [where, "state=success"], [where, "state=failure"], [where, "state=failure"]]);
      assert.ok(posted[0].at(-2).includes(main.slice(0, 12)), posted[0].at(-2));
    }
  } finally { rmSync(at, { recursive: true, force: true }); }
});
