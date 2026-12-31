import { execFileSync } from "node:child_process";

/** When each recent place reached the map, from `git log` as `joined` asks for it: { "us/provo": "2026-12-27T15:51:02.000Z" }. */
export function readJoined(log) {
  const when = {};
  for (const part of log.split("@").slice(1)) {
    const [head, ...files] = part.split("\n").filter(Boolean), [time, parent] = head.split(" ");
    // A copy with only the last few commits says that its oldest one added everything, and shows no parent for it.
    if (parent) for (const f of files) when[f.split("/").slice(1, 3).join("/")] ??= new Date(time).toISOString();
  }
  return when;
}
/** The same for the project in `root`, up to `commit`. Empty in a copy without its history, where the `added` day has to do. */
export function joined(root, commit = "HEAD") {
  try { return readJoined(execFileSync("git", ["log", "-m", "--first-parent", "-M", "--diff-filter=A", "--since=2 days ago", "--format=@%cI %P", "--name-only", commit, "--", "places/*/*/place.json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 })); } catch { return {}; }
}
