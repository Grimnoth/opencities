// Brings speed tests to the Mac mini and their numbers back. It runs every ten minutes in the account that is signed in to GitHub, so it never
// opens, unpacks or runs what it brings: that is run.mjs, in an account of its own. setup.sh installs a copy that only an
// administrator can change, so a merge to main can't change what runs here.
//   node fetch.mjs            one turn: the daily round of main if due, otherwise the next pull request
//   node fetch.mjs --check    says whether everything it needs works, and times nothing
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { clean } from "../speed-result.mjs";

const REPO = "william-wei-zhu/opencities", HOME = "/Library/OpenCitiesSpeed", IN = join(HOME, "in"), STATE = join(HOME, "state"), START = join(HOME, "start"), USER = "ocspeed";
const TOOLS = join(process.env.HOME ?? "", "opencities/tools"), LOCK = join(TOOLS, "lock"), LARGEST = 1.5e9, LONGEST = 90 * 60;

/**
 * Whether a maintainer added the label after the newest push, so to the version that they read. `pushes` is the activity of the author's branch, newest first.
 * Both times are GitHub's own. A commit's date is the author's, and an old version that comes back has an old run, so neither counts.
 */
export function labeledSince(head, events, pushes) {
  const labels = events.filter((e) => e.event === "labeled" && e.label?.name === "speed-test").map((e) => Date.parse(e.created_at));
  return pushes[0]?.after === head && Math.max(...labels) > Date.parse(pushes[0].timestamp);
}

/** The bundle to time now, or null. Only the individual pull request from `latest` says whether it conflicts with main. */
export function next(artifacts, pulls, done, read, latest, now = Date.now()) {
  const queue = [], seen = new Set();
  for (const a of [...artifacts].sort((x, y) => y.id - x.id)) {
    if (a.expired || a.name !== "speed-test") continue;
    const pull = pulls.find((p) => p.head.sha === a.workflow_run?.head_sha && p.base.ref === "main");
    if (!pull || seen.has(pull.number) || !pull.head.repo) continue;
    // A rerun or a push back to the same commit can leave an older pack behind.
    seen.add(pull.number);
    const created = Date.parse(a.created_at);
    if (done.includes(a.id) || a.size_in_bytes > LARGEST || !Number.isFinite(created) || now - created < 10 * 60_000) continue;
    const has = (name) => pull.labels.some((l) => l.name === name);
    if (pull.head.repo.full_name !== REPO && !has("speed-test")) continue;
    const rank = has("hold") ? 2 : pull.draft ? 1 : 0;
    queue.push({ id: a.id, pull, rank, first: has("goes-first"), created });
  }
  queue.sort((a, b) => a.rank - b.rank || b.first - a.first || a.created - b.created || a.id - b.id);
  for (const { id, pull } of queue) {
    let live;
    try { live = latest(pull); } catch {
      console.warn(`Could not check pull request ${pull.number}; trying again next turn`);
      continue;
    }
    if (live.mergeable !== true || live.state !== "open" || live.base.ref !== "main" || live.head.sha !== pull.head.sha) continue;
    // Somebody who can write here made the branch, or a maintainer read this version and added the label.
    if (live.head.repo?.full_name !== REPO && !(live.head.repo && live.labels.some((l) => l.name === "speed-test") && read(live))) continue;
    return { id, pr: live.number, head: live.head.sha };
  }
  return null;
}

/** The daily round of main to time now, or null. Anybody's pull request can make a pack with this name, so what counts is the run that made it. `runOf` asks GitHub about one. */
export function nextRound(artifacts, done, runOf, now = Date.now()) {
  for (const a of [...artifacts].sort((x, y) => y.id - x.id)) {
    const from = a.workflow_run;
    if (a.expired || a.name !== "daily-round" || a.size_in_bytes > LARGEST || from?.head_branch !== "main" || from.head_repository_id !== from.repository_id) continue;
    const run = runOf(from.id);
    if (run.path !== ".github/workflows/daily-round.yml" || !["schedule", "workflow_dispatch"].includes(run.event)) continue;
    // Only the newest, and only on its own day. An old one says nothing about today.
    return done.includes(a.id) || now - Date.parse(a.created_at) > 12 * 3_600_000 ? null : { id: a.id, round: true, head: from.head_sha };
  }
  return null;
}

