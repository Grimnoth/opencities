// What `npm run ready` and `npm run review` share: running checks side by side, a site to look at, and pictures of the landmarks.
import { execFile, spawn } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { totalmem } from "node:os";
import { join } from "node:path";
import { REPO } from "./clearing.mjs";

export { REPO };
const json = (f) => JSON.parse(readFileSync(f, "utf8")), wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** What `npm run review` left in `folder` for `npm run finish`, or `why` there is nothing for commit `sha`. A merge takes only a review whose checks all passed, in passed.json.
 *  A train takes only one where a person read it and none of its code ran, in read.json, and only for exactly the commit that was read. Neither takes the other's. */
export function handedOver(folder, number, sha, train = false) {
  const file = join(folder, train ? "read.json" : "passed.json"), again = `npm run review -- ${number}${train ? " --train" : ""}`, r = existsSync(file) && json(file);
  if (!r || !!r.train !== train) return { why: `Review it first: ${again}` };
  if (!train && !r.ok) return { why: `Something failed in the review. Fix it, then run: ${again}` };
  return r.sha === sha ? r : { why: `The pull request has newer commits than the review. Review it again: ${again}` };
}

/** Names of settings that can hold a key, a password or a way to log in somewhere. */
const SECRET = /TOKEN|SECRET|PASS|CREDENTIAL|KEY|AUTH|COOKIE|SESSION|IPC_HANDLE|^GIT_CONFIG|^(GH|GITHUB|NPM_CONFIG|AWS|AZURE|GCP|GOOGLE|OPENAI|ANTHROPIC|EXA|CLOUDFLARE|CF|VERCEL|POSTHOG|SENTRY|DOCKER|HF)_/i;
/** The settings of this computer without those, for code from a pull request. What git and gh keep in files, such as gh's own login, that code can still read. */
export const bare = (env = process.env) => Object.fromEntries(Object.entries(env).filter(([k]) => !SECRET.test(k)));
/** Runs a program without a shell. `out` is everything it printed, and `said` only its answer, without hints and warnings. After `timeout` milliseconds it is stopped. With `bare` it gets none of the keys and logins in the settings, for code from a pull request. `input` is what it reads. With `whole`, spaces and lines at the ends of `said` stay.
 *  @param {string} command
 *  @param {string[]} args
 *  @param {{ cwd?: string, env?: Record<string, string>, timeout?: number, bare?: boolean, input?: string, whole?: boolean }} [options]
 *  @returns {Promise<any>} */
