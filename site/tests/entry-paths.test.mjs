// `npm run review`, `finish`, `thank` and `ready`, run as commands to their ends, offline.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import test from "node:test";

const REPO = "william-wei-zhu/opencities", URL_ = `https://github.com/${REPO}.git`, SCRIPTS = JSON.parse(readFileSync(join(import.meta.dirname, "../../package.json"), "utf8")).scripts;
// The real git, found once with its own folder of helpers, whatever GIT_EXEC_PATH says here. Nothing below can find another command by its name.
const partsOf = (file) => { const { GIT_EXEC_PATH: _, ...env } = process.env; return spawnSync(file, ["--exec-path"], { env, encoding: "utf8" }).stdout?.trim() ?? ""; };
const [GIT, GIT_PARTS] = (process.env.PATH ?? "").split(delimiter).map((d) => resolve(d, "git")).filter((f) => existsSync(f)).map((f) => [f, partsOf(f)]).find(([, parts]) => parts && existsSync(join(parts, "git-receive-pack"))) ?? assert.fail("These tests need git.");

/** Stands in for `git`: what uses the network goes to the folder that plays GitHub, or doesn't run. */
function fakeGit({ far, url, real }) {
  const a = process.argv.slice(2);
  let i = 0;
  while (/^-/.test(a[i])) i += a[i] === "-c" || a[i] === "-C" ? 2 : 1;
  if (["fetch", "push", "pull", "clone", "ls-remote"].includes(a[i])) {
    for (let k = i + 1; k < a.length; k++) if (a[k] === "origin" || a[k] === url) a[k] = far;
    if (!a.includes(far) || a.some((x) => /github\.com|:\/\/|^[\w.-]+@[\w.-]+:/.test(x))) { console.error(`refused: git ${a.join(" ")}`); process.exit(97); }
  }
  process.exit(require("node:child_process").spawnSync(real, a, { stdio: "inherit" }).status ?? 1);
}
/** Stands in for `gh`. It knows pull request 31, which is merged once the folder's main holds it. */
function fakeGitHub({ far, repo, sha, comments }) {
  const { spawnSync } = require("node:child_process"), a = process.argv.slice(2), say = (v) => console.log(typeof v === "string" ? v : JSON.stringify(v)), git = (...x) => spawnSync("git", ["-C", far, ...x], { encoding: "utf8" });
  if (a[0] === "pr" && a[1] === "comment") { require("node:fs").appendFileSync(comments, a.at(-1)); return say("https://example.org/comment"); }
  if (a[0] === "pr") {
    const merged = git("merge-base", "--is-ancestor", sha, "main").status === 0;
    return say({ number: 31, title: "A change", author: { login: "ann" }, state: merged ? "MERGED" : "OPEN", mergeCommit: merged ? { oid: git("rev-parse", "main").stdout.trim() } : null, createdAt: "2026-12-28T10:00:00Z", headRefOid: sha, headRefName: "b", baseRefName: "main", url: `https://github.com/${repo}/pull/31`, comments: [], labels: [], files: [{ path: "site/new.mjs", additions: 1, deletions: 0, changeType: "ADDED" }], changedFiles: 1 });
  }
  if (a[1] === "user") return say("andyszy");
  if (a[1] === "graphql") return say({ data: { repository: { object: { statusCheckRollup: { contexts: { nodes: [{ __typename: "CheckRun", name: "tests", status: "COMPLETED", conclusion: "SUCCESS" }, { __typename: "StatusContext", context: "deploy", state: "SUCCESS" }] } } } } } });
  process.exit(1);
}
/** Stands in for `npm` and `npx`. It writes down what it was asked, and fails the command named in the file `fail`. */
function fakeNpm({ log, fail }) {
  const fs = require("node:fs"), a = process.argv.slice(2).join(" ");
  fs.appendFileSync(log, `${a}\n`);
  if (fs.existsSync(fail) && fs.readFileSync(fail, "utf8") === a) { console.log("something is broken"); process.exit(1); }
}
/** The live site, loaded before `finish`. Its waits for GitHub are cut short. */
function liveSite(far) {
  const { execFileSync } = process.getBuiltinModule("node:child_process"), real = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms, ...a) => real(f, ms === 6000 || ms === 30000 ? 10 : ms, ...a);
  globalThis.fetch = async (url) => {
    const { origin, pathname } = new URL(url);
    if (origin !== "https://opencities.dev") throw new Error(`offline: ${url}`);
    if (pathname === "/api/version") return Response.json({ commit: execFileSync("git", ["-C", far, "rev-parse", "main"], { encoding: "utf8" }).trim() });
    return new Response("/certificates/ann/31.jpg ann/31");
  };
}

