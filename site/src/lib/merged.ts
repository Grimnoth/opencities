import { REPO, SITE } from "./brand.ts";
import { graph } from "./github.ts";
import { helpersIn } from "./helpers.ts";
import type { Changed } from "./pull.ts";

/** A merged pull request, with what the site shows of it. `files` are the ones its certificate needs, with a + before each new one. */
export type Pull = { number: number; title: string; merged_at: string; user: { login: string; type: string }; files: string[]; /** The AI models that signed its commits. Missing until GitHub has said. */ ai?: string[] };
/** The list as it was when the site was built, beside the maps. `scripts/merged.mjs` writes it. */
export const SAVED = "merged.json";
/** Asks GitHub a question in GraphQL, which answers for many pull requests at once. */
type Ask = (query: string) => Promise<unknown>;

const isPull = (p: Partial<Pull> | null): p is Pull => Number.isInteger(p?.number) && typeof p?.title === "string" && typeof p.merged_at === "string" && p.user?.type === "User" && typeof p.user.login === "string" && Array.isArray(p.files) && p.files.every((f) => typeof f === "string");
/** Only a list with something in it, where every line can be read, is good enough to keep. */
export const isGood = (list: unknown): list is Pull[] => Array.isArray(list) && list.length > 0 && list.every(isPull);