export const run = (command, args, { cwd, env, timeout, bare: strip, input, whole } = {}) => new Promise((done) => {
  const p = spawn(command, args, { cwd, env: { ...(strip ? bare() : process.env), ...env }, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"], timeout });
  let out = "", said = "";
  for (const s of [p.stdout, p.stderr]) s.setEncoding("utf8"); // Otherwise a letter that arrives in two halves is lost.
  p.stdout.on("data", (d) => { said += d; });
  for (const s of [p.stdout, p.stderr]) s.on("data", (d) => { out += d; });
  // A program that stops early closes its end. Its own answer says why.
  if (input !== undefined) { p.stdin.on("error", () => {}); p.stdin.end(input); }
  p.on("error", (e) => done({ ok: false, out: e.message, said: "" }));
  p.on("close", (code) => done({ ok: code === 0, code, out: out.trim(), said: whole ? said : said.trim() }));
});
/** How long the speed test of one place may take. It usually takes under a minute, and a few minutes without a graphics card. */
export const SPEED = 10 * 60_000;
/** Measures the speed of one place with `npm run speed`, in a program of its own. A browser that freezes never says so, so after `limit` milliseconds the program is stopped,
 *  and after `grace` more it is killed, with what it started. Nothing it says after that counts. `problem` says what froze. `ps` gets `look` milliseconds each time.
 *  @param {string} cwd
 *  @param {string} place
 *  @param {string} site
 *  @param {{ bare?: boolean, limit?: number, grace?: number, script?: string, look?: number, list?: () => string | Promise<string>, signal?: (pid: number, signal: NodeJS.Signals) => unknown }} [options]
 *  @returns {Promise<{ ok: boolean, code?: number | null, out: string, problem?: string }>} */
export const speedOf = (cwd, place, site, { bare: strip, limit = SPEED, grace = 10_000, script = "site/scripts/speed.mjs", look = 3000, list = ps, signal = process.kill } = {}) => new Promise((done) => {
  const p = spawn("node", [script, place], { cwd, env: { ...(strip ? bare() : process.env), SITE: site }, stdio: ["ignore", "pipe", "pipe"] });
  /** @type {NodeJS.Timeout[]} */
  const timers = [];
  let out = "", froze = "", code = /** @type {number | null} */ (null), over = false, cleaned = false;
  /** @type {Promise<Proc[] | null>} */
  let first = Promise.resolve(null);
  /** @param {{ ok: boolean, code?: number | null, out: string, problem?: string }} r */
  const end = (r) => { if (over) return; over = true; timers.forEach(clearTimeout); p.stdout.destroy(); p.stderr.destroy(); done(r); };
  const finish = () => end(froze ? { ok: false, code, out: `${out.trim()}\n✗ ${froze}`.trim(), problem: froze } : { ok: code === 0, code, out: out.trim() });
  /** The processes now, or null when `ps` fails, says nothing it can read, or takes longer than `look`. */
  const listing = () => Promise.race([Promise.resolve().then(list).catch(() => ""), new Promise((ok) => setTimeout(ok, look, "").unref())]).then(processes);
  // Playwright starts its browser in a process group of its own, which a signal to this program never reaches. So what the program started is found with `ps`.
  const clean = async () => {
    if (cleaned) return;
    cleaned = true;
    const was = await first, ids = strays(p.pid, was, await listing());
    if (!was || !ids) froze += "\nA browser it started may still be running. Find it with: ps -A | grep -i chrom";
    for (const id of ids ?? []) try { signal(id, "SIGKILL"); } catch { /* gone */ }
    try { p.kill("SIGKILL"); } catch { /* gone */ }
    finish();
  };
  for (const s of [p.stdout, p.stderr]) { s.setEncoding("utf8"); s.on("data", (d) => { if (!froze) out += d; }); }
  timers.push(setTimeout(() => {
    froze = `The speed test of ${place} froze: the browser didn't answer in ${Math.round(limit / 60_000)} minutes. Close other programs and run it again: npm run speed -- ${place}`;
    p.kill("SIGTERM");
    first = listing();
    timers.push(setTimeout(clean, grace));
  }, limit));
  p.on("error", (e) => end({ ok: false, out: e.message }));
  // A browser it started may still hold its output open, so the program is over once it ends, and what it says a moment later still counts.
  p.on("exit", (c) => {
    code = c;
    if (froze) clean(); else { clearTimeout(timers[0]); timers.push(setTimeout(finish, 2000)); }
  });
  p.on("close", () => { if (!froze) finish(); });
});
/** @typedef {{ pid: number, ppid: number, pgid: number, start: string }} Proc */
/** Every process, with when it started, on macOS and Linux. Windows has no `ps`, so there it finds none.
 *  @returns {Promise<string>} */
const ps = () => new Promise((ok) => {
  if (process.platform === "win32") return ok("");
  execFile("ps", ["-A", "-o", "pid=,ppid=,pgid=,lstart="], { encoding: "utf8", timeout: 3000, killSignal: "SIGKILL", maxBuffer: 8 << 20, env: { ...process.env, LC_ALL: "C" } }, (e, said) => ok(e ? "" : said));
});
/** The lines of `ps` that read fully, or null when none does.
 *  @param {unknown} said
 *  @returns {Proc[] | null} */
export function processes(said) {
  const found = [];
  for (const line of String(said ?? "").split("\n")) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+([A-Z][a-z]{2}\s+[A-Z][a-z]{2}\s+\d{1,2}\s+\d\d:\d\d:\d\d\s+\d{4})\s*$/.exec(line);
    if (m) found.push({ pid: Number(m[1]), ppid: Number(m[2]), pgid: Number(m[3]), start: m[4].replace(/\s+/g, " ") });
  }
  return found.length ? found : null;
}
/** What may be stopped of what `root` started: a process that `before` showed under it and that has the same start time now, or one that `now` shows under it, if
 *  `root` itself still has the start time it had then. So a number that another program got since is left alone. A group only when its first process is one of those.
 *  Null when `now` can't be read.
 *  @param {number | undefined} root
 *  @param {Proc[] | null} before
 *  @param {Proc[] | null} now
 *  @returns {number[] | null} */
export function strays(root, before, now, self = process.pid) {
  if (!now) return null;
  /** @param {Proc} r */
  const key = (r) => `${r.pid} ${r.start}`;
  /** @param {Proc[]} rows */
  const under = (rows) => {
    /** @type {Map<number, Proc[]>} */
    const kids = new Map();
    for (const r of rows) { const k = kids.get(r.ppid); if (k) k.push(r); else kids.set(r.ppid, [r]); }
    /** @type {Proc[]} */
    const found = [];
    const seen = new Set([root]);
    for (const todo = [root]; todo.length;) for (const r of kids.get(/** @type {number} */ (todo.pop())) ?? []) if (!seen.has(r.pid)) { seen.add(r.pid); found.push(r); todo.push(r.pid); }
    return found;
  };
  const top = before?.find((r) => r.pid === root), still = top && now.some((r) => r.pid === root && r.start === top.start);
  const was = new Set(before && top ? under(before).map(key) : []), fresh = new Set(still ? under(now).map((r) => r.pid) : []), mine = now.find((r) => r.pid === self)?.pgid;
  /** @param {number} id */
  const safe = (id) => Number.isInteger(id) && id > 1 && id !== self && id !== root && id !== mine;
  const pids = new Set(now.filter((r) => safe(r.pid) && (fresh.has(r.pid) || was.has(key(r)))).map((r) => r.pid));
  const groups = new Set(now.filter((r) => pids.has(r.pid) && pids.has(r.pgid)).map((r) => r.pgid));
  return [...pids, ...[...groups].map((g) => -g)];
}
/** The same, for a command that has to work.
 *  @param {Parameters<typeof run>} a */
export async function must(...a) { const r = await run(...a); if (!r.ok) throw new Error(`${a[0]} ${a[1].join(" ")}\n${r.out}`); return r.said; }

/** Git without its hooks, for putting a pull request's files in a folder. A hook that somebody set up can start a script from that folder, before anyone read it. */
export const NO_HOOKS = ["-c", "core.hooksPath=/dev/null"];
/** Runs git's `checkout` or `merge` in `cwd`, but stops rather than overwrite a file that git ignores, which can be somebody's own work. Git's own flag misses a merge of two
 *  lines of work, so for a merge the files it would write are compared first. Our own build output may go. Hooks stay off, except with `--verify`, for the merge that goes on main after everything was read. */
export async function gently(cwd, what, ...a) {
  const into = what === "merge" && (await run("git", ["merge-tree", "--write-tree", "HEAD", a.at(-1)], { cwd })).said.split("\n")[0];
  if (into && /^[0-9a-f]{40,64}$/.test(into)) {
    // Also a file that would take the place of a folder holding one of them, or a folder that would take the place of one.
    // Where the disk doesn't tell capitals apart, neither does this.
    const fold = (await run("git", ["config", "--bool", "core.ignorecase"], { cwd })).said === "true" ? (s) => s.toLowerCase() : (s) => s;
    const mine = (await must("git", ["ls-files", "-z", "--others", "--ignored", "--exclude-standard"], { cwd })).split("\0").filter((p) => p && !p.startsWith("packages/opencities/dist/"));
    const hit = (await must("git", ["diff", "--no-renames", "--name-only", "-z", "HEAD", into], { cwd })).split("\0").filter(Boolean).map(fold).flatMap((w) => mine.filter((m) => { const p = fold(m); return p === w || p.startsWith(`${w}/`) || w.startsWith(`${p}/`); }))[0];
    if (hit) return { ok: false, code: 1, out: `It would overwrite ${hit}, which git ignores here.`, said: "" };
  }
  return run("git", [...(a.includes("--verify") ? [] : NO_HOOKS), what, "--no-overwrite-ignore", ...a], { cwd });
}
/** A word for a shell that keeps `s` exactly as it is, also a name that a stranger chose. */
export const quote = (s) => (/[\0-\x1f\x7f]/.test(s) ? `$'${[...s].map((c) => (/[\0-\x1f\x7f'\\]/.test(c) ? `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}` : c)).join("")}'` : `'${s.replaceAll("'", `'\\''`)}'`);
/** The command that shows exactly `files` as joining `head` to `main` changes them. The pull request can call its own file binary in `.gitattributes`, which would hide the text, so this shows every file as text. */
export const diffCommand = (tree, main, files) => `git -C ${quote(tree)} --literal-pathspecs diff --text --no-ext-diff --no-textconv --no-renames ${main} HEAD -- ${files.map(quote).join(" ")}`;
/** Files that can run: everything but data in a place's folder and words. */
export const isCode = (f) => !/^places\/[^/]+\/[^/]+\/.*\.(json|webp|jpg|bin)$/.test(f) && !/^(docs\/)?[^/]+\.md$/.test(f) && !/^docs\/contributing\/[^/]+\.md$/.test(f);
/** A file that can run, or a symbolic link, that joining HEAD to `main` changes, and that is different from `reviewed`, the join someone reviewed. Null when there is none. */
export async function newCode(cwd, reviewed, main) {
  const raw = async (a, b) => { const p = (await must("git", ["diff-tree", "-r", "-z", "--no-renames", a, b], { cwd })).split("\0").filter(Boolean); return p.flatMap((x, i) => (i % 2 ? [] : [{ mode: x.split(" ")[1], path: p[i + 1] }])); };
  const since = new Set((await raw(reviewed, "HEAD")).map((c) => c.path));
  return (await raw(main, "HEAD")).find((c) => since.has(c.path) && (isCode(c.path) || c.mode === "120000"))?.path ?? null;
}
/** The same, for one that has to work. */
export const mustGently = async (cwd, what, ...a) => { const r = await gently(cwd, what, ...a); if (!r.ok) throw new Error(`git ${what} stopped in ${cwd}, maybe so as not to overwrite a file that git ignores. Move it, then run this again.\n${r.out}`); return r.said; };

/** The commit on main that brought in `head`, or null. When main moved after a review, GitHub can name the merge of main into the branch instead, which never deploys.
 *  Main's first line doesn't say it: when somebody else joined main into their own work and pushed that, this merge is on a side line, and a later one on the first line brought in other people's cities too.
 *  So with `number` it looks for the merge that says so, anywhere on main. Without one, it is the oldest merge that `head` came into from the side. */
export async function mergeOf(head, main, cwd, number) {
  const within = async (a, b) => { const { code, out } = await run("git", ["merge-base", "--is-ancestor", a, b], { cwd }); if (code !== 0 && code !== 1) throw new Error(`git can't compare ${a} and ${b}\n${out}`); return code === 0; };
  /** Whether `m` brought in `c`, which its first parent didn't have. */
  const brought = async (m, c) => !(await within(c, m.parents[0])) && within(c, m.sha);
  const merges = (await must("git", ["log", "--merges", "--topo-order", "--reverse", "--ancestry-path", "--format=%H%x09%P%x09%s", main, `^${head}`], { cwd })).split("\n").filter(Boolean)
    .map((l) => { const [sha, parents, ...title] = l.split("\t"); return { sha, parents: parents.split(" "), title: title.join("\t") }; });
  const said = number ? merges.filter((m) => new RegExp(`^Merge pull request #${number}(?: from |: )`).test(m.title)) : [];
  let found;
  // A title alone isn't enough: the merge has to bring `head` in too. Somebody can merge on their own computer, and then merge that merge into a newer main. The last of them is the one that landed.
  for (const m of said) if (await brought(m, found ?? head)) found = m.sha;
  if (found) return found;
  for (const m of merges) if (await brought(m, head)) return m.sha;
  return null;
}