/** A small project with its own copy of the scripts, a bare repository as GitHub, and pull request 31, which adds code. */
function project(t) {
  const at = realpathSync(mkdtempSync(join(tmpdir(), "entry-"))), root = join(at, "main"), far = join(at, "far"), bin = join(at, "bin"), log = join(at, "npm.log"), fail = join(at, "fail"), comments = join(at, "comments");
  t.after(() => rmSync(at, { recursive: true, force: true }));
  // Nothing else comes from whoever runs this: no token, no other git folder, and only the stand-ins as commands.
  const env = { PATH: bin, HOME: at, TMPDIR: at, GIT_EXEC_PATH: GIT_PARTS, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_ALLOW_PROTOCOL: "file" };
  const git = (...a) => { const r = spawnSync(GIT, a, { cwd: root, env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const write = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const save = (file, text) => { write(file, text); git("add", "-A"); git("commit", "-qm", file); return git("rev-parse", "HEAD"); };
  for (const f of ["site/scripts", "site/src/lib", "site/src/i18n", "docs/reviewing.md", ...["tour", "languages", "wikidata", "net"].map((n) => `packages/opencities/src/builder/${n}.mjs`), "packages/opencities/src/private.mjs"]) cpSync(join(import.meta.dirname, "../..", f), join(root, f), { recursive: true });
  mkdirSync(far); mkdirSync(bin);
  git("init", "-q", "--bare", "-b", "main", far); git("init", "-q", "-b", "main");
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"]]) git("config", key, value);
  write(".gitignore", ".cache\n"); write("package.json", '{ "type": "module" }\n'); write("packages/opencities/src/builder/cities/one.mjs", "\n");
  const start = save("docs/start.md", "Start\n");
  git("checkout", "-q", "--detach"); const sha = save("site/new.mjs", "export {};\n"); git("push", "-q", far, "HEAD:refs/pull/31/head");
  git("checkout", "-q", "main"); git("push", "-q", far, "main"); git("remote", "add", "origin", URL_);
  const fake = (name, fn, given) => { writeFileSync(join(bin, name), `#!${process.execPath}\n(${fn})(${JSON.stringify(given)});\n`); chmodSync(join(bin, name), 0o755); };
  writeFileSync(join(bin, "package.json"), '{ "type": "commonjs" }\n');
  fake("git", fakeGit, { far, url: URL_, real: GIT }); fake("gh", fakeGitHub, { far, repo: REPO, sha, comments }); for (const n of ["npm", "npx"]) fake(n, fakeNpm, { log, fail });
  writeFileSync(join(at, "live.mjs"), `(${liveSite})(${JSON.stringify(far)});\n`);
  // Run as package.json says. Older versions of Node read TypeScript only when the command asks for it, so every version does here.
  const command = (name, ...a) => { const [node, ...rest] = SCRIPTS[name].split(" "); assert.equal(node, "node"); return spawnSync(process.execPath, ["--no-experimental-strip-types", "--import", join(at, "live.mjs"), ...rest, ...a], { cwd: root, env, encoding: "utf8", timeout: 60_000 }); };
  const asked = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : []);
  return { at, root, far, tree: join(at, "opencities-pr-31"), sha, start, fail, comments, git, write, save, command, asked, main: () => git("-C", far, "rev-parse", "main") };
}
/** Main moves on, on GitHub. */
const move = (p, file) => { p.save(file, `${file}\n`); p.git("push", "-q", p.far, "HEAD:main"); return p.main(); };
/** Reviews pull request 31 as a person does: reads what it names, then runs it again with `--read`. */
function reviewed(p) {
  const first = p.command("review", "31");
  assert.equal(first.status, 2, first.stderr); assert.deepEqual(p.asked(), []);
  return p.command("review", "31", "--read", /--read (\S+)/.exec(first.stdout)[1]);
}
const CHECKS = ["ci --no-audit --no-fund", "run -s typecheck -w site", "test"];

test("a review that passes is recorded, and finish merges it, pushes, asks the live site and cleans up", (t) => {
  const p = project(t), cache = join(p.root, ".cache/review/31"), early = p.command("finish", "31");
  assert.equal(early.status, 1, early.stdout); assert.match(early.stderr, /Review it first: npm run review -- 31/); assert.equal(p.main(), p.start);
  move(p, "docs/before.md");
  const review = reviewed(p);
  assert.equal(review.status, 0, review.stdout + review.stderr); assert.match(review.stdout, /Every check passes\. Report: [^]*Worktree: /);
  const passed = JSON.parse(readFileSync(join(cache, "passed.json"), "utf8"));
  assert.deepEqual([passed.ok, passed.sha, passed.code, passed.changed], [true, p.sha, true, ["site/new.mjs"]]);
  assert.match(readFileSync(join(cache, "report.md"), "utf8"), /- ✓ tests[^]*When it is good: npm run finish -- 31/);
  assert.deepEqual(p.asked().sort(), CHECKS);
  // Main moves once more, so finish joins it and runs the checks again before it merges.
  const main = move(p, "docs/after.md"), finish = p.command("finish", "31", "--trailer", "Key: value");
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout, /checks run again[^]*✓ merged and pushed\n✓ live\n✓ https:\/\/opencities\.dev\/contributors\/ann\/31\n✓ on the contributors page\n✓ thanked: [^]*✓ checks on main\n✓ cleaned up/);
  assert.deepEqual(p.asked().sort(), [...CHECKS, ...CHECKS].sort());
  const [merge, first, second, ...more] = p.git("-C", p.far, "rev-list", "--parents", "-1", "main").split(" ");
  assert.deepEqual([first, more], [main, []]);
  p.git("merge-base", "--is-ancestor", passed.head, second); p.git("merge-base", "--is-ancestor", p.sha, second);
  assert.equal(p.git("-C", p.far, "log", "-1", "--format=%B", merge), "Merge pull request #31 from ann/b\n\nA change\n\nKey: value");
  assert.match(readFileSync(p.comments, "utf8"), /Thank you, @ann![^]*contributors\/ann\/31/);
  const thanks = p.command("thank", "31", "--show");
  assert.equal(thanks.status, 0, thanks.stderr); assert.match(thanks.stdout, /^#31\nThank you, @ann![^]*contributors\/ann\/31/);
  assert.deepEqual([existsSync(p.tree), existsSync(cache), p.git("branch", "--list", "review-31")], [false, false, ""]);
});
test("a review with a failing check records the failure, and finish won't merge it", (t) => {
  const p = project(t);
  writeFileSync(p.fail, "test");
  const review = reviewed(p);
  assert.equal(review.status, 1, review.stderr); assert.doesNotMatch(review.stderr, /Error/); assert.match(review.stdout, /✗ tests[^]*1 to fix\. Report: [^]*Worktree: /);
  assert.equal(JSON.parse(readFileSync(join(p.root, ".cache/review/31/passed.json"), "utf8")).ok, false);
  assert.match(readFileSync(join(p.root, ".cache/review/31/report.md"), "utf8"), /### tests[^]*something is broken/);
  const finish = p.command("finish", "31");
  assert.equal(finish.status, 1, finish.stdout); assert.match(finish.stderr, /Something failed in the review/); assert.equal(p.main(), p.start);
});
test("ready stops when main has moved, and otherwise writes the description and says what fails", (t) => {
  const p = project(t), place = "places/us/portland", head = () => p.git("rev-parse", "HEAD");
  p.write(`${place}/place.json`, JSON.stringify({ name: "Portland", region: "Maine", counts: { drawn: 2 }, landmarks: [{ id: "w1", name: "Head Light" }] }));
  p.write(`${place}/buildings/w1.json`, JSON.stringify({ name: "Head Light", facts: { height: { value: 24, source: "https://example.org/light" } } }));
  const mine = p.save(`${place}/facts.json`, "{}\n");
  p.git("checkout", "-q", "--detach", p.start); move(p, "docs/theirs.md"); p.git("checkout", "-q", "--detach", mine);
  const behind = p.command("ready", "us/portland");
  assert.equal(behind.status, 1, behind.stdout); assert.match(behind.stderr, /Main has changed since you started/); assert.deepEqual(p.asked(), []);
  p.git("merge", "-q", "--no-edit", p.main());
  assert.notEqual(head(), mine);
  writeFileSync(p.fail, `run -s check -- ${place}`);
  const ready = p.command("ready", "places/us/portland/");
  // A crash also leaves 1, so look for one.
  assert.equal(ready.status, 1, ready.stderr); assert.doesNotMatch(ready.stderr, /Error/);
  assert.match(ready.stdout, /added the missing name of Head Light[^]*✗ check us\/portland\nsomething is broken[^]*Not ready yet/);
  const said = () => readFileSync(join(p.root, ".cache/ready/us-portland/pull-request.md"), "utf8");
  assert.match(said(), /Portland, Maine: 2 buildings[^]*1\. Head Light[^]*\| Head Light \| 24 m \| https:\/\/example\.org\/light \|[^]*- \[ \] check us\/portland[^]*- \[x\] tests/);
  assert.doesNotMatch(said(), /speed/i, "a place needs no speed test");
  assert.ok(!p.asked().some((a) => /prepare-data|next/.test(a)), "no site is started");
  p.save("packages/opencities/src/engine/view.ts", "// Every place draws with this.\n");
  assert.equal(p.command("ready", "us/portland").status, 1);
  assert.match(said(), /## Load speed[^]*Not measured[^]*- \[ \] speed/, "shared code still needs one");
});
