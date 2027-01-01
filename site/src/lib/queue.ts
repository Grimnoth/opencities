import { forPlaces } from "../../scripts/clearing.mjs";
import { kindsIf, waitsForClaude, type FileKind } from "../../scripts/kinds.mjs";
import { type Listed, REPO } from "./brand.ts";
import { titled } from "./titled.ts";

// The review queue at /dev/approvals-queue: every open pull request and where it stands, read from GitHub in a few questions.
// It shows only what GitHub shows anyone: numbers, titles, public usernames, labels, the results of checks, and who wrote last. Never the text of a pull request, a comment or a review.

/** Where a pull request stands. The first that fits wins, in this order. */
export const STATES = ["hold", "author", "train", "ready", "reviewer"] as const;
export type State = (typeof STATES)[number];
/** The kinds of docs/reviewing.md, from the names of the files alone. When in doubt, the slower one. */
export type Kind = "building" | "place" | "site";
export type Result = "pass" | "fail" | "wait" | "none";
/** "unread" is what Claude doesn't read, so nobody waits for it. */
export type Claude = "pass" | "unsure" | "reading" | "fail" | "none" | "unread";
/** Why it is in its state, for the words beside it. */
export type Why = { k: "draft" | "conflicts" | "claude" | "small" } | { k: "check"; name: string } | { k: "approved" | "train"; who: string } | { k: "changes"; who: string; /** When they said Not yet on the review queue. */ at?: string };
/** The newest word of a maintainer about the newest commit that its author hasn't answered, or null. `yes` says that it approved. */
export type Spoke = { who: string; at: string; yes: boolean } | null;
/** What its files need: only places with their own scripts, more than that, or `.github`, which no merge train takes. */
export type Reach = "places" | "site" | "github";
/** `review` is the link of Claude's check, which no other review of any version has. */
export type QueuePull = { hold?: Hold | null; number: number; head: string; review: string | null; title: string; author: string | null; created: string; kind: Kind; /** What its files are, for the rules of lib/rules.ts, which know who can merge. */ kinds?: FileKind[]; /** Claude reads what it changes, as far as its files were known. */ reads?: boolean; state: State; why: Why[]; checks: { name: string; result: Result }[]; claude: Claude; labels: string[]; assigned: string[]; draft: boolean; /** The job for small changes may land it by itself. */ small: boolean; /** Its checks, Claude's review or a merge train haven't come for over an hour, so somebody has to look. */ slow: boolean; /** Somebody else wrote on it or reviewed it, or took it off a train, so the job for small changes leaves it to them. */ helper: string | null; /** When its last check ended. */ since?: number | null; /** The second read left it to a person. */ second?: boolean; spoke?: Spoke; reach?: Reach; /** Those of "assigned" whom it is assigned to, and not only asked for a review. */ owners?: string[]; /** Who approved the newest commit for a merge train, and when, also when something else keeps it off. */ cleared?: { who: string; at: string } | null };
/** How a pull request got into main: by itself, on somebody's Go with a merge train, or merged by hand. `commit` is when its merge commit was made, to tell whether the live site has it. */
export type Landing = { at: string; how: "itself" | "go" | "hand"; by: string | null; commit: string | null };
export type Merged = { number: number; title: string; author: string | null; kinds?: FileKind[] } & Landing;
export type Queue = { at: string; pulls: QueuePull[]; merged: Merged[]; mergedCount: number; /** There are more open pull requests than were read, so these are only the oldest. */ more: boolean; main: { result: Result; sha: string } | null; /** The newest commit of main when this was read. A Go says that its reader saw the pull request beside it. */ tip: string | null; running: boolean; behind: number | null };

