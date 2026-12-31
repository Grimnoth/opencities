import { REPO } from "./brand.ts";
import type { Listed } from "./brand.ts";
import type { Item } from "./decisions.ts";
import { conflicts, type Merged, PROJECT, type QueuePull } from "./queue.ts";
import { titled } from "./titled.ts";

// The merge trains of /dev/merge-queue: the one that runs now in each lane, those before it, and what each one says about the pull requests that it left behind. Everything comes from the runs of the workflows on GitHub.
// It shows only what GitHub shows anyone: numbers, titles, public usernames, the results of checks, and the notices that the trains write themselves. docs/reviewing.md explains trains under "Merge trains".

/** Changes of places only, and everything else. A train from before there were lanes has none, and carries both. */
export const LANES = ["fast", "slow"] as const;
export type Lane = (typeof LANES)[number];
export const PARTS = ["places", "tests", "build"] as const;
export type Part = { name: (typeof PARTS)[number]; /** `off` is one that was stopped, usually because another failed. */ state: "waits" | "runs" | "pass" | "fail" | "off"; from: string | null; to: string | null; url: string };
/** What a train says about one that it left behind. `later` ones come with a later train by themselves. */
export type Said = { number: number; why: string };
export type Train = { id: string; lane: Lane | null; state: "choosing" | "waits" | "checks" | "lands" | "done"; from: string; to: string | null; url: string; parts: Part[]; cars: number[]; landed: number[]; notes: string[]; out: Said[]; later: Said[] };
/** The newest word of a train about a pull request, and when it was said. */
export type Word = { why: string; later: boolean; lane: Lane | null; /** When that job began. An approval since then answers it, also when the job was still busy with the older one. */ at: string; /** When it said so. */ said: string };
export type Trains = {
  at: string; now: Train[]; /** Finished ones, the newest first. */ recent: Train[]; /** Whether there are two lanes yet. */ lanes: boolean; words: Record<number, Word>;
  /** The titles and authors of every pull request named here. */ pulls: Record<number, { title: string; author: string | null }>;
  /** What came into main without a train since the oldest train here, by the minute. A push without a pull request has a title and its commit. */
  hand: { at: string; pulls: number[]; pushed: { title: string; sha: string }[] }[];
  /** What each lane says when no train runs, in the words of its last one. */ says: { lane: Lane | null; note: string }[];
};