/** The remote that is the main repository, because "origin" is a fork for many people. Both its addresses have to name it, so nothing is ever pushed anywhere else. */
export async function mainRemote(cwd) {
  const is = (url) => /^(?:https:\/\/(?:[^/@\s]+@)?github\.com\/|(?:ssh:\/\/)?git@github\.com[:/])([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/i.exec(url)?.[1].toLowerCase() === REPO.toLowerCase();
  const all = (await must("git", ["remote"], { cwd })).split("\n").filter(Boolean);
  for (const name of [...all].sort((a, b) => +(b === "origin") - +(a === "origin"))) {
    const urls = (await Promise.all([[], ["--push"]].map((push) => must("git", ["remote", "get-url", "--all", ...push, name], { cwd })))).join("\n").split("\n");
    if (urls.every(is)) return name;
  }
  throw new Error(`None of the addresses that git knows here is the main repository, ${REPO}${all.length ? `. It knows: ${all.join(", ")}` : ""}. Add it once, then run this again:\n  git remote add upstream https://github.com/${REPO}.git`);
}
/** The commits in `tips` that are neither in `kept` nor hold only what git makes again by itself. A merge with something on `main` that is exactly what git makes of its two sides has no work of its own. One that somebody solved by hand does. */
export async function onlyHere(cwd, tips, kept) {
  const list = (await must("git", ["rev-list", "--parents", ...tips, "--not", ...kept], { cwd })).split("\n").filter(Boolean).map((l) => l.split(" ")), mine = new Set(list.map(([c]) => c)), own = [];
  for (const [commit, ...sides] of list) {
    const again = sides.length === 2 && sides.some((s) => !mine.has(s)) ? await run("git", ["merge-tree", "--write-tree", ...sides], { cwd }) : null;
    if (!again?.ok || again.said !== await must("git", ["rev-parse", `${commit}^{tree}`], { cwd })) own.push(await must("git", ["log", "-1", "--format=%h %s", commit], { cwd }));
  }
  return own;
}
/** Whether `tree` holds only a part of the project. */
const isLight = async (tree) => (await run("git", ["config", "--bool", "core.sparseCheckout"], { cwd: tree })).said === "true";
/** Leaves the places out of `tree`, which are over 4 GB, except each `place.json` and what differs between `main` and `head`. None of a pull request's code runs for a train, so nothing there needs the rest, and git still has it.
 *  A `*` stands for everything unusual in a name, so no name can be read as a rule. It can only bring in more. */
async function light(tree, main, head) {
  const changed = (await must("git", ["diff", "--no-renames", "--name-only", "-z", main, head, "--", "places"], { cwd: tree })).split("\0").filter(Boolean);
  const rules = ["/*", "!/places/*/*/*", "/places/*/*/place.json", ...changed.map((f) => `/${f.replace(/[^\w./-]+/g, "*")}`)];
  await must("git", ["sparse-checkout", "set", "--no-cone", "--stdin"], { cwd: tree, input: `${rules.join("\n")}\n` });
}
/** The files a person reads for a train in `tree`: pull request `number`'s own commit `sha` joined with `base` by git alone, never a review's branch or what anybody added here.
 *  A new worktree holds only the places' files that the pull request changes, see `light`. One from an ordinary review stays whole.
 *  Refuses a worktree with changes, or with commits that are neither the pull request's nor main's. Gives `{ main, tree, head }`, the files as a git tree, or `why` not. */
export async function readForTrain(root, tree, number, sha, base) {
  const at = { cwd: tree }, branch = `refs/heads/review-${number}`, other = `A train is read from the pull request itself. Remove ${tree}, or push what it has to the pull request's branch, then run this again.`;
  if (existsSync(tree)) {
    if (await must("git", ["status", "--porcelain"], at)) return { why: `${tree} has changes that aren't in a commit. ${other}` };
    const mine = await run("git", ["rev-parse", "-q", "--verify", branch], { cwd: root }), own = await onlyHere(root, [await must("git", ["rev-parse", "HEAD"], at), ...(mine.ok ? [mine.said] : [])], [sha, base]).catch(() => null);
    if (own === null || own.length) return { why: `${tree} has commits that aren't in the pull request${own?.length ? `:\n${own.map((c) => `  ${c}`).join("\n")}` : ""}\n${other}` };
  }
  if (!(await run("git", ["cat-file", "-e", `${sha}:packages/opencities/src/builder/cities`], { cwd: root })).ok) return { why: `#${number} still adds its city to the lists that are now one file for each city. A train never moves those lines. The contributor brings in the newest main first, with npm run split, and pushes.` };
  const joined = await run("git", ["merge-tree", "--write-tree", base, sha], { cwd: root }), main = await must("git", ["rev-parse", base], { cwd: root });
  if (!joined.ok) return { why: `#${number} doesn't join main cleanly. The contributor brings in the newest main first, and pushes.` };
  const files = joined.said.split("\n")[0], head = await must("git", ["-c", "user.name=OpenCities review", "-c", "user.email=review@opencities.dev", "commit-tree", files, "-p", main, "-p", sha, "-m", `#${number} joined with main, as read for a train`], { cwd: root });
  if (!existsSync(tree)) {
    if (!(await run("git", ["rev-parse", "-q", "--verify", branch], { cwd: root })).ok) await must("git", ["branch", `review-${number}`, sha], { cwd: root });
    await must("git", [...NO_HOOKS, "worktree", "add", "-q", "--detach", "--no-checkout", tree, head], { cwd: root });
    // A copy that was only half made would look like somebody's changes the next time.
    try { await light(tree, main, head); await must("git", [...NO_HOOKS, "checkout", "-q", "--detach", head], at); }
    catch (e) { await run("git", ["worktree", "remove", "--force", tree], { cwd: root }); throw e; }
  } else {
    if (await isLight(tree)) await light(tree, main, head);
    if (!(await gently(tree, "checkout", "-q", "--detach", head)).ok) return { why: `Git wouldn't put what is read in ${tree} without overwriting files that it ignores. ${other}` };
  }
  const gone = (await must("git", ["diff", "--no-renames", "--name-only", "--diff-filter=d", "-z", main, head], at)).split("\0").filter((f) => f && !lstatSync(join(tree, f), { throwIfNoEntry: false }));
  if (gone.length) return { why: `${tree} lacks ${gone[0]}, which the pull request changes. ${other}` };
  return { main, tree: files, head };
}
/** Puts a review's worktree `tree` that a train review left without a branch back on `review-NUMBER` at the pull request's commit `sha`, so that an ordinary review and finish go on there.
 *  Only when it holds nothing of its own: no changes, and no commits that are neither the pull request's nor `base`'s. Gives why not, or null. A worktree on a branch stays as it is. */
export async function backToPull(root, tree, number, sha, base) {
  const at = { cwd: tree };
  if (!existsSync(tree) || (await run("git", ["symbolic-ref", "-q", "HEAD"], at)).ok) return null;
  const why = `${tree} isn't on a branch and holds work of its own. Put it on the pull request's branch, or remove that worktree, then run this again.`;
  if (await must("git", ["status", "--porcelain"], at)) return why;
  const mine = await run("git", ["rev-parse", "-q", "--verify", `refs/heads/review-${number}`], { cwd: root }), own = await onlyHere(root, [await must("git", ["rev-parse", "HEAD"], at), ...(mine.ok ? [mine.said] : [])], [sha, base]).catch(() => null);
  if (own === null || own.length) return why;
  // An ordinary review runs the checks, which need every place.
  if (await isLight(tree)) {
    const all = await run("git", ["sparse-checkout", "disable"], at);
    if (!all.ok || await must("git", ["status", "--porcelain"], at)) return `Git couldn't bring the rest of the project into ${tree}. Is the disk full? Remove that worktree, then run this again.\n${all.out}`;
  }
  return (await gently(tree, "checkout", "-q", "-B", `review-${number}`, sha)).ok ? null : `Git wouldn't put ${tree} back on review-${number} without overwriting files that it ignores. Remove that worktree, then run this again.`;
}
/** Why what `read` says a person read for a train isn't commit `read.sha` joined with `read.main` by git, or isn't what `tree` holds now, or null. */
export async function stillRead(root, tree, read) {
  const again = read.tree && read.main && (await run("git", ["merge-tree", "--write-tree", read.main, read.sha], { cwd: root }));
  if (!again?.ok || again.said.split("\n")[0] !== read.tree) return "what was read isn't the pull request joined with main";
  if (existsSync(tree) && ((await must("git", ["status", "--porcelain"], { cwd: tree })) || (await must("git", ["rev-parse", "HEAD^{tree}"], { cwd: tree })) !== read.tree)) return `${tree} isn't what was read any more`;
  return null;
}
/** Ignored files that installing, building and checking make again by themselves. Git would remove every other ignored file with the folder, without asking, and those can be someone's own work. */
const MADE = [/(^|\/)node_modules\//, /^packages\/opencities\/dist\//, /\.tsbuildinfo$/, /(^|\/)\.DS_Store$/, /^site\/\.next\//, /^site\/next-env\.d\.ts$/, /^site\/public\/(places|world|avatars|viewer)\//, /^site\/public\/opencities\.js$/];
/** Removes the folder and the branch of a review, but only when all of it is safely in `kept`: main, and what GitHub merged. A train lands the pull request's own commits, so a merge of main that the review made never gets there, and it isn't missed. Gives what would be lost instead, also ignored files that nothing makes again. Never forces: git keeps a folder with other changes. */
export async function cleanUp(root, tree, branch, kept) {
  const own = await onlyHere(root, [`refs/heads/${branch}`, await must("git", ["rev-parse", "HEAD"], { cwd: tree })], kept);
  if (own.length) return own;
  const ignored = (await must("git", ["status", "--porcelain", "-z", "--ignored=matching", "--untracked-files=all"], { cwd: tree })).split("\0").filter((l) => l.startsWith("!! ")).map((l) => l.slice(3)).filter((f) => !MADE.some((m) => m.test(f)));
  if (ignored.length) return ignored.map((f) => `${f} (ignored by git, so nobody else has it)`);
  await must("git", ["worktree", "remove", tree], { cwd: root });
  await must("git", ["branch", "-D", branch], { cwd: root });
  return [];
}
/** Whether a merge is on the live site: "live", "not yet" or "unknown". The site names the commit it was built from, often a later one than the merge, and git says whether that one contains it. "unknown" means that the site didn't say, and it never counts as live. */
export async function isLive(merge, cwd, { ask = fetch, git = run, site = "https://opencities.dev" } = {}) {
  let live;
  try {
    const r = await ask(`${site}/api/version`, { signal: AbortSignal.timeout(10_000), cache: "no-store", headers: { "cache-control": "no-cache" } });
    live = r.ok ? (await r.json())?.commit : null;
  } catch { return "unknown"; }
  if (!/^[0-9a-f]{40}$/.test(live ?? "")) return "unknown";
  const contains = async () => (await git("git", ["merge-base", "--is-ancestor", merge, live], { cwd, timeout: 10_000 })).code;
  let code = await contains();
  // Git answers 0 for yes and 1 for no. Anything else usually means that the live commit isn't here yet. One that git can't find even then doesn't count as having it.
  if (code !== 0 && code !== 1) { await git("git", ["fetch", "-q", `https://github.com/${REPO}.git`, "main"], { cwd, timeout: 30_000 }); code = await contains(); }
  return code === 0 ? "live" : "not yet";
}

// Checks and the deploy in one question. GitHub counts these apart from `gh api repos/...`, whose limit all sessions share.
const QUESTION = `query($owner: String!, $name: String!, $sha: GitObjectID!) { repository(owner: $owner, name: $name) { object(oid: $sha) { ... on Commit { statusCheckRollup { contexts(first: 100) { nodes {
  __typename ... on CheckRun { name status conclusion } ... on StatusContext { context state } } } } } } } }`;
/** What GitHub says about a commit: `checks` once all have finished, each with its name and result, and `deploy` once it is over. Until then they are null. */
export function stateOf(answer) {
  const all = answer?.data?.repository?.object?.statusCheckRollup?.contexts?.nodes ?? [], runs = all.filter((n) => n.__typename === "CheckRun"), said = all.filter((n) => n.__typename === "StatusContext").map((n) => n.state.toLowerCase());
  return {
    checks: runs.length && runs.every((r) => r.status === "COMPLETED") ? runs.map((r) => ({ name: r.name, result: (r.conclusion ?? "").toLowerCase() })) : null,
    deploy: said.find((s) => s === "failure" || s === "error") ?? (said.length && said.every((s) => s === "success") ? "success" : null),
  };
}
/** Whether the project's own checks ran on that commit, or still do. Other jobs run there too, such as the one for trains. */
export const tested = (answer) => (answer?.data?.repository?.object?.statusCheckRollup?.contexts?.nodes ?? []).some((n) => n.__typename === "CheckRun" && n.name === "tests");
/** Whether a check on that commit failed, also while others still run. */
export const failed = (answer) => (answer?.data?.repository?.object?.statusCheckRollup?.contexts?.nodes ?? []).some((n) => n.__typename === "CheckRun" && n.status === "COMPLETED" && !/^(success|skipped|neutral)$/i.test(n.conclusion ?? ""));
/** Asks GitHub once. Null means that it refused, or couldn't be reached. */
export async function askGitHub(commit, cwd) {
  const [owner, name] = REPO.split("/"), r = await run("gh", ["api", "graphql", "-f", `query=${QUESTION}`, "-f", `owner=${owner}`, "-f", `name=${name}`, "-f", `sha=${commit}`], { cwd });
  try { const a = JSON.parse(r.said); return r.ok ? { ...stateOf(a), tested: tested(a), failed: failed(a) } : null; } catch { return null; }
}
/** Asks about a merge on main. GitHub only checks the newest commit of a push, so a merge in the middle of a train, or on somebody's side line, never gets checks of its own. Then the first later commit on main that was tested speaks for it, because it has the merge in it, and `from` names it. A failure of the merge's own always counts.
 * @returns {Promise<{ checks: { name: string, result: string }[] | null, deploy: string | null, tested: boolean, failed: boolean, from?: string } | null>} */
export async function askMerge(merge, main, cwd, ask = askGitHub) {
  const own = await ask(merge, cwd);
  if (!own || own.tested || own.failed) return own;
  const list = async (...a) => (await must("git", ["rev-list", ...a, main, `^${merge}`], { cwd })).split("\n").filter(Boolean), after = new Set(await list("--ancestry-path"));
  for (const c of (await list("--first-parent")).filter((c) => after.has(c)).reverse().slice(0, 10)) {
    const a = await ask(c, cwd);
    if (!a) return null;
    if (a.tested) return { ...own, checks: a.checks, from: c };
  }
  return own;
}
/** Looks every 30 seconds until the checks and the deploy are over, or the time is up. After a refusal it waits a minute, because asking again at once only makes it worse. */
export function watch(ask, { minutes = 8, sleep = wait, now = Date.now, say = console.log } = {}) {
  /** @type {(said?: any) => void} */
  let tellDeploy;
  let told = false;
  const found = { checks: null, deploy: null }, deploy = new Promise((r) => { tellDeploy = r; });
  const checks = (async () => {
    for (const end = now() + minutes * 60_000; ;) {
      const a = await ask();
      if (a) { found.checks ??= a.checks; found.deploy ??= a.deploy; } else if (!told) { told = true; say("GitHub refused or did not answer, so this waits a minute before it asks again."); }
      if (found.deploy) tellDeploy(found.deploy);
      if ((found.checks && found.deploy) || now() > end) { tellDeploy(found.deploy); return found.checks; }
      await sleep(a ? 30_000 : 60_000);
    }
  })();
  return { deploy, checks };
}

/** How many checks a computer has room for: one for every 4 GB of memory, and never more than four. */
export const roomFor = (memory) => Math.max(1, Math.min(4, Math.round(memory / 2 ** 30 / 4)));
/** The memory this program may use. In a container that can be less than the computer has, and 0 or nothing means that there is no limit. */
export const memoryFor = (total, limit) => (limit > 0 ? Math.min(total, limit) : total);
/** Does `job` for everything in `list`, a few at a time. The answers keep the order of the list. */
export async function pool(list, job, most = roomFor(memoryFor(totalmem(), process.constrainedMemory?.()))) {
  const answers = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(most, list.length) }, async () => { while (next < list.length) { const i = next++; answers[i] = await job(list[i]); } }));
  return answers;
}
/** Checks don't depend on each other, so several run at the same time. Not all of them, because a review of 26 places once started 54 and filled the memory. */
export async function checks(cwd, places, env) {
  const list = [...places.map((p) => [`check ${p}`, ["run", "-s", "check", "--", `places/${p}`]]), ...places.map((p) => [`neighbors ${p}`, ["run", "-s", "neighbors", "--", p]]), ["tests", ["test"]], ["typecheck", ["run", "-s", "typecheck", "-w", "site"]]];
  return pool(list, async ([name, args]) => { const r = await run("npm", args, { cwd, env, bare: true }); console.log(`${r.ok ? "✓" : "✗"} ${name}`); return { name, ...r }; });
}

