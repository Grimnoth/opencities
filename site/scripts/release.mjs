// Moves the branch `release` to the newest version of main whose checks passed, its "last known good" version. It only ever goes forward. `docs/reviewing.md` has the rules.
//   node site/scripts/release.mjs          says what it would do
//   node site/scripts/release.mjs --go     does it. Only the job in .github/workflows/release.yml runs this
// Chromium's "last known good revision" works the same way: everything lands on main, and what people get is the newest version that passed.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { must, REPO, run } from "./pull-request.mjs";

export const MARK = "<!-- release-stuck ";
const STUCK = 60, TIMING = "OpenCities / butter";
export const link = (sha) => `[${sha.slice(0, 9)}](https://github.com/${REPO}/commit/${sha})`;

/** What to do. `runs` are the checks of versions of main that `release` doesn't have yet, newest first, each with a `sha`, `passed`, `failed`, `at` (when it landed) and `url`. A check that was stopped, or that hasn't finished, is neither.
 *  `to` is the version to move to. `blocked` is the oldest failure after it, and `stuck` is the oldest version it can't have, once `since` is more than an hour ago: when `release` fell behind. */
export function decide(runs, now = Date.now(), since) {
  const i = runs.findIndex((r) => r.passed), left = i < 0 ? runs : runs.slice(0, i), oldest = left.at(-1);
  return { to: runs[i] ?? null, blocked: left.findLast((r) => r.failed) ?? null, stuck: i < 0 && oldest && now - (since ?? oldest.at) > STUCK * 60_000 ? oldest : null };
}
/** The minutes until it may move again, from GitHub's list of when `release` moved. Where Vercel builds `release`, every move costs the owner money. When GitHub's list doesn't say yet when it moved to `tip`, where it is now, it waits a whole round. */
export function minutesLeft(moves, tip, every, now = Date.now()) {
  const last = Math.max(...moves.filter((m) => m.after === tip).map((m) => Date.parse(m.timestamp)));
  return Number.isFinite(last) ? Math.max(0, Math.ceil(every - (now - last) / 60_000)) : every;
}
/** The job waits for the last minutes itself, because the next one can be hours away. It may take 10 minutes in all, and its own work takes about one. */
export const soon = (left) => left > 0 && left <= 8;
/** How long it waits between two moves: not at all, unless a maintainer sets it. A setting that isn't a whole number counts as an hour. */
export const minutes = (said) => !said ? 0 : /^\d{1,4}$/.test(said) ? Number(said) : 60;
/** What the benchmark machine said about a version. It is only advice for now, so this never holds anything back, but it says when it would have. */
export function timing(statuses) {
  const s = statuses.find((x) => x.context === TIMING);
  if (!s) return "The timing says nothing about it yet.";
  const said = String(s.description ?? "").replace(/[^\w .,:%+-]/g, " ").slice(0, 140);
  return `The timing says ${s.state}: ${said}. ${s.state === "success" ? "It wouldn't have held this back." : s.state === "failure" ? "**It would have held this back.** For now it is only advice." : "That isn't a clear answer, so it would have waited."}`;
}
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
  : `No version has a clear answer since ${link(stuck.sha)} landed at ${new Date(stuck.at).toISOString()}. Its checks are missing, still running or were stopped${stuck.url ? `: [look at them](${stuck.url})` : ""}. Start them again.`}\n\nIt moves again by itself when a newer version passes, and this issue closes then.`;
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
/** The timing is only advice, so no answer from GitHub within 20 seconds holds nothing back. */
export async function advice(read) {
  let timer;
  try { return timing(await Promise.race([read(), new Promise((_, no) => { timer = setTimeout(() => no(new Error("no answer")), 20_000); })])); }
  catch { return "The timing couldn't be read."; } finally { clearTimeout(timer); }
}

/** One check of a version, as GitHub lists it. */
export const checkOf = (r) => ({ sha: r.head_sha, passed: r.status === "completed" && r.conclusion === "success", failed: r.status === "completed" && r.conclusion === "failure", running: r.status !== "completed", id: r.id, attempt: r.run_attempt, at: Date.parse(r.created_at), url: r.html_url });
/** Where `release` is, the newest version of main, and the checks of every version in between. */
export async function look(cwd) {
  await must("git", ["fetch", "-q", "--no-tags", "--prune", "origin", "+refs/heads/main:refs/remotes/origin/main", "+refs/heads/release*:refs/remotes/origin/release*"], { cwd });
  const has = await run("git", ["rev-parse", "-q", "--verify", "refs/remotes/origin/release"], { cwd });
  if (!has.ok && has.out.trim()) throw new Error(has.out.split("\n")[0]);
  const from = has.ok ? has.said.trim() : null, tip = await must("git", ["rev-parse", "refs/remotes/origin/main"], { cwd });
  // The newest pass is all it needs, but a failure before that is worth telling, so it reads back to where `release` is. The first time there is no such place.
  const runs = await pages(async (page) => (await api(`actions/workflows/check.yml/runs?branch=main&event=push&per_page=100&page=${page}`)).workflow_runs, farEnough(from), { part: true });
  const list = await ahead(cwd, runs.map(checkOf), from);
  // Main moved, but no checks ever started for that.
  if (!list.length && tip !== from) list.push({ sha: tip, passed: false, failed: false, at: Date.parse(await must("git", ["log", "-1", "--format=%cI", tip], { cwd })), url: null });
  return { from, tip, list, whole: !from || farEnough(from)(runs) };
}

async function main(go, waited = false) {
  const cwd = process.cwd(), say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${t}\n\n`); };
  const { from, tip, list, whole } = await look(cwd);
  // Its own pass is all that a version needs. Without the older checks, the first failure can be missing here.
  if (!whole) say("GitHub doesn't list the checks back to where `release` is, so an older failure can be missing below.");
  const since = from && list.length && !list.some((r) => r.passed) ? behind(await api("activity?ref=refs/heads/main&per_page=100"), from) : undefined;
  const found = decide(list, Date.now(), since), { to, blocked } = found;
  const every = minutes(process.env.RELEASE_MINUTES), left = to && from && every ? minutesLeft(await api("activity?ref=refs/heads/release&per_page=100"), from, every) : 0;
  if (go && !waited && soon(left)) {
    say(`${link(to.sha)} is ready, and \`release\` may move again in ${left} minutes. This job waits for that and then looks again.`);
    await new Promise((done) => setTimeout(done, left * 60_000));
    return main(go, true);
  }
  if (left) say(`\`release\` stays at ${link(from)} for ${left} more minutes, because it moves only so often. ${link(to.sha)} is ready, and [its checks](${to.url}) passed.`);
  else if (to) {
    say(`${go ? "Moves" : "Would move"} \`release\` from ${from ? link(from) : "nothing"} to ${link(to.sha)}. [Its checks](${to.url}) passed.`);
    if (go) {
      // Main can have been taken back since the list was read.
      await must("git", ["fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main"], { cwd });
      await must("git", ["merge-base", "--is-ancestor", to.sha, "refs/remotes/origin/main"], { cwd });
      if (!still(await api(`actions/runs/${to.id}`), to.sha)) throw new Error("Somebody started its checks again, so it waits for them");
      await move(cwd, to.sha);
    }
    say(await advice(() => api(`commits/${to.sha}/statuses?per_page=100`)));
  } else say(`\`release\` stays at ${from ? link(from) : "nothing yet"}. ${tip === from ? "It has everything." : "Nothing newer has passed yet."}`);
  if (blocked) say(`${link(blocked.sha)} failed [its checks](${blocked.url}). It landed at ${new Date(blocked.at).toISOString()}.`);
  if (go) await tell(found, to && !left ? to.sha : from);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.includes("--go"));
