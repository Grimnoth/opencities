// Sends pull requests back to their authors, the one way that the approvals queue, the merge trains and the week in stale.mjs all understand: a review that asks for changes, with the note, and the label that starts the week.
// A plain comment isn't enough: to the queue it is an answer, and the pull request goes on asking a person.
//
//   npm run back -- 31 note.md
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { must } from "./pull-request.mjs";
import { api, pages } from "./release.mjs";
import { LABEL } from "./stale.mjs";

/** What to write for this pull request, or `why` nothing can be sent. `asked` is a review that says the very same about this commit already. */
export function plan(pull, me, note, reviews) {
  const body = note.trim(), same = (a, b) => a?.toLowerCase() === b?.toLowerCase();
  if (pull.state !== "open") return { why: "It isn't open." };
  if (!body) return { why: "The note is empty. Say what the author has to change." };
  // GitHub lets nobody ask themselves for changes.
  if (same(pull.user.login, me)) return { why: "It is your own. Make it a draft until it is ready." };
  const asked = reviews.some((r) => same(r.user?.login, me) && r.state === "CHANGES_REQUESTED" && r.commit_id === pull.head.sha && r.body?.trim() === body);
  return { review: asked ? null : { commit_id: pull.head.sha, event: "REQUEST_CHANGES", body }, label: !pull.labels.some((l) => l.name === LABEL) };
}

const whoAmI = () => must("gh", ["api", "user", "--jq", ".login"]);
/** Sends one back. `ask` is GitHub, as `api` in release.mjs. */
export async function back(number, note, ask = api, who = whoAmI) {
  const pull = await ask(`pulls/${number}`), me = await who(), reviews = await pages((page) => ask(`pulls/${number}/reviews?per_page=100&page=${page}`)), todo = plan(pull, me, note, reviews ?? []);
  if (todo.why) return todo;
  if (todo.review) await ask(`pulls/${number}/reviews`, "-X", "POST", ...Object.entries(todo.review).flatMap(([k, v]) => ["-f", `${k}=${v}`]));
  if (todo.label) await ask(`issues/${number}/labels`, "-X", "POST", "-f", `labels[]=${LABEL}`);
  return todo;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [number, file] = process.argv.slice(2);
  if (!/^\d+$/.test(number ?? "") || !file) { console.error("Say which one, and the file with the note: npm run back -- 31 note.md"); process.exit(1); }
  const done = await back(number, readFileSync(file, "utf8"));
  if (done.why) { console.error(`#${number} was not sent back. ${done.why}`); process.exit(1); }
  console.log(`#${number} is with its author: ${done.review ? "changes asked for" : "the same changes were asked for already"}, ${done.label ? "and the week starts now" : "and it had the label"}.`);
}