const free = () => new Promise((done, fail) => { const s = createServer().on("error", fail).listen(0, "127.0.0.1", () => { const { port } = /** @type {import("node:net").AddressInfo} */ (s.address()); s.close(() => done(port)); }); });
const has = async (site, place) => { try { const r = await fetch(`${site}/places/${place}/place.json`, { signal: AbortSignal.timeout(5000) }); return r.ok ? await r.json() : null; } catch { return null; } };
/** Starts the site for as long as `use` needs it, on a port nobody has.
 *  @param {string} cwd
 *  @param {string} place
 *  @param {(site: string) => any} use
 *  @param {{ reuse?: string }} [options] */
export async function withSite(cwd, place, use, { reuse } = {}) {
  if (reuse && (await has(reuse, place))) { console.log(`Using the site that is already running at ${reuse}. If you changed the place since, start it again first.`); return use(reuse); }
  console.log("Starting the site...");
  await must("npm", ["run", "prepare-data", "-w", "site"], { cwd, bare: true });
  const port = await free(), site = `http://localhost:${port}`;
  // Its own process group, so everything it starts also stops.
  const p = spawn("npx", ["next", "dev", "-p", String(port)], { cwd: join(cwd, "site"), env: bare(), stdio: "ignore", detached: true });
  const stop = () => { try { process.kill(-p.pid); } catch { /* already stopped */ } }, quit = () => { stop(); process.exit(130); };
  process.once("SIGINT", quit); process.once("SIGTERM", quit);
  try {
    for (let i = 0; !(await has(site, place)); i++) { if (i > 90 || p.exitCode !== null) throw new Error("The site didn't start. Try npm run dev to see why."); await wait(1000); }
    return await use(site);
  } finally { stop(); process.off("SIGINT", quit); process.off("SIGTERM", quit); }
}