type Nodes<T> = { nodes: (T | null)[] | null } | null;
type Check = { name: string; status: string; conclusion: string | null; startedAt: string | null; completedAt: string | null; permalink: string; annotations: Nodes<{ title: string | null; message: string }> };
type Run = { createdAt: string; url: string; checkSuite: { id: string; status: string; conclusion: string | null; checkRuns: { totalCount: number } | null } | null };
type Runs = { runs: { nodes: Run[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } } | null;
type Commit = { oid: string; committedDate: string; messageHeadline: string; parents: { nodes: { oid: string }[] }; associatedPullRequests: { totalCount: number } | null };
export type Car = { number: number; title: string; state: string; mergedAt: string | null; author: { login: string } | null; files: { totalCount: number; nodes: { path: string }[] | null } | null };
/** A run with its checks. */
export type Read = Run & { file: File; checks: Check[] };

/** The workflows that run trains. The last one ran them for both lanes until there were two. */
const FILES = { "fast-lane": "fast", "slow-lane": "slow", "auto-merge": null } as const;
type File = keyof typeof FILES;
const list = <T>(n: Nodes<T> | undefined): T[] => (n?.nodes ?? []).filter((x): x is T => !!x);
/** The name of a job without the workflow that called it, as in "train / compose". */
const jobOf = (c: Pick<Check, "name">) => c.name.slice(c.name.startsWith("train / ") ? 8 : 0);
const carsOf = (checks: Pick<Check, "name">[]) => [...new Set(checks.flatMap((c) => (/^(?:places|tests|build) of /.test(jobOf(c)) ? [...jobOf(c).matchAll(/#(\d+)@[0-9a-f]{7,40}\b/g)].map((m) => +m[1]) : [])))].sort((a, b) => a - b);

const text = (value: unknown, most: number) => (typeof value === "string" ? [...value.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim()].slice(0, most).join("") : "");
type Notice = { lane: Lane | null; notes: string[]; out: Said[]; later: Said[] };
/** What a job of a train says for this page: one line of JSON in a notice called "Merge train". Null when it says nothing that can be read. Its words are only ever shown as plain text. */
export function noticeOf(check: Pick<Check, "annotations">): Notice | null {
  const said = list(check.annotations).find((a) => a.title === "Merge train")?.message;
  if (!said) return null;
  try {
    const n = JSON.parse(said), few = (some: unknown) => (Array.isArray(some) ? some : []).slice(0, 100).flatMap((x) => (Number.isSafeInteger(x?.number) && x.number > 0 && text(x.why, 300) ? [{ number: x.number as number, why: text(x.why, 300) }] : []));
    return n?.v !== 1 ? null : { lane: LANES.find((l) => l === n.lane) ?? null, notes: (Array.isArray(n.notes) ? n.notes : []).slice(-5).map((x: unknown) => text(x, 300)).filter(Boolean), out: few(n.out), later: few(n.later) };
  } catch { return null; }
}

const STATE: Record<string, Part["state"]> = { SUCCESS: "pass", CANCELLED: "off", SKIPPED: "off", STALE: "off", NEUTRAL: "off" };
const partOf = (name: Part["name"], c: Check): Part => ({ name, url: c.permalink, from: c.status === "COMPLETED" || c.status === "IN_PROGRESS" ? c.startedAt : null, to: c.completedAt, state: c.status === "COMPLETED" ? STATE[c.conclusion ?? ""] ?? "fail" : c.status === "IN_PROGRESS" ? "runs" : "waits" });
/** GitHub writes down a merge up to this long after the push that made it. */
const LATE = 120_000;
/** One run as a train, or null when it never began one. `cars` are the pull requests of all trains as they are now. */
export function trainOf(r: Read, cars: Map<number, Car>): Train | null {
  const job = (name: string) => r.checks.find((c) => jobOf(c) === name), compose = job("compose"), land = job("land"), numbers = carsOf(r.checks), over = r.checkSuite?.status === "COMPLETED";
  if (!compose || compose.status !== "COMPLETED" ? over || compose?.status !== "IN_PROGRESS" : !numbers.length) return null;
  const parts = PARTS.flatMap((name) => { const c = r.checks.find((x) => jobOf(x).startsWith(`${name} of `)); return c ? [partOf(name, c)] : []; });
  const said = [compose, land].flatMap((c) => (c && noticeOf(c)) ?? []), from = compose!.startedAt ?? r.createdAt, ends = r.checks.flatMap((c) => (c.completedAt && c.conclusion !== "SKIPPED" ? [c.completedAt] : [])).sort(), to = over ? ends.at(-1) ?? null : null;
  // Only its last job puts anything on main. What somebody merged by hand while the train ran isn't its doing.
  const lands = land?.startedAt && (land.status !== "COMPLETED" || land.conclusion === "SUCCESS") ? land : null, landed = numbers.filter((n) => { const at = cars.get(n)?.mergedAt; return !!lands && !!at && at >= lands.startedAt! && (!lands.completedAt || Date.parse(at) <= Date.parse(lands.completedAt) + LATE); });
  const done = over || (!!land && land.status === "COMPLETED") || parts.some((p) => p.state === "fail");
  return {
    id: r.checkSuite!.id, lane: FILES[r.file], from, to: to ?? (done ? ends.at(-1) ?? null : null), url: r.url, parts, cars: numbers, landed, notes: said.flatMap((n) => n.notes), out: said.flatMap((n) => n.out), later: said.flatMap((n) => n.later),
    state: !numbers.length ? "choosing" : done ? "done" : parts.some((p) => p.state === "runs") ? "checks" : parts.every((p) => p.state === "pass") ? "lands" : "waits",
  };
}

/** How many finished trains are shown. */
const RECENT = 8;
/** What came by hand is shown for a day, because eight trains can be over within an hour. */
const DAY = 24 * 3_600_000;
/** What happened to main without a train, by the minute, from the merges and from what was pushed straight to it. Of the trains before `since` nobody knows here who rode on them, so then only what nobody had cleared for a train counts. */
function handOf(since: string, day: string, trains: Train[], merged: Merged[], history: Commit[], places: Listed[]): Trains["hand"] {
  const rode = new Set(trains.flatMap((t) => t.landed)), minutes = new Map<string, Trains["hand"][number]>(), at = (time: string) => { const key = new Date(time).toISOString().slice(0, 16); return minutes.get(key) ?? minutes.set(key, { at: `${key}:00Z`, pulls: [], pushed: [] }).get(key)!; };
  for (const m of merged) if (m.at >= day && (m.at >= since ? !rode.has(m.number) : m.how === "hand")) at(m.at).pulls.push(m.number);
  // Only the first parents were ever main itself. The others came in with a merge.
  const known = new Map(history.map((c) => [c.oid, c]));
  for (let c = history[0] as Commit | undefined; c; c = known.get(c.parents.nodes[0]?.oid)) if (Date.parse(c.committedDate) >= Date.parse(day) && !c.associatedPullRequests?.totalCount && !/^Merge pull request #/.test(c.messageHeadline)) at(c.committedDate).pushed.push({ title: titled(c.messageHeadline, [], places), sha: c.oid });
  return [...minutes.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, RECENT);
}
/** Everything the page shows, from GitHub's answers. */
export function shapeTrains(reads: Read[], cars: Car[], merged: Merged[], history: Commit[], at: string, places: Listed[] = []): Trains {
  const known = new Map(cars.map((c) => [c.number, c])), trains = reads.flatMap((r) => trainOf(r, known) ?? []).sort((a, b) => b.from.localeCompare(a.from)), now: Train[] = [];
  for (const t of trains) if (t.state !== "done" && !now.some((x) => x.lane === t.lane)) now.push(t);
  const recent = trains.filter((t) => t.state === "done").slice(0, RECENT), words: Trains["words"] = {}, says = new Map<Lane | null, { note: string; at: string }>();
  // Also runs that took nobody along say why, and only the newest word about each one counts.
  const notices = reads.flatMap((r) => r.checks.flatMap((c) => { const n = /^(?:compose|land)$/.test(jobOf(c)) && c.completedAt ? noticeOf(c) : null; return n ? [{ ...n, lane: n.lane ?? FILES[r.file], at: c.startedAt ?? c.completedAt!, said: c.completedAt! }] : []; })).sort((a, b) => a.said.localeCompare(b.said));
  for (const n of notices) {
    for (const [some, later] of [[n.later, true], [n.out, false]] as const) for (const s of some) words[s.number] = { why: s.why, later, lane: n.lane, at: n.at, said: n.said };
    if (n.notes.length) says.set(n.lane, { note: n.notes.at(-1)!, at: n.said });
  }
  // One that rides now, or rode since, has left that reason behind.
  for (const t of trains) for (const n of t.cars) if (words[n] && words[n].said < t.from) delete words[n];
  const pulls: Trains["pulls"] = Object.fromEntries(merged.map((m) => [m.number, { title: m.title, author: m.author }]));
  for (const c of cars) { const paths = (c.files?.nodes ?? []).map((f) => f.path), ids = [...new Set(paths.flatMap((p) => /^places\/([a-z]{2}\/[a-z0-9-]+)\//.exec(p)?.[1] ?? []))]; pulls[c.number] = { title: titled(c.title, ids, places, (c.files?.totalCount ?? 0) <= paths.length), author: c.author?.login ?? null }; }
  const oldest = recent.at(-1)?.from ?? now.at(-1)?.from ?? at, hand = handOf(oldest, new Date(Date.parse(at) - DAY).toISOString(), trains, merged, history, places), shown = new Set([...now, ...recent].flatMap((t) => t.cars).concat(hand.flatMap((h) => h.pulls)));
  return { at, now, recent, lanes: reads.some((r) => FILES[r.file]), words, pulls: Object.fromEntries(Object.entries(pulls).filter(([n]) => shown.has(+n))), hand, says: [...says].map(([lane, s]) => ({ lane, note: s.note })) };
}

const [owner, name] = REPO.split("/").slice(3);
const RUNS = "createdAt url checkSuite { id status conclusion checkRuns { totalCount } }";
/** The question for the newest runs of some workflows, each from where the last page ended. */
export const runsFor = (some: [File, string | null][]) => `{ ${some.map(([file, after]) => `${file.replace("-", "_")}: resource(url: "${REPO}/actions/workflows/${file}.yml") { ... on Workflow { runs(first: 100${after ? `, after: ${JSON.stringify(after)}` : ""}) { nodes { ${RUNS} } pageInfo { hasNextPage endCursor } } } }`).join(" ")} }`;
/** Which of the workflows main has, and its newest commits, for what was pushed straight to it. */
export const historyFor = () => `{ ${PROJECT} { ${(Object.keys(FILES) as File[]).map((f) => `${f.replace("-", "_")}: object(expression: "main:.github/workflows/${f}.yml") { __typename }`).join(" ")}
  defaultBranchRef { target { ... on Commit { history(first: 100) { nodes { oid committedDate messageHeadline parents(first: 1) { nodes { oid } } associatedPullRequests(first: 1) { totalCount } } } } } } } }`;
export const checksFor = (ids: string[]) => `{ nodes(ids: ${JSON.stringify(ids)}) { ... on CheckSuite { id checkRuns(first: 20) { nodes { name status conclusion startedAt completedAt permalink annotations(first: 5) { nodes { title message } } } } } } }`;
export const carsFor = (numbers: number[]) => `{ repository(owner: "${owner}", name: "${name}") { ${numbers.map((n) => `p${n}: pullRequest(number: ${n}) { number title state mergedAt author { login } files(first: 20) { totalCount nodes { path } } }`).join(" ")} } }`;

const PAGES = 3, TOGETHER = 10;
/** Whether a finished run had a train: its three checks come on top of the jobs that every run has. */
const had = (r: Run, file: File) => (r.checkSuite?.checkRuns?.totalCount ?? 0) > (FILES[file] ? 4 : 5);
/**
 * Asks GitHub for the trains: which workflows there are, up to three pages of their runs, the checks of those that count, ten at a time, and the pull requests that rode on them. About 6 questions, and at most 10.
 * A run starts whenever anything happens on GitHub, and nearly all of them stop at once, so only the running ones, the newest finished ones and those with a train are read in full. It fails when GitHub refuses any question.
 */
export async function readTrains(ask: (query: string) => Promise<unknown>, merged: Merged[], places: Listed[] = [], now = new Date()): Promise<Trains> {
  const { repository: r } = await ask(historyFor()) as { repository: Record<string, unknown> & { defaultBranchRef: { target: { history: { nodes: Commit[] } } } | null } };
  let next = (Object.keys(FILES) as File[]).filter((f) => r[f.replace("-", "_")]).map((f): [File, string | null] => [f, null]);
  const found: (Run & { file: File })[] = [], trains = () => found.filter((x) => had(x, x.file)).length;
  for (let page = 0; page < PAGES && next.length && trains() <= RECENT; page++) {
    const answer = await ask(runsFor(next)) as Record<string, Runs>, more: typeof next = [];
    for (const [file] of next) {
      const runs = answer[file.replace("-", "_")]?.runs;
      found.push(...(runs?.nodes ?? []).filter((x) => x.checkSuite).map((x) => ({ ...x, file })));
      if (runs?.pageInfo.hasNextPage) more.push([file, runs.pageInfo.endCursor]);
    }
    next = more;
  }
  found.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = found.filter((x) => x.checkSuite!.status !== "COMPLETED" && x.checkSuite!.checkRuns?.totalCount).slice(0, 6), rode = found.filter((x) => x.checkSuite!.status === "COMPLETED" && had(x, x.file)).slice(0, RECENT + 1);
  const spoke = (Object.keys(FILES) as File[]).flatMap((f) => found.filter((x) => x.file === f && x.checkSuite!.conclusion === "SUCCESS").slice(0, 2)), wanted = [...new Map([...open, ...rode, ...spoke].map((x) => [x.checkSuite!.id, x])).values()];
  const parts = Array.from({ length: Math.ceil(wanted.length / TOGETHER) }, (_, i) => wanted.slice(i * TOGETHER, (i + 1) * TOGETHER));
  const answers = await Promise.all(parts.map((some) => ask(checksFor(some.map((x) => x.checkSuite!.id))))) as { nodes: ({ id: string; checkRuns: Nodes<Check> } | null)[] }[], checks = new Map(answers.flatMap((a) => a.nodes).flatMap((s) => (s ? [[s.id, list(s.checkRuns)] as const] : [])));
  const reads = wanted.map((x): Read => ({ ...x, checks: checks.get(x.checkSuite!.id) ?? [] })), numbers = [...new Set(reads.flatMap((x) => carsOf(x.checks)))];
  const cars = numbers.length ? Object.values((await ask(carsFor(numbers)) as { repository: Record<string, Car | null> }).repository).filter((c): c is Car => !!c) : [];
  return shapeTrains(reads, cars, merged, r.defaultBranchRef?.target.history.nodes ?? [], now.toISOString(), places);
}

/** Where an approved pull request stands with the trains, for the lists under each lane. */
export type Place = { lane: Lane; part: "rides" | "next" | "again" | "conflicts" | "out"; /** What a train said, or null when none did. */ word: Word | null; /** The file that main changed after the approval. */ file?: string };
const CHANGED = /^main has changed (.+) since someone read it$/;
/** Null for one that nobody approved. A train's word counts only when it came after the approval, because approving again answers it. */
export function placeOf(p: Pick<QueuePull, "number" | "state" | "why" | "reach" | "cleared">, t: Trains | null): Place | null {
  if (!p.cleared) return null;
  const said = t?.words[p.number], word = said && said.at > p.cleared.at ? said : null, lane = word?.lane ?? (p.reach === "places" ? "fast" : "slow"), file = word && !word.later ? CHANGED.exec(word.why)?.[1] : undefined;
  if (t?.now.some((x) => x.cars.includes(p.number))) return { lane, part: "rides", word: null };
  if (p.state !== "train" || p.reach === "github") return { lane, part: "out", word };
  if (file) return { lane, part: "again", word, file };
  if (conflicts(p) || word?.why === "it doesn't join main cleanly") return { lane, part: "conflicts", word };
  // One that clashed only with the others goes with the next train.
  return { lane, part: word && !word.later && !CLASH.test(word.why) ? "out" : "next", word };
}
/** One whose approval no longer counts, because main has changed one of its files, asks a person again at once. A new approval answers that, and says that its reader saw main as the page has it. So it asks only once the page's own list, read at `listed`, is newer than what the train said: with an older main the new approval would count for nothing. */
export function againTab<I extends Item>(i: I, trains: Trains | null, listed: string): I {
  const place = i.state === "train" ? placeOf(i, trains) : null;
  // One that rides now, or that a train said comes later, needs nobody, however long ago it was approved.
  if (i.tab === "person" && i.ask?.k === "slow" && (place?.part === "rides" || (place?.part === "next" && place.word?.later))) return { ...i, tab: "auto", ask: null };
  return place?.part === "again" && listed >= place.word!.said ? { ...i, tab: "person", section: "again", ask: { k: "changed", file: place.file! } } : i;
}
/** What trains say about every one that they had no turn for, also those that were in no failed train. So the page says it only for one that was. */
export const GROUP = /^(?:it goes in a train of its own group, because one of them failed|a train that failed is tried again in parts first)$/;
export const CLASH = /^it doesn't join main and the others cleanly$/;
/** What a finished train says about one of its own that didn't land, or null. */
export const missed = (t: Train, n: number) => t.out.find((s) => s.number === n)?.why ?? t.later.find((s) => s.number === n)?.why ?? null;

/** The middle half of how many minutes something took on the trains before, for the bar beside it. Null with fewer than three. */
export function usual(all: number[]): [number, number] | null {
  if (all.length < 3) return null;
  const s = [...all].sort((a, b) => a - b), at = (q: number) => Math.max(1, Math.round(s[Math.round((s.length - 1) * q)]));
  return [at(0.25), at(0.75)];
}
export const minutes = (from: string | null, to: string | null, now: string) => (from ? Math.max(0, (Date.parse(to ?? now) - Date.parse(from)) / 60_000) : 0);
/** How long the trains before took in a lane: as a whole, and for each check that passed. Both lanes count together while one has too few of its own. */
export function usually(t: Pick<Trains, "recent">, lane: Lane | null, part?: Part["name"]) {
  const took = (some: Train[]) => (part ? some.flatMap((x) => x.parts.filter((p) => p.name === part && p.state === "pass")) : some.filter((x) => x.landed.length)).map((x) => minutes(x.from, x.to, x.to ?? ""));
  return usual(took(t.recent.filter((x) => x.lane === lane))) ?? usual(took(t.recent));
}