/** One more start of a job. A download that fails gets two more chances, and then the next job has its turn. */
export function another(starts, id) {
  const now = Object.fromEntries([...Object.entries(starts).filter(([k]) => k !== String(id)).slice(-50), [id, (starts[id] ?? 0) + 1]]);
  return { starts: now, last: now[id] >= 3 };
}

const gh = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 1 << 28, timeout: 60_000 }));
/** Asks GitHub about a fork's pull request. Without an answer it isn't timed, and the next turn asks again. */
function read({ number, head }) {
  try {
    const events = [];
    for (let page = 1; page <= 20; page++) { const list = gh(`repos/${REPO}/issues/${number}/events?per_page=100&page=${page}`); events.push(...list); if (list.length < 100) break; }
    return labeledSince(head.sha, events, gh(`repos/${head.repo.full_name}/activity?per_page=1&ref=${encodeURIComponent(`refs/heads/${head.ref}`)}`));
  } catch { return false; }
}
const other = (what, options) => spawnSync("/usr/bin/sudo", ["-n", "-u", USER, START, what], { cwd: "/", ...options });

/** The lines of a round, if they are about the version that we fetched. GitHub checks every line again, with `checked` in round.mjs. */
export function roundOf(answer, commit) {
  const lines = answer?.timings;
  if (!Array.isArray(lines) || lines.length !== 9 || !lines.every((t) => t?.commit === commit) || JSON.stringify(lines).length > 20_000) throw new Error("Not the round that was asked for");
  return lines;
}

/** The test program from main, one file at a time, because the whole project is gigabytes. It only ever runs in the other account. */
function program() {
  const main = gh(`repos/${REPO}/git/ref/heads/main`).object.sha;
  const files = ["frames", "frame-sandbox", "frame-stats", "new-shaders", "mini/run"].map((f) => `site/scripts/${f}.mjs`);
  const texts = files.map((f) => execFileSync("gh", ["api", "-H", "Accept: application/vnd.github.raw+json", `repos/${REPO}/contents/${f}?ref=${main}`], { maxBuffer: 1 << 24, timeout: 60_000 }));
  rmSync(join(IN, "site"), { recursive: true, force: true });
  mkdirSync(join(IN, "site/scripts/mini"), { recursive: true });
  files.forEach((f, i) => writeFileSync(join(IN, f), texts[i], { mode: 0o644 }));
}

/** One test at a time, also with the ones that people start. A lock that this program left behind when it was stopped goes. */
function locked() {
  const by = join(LOCK, "fetch-pid");
  if (existsSync(by)) { try { process.kill(Number(readFileSync(by, "utf8")), 0); } catch { rmSync(LOCK, { recursive: true }); } }
  try { mkdirSync(LOCK); } catch { return false; }
  writeFileSync(by, String(process.pid));
  return true;
}

export function nextJob(done, api, now = Date.now()) {
  const packs = (name, page = 1) => api(`repos/${REPO}/actions/artifacts?name=${name}&per_page=100&page=${page}`).artifacts;
  try {
    const round = nextRound(packs("daily-round"), done, (id) => api(`repos/${REPO}/actions/runs/${id}`), now);
    if (round) return round;
  } catch {
    console.warn("Could not check the daily round; trying again next turn");
  }
  const tests = [], pulls = [];
  for (let page = 1; page <= 5; page++) {
    const list = packs("speed-test", page);
    tests.push(...list);
    if (list.length < 100 || list.every((a) => a.expired)) break;
  }
  if (tests.some((a) => !a.expired && !done.includes(a.id))) for (let page = 1; page <= 10; page++) { const list = api(`repos/${REPO}/pulls?state=open&per_page=100&page=${page}`); pulls.push(...list); if (list.length < 100) break; }
  return next(tests, pulls, done, read, (p) => api(`repos/${REPO}/pulls/${p.number}`), now);
}