/** Whether the last `alike` looks at the map are the same picture. Each look is a small gray copy, with 0 to 255 for every dot. They are all compared with the newest, so a slow flight doesn't count as still. */
export function isStill(looks, alike = 4) {
  const last = looks.at(-1), before = looks.slice(-alike, -1);
  return before.length === alike - 1 && before.every((l) => l.reduce((sum, v, i) => sum + Math.abs(v - last[i]), 0) / last.length < 0.8);
}
/** Whether a look shows nothing of the map: hardly any dot differs from the one beside it. On the maps we have, at least 9 in 100 do. Names and buttons also show over an empty map, so only dots that are the same on the `bare` map count. */
export const isBlank = (look, bare = look, wide = 120) => {
  const same = (i) => Math.abs(look[i] - bare[i]) <= 8;
  return look.filter((v, i) => i % wide && Math.abs(v - look[i - 1]) > 4 && same(i) && same(i - 1)).length < look.length * 0.02;
};
/** What a step comes to, or an error once its time is up. A browser that hangs never says so by itself. */
export async function within(ms, step, problem) {
  let timer;
  const late = new Promise((_, fail) => { timer = setTimeout(() => fail(slow(typeof problem === "function" ? problem() : problem)), ms); });
  try { return await Promise.race([step, late]); } finally { clearTimeout(timer); }
}
/** An error that only says that time ran out. Whether this computer is slow is for `pictures` to tell. */
const slow = (problem) => Object.assign(new Error(problem), { slow: true });
/** The pictures that a place still lacks, each with the reason. It needs exactly one of the opening view and one of each landmark, also when the browser never started. With `folder`, its file has to be there too. */
export function missing(shots, landmarks, opening = true, folder) {
  const there = (s) => s?.file && (!folder || existsSync(join(folder, s.file)));
  const wanted = [...(opening ? ["Opening view"] : []), ...landmarks.map((l) => l.name)], extra = (shots ?? []).slice(wanted.length);
  return [...wanted.flatMap((name, i) => (there(shots?.[i]) && shots[i].name === name ? [] : [{ problem: "It was never taken", ...shots?.[i], name }])), ...extra.map((s) => ({ name: s.name, problem: "It is one picture too many" }))];
}
/** Whether a computer draws 3D without a graphics card, by the name its browser gives. */
export const isSoftware = (by) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(by ?? "");
/** What to do about pictures that this computer was too slow for, or nothing if something else may be wrong with one of them. One that was skipped, or never seen without a graphics card, says nothing either way. */
export function tooSlow(lacks) {
  const tried = lacks.filter((s) => !s.skipped && !s.unseen);
  if (!tried.length || !tried.every((s) => s.slow)) return "";
  const by = lacks.find((s) => s.by)?.by;
  return `This is probably about this computer, not about your place. The view didn't load or stand still in time.
${isSoftware(by) ? `The browser draws without a graphics card here (${by}), which can take minutes for one picture.` : `The browser draws with ${by ?? "a graphics card it didn't name"}. Close other programs and try again.`}
To check it, open chrome://gpu in Chrome. Beside WebGL it should say "Hardware accelerated".
If you can't change that, open the pull request without these pictures and say so there. A maintainer's review takes them too.`;
}
/** Removes the pictures of an earlier run, so that none of them stands for one that fails now. */
export function clear(folder, which = /\.jpg$/) { if (existsSync(folder)) for (const f of readdirSync(folder)) if (which.test(f)) rmSync(join(folder, f)); }