/** Only the files that a certificate is made from: new places and contributed work, and one more for each place and for the rest of the project. */
export function keep(files: Changed[]): string[] {
  const seen = new Set<string>();
  return files.filter((f) => {
    if (f.status === "removed") return false;
    const folder = f.filename.match(/^places\/[^/]+\/[^/]+\//)?.[0] ?? (f.filename.startsWith("places/") ? "places/" : ""), first = !seen.has(folder);
    seen.add(folder);
    return first || /^places\/[^/]+\/[^/]+\/(place|(buildings|models|bridges|businesses)\/[^/]+)\.json$/.test(f.filename);
  }).map((f) => (f.status === "added" ? "+" : "") + f.filename);
}
export const filesOf = (kept: string[]): Changed[] => kept.map((f) => (f[0] === "+" ? { filename: f.slice(1), status: "added" } : { filename: f, status: "modified" }));

type Commit = { message: string; parents: { totalCount: number }; author: { user: { login: string } | null } | null };
type Files = { pageInfo: { hasNextPage: boolean; endCursor: string }; nodes: { path: string; changeType: string }[] };
type Node = { number: number; title: string; mergedAt: string; author: { __typename: string; login: string } | null };
const [owner, name] = REPO.split("/").slice(3), FILES = "{pageInfo{hasNextPage endCursor} nodes{path changeType}}", after = (cursor?: string) => (cursor ? `,after:"${cursor}"` : "");
const STATUS: Record<string, string> = { ADDED: "added", DELETED: "removed" }, changed = (f: Files | null): Changed[] => (f?.nodes ?? []).map((n) => ({ filename: n.path, status: STATUS[n.changeType] ?? "modified" }));

/** Every merged pull request, newest first. It fails when GitHub refuses any page, so nobody takes half a list for the whole one. Files that `known` already has aren't asked for again, because a merged pull request never changes, and they are what takes GitHub long. */
export async function readMerged(ask: Ask, known: Pull[] = []): Promise<Pull[]> {
  const kept = new Map(known.map((p) => [p.number, p.files])), found: (Node & { author: { login: string } })[] = [];
  for (let page = 0, cursor: string | undefined; page < 200; page++) {
    const { repository: { pullRequests: list } } = await ask(`{repository(owner:"${owner}",name:"${name}"){pullRequests(states:MERGED,first:100,orderBy:{field:CREATED_AT,direction:DESC}${after(cursor)}){pageInfo{hasNextPage endCursor} nodes{number title mergedAt author{__typename login}}}}}`) as { repository: { pullRequests: { pageInfo: Files["pageInfo"]; nodes: Node[] } } };
    for (const n of list.nodes) if (n.author?.__typename === "User") found.push({ ...n, author: n.author });
    if (!list.pageInfo.hasNextPage) break;
    cursor = list.pageInfo.endCursor;
  }
  const missing = found.map((n) => n.number).filter((n) => !kept.has(n));
  for (let at = 0; at < missing.length; at += 25) {
    const some = missing.slice(at, at + 25), { repository } = await ask(`{repository(owner:"${owner}",name:"${name}"){${some.map((n) => `p${n}:pullRequest(number:${n}){files(first:100)${FILES}}`).join(" ")}}}`) as { repository: Record<string, { files: Files | null }> };
    for (const number of some) {
      const first = repository[`p${number}`].files, files = changed(first);
      for (let more = first, i = 0; more?.pageInfo.hasNextPage && i < 30; i++) {
        more = (await ask(`{repository(owner:"${owner}",name:"${name}"){pullRequest(number:${number}){files(first:100${after(more.pageInfo.endCursor)})${FILES}}}}`) as { repository: { pullRequest: { files: Files } } }).repository.pullRequest.files;
        files.push(...changed(more));
      }
      kept.set(number, keep(files));
    }
  }
  return found.map((n) => ({ number: n.number, title: n.title, merged_at: n.mergedAt, user: { login: n.author.login, type: "User" }, files: kept.get(n.number)! })).sort((a, b) => b.merged_at.localeCompare(a.merged_at));
}

/** The accounts that AI tools commit with. */
const TOOLS = new Set(["claude", "codex", "copilot", "copilot-swe-agent", "devin-ai-integration"]);
type Signed = { headRefName?: string; body?: string; commits: { pageInfo?: { hasNextPage: boolean; endCursor: string }; nodes: { commit: Commit }[] } };
/** Adds the AI models that signed each pull request, asking only about new ones. Only what the contributor made counts: a merge, or a commit that a reviewer added, says nothing about who built it. They are an extra: if GitHub refuses, the list stays as it is, and the next version of the site asks again. */
export async function readHelpers(ask: Ask, pulls: Pull[]): Promise<Pull[]> {
  const found = new Map<number, string[]>(), missing = pulls.filter((p) => !p.ai);
  const read = async (some: { number: number; cursor?: string }[]) => ((await ask(`{repository(owner:"${owner}",name:"${name}"){${some.map(({ number: n, cursor }) => `p${n}:pullRequest(number:${n}){headRefName body commits(first:100${after(cursor)}){pageInfo{hasNextPage endCursor} nodes{commit{message parents{totalCount} author{user{login}}}}}}`).join(" ")}}}`)) as { repository: Record<string, Signed> }).repository;
  try {
    for (let at = 0; at < missing.length; at += 25) {
      const some = missing.slice(at, at + 25), first = await read(some.map(({ number }) => ({ number })));
      for (const { number, user } of some) {
        const { headRefName, body, commits } = first[`p${number}`], all = [...commits.nodes];
        for (let page = commits.pageInfo; page?.hasNextPage; ) { const next = (await read([{ number, cursor: page.endCursor }]))[`p${number}`].commits; all.push(...next.nodes); page = next.pageInfo; }
        const own = all.map((c) => c.commit).filter((c) => { const who = c.author?.user?.login.toLowerCase().replace("[bot]", ""); return c.parents.totalCount < 2 && (!who || who === user.login.toLowerCase() || TOOLS.has(who)); });
        found.set(number, helpersIn(own.map((c) => c.message), headRefName, body));
      }
    }
  } catch { /* What was found so far still counts. */ }
  return pulls.map((p) => (found.has(p.number) ? { ...p, ai: found.get(p.number) } : p));
}

/** The list to save with a new version of the site. opencities.dev asks GitHub, and takes the list of the version that is live when GitHub refuses. Tests, previews and forks take that one first, so they ask GitHub for nothing. Null when neither has a good one. */
export async function listToSave({ own, ask = graph, get = fetch, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), say = console.log }: { own: boolean; ask?: Ask; get?: typeof fetch; wait?: (ms: number) => Promise<void>; say?: (words: string) => void }): Promise<Pull[] | null> {
  const fromSite = async () => { const r = await get(`${SITE}/places/${SAVED}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) }), list: unknown = r.ok ? await r.json() : null; if (!isGood(list)) throw new Error(`the live site has no good list (${r.status})`); return list; };
  const fromGitHub = async () => { const known = await fromSite().catch((): Pull[] => []), list = await readMerged(ask, known); if (!isGood(list)) throw new Error("GitHub sent an empty list"); const ai = new Map(known.map((p) => [p.number, p.ai])); return readHelpers(ask, list.map((p) => (ai.get(p.number) ? { ...p, ai: ai.get(p.number) } : p))); };
  const ways = own ? [fromGitHub, fromSite, fromGitHub] : [fromSite, fromGitHub];
  for (const [i, way] of ways.entries()) {
    // Asking GitHub again at once only makes a refusal last longer.
    if (i && way === fromGitHub && own) await wait(60_000);
    try { return await way(); } catch (e) { say(`No list of merged pull requests this way: ${(e as Error).message}`); }
  }
  return null;
}
