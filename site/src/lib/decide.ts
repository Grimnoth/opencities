import { clearedBy, clearWords, heldBy, keepersOf, MARK, forPlaces, mayClear, mergersOf, objection, openHeads, pullUrl, RELEASED, REPO, same, twinsOf, UNLISTED, UNSURE } from "../../scripts/clearing.mjs";
import { waitsForClaude } from "../../scripts/kinds.mjs";
import { SITE } from "./brand.ts";
import { cardKeyOf, claudeCardOf, newestCard, optionsOf, recordOf, shaOf, type Choice, type Comment, type Item, type RawPull } from "./decisions.ts";
import { lastHold, MOVING, PROJECT, REQUIRED, standing, type Moving } from "./queue.ts";
const OWNER = REPO.split("/")[0];

// What Submit on /dev/approvals-queue does with somebody's decisions. Everything is written on GitHub in that person's own name, and nothing is kept here.
// A Go is the same `train` mark that `npm run finish -- 31 --train` writes, on the very commit that the person saw. The next merge train then asks everything again, and lands it. The site itself never merges.
// Not yet is a review that asks for changes, and No closes the pull request with the note. Every reading uses the site's own token. The person's token is only for writing.

/** One decision as the page sends it. `sha` is the commit that the choice is about, `head` the newest one that the page showed, `read` when that page was read from GitHub, and `main` its newest commit of main then, or nothing when nobody knows it. */
export type Said = { number: number; sha: string; head: string; read: string; main: string; card: string; choice: string; note: string };
/** A kept choice as it is sent. What the reader saw goes with it, never what a newer page says. */
export const saidOf = (i: Item, c: Choice, at: string): Said => ({ number: i.number, sha: shaOf(i), head: i.head, read: c.read ?? at, main: c.main ?? "", card: cardKeyOf(i), choice: c.choice, note: c.note.trim() });
/** Whether a kept choice is the very one that was sent. Another tab may hold a newer one by now, also with the same words about another version. */
export const isSent = (c: Choice | undefined, s: Said): c is Choice => !!c && c.sha === s.sha && (c.head ?? s.head) === s.head && c.card === s.card && c.choice === s.choice && c.note.trim() === s.note;
/** With `dry` nothing is written. Otherwise `asked` is when the server answered the question before Submit, because a Take back since then wins, also when this comes late. */
export type Batch = { dry: boolean; asked?: string; decisions: Said[] };
export type Undo = { number: number; sha: string; what: "back" | "open" };
export const BATCH = 10;
/** Why a decision wasn't sent. The page has words for each. */
export const REASONS = ["moved", "stale", "closed", "merged", "draft", "hold", "checks", "claude", "waiting", "spoke", "changes", "twin", "github", "look", "role", "assigned", "card", "old", "option", "note", "down", "still", "signin"] as const;
export type Reason = (typeof REASONS)[number];
export type No = { why: Reason; who?: string };
/** What became of one: it can be sent, it waits for a train, its author has it, it is closed, open again, or off the train. */
export type Done = { ok: "ready" | "train" | "author" | "closed" | "open" | "back"; url?: string; /** It conflicts with main, which has to be solved before the Go can land it. */ conflicts?: true };
/** A choice after a Take back. The next Submit doesn't send that Go again. Its note stays, and so does a Not yet or No that was chosen since. */
export const withoutGo = (c: Choice): Choice => (doesOf(c.choice) === "go" ? { ...c, choice: "" } : c);
/** How long a Go counts that nobody has sent. */
const LASTS = 6 * 3_600_000;
/** The choices that this browser kept, on a page from the time `at`. A Go of long ago has to be chosen again beside what is there now. Its note stays, and so does a Not yet or No. */
export const aged = (kept: Record<number, Choice>, at: string): Record<number, Choice> => Object.fromEntries(Object.entries(kept).map(([n, c]) => [n, doesOf(c.choice) === "go" && !(Date.parse(at) - Date.parse(c.read ?? "") <= LASTS) ? { ...c, card: "old" } : c]));
/** Whether somebody closed one that was waiting for a train or its author, so that the answer from before says nothing any more. */
export const closedSince = (a: Answer, now?: { closed?: boolean }) => "ok" in a && (a.ok === "train" || a.ok === "author") && !!now?.closed;
export type Answer = { number: number } & (No | Done);

type Who = { login: string; __typename?: string } | null;
type List<T> = { totalCount: number; nodes: T[] };
type Status = { context: string; state: string; description: string | null; targetUrl: string | null; createdAt: string; creator: Who };
type Word = Comment & { id: string; createdAt: string; lastEditedAt: string | null };
type Judged = { author: Who; authorAssociation: string; state: string; submittedAt: string; lastEditedAt: string | null; body: string; url: string; commit: { oid: string } | null };
type Pull = Moving & { state: string; baseRefName: string; headRefName: string; body: string | null; tags: List<{ name: string }>; said: List<Word>; judged: List<Judged>; changed: List<{ path: string; changeType: string }> | null; shut?: { nodes: { actor: Who }[] }; released: { nodes: { createdAt: string; label: { name: string } }[] }; newest: { nodes: { commit: { oid: string; status: { mark: Status | null; claude: Status | null } | null; statusCheckRollup: { contexts: { totalCount: number } } | null } }[] } };
type Look = { pulls: Map<number, Pull>; main: string[]; people: Map<string, string>; /** The places on main, such as "us/boston". */ places: string[]; /** The account that has the person's name on GitHub now. */ id: number | null; heads: Awaited<ReturnType<typeof openHeads>> };

