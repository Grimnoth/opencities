import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { graph } from "./github.ts";
import { keptFor, once, queue } from "./dev.ts";
import { readTrains, type Trains } from "./trains.ts";
import { allPlaces } from "./places.ts";
import { boardOf, fullOf, readPulls, trustedOf, type Pulls, type Review } from "./decisions.ts";
import { isOld, type LiveAnswer, readLive, type Queue } from "./queue.ts";

// The cards of /dev/approvals-queue, read on the server and shared by every visitor for 5 minutes, like the queue itself.
// A failed answer isn't kept, so the next visit asks again.

/** "Who can merge" as docs/reviewing.md says it in this version of the site, and who of them may merge everything. next.config.ts sends the file along with /dev. */
async function people(): Promise<{ trusted: string[]; full: string[] }> {
  const page = await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "..", "docs/reviewing.md"), "utf8").catch(() => "");
  return { trusted: trustedOf(page), full: fullOf(page) };
}

/** The open pull requests with their cards, kept for 5 minutes: 1 GraphQL question for each 100, at most 3. Needs GITHUB_TOKEN. */
const pulls = keptFor("dev-decisions-words", 300, (): Promise<Pulls> => readPulls(graph));
/**
 * Every open pull request with its card, from that and the queue's own reading. Each is kept on its own: Next.js doesn't read one cache inside another,
 * so a refresh asks GitHub only for what has run out.
 */
export async function review(): Promise<Review> {
  const [{ pulls: open, ...q }, p, { trusted, full }] = await Promise.all([queue(), pulls(), people()]);
  return { ...boardOf(p.raw, open, trusted, p.at, p.cut || q.more, q.at), queue: q, full };
}

let kept: { at: number; answer: LiveAnswer | null } | null = null;
/**
 * The open pull requests as they are now, for pages that stay open, kept for 20 seconds in this server's memory, and so is a failure, so that GitHub isn't asked again and again while it struggles.
 * One question for each 25. The list itself comes from the queue, and `read` is when the older of the list and the cards was read, so an open page fetches both once both are new.
 * After a quiet spell that list is old, and a new one is on its way, so the answer is kept for only 10 seconds.
 * `unstable_cache` would hand out the old answer first, which is no use to somebody who comes back after a while.
 */
export const live = once(async () => {
  if (!kept || Date.now() - kept.at > (kept.answer && isOld(kept.answer.read, kept.at) ? 10_000 : 20_000)) {
    const now = new Date();
    kept = { at: now.getTime(), answer: null };
    const [q, p] = await Promise.all([queue(), pulls()]), answer = await readLive(graph, q, process.env.LIVE_COMMIT, now);
    kept = { at: now.getTime(), answer: { ...answer, read: q.at < p.at ? q.at : p.at } };
  }
  if (!kept.answer) throw new Error("GitHub didn't answer a moment ago");
  return { at: new Date(kept.at).toISOString(), ...kept.answer };
});

/** The merged pull requests that the queue knew last. Next.js doesn't read one cache inside another, so `trainsKept` can't ask for them itself. */
let mergedLast: Queue["merged"] = [];
const keptForPages = keptFor("dev-trains", 20, async () => readTrains(graph, mergedLast, await allPlaces()));
/**
 * The merge trains as somebody last saw them, for a page that opens. It gets the old answer at once, and GitHub is asked again behind it, because its answer takes several seconds. The open page then asks /api/trains by itself.
 * Only when nobody ever asked does it wait.
 */
export async function trainsKept(): Promise<Trains> { mergedLast = (await queue()).merged; return keptForPages(); }

let keptTrains: { at: number; answer: Trains | null } | null = null;
/** The merge trains as they are now, for pages that stay open, kept for 20 seconds in this server's memory, as `live` is. About 6 questions, and at most 10. */
export const trains = once(async (): Promise<Trains> => {
  if (!keptTrains || Date.now() - keptTrains.at > 20_000) {
    const now = new Date();
    keptTrains = { at: now.getTime(), answer: null };
    const [q, places] = await Promise.all([queue(), allPlaces()]);
    keptTrains = { at: now.getTime(), answer: await readTrains(graph, q.merged, places, now) };
  }
  if (!keptTrains.answer) throw new Error("GitHub didn't answer a moment ago");
  return keptTrains.answer;
});

/**
 * Recorded answers instead of GitHub, for pictures and trials of the page without a token: the path of a file with
 * `{ "queue": [...], "raw": [...], "trusted": [...] }`, and what else `Queue` has, such as `merged`. `trains` holds the merge trains, as `Trains` in trains.ts. Only someone who runs the server can set it.
 */
export async function recorded(): Promise<Review | null> {
  const file = process.env.DECISIONS_FIXTURE;
  if (!file) return null;
  const { queue: q, raw, trusted, trains: _, at = new Date().toISOString(), ...more } = JSON.parse(await readFile(file, "utf8")), known = await people(), none: Omit<Queue, "pulls"> = { at, merged: [], mergedCount: 0, more: false, main: null, tip: null, running: false, behind: null };
  return { ...boardOf(raw, q, trusted ?? known.trusted, at), queue: { ...none, ...more }, full: known.full };
}
/** The merge trains in the same file. */
export async function recordedTrains(): Promise<Trains | null> {
  const file = process.env.DECISIONS_FIXTURE;
  return file ? (JSON.parse(await readFile(file, "utf8")) as { trains?: Trains }).trains ?? null : null;
}
