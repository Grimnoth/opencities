// The slim copy of the project, which `slim.mjs` makes, has no large map files. This says which ones are missing, and gets them from GitHub for the places that are made again.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

export const LIST = "slim.json", REPO = "https://github.com/william-wei-zhu/opencities.git";
const run = promisify(execFile);

/** What the slim copy in `root` was made from: { commit, joined, files: { path: git's own code for what is in it } }. Null in an ordinary copy, which has every file. */
export const slimOf = (root) => (existsSync(join(root, LIST)) ? JSON.parse(readFileSync(join(root, LIST), "utf8")) : null);

/** From this many files on, git gets the whole version the usual way. GitHub is slow to pick out many files. */
const MANY = 200;

/** Puts these files where they belong. Git asks for all of them at once, and checks each one against its code. */
export async function bring(root, commit, paths, from = REPO, many = MANY) {
  const missing = paths.filter((p) => !existsSync(join(root, p)));
  if (!missing.length) return 0;
  // Git may end before it has read its input. How it ended says whether that was a problem, so writing to it never throws.
  const dir = mkdtempSync(join(tmpdir(), "bring-")), git = (args, input) => { const job = run("git", args, { cwd: dir, maxBuffer: 1 << 26, timeout: 1200_000 }); job.child.stdin.on("error", () => {}).end(input ?? ""); return job; };
  try {
    await git(["init", "-q"]);
    await git(["remote", "add", "origin", from]);
    await git(["fetch", "-q", "--depth=1", "--no-tags", ...(missing.length < many ? ["--filter=blob:none"] : []), "origin", commit]);
    await git([`--work-tree=${root}`, "checkout", commit, "--pathspec-from-file=-", "--pathspec-file-nul"], missing.map((p) => `:(literal)${p}`).join("\0"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const left = missing.filter((p) => !existsSync(join(root, p)));
  if (left.length) throw new Error(`GitHub didn't have ${left.length} map files, such as ${left[0]}`);
  return missing.length;
}