const STATUS = "context state description targetUrl createdAt creator { __typename login }", WHO = "{ __typename login }";
const FIELDS = `${MOVING} state baseRefName headRefName body tags: labels(first: 100) { totalCount nodes { name } } changed: files(first: 100) { totalCount nodes { path changeType } }
  shut: timelineItems(last: 1, itemTypes: CLOSED_EVENT) { nodes { ... on ClosedEvent { actor { login } } } }
  ${RELEASED}
  said: comments(last: 100) { totalCount nodes { id body url createdAt updatedAt lastEditedAt authorAssociation author ${WHO} editor ${WHO} } }
  judged: reviews(last: 100) { totalCount nodes { author ${WHO} authorAssociation state submittedAt lastEditedAt body url commit { oid } } }
  newest: commits(last: 1) { nodes { commit { oid status { mark: context(name: "${MARK}") { ${STATUS} } claude: context(name: "claude-review") { ${STATUS} } } statusCheckRollup { contexts(first: 1) { totalCount } } } } }`;

export type Tools = {
  /** Reads from GitHub with the site's own token: GraphQL, and one page of a pull request's files. */
  ask: (query: string) => Promise<unknown>; files: (number: number, page: number) => Promise<{ filename: string; previous_filename?: string }[]>;
  /** One page of the statuses that a commit ever had, 100 at a time and the newest first. */
  marks: (sha: string, page: number) => Promise<{ context: string; state: string; created_at: string; creator: { login: string } | null }[]>;
  /** Writes to GitHub as the person. */
  write: (method: "POST" | "PATCH" | "DELETE", path: string, body: Record<string, unknown>) => Promise<{ ok: boolean; status: number; url?: string }>;
  /** Who is signed in: their name, and the number of their account, which stays the same when somebody else takes the name. */
  me: string; id: number; wait?: (ms: number) => Promise<unknown>; now?: () => number;
};
/** How long a mark waits after the comment before it, so that GitHub's clock can't put them the other way round. */
const SETTLED = 10_000;
/** No Go is marked later than this after its request began, because the server stops each request after five minutes, and what it marked still has to be checked again. Each mark before it makes that earlier by SPARE, the time to take one off again when GitHub is slow. */
export const LATEST = 190_000, SPARE = 11_000;
/** The most pages of statuses that are read for one commit. */
const PAGES = 5;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** What stops a new Go and no train asks about, so that a Go from before would still land. */
const UNASKED: Reason[] = ["spoke", "card", "old", "option", "assigned", "waiting", "look", "down"];
const failed = (status: number): Reason => (status === 401 ? "signin" : [403, 404, 422].includes(status) ? "look" : "down");

/** The decisions in a request, or null when it isn't one that our page sends. */
export function batchOf(body: unknown): Batch | null {
  const b = body as Batch | null, sha = (s: unknown) => typeof s === "string" && /^[0-9a-f]{40}$/.test(s), text = (s: unknown, most: number) => typeof s === "string" && s.length <= most, time = (s: unknown) => text(s, 40) && Number.isFinite(Date.parse(s as string));
  return b && typeof b.dry === "boolean" && (b.dry || time(b.asked)) && Array.isArray(b.decisions) && b.decisions.length > 0 && b.decisions.length <= BATCH && new Set(b.decisions.map((d) => d?.number)).size === b.decisions.length
    && b.decisions.every((d) => Number.isSafeInteger(d?.number) && d.number > 0 && sha(d.sha) && sha(d.head) && time(d.read) && (d.main === "" || sha(d.main)) && text(d.card, 300) && text(d.choice, 200) && text(d.note, 4000)) ? b : null;
}
export function undoOf(body: unknown): Undo | null {
  const u = (body as { undo?: Undo } | null)?.undo;
  return u && Number.isSafeInteger(u.number) && u.number > 0 && typeof u.sha === "string" && /^[0-9a-f]{40}$/.test(u.sha) && (u.what === "back" || u.what === "open") ? u : null;
}
/** What a choice does here, or null for a choice in a card's own words that only a person or an agent can carry out. */
export const doesOf = (choice: string) => (/^(go|not yet|no)(?=:|$)/i.exec(choice.trim())?.[1].toLowerCase() ?? null) as "go" | "not yet" | "no" | null;
/** A Go without a note that this browser kept for a commit that is cleared already, here, by an agent or in another browser, and that needs nobody now. Sent again, it would only set the same mark twice, so the page leaves it out. */
export const doneGo = (c: Choice | undefined, i: Item) => !!c && doesOf(c.choice) === "go" && !c.note.trim() && (c.head ?? c.sha) === i.head && i.state === "train" && i.tab !== "person";
/** The Go of a card, or null when it has more than one, so that somebody has to read which. */
export function goOf(i: Item): string | null { const all = optionsOf(i).filter((o) => doesOf(o) === "go"); return all.length === 1 ? all[0] : null; }
/** What is written for a choice: what its card says beyond the plain word, then the note. */
export const wordsOf = (d: Said) => [doesOf(d.choice) === d.choice.trim().toLowerCase() ? "" : d.choice.trim(), d.note.replace(/\r\n?/g, "\n").trim()].filter(Boolean).join("\n\n");
/** Whole seconds, as GitHub counts them. A clock that runs ahead can't hide what was said since. */
const since = (at: string, now: number) => Math.min(Math.floor(Date.parse(at) / 1000) * 1000, now);
const alike = (a: string, b: string) => a.replace(/\r/g, "").trim() === b.trim();

