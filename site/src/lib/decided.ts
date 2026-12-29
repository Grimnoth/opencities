import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { unstable_cache } from "next/cache";
import { graph } from "./github.ts";
import { queue } from "./dev.ts";
import { boardOf, readPulls, trustedOf, type Board, type Pulls } from "./decisions.ts";

// What /dev/decisions shows, read on the server and shared by every visitor for 5 minutes, like /dev/queue, whose reading it shares.
// A failed answer isn't kept, so the next visit asks again.

/** "Who can merge" as docs/reviewing.md says it in this version of the site. next.config.ts sends the file along with /dev. */
export async function trusted(): Promise<string[]> {
  try { return trustedOf(await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "..", "docs/reviewing.md"), "utf8")); } catch { return []; }
}

let running: Promise<Pulls> | null = null;
/** The open pull requests with their cards, kept for 5 minutes: 1 GraphQL question for each 100, at most 3. Needs GITHUB_TOKEN. */
const pulls = unstable_cache(() => (running ??= readPulls(graph).finally(() => { running = null; })), ["dev-decisions-pulls"], { revalidate: 300 });
/**
 * The board, from that and /dev/queue's own reading, which it shares. Each is kept on its own: Next.js doesn't read one cache inside another,
 * so a refresh asks GitHub only for what has run out.
 */
export async function board(): Promise<Board> {
  const [q, p, people] = await Promise.all([queue(), pulls(), trusted()]);
  return boardOf(p.raw, q.pulls, people, p.at, p.cut || q.more);
}

/**
 * Recorded answers instead of GitHub, for pictures and trials of the page without a token: the path of a file with
 * `{ "queue": [...], "raw": [...], "trusted": [...] }`. Only someone who runs the server can set it.
 */
export async function recorded(): Promise<Board | null> {
  const file = process.env.DECISIONS_FIXTURE;
  if (!file) return null;
  const { queue: q, raw, trusted: people, at } = JSON.parse(await readFile(file, "utf8"));
  return boardOf(raw, q, people ?? await trusted(), at ?? new Date().toISOString());
}
