// Moves the branch `release` to the newest version of main whose checks passed, its "last known good" version. It only ever goes forward. Main doesn't repeat what a merge train checked, so before a move this asks for the workflow "Full check", which checks every place and builds all of them. `docs/reviewing.md` has the rules.
//   node site/scripts/release.mjs          says what it would do
//   node site/scripts/release.mjs --go     does it. Only the job in .github/workflows/release.yml runs this
// Chromium's "last known good revision" works the same way: everything lands on main, and what people get is the newest version that passed.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { must, REPO, run } from "./pull-request.mjs";

export const MARK = "<!-- release-stuck ";
export const FULL = "full-check.yml";
/** It asks for the full check this many minutes before it may move, because that takes about 20. */
export const LEAD = 25;
const STUCK = 60;
export const link = (sha) => `[${sha.slice(0, 9)}](https://github.com/${REPO}/commit/${sha})`;

/** What to do. `runs` are the checks of versions of main that `release` doesn't have yet, newest first, each with a `sha`, `passed`, `failed`, `at` (when it landed) and `url`. A check that was stopped, or that hasn't finished, is neither.
 *  `to` is the version to move to. `blocked` is the oldest failure after it, and `stuck` is the oldest version it can't have, once `since` is more than an hour ago: when `release` fell behind. */
export function decide(runs, now = Date.now(), since) {
  const i = runs.findIndex((r) => r.passed), left = i < 0 ? runs : runs.slice(0, i), oldest = left.at(-1);
  return { to: runs[i] ?? null, blocked: left.findLast((r) => r.failed) ?? null, stuck: i < 0 && oldest && now - (since ?? oldest.at) > STUCK * 60_000 ? oldest : null };
}
/** What to do now. `list` is as for `decide`, `due` is when it may move, and `tries` is how often the full check of `tip`, the newest version, was asked for.
 *  "move" to the newest version that passed, or "later" when that is ready too early. "ask" for the full check of the newest version, or wait while one is "running". "early" when it is too soon even for that, but a failure never waits: a later train may have mended it, main skipped that train's checks, and no other train leaves until main passes. "stay" when there is nothing more to do.
 *  Only a pass from this round moves it at once. An older one waits for the check of the newest version, so that everything goes out together, and is still there when that fails. */