async function look(numbers: number[], heads: boolean, { ask, me }: Tools): Promise<Look> {
  type Read = { repository: Record<`p${number}`, Pull | null> & { main: { target: { history: { nodes: { oid: string }[] } } } | null; page: { text: string | null } | null; land: { entries: { name: string; object: { entries?: { name: string }[] } | null }[] } | null }; user: { databaseId: number } | null };
  const list = () => openHeads(async (inside: string) => ((await ask(`{ ${PROJECT} { ${inside} } }`)) as { repository: unknown }).repository as never);
  const [{ repository: { main, page, land, ...pulls }, user }, open] = await Promise.all([
    ask(`{ ${PROJECT} { main: ref(qualifiedName: "refs/heads/main") { target { ... on Commit { history(first: 100) { nodes { oid } } } } } page: object(expression: "main:docs/reviewing.md") { ... on Blob { text } } land: object(expression: "main:places") { ... on Tree { entries { name object { ... on Tree { entries { name } } } } } } ${numbers.map((n) => `p${n}: pullRequest(number: ${n}) { number ${FIELDS} }`).join(" ")} } user(login: ${JSON.stringify(me)}) { databaseId } }`) as Promise<Read>,
    heads ? list() : null,
  ]);
  // Pull requests open and close while the list is read, so one that doesn't add up is read again once.
  const again = heads && numbers.some((n) => pulls[`p${n}`] && twinsOf(open, n, pulls[`p${n}`]!.headRefOid) === UNLISTED);
  return { pulls: new Map(numbers.flatMap((n) => { const p = pulls[`p${n}`]; return p ? [[n, p]] : []; })), main: main?.target.history.nodes.map((c) => c.oid) ?? [], people: mergersOf(page?.text ?? ""), places: land?.entries.flatMap((c) => c.object?.entries?.map((p) => `${c.name}/${p.name}`) ?? []) ?? [], id: user?.databaseId ?? null, heads: again ? await list() : open };
}

const commitOf = (p: Pull) => p.newest.nodes[0]?.commit, markOf = (p: Pull) => commitOf(p)?.status?.mark ?? null;

/** This is deliberately not a choice: no batch, saved Go or swipe can remove a label. */
export type Release = { event: string; record: string; decision: Said; approve: boolean; confirmed: boolean };
export type Outcome = { released: boolean | null; blocked?: No | "marked"; approval?: Answer };
export function releaseOf(body: unknown): Release | null {
  const r = (body as { release?: Release } | null)?.release;
  return r && typeof r.approve === "boolean" && typeof r.confirmed === "boolean" && typeof r.event === "string" && !!r.event && r.event.length <= 200
    && typeof r.record === "string" && r.record.length <= 300 && batchOf({ dry: true, decisions: [r.decision] }) && r.decision.sha === r.decision.head
    && doesOf(r.decision.choice) === "go" ? r : null;
}

async function paths(p: Pull, tools: Tools) {
  const all = p.changed;
  if (!all) return null;
  if (all.totalCount === all.nodes.length && all.nodes.every((f) => f.changeType !== "RENAMED" && f.changeType !== "COPIED")) return all.nodes.map((f) => f.path);
  const pages = await Promise.all(Array.from({ length: Math.min(30, Math.ceil(all.totalCount / 100)) }, (_, i) => tools.files(p.number, i + 1))), list = pages.flat();
  return list.length === all.totalCount ? list.flatMap((f) => [f.filename, ...(f.previous_filename ? [f.previous_filename] : [])]) : null;
}

