// A train: several pull requests joined to main one after another, checked together, and landed with one push.
// This file holds only the rules. It starts nothing by itself, writes nothing on GitHub and never pushes.
// It handles commits as data: `merge-tree` and `commit-tree` write no files, so nothing from a pull request runs here.
// The ideas come from Andy's own Merge Marshal: a train is bound to exact versions, an unclear answer is never a pass, and a pull request stays out only after failing alone.
import { decides } from "./kinds.mjs";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onlyPlaces } from "./clearing.mjs";
import { must, run } from "./pull-request.mjs";

/** The most pull requests in one train. Their numbers and versions have to fit in the name of a check. */
export const MOST = 10;
const SHA = /^[0-9a-f]{40}$/, BOT = "github-actions[bot]", EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";
// Without renames a change lands only in the files that the pull request names. Otherwise git carries it along when main has moved the file, to a place that nobody looked at.
// Settings from the machine could name a program to run, and hooks are programs, so git gets neither.
const PLAIN = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0" };
const args = (a) => ["-c", "core.hooksPath=/dev/null", "-c", "submodule.recurse=false", "-c", "merge.renames=false", "-c", "merge.directoryRenames=false", ...a];
export const git = (cwd, ...a) => must("git", args(a), { cwd, env: PLAIN });

/** Reads a train that another job wrote, and refuses anything unusual. */
export function readTrain(text) {
  const t = JSON.parse(text), sha = (s) => typeof s === "string" && SHA.test(s), whole = (n) => Number.isSafeInteger(n) && n > 0, line = (s) => typeof s === "string" && !/[\0\r\n]/.test(s);
  const good = t && sha(t.base) && sha(t.tip) && whole(t.at) && Array.isArray(t.cars) && t.cars.length > 0 && t.cars.length <= MOST
    && t.cars.every((c) => c && whole(c.number) && sha(c.sha) && line(c.title) && line(c.from))
    && new Set(t.cars.map((c) => c.number)).size === t.cars.length && new Set(t.cars.map((c) => c.sha)).size === t.cars.length;
  if (!good) throw new Error("This isn't a train.");
  return t;
}

/** Gets the newest commit of each pull request. Gives the reason for each that isn't at the version it was read at. */
export async function fetchCars(cwd, cars) {
  const out = new Map();
  for (const { number, sha } of cars) {
    await git(cwd, "fetch", "-q", "--no-tags", "--no-recurse-submodules", "origin", `refs/pull/${number}/head`);
    if (await git(cwd, "rev-parse", "FETCH_HEAD") !== sha) out.set(number, "it has just changed");
  }
  return out;
}

/** What git's raw list of changes says, with zeros between its parts: every path with its new mode and the name of what it holds. */
export function readRaw(said) {
  const parts = said.split("\0").filter(Boolean);
  return parts.flatMap((p, i) => { if (i % 2) return []; const [, mode, , blob] = p.split(" "); return [{ mode, blob, path: parts[i + 1] }]; });
}
/** Whether a change is a symbolic link that puts one of our own skills where Claude Code looks for it: `.claude/skills/land` leading to `.agents/skills/land`. Git names a file after what it holds, so this knows where the link leads without following it. Any other link is refused.
 *  @param {{ mode: string, path: string, blob?: string }} change */
export function skillLink({ mode, blob, path }) {
  const name = /^\.claude\/skills\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path)?.[1], to = `../../.agents/skills/${name}`;
  return mode === "120000" && !!name && blob === createHash("sha1").update(`blob ${to.length}\0${to}`).digest("hex");
}
/** What differs between two commits: every path with its new mode. */
export async function changes(cwd, from, to) {
  return readRaw(await git(cwd, "diff-tree", "-r", "-z", "--no-renames", "--no-abbrev", from, to));
}

/** The newest commit of pull request `number`, and what joining only it to `base` would change, from git without renames. `changed` is null when it doesn't join, cleanly or as `solved` joins it. */
export async function joinsAs(cwd, base, number) {
  await git(cwd, "fetch", "-q", "--no-tags", "--no-recurse-submodules", "origin", `refs/pull/${number}/head`);
  const sha = await git(cwd, "rev-parse", "FETCH_HEAD"), r = await run("git", args(["merge-tree", "--write-tree", base, sha]), { cwd, env: PLAIN }), tree = r.said.split("\n")[0];
  const fits = r.ok ? tree : await solved(cwd, base, sha);
  return { sha, tree: SHA.test(fits ?? "") ? fits : null, changed: SHA.test(fits ?? "") ? await changes(cwd, base, fits) : null };
}