function turn() {
  const kept = (name, none) => { try { return JSON.parse(readFileSync(join(STATE, name), "utf8")); } catch { return none; } }, keep = (name, what) => writeFileSync(join(STATE, name), JSON.stringify(what));
  const done = kept("done.json", []), starts = kept("starts.json", {}), finish = (id) => keep("done.json", [...done, id].slice(-500));
  const job = nextJob(done, gh);
  if (!job) return;
  if (!locked()) return console.log("Another test is running");
  try {
    if (spawnSync("/bin/bash", [join(TOOLS, "quiet.sh")], { stdio: ["ignore", 2, 2] }).status !== 0) return console.log("The computer is busy");
    console.log(`${job.round ? "The daily round" : `Pull request ${job.pr}`}, ${job.head}`);
    const start = another(starts, job.id);
    keep("starts.json", start.starts);
    if (start.last) finish(job.id);
    program();
    const zip = join(IN, "bundle.zip"), fd = openSync(`${zip}.part`, "w", 0o644);
    try { execFileSync("gh", ["api", `repos/${REPO}/actions/artifacts/${job.id}/zip`], { stdio: ["ignore", fd, 2], timeout: 1_800_000 }); } finally { closeSync(fd); }
    chmodSync(`${zip}.part`, 0o644);
    renameSync(`${zip}.part`, zip);
    // Once only, also when it fails: a page that crashes the test would otherwise keep the computer busy for good.
    finish(job.id);
    // This account can't stop a program of the other one, so a second program asks for that when the time is up.
    const alarm = spawn("/bin/sh", ["-c", `sleep ${LONGEST}; exec /usr/bin/sudo -n -u ${USER} ${START} stop`], { stdio: "ignore", detached: true });
    let ran;
    try { ran = other(job.round ? "round" : "run", { encoding: "utf8", stdio: ["ignore", "pipe", 2], maxBuffer: 1 << 20 }); } finally { try { process.kill(-alarm.pid); } catch { /* It has rung. */ } }
    if (ran.status !== 0) return console.log(`The test failed: ${ran.error?.code ?? ran.status}`);
    const inputs = job.round ? { kind: "round", result: JSON.stringify({ timings: roundOf(JSON.parse(ran.stdout), job.head) }) } : { result: JSON.stringify(clean({ ...JSON.parse(ran.stdout), pr: job.pr, head: job.head })) };
    execFileSync("gh", ["api", "-X", "POST", `repos/${REPO}/actions/workflows/speed-result.yml/dispatches`, "--input", "-"], { input: JSON.stringify({ ref: "main", inputs }), timeout: 60_000 });
    console.log("Sent");
  } finally {
    other("stop");
    rmSync(join(IN, "bundle.zip"), { force: true });
    rmSync(join(IN, "bundle.zip.part"), { force: true });
    rmSync(LOCK, { recursive: true, force: true });
  }
}

function check() {
  const say = (what, ok) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) process.exitCode = 1; };
  const works = (f) => { try { return f() !== false; } catch { return false; } };
  // Without a sign-in GitHub answers too, because the project is public, but it doesn't say what this account may do.
  let may;
  try { may = gh(`repos/${REPO}`).permissions; } catch (e) { console.log(`     ${String(e.stderr || e.message).split("\n")[0]}`); }
  say(`GitHub answers with this account's sign-in${may ? "" : ", which can't be opened from here"}`, may?.push === true);
  say("the test program comes from main", works(program));
  say("the test account starts", works(() => other("check", { stdio: "inherit" }).status === 0));
  say("the other tests' lock and quiet check are there", existsSync(TOOLS) && existsSync(join(TOOLS, "quiet.sh")));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(new Date().toISOString());
  if (process.argv[2] === "--check") check(); else turn();
}
