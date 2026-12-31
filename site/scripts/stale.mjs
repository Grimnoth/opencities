// Closes a city or building pull request that has waited a week for its contributor, so someone else can build the place.
// A maintainer starts the clock with a label. The rules are in docs/reviewing.md, "A pull request that waits for its contributor".
//
//   node site/scripts/stale.mjs        says what it would do
//   node site/scripts/stale.mjs --go   does it. Only the job in .github/workflows/stale.yml runs this
import { pathToFileURL } from "node:url";
import { must, REPO } from "./pull-request.mjs";
import { api, pages } from "./release.mjs";

export const LABEL = "waiting-on-contributor";
/** A reminder starts with this and the commit that it was written for, so a later push always shows. */
export const MARK = "<!-- stale:reminder ", BYE = "<!-- stale:goodbye -->";
const ME = "github-actions[bot]", DAY = 86_400_000;
/** Days after the label: when to remind, when to close, and how long a reminder is always given. */
export const REMIND = 5, CLOSE = 7, NOTICE = 2;

/** The files of a city or a building. A pull request with anything else is never closed. */
const PLACE = /^(places\/|site\/scripts\/art\/|packages\/opencities\/src\/builder\/cities\/)/;
export const placeOnly = (files) => files.length > 0 && files.every((f) => PLACE.test(f.filename) && (!f.previous_filename || PLACE.test(f.previous_filename)));

/** What to do with a pull request: "nothing", "unlabel", "unsure", "remind" or "close". Times are in milliseconds.
 *  `labeled` is when the label was last added, `answered` the contributor's last comment, review, edit or push, and `reminded` when the reminder after `labeled` was posted.
 *  `moved` says that there is another commit than the reminder was written for, and `unsure` that GitHub doesn't tell when the newest commit was pushed: then a person decides. */
export function next({ files, labeled, answered = 0, reminded, moved = false, unsure = false }, now = Date.now()) {
  if (!labeled || !placeOnly(files)) return "nothing";
  if (answered > labeled || moved) return "unlabel";
  if (unsure) return "unsure";
  if (!reminded) return now - labeled >= REMIND * DAY ? "remind" : "nothing";
  return now - labeled >= CLOSE * DAY && now - reminded >= NOTICE * DAY ? "close" : "nothing";
}

const when = (s) => (s ? Date.parse(s) : 0), newest = (list) => Math.max(0, ...list);

/** When the description and the reviews were last edited, which only GitHub's other interface says. */
const askEdits = async (number) => {
  const [owner, name] = REPO.split("/");
  return JSON.parse(await must("gh", ["api", "graphql", "-f", `query={ repository(owner: "${owner}", name: "${name}") { pullRequest(number: ${number}) { lastEditedAt editor { login } reviews(last: 100) { pageInfo { hasPreviousPage } nodes { lastEditedAt editor { login } } } } } }`])).data.repository.pullRequest;
};