export async function release(r: Release, tools: Tools, canWrite: () => Promise<boolean>): Promise<Outcome> {
  const { decision: d, approve } = r, { number } = d, { me, id, now = Date.now, wait = pause } = tools;
  let released: boolean | null = false;
  const stop = (why: Reason): Outcome => ({ released, blocked: { why } });
  try {
    if (!await canWrite()) return stop("role");
    const first = await look([number], false, tools), initial = first.pulls.get(number);
    if (!initial || initial.headRefOid !== d.head) return stop("moved");
    if (first.id !== id || !first.people.has(me.toLowerCase())) return stop("role");
    const files = await paths(initial, tools);
    const [l, statuses] = await Promise.all([look([number], true, tools), tools.marks(d.sha, 1)]), p = l.pulls.get(number);
    if (!p || p.state !== "OPEN" || p.baseRefName !== "main" || p.headRefOid !== d.head || commitOf(p)?.oid !== d.head) return stop("moved");
    if (!files || !p.author || l.id !== id || !mayClear(l.people, me, p.author.login, files, l.places)) return stop("role");
    const held = heldBy((p.assignees?.nodes ?? []).map((a) => a.login), me, forPlaces(files, l.places), keepersOf(p.said.nodes));
    if (held.length) return { released, blocked: { why: "assigned", who: held.join(", ") } };
    const hold = lastHold(p.holds);
    if (!hold || hold.id !== r.event || (recordOf(hold, p.said.nodes.slice(-30))?.key ?? "") !== r.record || p.tags.totalCount !== p.tags.nodes.length || !p.tags.nodes.some((t) => t.name === "hold")) return stop("moved");
    const status = commitOf(p)?.status;
    if (status === undefined || (status && status.mark === undefined)) return stop("look");
    const latest = statuses.find((s) => s.context === MARK);
    if (markOf(p)?.state === "SUCCESS" || p.commits?.nodes?.[0]?.commit.status?.context?.state === "SUCCESS" || latest?.state === "success") return { released, blocked: "marked" };
    if (twinsOf(l.heads, number, d.sha) || p.said.totalCount !== p.said.nodes.length || now() - Date.parse(d.read) > LASTS || Date.parse(d.read) > now()) return stop("look");
    if (approve) {
      const card = cardOf(p, l.people);
      if (card && card.options.filter((o) => doesOf(o) === "go").length !== 1) return stop("option");
      if (latest && Date.parse(latest.created_at) >= since(d.read, now())) return stop("old");
      const tags = p.tags.nodes.filter((t) => t.name !== "hold");
      const blocked = whyNot(d, { ...p, tags: { nodes: tags, totalCount: tags.length } }, l, files, { me, id, now: now() });
      if (blocked) return { released, blocked };
    } else {
      const blocked = objections(p, me, since(d.read, now()));
      if (blocked) return { released, blocked };
    }
    if (!r.confirmed) return { released };
    // GitHub has no conditional label deletion. Never retry a lost response, or act on a later application.
    released = null;
    const result = await tools.write("DELETE", `issues/${number}/labels/hold`, {});
    if (!result.ok) {
      if (result.status >= 400 && result.status < 500) released = false;
      return stop(failed(result.status));
    }
    // A mark in the same GitHub second as the removal doesn't count.
    if (approve) await wait(SETTLED);
    const after = (await look([number], false, tools)).pulls.get(number);
    const events = after?.holds?.nodes.filter((e) => e?.label?.name === "hold"), off = events?.at(-1);
    if (!after || events?.at(-2)?.id !== r.event || off?.__typename !== "UnlabeledEvent" || !same(off.actor?.login, me) || after.tags.nodes.some((t) => t.name === "hold")) return { released: null };
    released = true;
    if (markOf(after)?.state === "SUCCESS") return stop("still");
    if (!approve) return { released };
    if (!await canWrite()) return stop("role");
    const outcome: Outcome = { released };
    await submit({ dry: false, asked: d.read, decisions: [d] }, tools, (answer) => { outcome.approval = answer; });
    return outcome;
  } catch (e) { console.warn(`/api/decide: release #${number}: ${(e as Error).message}`); return stop("down"); }
}
/** The card that /dev/approvals-queue shows for it, by the same rules, as `address@time`. It reads the last 30 comments, so this does too. */
function cardOf(p: Pull, people: Map<string, string>) {
  const last = p.said.nodes.slice(-30), commit = commitOf(p), raw = { number: p.number, isDraft: p.isDraft, baseRefName: p.baseRefName, headRefOid: p.headRefOid, body: null, commits: { nodes: commit ? [{ commit: { oid: commit.oid, status: commit.status && { context: commit.status.claude } } }] : [] }, comments: { nodes: last } } as RawPull;
  return newestCard(last, [...people.keys()], p.number) ?? claudeCardOf(raw);
}
/** Claude read it all and leaves it to a person. Any other wait means that it is still reading. */
const unsure = (p: Pull) => { const c = commitOf(p)?.status?.claude; return c?.state === "PENDING" && c.description === UNSURE; };