/** Why what a pull request really changes isn't what the rules looked at, or null: only ordinary files that GitHub lists for it. One that a person `cleared` may also delete files, make them programs, or link one of our skills, because they looked. A pull request that takes a change `back` may only delete one, because taking back a merge that added a file deletes it.
 *  @param {{ mode: string, path: string, blob?: string }[]} changed
 *  @param {string[]} files
 *  @param {string | false} [how] */
export function odd(changed, files, how = false) {
  const plain = how === "cleared" ? /^(100644|100755|000000)$/ : how === "back" ? /^(100644|000000)$/ : /^100644$/, c = changed.find((x) => !(plain.test(x.mode) || (how === "cleared" && skillLink(x))) || !files.includes(x.path));
  return c ? `it would also change ${c.path}, which isn't among its files` : null;
}
/** The first of these files that also changed between two commits, if any. */
export async function alsoChanged(cwd, from, to, changed) {
  const there = new Set((await changes(cwd, from, to)).map((c) => c.path));
  return changed.find((c) => there.has(c.path))?.path;
}
/** The first of these files that main ever held in another way since this version left it, if any, even when it was taken back since. Its checks could have run in between.
 *  Main only ever moves forward, so everything it held since then comes after the point where the two parted. Each version after that point is compared with it, whatever way it was made. So a branch
 *  that took in the newest main and then landed doesn't count for what it took in, and neither parents, conflicts nor git's own reading of the history can hide anything. A step on a branch that never
 *  was main by itself counts too when it came after that point: that asks for one reading too many, never one too few. */
export async function everChanged(cwd, sha, main, changed) {
  const all = [...new Set(changed.map((c) => c.path))], lots = [];
  if (all.some((f) => f.includes("\ufffd"))) throw new Error("A file has a name that isn't text.");
  // A person may clear a pull request with thousands of files, more than one command can take.
  let room = 0;
  for (const f of all) { const size = Buffer.byteLength(f) + 16; if (size > room) { lots.push([]); room = 100_000; } lots.at(-1).push(f); room -= size; }
  for (const from of (await git(cwd, "merge-base", "--all", sha, main)).split("\n")) {
    const was = await git(cwd, "rev-parse", "--verify", `${from}^{tree}`), trees = new Set((await git(cwd, "log", "--ancestry-path", "--format=%T", `${from}..${main}`)).split("\n").filter(Boolean));
    if (trees.size === 0) continue;
    const pairs = [...trees].map((t) => `${was} ${t}\n`), input = pairs.join("");
    for (const lot of lots) {
      // Git repeats each pair. Behind it, each file that differs has a record that starts with a colon, a zero, its name and a zero. Git leaves out a pair that it can't read and still ends well, so all must be there.
      const said = `${await must("git", args(["--literal-pathspecs", "diff-tree", "--stdin", "-r", "-z", "--no-renames", "--raw", "--", ...lot]), { cwd, env: PLAIN, input })}\n`;
      let at = 0, hit; const next = () => { const from = at; at = said.indexOf("\0", from) + 1; if (at === 0) throw new Error("Git's answer about main can't be read."); return said.slice(from, at - 1); };
      for (const p of pairs) {
        if (!said.startsWith(p, at)) throw new Error("Git didn't compare every version of main.");
        for (at += p.length; said[at] === ":";) { next(); const name = next(); hit ??= name; }
      }
      if (said.slice(at).trim()) throw new Error("Git's answer about main can't be read.");
      if (hit !== undefined) return hit;
    }
  }
}

/** The lines that a file gains and loses between two commits, in order and without their numbers, or null when git gives none. */
async function linesOf(cwd, from, to, path) {
  // `--text`, because a repository's own settings can call a file binary, and then git would show no line at all.
  const said = await git(cwd, "--literal-pathspecs", "diff-tree", "-p", "-U0", "--no-renames", "--no-color", "--no-ext-diff", "--no-textconv", "--text", "--diff-algorithm=myers", from, to, "--", path), at = said.indexOf("\n@@ ");
  return at < 0 ? null : said.slice(at + 1).split("\n").filter((l) => !l.startsWith("@@ ")).join("\n");
}
/** Those of `paths` in which a person who read pull request `sha` joined with main `read` would find nothing new on `main`:
 *  - `main` now holds the very file that the pull request holds, and the joined file is the one they read.
 *  - Main changed another part of the file: both versions join cleanly, and the pull request still adds and takes away exactly the lines they read (Andy, December 31, 2026). Files that decide what lands and who may land it don't count, see `decides`.
 *  Everything else is left out, so it is read again. */