export function plan({ from, tip, list, due = 0, tries = 0 }, now = Date.now()) {
  if (tip === from) return "stay";
  const { to, blocked } = decide(list, now), go = now >= due ? "move" : "later", own = list.find((r) => r.sha === tip), opens = due - LEAD * 60_000;
  if (to && (to.sha === tip || to.at >= opens)) return go;
  if (now < opens && !blocked) return "early";
  if (list.some((r) => r.running)) return "running";
  if (!own?.failed && tries < 2) return "ask";
  return to ? go : "stay";
}
/** When it moved to `tip`, or null when GitHub's list doesn't say. */
function lastMove(moves, tip) {
  const last = Math.max(...moves.filter((m) => m.after === tip).map((m) => Date.parse(m.timestamp)));
  return Number.isFinite(last) ? last : null;
}
/** When it may move again, from GitHub's list of when `release` moved. Where Vercel builds `release`, every move costs the owner money. When GitHub's list doesn't say yet when it moved to `tip`, where it is now, it waits a whole round. */
export const dueAt = (moves, tip, every, now = Date.now()) => (lastMove(moves, tip) ?? now) + every * 60_000;
/** The times of day in `said`, such as "07:00,19:00", or null when nothing is set. They are times in New York, in summer and in winter. Anything that isn't a time stops the job, so a typing mistake can't publish too often. */
export function times(said) {
  if (!said?.trim()) return null;
  const all = said.split(",").map((t) => t.trim());
  if (!all.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) throw new Error(`RELEASE_TIMES is "${said}", and should look like 07:00,19:00`);
  return all;
}
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
/** The first of those times after `release` last moved. When GitHub's list doesn't say yet when that was, it is the next one from now. */
export function dueNext(moves, tip, at, now = Date.now()) {
  const last = lastMove(moves, tip) ?? now;
  // Two days of minutes, because a time that the clocks skip in spring comes only the next day.
  for (let t = (Math.floor(last / 60_000) + 1) * 60_000, i = 0; i < 2880; i++, t += 60_000) if (at.includes(clock.format(t))) return t;
  throw new Error("No time for the next release was found");
}
/** The minutes until then. */
export const minutesLeft = (due, now = Date.now()) => Math.max(0, Math.ceil((due - now) / 60_000));
/** The job waits for the last minutes itself, because the next one can be hours away. It may take 10 minutes in all, and its own work takes about one. */
export const soon = (left) => left > 0 && left <= 8;
/** How long it waits between two moves: not at all, unless a maintainer sets it. A setting that isn't a whole number counts as an hour. */
export const minutes = (said) => !said ? 0 : /^\d{1,4}$/.test(said) ? Number(said) : 60;
/** The newest checks of main, newest first, that count for `release`: a version has to be on main and come after what `release` has now. A pull request can't add one, because only a push to main starts these. */
export async function ahead(cwd, runs, from) {
  const out = [], seen = new Set(), on = async (a, b) => {
    const r = await run("git", ["merge-base", "--is-ancestor", a, b], { cwd });
    if (!r.ok && r.out.trim()) throw new Error(r.out.split("\n")[0]);
    return r.ok;
  };
  for (const r of runs) {
    if (seen.has(r.sha) || r.sha === from) continue;
    seen.add(r.sha);
    if (await on(r.sha, "refs/remotes/origin/main") && (!from || await on(from, r.sha))) out.push(r);
  }
  return out;
}
/** Moves it, without force. Git itself refuses to go back or sideways. */
export async function move(cwd, sha) {
  await must("git", ["push", "-q", "origin", `${sha}:refs/heads/release`], { cwd });
}
export const api = async (path, ...more) => JSON.parse(await must("gh", ["api", `repos/${REPO}/${path}`, ...more]));
/** Every page of a list, until `enough` says stop. When there is more than can be read it gives null, or what it has read with `part`. */
export async function pages(read, enough = (_) => false, { most = 10, part = false } = {}) {
  const all = [];
  for (let page = 1; page <= most; page++) {
    const some = await read(page);
    all.push(...some);
    if (some.length < 100 || enough(some)) return all;
  }
  return part ? all : null;
}
const text = (from, { blocked, stuck }) => `${MARK}${from ?? "nothing"} -->\n\`release\` hasn't moved for more than an hour. It stays at ${from ? link(from) : "nothing yet"}, the last version that passed.\n\n${blocked
  ? `The first version whose checks failed is ${link(blocked.sha)}, from ${new Date(blocked.at).toISOString()}: [its checks](${blocked.url}). Please fix or revert it on \`main\`.`
  : `No version has a clear answer since ${link(stuck.sha)} landed at ${new Date(stuck.at).toISOString()}. Its checks are missing, still running or were stopped${stuck.url ? `: [look at them](${stuck.url})` : ""}. Start [Full check](https://github.com/${REPO}/actions/workflows/${FULL}) on \`main\`.`}\n\nIt moves again by itself when a newer version passes, and this issue closes then.`;
/** Whether a page of checks goes far enough back: to where `release` is, or the first time to anything that passed. */
export const farEnough = (from) => (runs) => runs.some((r) => from ? r.head_sha === from : r.conclusion === "success");
/** What to do with the one issue about it. `open` is that issue, and `now` where `release` is after this run. It closes only when `release` has moved since the issue was written, not when somebody deleted the branch. */
export const issue = (open, now, found) => open ? (!now || open.body.startsWith(`${MARK}${now} -->`) ? null : { close: open.number }) : found.stuck && !found.to ? { create: text(now, found) } : null;
/** When `release` fell behind: at the first push to main after it. Later pushes, or a later check, don't start the hour again. When that push is further back than GitHub's list, it is long ago. */
export const behind = (pushes, from) => Date.parse(pushes.findLast((p) => p.before === from)?.timestamp ?? "1970-01-01T00:00:00Z");
/** Whether a check still says yes. Somebody can have started it again since the list was read. */
export const still = (run, sha) => run.head_sha === sha && run.status === "completed" && run.conclusion === "success";
async function tell(found, now) {
  const open = await pages((page) => api(`issues?state=open&creator=${encodeURIComponent("github-actions[bot]")}&per_page=100&page=${page}`));
  if (!open) throw new Error("There are too many open issues to find the one about this");
  const what = issue(open.find((i) => !i.pull_request && i.body?.startsWith(MARK)), now, found);
  if (what?.close) await must("gh", ["issue", "close", String(what.close), "-R", REPO, "--comment", "It moves again."]);
  if (what?.create) console.log(await must("gh", ["issue", "create", "-R", REPO, "--title", "The release branch is stuck", "--body", what.create]));
}
/** Whether a run says something about main: "Check" for a push, or "Full check" started on main. A pull request from a fork can have a branch of that name, but not such an event. */
export const isMain = (r) => r.head_branch === "main" && (r.event === "push" || (r.event === "workflow_dispatch" && r.path === `.github/workflows/${FULL}`));
export const newestFirst = (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at);
/** The checks of main, newest first: those of each push, as far back as `enough` asks, and the last 100 full ones. */
export async function mainChecks(enough = (_) => true, get = api) {
  const read = async (file, event, page) => (await get(`actions/workflows/${file}/runs?branch=main&event=${event}&per_page=100&page=${page}`)).workflow_runs;
  const [pushed, full] = await Promise.all([pages((page) => read("check.yml", "push", page), enough, { part: true }), read(FULL, "workflow_dispatch", 1)]);
  return [...pushed, ...full].filter(isMain).sort(newestFirst);
}
/** One check of a version, as GitHub lists it. A push that a merge train had checked already has a skipped one, which says nothing and never will. */
export const checkOf = (r) => ({ sha: r.head_sha, passed: r.status === "completed" && r.conclusion === "success", failed: r.status === "completed" && r.conclusion === "failure", running: r.status !== "completed", skipped: r.conclusion === "skipped", id: r.id, attempt: r.run_attempt, at: Date.parse(r.created_at), url: r.html_url });
/** Where `release` is, the newest version of main, and the checks of every version in between. */
export async function look(cwd) {
  await must("git", ["fetch", "-q", "--no-tags", "--prune", "origin", "+refs/heads/main:refs/remotes/origin/main", "+refs/heads/release*:refs/remotes/origin/release*"], { cwd });
  const has = await run("git", ["rev-parse", "-q", "--verify", "refs/remotes/origin/release"], { cwd });
  if (!has.ok && has.out.trim()) throw new Error(has.out.split("\n")[0]);
  const from = has.ok ? has.said.trim() : null, tip = await must("git", ["rev-parse", "refs/remotes/origin/main"], { cwd });
  // The newest pass is all it needs, but a failure before that is worth telling, so it reads back to where `release` is. The first time there is no such place.
  const runs = await mainChecks(farEnough(from));
  const list = await ahead(cwd, runs.map(checkOf), from);
  // Main moved, but no checks ever started for that.
  if (!list.length && tip !== from) list.push({ sha: tip, passed: false, failed: false, at: Date.parse(await must("git", ["log", "-1", "--format=%cI", tip], { cwd })), url: null });
  return { from, tip, list, tries: runs.filter((r) => r.head_sha === tip && r.event === "workflow_dispatch").length, whole: !from || farEnough(from)(runs) };
}

async function main(go, waited = false) {
  const cwd = process.cwd(), say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${t}\n\n`); };
  const { from, tip, list, tries, whole } = await look(cwd);
  // Its own pass is all that a version needs. Without the older checks, the first failure can be missing here.
  if (!whole) say("GitHub doesn't list the checks back to where `release` is, so an older failure can be missing below.");
  const since = from && list.length && !list.some((r) => r.passed) ? behind(await api("activity?ref=refs/heads/main&per_page=100"), from) : undefined;
  const found = decide(list, Date.now(), since), { to, blocked } = found;
  const at = times(process.env.RELEASE_TIMES), every = minutes(process.env.RELEASE_MINUTES), moves = from && (at || every) ? await api("activity?ref=refs/heads/release&per_page=100") : null;
  const due = !moves ? 0 : at ? dueNext(moves, from, at) : dueAt(moves, from, every);
  const left = minutesLeft(due), step = plan({ from, tip, list, tries, due });
  if (go && !waited && step === "later" && soon(left)) {
    say(`${link(to.sha)} is ready, and \`release\` may move again in ${left} minutes. This job waits for that and then looks again.`);
    await new Promise((done) => setTimeout(done, left * 60_000));
    return main(go, true);
  }
  if (step === "later") say(`\`release\` stays at ${link(from)} for ${left} more minutes, because it moves only so often. ${link(to.sha)} is ready, and [its checks](${to.url}) passed.`);
  else if (step === "move") {
    say(`${go ? "Moves" : "Would move"} \`release\` from ${from ? link(from) : "nothing"} to ${link(to.sha)}. [Its checks](${to.url}) passed.`);
    if (go) {
      // Main can have been taken back since the list was read.
      await must("git", ["fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main"], { cwd });
      await must("git", ["merge-base", "--is-ancestor", to.sha, "refs/remotes/origin/main"], { cwd });
      if (!still(await api(`actions/runs/${to.id}`), to.sha)) throw new Error("Somebody started its checks again, so it waits for them");
      await move(cwd, to.sha);
    }
  } else if (step === "ask") {
    say(`${go ? "Asks" : "Would ask"} for the full check of ${link(tip)}, the newest version. \`release\` stays at ${from ? link(from) : "nothing yet"} until that passes.`);
    if (go) await must("gh", ["api", "-X", "POST", `repos/${REPO}/actions/workflows/${FULL}/dispatches`, "-f", "ref=main"]);
  } else say(`\`release\` stays at ${from ? link(from) : "nothing yet"}. ${tip === from ? "It has everything." : step === "running" ? "A check of a newer version is still running." : step === "early" ? `It may move in ${left} minutes, and the full check of the newest version starts ${LEAD} minutes before that.` : "Nothing newer has passed yet."}`);
  if (blocked) say(`${link(blocked.sha)} failed [its checks](${blocked.url}). It landed at ${new Date(blocked.at).toISOString()}.`);
  // Without a failure, waiting for its turn or for a check isn't being stuck.
  if (go) await tell(blocked || step === "stay" ? found : { ...found, stuck: null }, step === "move" ? to.sha : from);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.includes("--go"));