const MAP = /^3D map of/;
/** A small gray copy of a picture, or of the part of it inside `box`. */
async function small(png, box) {
  const { default: sharp } = await import("sharp"), picture = sharp(png);
  if (box) {
    const { width, height } = await picture.metadata(), left = Math.max(0, Math.round(box.x)), top = Math.max(0, Math.round(box.y));
    picture.extract({ left, top, width: Math.min(width - left, Math.round(box.width)), height: Math.min(height - top, Math.round(box.height)) });
  }
  return picture.resize(120, 75, { fit: "fill" }).grayscale().raw().toBuffer();
}
/** A place's own files, on the site or in the storage that place.json names. */
const FILE = /\/(places|[a-z]{2}\/[a-z0-9-]+)\/.+\.(json|bin|webp)$/;
/** Those that leave a hole or a plain shape when they fail. The viewer does without the others. */
const NEEDED = /\/(near|squares)\/|\.(bin|webp)$/;
/** Runs in the page before its own code, and counts the drawing programs that the graphics card still prepares. A landmark keeps its simple shape until then. */
const countPrograms = () => {
  const own = WebGL2RenderingContext.prototype, link = own.linkProgram, open = new Map();
  own.linkProgram = function (program) { open.set(program, this); return link.call(this, program); };
  /** @type {any} */ (window).programsLeft = () => {
    for (const [p, gl] of open) { const says = gl.getExtension("KHR_parallel_shader_compile"); if (!says || gl.isContextLost() || !gl.isProgram(p) || gl.getProgramParameter(p, says.COMPLETION_STATUS_KHR)) open.delete(p); }
    return open.size;
  };
};
/** Follows what the page fetches and what breaks on it, since the last `fresh`. */
function follow(page) {
  const open = new Set(), bad = new Map(), broke = [];
  let last = 0, came = 0;
  const path = (r) => new URL(r.url()).pathname, name = (p) => p.split("/").slice(-2).join("/"), done = (r) => { if (open.delete(r)) last = came = Date.now(); };
  page.on("request", (r) => { if (FILE.test(path(r)) || r.resourceType() === "script") open.add(r); });
  page.on("response", (r) => { const p = path(r); if (!FILE.test(p) || !NEEDED.test(p)) return; if (r.status() >= 400) bad.set(p, r.status()); else bad.delete(p); });
  page.on("requestfinished", done);
  // The viewer itself stops a file that it no longer needs.
  page.on("requestfailed", (r) => { done(r); const p = path(r), why = r.failure()?.errorText ?? "failed"; if (FILE.test(p) && NEEDED.test(p) && !/ABORTED/.test(why)) bad.set(p, why); });
  page.on("pageerror", (e) => broke.push(String(e?.message ?? e).split("\n")[0]));
  // three.js only writes it down when a surface can't be drawn.
  page.on("console", (m) => { if (m.type() === "error" && /^THREE\./.test(m.text())) broke.push(m.text().split("\n")[0]); });
  return {
    /** What the last looks showed: a map that stayed blank, one that kept changing, or a drawn one with too few looks since its last file to check it. `looked` is whether there was a look at all. */
    blank: false, moved: false, few: false, looked: false,
    fresh() { open.clear(); bad.clear(); broke.length = 0; last = Date.now(); came = 0; this.blank = this.moved = this.few = this.looked = false; },
    /** Something is still on its way, or came less than a second ago and may not be drawn yet. */
    busy(programs) { if (programs) last = came = Date.now(); return open.size > 0 || Date.now() - last < 1000; },
    /** Files or drawing programs were still coming in until just now. */
    arriving: () => open.size > 0 || Date.now() - came < 10_000,
    waitsFor: () => [...open].map((r) => name(path(r)))[0],
    wrong: () => (broke.length ? `The page has an error: ${broke[0]}` : bad.size ? `A file didn't load: ${[...bad].map(([p, why]) => `${name(p)} (${why})`).slice(0, 3).join(", ")}` : ""),
  };
}
/** What the page tells its visitor, such as that it still loads or that something failed. */
const says = async (page) => (await page.getByRole("status").filter({ hasText: /\S/ }).allInnerTexts()).join(" ").replace(/\s+/g, " ").trim();
/** Stops when something is missing or broken, or when the map lost its graphics card. All of these can stand perfectly still. */
async function healthy(page, seen) {
  if (seen.wrong()) throw new Error(seen.wrong());
  const said = await says(page);
  if (said) throw new Error(`The page says: ${said}`);
  if (await page.getByLabel(MAP).evaluate((c) => c.getContext("webgl2")?.isContextLost() !== false)) throw new Error("The map lost the graphics card");
}
/** Takes one picture of a view that has loaded and stands still. How long that takes depends on the computer: without a graphics card, one look can need seconds. So Playwright's own limit of 30 seconds is off, and `seconds` is the only one.
 *  What is kept is the last look itself, and it has to match the ones before it. So nothing can change between the check and the picture. */
