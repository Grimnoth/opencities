// Makes the slim copy that Vercel builds the live site from: the newest version of main, without its largest map files. GitHub keeps every file on main, so nothing changes for contributors.
//   node site/scripts/slim.mjs          says what it would do
//   node site/scripts/slim.mjs --go     moves the branch `slim`. Only the jobs in .github/workflows/slim.yml and release.yml run this
// With --release it copies `release`, the newest version whose checks passed, instead of the newest main.
// It works from git's own lists and never downloads a map. `bring.mjs` gets a large file from GitHub when a place has to be made again.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { LIST } from "./bring.mjs";
import { joined } from "./joined.mjs";

/** The kinds of files that are most of the download: 70% of it on December 28, 2026. */
const BIG = /^(places|examples)\/.+\/(scene\.json|trees\.bin|(near|mid|far|beyond)(-small)?\.webp)$/;
export const isBig = (path) => BIG.test(path);

/** A new commit after `parent` that holds `sha` without its large files. `slim.json` says which ones are missing and what is in them. Null when `parent` is made from `sha` already. */
export function slim(cwd, sha, parent) {
  const git = (args, more = {}) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "inherit"], ...more }).trim();
  const [full, at] = git(["log", "-1", "--format=%H %cI", sha]).split(" ");
  if (parent && JSON.parse(git(["show", `${parent}:${LIST}`])).commit === full) return null;
  const files = Object.fromEntries(git(["ls-tree", "-r", "-z", full]).split("\0").filter(Boolean).map((line) => { const [about, path] = line.split("\t"); return [path, about.split(" ")[2]]; }).filter(([path]) => isBig(path)));
  const dir = mkdtempSync(join(tmpdir(), "slim-")), env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") };
  try {
    const list = git(["hash-object", "-w", "--stdin"], { input: `${JSON.stringify({ commit: full, joined: joined(cwd, full), files })}\n` });
    git(["read-tree", full], { env });
    git(["update-index", "-z", "--force-remove", "--stdin"], { env, input: Object.keys(files).map((f) => `${f}\0`).join("") });
    git(["update-index", "--add", "--cacheinfo", `100644,${list},${LIST}`], { env });
    // The maps' contents aren't on this computer, and don't have to be.
    const tree = git(["write-tree", "--missing-ok"], { env });
    return git(["-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", `${full.slice(0, 9)} without its largest map files`, "-m", `Made by site/scripts/slim.mjs from ${full}. Change main instead.`], { env: { ...env, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } });
  } finally { rmSync(dir, { recursive: true }); }
}

/** Whether `slim` may move to `from`, a version of `release`. Not while the live site already has a newer version, as on the day this is switched on: it waits there until `release` has caught up. Anything unclear stops the job. */
export function forward(cwd, from, parent) {
  const isIn = (a, b) => {
    const r = spawnSync("git", ["merge-base", "--is-ancestor", a, b], { cwd, encoding: "utf8" });
    if (r.status !== 0 && r.status !== 1) throw new Error(`Can't compare ${a} with ${b}: ${r.stderr || r.error?.message}`);
    return r.status === 0;
  };
  if (!isIn(from, "refs/remotes/origin/main")) throw new Error("`release` isn't on main");
  return !parent || isIn(JSON.parse(execFileSync("git", ["show", `${parent}:${LIST}`], { cwd, encoding: "utf8" })).commit, from);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cwd = process.cwd(), go = process.argv.includes("--go"), source = process.argv.includes("--release") ? "release" : "main", git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("fetch", "-q", "--no-tags", "--prune", "origin", "+refs/heads/main:refs/remotes/origin/main", "+refs/heads/slim*:refs/remotes/origin/slim*", ...(source === "release" ? ["+refs/heads/release:refs/remotes/origin/release"] : []));
  const from = git("rev-parse", `refs/remotes/origin/${source}`), parent = git("for-each-ref", "--format=%(objectname)", "refs/remotes/origin/slim") || null;
  const waits = source === "release" && !forward(cwd, from, parent), made = waits ? null : slim(cwd, from, parent);
  if (waits) console.log(`\`slim\` has a newer version than \`release\`, so it stays where it is until \`release\` has caught up.`);
  else if (!made) console.log(`\`slim\` already has ${from.slice(0, 9)}.`);
  else {
    // Without force, so git itself refuses to go sideways.
    if (go) git("push", "-q", "origin", `${made}:refs/heads/slim`);
    console.log(`${go ? "Moved" : "Would move"} \`slim\` to ${from.slice(0, 9)}, as ${made.slice(0, 9)}.`);
  }
}
