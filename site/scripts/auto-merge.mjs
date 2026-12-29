// Merges small changes to one place by itself, once GitHub's checks have passed, and thanks people right after. All that are ready go in together, at most once an hour, because every push to main builds the site, and builds cost money. Nobody looks at them afterwards. `docs/reviewing.md` has the rules.
//   node site/scripts/auto-merge.mjs          says what it would do with every open pull request
//   node site/scripts/auto-merge.mjs --go     does it. Only the job in .github/workflows/auto-merge.yml runs this
//   node site/scripts/auto-merge.mjs --thanks only adds labels and thank-yous that are missing. The job runs this once trains land everything. See run-train.mjs
// It only reads the files of a pull request and never runs any of them.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { closed } from "./buildings-lane.mjs";
import { READING, UNSURE } from "./claude-review.mjs";
import { privateIn } from "./findings.mjs";
import { must, REPO, run } from "./pull-request.mjs";
import { after, apartOf, buildsOn, changed, noteOf } from "./take-back.mjs";
import { thank, thanked } from "./thank.mjs";
import { changes, everChanged, odd, sinceRead, strays } from "./train.mjs";

/** Files with plain data that only one place uses. A place's map, facts and detailed models aren't here: those need a person. */
export const SMALL = /^places\/([a-z]{2}\/[a-z0-9-]+)\/(?:(?:buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
export const OWNER = REPO.split("/")[0], MOST = 40, EVERY = 60, BYTES = 2_000_000, CHECKS = ["places", "tests", "build"];
const HOME = /\bprivate(ly owned)? (home|house|residence)\b|\bresidence of\b|\bhome of the [\w' -]+ family\b|\blives (here|in this)\b/i;

/** The status that clears one exact commit for a merge train. `npm run finish -- 31 --train` sets it. */
export const MARK = "train";
const MAINTAINER = /^(OWNER|MEMBER|COLLABORATOR)$/, same = (a, b) => a?.toLowerCase() === b?.toLowerCase();
/** What the words of "Who can merge" let a person clear: "Everything" is all of it, and "Cities and parks" only files of places. Other words give nothing, so a new kind of row clears nothing until this learns it. */
/** @type {[RegExp, string][]} */
const SCOPES = [[/^Everything\b/, "all"], [/^Cities and parks\b/, "places"]];
/** The people in "Who can merge" in docs/reviewing.md, in small letters, and what they may clear. A page that can't be read names nobody. */
export function mergersOf(page) {
  const people = new Map(), part = page.split(/^## /m).find((p) => /^Who can merge\s*\n/.test(p)) ?? "";
  for (const [, who, what] of part.matchAll(/^\| (\*\*.+?) \| (.+) \|$/gm)) { const scope = SCOPES.find(([words]) => words.test(what))?.[1]; if (scope) for (const [, login] of who.matchAll(/\(`([a-z\d-]+)`\)/gi)) people.set(login.toLowerCase(), scope); }
  return people;
}
/** Those people as main says at the commit `main`, which has to be the exact one that a train goes onto. Without one it names nobody. */
export async function mergers(main, cwd) { const page = main && await run("git", ["show", `${main}:docs/reviewing.md`], { cwd }); return mergersOf(page?.ok ? page.said : ""); }
/** Whether this person may clear a pull request of that author that changes these `files`. Only those who may merge everything may clear their own, or anything outside a place. Files that aren't all known count as outside. */
export const mayClear = (people, login, author, files) => {
  const scope = people.get(login?.toLowerCase());
  return scope === "all" || (scope === "places" && !same(login, author) && Array.isArray(files) && files.length > 0 && files.every((f) => /^places\/[a-z]{2}\/[a-z0-9-]+\/./.test(f) && !f.split("/").some((part) => part === ".." || part === ".")));
};
/** Where a mark points and what it says. Both name the pull request, so a mark for one never counts for another with the same commit. */
export const pullUrl = (number) => `https://github.com/${REPO}/pull/${number}`;
/** `main` is the first 12 characters of the main that the person read, so that a train can tell whether main has changed its files since. */
export const clearWords = (number, login, main) => `#${number} cleared by ${login} for the next merge train, read on main ${main}`;
/** Who cleared pull request `number`, when, and on which main they `read` it, or null. GitHub gives only the newest mark of a commit, so a later one takes an earlier one back. Whatever is missing or odd doesn't count. */
export function clearedBy(mark, { number, author, files }, people) {
  const at = Date.parse(mark?.createdAt), by = mark?.creator, read = /, read on main ([0-9a-f]{12,40})$/.exec(mark?.description ?? "")?.[1];
  return mark?.context === MARK && mark.state === "SUCCESS" && by?.__typename === "User" && mark.targetUrl === pullUrl(number) && read && mark.description === clearWords(number, by.login, read) && mayClear(people, by.login, author, files) && Number.isFinite(at) ? { login: by.login, at, read } : null;
}
/** Every open pull request with its newest commit, from one complete list. GitHub doesn't name a pull request from another copy of the repository as one of its commit's, so only this list tells. */
export async function openHeads(asks = ask) {
  const nodes = [], totals = new Set();
  for (let after = "null"; after;) {
    const { pullRequests: p } = await asks(`pullRequests(first: 100, after: ${after}, states: OPEN) { totalCount nodes { number headRefOid } pageInfo { hasNextPage endCursor } }`);
    if (!p?.nodes) return null;
    nodes.push(...p.nodes); totals.add(p.totalCount);
    after = p.pageInfo?.hasNextPage && p.pageInfo.endCursor ? JSON.stringify(p.pageInfo.endCursor) : null;
  }
  return { totalCount: totals.size === 1 ? [...totals][0] : -1, nodes };
}
const UNLISTED = "GitHub didn't list every open pull request";
/** Why a mark can't count when another open pull request has the same newest commit, or null. `open` is that list. One that is incomplete, lists a pull request twice, or changed while it was read, counts as no answer. So does one where this pull request isn't at `sha`. */
export function twinsOf(open, number, sha) {
  const nodes = open?.nodes;
  if (!nodes || nodes.length !== open.totalCount || new Set(nodes.map((p) => p.number)).size !== nodes.length) return UNLISTED;
  const own = nodes.find((p) => p.number === number), other = nodes.find((p) => p.number !== number && p.headRefOid === sha);
  return !own ? UNLISTED : own.headRefOid !== sha ? "it has just changed" : other ? `#${other.number} has the same commit` : null;
}
/** `twinsOf` with the list read again once when it was incomplete, because pull requests open and close while it is read. */
export async function twinsFor(number, sha, asks = ask, heads = openHeads) {
  const why = twinsOf(await heads(asks), number, sha);
  return why === UNLISTED ? twinsOf(await heads(asks), number, sha) : why;
}
/** Who spoke up or changed their words after it was cleared, or asked for changes that still stand. Whoever cleared it can overrule only their own. */
export function objection({ author, comments, reviews }, cleared) {
  const after = (t) => !(Date.parse(t) < cleared.at), later = (at, edited) => after(at) || (edited != null && after(edited)), name = (x) => x.author?.login ?? "somebody", last = new Map();
  const word = comments.find((c) => MAINTAINER.test(c.authorAssociation) && name(c) !== "github-actions" && later(c.createdAt, c.lastEditedAt)) ?? reviews.find((r) => (MAINTAINER.test(r.authorAssociation) || !same(name(r), author)) && later(r.submittedAt, r.lastEditedAt));
  if (word) return `${name(word)} said something after it was cleared`;
  for (const r of reviews) if (MAINTAINER.test(r.authorAssociation) && /^(APPROVED|CHANGES_REQUESTED|DISMISSED)$/.test(r.state)) last.set(name(r), r.state);
  const no = [...last].find(([who, state]) => state === "CHANGES_REQUESTED" && !same(who, cleared.login));
  return no ? `${no[0]} asked for changes` : null;
}

/** Why a person has to look at this pull request first, or null when it can go in by itself. `files` have a path, change, mode and text.
 *  A person who `cleared` it for a train has looked at its files, so the limits for small changes don't count then. Everything else does. */
export function reasonFor({ state = "OPEN", base = "main", draft, conflicts, labels, touched, checks, review, answer, cleared, files, back }) {
  if (state !== "OPEN") return "it isn't open";
  if (base !== "main") return "it isn't meant for main";
  if (draft) return "it is a draft";
  if (labels.includes("hold")) return "it has the label hold";
  if (touched) return `${touched} has started on it`;
  const no = cleared ? null : notSmall(files, back);
  if (no) return no;
  if (conflicts) return "it doesn't join main cleanly";
  // Two pull requests can have the same version. GitHub then shows the checks of both, so each one has to pass.
  const missing = CHECKS.find((name) => { const all = checks.filter((c) => c.name === name && c.app === "github-actions" && c.from === FROM); return !all.length || all.some((c) => c.result !== "SUCCESS"); });
  if (missing) return `the check "${missing}" hasn't passed`;
  // Whoever cleared it can decide where Claude read it all and wasn't sure, but only after that answer. A no, a review that failed or one that is missing always stops it.
  if (review === "SUCCESS" || (cleared && review === "PENDING" && answer?.text === UNSURE && Date.parse(answer.at) < cleared.at)) return null;
  return review === "FAILURE" ? "Claude found something to change" : "Claude hasn't passed it";
}
/** Why these files are more than a small change to one place, or null. */
function notSmall(files, back) {
  if (!files.length || files.length > MOST) return `it changes ${files.length} files`;
  const other = files.find((f) => !SMALL.test(f.path));
  if (other) return `it changes ${other.path}`;
  if (new Set(files.map((f) => SMALL.exec(f.path)[1])).size > 1) return "it changes more than one place";
  // Taking back a merge that added a file deletes it. Only a take-back may, and only one that was checked to be exactly that.
  if (files.some((f) => !(["ADDED", "MODIFIED"].includes(f.change) && f.mode === "100644") && !(back && f.change === "DELETED" && !f.mode))) return "it deletes or renames a file, or adds a link or a program";
  if (files.reduce((n, f) => n + Buffer.byteLength(f.text), 0) > BYTES) return "its files are large";
  for (const f of files.filter((f) => f.change !== "DELETED")) {
    const link = closed(f.text)[0];
    if (link) return `it links to a closed map or site: ${link}`;
    if (HOME.test(f.text)) return `${f.path} may be about a private home`;
    if (!f.path.endsWith(".json")) continue;
    let data;
    try { data = JSON.parse(f.text); } catch { return `${f.path} can't be read`; }
    if (privateIn(data).length) return `${f.path} may have a phone number or an email address`;
  }
  return null;
}
/** Two of the last ten taken back means that something is wrong with the rules, so everything waits for a person. */
export const stopped = (labels) => labels.slice(0, 10).filter((l) => l.includes("taken-back")).length >= 2;

const names = (list) => (list?.nodes ?? []).map((l) => l.name);
/** Where the checks of a pull request come from. Another workflow could have jobs of the same names. */
const FROM = `pull_request /${REPO}/actions/workflows/check.yml`;
const FIELDS = `number title body lastEditedAt createdAt state isDraft mergeable baseRefName headRefName headRefOid headRepository { nameWithOwner } headRepositoryOwner { login } author { __typename login } labels(first: 100) { totalCount nodes { name } }
  comments(last: 100) { totalCount nodes { id author { login } authorAssociation createdAt lastEditedAt } } reviews(last: 100) { totalCount nodes { author { login } authorAssociation state submittedAt lastEditedAt } }
  files(first: 60) { totalCount nodes { path changeType } } timelineItems(itemTypes: [BASE_REF_CHANGED_EVENT, AUTOMATIC_BASE_CHANGE_SUCCEEDED_EVENT]) { filteredCount }
  commits(last: 1) { totalCount nodes { commit { oid status { context(name: "${MARK}") { context state description targetUrl createdAt creator { login __typename } } } statusCheckRollup { contexts(first: 100) { totalCount nodes { ... on CheckRun { name conclusion checkSuite { app { slug } workflowRun { event workflow { resourcePath } } } } ... on StatusContext { context state description createdAt creator { login } } } } } } } }`;
/** The answer in which every error is that something doesn't exist, or null. */
export function onlyMissing(said) {
  try { const { data, errors } = JSON.parse(said); return data?.repository && errors?.length && errors.every((e) => e.type === "NOT_FOUND" && e.path?.length === 2 && data.repository[e.path[1]] === null) ? data : null; } catch { return null; }
}
/** Asks GitHub, up to three times, because a big question sometimes fails for a moment. */
export async function ask(inside, how) {
  const [owner, name] = REPO.split("/");
  return (await askAll(`repository(owner: "${owner}", name: "${name}") { ${inside} }`, how)).repository;
}
/** With `missing`, what GitHub says doesn't exist is null in its answer. Any other error is still no answer. */
export async function askAll(question, { missing = false } = {}) {
  for (let left = 2; ; left--) {
    const r = await run("gh", ["api", "graphql", "-f", `query={ ${question} }`]);
    if (r.ok) { const { data, errors } = JSON.parse(r.said); if (data && !errors) return data; }
    else if (missing) { const found = onlyMissing(r.said); if (found) return found; }
    if (!left) throw new Error(`GitHub didn't answer: ${r.out.split("\n").at(-1)}`);
    await new Promise((done) => setTimeout(done, 10_000));
  }
}

/** Reads them in a folder of its own. A short download into the repository would leave its history cut off there. */
const known = new Map();
/** One version never changes, so its files are read once. Asking again is then quick, and nothing can change while they load. */
async function readFiles(pr) {
  const key = `${pr.number}@${pr.headRefOid} ${pr.files.nodes.map((f) => `${f.changeType} ${f.path}`)}`, files = known.get(key) ?? await loadFiles(pr);
  if (files.length) known.set(key, files);
  return files;
}
async function loadFiles(pr) {
  const cwd = mkdtempSync(join(tmpdir(), "auto-merge-"));
  try {
    await must("git", ["init", "-q"], { cwd });
    await must("git", ["fetch", "-q", "--depth=1", "--filter=blob:none", `https://github.com/${REPO}.git`, `refs/pull/${pr.number}/head`], { cwd });
    if (await must("git", ["rev-parse", "FETCH_HEAD"], { cwd }) !== pr.headRefOid) return [];
    await must("git", ["remote", "add", "origin", `https://github.com/${REPO}.git`], { cwd });
    await must("git", ["config", "remote.origin.promisor", "true"], { cwd });
    const list = pr.files.nodes, said = await must("git", ["ls-tree", "-r", "-z", pr.headRefOid, "--", ...list.map((f) => f.path)], { cwd });
    const modes = new Map(said.split("\0").filter(Boolean).map((l) => { const [head, path] = l.split("\t"); return [path, head.split(" ")[0]]; }));
    const files = [];
    for (const f of list) files.push({ path: f.path, change: f.changeType, mode: modes.get(f.path) ?? "", text: modes.has(f.path) ? await must("git", ["show", `${pr.headRefOid}:${f.path}`], { cwd }) : "" });
    return files;
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

/** The open pull requests that change only small files, oldest first. Most need a person because of their files, so GitHub isn't asked anything more about those. For `trains`, also those with a mark, whoever set it. `readPull` decides whether it counts. */
export async function smallOnes({ trains = false, asks = ask } = {}) {
  const open = [];
  for (let after = "null"; after;) {
    const { pullRequests: p } = await asks(`pullRequests(first: 50, after: ${after}, states: OPEN, orderBy: { field: CREATED_AT, direction: ASC }) { nodes { number files(first: 60) { totalCount nodes { path } }${trains ? ` commits(last: 1) { nodes { commit { status { context(name: "${MARK}") { state } } } } }` : ""} } pageInfo { hasNextPage endCursor } }`);
    open.push(...p.nodes);
    after = p.pageInfo.hasNextPage ? JSON.stringify(p.pageInfo.endCursor) : null;
  }
  return open.filter((p) => (trains && p.commits?.nodes[0]?.commit?.status?.context?.state === "SUCCESS") || (p.files?.totalCount && p.files.totalCount <= MOST && p.files.nodes.every((f) => SMALL.test(f.path)))).map((p) => p.number);
}
/** Everything about one pull request as it is now. `why` is the reason that a person has to look first, or null. With `quick` it only reads the files ahead, and doesn't ask whose checks and review those are.
 *  Only `trains` look at the mark, so nothing else ever merges a pull request because of it. `table` gives the people in "Who can merge" on the main that a train goes onto. Without it nobody has cleared anything. A mark never counts for one that takes a change back, which has rules of its own.
 *  `changed` is what joining it changes on main, from git without renames. GitHub's list leaves out where a renamed file was, so without `changed` a rename makes its files unknown.
 *  @returns {Promise<any>} */
export async function readPull(number, { quick = false, trains = false, table = async () => new Map(), changed = null, main = null, cwd = ".", since = sinceRead, asks = ask, heads = openHeads } = {}) {
  const { pullRequest: pr } = await asks(`pullRequest(number: ${number}) { ${FIELDS} }`), login = pr.author?.login, commit = pr.commits.nodes[0]?.commit, list = pr.files?.nodes ?? [];
  const plain = (s) => s.replace(/\p{Cc}+/gu, " ").trim(), found = { number: pr.number, sha: pr.headRefOid, title: plain(pr.title), login, from: plain(`${pr.headRepositoryOwner?.login ?? login}/${pr.headRefName}`), files: list.map((f) => f.path), bot: pr.author?.__typename === "Bot", back: !!noteOf(pr.body ?? "") || !!pr.headRefName?.startsWith("take-back/") };
  if (!login) return { ...found, why: "its author is gone" };
  if (commit?.oid !== pr.headRefOid) return { ...found, why: "it has just changed" };
  // What isn't shown could be the label hold, or a person who said no.
  if ([pr.labels, pr.comments, pr.reviews, commit.statusCheckRollup?.contexts].some((l) => l && l.nodes.length !== l.totalCount) || !pr.labels) return { ...found, why: "it has too many labels, comments, reviews or checks to read" };
  const said = commit.statusCheckRollup?.contexts.nodes ?? [], claude = said.find((c) => c.context === "claude-review" && c.creator?.login === "github-actions"), mark = trains ? commit.status?.context : null;
  if (mark && mark.state !== "SUCCESS") return { ...found, why: `${mark.creator?.login ?? "somebody"} took it off the train` };
  const twins = mark && await twinsFor(pr.number, pr.headRefOid, asks, heads);
  if (twins) return { ...found, why: `${twins}, so the mark can't count` };
  const paths = changed ? changed.map((c) => c.path) : list.length === pr.files?.totalCount ? found.files : null;
  const cleared = mark && !found.back && clearedBy(mark, { number: pr.number, author: login, files: paths }, await table());
  /** Whose checks and review these are, unless there is a reason already. Where a person cleared it, Claude's doubt counts as an answer. */
  const own = async (why) => why ?? (quick ? null : await ownRuns(pr) ?? await ownReview(pr, get, !!cleared));
  const judge = (more) => reasonFor({
    state: pr.state, base: pr.baseRefName, draft: pr.isDraft, conflicts: pr.mergeable === "CONFLICTING", labels: names(pr.labels), cleared,
    checks: said.filter((c) => c.name).map((c) => ({ name: c.name, result: c.conclusion, app: c.checkSuite?.app?.slug, from: `${c.checkSuite?.workflowRun?.event} ${c.checkSuite?.workflowRun?.workflow.resourcePath}` })),
    // Only GitHub's own job may say so. See claude-review.mjs.
    review: claude?.state, answer: claude && { text: claude.description, at: claude.createdAt }, back: found.back, ...more,
  });
  // What a person read stops counting once main changes one of its files, because nobody read the two together.
  if (cleared) return { ...found, cleared: true, files: paths, why: await since(cwd, cleared.read, main, pr.headRefOid, changed ?? []) ?? await own(objection({ author: login, comments: pr.comments.nodes, reviews: pr.reviews.nodes }, cleared) ?? judge({ files: [] })) };
  const other = list.find((f) => !SMALL.test(f.path));
  if (!list.length || list.length !== pr.files.totalCount || other) return { ...found, why: `it changes ${other?.path ?? `${pr.files?.totalCount ?? 0} files`}` };
  if (!(await run("git", ["cat-file", "-e", `HEAD:places/${SMALL.exec(list[0].path)[1]}/place.json`])).ok) return { ...found, why: "its place isn't on the map yet" };
  const back = await backWhy(pr);
  if (back) return { ...found, why: back };
  const helper = pr.comments.nodes.find((c) => MAINTAINER.test(c.authorAssociation) && c.author?.login !== login && c.author?.login !== "github-actions") ?? pr.reviews.nodes.find((r) => r.author?.login !== login);
  return { ...found, why: await own(judge({ touched: helper && (helper.author?.login ?? "somebody"), files: await readFiles(pr) })) };
}
/** Why a pull request that take-back.mjs opened has to wait for a person, or null. It lands by itself only as that job made it: one commit, the one in its first line, and a text that nobody edited. Later work on main may build on the change that it takes back, so that is asked again now, with the maps of main and of the pull request. */
export async function backWhy(pr, cwd = process.cwd()) {
  const note = noteOf(pr.body);
  if (!note && !pr.headRefName?.startsWith("take-back/")) return null;
  if (!note || pr.lastEditedAt || pr.commits.totalCount !== 1 || note.head !== pr.headRefOid || !/^take-back\/\d+$/.test(pr.headRefName) || !/^[0-9a-f]{40}$/.test(note.sha ?? "")) return "it takes a change back, and it changed after the job made it";
  try {
    await must("git", ["fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main", `+refs/heads/${pr.headRefName}:refs/take-back/head`], { cwd });
    if (await must("git", ["rev-parse", "refs/take-back/head"], { cwd }) !== pr.headRefOid) return "it takes a change back, and it changed after the job made it";
    const tip = "refs/remotes/origin/main", files = await changed(cwd, `${note.sha}^`, note.sha), later = await after(cwd, note.sha, tip);
    const why = buildsOn(files, later, await apartOf(cwd, [tip, pr.headRefOid], files, later));
    return why && `it takes a change back, and ${why}`;
  } catch { return "it takes a change back, and git can't tell what came after it"; }
}
const get = async (path) => JSON.parse(await must("gh", ["api", `repos/${REPO}/${path}`]));
/** The same, but no answer about one is only a reason for that one, so the others can go on.
 *  @returns {Promise<any>} */
export async function readOne(number, read = readPull) {
  try { return await read(number); } catch (e) { return { number, why: `GitHub couldn't say enough about it: ${e.message.split("\n").at(-1)}` }; }
}
/** Whether the checks ran for this very pull request, and all of them passed. Another one can have the same version, and its checks would show here too, but they looked at another author. Those for another branch than main compared it with other files. */
export async function ownRuns({ number, createdAt, headRefOid: sha, headRefName: branch, headRepository: from, timelineItems: moved }, read = get, others = sameBranch, jobs = false) {
  if (moved?.filteredCount !== 0) return "it was meant for another branch before";
  const { total_count: total, workflow_runs: runs } = await read(`actions/workflows/check.yml/runs?event=pull_request&head_sha=${sha}&per_page=100`);
  if (total !== runs.length) return "it has too many checks to read";
  const own = runs.filter((r) => r.head_sha === sha && r.head_branch === branch && from && r.head_repository?.full_name === from.nameWithOwner);
  if (jobs) return jobsOf(own, read);
  // Checks from before it was opened were for an earlier one.
  if (!own.every((r) => Date.parse(r.created_at) >= Date.parse(createdAt))) return "its checks ran before it was opened, so it needs a new version";
  if (!own.length || !own.every((r) => r.status === "completed" && r.conclusion === "success")) return "its own checks haven't passed";
  // One that nothing happened to since then started no checks since then.
  const { totalCount, nodes } = await others(branch), since = nodes.filter((p) => Date.parse(p.updatedAt) >= Date.parse(createdAt));
  if (!since.length || (since.length === nodes.length && nodes.length < totalCount)) return "GitHub doesn't say what else its branch was used for";
  // An earlier one with the same version could have checks from the very second that this one was opened.
  if (since.some((p) => p.number !== number && p.headRefOid === sha && p.headRepository?.nameWithOwner === from.nameWithOwner)) return "another pull request had this version too, so it needs a new version";
  return since.every((p) => p.headRepository?.nameWithOwner !== from.nameWithOwner || (p.baseRefName === "main" && p.timelineItems?.filteredCount === 0)) ? null : "its branch is also meant for another branch, so its checks could be about that";
}
/** Why one of the checks places, tests and build didn't run and pass in each of these runs, or null. A run can pass with a check that it skipped. */
async function jobsOf(runs, read) {
  if (!runs.length) return "its own checks haven't passed";
  for (const r of runs) {
    const { total_count: total, jobs } = await read(`actions/runs/${r.id}/jobs?filter=latest&per_page=100`);
    if (total !== jobs?.length) return "it has too many checks to read";
    const no = CHECKS.find((name) => { const all = jobs.filter((j) => j.name === name); return !all.length || all.some((j) => j.status !== "completed" || j.conclusion !== "success"); });
    if (no) return `the check "${no}" didn't run and pass`;
  }
  return null;
}
/** Why GitHub's own checks haven't all passed for pull request `number` at exactly `sha`, or null. A train that nobody ran on a computer has only those, and its own, so places, tests and build each have to have run and passed. */
export async function ranOn(number, sha, asks = ask, runs = ownRuns, read = get) {
  const { pullRequest: pr } = await asks(`pullRequest(number: ${number}) { number createdAt headRefOid headRefName headRepository { nameWithOwner } timelineItems(itemTypes: [BASE_REF_CHANGED_EVENT, AUTOMATIC_BASE_CHANGE_SUCCEEDED_EVENT]) { filteredCount } }`);
  return pr?.headRefOid !== sha ? "it has just changed" : (await runs(pr, read)) ?? runs(pr, read, sameBranch, true);
}
/** The pull requests from branches of this name, in any copy of the repository, the last changed first. */
const sameBranch = async (branch) => (await ask(`pullRequests(first: 100, headRefName: ${JSON.stringify(branch)}, orderBy: { field: UPDATED_AT, direction: DESC }) { totalCount nodes { number headRefOid updatedAt baseRefName headRepository { nameWithOwner } timelineItems(itemTypes: [BASE_REF_CHANGED_EVENT, AUTOMATIC_BASE_CHANGE_SUCCEEDED_EVENT]) { filteredCount } } }`)).pullRequests;
/** GitHub's own number for the account that runs its workflows, which stays when names change. */
const ACTIONS = 41898282;
/** Whether Claude's yes is about this very pull request, and is the only answer of that review. When two reviews of a version overlap, a yes can hide the other one's no for a moment.
 *  With `unsure`, an answer where Claude read everything and wasn't sure counts too, because a person cleared it. */
export async function ownReview({ number, headRefOid: sha }, read = get, unsure = false) {
  const [yes, start, before] = (await read(`commits/${sha}/statuses?per_page=100`)).filter((s) => s.context === "claude-review"), reading = (s) => s?.state === "pending" && s.description === READING;
  if (!(yes?.state === "success" || (unsure && yes?.state === "pending" && yes.description === UNSURE)) || yes.creator?.login !== "github-actions[bot]" || yes.creator.id !== ACTIONS) return "Claude hasn't passed it";
  // Each review has a link of its own, so a late yes can't pass for the answer of a newer review.
  if (!yes.target_url?.startsWith(`https://github.com/${REPO}/pull/${number}#review-`)) return "Claude's answer doesn't say that it is about this pull request, so ask for a new review";
  // A review ends within half an hour, so one that began longer before this has stopped.
  const both = reading(before) && Date.parse(start?.created_at) - Date.parse(before.created_at) < 30 * 60_000;
  return reading(start) && start.target_url === yes.target_url && !both ? null : "two reviews of it overlapped, so ask for a new one";
}
/** Asks again right before a push, because a review, a comment or a label can come in at any moment. No answer counts as a reason too. `changed` is what joining it really changes on main: only ordinary files that GitHub lists, because those are what the rules looked at.
 *  `read` gets `changed` too, so that whoever cleared it is asked about exactly those files. Those may also delete files, or make them programs, because a person looked. One that takes a change back, alone in its train, may delete one. */
export async function still({ number, sha }, changed = [], read = (n, _) => readPull(n), alone = false) {
  try {
    const now = await read(number, changed);
    return now.sha !== sha ? "it has just changed" : now.why ?? odd(changed, now.files, now.cleared ? "cleared" : now.back && alone && "back");
  } catch (e) { return `GitHub couldn't say whether it still may: ${e.message.split("\n").at(-1)}`; }
}

/** The same question as `twinsOf` about the newest commit of pull request `number`, which has to be `sha`, asked of GitHub now. */
export async function twinsNow(number, sha, asks = ask) {
  const commit = (await asks(`pullRequest(number: ${number}) { commits(last: 1) { nodes { commit { oid } } } }`)).pullRequest?.commits.nodes[0]?.commit;
  return commit?.oid !== sha ? "it has just changed" : twinsFor(Number(number), sha, asks);
}
/** The same for a train, which also takes what a maintainer cleared. `table` reads "Who can merge" from the main that the train goes onto, `main`, in the clone `cwd`, and `changed` is what joining it changes there.
 *  @param {number | string} number
 *  @param {() => Promise<Map<string, string>>} table
 *  @param {{ mode: string, path: string }[] | null} [changed]
 *  @param {{ main?: string, cwd?: string }} [where] */
export const forTrain = (number, table, changed = null, { main, cwd } = {}) => readPull(number, { trains: true, table, changed, main, cwd });

/** Pushes only if main is still at `base`. Git alone would also go on when main moved to a version that is already inside what goes up, and then nobody would have asked about that main. It never forces: a hook compares what GitHub says main is, and GitHub refuses when it moves after that. */
export async function push(cwd, base, tip) {
  const hooks = mkdtempSync(join(tmpdir(), "train-push-"));
  try {
    writeFileSync(join(hooks, "pre-push"), `#!/bin/sh\nread -r _ _ _ now && [ "$now" = ${base} ] || { echo "main isn't at ${base.slice(0, 12)} now"; exit 1; }\n`, { mode: 0o755 });
    return await run("git", ["-c", `core.hooksPath=${hooks}`, "push", "-q", "origin", `${tip}:refs/heads/main`], { cwd });
  } finally { rmSync(hooks, { recursive: true, force: true }); }
}

/** Merges exactly the commits that were read, and pushes them all at once, so that they make one build. GitHub then closes the pull requests as merged by itself. Never forces: when main moved meanwhile, it joins them again. Gives the merge of each number, and the reason for each that stayed out. */
export async function joinMain(cwd, pulls, why = still) {
  const git = (...a) => must("git", a, { cwd }), out = new Map();
  let good = [];
  for (const p of pulls) {
    try {
      await git("fetch", "-q", "origin", `refs/pull/${p.number}/head`);
      // Only a merge train asks whether main still needs a change taken back.
      if (p.back) out.set(p.number, "it takes a change back, and only a merge train lands that");
      else if (await git("rev-parse", "FETCH_HEAD") === p.sha) good.push(p); else out.set(p.number, "it has just changed");
    } catch (e) { out.set(p.number, e.message.split("\n").at(-1)); }
  }
  for (let left = 2; ; left--) {
    await git("fetch", "-q", "origin", "main");
    const main = await git("rev-parse", "FETCH_HEAD");
    const changed = new Map(), merged = new Map(), clash = new Map();
    let tip = main;
    // Without renames, because a change must not follow a file that main has moved out of the small ones.
    for (const { number, sha, title } of good) {
      const joined = await run("git", ["-c", "merge.renames=false", "-c", "merge.directoryRenames=false", "merge-tree", "--write-tree", tip, sha], { cwd });
      const tree = joined.said.split("\n")[0];
      // Only a real conflict comes with a tree. Git's words don't say it, because git speaks the language of the computer.
      if (!joined.ok) { clash.set(number, joined.code === 1 && /^[0-9a-f]{40}$/.test(tree) ? "it doesn't join main cleanly" : joined.out.split("\n").at(-1)); continue; }
      const [stray] = await strays(cwd, main, tip, tree, sha);
      if (stray) { clash.set(number, `it would also change ${stray}, which isn't among its files`); continue; }
      const now = await changes(cwd, tip, tree), twice = await everChanged(cwd, sha, tip, now);
      // Two good edits of one file can fit together for git and still make a broken file, and nobody checked them together.
      if (twice) { clash.set(number, `${twice} has changed on main too, so it needs the newest main`); continue; }
      changed.set(number, now);
      tip = await git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit-tree", tree, "-p", tip, "-p", sha, "-m", `Merge pull request #${number}: ${title}`);
      merged.set(number, tip);
    }
    const reasons = (await Promise.all([...merged.keys()].map(async (n) => [n, await why(good.find((p) => p.number === n), changed.get(n))]))).filter(([, r]) => r);
    // Without those, the rest has to be joined and asked again.
    if (reasons.length) { for (const [n, r] of reasons) out.set(n, r); good = good.filter((p) => !out.has(p.number)); left++; continue; }
    const pushed = merged.size ? await push(cwd, main, tip) : { ok: true };
    if (pushed.ok) return { merged, out: new Map([...out, ...clash]) };
    if (!left) throw new Error(pushed.out.split("\n")[0]);
  }
}
/** How many minutes the next batch still has to wait since the last one landed. A train is joined long before it lands, so GitHub's time of the merge counts, not the commit's. */
export async function minutesLeft(cwd, now = Date.now(), every = EVERY, read = about) {
  if (!every) return 0;
  const last = Math.max(0, ...(await landed(cwd, "mergedAt", { read })).map((p) => Date.parse(p.mergedAt)));
  return Math.min(every, Math.max(0, Math.ceil(every - (now - last) / 60_000)));
}

/** Which merged ones nobody has thanked for yet, without those that were taken back and the owner's own. */
export const toThank = (merged) => merged.filter((p) => p.author && p.author.__typename !== "Bot" && p.author.login !== OWNER && p.mergeCommit && !names(p.labels).includes("taken-back") && !thanked(p.comments.nodes, p.author.login, p.number, ""));
export const TRAIN = "A merge train checked it together with everything else that was ready, and landed it.";
/** Right after the merge, before the change is live. When it fails, a later round does it. */
export async function thankFor(number, user, commit, head, note) {
  try {
    // A train names the branch in its merges, so a later round knows it too.
    note ??= (await must("git", ["log", "-1", "--format=%an %s", commit])).startsWith(`github-actions[bot] Merge pull request #${number} from `) ? TRAIN : undefined;
    console.log(`#${number} ${await thank({ number: String(number), user, commit, head, cwd: process.cwd(), me: "github-actions", soon: true, note })}`);
  } catch (e) { console.log(`✗ #${number} not thanked yet: ${e.message.split("\n").at(-1)}`); process.exitCode = 1; }
}
export async function label(number) {
  for (let left = 2; ; left--) {
    const r = await run("gh", ["pr", "edit", String(number), "-R", REPO, "--add-label", "merged-by-itself"]);
    if (r.ok) return;
    if (!left) { console.log(`✗ #${number} has no label: ${r.out.split("\n").at(-1)}`); process.exitCode = 1; return; }
    await new Promise((done) => setTimeout(done, 5000));
  }
}
/** What GitHub says about these numbers. One that isn't a pull request is "MISSING": a commit can carry any number in its words. */
const about = async (numbers, what) => {
  const said = numbers.length ? await ask(numbers.map((n) => `p${n}: pullRequest(number: ${n}) { number state ${what} }`).join(" "), { missing: true }) : {};
  return numbers.map((n) => (said[`p${n}`] === null ? { number: n, state: "MISSING" } : said[`p${n}`]));
};
/** The last pull requests that this job put on main, newest first, with what GitHub says about them. With `trains`, only those that came by train, which name their branch.
 *  It reads all of main's history, not only first parents, because a maintainer who merges main into a branch and pushes that swaps them. A commit inside a pull request could look the same, so each counts only when GitHub names it as that pull request's merge. */
export async function landed(cwd, what, { trains = false, read = about } = {}) {
  await must("git", ["fetch", "-q", "origin", "main"], { cwd });
  const lines = (await must("git", ["log", "-n", "100", "--fixed-strings", "--author=github-actions[bot]", "--grep=Merge pull request #", "--format=%H %ct %s", "FETCH_HEAD"], { cwd })).split("\n").filter(Boolean);
  const all = lines.flatMap((l) => { const m = /^(\w+) (\d+) Merge pull request #(\d{1,9})\b( from )?/.exec(l); return m && (m[4] || !trains) ? [{ sha: m[1], at: Number(m[2]), number: Number(m[3]) }] : []; });
  const numbers = [...new Set(all.map((m) => m.number))], found = await read(numbers, `mergeCommit { oid } ${what}`);
  if (found.length !== numbers.length || found.some((p) => !p)) throw new Error("GitHub didn't say what landed by itself.");
  // Right after a push GitHub may not have closed them all yet. Leaving one out could hide that it was taken back.
  if (found.some((p) => p.state !== "MISSING" && (p.state !== "MERGED" || !p.mergeCommit) && all.some((m) => m.number === p.number && Math.abs(Date.now() / 1000 - m.at) < 3600))) throw new Error("GitHub hasn't recorded the last landing yet.");
  const real = all.flatMap((m) => found.filter((p) => p.number === m.number && p.state === "MERGED" && p.mergeCommit?.oid === m.sha));
  if (lines.length === 100 && !trains && real.length < 10) throw new Error("Too many commits on main only look like merges of this job.");
  return real;
}
/** A job can stop between the push and the label. Without it nobody is thanked. */
const unlabeled = async (cwd) => (await landed(cwd, "labels(first: 100) { nodes { name } }")).filter((p) => !names(p.labels).includes("merged-by-itself"));
/** The owner gets no thank-you, only the line that says how it landed. */
async function noteRest(cwd) {
  for (const p of await landed(cwd, "author { login } comments(last: 50) { nodes { body } }", { trains: true })) if (p.author?.login === OWNER && !p.comments.nodes.some((c) => c.body.includes(TRAIN))) {
    // One comment that GitHub refuses must not hold up what is ready.
    try { console.log(`#${p.number} ${await thank({ number: String(p.number), user: OWNER, own: TRAIN, me: "github-actions", cwd })}`); } catch (e) { console.log(`✗ #${p.number} has no note yet: ${e.message.split("\n").at(-1)}`); process.exitCode = 1; }
  }
}
/** Everybody whom an earlier round didn't thank. `now` are the ones that this round has just merged and thanked, because GitHub may not show those comments yet. */
async function thankRest(go, now) {
  const { merged } = await ask(`merged: pullRequests(first: 100, states: MERGED, labels: ["merged-by-itself"], orderBy: { field: UPDATED_AT, direction: DESC }) { nodes { number headRefOid mergeCommit { oid } author { __typename login } labels(first: 20) { nodes { name } } comments(last: 50) { nodes { body author { login } } } } }`);
  await must("git", ["fetch", "-q", "origin", "main"]);
  for (const { number, headRefOid, mergeCommit, author } of toThank(merged.nodes).filter((p) => !now.has(p.number))) {
    if (go) await thankFor(number, author.login, mergeCommit.oid, headRefOid); else console.log(`✓ would thank ${author.login} for #${number}`);
  }
}

/** Whether people took back so many of the last ten that a person has to look at the rules. Main and GitHub together say which ten, so a missing label or an old pull request that somebody just changed can't hide one. */
export async function broken(cwd = process.cwd(), read = about) {
  const last = (await landed(cwd, "labels(first: 100) { nodes { name } }", { read })).slice(0, 10);
  return stopped(last.map((p) => names(p.labels))) && "Stopped: two of the last ten were taken back. A person has to look at the rules first.";
}

async function main(go, now) {
  const halt = await broken();
  if (halt) return console.log(halt);
  const wait = await minutesLeft(process.cwd());
  if (wait && go) return console.log(`The next batch goes in ${wait} minutes from now at the earliest.`);
  const ready = [];
  for (const number of await smallOnes()) {
    const p = await readOne(number);
    if (p.why) console.log(`- #${number} waits for a person: ${p.why}`); else if (go) ready.push(p); else console.log(`✓ #${number} would go in by itself`);
  }
  if (!ready.length) return;
  // GitHub often doesn't know yet whether they join main cleanly, because main changes all the time. Joining them here tells.
  const { merged: joined, out } = await joinMain(process.cwd(), ready);
  for (const [number, why] of out) console.log(`- #${number} stays out of this batch: ${why}`);
  for (const { number, sha, login, bot } of ready.filter((p) => joined.has(p.number))) {
    console.log(`✓ #${number} merged`);
    now.add(number);
    await label(number);
    if (login !== OWNER && !bot) await thankFor(number, login, joined.get(number), sha);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const go = process.argv.includes("--go"), now = new Set();
  // Also when trains are off again, because the last one can have stopped halfway.
  if (go || process.argv.includes("--thanks")) { for (const { number } of await unlabeled(process.cwd())) await label(number); await noteRest(process.cwd()); }
  if (process.argv.includes("--thanks")) await thankRest(true, now);
  else try { await main(go, now); } finally { await thankRest(go, now); }
}