async function keep(page, seen, to, seconds, end) {
  let why = "";
  const stop = Math.min(Date.now() + seconds * 1000, end), late = () => why || `The browser didn't answer for ${seconds} seconds`;
  const picture = await within(seconds * 1000, (async () => {
    let looks = [], recent = [], box;
    const look = async () => {
      // Two frames, so that a page too busy to draw isn't taken for a still one.
      const programs = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(/** @type {any} */ (window).programsLeft?.() ?? 0)))));
      box = await page.getByLabel(MAP).boundingBox();
      const whole = await page.screenshot({ timeout: 0 }), now = await small(whole, box);
      looks.push(now);
      seen.looked = true;
      recent = [...recent, now].slice(-4);
      seen.moved = !isStill(recent, recent.length);
      // A map that changes isn't an empty one any more.
      if (seen.moved) seen.blank = false;
      const loads = seen.busy(programs);
      seen.few = loads || (looks.length < 4 && !isBlank(now));
      const because = (what) => { if (!seen.blank) why = what; };
      if (loads) { because(`The map was still loading after ${seconds} seconds${seen.waitsFor() ? `: ${seen.waitsFor()}` : ""}`); looks = []; }
      else if (isStill(looks)) return whole;
      else if (looks.length > 3) because(`The view still changed after ${seconds} seconds`);
      else because(`The view was drawn too slowly to check it in ${seconds} seconds`);
    };
    for (; Date.now() < stop; await wait(400)) {
      if (!(await look())) continue;
      await healthy(page, seen);
      const bare = await small(await page.screenshot({ timeout: 0, style: "* { visibility: hidden !important } canvas { visibility: visible !important }" }), box);
      const last = await look();
      if (!last) continue;
      if (isBlank(looks.at(-1), bare)) { why = `The map was still blank after ${seconds} seconds`; seen.blank = true; looks = []; continue; }
      await healthy(page, seen);
      return (await import("sharp")).default(last).jpeg({ quality: 80 }).toBuffer();
    }
    throw slow(late());
  })(), late);
  // Time may have run out just now, and then nobody waits for this one.
  if (Date.now() >= end) throw slow("The time for pictures ran out");
  writeFileSync(to, picture);
}