/** Why a decision can't be sent as things are now, or null. The first that fits wins. A Go needs all that a merge train asks for and a web server can know. The train asks the rest. */
export function whyNot(d: Said, p: Pull | undefined, l: Pick<Look, "main" | "people" | "places" | "id" | "heads">, files: string[] | null, { me, id, now }: { me: string; id: number; now: number }): No | null {
  if (l.id !== id) return { why: "signin" };
  if (!p) return { why: "look" };
  if (p.state !== "OPEN") return { why: p.state === "MERGED" ? "merged" : "closed" };
  if (p.baseRefName !== "main") return { why: "look" };
  const does = doesOf(d.choice), card = cardOf(p, l.people);
  if (p.headRefOid !== d.head || commitOf(p)?.oid !== p.headRefOid) return { why: "moved" };
  if ((card ? `${card.url}@${card.at}` : "") !== d.card) return { why: "card" };
  if (!does || (card && !card.options.includes(d.choice))) return { why: "option" };
  // As `npm run decided` has it: a card about an older commit can't carry a Go.
  if (does === "go" && (d.sha !== d.head || (card && card.sha !== d.head))) return { why: "stale" };
  if (!l.people.has(me.toLowerCase())) return { why: "role" };
  // An author has to hear why. Nobody has to write that to themselves.
  if (does !== "go") return d.note.trim() || same(p.author?.login, me) ? null : { why: "note" };
  // What isn't shown could be the label hold, or a person who said no. A take-back has rules of its own, and a mark never counts for one.
  if (!l.main.includes(d.main)) return { why: "old" };
  if (!files || !p.author || [p.tags, p.said, p.judged].some((x) => x.nodes.length !== x.totalCount) || (commitOf(p)?.statusCheckRollup?.contexts.totalCount ?? 0) > 100 || p.body?.startsWith("<!-- take-back ") || p.headRefName.startsWith("take-back/")) return { why: "look" };
  if (!mayClear(l.people, me, p.author.login, files, l.places)) return { why: "role" };
  if (files.some((f) => f.startsWith(".github/"))) return { why: "github" };
  const read = since(d.read, now), stands = standing(p, false, new Date(read), waitsForClaude(files, l.places));
  if (p.isDraft) return { why: "draft" };
  if (p.tags.nodes.some((t) => t.name === "hold")) return { why: "hold" };
  if (REQUIRED.some((name) => stands.checks.find((c) => c.name === name)?.result !== "pass")) return { why: "checks" };
  if (stands.claude === "fail") return { why: "claude" };
  // As in auto-merge.mjs: what Claude doesn't read waits only for a person, and William's own, cleared by himself, doesn't wait for Claude either.
  if (!["pass", "unread"].includes(stands.claude) && !unsure(p) && !(same(p.author.login, me) && same(me, OWNER))) return { why: "waiting" };
  const blocked = objections(p, me, read);
  if (blocked) return blocked;
  const held = heldBy((p.assignees?.nodes ?? []).map((a) => a.login), me, forPlaces(files, l.places), keepersOf(p.said.nodes));
  if (held.length) return { why: "assigned", who: held.join(", ") };
  const twin = twinsOf(l.heads, p.number, d.sha);
  return !twin ? null : twin.startsWith("#") ? { why: "twin", who: twin.split(" ")[0] } : { why: twin === UNLISTED ? "down" : "moved" };
}

function objections(p: Pull, me: string, read: number): No | null {
  if (!p.author || p.judged.nodes.length !== p.judged.totalCount) return { why: "look" };
  // The person's own words are part of the decision. What anybody else said since that page was read may change it.
  // A train leaves aside what somebody without write access says. A person may not know of it yet, so it stops the Go here, and "See it" lets the next one through. So does a mark that takes an earlier Go back. What a bot says never does.
  const others = <T extends { author: Who }>(some: T[]) => some.filter((x) => !same(x.author?.login, me));
  const mark = markOf(p), late = (at: string | null) => at !== null && !(Date.parse(at) < read), speaker = [...others(p.said.nodes).filter((c) => late(c.createdAt) || late(c.lastEditedAt)), ...others(p.judged.nodes).filter((r) => late(r.submittedAt) || late(r.lastEditedAt)), ...others(mark && mark.state !== "SUCCESS" && late(mark.createdAt) ? [{ author: mark.creator }] : [])].find((x) => x.author?.__typename !== "Bot");
  if (speaker) return { why: "spoke", who: speaker.author?.login ?? "somebody" };
  const word = objection({ author: p.author.login, comments: others(p.said.nodes), reviews: others(p.judged.nodes), released: p.released }, { login: me, at: Infinity });
  if (word) return { why: word.endsWith("asked for changes") ? "changes" : "spoke", who: word.split(" ")[0] };
  return null;
}

