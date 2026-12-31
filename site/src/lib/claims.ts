import { countryNames, withoutCountry } from "./countries.ts";
import { filesFor } from "./queue.ts";

/** A place that someone is building now, from an open issue or pull request on GitHub. */
export type Claim = { name: string; user: string; url: string; /** With its country, only for finding it. */ full: string };
/** What GitHub lists as an open issue. A pull request is one too, with `pull_request`. */
export type Open = { number: number; body: string | null; html_url: string; created_at: string; updated_at: string; pull_request?: unknown; user: { login: string; type: string } | null };

/** A claim without a pull request lapses after a week, as the form for claiming says. */
const WEEK = 7 * 86_400_000;
const first = (name: string) => name.split(",")[0].trim().toLowerCase();

/** The place in a claim made with the form. People type it, so only a short plain name is shown on the site. */
export function placeClaimed(body: string | null): string | null {
  const said = (title: string) => body?.replaceAll("\r", "").split(`### ${title}\n`)[1]?.split("\n### ")[0].trim();
  // Claims from before December 27, 2026 were asked for the country too.
  const name = (said("Place, with its state or province") ?? said("Place and country"))?.replace(/\s+/g, " ");
  return name && said("Who will build it?") === "I am building it now" && /^[\p{L}\p{M}][\p{L}\p{M}\p{N} ,.'’()-]{1,59}$/u.test(name) ? name : null;
}

/** What is being built now, without countries. `added` tells which places a pull request adds, such as `us/san-diego`. */
export function claimsFrom(open: Open[], added: Record<number, string[]>, now: number): Claim[] {
  const people = open.filter((o) => o.user?.type === "User");
  const pulls = people.flatMap((o) => (added[o.number] ?? []).map((id) => { const [code, place] = id.split("/"), name = place.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "); return { name, user: o.user!.login, url: o.html_url, full: [name, ...countryNames(code)].join(", ") }; }));
  const seen = new Set(pulls.map((p) => first(p.name)));
  // The oldest claim to a place counts.
  const issues = people.filter((o) => !o.pull_request && now - Date.parse(o.created_at) < WEEK).sort((a, b) => a.created_at.localeCompare(b.created_at)).flatMap((o) => {
    const name = placeClaimed(o.body);
    if (!name || seen.has(first(name))) return [];
    seen.add(first(name));
    return [{ name: withoutCountry(name), user: o.user!.login, url: o.html_url, full: name }];
  });
  return [...pulls, ...issues];
}

type Files = { nodes: { path: string; changeType: string }[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };

/** Reads the open issues, and then which places the open pull requests add. `question` asks GitHub in GraphQL for the names of their files, 50 pull requests at a time.
 *  One question for each pull request was too many at once, so GitHub refused some of them, and every answer held the whole change. */
export async function readClaims(ask: <T>(path: string) => Promise<T>, question: (query: string) => Promise<unknown>, now: number): Promise<Claim[]> {
  const seen = new Map<number, Open>();
  for (let page = 1; page <= 20; page++) {
    const some = await ask<Open[]>(`issues?state=open&per_page=100&page=${page}`);
    for (const o of some) if (!seen.has(o.number)) seen.set(o.number, o);
    if (some.length < 100) break;
  }
  const open = [...seen.values()], added: Record<number, string[]> = {};
  let left: { number: number; files: { pageInfo: Files["pageInfo"] } | null }[] = open.filter((o) => o.pull_request && o.user?.type === "User").map((o) => ({ number: o.number, files: null }));
  // GitHub lists at most 3,000 files of a pull request, a hundred at a time.
  for (let page = 1; page <= 30 && left.length; page++) {
    const groups = Array.from({ length: Math.ceil(left.length / 50) }, (_, i) => left.slice(i * 50, i * 50 + 50));
    const answers = await Promise.all(groups.map(async (some) => (await question(filesFor(some)) as { repository: Record<string, { files: Files | null } | null> }).repository));
    const found = left.map((p, i) => ({ number: p.number, files: answers[Math.floor(i / 50)][`p${p.number}`]?.files ?? null }));
    for (const { number, files } of found) for (const f of files?.nodes ?? []) {
      const id = f.changeType === "ADDED" ? f.path.match(/^places\/([^/]+\/[^/]+)\/place\.json$/)?.[1] : undefined;
      if (id) (added[number] ??= []).push(id);
    }
    left = found.filter((p) => p.files?.pageInfo.hasNextPage);
  }
  return claimsFrom(open, added, now);
}
