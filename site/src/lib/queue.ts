import { type Listed, REPO } from "./brand.ts";
import { titled } from "./titled.ts";

// The review queue at /dev/queue: every open pull request and where it stands, read from GitHub in a few questions.
// It shows only what GitHub shows anyone: numbers, titles, public usernames, labels and the results of checks. Never the text of a pull request, a comment or a review.

/** Where a pull request stands. The first that fits wins, in this order. */
export const STATES = ["hold", "author", "train", "ready", "reviewer"] as const;
export type State = (typeof STATES)[number];
/** The kinds of docs/reviewing.md, from the names of the files alone. When in doubt, the slower one. */
export type Kind = "building" | "place" | "site";
export type Result = "pass" | "fail" | "wait" | "none";
export type Claude = "pass" | "unsure" | "reading" | "fail" | "none";
/** Why it is in its state, for the words beside it. */
export type Why = { k: "draft" | "conflicts" | "claude" | "small" } | { k: "check"; name: string } | { k: "changes" | "approved" | "train"; who: string };
/** `review` is the link of Claude's check, which no other review of any version has. */
export type QueuePull = { number: number; head: string; review: string | null; title: string; author: string | null; created: string; kind: Kind; state: State; why: Why[]; checks: { name: string; result: Result }[]; claude: Claude; labels: string[]; assigned: string[] };
export type Queue = { at: string; pulls: QueuePull[]; merged: { number: number; title: string; author: string | null; at: string }[]; mergedCount: number; /** There are more open pull requests than were read, so these are only the oldest. */ more: boolean; main: { result: Result; sha: string } | null; running: boolean; behind: number | null };

/** The checks that must pass before a merge, from the workflow Check, and the one that only informs, from Sizes. */
export const CHECKS = [["places", "Check"], ["tests", "Check"], ["build", "Check"], ["sizes", "Sizes"]] as const;
const REQUIRED = ["places", "tests", "build"];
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
/** What claude-review.mjs writes when it leaves the decision to a person. Any other wait means it is still reading. */
const UNSURE = "Claude isn't sure, so a person decides";