/** Sends a batch, and calls `tell` once for each decision as soon as it is known what became of it, and `wrote` when a Go is marked, which is only looked at again at the end. Sending the same again writes only what is missing. */
export async function submit(b: Batch, tools: Tools, tell: (a: Answer) => void, wrote: (number: number) => void = () => {}): Promise<void> {
  const { me, wait = pause, now = Date.now } = tools, began = now(), told = new Set<number>(), lasting = new Set<number>(), clash = new Set<number>(), known = new Map<string, Promise<string[] | null>>(), as = { me, id: tools.id, now: began };
  /** `lasting` holds the Goes that this person's own mark from before still lets land, so that none of them is told as refused. */
  const say = (number: number, a: No | Done) => { if (!told.has(number)) { told.add(number); tell({ number, ...("why" in a && UNASKED.includes(a.why) && lasting.has(number) ? { why: "still" } as const : "ok" in a && ["ready", "train"].includes(a.ok) && clash.has(number) ? { ...a, conflicts: true } as const : a) }); } };
  const left = (some: Said[]) => some.filter((d) => !told.has(d.number)), isGo = (d: Said) => doesOf(d.choice) === "go";
  /** Every path that it changes, also the old name of a renamed file, or null when GitHub doesn't list them all. One version's files never change. */
  const files = (p: Pull) => {
    const key = `${p.number}@${p.headRefOid}`;
    if (!known.has(key)) known.set(key, paths(p, tools).catch((e: Error) => { console.warn(`/api/decide: the files of #${p.number}: ${e.message}`); return null; }));
    return known.get(key)!;
  };
  const cleared = async (p: Pull, l: Look) => clearedBy(markOf(p), { number: p.number, author: p.author?.login, files: await files(p) }, l.people, l.places);
  /** Whether a mark is there that a train still takes, so that this Go adds nothing: nobody spoke since, and it is from the same main or a newer one. */
  const stands = async (d: Said, p: Pull, l: Look) => { const c = await cleared(p, l), at = c ? l.main.findIndex((sha) => sha.startsWith(c.read)) : -1; return at >= 0 && at <= l.main.indexOf(d.main) && !objection({ author: p.author!.login, comments: p.said.nodes, reviews: p.judged.nodes, released: p.released }, c!); };
  /** Whether this person's Go from before is still on this commit and a train takes it, whatever stands in the way of a new one. */
  const lands = async (d: Said, p: Pull, l: Look) => { const c = p.headRefOid === d.sha ? await cleared(p, l) : null; return !!c && same(c.login, me) && !objection({ author: p.author?.login, comments: p.said.nodes, reviews: p.judged.nodes, released: p.released }, c); };
  /** Looks at these, and tells those that can't be sent any more. With `heads` from a moment ago it is only a quick look. */
  const see = async (some: Said[], heads?: Look["heads"]) => {
    const all = await look(some.map((d) => d.number), heads === undefined && some.some(isGo), tools), l = heads === undefined ? all : { ...all, heads };
    for (const d of some) {
      const p = l.pulls.get(d.number), no = whyNot(d, p, l, p && isGo(d) ? await files(p) : null, as);
      // A conflict never stops a Go. The train joins what it can, and the page says so of the others.
      if (p?.mergeable === "CONFLICTING") clash.add(d.number); else clash.delete(d.number);
      if (isGo(d) && p) { if (await lands(d, p, l)) lasting.add(d.number); else lasting.delete(d.number); }
      if (no) say(d.number, no);
    }
    return l;
  };
  const marked: Said[] = [];
  let last = 0;
  /** One write a second at most, as GitHub asks. */
  const turn = () => wait(Math.max(0, last + 1000 - now()));
  /** A status of 0 means that no answer came, so nobody knows whether GitHub did it. */
  const write = async (...[method, path, body]: Parameters<Tools["write"]>) => {
    await turn();
    const r = await tools.write(method, path, body).catch(() => ({ ok: false, status: 0, url: undefined }));
    last = now();
    if (!r.ok) console.warn(`/api/decide: ${method} ${path} got ${r.status}`);
    return r;
  };
  /** Writes for one decision, or tells that it failed. */
  const send = async (d: Said, ...what: Parameters<Tools["write"]>) => {
    const r = await write(...what);
    if (!r.ok) say(d.number, { why: failed(r.status) });
    return r.ok ? r : null;
  };
  /** Works on those that are left, one after another. What goes wrong with one leaves the others alone, and all that comes after them. */
  const each = async (some: Said[], work: (d: Said) => Promise<void>) => { for (const d of left(some)) await work(d).catch((e: Error) => { console.warn(`/api/decide: #${d.number}: ${e.message}`); say(d.number, { why: "down" }); }); };
  /** The person's own comment with these words since the newest commit, or a new one. */
  const comment = async (d: Said, p: Pull, body: string) => {
    // A commit can say that it is from tomorrow, and then every one with these words counts.
    const dated = Date.parse(p.commits?.nodes?.[0]?.commit.committedDate ?? ""), from = dated > now() ? 0 : Math.min(dated, Date.parse(d.read)), had = p.said.nodes.find((c) => same(c.author?.login, me) && !c.lastEditedAt && !(Date.parse(c.createdAt) < from) && alike(c.body, body));
    return had ? { url: had.url, fresh: now() - Date.parse(had.createdAt) < SETTLED } : { url: (await send(d, "POST", `issues/${p.number}/comments`, { body }))?.url, fresh: true };
  };
  /** This person's own request for changes with the same words on the newest commit. */
  const asksOf = (d: Said, p: Pull) => p.judged.nodes.find((r) => same(r.author?.login, me) && r.state === "CHANGES_REQUESTED" && !r.lastEditedAt && r.commit?.oid === p.headRefOid && alike(r.body, wordsOf(d)));
  /** What a Go says on one that Claude isn't sure about. */
  const clearing = (d: Said) => `Clearing ${d.sha}: ${wordsOf(d) || `${me} decided it on the approvals queue, ${SITE}/dev/approvals-queue.`}`;
  const down = (some: Said[]) => { for (const d of left(some)) say(d.number, { why: "down" }); };
  const marking = (d: Said, sha: string, state: "success" | "failure" | "pending", description: string) => ["POST", `statuses/${sha}`, { state, context: MARK, target_url: pullUrl(d.number), description }] as const;
  const mark = (d: Said, state: "success" | "failure", description: string) => write(...marking(d, d.sha, state, description));

  try {
    const first = await see(b.decisions);
    // One that is cleared already needs nothing but its note, also when it was this very page a moment ago.
    for (const d of left(b.decisions).filter(isGo)) if (!wordsOf(d) && await stands(d, first.pulls.get(d.number)!, first)) say(d.number, { ok: "train" });
    if (b.dry) {
      // It says which of them are on GitHub already, for a page that lost its connection in the middle.
      for (const d of left(b.decisions)) {
        const p = first.pulls.get(d.number)!, m = markOf(p), does = doesOf(d.choice), url = does === "not yet" && m?.state === "PENDING" && same(m.creator?.login, me) ? same(p.author?.login, me) ? pullUrl(d.number) : asksOf(d, p)?.url : undefined;
        const noted = does === "go" && p.said.nodes.some((c) => same(c.author?.login, me) && (alike(c.body, wordsOf(d)) || alike(c.body, clearing(d))));
        say(d.number, url ? { ok: "author", url } : noted && await stands(d, p, first) ? { ok: "train" } : { ok: "ready" });
      }
      return;
    }

    /** The pull request as it is right before something is written on it, or null when that can't be sent any more. Another tab or device may have just sent the same, and somebody may have pushed. */
    const again = async (d: Said, heads = first.heads) => { await turn(); const l = await see([d], heads); return told.has(d.number) ? null : l.pulls.get(d.number)!; };
    await each(b.decisions.filter((d) => !isGo(d)), async (d) => {
      const p = await again(d), words = wordsOf(d), own = same(p?.author?.login, me);
      if (!p) return;
      if (doesOf(d.choice) === "not yet") {
        // GitHub lets nobody ask themselves for changes, so on one's own it is a comment.
        const asks = asksOf(d, p);
        const { url } = own ? words ? await comment(d, p, words) : { url: pullUrl(d.number) } : asks ?? await send(d, "POST", `pulls/${p.number}/reviews`, { commit_id: p.headRefOid, event: "REQUEST_CHANGES", body: words }) ?? {}, m = markOf(p);
        // The mark keeps this very commit off every train, also a small change of one's own, and tells the queue that it waits for its author. The next commit has none.
        if (url && ((m?.state === "PENDING" && same(m.creator?.login, me)) || await send(d, ...marking(d, p.headRefOid, "pending", laterWords(d.number, me))))) say(d.number, { ok: "author", url });
      } else {
        const { url } = words ? await comment(d, p, words) : { url: pullUrl(d.number) };
        if (url && await again(d) && await send(d, "PATCH", `pulls/${p.number}`, { state: "closed" })) say(d.number, { ok: "closed", url });
      }
    });

    const goes = b.decisions.filter(isGo);
    /** Claude's answer can come between two looks, and an unsure one needs the reason in a comment first. */
    const turned = (d: Said, p: Pull) => unsure(p) && !unsure(first.pulls.get(d.number)!);
    let spoke = false;
    await each(goes, async (d) => {
      const words = wordsOf(d), why = unsure(first.pulls.get(d.number)!), p = why || words ? await again(d) : null;
      if (p && turned(d, p)) say(d.number, { why: "waiting" });
      else if (p) spoke = (await comment(d, p, why ? clearing(d) : words)).fresh || spoke;
    });
    if (!left(goes).length) return;
    // A mark counts only when nobody spoke after it, so our own comments have to be older than it by GitHub's clock.
    if (spoke) await wait(SETTLED);
    const second = await see(left(goes));
    /** What took a Go off, or null: the person's own Take back since they were asked, or somebody else's mark since the page was read. A page that lost its connection offers Take back while this goes on, and that has to win, however the two cross. A later mark hides an earlier one, so this needs them all. */
    const asked = since(b.asked ?? "1970-01-01", began);
    const late = () => now() - began > LATEST - marked.length * SPARE;
    type Marks = Awaited<ReturnType<Tools["marks"]>> | null;
    /** The marks of a commit, the newest first, or null when GitHub doesn't give them. A new one is always on the first page. */
    const marksOn = async (sha: string, pages = 1): Promise<Marks> => {
      const all: NonNullable<Marks> = [];
      try {
        for (let n = 1; n <= pages; n++) {
          // Reading many never takes the time that the last look needs.
          if (n > 1 && late()) return null;
          const some = await tools.marks(sha, n);
          all.push(...some.filter((s) => s.context === MARK));
          if (some.length < 100) return all;
        }
        return pages === 1 ? all : null;
      } catch (e) { console.warn(`/api/decide: the marks of ${sha}: ${(e as Error).message}`); }
      return null;
    };
    const taken = (d: Said, marks: Marks): No | Done | null => {
      if (!marks) return { why: "down" };
      const before = Date.parse(markOf(first.pulls.get(d.number)!)?.createdAt ?? "1970-01-01"), mine = (s: { creator: Who }) => same(s.creator?.login, me);
      const off = marks.find((s) => { const at = Date.parse(s.created_at); return s.state !== "success" && (at > before || at >= (mine(s) ? asked : since(d.read, began))); });
      return !off ? null : mine(off) ? { ok: "back" } : { why: "spoke", who: off.creator?.login ?? "somebody" };
    };
    await each(goes, async (d) => {
      if (late()) return;
      // A train can take a mark at once, and the ones before this took their time, as a long list of marks does. So each is looked at once more right before its own, and the newest marks last of all.
      const old = await marksOn(d.sha, PAGES), p = await again(d, second.heads);
      if (!p) return;
      if (turned(d, p)) return say(d.number, { why: "waiting" });
      if (await stands(d, p, second)) return say(d.number, { ok: "train" });
      const newest = await marksOn(d.sha), marks = old && newest && [...newest, ...old], off = taken(d, marks), m = marks?.[0];
      // This person may have cleared it again after that, somewhere else, so it can land although this Go adds nothing.
      if (m && !(m.state === "success" && same(m.creator?.login, me))) lasting.delete(d.number);
      else if (m && Date.parse(m.created_at) > Date.parse(markOf(p)?.createdAt ?? "1970-01-01")) lasting.add(d.number);
      if (off) return say(d.number, lasting.has(d.number) ? { why: "still" } : off);
      if (late()) return;
      const { ok, status } = await mark(d, "success", clearWords(d.number, me, d.main.slice(0, 12)));
      if (ok || status === 0 || status >= 500) { marked.push(d); if (ok) wrote(d.number); } else say(d.number, { why: failed(status) });
    });
    if (!marked.length) return;
    // Somebody can have said something in the second before the mark, which no train would see. So all is asked once more, and what changed loses its mark.
    let third: Look | null = null;
    const whys = new Map<number, No | Done>();
    try {
      const [l, marks] = await Promise.all([look(marked.map((d) => d.number), true, tools), Promise.all(marked.map((d) => marksOn(d.sha)))]);
      third = l;
      for (const [n, d] of marked.entries()) {
        const p = l.pulls.get(d.number), no = whyNot(d, p, l, p ? await files(p) : null, as);
        if (no?.why === "merged") continue;
        const why = taken(d, marks[n]) ?? no ?? (p?.state === "OPEN" && !same((await cleared(p, l))?.login, me) ? { why: markOf(p) ? "look" : "down" } as const : null);
        if (why) whys.set(d.number, why);
      }
    } catch (e) { third = null; console.warn(`/api/decide: ${(e as Error).message}`); }
    // Each is tried once before any is tried again, so one that GitHub refuses never keeps the others from coming off.
    let rest = marked;
    for (let n = 0; n < 3 && rest.length; n++) {
      if (n) await wait(3000);
      const kept: Said[] = [];
      for (const d of rest) {
        const no = third ? whys.get(d.number) : { why: "down" } as const, newest = third?.pulls.get(d.number), m = newest && markOf(newest);
        if (!no) { say(d.number, { ok: "train" }); continue; }
        // Somebody else's newer mark is theirs to change. Ours has to go, or a train would still take it. After a push it goes too, because a branch can come back to that commit.
        const gone = (newest?.headRefOid === d.sha && !!m && !same(m.creator?.login, me)) || (await mark(d, "failure", offWords(d.number))).ok;
        if (!gone && n < 2) { kept.push(d); continue; }
        if (gone) lasting.delete(d.number);
        say(d.number, gone ? no : { why: "still" });
      }
      rest = kept;
    }
  } catch (e) { console.warn(`/api/decide: ${(e as Error).message}`); } finally {
    for (const d of left(marked)) say(d.number, { why: "still" });
    down(b.decisions);
  }
}
/** As `npm run finish -- 31 --train --not` says it. Any newer mark that isn't a success takes an earlier one off. */
const laterWords = (number: number, login: string) => `#${number} not yet, says ${login}`;
export const offWords = (number: number) => `#${number} isn't cleared for a merge train any more`;

