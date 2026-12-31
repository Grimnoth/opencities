// Whether a change touches only text that the site's build never reads. Then the check `build` has nothing to build, and passes at once.
//   node site/scripts/only-text.mjs FROM TO   gives `text=true` or `text=false` to the next steps on GitHub
// Main itself is always built in full, so a mistake here can't stay hidden.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { git } from "./train.mjs";

/** The guides in the main folder, `docs` and `.agents`. The text in `places`, `site`, `packages` and `live` belongs to what is built there, and `.github` decides how things are checked. */
const TEXT = /^(?:(?:docs|\.agents)\/(?:[^/]+\/)*)?[^/]+\.md$/;
/** `changes` are the lines of `git diff --raw -z`: the modes before and after, and the file. Only ordinary files count, because a link could lead anywhere. Nothing changed isn't text either. */
export function onlyText(changes) {
  return changes.length > 0 && changes.every(({ from, to, file }) => TEXT.test(file) && [from, to].every((m) => m === "100644" || m === "000000"));
}
/** It compares the lists of files only, so it needs no contents. A moved file counts as one that went and one that came. */
export async function textBetween(cwd, from, to) {
  const parts = (await git(cwd, "diff", "--raw", "-z", "--no-renames", "--no-ext-diff", from, to, "--")).split("\0"), changes = [];
  for (let i = 0; i + 1 < parts.length; i += 2) { const [a, b] = parts[i].replace(/^:/, "").split(" "); changes.push({ from: a, to: b, file: parts[i + 1] }); }
  return onlyText(changes);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const text = await textBetween(process.cwd(), process.argv[2], process.argv[3]);
  console.log(text ? "Only text changed that the site never reads, so there is nothing to build." : "This can change the site, so it is built.");
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `text=${text}\n`);
}