export async function stillRead(cwd, read, main, sha, paths) {
  const names = (await git(cwd, "log", "-m", "--no-renames", "--name-only", "--format=", "-z", `${read}..${main}`)).split(/[\0\n]+/), touched = new Set(names), asked = [...new Set(paths)].filter((p) => touched.has(p)), held = new Set();
  if (!asked.length || read === main) return held;
  const trees = [];
  for (const on of [read, main]) { const r = await run("git", args(["merge-tree", "--write-tree", on, sha]), { cwd, env: PLAIN }), tree = r.said.split("\n")[0]; if (!r.ok || !SHA.test(tree)) return held; trees.push(tree); }
  const [was, now] = trees, entry = async (at, path) => (await git(cwd, "--literal-pathspecs", "ls-tree", "-z", at, "--", path)).split("\t")[0];
  // Gets all their versions at once. The job's copy has none of them, and one by one, 40 files took 13 seconds.
  const compared = asked.filter((p) => !decides(p));
  if (compared.length) for (const [from, to] of [[read, was], [main, now]]) await git(cwd, "--literal-pathspecs", "diff-tree", "-r", "--numstat", "--no-renames", "--no-ext-diff", "--no-textconv", from, to, "--", ...compared);
  for (const path of asked) {
    const [own, there, before, after] = await Promise.all([sha, main, was, now].map((at) => entry(at, path)));
    if (own && own === there && before === after && own === after) { held.add(path); continue; }
    if (decides(path) || ![own, there, before, after].every((e) => e.startsWith("100644 blob "))) continue;
    const [then, today] = await Promise.all([linesOf(cwd, read, was, path), linesOf(cwd, main, now, path)]);
    if (then !== null && then === today) held.add(path);
  }
  return held;
}

/** Why a pull request that a person read on main `read`, as its mark names it, can't go on `main`, or null. `read` must name exactly one commit that `main` holds. Main mustn't have changed a file
 *  that pull request `sha` changes since then, by history, also not when that change was taken back, unless `stillRead` says that nothing in it is new to them. Those are `changed`, what joining it changes now, and what its own commits change. */
export async function sinceRead(cwd, read, main, sha, changed = []) {
  try {
    const at = /^[0-9a-f]{12,40}$/.test(read ?? "") && main ? await run("git", args(["rev-parse", "-q", "--verify", `${read}^{commit}`]), { cwd, env: PLAIN }) : null;
    if (!at?.ok || !SHA.test(at.said) || !at.said.startsWith(read) || !(await run("git", args(["merge-base", "--is-ancestor", at.said, main]), { cwd, env: PLAIN })).ok) return "the main that someone read isn't on main";
    const own = await changes(cwd, await git(cwd, "merge-base", at.said, sha), sha), every = [...changed, ...own], held = await stillRead(cwd, at.said, main, sha, every.map((c) => c.path)), files = every.filter((c) => !held.has(c.path)), path = await alsoChanged(cwd, at.said, main, files) ?? await everChanged(cwd, at.said, main, files);
    return path ? `main has changed ${path} since someone read it` : null;
  } catch { return "git couldn't compare it with the main that someone read"; }
}
/** What a person says they read, `--read HEAD:MAIN` as the review printed it: pull request commit `sha` joined with main `MAIN`. Gives null while that still holds on `main`, also after main
 *  moved without changing one of its files, or why it is shown again. `changed` is what joining it changes now, where git can carry an edit to a file that main renamed. */