type File = { path: string; changeType?: string };
type Node<T> = { nodes: T[] | null; totalCount?: number } | null;
type Context = { __typename?: string; name?: string; conclusion?: string | null; checkSuite?: { app?: { slug: string } | null; workflowRun?: { workflow: { name: string } } | null } | null; context?: string; state?: string; description?: string | null; targetUrl?: string | null; creator?: { login: string } | null };
export type PullNode = {
  number: number; headRefOid: string; title: string; isDraft: boolean; mergeable: string; createdAt: string; baseRefName: string; author: { login: string } | null;
  labels: Node<{ name: string }>; assignees: Node<{ login: string }>; reviewRequests: Node<{ requestedReviewer: { login?: string } | null }>;
  files: (Node<File> & { pageInfo?: { hasNextPage: boolean; endCursor: string | null } }) | null; reviews: Node<{ state: string; authorAssociation: string; author: { login: string } | null }>;
  commits: Node<{ commit: { status: { context: { state: string; creator: { login: string } | null } | null } | null; statusCheckRollup: { contexts: Node<Context> } | null } }>;
};
type Commit = { oid: string; statusCheckRollup: { contexts: Node<Context> } | null };
export type Answer = { repository: {
  pullRequests: { nodes: PullNode[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
  defaultBranchRef?: { target: { history: { nodes: Commit[] } } } | null;
  ref?: { compare: { aheadBy: number } | null } | null;
}; search?: Found };
type Found = { issueCount?: number; pageInfo?: { hasNextPage: boolean; endCursor: string | null }; nodes: ({ number?: number; title?: string; mergedAt?: string; author: { login: string } | null; files?: Node<{ path: string }> } | null)[] };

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
  if (c.state === "PENDING") return c.description === UNSURE ? "unsure" : "reading";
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

/** The places whose files a pull request changes. */
const placesOf = (paths: string[]) => [...new Set(paths.flatMap((p) => PLACE.exec(p)?.[1] ?? []))];

/** One open pull request as the page shows it. `places` are the ones on the map, for their names. */
export function pullOf(pr: PullNode, live: (id: string) => boolean, places: Listed[] = []): QueuePull {
  const commit = list(pr.commits)[0]?.commit, contexts = list(commit?.statusCheckRollup?.contexts), labels = list(pr.labels).map((l) => l.name);
  const files = list(pr.files).map((f) => f.path), total = pr.files?.totalCount ?? files.length;
  const checks = CHECKS.map(([name, workflow]) => ({ name, result: checkOf(contexts, name, workflow) })).filter((c) => c.name !== "sizes" || c.result !== "none");
  const claude = claudeOf(contexts, pr.number), mark = commit?.status?.context;
  // The latest say of each maintainer who isn't the author, as auto-merge.mjs reads it.
  const said = new Map<string, string>();
  const reviews = list(pr.reviews);
  for (const r of reviews) if (MAINTAINER.test(r.authorAssociation) && r.author && r.author.login !== pr.author?.login && /^(APPROVED|CHANGES_REQUESTED|DISMISSED)$/.test(r.state)) said.set(r.author.login, r.state);
  const asked = [...said].filter(([, s]) => s === "CHANGES_REQUESTED").map(([who]) => who), approved = [...said].filter(([, s]) => s === "APPROVED").map(([who]) => who);
  const passed = REQUIRED.every((name) => checks.find((c) => c.name === name)?.result === "pass");
  const author: Why[] = [
    ...(pr.isDraft ? [{ k: "draft" } as const] : []),
    ...(pr.mergeable === "CONFLICTING" ? [{ k: "conflicts" } as const] : []),
    ...checks.filter((c) => REQUIRED.includes(c.name) && c.result === "fail").map((c) => ({ k: "check", name: c.name } as const)),
    ...(claude === "fail" ? [{ k: "claude" } as const] : []),
    ...asked.map((who) => ({ k: "changes", who } as const)),
  ];
  // What the page can see of the job's rules: small files of one place that is on the map, only added or changed, and nobody else has reviewed it. The job reads more before it lands one.
  const ids = new Set(files.map((f) => SMALL.exec(f)?.[1]));
  const small = files.length > 0 && files.length === total && files.length <= MOST && ids.size === 1 && !ids.has(undefined) && live([...ids][0]!)
    && list(pr.files).every((f) => f.changeType === "ADDED" || f.changeType === "MODIFIED") && !reviews.some((r) => r.author?.login !== pr.author?.login);
  let state: State, why: Why[] = [];
  if (labels.includes("hold")) state = "hold";
  else if (author.length) { state = "author"; why = author; }
  else if (mark?.state === "SUCCESS") { state = "train"; why = [{ k: "train", who: mark.creator?.login ?? "?" }]; }
  else if (passed && approved.length) { state = "ready"; why = approved.map((who) => ({ k: "approved", who })); }
  else if (passed && small && claude === "pass") { state = "ready"; why = [{ k: "small" }]; }
  else state = "reviewer";
  const assigned = [...new Set([...list(pr.assignees).map((a) => a.login), ...list(pr.reviewRequests).map((r) => r.requestedReviewer?.login).filter((l): l is string => !!l)])];
  return { number: pr.number, head: pr.headRefOid, review: claudesCheck(contexts)?.targetUrl ?? null, title: titled(pr.title, placesOf(files), places, files.length >= total), author: pr.author?.login ?? null, created: pr.createdAt, kind: kindOf(list(pr.files), total, live), state, why, checks, claude, labels, assigned };
}

/** main's newest finished run of Check, and whether a newer one is still running. */
function mainOf(history: Commit[]): { main: Queue["main"]; running: boolean } {
  let running = false;
  for (const c of history) {
    const contexts = list(c.statusCheckRollup?.contexts), results = REQUIRED.map((name) => checkOf(contexts, name, "Check"));
    if (results.every((r) => r === "none")) continue;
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
  const [first] = pages, pulls = pages.flatMap((p) => p.repository.pullRequests.nodes).filter((p) => p.baseRefName === "main").map((p) => pullOf(p, live, places));
  pulls.sort((a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state) || a.created.localeCompare(b.created));
  // Another merge between two pages can put one pull request on both.
  const found = [...new Map(pages.flatMap((p) => p.search?.nodes ?? []).map((n) => [n?.number, n])).values()];
  const merged = found.filter((n): n is { number: number; title: string; mergedAt: string; author: { login: string } | null; files?: Node<{ path: string }> } => !!n?.number && !!n.mergedAt).map((n) => ({ number: n.number, title: titled(n.title, placesOf(list(n.files).map((f) => f.path)), places, (n.files?.totalCount ?? 0) <= list(n.files).length), author: n.author?.login ?? null, at: n.mergedAt })).sort((a, b) => b.at.localeCompare(a.at)).slice(0, LISTED);
  return { at, pulls, merged, mergedCount: Math.max(found.length, first.search?.issueCount ?? 0), more, ...mainOf(first.repository.defaultBranchRef?.target.history.nodes ?? []), behind: first.repository.ref?.compare?.aheadBy ?? null };
}

const [owner, name] = REPO.split("/").slice(3);
const CONTEXTS = `contexts(first: 100) { nodes { __typename ... on CheckRun { name conclusion checkSuite { app { slug } workflowRun { workflow { name } } } } ... on StatusContext { context state description targetUrl creator { login } } } }`;
const PULLS = `number headRefOid title isDraft mergeable createdAt baseRefName author { login } labels(first: 20) { nodes { name } } assignees(first: 10) { nodes { login } }
  reviewRequests(first: 10) { nodes { requestedReviewer { ... on User { login } } } } files(first: 100) { totalCount nodes { path changeType } pageInfo { hasNextPage endCursor } } reviews(last: 30) { nodes { state authorAssociation author { login } } }
  commits(last: 1) { nodes { commit { status { context(name: "train") { state creator { login } } } statusCheckRollup { ${CONTEXTS} } } } }`;
/** What merged since `since`, a hundred at a time. GitHub can't sort by when a pull request merged, so every page is read and sorted here.
 *  It answers with at most 1,000, so the ones that changed last come first: if there are ever more, those left out are the least likely to be new. */
const mergedSince = (since: string, after: string | null) => `search(type: ISSUE, first: 100, query: ${JSON.stringify(`repo:${owner}/${name} is:pr is:merged merged:>=${since.slice(0, 19)}Z sort:updated-desc`)}${after ? `, after: ${JSON.stringify(after)}` : ""}) { issueCount pageInfo { hasNextPage endCursor } nodes { ... on PullRequest { number title mergedAt author { login } files(first: 20) { totalCount nodes { path } } } } }`;
/** The question for the next page of what merged. */
export const mergedFor = (since: string, after: string) => `{ ${mergedSince(since, after)} }`;
/** The question for main's checks, how far release is behind, and what merged since `since`. */
export const mainFor = (since: string) => `{ repository(owner: "${owner}", name: "${name}") {
    defaultBranchRef { target { ... on Commit { history(first: 8) { nodes { oid statusCheckRollup { ${CONTEXTS} } } } } } }
    ref(qualifiedName: "refs/heads/release") { compare(headRef: "main") { aheadBy } } }
  ${mergedSince(since, null)} }`;
/** The question for one page of open pull requests. GitHub gives up after 10 seconds. At the end of 2026, 50 with their checks and files took it 9, and 25 took 5. */
export const questionFor = (after: string | null) => `{ repository(owner: "${owner}", name: "${name}") { pullRequests(first: 25, states: OPEN, baseRefName: "main", orderBy: { field: CREATED_AT, direction: ASC }${after ? `, after: ${JSON.stringify(after)}` : ""}) { nodes { ${PULLS} } pageInfo { hasNextPage endCursor } } } }`;

/** The next hundred files of each pull request that has more. */
export function filesFor(pulls: PullNode[]) {
  return `{ repository(owner: "${owner}", name: "${name}") { ${pulls.map((p) => `p${p.number}: pullRequest(number: ${p.number}) { files(first: 100, after: ${JSON.stringify(p.files?.pageInfo?.endCursor ?? null)}) { nodes { path changeType } pageInfo { hasNextPage endCursor } } }`).join(" ")} } }`;
}

/** Asks GitHub for every page of open pull requests, at most eight, and meanwhile for main and every page of what merged, at most ten. Then it asks for the rest of the files of those with more than a hundred, at most three times,
 *  so a refresh usually costs about eight GraphQL requests and never more than 21, each asked again once if GitHub answers with a server error. With more open pull requests than that it keeps the oldest and says so in `more`. It fails when GitHub refuses any question. */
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
    const first = await ask(mainFor(since)) as Pick<Answer, "search"> & { repository: Omit<Answer["repository"], "pullRequests"> };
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
