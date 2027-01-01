// Read the two lists without taking the lock or starting a test. See docs/queues.md.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { labeledSince, next } from "./fetch.mjs";

const TOOLS = join(homedir(), "opencities/tools"), BOX = "/Library/OpenCitiesSpeed";
const OURS = "william-wei-zhu/opencities", REPO = `repos/${OURS}`;
const list = (items) => items.length ? `\n  ${items.join("\n  ")}` : "";
function github(args) {
  try {
    return execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28, timeout: 60_000, stdio: ["ignore", "pipe", "pipe"] });
  } catch (cause) {
    throw new Error("GitHub refused, automatic line unknown", { cause });
  }
}
const gh = (path) => JSON.parse(github(["api", path]));

export function manual(text, finished) {
  const jobs = [];
  for (const line of text.split("\n")) {
    const [kind, label, script] = line.trim().split(/\s+/);
    if (!script || kind.startsWith("#") || /(^|\/)(gap|gapfirst|pause)\.sh$/.test(script)) continue;
    const id = `${kind}-${label}`;
    if (!finished(id)) jobs.push(id);
  }
  return jobs;
}

function pages(path, pick, most) {
  const all = [];
  for (let page = 1; page <= most; page++) {
    const list = pick(gh(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`));
    all.push(...list);
    if (list.length < 100) break;
  }
  return all;
}

function read({ number, head }) {
  return labeledSince(head.sha, pages(`${REPO}/issues/${number}/events`, (list) => list, 20),
    gh(`repos/${head.repo.full_name}/activity?per_page=1&ref=${encodeURIComponent(`refs/heads/${head.ref}`)}`));
}

export function automatic(artifacts, pulls, done, approved, detail, now = Date.now()) {
  // Ask the picker repeatedly with the same answers and clock, as if each pick had finished.
  const details = new Map(), labels = new Map();
  // next skips a failed lookup. A count must instead say that the whole line is unknown.
  let failure;
  const latest = (pull) => {
    if (failure) return {};
    if (!details.has(pull.number)) {
      try { details.set(pull.number, detail(pull)); }
      catch (error) { failure = error; return {}; }
    }
    return details.get(pull.number);
  };
  const checked = (pull) => {
    if (!labels.has(pull.number)) labels.set(pull.number, approved(pull));
    return labels.get(pull.number);
  };
  const taken = [...done], ready = [];
  for (let pick; (pick = next(artifacts, pulls, taken, checked, latest, now)); taken.push(pick.id)) ready.push(pick.pr);
  if (failure) throw failure;

  const seen = new Set(ready), waiting = [];
  for (const pack of [...artifacts].sort((a, b) => b.id - a.id)) {
    if (pack.expired || pack.name !== "speed-test") continue;
    const pull = pulls.find((p) => p.head.sha === pack.workflow_run?.head_sha && p.base.ref === "main");
    if (!pull || seen.has(pull.number)) continue;
    seen.add(pull.number);
    if (done.includes(pack.id)) continue;
    const live = details.get(pull.number);
    let why;
    if (!pull.head.repo) why = "the source repository is gone";
    else if (pack.size_in_bytes > 1.5e9) why = "the pack is too large";
    else if (!Number.isFinite(Date.parse(pack.created_at))) why = "the pack has no valid date";
    else if (now - Date.parse(pack.created_at) < 600_000) why = "the pack is under ten minutes old";
    else if (live && (live.state !== "open" || live.base.ref !== "main" || live.head.sha !== pull.head.sha)) continue;
    else if (live?.mergeable === false) why = "conflicts with main";
    else if (live?.mergeable === null) why = "GitHub hasn't worked out whether it conflicts yet";
    else if (pull.head.repo.full_name !== OURS) why = "the fork needs the speed-test label for this commit";
    else why = "passed over for another reason: see next() in fetch.mjs";
    waiting.push([pull.number, why]);
  }
  return { ready, waiting };
}

function optional(path) {
  try { return readFileSync(path, "utf8"); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
}

export function header(log) {
  const turn = log?.split(/^\d{4}-\d\d-\d\dT/m).at(-1);
  return turn?.match(/^(?:Pull request \d+|The daily round), [a-f0-9]{40}$/m)?.[0]
    ?? "automatic test starting (the same pull request may still appear under tests that can run; don't count it twice)";
}

function running() {
  if (!existsSync(join(TOOLS, "lock"))) return "nothing";
  const pid = optional(join(TOOLS, "lock/fetch-pid"));
  if (!pid) return `a job added by hand; last log entry: ${optional(join(TOOLS, "logs/order.txt"))?.trim().split("\n").at(-1) || "unknown"}`;
  try { process.kill(Number(pid), 0); }
  catch (error) { if (error.code === "ESRCH") return "nothing (stale automatic lock)"; throw error; }
  return header(optional(join(BOX, "log.txt")));
}

function local() {
  const active = running();
  if (process.argv[2] === "--snapshot") {
    const done = JSON.parse(optional(join(BOX, "state/done.json")) ?? "[]");
    return console.log(JSON.stringify({ done, head: active.match(/^Pull request \d+, ([a-f0-9]{40})$/)?.[1] }));
  }
  const jobs = manual(readFileSync(join(TOOLS, "queue.txt"), "utf8"), (id) => existsSync(join(TOOLS, "done", id)));
  console.log(`Running now: ${active}
Jobs added by hand: ${jobs.length}${list(jobs)}
A job added by hand stays in the list until it ends. These are jobs, not merge trains.
Automatic line not checked. Use --snapshot and --automatic as in docs/queues.md.`);
}

function remote() {
  const { done, head } = JSON.parse(readFileSync(0, "utf8"));
  if (!Array.isArray(done) || !done.every(Number.isSafeInteger)) throw new Error("Expected the mini's --snapshot");
  github(["auth", "status", "--active", "--hostname", "github.com"]);
  const artifacts = pages(`${REPO}/actions/artifacts?name=speed-test`, (answer) => answer.artifacts, 5);
  const pulls = pages(`${REPO}/pulls?state=open`, (list) => list, 10);
  const { ready, waiting } = automatic(artifacts, pulls.filter((p) => p.head.sha !== head), done, read, ({ number }) => gh(`${REPO}/pulls/${number}`));
  const named = (number) => {
    const pull = pulls.find((p) => p.number === number);
    return `#${number}${pull.labels.some((l) => l.name === "hold") ? " (on hold)" : pull.draft ? " (draft)" : ""}`;
  };
  console.log(`Automatic tests that can run: ${ready.length}${list(ready.map(named))}
Not in line yet: ${waiting.length}${list(waiting.map(([number, why]) => `${named(number)}: ${why}`))}

A green "Speed test needed?" only means the question was answered, not that a test waits here.`);
}

if (existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] !== "--automatic") local();
  else {
    try { remote(); }
    catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
