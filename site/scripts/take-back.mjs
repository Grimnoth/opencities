// When the checks of main fail, finds the one change that broke them and takes it back with a pull request of its own. `docs/reviewing.md` has the rules.
//   node site/scripts/take-back.mjs          says what it would do next
//   node site/scripts/take-back.mjs --go     does it. Only the job in .github/workflows/take-back.yml runs this
// It keeps no notes. Each round reads GitHub, does one step (start a check again, ask for the check of one version, or open the pull request) and ends. It never runs the code that it judges: the workflow "Check one version" in .github/workflows/probe.yml does that, without any key.
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { must, REPO, run } from "./pull-request.mjs";
import { touch } from "./check-neighbors.mjs";
import { ahead, api, checkOf, decide, link, look, MARK as STUCK, pages } from "./release.mjs";

const MARK = "<!-- take-back ", DAY = 86_400_000, MOST = 2, ME = "github-actions[bot]", PROBE = ".github/workflows/probe.yml";
const named = /^Check one version ([0-9a-f]{40}) after ([0-9a-f]{40}) run (\d+) attempt (\d+)$/, lines = (s) => s.split("\n").filter(Boolean), placeOf = (f) => /^places\/[^/]+\/[^/]+\//.exec(f)?.[0];

/** What failed both the first and the last time. A step that only gets the code or the packages says nothing about a version, and neither does a job that was stopped. */
export const same = (first, last) => {
  const failed = (jobs) => jobs.filter((j) => j.conclusion === "failure").flatMap((j) => j.steps.filter((s) => s.conclusion === "failure" && /^Run npm (run|test)\b/.test(s.name)).map((s) => `${j.name}: ${s.name.slice(4)}`));
  const now = failed(last);
  return failed(first).filter((f) => now.includes(f));
};
/** Signs that the machine failed rather than the code: a process that was stopped by a signal or ran out of time or memory, the network, or a runner that went away. */
const MACHINE = /\bsignal: '|\bSIG(KILL|TERM|ABRT|SEGV|BUS|INT)\b|\bE(TIMEDOUT|NOMEM|CONNRESET|CONNREFUSED|NOTFOUND|AI_AGAIN|PIPE|NETUNREACH|NETDOWN|HOSTUNREACH)\b|fetch failed|timed out|cancelledByParent|testTimeoutFailure|out of memory|socket hang up|lost communication with the server|shutdown signal|exit code 1(3[4-9]|4[0-3])\b/i, CODE = /\x1b\[[0-?]*[ -/]*[@-~]/g, PLAIN = ["AssertionError", "TypeError", "ReferenceError", "RangeError", "SyntaxError"];
/** What the details of a failed test show: true when its own code failed, with an assertion or a plain error, false when it failed only because a test inside it did, and null for anything else, such as a signal, a time limit or an error of the system. */
const fault = (b) => {
  const key = (k) => new RegExp(`^\\s*${k}: '?([^'\\n]*)'?$`, "m").exec(b)?.[1], type = key("failureType"), name = key("name");
  if (type === "subtestsFailed") return false;
  return (type === "testCodeFailure" && ["ERR_ASSERTION", "ERR_TEST_FAILURE"].includes(key("code")) && (!name || PLAIN.includes(name)) && !/^\s*(signal|exitCode): (?!~$)/m.test(b) && !/\bE(?!RR_|RROR\b)[A-Z]{3,}\b|network|socket/.test(b)) || null;
};
/** What a log names as broken, only from lines that show that the code failed: tests that failed an assertion or threw a plain error, the errors of `npm run check` and `npm run neighbors`, and those of the compiler. Nothing at all when anything else failed or the machine may have, so a person looks. */
export function marks(log) {
  // A color or a move of the cursor can hide a word or make one, so a log with them names something only when it says the same as it is, without any, and with a space for each that is no color.
  const [found, ...others] = [log, log.replace(CODE, ""), log.replace(/\x1b\[[\d;]*m/g, "").replace(CODE, " ")].map(failures);
  return others.every((o) => isDeepStrictEqual(o, found)) ? found : [];
}
function failures(log) {
  if (MACHINE.test(log)) return [];
  const all = lines(log).map((l) => l.replace(/^\d{4}-\S+Z /, "")), out = [], error = (l) => /^(?:::error::|##\[error\])(.*)$/.exec(l)?.[1];
  // Every error line counts, also one inside what a test printed, because the runner can stop in the middle of it.
  if (all.some((l) => { const e = error(l); return e !== undefined && !/^places\/[^/]+\/[^/]+: /.test(e) && !/^Process completed with exit code [12]\.?$/.test(e); })) return [];
  let last = -1;
  for (let i = 0; i < all.length; i++) {
    const t = /^(\s*)not ok \d+ - (.+?)(?:\s+#.*)?$/.exec(all[i]), e = error(all[i]), had = out.length;
    if (t) {
      // A test whose details never end was cut off, so it shows nothing.
      const end = all.indexOf(`${t[1]}  ...`, i), seen = end < 0 ? null : fault(all.slice(i + 1, end).join("\n"));
      if (seen === null) return [];
      if (seen) out.push(t[2].trim());
      i = end;
    } else if (e?.startsWith("places/")) out.push(e.trim());
    else {
      const m = /^\s*✗ (.+)$/.exec(all[i]) ?? /^(.*(?:error TS\d+|Type error):.+)$/.exec(all[i]);
      if (m) out.push(m[1].trim());
    }
    if (out.length > had) last = i;
  }
  // A log that doesn't say at its end that the step ended was cut off, so what came after is unknown.
  return all.findLastIndex((l) => /^Process completed/.test(error(l) ?? "")) > last ? [...new Set(out)].sort() : [];
}
/** What failed the first and the last time, only when every job ended by itself and every failed job names the same failures in its log both times. `logs` has the log of each job by its id. Anything else, like a job that ran out of time or a build that breaks without a clear error, blames nobody. */
export function alike(first, last, logs) {
  if ([...first, ...last].some((j) => !["success", "failure", "skipped"].includes(j.conclusion))) return [];
  const sign = (jobs) => jobs.filter((j) => j.conclusion === "failure").map((j) => [j.name, marks(logs[j.id] ?? "")]), a = sign(first), b = sign(last);
  if (!a.length || a.some(([, m]) => !m.length) || JSON.stringify(a.sort()) !== JSON.stringify(b.sort())) return [];
  // A log doesn't say which of two failed steps its lines belong to.
  if ([...first, ...last].some((j) => j.conclusion === "failure" && j.steps.filter((s) => s.conclusion === "failure").length > 1)) return [];
  return same(first, last);
}
/** The checks of one version that this script asked for while it looks into the failure `first`, which has a `sha`, an `id`, an `attempt` and an `at`. A run that anybody else started, an older one, or one for another failure or an earlier attempt of it says nothing. */
export const probes = (runs, first) => runs.filter((r) => r.path === PROBE && r.event === "workflow_dispatch" && r.head_branch === "main" && r.actor?.login === ME && r.triggering_actor?.login === ME && Date.parse(r.created_at) > first.at && named.exec(r.display_title)?.slice(2).join(" ") === `${first.sha} ${first.id} ${first.attempt}`)
  .map((r) => ({ ...checkOf(r), sha: named.exec(r.display_title)[1], asked: true }));
/** The next step. `path` has every version of main from the last one that passed to the first one that failed, oldest first, or null when that can't be told. `checks` are the checks of these, each with a `sha`, `passed`, `failed`, `running`, `attempt` and `at`. `asked` means that this script asked for it, and `again` lists what failed both times.
 *  Gives `culprit` with the version `before` it, or `rerun`, `check`, `wait`, `unclear`, or nothing at all when there is nothing to take back. */
export function next(path, checks) {
  if (checks.some((c) => c.running)) return { wait: "Checks are still running." };
  if (!path) return { unclear: "The history of `main` doesn't say which versions came one after the other here." };
  const of = (sha) => checks.filter((c) => c.sha === sha), passed = (sha) => of(sha).some((c) => c.passed), failed = (sha) => of(sha).find((c) => c.failed);
  if (failed(path[0])) return { unclear: `${link(path[0])} passed before and fails now, so something outside of \`main\` has changed.` };
  const both = path.find((sha) => passed(sha) && failed(sha));
  if (both) return { unclear: `The checks of ${link(both)} passed once and failed once.` };
  const low = path.findLastIndex((sha, i) => !i || passed(sha)), high = path.findIndex((sha, i) => i > low && failed(sha));
  if (high < 0) return {};
  const red = failed(path[high]), first = Math.min(...checks.filter((c) => c.failed && !c.asked).map((c) => c.at));
  if (red.attempt < 2) return { rerun: red };
  if (!red.again?.length) return { unclear: `The checks of ${link(red.sha)} didn't fail in the same way twice: [look at them](${red.url}).` };
  // The version before has to pass now, too. Otherwise a broken download or a new day would look like somebody's mistake.
  const test = high - low > 1 ? path[(low + high) >> 1] : of(path[low]).some((c) => c.asked && c.passed && c.at > first) ? null : path[low];
  if (!test) return { culprit: red, before: path[low] };
  return of(test).some((c) => c.asked && !c.passed) ? { unclear: `The checks of ${link(test)} gave no answer: [look at them](${of(test).find((c) => c.asked).url}).` } : { check: test };
}
/** Why later work on main may build on a change to `files`, or null. `later` has the files of each commit after it, and `apart` the places whose maps surely don't overlap its place. Only those places' own folders are surely apart. */
export function buildsOn(files, later, apart) {
  const own = new Set(files.map(placeOf)), other = later.flat().find((f) => own.has(placeOf(f)) || !apart.has(placeOf(f)));
  if (later.length && (own.size !== 1 || own.has(undefined))) return "later versions of `main` may build on it, and it changes more than one place's own folder";
  return other ? `a later version of \`main\` changed \`${other.replace(/[^\w ./-]/g, "?")}\`, so it may build on it` : null;
}
/** The places that `later` changed whose maps surely don't overlap the map of the place that `files` changed, as `npm run neighbors` decides it. Taking a change back can make a map larger again, so each version of a place in `tips`, such as main and main with the change taken back, is compared with each version of the other. A place that can't be read, or isn't in any of them, overlaps. */
export async function apartOf(cwd, tips, files, later) {
  const at = async (f) => {
    const all = [];
    for (const tip of tips) {
      if (!(await run("git", ["cat-file", "-e", `${tip}:${f}place.json`], { cwd })).ok) continue;
      try { const p = JSON.parse((await run("git", ["show", `${tip}:${f}place.json`], { cwd })).said); all.push([p.center?.[0], p.center?.[1], p.reach].every(Number.isFinite) ? p : null); } catch { all.push(null); }
    }
    return all.length && !all.includes(null) ? all : null;
  };
  const own = placeOf(files[0] ?? ""), mine = own && await at(own), apart = new Set();
  for (const f of new Set(later.flat().map(placeOf))) { const them = mine && f && f !== own && await at(f); if (them && !mine.some((a) => them.some((b) => touch(a, b)))) apart.add(f); }
  return apart;
}
/** Why a person has to take it back, or null. `files` are the ones it changed, `later` has the files of each commit on main after it, `apart` the places among those whose maps don't overlap its place, and `mine` the pull requests that this script has opened. `taken` are those again, known only by what nobody can edit away, as `taken` finds them. */
export function refuse({ parents, before, number, pull, words, files, later, apart, mine, taken = mine, lost = [] }, now = Date.now()) {
  if (lost.length) return `#${lost[0]} took something back, and its first line can't be read any more, so nobody can tell what`;
  if (parents.length !== 2 || parents[0] !== before || !number || !pull?.merged_at || pull.head.sha !== parents[1]) return "it isn't the plain merge of one pull request into the version before";
  if (/^\s*(revert|take back)\b/i.test(pull.title) || /This reverts commit/i.test(words)) return "it takes something back itself";
  if (!files.length) return "nobody can tell what it changed";
  if (files.some((f) => f.startsWith(".github/"))) return "it changes `.github`";
  // Later work can build on it without touching the same files.
  const builds = buildsOn(files, later, apart);
  if (builds) return builds;
  if (mine.some((t) => t.of === number)) return "it was taken back once already";
  if (mine.some((t) => t.open) || taken.some((t) => t.open)) return "another one is being taken back";
  return full(taken, now);
}
/** Whether enough were taken back already: those that landed within a day, by when they landed, and those still open. `but` leaves one pull request out, the one that would land now. */
export const full = (mine, now = Date.now(), but) => mine.filter((t) => !(but && t.number === but) && (t.open || (t.merged && now - t.merged < DAY))).length >= MOST ? `${MOST} were taken back within a day already` : null;
/** The pull requests of the app `login` that are open or landed within `within`, by what nobody can edit away: the app opened them, from a branch take-back/<number> of this repository. A body can be edited, so it doesn't count. Null when GitHub can't say. */
export async function taken(login, now = Date.now(), get = api, within = DAY) {
  const bot = /^([a-z0-9][a-z0-9-]*)(\[bot\])?$/i.exec(login ?? "")?.[1];
  const all = bot && await pages((page) => get(`issues?state=all&creator=${encodeURIComponent(`${bot}[bot]`)}&per_page=100&page=${page}`)).catch(() => null);
  if (!all) return null;
  const list = [];
  for (const i of all.filter((i) => i.pull_request && (i.state === "open" || now - Date.parse(i.pull_request.merged_at) < within))) {
    const p = await get(`pulls/${i.number}`);
    if (p.user?.login === `${bot}[bot]` && /^take-back\/\d+$/.test(p.head?.ref ?? "") && p.head?.repo?.full_name === REPO) list.push({ number: p.number, of: Number(p.head.ref.slice(10)), open: p.state === "open", merged: p.merged_at ? Date.parse(p.merged_at) : null });
  }
  return list;
}
/** The same, asked again right before pull request `number` of `login` lands. No answer counts as full. */
export async function fullFor(login, number, now = Date.now(), get = api) {
  const list = await taken(login, now, get).catch(() => null);
  return list ? full(list, now, number) : "GitHub couldn't say how many were taken back within a day";
}

const git = (cwd, ...a) => must("git", a, { cwd }), parentsOf = async (cwd, sha) => (await git(cwd, "rev-list", "--parents", "-n1", sha)).split(" ").slice(1);
/** Every version of main from the first of `shas` to the last, oldest first. Between two that were pushed, the first parents lead back to the older one. A maintainer who brought a branch up to date and pushed it has main as the second parent instead, and that push counts as one version. Null for anything else. */
export async function pathOf(cwd, shas) {
  const path = [shas[0]];
  for (const sha of shas.slice(1)) {
    const last = path.at(-1);
    if ((await parentsOf(cwd, sha))[1] === last) { path.push(sha); continue; }
    const between = lines(await git(cwd, "rev-list", "--first-parent", "--reverse", `${last}..${sha}`));
    if (!between.length || (await parentsOf(cwd, between[0]))[0] !== last) return null;
    path.push(...between);
  }
  return path;
}
/** The files that differ between two versions. */
export const changed = async (cwd, a, b) => (await git(cwd, "diff", "--name-only", "--no-renames", "-z", a, b)).split("\0").filter(Boolean);
/** The files of each commit after `sha` up to `tip`, one list each. A merge counts what it brought in. */
export const after = async (cwd, sha, tip) => (await git(cwd, "log", "--no-renames", "--diff-merges=first-parent", "--name-only", "--format=%x00", `${sha}..${tip}`)).split("\0").slice(1).map((s) => lines(s.trim()));
/** The commit on `main` that took it back, but only while the pull request is still the one commit that this script made. Null when somebody changed it. */
export async function landed(cwd, t, pull, main = "refs/remotes/origin/main") {
  const on = async (sha) => (await run("git", ["merge-base", "--is-ancestor", sha, main], { cwd })).ok;
  if (!t.head || pull.head.sha !== t.head || pull.commits !== 1) return null;
  if (await on(t.head)) return t.head;
  const squash = pull.merge_commit_sha;
  return squash && await on(squash) && (await parentsOf(cwd, squash)).length === 1 ? squash : null;
}
/** The same as `git revert -m 1` on top of `tip`, without touching any files here. Gives the new commit, or null when it doesn't apply cleanly or changes nothing.
 *  Only whole files are merged, never lines inside one, so every version of git gives the same answer: the checks run git 2.39, which has no `merge-tree --merge-base`.
 *  When later work moved or changed any file that the merge changed, part of it could live on elsewhere, so it gives null too. */
export async function undo(cwd, { sha, before, number }, tip) {
  const mine = new Set(await changed(cwd, before, sha));
  if (!mine.size || (await changed(cwd, sha, tip)).some((f) => mine.has(f))) return null;
  const dir = mkdtempSync(join(tmpdir(), "take-back-")), env = { GIT_INDEX_FILE: join(dir, "index") };
  let tree;
  try {
    await must("git", ["read-tree", "-m", "-i", "--aggressive", sha, tip, before], { cwd, env });
    tree = (await run("git", ["write-tree", "--missing-ok"], { cwd, env })).said; // Without that, git first downloads every file of the project
  } finally { rmSync(dir, { recursive: true, force: true }); }
  if (!/^[0-9a-f]{40}$/.test(tree) || tree === await git(cwd, "rev-parse", `${tip}^{tree}`)) return null;
  return git(cwd, "-c", `user.name=${ME}`, "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit-tree", tree, "-p", tip, "-m", `Take back #${number}`, "-m", `This reverts commit ${sha}, reversing\nchanges made to ${before}.`);
}

/** Why pull request `pr` may not land while the checks of main fail, or null when it takes back exactly the merge that the checks on main blame now. `found` is what `blame` finds now, from GitHub's checks alone, so the pull request only says what to compare. The app in the repository variable TAKE_BACK_APP has to have opened it, with its note, for the same attempt of the same failed check, and it has to be one commit that undoes that merge and nothing else. */
export async function mends(cwd, pr, found, { app = process.env.TAKE_BACK_APP, appOf = async (slug) => JSON.parse(await must("gh", ["api", `apps/${slug}`])) } = {}) {
  const note = noteOf(pr.body), hex = (s) => /^[0-9a-f]{40}$/.test(s ?? ""), slug = pr.author?.__typename === "Bot" ? /^[a-z0-9][a-z0-9-]*$/i.exec(pr.author.login?.replace(/\[bot\]$/, "") ?? "")?.[0] : null;
  // Only that app's own account has the name of its slug and "[bot]", and nobody else can take it.
  if (!/^\d+$/.test(app ?? "") || !slug || String(await appOf(slug).then((a) => a?.slug === slug && a.id, () => null)) !== app) return "the app that takes changes back didn't open it";
  if (!note || note.head !== pr.headRefOid || pr.headRefName !== `take-back/${note.of}` || ![note.sha, note.first, note.head].every(hex) || ![note.run, note.attempt].every(Number.isInteger)) return "it isn't a pull request as this job makes them";
  const { blocked, step } = found ?? {};
  if (!blocked?.failed || blocked.id !== note.run || blocked.attempt !== note.attempt || blocked.sha !== note.first) return "it was made for another failure, or another attempt of its checks, than the one that main has now";
  if (step?.culprit?.sha !== note.sha) return "the checks on main don't blame the merge that it takes back now";
  try {
    await git(cwd, "fetch", "-q", "--no-tags", "origin", `+refs/heads/${pr.headRefName}:refs/take-back/head`);
    const head = await git(cwd, "rev-parse", "refs/take-back/head"), up = await parentsOf(cwd, head);
    if (head !== pr.headRefOid || up.length !== 1) return "it changed after the job made it";
    const again = await undo(cwd, { sha: note.sha, before: step.before, number: note.of }, up[0]);
    return again && await git(cwd, "rev-parse", `${again}^{tree}`) === await git(cwd, "rev-parse", `${head}^{tree}`) ? null : "it changes more than taking back that merge";
  } catch { return "git can't tell what it takes back"; }
}
/** The first failure after the newest pass on main, from one list of its checks, or null when that can't be told for sure. Main's first parents give the order, not the time. Every push since that pass must have a check in the list, and each of them must have failed, or been skipped because a train had checked that version: one that runs still, was stopped or is missing could pass and move the first failure. Main and GitHub's list of pushes are read first, and what it gives judges the list of checks with git alone, so that list can be read last of all. `pushes` are only for the tests. */
export async function standing(cwd, pushes = () => api("activity?ref=refs/heads/main&per_page=100")) {
  await git(cwd, "fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main");
  const tip = await git(cwd, "rev-parse", "refs/remotes/origin/main"), all = await pushes();
  return async (runs) => {
    const list = await ahead(cwd, runs.map(checkOf), null), { to, blocked } = decide(list);
    const since = to ? list.slice(0, list.indexOf(to)) : [];
    if (!to || !blocked || since[0]?.sha !== tip || !since.every((c) => c.failed || c.skipped)) return null;
    const path = await pathOf(cwd, [to, ...since.reverse()].map((c) => c.sha));
    // Each push since the pass, by GitHub's list of them, has to be one of those checked. The list has to reach back to the pass.
    const mine = all.filter((p) => path?.slice(1).includes(p.after));
    if (!path || !mine.some((p) => p.before === to.sha) || mine.some((p) => !since.some((c) => c.sha === p.after))) return null;
    return blocked;
  };
}
/** The log of one job. A newer `gh` refuses to print a log with codes that color it unless it is told to, and an older one doesn't know that option. A log that can't be read is an error, never an empty log. */
export async function logOf(id) {
  const from = ["api", `repos/${REPO}/actions/jobs/${id}/logs`], option = "--allow-escape-sequences", r = await run("gh", [...from, option]);
  const old = !r.ok && r.out.startsWith(`unknown flag: ${option}`);
  if (!r.ok && !old) throw new Error(`gh ${from.join(" ")}\n${r.out}`);
  return old ? must("gh", from) : r.said;
}
/** What the checks on main say now, from GitHub's records alone: the newest version `good` that passed, the first failure `blocked` after it, and the next `step`, as `next` gives it. `many` says that GitHub lists too many checks of single versions to read. Each round of this job asks it, and so does a train that would take a change back while main fails. */
export async function blame(cwd) {
  const { from, tip, list, whole } = await look(cwd);
  if (!whole) throw new Error("GitHub doesn't list the checks back to where `release` is, so nothing here can name the first failure. Look at main by hand");
  const { to, blocked } = decide(list), good = to?.sha ?? from;
  if (!good || !blocked) return { tip, good, blocked };
  const part = list.slice(list.indexOf(blocked), to ? list.indexOf(to) : undefined), path = await pathOf(cwd, [good, ...part.map((c) => c.sha).reverse()]);
  // Only runs back to the first failure matter. When GitHub lists too many to read, asking again could start the same check over and over.
  const runs = await pages(async (page) => (await api(`actions/workflows/probe.yml/runs?event=workflow_dispatch&branch=main&per_page=100&page=${page}`)).workflow_runs, (some) => some.some((r) => Date.parse(r.created_at) <= blocked.at));
  if (!runs) return { tip, good, blocked, many: true };
  const checks = [...part, ...probes(runs, blocked).filter((c) => path?.includes(c.sha))], jobs = async (c, n) => (await api(`actions/runs/${c.id}/attempts/${n}/jobs?per_page=100`)).jobs;
  for (const c of checks) {
    if (!c.failed || c.attempt < 2) continue;
    const [one, two] = [await jobs(c, 1), await jobs(c, c.attempt)], logs = {};
    for (const j of [...one, ...two]) if (j.conclusion === "failure") logs[j.id] = await logOf(j.id);
    c.again = alike(one, two, logs);
  }
  return { tip, good, blocked, step: next(path, checks) };
}

/** What the first line of a pull request that this script opened says, or null. */
export const noteOf = (body) => { try { return body?.startsWith(MARK) ? JSON.parse(body.slice(MARK.length, body.indexOf(" -->"))) : null; } catch { return null; } };
/** The pull requests that this script has opened, from their first line. */
export const read = (list) => list.filter((p) => p.pull_request && noteOf(p.body)).map((p) => {
  const note = noteOf(p.body);
  return { ...note, number: p.number, open: p.state === "open", merged: p.pull_request.merged_at ? Date.parse(p.pull_request.merged_at) : null, at: Date.parse(p.created_at) };
});
export const bodyOf = (note) => `${MARK}${JSON.stringify(note)} -->\nThis takes back #${note.of}, because the checks of \`main\` fail since it went in: [${note.why}](${note.url}). They failed twice on ${link(note.sha)}, and the version before it passes.\n\nIt goes through the same checks as every pull request. To keep #${note.of} instead, close this one and fix \`main\`. Nobody has to tell the contributor: that happens by itself once this is in, as long as this stays the one commit that the job made.`;
/** Whether a first line has everything that this script wrote into it, and takes back what its branch says. */
const sound = (m, t) => m.of === t.of && Number.isInteger(m.of) && [m.sha, m.head, m.first].every((s) => /^[0-9a-f]{40}$/.test(s ?? "")) && [m.run, m.attempt].every(Number.isInteger) && typeof m.why === "string" && /^https:\/\//.test(m.url ?? "");
/** Which of `taken` landed within a week, so their contributors hear of it: `tell` with their first line, and `lost` those whose first line somebody edited away or changed. Nobody guesses what those took back. */
export const follow = (taken, mine, now = Date.now()) => {
  const landed = taken.filter((t) => t.merged && now - t.merged < 7 * DAY), note = (t) => mine.find((m) => m.number === t.number && sound(m, t));
  return { tell: landed.filter(note).map(note), lost: landed.filter((t) => !note(t)).map((t) => t.number) };
};
/** What the contributor hears once their change is out again. */
export const kind = (t, login, commit) => `${MARK}#${t.number} -->\nHi ${login ? `@${login}` : "there"}, thank you for your work on this. After it went in, a check on \`main\` failed: [${t.why}](${t.url}). So that everybody else can go on, #${t.number} has taken it back for now. Nothing is lost, and we would like to have it.\n\nTo bring it back:\n\n1. Start a new branch from the newest \`main\`\n2. Run \`git revert ${commit}\`, which puts your change back\n3. Fix what the check says, and see that it passes on your computer\n4. Open a new pull request\n\nIf you aren't sure what went wrong, ask here and somebody will help.`;

const post = (path, token, ...fields) => must("gh", ["api", "-X", "POST", `repos/${REPO}/${path}`, ...fields.flatMap((f) => ["-f", f])], token ? { env: { GH_TOKEN: token } } : {});
const notes = async (number) => (await api(`issues/${number}/comments?per_page=100`, "--paginate", "--slurp")).flat();
const comments = async (number) => (await notes(number)).filter((c) => c.user?.login === ME).map((c) => c.body ?? "");
/** Asks a person, once, on each landed take-back in `lost` itself, to tell its contributor by hand. Only a comment of this job's own counts as asked. */
export async function lose(lost, go, read = notes, write = post, say = console.log) {
  for (const n of lost) {
    const t = `${MARK}lost -->\nThis took something back, but somebody changed its first line, so the job can't tell what. So nothing is labeled or told by itself, and nothing more is taken back while it is so. @${REPO.split("/")[0]}, please tell the contributor by hand, and put the line back or close this.`;
    say(`#${n} took something back, but its first line can't be read any more.`);
    if (go && !(await read(n)).some((c) => c.user?.login === ME && c.body?.startsWith(`${MARK}lost `))) await write(`issues/${n}/comments`, null, `body=${t}`);
  }
}

async function main(go) {
  const cwd = process.cwd(), { TAKE_BACK_TOKEN: key, TAKE_BACK_BOT: bot } = process.env;
  const say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${t}\n\n`); };
  /** Tells the maintainers once, in the issue that says `release` is stuck. While there is none, only the summary says it, and a later round tries again. */
  const flag = async (t) => {
    say(t);
    if (!go) return;
    const open = await pages((page) => api(`issues?state=open&creator=${encodeURIComponent(ME)}&per_page=100&page=${page}`)), stuck = open?.find((i) => !i.pull_request && i.body?.startsWith(STUCK));
    if (stuck && !(await comments(stuck.number)).some((c) => c.trim() === t.trim())) await post(`issues/${stuck.number}/comments`, null, `body=${t}`);
  };
  const all = bot ? await pages((page) => api(`issues?state=all&creator=${encodeURIComponent(bot)}&per_page=100&page=${page}`)) : [];
  if (!all) throw new Error("There are too many pull requests to find the ones that take something back");
  const mine = read(all), counted = bot ? await taken(bot, Date.now(), api, 7 * DAY) : [], { tell, lost } = follow(counted ?? [], mine);
  if (!counted) throw new Error("GitHub couldn't say how many were taken back within a day");
  // The comment comes last, so a round that broke off in between does the rest later and never writes twice.
  await lose(lost, go, notes, post, say);
  for (const t of tell) {
    if ((await comments(t.of)).some((c) => c.startsWith(`${MARK}#${t.number} `))) continue;
    const commit = await landed(cwd, t, await api(`pulls/${t.number}`));
    if (!commit) { await flag(`#${t.number} took back #${t.of}, but it isn't the one commit that this job made any more. So #${t.of} gets no label and no comment by itself: please tell its contributor by hand.`); continue; }
    say(`${go ? "Tells" : "Would tell"} the contributor of #${t.of} that #${t.number} took it back.`);
    if (!go) continue;
    await post(`issues/${t.of}/labels`, null, "labels[]=taken-back");
    await post(`issues/${t.of}/comments`, null, `body=${kind(t, (await api(`pulls/${t.of}`)).user?.login, commit)}`);
  }

  const { tip, good, blocked, step = {}, many } = await blame(cwd), open = mine.find((t) => t.open);
  if (open) {
    if (!good || !(await run("git", ["merge-base", "--is-ancestor", open.sha, good], { cwd })).ok) return blocked && (open.run !== blocked.id || open.attempt !== blocked.attempt) ? flag(`#${open.number} was made for another attempt of the checks of ${link(open.first)}, and they ran again since. So it doesn't land by itself, and a person has to look at \`main\`.`) : say(`#${open.number} is taking back #${open.of}. One at a time.`);
    say(`\`main\` passes with #${open.of} in it, so #${open.number} isn't needed.`);
    if (go) await must("gh", ["pr", "close", String(open.number), "-R", REPO, "--comment", `The checks of \`main\` pass again with #${open.of} in it: ${link(good)}. So nothing has to be taken back.`]);
    return;
  }
  if (!good || !blocked) return say(good ? "Nothing has to be taken back." : "No version has passed yet, so nobody can tell which one broke it.");
  if (many) return flag(`GitHub lists too many checks of single versions to read them all. So nothing is taken back by itself, and a person has to look at \`main\`. The first version whose checks failed is ${link(blocked.sha)}.`);
  const { culprit, before } = step;
  if (step.wait) return say(step.wait);
  if (step.unclear) return flag(`${step.unclear} So nothing is taken back by itself, and a person has to look at \`main\`. The first version whose checks failed is ${link(blocked.sha)}.`);
  if (step.rerun) {
    say(`${go ? "Starts" : "Would start"} the failed [checks](${step.rerun.url}) of ${link(step.rerun.sha)} again, to see whether they fail twice.`);
    return go && post(`actions/runs/${step.rerun.id}/rerun-failed-jobs`);
  }
  if (step.check) {
    say(`${go ? "Asks" : "Would ask"} for the checks of ${link(step.check)}, to find the version that broke \`main\`.`);
    return go && post("actions/workflows/probe.yml/dispatches", null, "ref=main", `inputs[sha]=${step.check}`, `inputs[first]=${blocked.sha}`, `inputs[run]=${blocked.id}`, `inputs[attempt]=${blocked.attempt}`);
  }
  if (!culprit) return say("Nothing has to be taken back.");

  const { sha, url, again } = culprit, parents = await parentsOf(cwd, sha), number = Number(/^Merge pull request #(\d+)\b/.exec(await git(cwd, "log", "-1", "--format=%s", sha))?.[1]) || null;
  const pull = number && await api(`pulls/${number}`), was = mine.find((t) => t.of === number && t.merged), what = `${number ? `#${number}` : "A change"} broke \`main\` with ${link(sha)}: [${again.join(", ")}](${url}) failed twice, and the version before it passes.`;
  if (was && Date.now() - was.merged < 2 * 3_600_000) return say(`#${was.number} has just taken back #${number}. Its checks on \`main\` come next.`);
  const files = await changed(cwd, before, sha), later = await after(cwd, sha, tip), commit = await undo(cwd, { sha, before, number }, tip);
  const why = refuse({ parents, before, number, pull, mine, taken: counted, lost, words: parents[1] ? await git(cwd, "log", "--format=%B", `${parents[0]}..${parents[1]}`) : "", files, later, apart: await apartOf(cwd, [tip, commit].filter(Boolean), files, later) });
  if (why) return flag(`${what} It isn't taken back by itself, because ${why}. Please fix it or take it back by hand.`);
  if (!commit) return flag(`${what} It can't be taken back by itself, because that doesn't fit the newest \`main\`. Please fix it or take it back by hand.`);
  if (!go) return say(`${what} Would take it back.`);
  if (!key || !bot) return flag(`${what} Please take it back: \`git revert -m 1 ${sha}\`. This job can't open the pull request itself without its GitHub App, as docs/reviewing.md explains.`);
  // Somebody can have merged something since this round read main, and that can build on it.
  await git(cwd, "fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main");
  if (await git(cwd, "rev-parse", "refs/remotes/origin/main") !== tip) return say(`${what} \`main\` has moved since this round began, so the next round looks again.`);
  const branch = `take-back/${number}`;
  await git(cwd, "push", "-q", "origin", `${commit}:refs/heads/${branch}`);
  try { say(`${what} Takes it back: ${JSON.parse(await post("pulls", key, `title=Take back #${number}`, `head=${branch}`, "base=main", `body=${bodyOf({ of: number, sha, head: commit, first: blocked.sha, run: blocked.id, attempt: blocked.attempt, why: again.join(", "), url })}`)).html_url}`); }
  catch (e) { await git(cwd, "push", "-q", "origin", `:refs/heads/${branch}`); throw e; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.includes("--go"));