/** Takes a Go back while it waits for a train, or opens again what this person closed. */
export async function undo({ number, sha, what }: Undo, tools: Tools): Promise<Answer> {
  // A Go that couldn't be taken back can still land, and the page has to say so.
  const no = (why: Reason): Answer => ({ number, why: what === "back" && (why === "look" || why === "down") ? "still" : why });
  try {
    const l = await look([number], false, tools), p = l.pulls.get(number);
    if (l.id !== tools.id) return { number, why: "signin" };
    if (!p) return no("look");
    if (p.state === "MERGED") return { number, why: "merged" };
    if (!l.people.has(tools.me.toLowerCase())) return { number, why: "role" };
    // Take back always writes: the Go can be on a commit that is no longer the newest, or on its way still.
    if (what === "open" && p.state === "OPEN") return { number, ok: what };
    if (what === "open" && !same(p.shut?.nodes[0]?.actor?.login, tools.me)) return { number, why: "look" };
    const r = what === "open" ? await tools.write("PATCH", `pulls/${number}`, { state: "open" }) : await tools.write("POST", `statuses/${sha}`, { state: "failure", context: MARK, target_url: pullUrl(number), description: offWords(number) });
    return r.ok ? { number, ok: what } : no(failed(r.status));
  } catch (e) { console.warn(`/api/decide: ${(e as Error).message}`); return no("down"); }
}