export async function readAs(cwd, given, sha, main, changed = []) {
  const [, head, shown] = /^([0-9a-f]{12,40}):([0-9a-f]{12,40})$/.exec(given ?? "") ?? [];
  if (!head || !sha.startsWith(head)) return "nobody read this commit yet";
  return main.startsWith(shown) ? null : await sinceRead(cwd, shown, main, sha, changed);
}
/** The words to pass after reading `sha` joined with `main`. */
export const readWord = (sha, main) => `${sha.slice(0, 12)}:${main.slice(0, 12)}`;
/** What joining a pull request would change that isn't its own, or an empty list. `base` is main before anything was joined. A change that it made and took back shows in no list, and once another pull request brought that change along, it could undo the same change on main. */
export async function strays(cwd, base, tip, tree, sha) {
  const own = new Set((await changes(cwd, await git(cwd, "merge-base", base, sha), sha)).map((c) => c.path));
  return (await changes(cwd, tip, tree)).map((c) => c.path).filter((p) => !own.has(p));
}

/** Long enough that no file holds it by chance, and a file that does is left to a person. */
const LINE = 60, JOINED = /\.(mjs|js|ts|tsx|css|md)$/;
/** What the lines of one side name: each import or list entry as a whole, and otherwise what stands before the first `:`, `=`, `(` or `{` of the outermost lines. Two sides that name the same thing changed one thing, even when git sees only new lines. */
function named(lines) {
  const real = lines.filter((l) => l.trim() && !/^\s*(\/\/|\/?\*|[)\]}])/.test(l)), edge = Math.min(...real.map((l) => l.search(/\S/)));
  return real.filter((l) => l.search(/\S/) === edge).map((l) => (/^\s*(import\b|[-|>#]|\d+\.)/.test(l) ? l : /^[^:=({]*/.exec(l)[0]).trim());
}
/** A file in which two sides only added lines at the same spot, with both of them, main's first. Null for every other conflict: an edited line, a removed one, or two that name the same thing.
 *  @param {string} said what `git merge-file --diff3` wrote, with marks that are LINE long */
export function bothAdded(said) {
  const mark = (c) => c.repeat(LINE), out = [];
  let part = "", ours = [], base = [], theirs = [];
  for (const l of said.split("\n")) {
    if (l.startsWith(mark("<"))) { if (part) return null; part = "ours"; ours = []; base = []; theirs = []; }
    else if (l.startsWith(mark("|"))) { if (part !== "ours") return null; part = "base"; }
    else if (l.startsWith(mark("="))) { if (part !== "base") return null; part = "theirs"; }
    else if (l.startsWith(mark(">"))) {
      if (part !== "theirs" || base.length || !ours.length || !theirs.length) return null;
      const taken = new Set(named(ours));
      if (named(theirs).some((n) => taken.has(n))) return null;
      out.push(...ours, ...theirs); part = "";
    } else (part === "ours" ? ours : part === "base" ? base : part === "theirs" ? theirs : out).push(l);
  }
  return part ? null : out.join("\n");
}
/** The same for what the program answered. Its code is the number of conflicts, up to 127. After any other end the text can be empty or cut short, so it never counts. */
export const joinOf = ({ code, said }) => (Number.isInteger(code) && code >= 0 && code <= 127 && said.endsWith("\n") ? bothAdded(said) : null);
/** The joined files of a pull request that a person cleared, where every conflict is one that `bothAdded` solves, or null. As when two cities each add their own line to one list. Data is never joined this way, because a map or a list in JSON can stay readable and still be wrong. The checks of the train run on what comes out. */
export async function solved(cwd, tip, sha) {
  const r = await run("git", args(["merge-tree", "--write-tree", "-z", "--no-messages", tip, sha]), { cwd, env: PLAIN }), [tree, ...rows] = r.said.split("\0").filter(Boolean), files = new Map();
  if (r.code !== 1 || !SHA.test(tree)) return null;
  for (const row of rows) {
    const [, mode, blob, stage, path] = /^(\d{6}) ([0-9a-f]{40}) ([123])\t([^]+)$/.exec(row) ?? [];
    if (mode !== "100644" || !JOINED.test(path)) return null;
    files.set(path, { ...files.get(path), [stage]: blob });
  }
  if (!files.size || [...files.values()].some((f) => !f[1] || !f[2] || !f[3])) return null;
  const dir = await mkdtemp(join(tmpdir(), "join-")), env = { ...PLAIN, GIT_INDEX_FILE: join(dir, "index") };
  try {
    await must("git", args(["read-tree", tree]), { cwd, env });
    for (const [path, f] of files) {
      const texts = await Promise.all([f[2], f[1], f[3]].map(async (blob, i) => { const at = join(dir, String(i)); const text = (await must("git", args(["cat-file", "blob", blob]), { cwd, env: PLAIN, whole: true })); await writeFile(at, text); return text; }));
      if (texts.some((t) => !t.endsWith("\n") || t.includes("\r") || t.includes("\0") || t.includes("\uFFFD") || /^([<|=>])\1{59}/m.test(t))) return null;
      const m = await run("git", args(["merge-file", "-p", "--diff3", `--marker-size=${LINE}`, ...[0, 1, 2].map((i) => join(dir, String(i)))]), { cwd, env: PLAIN, whole: true }), text = joinOf(m);
      if (text === null) return null;
      await writeFile(join(dir, "joined"), text);
      const blob = await must("git", args(["hash-object", "-w", "--no-filters", join(dir, "joined")]), { cwd, env: PLAIN });
      await must("git", args(["update-index", "--cacheinfo", `100644,${blob},${path}`]), { cwd, env });
    }
    // Without `--missing-ok` git first downloads every file of the project into the copy without them that the job works in, which took four minutes.
    return await must("git", args(["write-tree", "--missing-ok"]), { cwd, env });
  } finally { await rm(dir, { recursive: true, force: true }); }
}

/** The last line of what a train puts on main. Check.yml reads it from the newest commit of a push: with CHECKED, those checks ran on this very version already, so they don't run again. A train joined to a newer main has another version, and one that takes a change back has to make main pass again, so both say LATER. */
export const CHECKED = "Checked: by its merge train", LATER = "Checked: on main, after it landed";
/** Whether it takes a change back, by the name of its branch. */
export const isBack = (c) => /\/take-back\/\d+$/.test(c.from);
/** Joins them to `base` in order, with one merge commit each, so the contributors page and the certificates find every one. One that doesn't fit stays out, and the rest go on. The same base, pull requests and time always give the same commit, so another job can build it again and compare. One with `files`, as GitHub lists them, may change only those. One that a person `cleared` may change any file, but only into an ordinary file, a program or a link to one of our skills, or delete it, and none that an earlier one changes. Where a cleared one conflicts and `solved` can join it, it goes in that way, and the train says so with `both`, so that the next job builds the same again. `moved` says that main is newer than the one that the train was checked on. */
export async function joinCars(cwd, { base, cars, at, moved = false }) {
  const joined = [], out = new Map(), changed = new Map();
  let tip = base, later = moved;
  for (const car of cars) {
    const { number, sha, title, from, files, cleared, both: added } = car;
    const r = await run("git", args(["merge-tree", "--write-tree", tip, sha]), { cwd, env: PLAIN });
    let tree = r.said.split("\n")[0];
    // Git also ends with 1 when a commit is missing. Only a real conflict comes with a tree.
    const mended = r.code === 1 && SHA.test(tree) && (cleared || added) ? await solved(cwd, tip, sha) : null;
    if (mended) tree = mended;
    else if (r.code === 1 && SHA.test(tree)) { out.set(number, "it doesn't join main and the others cleanly"); continue; }
    if (!(r.ok || mended) || !SHA.test(tree)) throw new Error(`#${number} couldn't be joined: ${r.out.split("\n").at(-1)}`);
    const now = await changes(cwd, tip, tree);
    if (!now.length) { out.set(number, "it changes nothing on main"); continue; }
    if (now.some((c) => c.path.startsWith(".github/"))) { out.set(number, "it changes .github, so a person has to merge it"); continue; }
    if (now.some((c) => c.mode === "160000")) { out.set(number, "it adds another repository"); continue; }
    const [stray] = await strays(cwd, base, tip, tree, sha);
    if (stray) { out.set(number, `it would also change ${stray}, which isn't among its files`); continue; }
    // Landing would refuse it, so it mustn't hold up the others in every train.
    const more = files ? odd(now, files, car.back && cars.length === 1 && "back") : cleared && odd(now, now.map((c) => c.path), "cleared");
    if (more) { out.set(number, more); continue; }
    // A person read it without what an earlier one in this train does to the same file, and landing it after that one would end what they read.
    // By history, as landing asks: its own changes count, and an earlier one that changed a file and took it back counts too.
    const mine = cleared && tip !== base ? [...now, ...await changes(cwd, await must("git", args(["merge-base", base, sha]), { cwd, env: PLAIN }), sha)] : [], held = mine.length ? await stillRead(cwd, base, tip, sha, mine.map((c) => c.path)) : new Set();
    const both = mine.length && await everChanged(cwd, base, tip, mine.filter((c) => !held.has(c.path)));
    if (both) { const [n] = (await Promise.all(joined.map(async (c) => [c.number, await git(cwd, "--literal-pathspecs", "rev-list", "--full-history", "-n", "1", c.sha, `^${base}`, "--", both)]))).find(([, r]) => r) ?? []; out.set(number, `${n ? `#${n}` : "an earlier one"} in this train also changes ${both}, which someone read without it`); continue; }
    const date = `${at} +0000`, env = { ...PLAIN, GIT_AUTHOR_NAME: BOT, GIT_AUTHOR_EMAIL: EMAIL, GIT_AUTHOR_DATE: date, GIT_COMMITTER_NAME: BOT, GIT_COMMITTER_EMAIL: EMAIL, GIT_COMMITTER_DATE: date };
    later ||= isBack(car);
    tip = await must("git", args(["commit-tree", tree, "-p", tip, "-p", sha, "-m", `Merge pull request #${number} from ${from}`, "-m", title, "-m", later ? LATER : CHECKED]), { cwd, env });
    joined.push({ number, sha, title, from, ...(mended ? { both: true } : {}) });
    changed.set(number, now);
  }
  return { train: joined.length ? { base, tip, at, cars: joined } : null, out, changed };
}

/** Builds a train again from its pull requests, and refuses unless it is the very same commit. Gives what each one changes. */
export async function confirm(cwd, train) {
  await git(cwd, "cat-file", "-e", `${train.base}^{commit}`);
  for (const [number, why] of await fetchCars(cwd, train.cars)) throw new Error(`#${number} left the train: ${why}`);
  const { train: again, out, changed } = await joinCars(cwd, train);
  for (const [number, why] of out) throw new Error(`#${number} left the train: ${why}`);
  if (again.tip !== train.tip) throw new Error(`This isn't the same train: ${again.tip} instead of ${train.tip}`);
  return changed;
}

/** A pull request at one version, short enough for the name of a check. A new version has a new key, so what happened to the old one no longer counts. */
export const keyOf = ({ number, sha }) => `#${number}@${sha.slice(0, 12)}`;
export const PARTS = ["places", "tests", "build"], STEP = "Check the train";
export const nameOf = (cars) => cars.map(keyOf).join(" ");
/** What earlier trains did, newest first, from the names and answers of their checks on GitHub. Each run has its `checks` and the time it ended, `at`. Only a finished check that said no counts as failed, and only three that ran and said yes as passed. Everything else is unclear. */
export function historyOf(runs) {
  return runs.flatMap(({ checks, at }) => {
    const parts = checks.flatMap((c) => { const m = /^(?:train \/ )?(\w+) of ((?:#\d+@[0-9a-f]{12} ?)+)$/.exec(c.name); return m && PARTS.includes(m[1]) ? [{ part: m[1], cars: m[2].trim(), c }] : []; });
    if (!parts.length || parts.some((p) => p.cars !== parts[0].cars)) return [];
    const says = (c, answer) => c.conclusion === answer && c.steps?.some((s) => s.name === STEP && s.conclusion === answer);
    const failed = parts.some(({ c }) => says(c, "FAILURE"));
    const passed = PARTS.every((name) => { const all = parts.filter((p) => p.part === name); return all.length === 1 && says(all[0].c, "SUCCESS"); });
    return [{ cars: parts[0].cars.split(" "), result: failed ? "failed" : passed ? "passed" : "unclear", at }];
  });
}

export const LANES = ["fast", "slow"];
/** The lane of a pull request, from what joining it changes, which git says. Only its own places, with their drawing scripts, take the fast lane, where only those are built. One that takes a change back takes the slow lane, because it mends a failing `main`.
 *  @param {{ changed: { path: string }[] | null, back?: boolean }} pull @param {string[]} places */
export const laneOf = ({ changed, back }, places) => (!back && changed && onlyPlaces(changed.map((c) => c.path), places) ? "fast" : "slow");
/** How many fill a train of the slow lane, and how long one waits for the others, in minutes. */
export const FULL = 3, LONGEST = 60;
/** Why a train of the slow lane waits for more, or null. It leaves at once for one that takes a change back, that no person had to clear, or that a train checked before, because those have waited already. */
export function waitsFor(ready, history, now = Date.now()) {
  if (ready.length >= FULL || ready.some((p) => p.back || !p.clearedAt || history.some((t) => t.cars.includes(keyOf(p))))) return null;
  const left = Math.ceil(LONGEST - (now - Math.min(...ready.map((p) => p.clearedAt))) / 60_000);
  return left > 0 ? `${ready.length === 1 ? "one is" : `${ready.length} are`} ready, and it leaves with ${FULL} or in ${left} minutes` : null;
}

/** Who goes next. `ready` is in the order they came, and `history` is newest first.
 *  Those that weren't in a failed train go together, first come first served. In between, a failed train is tried again by halves, until one fails alone, unless one of it has left since. Only one that fails alone stays out, and only after two tries, because main itself can be broken for a moment. One without a clear answer three times only rests for an hour. */
export function nextTrain(ready, history, now = Date.now()) {
  const out = new Map(), alone = (key, result) => history.filter((t) => t.result === result && t.cars.length === 1 && t.cars[0] === key);
  const left = ready.filter((p) => {
    const unclear = alone(keyOf(p), "unclear"), why = alone(keyOf(p), "failed").length >= 2 ? "its checks failed twice when it was alone" : unclear.length >= 3 && !(now - unclear[0].at > 3600_000) ? "its checks gave no clear answer three times, so it rests for an hour" : null;
    if (why) out.set(p.number, why);
    return !why;
  });
  // The last train that each was in. A pass clears it.
  const last = new Map(left.map((p) => [keyOf(p), history.find((t) => t.cars.includes(keyOf(p)))]));
  // Once one of a failed train has a new commit or isn't ready any more, and it never passed since, the others may go with everybody again. It was most likely the cause, and by halves each of them would cost a whole train. If not, that next train fails and its halves find out.
  const here = new Set(ready.map(keyOf)), freed = (t) => t.cars.some((k) => !here.has(k) && history.find((h) => h.cars.includes(k)) === t);
  const suspect = (p) => { const t = last.get(keyOf(p)); return Boolean(t && t.result !== "passed" && !freed(t)); };
  // Those that passed but didn't land get up to half of the seats, whoever missed it first, so a stream of new ones never leaves them behind, and ten that keep missing it never hold up the rest.
  const missed = (p) => (last.get(keyOf(p))?.result === "passed" ? last.get(keyOf(p)) : undefined), all = left.filter((p) => !suspect(p)), back = all.filter(missed).sort((a, b) => history.indexOf(missed(b)) - history.indexOf(missed(a))), first = all.filter((p) => !missed(p));
  const half = Math.max(Math.floor(MOST / 2), MOST - first.length), fresh = [...back.slice(0, half), ...first, ...back.slice(half)], suspects = left.filter(suspect);
  // They take turns, so neither waits for the other forever. The last train was a second try when one in it had gone wrong before that.
  const again = history[0]?.cars.some((k) => { const before = history.slice(1).find((t) => t.cars.includes(k)); return before && before.result !== "passed"; });
  const turn = suspects.length && (!fresh.length || (!again && suspects.some((p) => !history[0]?.cars.includes(keyOf(p)))));
  if (!turn) return { cars: fresh.slice(0, MOST), out };
  // The suspects that waited longest go first.
  const seen = (p) => history.indexOf(last.get(keyOf(p))), oldest = Math.max(...suspects.map(seen)), group = suspects.filter((p) => seen(p) === oldest);
  return { cars: group.slice(0, Math.ceil(group.length / 2)), out };
}
/** The next train on this main, or null. When none of a group fits, the others get their turn, so one that keeps conflicting never holds them up. */
export async function makeTrain(cwd, { base, ready, history, at }) {
  const out = new Map();
  for (let left = ready; left.length;) {
    const next = nextTrain(left, history, at * 1000);
    for (const [number, why] of next.out) out.set(number, why);
    if (!next.cars.length) break;
    const changed = await fetchCars(cwd, next.cars), made = await joinCars(cwd, { base, at, cars: next.cars.filter((c) => !changed.has(c.number)) });
    for (const [number, why] of [...changed, ...made.out]) out.set(number, why);
    if (made.train) return { train: made.train, out };
    left = left.filter((p) => !out.has(p.number));
  }
  return { train: null, out };
}