/** What `next` needs to know about one pull request. Throws when GitHub doesn't give all of it. */
export async function look(number, get = api, edits = askEdits) {
  const all = async (path) => {
    const list = await pages((page) => get(`${path}?per_page=100&page=${page}`), undefined, { most: 30 });
    if (!list) throw new Error(`too much to read in ${path}`);
    return list;
  };
  const pull = await get(`pulls/${number}`), author = pull.user.login, sha = pull.head.sha;
  const [files, events, comments, lines, reviews, commit, suites, edited] = await Promise.all([
    all(`pulls/${number}/files`), all(`issues/${number}/timeline`), all(`issues/${number}/comments`), all(`pulls/${number}/comments`), all(`pulls/${number}/reviews`),
    get(`commits/${sha}`), get(`commits/${sha}/check-suites?per_page=100`), edits(number),
  ]);
  // An edit in an older review could be the answer.
  if (edited.reviews.pageInfo?.hasPreviousPage) throw new Error("too much to read in its reviews");
  const labeled = newest(events.filter((e) => e.event === "labeled" && e.label?.name === LABEL).map((e) => when(e.created_at)));
  // A commit can be made long before it is pushed, and GitHub starts its checks at the push. It starts none while the branch conflicts with main.
  const starts = suites.check_suites.map((s) => when(s.created_at)).filter(Boolean);
  const answered = newest([
    ...[...comments, ...lines, ...reviews].filter((c) => c.user?.login === author).map((c) => when(c.updated_at ?? c.created_at ?? c.submitted_at)),
    ...[edited, ...edited.reviews.nodes].filter((e) => e.editor?.login === author).map((e) => when(e.lastEditedAt)),
    // Whoever opens it again wants it open, so the week starts over.
    ...events.filter((e) => e.event === "head_ref_force_pushed" || e.event === "reopened").map((e) => when(e.created_at)),
    when(commit.commit.committer.date), starts.length ? Math.min(...starts) : 0,
  ]);
  const mine = (mark) => comments.filter((c) => c.user?.login === ME && c.body?.startsWith(mark) && when(c.created_at) > labeled).sort((a, b) => when(a.created_at) - when(b.created_at))[0];
  const note = mine(MARK), reminded = note && when(note.created_at);
  return { number, author, open: pull.state === "open", labeled: pull.labels.some((l) => l.name === LABEL) ? labeled : 0, answered, reminded, moved: Boolean(note) && !note.body.startsWith(`${MARK}${sha} `), unsure: !starts.length, said: Boolean(mine(BYE)), sha, files };
}

const day = (t) => new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
export const reminder = (p, now = Date.now()) => `${MARK}${p.sha} -->\nHi @${p.author}, this pull request has been waiting for you for ${Math.floor((now - p.labeled) / DAY)} days. To keep your claim, answer here or push a commit by ${day(Math.max(p.labeled + CLOSE * DAY, now + NOTICE * DAY))}. Even a short "still working on it" is enough. Otherwise it closes, so someone else can build the place.`;
export const goodbye = (p) => `${BYE}\nHi @${p.author}, this pull request is closed because it waited a week for an answer, so the place is free for others to build. Nothing is deleted. If nobody else has started on it, you are welcome to reopen it. Thank you for your work!`;

async function act(p, what, get, edits, now) {
  const post = (path, ...more) => get(path, "-X", "POST", ...more);
  if (what === "unlabel") await get(`issues/${p.number}/labels/${LABEL}`, "-X", "DELETE");
  if (what === "remind") await post(`issues/${p.number}/comments`, "-f", `body=${reminder(p, now)}`);
  if (what === "close") {
    // Asked again, because an answer can come in at any moment.
    const again = await look(p.number, get, edits);
    if (!again.open || next(again, now) !== "close") return;
    // The reason comes first, so it never closes without one. If closing then fails, the next run closes it without saying it twice.
    if (!again.said) await post(`issues/${p.number}/comments`, "-f", `body=${goodbye(p)}`);
    await get(`pulls/${p.number}`, "-X", "PATCH", "-f", "state=closed");
  }
}

/** Goes through every pull request with the label. One that can't be read or changed is left as it is. */
export async function stale({ go = false, get = api, edits = askEdits, now = Date.now(), say = console.log } = {}) {
  // Without the label on the repository, nobody can start the clock.
  if (go) await get("labels", "-X", "POST", "-f", `name=${LABEL}`, "-f", "color=fbca04", "-f", "description=Closes after a week without an answer").catch(() => {});
  const open = await pages((page) => get(`issues?state=open&labels=${LABEL}&per_page=100&page=${page}`), undefined, { part: true });
  let failed = 0;
  for (const { number, pull_request } of open) {
    if (!pull_request) continue;
    try {
      const p = await look(number, get, edits), what = p.open ? next(p, now) : "nothing";
      say(`#${number} by ${p.author}: ${what}${what === "unsure" ? ", because GitHub doesn't say when its newest commit was pushed. A person decides" : ""}`);
      if (go) await act(p, what, get, edits, now);
    } catch (e) { failed++; say(`#${number}: left as it is, because ${e.message}`); }
  }
  return failed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = (await stale({ go: process.argv.includes("--go") })) ? 1 : 0;