/** The checks that must pass before a merge, and their workflow. */
export const CHECKS = [["places", "Check"], ["tests", "Check"], ["build", "Check"]] as const;
export const REQUIRED = ["places", "tests", "build"];
/** As in scripts/auto-merge.mjs: a small change, which the job for small changes may land by itself. */
const SMALL = /^places\/([a-z]{2}\/[a-z0-9-]+)\/(?:(?:buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/, MOST = 40;
const PLACE = /^places\/([a-z]{2}\/[a-z0-9-]+)\//, BUILDING = /^places\/[a-z]{2}\/[a-z0-9-]+\/(?:(?:buildings|bridges|businesses|models|interiors)\/[^/]+|near\/[^/]+|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
/** Code that only one place uses, as the guide asks for it: its file for the builder, and the scripts and tests named after it. */
function own(path: string, id: string) {
  const [country, name] = id.split("/");
  return path === `packages/opencities/src/builder/cities/${country}-${name}.mjs` || new RegExp(`^site/scripts/art/${name}(?:-[a-z0-9-]+)?\\.(?:mjs|json)$`).test(path)
    || new RegExp(`^packages/opencities/tests/(?:${country}-)?${name}(?:-[a-z0-9-]+)?\\.test\\.mjs$`).test(path);
}
/** New code that no other place can feel yet, because nothing that is already there changed to use it. */
const NEW = /^(?:packages\/opencities\/src\/builder|packages\/opencities\/tests|site\/scripts\/art|site\/tests)\/[a-z0-9./-]+$/;
const MAINTAINER = /^(OWNER|MEMBER|COLLABORATOR)$/;
/** How every answer of claude-review.mjs ends that leaves the decision to a person. Any other wait means it is still reading. */
const UNSURE = /a person decides$/;
/** The tabs of the page: what needs a person, what goes on without one, what its author has to change or somebody put on hold, and what landed in the last day. */
export const TABS = ["person", "auto", "author", "landed"] as const;
export type Tab = (typeof TABS)[number];
/** Whether it conflicts with main. A train solves that only for one that a person cleared, so nothing lands it by itself. */
export const conflicts = (p: Partial<Pick<QueuePull, "why">>) => !!p.why?.some((w) => w.k === "conflicts");
export function tabOf(p: Pick<QueuePull, "state" | "small" | "slow" | "claude"> & Partial<Pick<QueuePull, "why">> & { checks: { name: string; result: Result }[] }): Tab {
  if (p.state === "hold" || p.state === "author") return "author";
  if (p.state === "train") return p.slow ? "person" : "auto";
  if (!passed(p.checks) || p.claude === "reading" || p.claude === "none") return p.slow ? "person" : "auto";
  return p.small && p.claude === "pass" && !conflicts(p) ? "auto" : "person";
}

type File = { path: string; changeType?: string };
type Node<T> = { nodes: T[] | null; totalCount?: number } | null;
type Context = { __typename?: string; name?: string; conclusion?: string | null; completedAt?: string | null; checkSuite?: { app?: { slug: string } | null; workflowRun?: { workflow: { name: string } } | null } | null; context?: string; state?: string; description?: string | null; targetUrl?: string | null; creator?: { login: string } | null };
/** The mark for a merge train on the newest commit. */
type Mark = { state: string; createdAt?: string; creator: { login: string; __typename?: string } | null };
type LabelEvent = { __typename: "LabeledEvent" | "UnlabeledEvent"; id: string; createdAt: string; actor: { login: string } | null; label: { name: string } | null };
export type Hold = { id: string; at: string; by: string | null };
export function lastHold(events?: { nodes: (LabelEvent | null)[] }): Hold | null {
  const e = events?.nodes.findLast((x) => x?.label?.name === "hold");
  return e?.__typename === "LabeledEvent" && e.id && Number.isFinite(Date.parse(e.createdAt)) ? { id: e.id, at: e.createdAt, by: e.actor?.login ?? null } : null;
}
export type PullNode = {
  holds?: { nodes: (LabelEvent | null)[] };
  number: number; headRefOid: string; title: string; isDraft: boolean; mergeable: string; createdAt: string; baseRefName: string; author: { login: string } | null;
  labels: Node<{ name: string }>; assignees: Node<{ login: string }>; reviewRequests: Node<{ requestedReviewer: { login?: string } | null }>;
  files: (Node<File> & { pageInfo?: { hasNextPage: boolean; endCursor: string | null } }) | null; reviews: Node<{ state: string; authorAssociation: string; submittedAt?: string | null; author: { login: string } | null; commit: { oid: string } | null }>; comments?: Node<{ authorAssociation: string; createdAt?: string; author: { login: string } | null }>;
  commits: Node<{ commit: { committedDate?: string; status: { context: Mark | null } | null; statusCheckRollup: { contexts: Node<Context> } | null } }>;
};
type Commit = { oid: string; message?: string; committer?: { email: string | null } | null; parents?: { nodes: { oid: string }[] }; statusCheckRollup?: { contexts: Node<Context> } | null };
export type Answer = { repository: {
  pullRequests: { nodes: PullNode[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
  defaultBranchRef?: { target: { history: { nodes: Commit[] } } } | null;
  ref?: { compare: { aheadBy: number } | null } | null;
}; search?: Found };
type Found = { issueCount?: number; pageInfo?: { hasNextPage: boolean; endCursor: string | null }; nodes: (Partial<Landed> & { author: { login: string } | null; files?: Node<{ path: string }> } | null)[] };
/** What GitHub says about a pull request that merged. */
type Landed = { number: number; title: string; mergedAt: string; mergedBy?: { login: string } | null; mergeCommit?: { oid: string } | null; labels?: Node<{ name: string }>; commits?: Node<{ commit: { status: { context: Mark | null } | null } }> };

const list = <T>(n: Node<T> | undefined) => n?.nodes ?? [];
/** Only a success passes, as in auto-merge.mjs: a check that was skipped, stopped or gave no answer hasn't passed. */
const resultOf = (conclusion: string | null | undefined): Result => conclusion == null ? "wait" : conclusion === "SUCCESS" ? "pass" : "fail";
/** The result of one job of one workflow. Two runs of the same job, as when two pull requests share a version, must both pass. */
function checkOf(contexts: Context[], name: string, workflow: string): Result {
  const all = contexts.filter((c) => c.name === name && c.checkSuite?.app?.slug === "github-actions" && c.checkSuite.workflowRun?.workflow.name === workflow).map((c) => resultOf(c.conclusion));
  return !all.length ? "none" : all.includes("fail") ? "fail" : all.includes("wait") ? "wait" : "pass";
}
const claudesCheck = (contexts: Context[]) => contexts.find((c) => c.context === "claude-review" && c.creator?.login === "github-actions");
/** What Claude said about pull request `number`. Only GitHub's own job may say it, and only with a link to this pull request, as in auto-merge.mjs.
 *  An error means Claude couldn't finish, so a person decides, as when it isn't sure. Only a failure is a no. */
function claudeOf(contexts: Context[], number: number): Claude {
  const c = claudesCheck(contexts);
  if (!c) return "none";
  const ours = c.targetUrl?.startsWith(`${REPO}/pull/${number}#review-`);
  if (c.targetUrl && !ours) return "none";
  if (c.state === "SUCCESS") return ours ? "pass" : "none";
  if (c.state === "PENDING") return UNSURE.test(c.description ?? "") ? "unsure" : "reading";
  return c.state === "FAILURE" ? "fail" : "unsure";
}
/** The kind of pull request, from its files, as the lanes of docs/reviewing.md: a building in a place that is live, a place with only its own code and lessons, or the whole site.
 *  `live` says whether main has a place already. A list GitHub cut short is the whole site, because nobody knows what else it changes. */
export function kindOf(files: File[], total: number, live: (id: string) => boolean): Kind {
  if (!files.length || files.length < total) return "site";
  const ids = [...new Set(files.map((f) => PLACE.exec(f.path)?.[1]).filter((id): id is string => !!id))], other = files.filter((f) => !PLACE.test(f.path));
  if (!ids.length) return "site";
  if (other.some((f) => f.path !== "BUILDING.md" && !ids.some((id) => own(f.path, id)) && !(f.changeType === "ADDED" && NEW.test(f.path)))) return "site";
  return ids.length === 1 && !other.length && live(ids[0]) && files.every((f) => BUILDING.test(f.path)) ? "building" : "place";
}

const passed = (checks: QueuePull["checks"]) => REQUIRED.every((name) => checks.find((c) => c.name === name)?.result === "pass");
/** The places whose files a pull request changes. */
const placesOf = (paths: string[]) => [...new Set(paths.flatMap((p) => PLACE.exec(p)?.[1] ?? []))];

/** What can change while the files stay the same, so it is all that a page asks for again. */
export type Moving = Pick<PullNode, "holds" | "number" | "headRefOid" | "isDraft" | "mergeable" | "author" | "labels" | "assignees" | "reviewRequests" | "reviews" | "comments" | "commits">;
export type Live = Pick<QueuePull, "hold" | "head" | "review" | "state" | "why" | "checks" | "claude" | "labels" | "assigned" | "draft" | "small" | "slow" | "helper" | "since" | "second" | "spoke" | "owners" | "cleared">;
/** The label that starts the week for the author, as in site/scripts/stale.mjs. */
const WAITING = "waiting-on-contributor";
/** Checks and Claude's review usually take under half an hour together. In December 2026 half of the merge trains came within 26 minutes, and the slowest of 60 after 2 hours. */
const LONG = 3600_000;
export const TRAINS = 2 * LONG;
/** Where a pull request stands. `small` says whether its files alone make it a small change, and `reads` whether Claude reads it. An old answer about one that it doesn't read any more stops nothing. */
export function standing(pr: Moving, small: boolean, now: Date, reads = true): Live {
  const commit = list(pr.commits)[0]?.commit, contexts = list(commit?.statusCheckRollup?.contexts), labels = list(pr.labels).map((l) => l.name);
  const checks = CHECKS.map(([name, workflow]) => ({ name, result: checkOf(contexts, name, workflow) }));
  const said0 = claudeOf(contexts, pr.number), claude = reads || said0 === "pass" ? said0 : "unread", mark = commit?.status?.context;
  // The latest say of each maintainer who isn't the author, as auto-merge.mjs reads it.
  const said = new Map<string, string>(), about = new Map<string, string | undefined>();
  const reviews = list(pr.reviews);
  for (const r of reviews) if (MAINTAINER.test(r.authorAssociation) && r.author && r.author.login !== pr.author?.login && /^(APPROVED|CHANGES_REQUESTED|DISMISSED)$/.test(r.state)) { said.set(r.author.login, r.state); about.set(r.author.login, r.commit?.oid); }
  // Once the author has pushed again, somebody has to look again. A Not yet from the review queue also leaves a mark on its commit, as nobody can ask themselves for changes.
  const later = mark?.state === "PENDING" && mark.creator?.__typename === "User" ? { who: mark.creator.login, at: mark.createdAt } : null;
  const asked = [...said].filter(([who, s]) => s === "CHANGES_REQUESTED" && about.get(who) === pr.headRefOid && who !== later?.who).map(([who]) => ({ who })), approved = [...said].filter(([, s]) => s === "APPROVED").map(([who]) => who);
  // As in auto-merge.mjs: once a maintainer has written on it, or anybody else has reviewed it, or somebody took it off a train, the job for small changes leaves it to them.
  const other = (who: { login: string } | null) => who?.login !== pr.author?.login, helped = list(pr.comments).find((c) => MAINTAINER.test(c.authorAssociation) && other(c.author) && c.author?.login !== "github-actions") ?? reviews.find((r) => other(r.author));
  // Who wrote last about the newest commit: a maintainer, or its author.
  const words = [...list(pr.comments).map((c) => ({ ...c, at: c.createdAt, yes: false })), ...reviews.map((r) => ({ ...r, at: r.submittedAt, yes: r.state === "APPROVED" }))].filter((w) => !!w.at && !!w.author && w.at > (commit?.committedDate ?? "~")).sort((a, b) => a.at!.localeCompare(b.at!));
  const last = words.findLast((w) => !other(w.author) || (MAINTAINER.test(w.authorAssociation) && w.author!.login !== "github-actions")), spoke = last && other(last.author) ? { who: last.author!.login, at: last.at!, yes: last.yes } : null;
  // The label says that the author has to do something. It counts from what a maintainer wrote about the newest commit until the author answers or pushes, so an old label hides nothing.
  const waits = spoke && !spoke.yes && labels.includes(WAITING) && ![...asked, ...(later ? [later] : [])].some((x) => x.who === spoke.who) ? { who: spoke.who, at: spoke.at } : null;
  const author: Why[] = [
    ...(pr.isDraft ? [{ k: "draft" } as const] : []),
    ...(pr.mergeable === "CONFLICTING" ? [{ k: "conflicts" } as const] : []),
    ...checks.filter((c) => REQUIRED.includes(c.name) && c.result === "fail").map((c) => ({ k: "check", name: c.name } as const)),
    ...(claude === "fail" ? [{ k: "claude" } as const] : []),
    ...[...asked, ...(later ? [later] : []), ...(waits ? [waits] : [])].map((x) => ({ k: "changes", ...x } as const)),
  ];
  // A conflict alone sends nothing back: a person can say Go, and the train or an agent solves it.
  const clash = author.filter((w) => w.k === "conflicts"), stops = author.length > clash.length;
  const off = mark?.state === "FAILURE" ? { author: mark.creator } : null, person = off ?? helped, alone = small && !person;
  let state: State, why: Why[] = [];
  // Release and approve must also respect change requests made directly on GitHub.
  if (labels.includes("hold")) { state = "hold"; why = author.filter((w) => w.k === "changes"); }
  else if (stops) { state = "author"; why = author; }
  else if (mark?.state === "SUCCESS") { state = "train"; why = [{ k: "train", who: mark.creator?.login ?? "?" }, ...clash]; }
  else if (clash.length) { state = "reviewer"; why = clash; }
  else if (passed(checks) && approved.length) { state = "ready"; why = approved.map((who) => ({ k: "approved", who })); }
  else if (passed(checks) && alone && claude === "pass") { state = "ready"; why = [{ k: "small" }]; }
  else state = "reviewer";
  const assigned = [...new Set([...list(pr.assignees).map((a) => a.login), ...list(pr.reviewRequests).map((r) => r.requestedReviewer?.login).filter((l): l is string => !!l)])];
  // Since when it waits: the end of its last check, or the commit when no check ever ran. While one runs, GitHub's own limits end it.
  const ends = contexts.flatMap((c) => (c.checkSuite && c.completedAt ? [Date.parse(c.completedAt)] : [])), since = ends.length ? Math.max(...ends) : Date.parse(commit?.committedDate ?? "");
  // A train that leaves a cleared one behind, as when main has changed one of its files, says so only in its own report. So a mark that nothing came of asks a person again.
  const slow = state === "train" ? now.getTime() - Date.parse(mark?.createdAt ?? "") > TRAINS : !checks.some((c) => c.result === "wait") && (!passed(checks) || claude === "none" || claude === "reading") && now.getTime() - since > LONG;
  // The second read of site and map code, which is a no as soon as it says anything but yes. A person's Go doesn't need it.
  const again = contexts.find((c) => c.context === "claude-second-read" && c.creator?.login === "github-actions"), second = !!again && again.state !== "SUCCESS" && (again.state !== "PENDING" || UNSURE.test(again.description ?? ""));
  return { hold: state === "hold" ? lastHold(pr.holds) : null, head: pr.headRefOid, review: claudesCheck(contexts)?.targetUrl ?? null, state, why, checks, claude, labels, assigned, draft: pr.isDraft, small: alone, slow, helper: person ? person.author?.login ?? "?" : null, since: Number.isFinite(since) ? since : null, second, spoke, owners: list(pr.assignees).map((a) => a.login), cleared: mark?.state === "SUCCESS" ? { who: mark.creator?.login ?? "?", at: mark.createdAt ?? "" } : null };
}
/** One open pull request as the page shows it. `places` are the ones on the map, for their names. */
export function pullOf(pr: PullNode, live: (id: string) => boolean, places: Listed[] = [], now = new Date()): QueuePull {
  const files = list(pr.files).map((f) => f.path), total = pr.files?.totalCount ?? files.length;
  // What the page can see of the job's rules: small files of one place that is on the map, only added or changed. The job reads more before it lands one.
  const ids = new Set(files.map((f) => SMALL.exec(f)?.[1]));
  const small = files.length > 0 && files.length === total && files.length <= MOST && ids.size === 1 && !ids.has(undefined) && live([...ids][0]!) && list(pr.files).every((f) => f.changeType === "ADDED" || f.changeType === "MODIFIED");
  const reads = waitsForClaude(files.length === total && !list(pr.files).some((f) => f.changeType === "RENAMED" || f.changeType === "COPIED") ? files : null, [...new Set(files.flatMap((f) => PLACE.exec(f)?.[1] ?? []))].filter(live).concat("main"));
  const reach = files.some((f) => f.startsWith(".github/")) ? "github" : files.length > 0 && files.length >= total && forPlaces(files, places.map((p) => p.id)) ? "places" : "site";
  return { number: pr.number, title: titled(pr.title, placesOf(files), places, files.length >= total), author: pr.author?.login ?? null, created: pr.createdAt, kind: kindOf(list(pr.files), total, live), kinds: kindsIf(files, files.length === total && list(pr.files).every((f) => f.changeType === "ADDED" || f.changeType === "MODIFIED"), live), reads, reach, ...standing(pr, small, now, reads) };
}
/** How one landed. A merge train pushes as whoever runs it, so its mark says whose Go it was, and the label says that nobody had to say anything. */
export function landingOf(n: Pick<Landed, "mergedAt" | "mergedBy" | "mergeCommit" | "labels" | "commits">): Landing {
  const mark = list(n.commits)[0]?.commit.status?.context, go = mark?.state === "SUCCESS" && mark.creator?.__typename === "User" ? mark.creator.login : null, itself = list(n.labels).some((l) => l.name === "merged-by-itself");
  return { at: n.mergedAt, how: go ? "go" : itself ? "itself" : "hand", by: go ?? (itself ? null : n.mergedBy?.login ?? null), commit: n.mergeCommit?.oid ?? null };
}

/** The commits that main itself was at, the newest first. The others in its history came in with a merge, and their checks were about a pull request. */
export function chainOf(history: Commit[]): Commit[] {
  const known = new Map(history.map((c) => [c.oid, c])), chain: Commit[] = [];
  for (let c: Commit | undefined = history[0]; c; c = known.get(c.parents?.nodes[0]?.oid ?? "")) chain.push(c);
  return chain;
}
/** Whether a train put this commit on main just as it had checked it. Check skips its three jobs by the same rule, in the first lines of .github/workflows/check.yml. */
const byTrain = (c: Commit) => c.committer?.email === "41898282+github-actions[bot]@users.noreply.github.com" && !!c.message?.trimEnd().endsWith("Checked: by its merge train");
/**
 * main's newest finished run of Check, and whether a newer one is still running.
 * After a train landed exactly what it had checked, main skips all three, and that counts as passed. Skipped for any other reason, an older commit counts.
 */
function mainOf(history: Commit[]): { main: Queue["main"]; running: boolean } {
  let running = false;
  for (const c of chainOf(history)) {
    const contexts = list(c.statusCheckRollup?.contexts), results = REQUIRED.map((name) => checkOf(contexts, name, "Check"));
    if (results.every((r) => r === "none")) continue;
    if (REQUIRED.every((name) => { const all = contexts.filter((x) => x.name === name && x.checkSuite?.workflowRun?.workflow.name === "Check"); return all.length > 0 && all.every((x) => x.conclusion === "SKIPPED"); })) {
      if (byTrain(c)) return { main: { result: "pass", sha: c.oid }, running };
      continue;
    }
    if (results.includes("fail")) return { main: { result: "fail", sha: c.oid }, running };
    if (results.includes("wait") || results.includes("none")) { running = true; continue; }
    return { main: { result: "pass", sha: c.oid }, running };
  }
  return { main: null, running };
}

/** How many of the pull requests that merged are listed, the newest first. */
const LISTED = 100;
/** The whole queue from GitHub's answers: the first page with main, release and what merged, then the other pages of open pull requests. Oldest first in each state. */
export function shapeQueue(pages: Answer[], live: (id: string) => boolean, at: string, places: Listed[] = [], more = false): Queue {
  const [first] = pages, pulls = pages.flatMap((p) => p.repository.pullRequests.nodes).filter((p) => p.baseRefName === "main").map((p) => pullOf(p, live, places, new Date(at)));
  pulls.sort((a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state) || a.created.localeCompare(b.created));
  // Another merge between two pages can put one pull request on both.
  const found = [...new Map(pages.flatMap((p) => p.search?.nodes ?? []).map((n) => [n?.number, n])).values()];
  const merged = found.filter((n): n is Landed & NonNullable<Found["nodes"][number]> => !!n?.number && !!n.mergedAt).map((n) => ({ number: n.number, title: titled(n.title, placesOf(list(n.files).map((f) => f.path)), places, (n.files?.totalCount ?? 0) <= list(n.files).length), author: n.author?.login ?? null, kinds: kindsIf(list(n.files).map((f) => f.path), (n.files?.totalCount ?? 0) <= list(n.files).length), ...landingOf(n) })).sort((a, b) => b.at.localeCompare(a.at)).slice(0, LISTED);
  return { at, pulls, merged, mergedCount: Math.max(found.length, first.search?.issueCount ?? 0), more, tip: first.repository.defaultBranchRef?.target.history.nodes[0]?.oid ?? null, ...mainOf(first.repository.defaultBranchRef?.target.history.nodes ?? []), behind: first.repository.ref?.compare?.aheadBy ?? null };
}

const [owner, name] = REPO.split("/").slice(3);
/** How every question about the project starts. */
export const PROJECT = `repository(owner: "${owner}", name: "${name}")`;
const CONTEXTS = `contexts(first: 100) { nodes { __typename ... on CheckRun { name conclusion completedAt checkSuite { app { slug } workflowRun { workflow { name } } } } ... on StatusContext { context state description targetUrl creator { login } } } }`;
const TRAIN = `status { context(name: "train") { state createdAt creator { __typename login } } }`, HOW = `mergedAt mergedBy { login } mergeCommit { oid }`;
const EVENT = "id createdAt actor { login } label { name }";
export const MOVING = `number headRefOid isDraft mergeable author { login } labels(first: 100) { nodes { name } } assignees(first: 10) { nodes { login } }
  holds: timelineItems(last: 25, itemTypes: [LABELED_EVENT, UNLABELED_EVENT]) { nodes { __typename ... on LabeledEvent { ${EVENT} } ... on UnlabeledEvent { ${EVENT} } } }
  reviewRequests(first: 10) { nodes { requestedReviewer { ... on User { login } } } } reviews(last: 30) { nodes { state authorAssociation submittedAt author { login } commit { oid } } } comments(last: 100) { nodes { authorAssociation createdAt author { login } } }
  commits(last: 1) { nodes { commit { committedDate ${TRAIN} statusCheckRollup { ${CONTEXTS} } } } }`;
const PULLS = `${MOVING} title createdAt baseRefName files(first: 100) { totalCount nodes { path changeType } pageInfo { hasNextPage endCursor } }`;
/** What merged since `since`, 50 at a time, because a hundred with how each landed took GitHub 7 of the 10 seconds it allows. GitHub can't sort by when a pull request merged, so every page is read and sorted here.
 *  At most ten pages are read, so the ones that changed last come first: if there are ever more, those left out are the least likely to be new. */
const mergedSince = (since: string, after: string | null) => `search(type: ISSUE, first: 50, query: ${JSON.stringify(`repo:${owner}/${name} is:pr is:merged merged:>=${since.slice(0, 19)}Z sort:updated-desc`)}${after ? `, after: ${JSON.stringify(after)}` : ""}) { issueCount pageInfo { hasNextPage endCursor } nodes { ... on PullRequest { number title ${HOW} author { login } labels(first: 20) { nodes { name } } files(first: 20) { totalCount nodes { path } } commits(last: 1) { nodes { commit { ${TRAIN} } } } } } }`;
/** The question for the next page of what merged. */
export const mergedFor = (since: string, after: string) => `{ ${mergedSince(since, after)} }`;
/** The question for main's newest commits, how far release is behind, and what merged since `since`. */
export const mainFor = (since: string) => `{ ${PROJECT} {
    defaultBranchRef { target { ... on Commit { history(first: 100) { nodes { oid message committer { email } parents(first: 1) { nodes { oid } } } } } } }
    ref(qualifiedName: "refs/heads/release") { compare(headRef: "main") { aheadBy } } }
  ${mergedSince(since, null)} }`;
/** The question for the checks of some commits of main. */
export const checksOfMain = (oids: string[]) => `{ ${PROJECT} { ${oids.map((oid, i) => `c${i}: object(oid: "${oid}") { ... on Commit { oid statusCheckRollup { ${CONTEXTS} } } }`).join(" ")} } }`;
/** A train brings up to ten merges, and only the last of them has checks. */
const BACK = 12;
/** The question for one page of open pull requests. GitHub gives up after 10 seconds. At the end of 2026, 50 with their checks and files took it 9, and 25 took 5. */
export const questionFor = (after: string | null) => `{ ${PROJECT} { pullRequests(first: 25, states: OPEN, baseRefName: "main", orderBy: { field: CREATED_AT, direction: ASC }${after ? `, after: ${JSON.stringify(after)}` : ""}) { nodes { ${PULLS} } pageInfo { hasNextPage endCursor } } } }`;

/** The next hundred files of each pull request, or the first hundred if none were read yet. */
export function filesFor(pulls: { number: number; files: { pageInfo?: { endCursor: string | null } } | null }[]) {
  return `{ ${PROJECT} { ${pulls.map((p) => `p${p.number}: pullRequest(number: ${p.number}) { files(first: 100, after: ${JSON.stringify(p.files?.pageInfo?.endCursor ?? null)}) { nodes { path changeType } pageInfo { hasNextPage endCursor } } }`).join(" ")} } }`;
}

/** Asks GitHub for every page of open pull requests, at most eight, and meanwhile for main and every page of what merged, at most ten. Then it asks for the rest of the files of those with more than a hundred, at most three times,
 *  so a refresh usually costs about nine GraphQL requests and never more than 21, each asked again once if GitHub answers with a server error. With more open pull requests than that it keeps the oldest and says so in `more`. It fails when GitHub refuses any question. */
export async function readQueue(ask: (query: string) => Promise<unknown>, live: (id: string) => boolean, now = new Date(), places: Listed[] = []): Promise<Queue> {
  const since = new Date(now.getTime() - 24 * 3600_000).toISOString(), pages: Answer[] = [];
  let more = false;
  const open = async () => {
    for (let after: string | null = null, i = 0; i < 8; i++) {
      const page = await ask(questionFor(after)) as Answer;
      pages.push(page);
      const info = page.repository.pullRequests.pageInfo;
      if (!info.hasNextPage) break;
      more = i === 7;
      after = info.endCursor;
    }
  };
  const merged = async () => {
    const first = await ask(mainFor(since)) as Pick<Answer, "search"> & { repository: Omit<Answer["repository"], "pullRequests"> }, newest = chainOf(first.repository.defaultBranchRef?.target.history.nodes ?? []).slice(0, BACK);
    if (newest.length) {
      const answer = (await ask(checksOfMain(newest.map((c) => c.oid))) as { repository: Record<string, Commit | null> }).repository;
      newest.forEach((c, i) => { c.statusCheckRollup = answer[`c${i}`]?.statusCheckRollup ?? null; });
    }
    for (let next = first.search?.pageInfo, i = 0; next?.hasNextPage && next.endCursor && i < 9; i++) {
      const { search } = await ask(mergedFor(since, next.endCursor)) as { search: Found };
      first.search!.nodes.push(...search.nodes);
      next = search.pageInfo;
    }
    return first;
  };
  const [head] = await Promise.all([merged(), open()]);
  pages[0] = { search: head.search, repository: { ...head.repository, pullRequests: pages[0].repository.pullRequests } };
  const pulls = pages.flatMap((p) => p.repository.pullRequests.nodes);
  for (let i = 0; i < 3; i++) {
    const more = pulls.filter((p) => p.files?.pageInfo?.hasNextPage);
    if (!more.length) break;
    const answer = (await ask(filesFor(more)) as { repository: Record<string, { files: NonNullable<PullNode["files"]> } | null> }).repository;
    for (const p of more) {
      const next = answer[`p${p.number}`]?.files;
      p.files = { ...p.files, nodes: [...list(p.files), ...list(next)], pageInfo: next?.pageInfo ?? { hasNextPage: false, endCursor: null } };
    }
  }
  return shapeQueue(pages, live, now.toISOString(), places, more);
}

/** What a page that is open asks for again: the pull requests it shows as they are now, and which commits of main the live site doesn't have yet, or null when that isn't known. */
export type LiveAnswer = { /** When the whole list was last read, so a page with an older one knows. */ read: string; waiting: string[] | null; pulls: Record<number, Live & { landing: Landing | null; closed: boolean }> };
/** The list is read again after 5 minutes. One that is older than this waits for somebody to come by, so a page doesn't call it live. */
export const isOld = (read: string, now: number) => now - Date.parse(read) > 10 * 60_000;
/** Whether a pull request on a page whose list was read at `at` is no longer open. One that a newer list doesn't have has landed or closed meanwhile. */
export const isGone = (l: LiveAnswer | null | undefined, number: number, at: string) => { const now = l?.pulls[number]; return now ? !!now.landing || now.closed : !!l && l.read > at; };
const EACH = 25;
// A merge train's commits can carry an earlier date than what landed before them, so only the history says what the live site has.
const HISTORY = "... on Commit { history(first: 100) { nodes { oid } } }";
/** The question for up to 25 pull requests by number, and for the newest commits of main and of the live site. */
export const liveFor = (numbers: number[], commit = "") => `{ ${PROJECT} { ${/^[0-9a-f]{40}$/.test(commit) ? `main: ref(qualifiedName: "refs/heads/main") { target { ${HISTORY} } } site: object(oid: "${commit}") { ${HISTORY} } ` : ""}${numbers.map((n) => `p${Number(n)}: pullRequest(number: ${Number(n)}) { state ${HOW} ${MOVING} }`).join(" ")} } }`;
/** Reads the pull requests of a list again, 25 in each question and all at once: 2 points of GitHub's limit for each, and about 3 seconds. It fails when GitHub refuses any of them. */
export async function readLive(ask: (query: string) => Promise<unknown>, q: Pick<Queue, "at" | "pulls">, commit = "", now = new Date(), pause = 2000): Promise<LiveAnswer> {
  const parts = Array.from({ length: Math.ceil(q.pulls.length / EACH) }, (_, i) => q.pulls.slice(i * EACH, (i + 1) * EACH)), small = new Map(q.pulls.map((p) => [p.number, p])), out: LiveAnswer = { read: q.at, waiting: null, pulls: {} };
  type Now = Moving & { state: string } & Pick<Landed, "mergedAt" | "mergedBy" | "mergeCommit">;
  type Past = { history: Node<{ oid: string }> };
  const answers = await Promise.all(parts.map((some, i) => ask(liveFor(some.map((p) => p.number), i ? "" : commit)))) as { repository: { main?: { target: Past } | null; site?: Past | null } & Record<`p${number}`, Now | null> }[];
  // Right after main moves, GitHub is still working out who has a conflict, so it is asked once more. Otherwise those would leave their author's tab for half a minute.
  const open = answers.flatMap(({ repository: { main, site, ...found } }) => Object.values(found)).filter((pr) => pr?.state === "OPEN" && pr.mergeable === "UNKNOWN") as Now[];
  if (open.length) {
    await new Promise((done) => setTimeout(done, pause));
    const { repository: again } = await ask(`{ ${PROJECT} { ${open.map((pr) => `p${pr.number}: pullRequest(number: ${pr.number}) { mergeable }`).join(" ")} } }`) as { repository: Record<string, { mergeable: string } | null> };
    for (const pr of open) pr.mergeable = again[`p${pr.number}`]?.mergeable ?? pr.mergeable;
  }
  for (const { repository: { main, site, ...found } } of answers) for (const pr of Object.values(found)) {
    const was = pr && small.get(pr.number);
    // New commits can bring other files, so a small change is one again only when the whole list has been read.
    if (pr && was) out.pulls[pr.number] = { ...standing(pr, was.small && was.head === pr.headRefOid, now, was.head !== pr.headRefOid || was.reads !== false), landing: pr.state === "MERGED" ? landingOf(pr) : null, closed: pr.state === "CLOSED" };
  }
  const oids = (p?: Past | null) => list(p?.history).map((c) => c.oid), { main, site } = answers[0]?.repository ?? {}, onMain = oids(main?.target), onSite = new Set(oids(site));
  // One that landed after main was read counts as waiting too. A site that runs something else than one of main's newest commits says nothing.
  if (onSite.size && onMain.includes(commit)) out.waiting = [...new Set([...onMain, ...Object.values(out.pulls).flatMap((p) => p.landing?.commit ?? [])])].filter((o) => !onSite.has(o));
  return out;
}