const chromium = async () => (await import("playwright-core")).chromium.launch({ channel: process.env.CHANNEL, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
/** The name of what draws in this browser. */
const drawsWith = () => { const gl = document.createElement("canvas").getContext("webgl2"), more = gl?.getExtension("WEBGL_debug_renderer_info"); return gl ? gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : "software, without WebGL 2"; };
/** Closes a browser, but never waits for one that hangs. Playwright kills that one after 30 seconds, or when the command ends. */
const shut = (browser) => within(10_000, browser.close(), "").catch(() => { /* it hangs */ });
/** How long a browser may take to start for the tour. Playwright itself gives up on starting one after 3 minutes. */
export const TOUR_START = 3 * 60_000;
/** How long the pictures of one review may take, however many places it has. */
export const REVIEW = 45 * 60_000;
/** The opening view and each landmark, one after another in one browser. `around` adds one from behind, and one from high above in case neighbors stand in the way. All of them together get `minutes`, and never go on past `until`. What doesn't fit says so. */
export async function pictures(site, place, landmarks, out, { opening = true, around = false, minutes = 15, until = Infinity, seconds = 90, launch = chromium } = {}) {
  const end = Math.min(Date.now() + minutes * 60_000, until), over = "The time for pictures ran out", made = [];
  mkdirSync(out, { recursive: true });
  clear(out);
  let browser, page, by;
  /** @type {ReturnType<typeof follow>} */
  let seen;
  const start = async () => {
    browser = await launch();
    if (Date.now() >= end) { await close(); throw slow(over); }
    // With less motion the view goes straight to the landmark, and cars, trains, clouds and water stand still.
    const context = await browser.newContext({ viewport: { width: 1200, height: 750 }, reducedMotion: "reduce" });
    await context.addInitScript(countPrograms);
    page = await context.newPage();
    seen = follow(page);
    if (!by) { by = await page.evaluate(drawsWith); console.log(`  Drawn by ${by}${isSoftware(by) ? ". That is not a graphics card, so pictures can take very long" : ""}`); }
  };
  const close = async () => { const b = browser; browser = page = null; if (b) await shut(b); };
  const visit = async (l, i) => {
    if (!page) await start();
    const opens = (step, problem) => step.catch((e) => { throw e.name === "TimeoutError" ? slow(problem) : e; });
    // An empty page first, so that nothing the last one still says counts for this one.
    await page.goto("about:blank");
    seen.fresh();
    await opens(page.goto(`${site}/${place.split("/").at(-1)}${l.id ? `?building=${encodeURIComponent(l.id)}` : ""}`), "The page didn't open in 30 seconds");
    await opens(page.getByLabel(MAP).waitFor({ timeout: 40_000 }), "The map didn't open in 40 seconds");
    await opens(page.getByRole("status").filter({ hasText: /\S/ }).first().waitFor({ state: "detached", timeout: 40_000 }), "The map was still loading after 40 seconds");
    // The view turns to a landmark when its page opens. Until then the opening view stands still too.
    if (l.id) await opens(page.getByRole("main").getByRole("button", { name: /^Back to / }).waitFor({ timeout: 90_000 }), `The page of ${l.id} didn't open`);
    await keep(page, seen, join(out, `${i}.jpg`), seconds, end);
    const more = [], press = async (key, times) => { for (let k = 0; k < times; k++) await page.getByLabel(MAP).press(`Shift+${key}`); };
    if (around) for (const side of ["back", "above"]) {
      // Straight down is where the view stops, so a few steps back from there.
      if (side === "back") await press("ArrowRight", 20); else { await press("ArrowUp", 20); await press("ArrowDown", 3); }
      more.push(`${i}-${side}.jpg`);
      await keep(page, seen, join(out, more.at(-1)), seconds, end);
    }
    return { name: l.name, file: `${i}.jpg`, more };
  };
  try {
    for (const [i, l] of [...(opening ? [{ name: "Opening view" }] : []), ...landmarks].entries()) {
      const left = () => end - Date.now();
      // A browser that doesn't start won't start for the next picture either, so that ends it for the caller to report.
      if (!i && left() > 0) await within(left(), start(), over).catch((e) => { if (!e.slow) throw e; });
      if (left() <= 0) { made.push({ name: l.name, problem: `Skipped. ${over}`, skipped: true }); continue; }
      try { made.push(await within(left(), visit(l, i), over)); } catch (e) {
        // What broke on the page says more than how long it took.
        const problem = e.message.split("\n")[0], wrong = e.slow && seen?.wrong(), said = e.slow && !wrong && page && (await within(3000, says(page), "").catch(() => ""));
        // Only a view that still changed, or still loaded without a graphics card, speaks for a slow computer. An empty map or a message doesn't.
        const slow = !!e.slow && !wrong && !said && !!seen && !seen.blank && (seen.moved || (isSoftware(by) && (seen.few || seen.arriving())));
        const unseen = !!e.slow && !slow && !wrong && !said && !!seen && !seen.looked && isSoftware(by);
        made.push({ name: l.name, problem: wrong || (said ? `${problem}. The page says: ${said}` : problem), slow, unseen, by });
        // It may hang, so the next picture gets a new one. Closing it also ends whatever this one still waits for.
        await close();
        clear(out, new RegExp(`^${i}(-\\w+)?\\.jpg$`));
      }
    }
  } finally { await close(); }
  return made;
}

/** Flies the whole tour like a visitor, up to the badge. Says how far it came, and keeps a picture of the end. */
export async function tour(site, place, stops, out, { launch = chromium, startup = TOUR_START } = {}) {
  /** @type {import("playwright-core").Browser | undefined} */
  let browser;
  /** @type {import("playwright-core").Page} */
  let page;
  let seen = 0, late = false;
  mkdirSync(out, { recursive: true });
  const shot = async () => { try { await page.screenshot({ path: join(out, "tour.jpg"), type: "jpeg", quality: 80 }); } catch { /* the page is gone */ } };
  // A browser that starts after the time is up is closed at once. A page that opens after it is never used.
  const open = async () => {
    const b = await launch();
    if (late) { await shut(b); throw new Error("It started too late"); }
    browser = b;
    return (await b.newContext({ viewport: { width: 1200, height: 750 } })).newPage();
  };
  try { page = await within(startup, open(), `The browser froze while the tour started: it didn't open a page in ${Math.round(startup / 60_000)} minutes. Close other programs and run it again`); } catch (e) {
    late = true;
    // As before, a browser that can't start at all ends the review. One that started and then failed or froze ends only this tour.
    if (!browser && !e.slow) throw e;
    if (browser) await shut(browser);
    return { ok: false, seen, problem: e.slow ? e.message.split("\n")[0] : `The browser didn't open a page for the tour: ${e.message.split("\n")[0]}` };
  }
  try {
    await page.goto(`${site}/${place.split("/").at(-1)}`);
    await page.getByRole("button", { name: /^(Tour the top 5 landmarks|Top landmark tour)/ }).click({ timeout: 60_000 });
    // A flight can pass another landmark on its way and check off both, so wait for the count to go up, not for the next number.
    const count = ([before, all]) => { const n = Number(document.body.innerText.match(new RegExp(`(\\d+) of ${all} visited`))?.[1]); return n > before && n; };
    while (seen < stops) {
      seen = await (await page.waitForFunction(count, [seen, stops], { timeout: 45_000 })).jsonValue();
      if (seen < stops) await page.getByRole("button", { name: /^Next: / }).first().click({ timeout: 10_000 });
    }
    await page.getByRole("dialog").getByText(stops === 5 ? "You visited all five!" : "Tour complete!").waitFor({ timeout: 20_000 });
    await wait(1500);
    return { ok: true, seen };
  } catch (e) { return { ok: false, seen, problem: e.message.split("\n")[0] }; } finally { await shot(); await shut(browser); }
}
/** All pictures of a place on one sheet, two in a row, so one look is enough. */
export async function sheet(files, to) {
  const { default: sharp } = await import("sharp"), W = 960, H = 600;
  const tiles = await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(W, H, { fit: "cover" }).toBuffer(), left: (i % 2) * W, top: Math.floor(i / 2) * H })));
  await sharp({ create: { width: W * 2, height: H * Math.ceil(files.length / 2), channels: 3, background: "#ffffff" } }).composite(tiles).jpeg({ quality: 82 }).toFile(to);
}

/** Every contributed shape in a place, with its height and where both came from. */
export function contributed(folder, only) {
  return ["buildings", "bridges", "models"].flatMap((kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json") && (!only || only(`${kind}/${f}`))).map((f) => {
    const x = json(join(folder, kind, f)), h = x.facts?.height;
    return { file: `${kind}/${f}`, name: x.name, height: h?.value, source: h?.source, shape: x.shapeSources ?? (x.source ? [x.source] : []), notes: x.notes };
  }) : []));
}
/** Text from a contributor, safe inside a Markdown table. */
export const cell = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").replace(/[|<>`\[\]]/g, (c) => `&#${c.charCodeAt(0)};`);
export const placeAt = (cwd, id) => json(join(cwd, "places", id, "place.json"));
