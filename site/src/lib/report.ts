/**
 * "Report what's wrong" on a building's page: which building, and one or more tags from a list. "Something else" comes with a few words, which only maintainers read. There is no picture.
 * It is its own file, so the page, the server and the script read a report in the same way.
 */
export const TAGS = ["broken", "shape", "place", "name", "unreal", "nearby", "other"] as const;
export type Tag = (typeof TAGS)[number];
export type Report = {
  /** Made once for each report in the browser, so one that is sent twice is kept once. */
  id: string; place: string;
  /** The map id of the building, or of a park's peak or waterfall. */
  on: string; tags: Tag[];
  /** What somebody wrote for "Something else". It comes from a stranger, so it is never on a page or in a prompt. */
  note?: string;
  /** Which version of the site it was, or empty where nobody knows. */
  version: string;
};
/** How long the words may be. */
export const NOTE = 200;
/** What people reported in one place: how often each tag was sent, by the map id of the building. */
export type Reported = Record<string, Partial<Record<Tag, number>>>;
/** One line of the list on Contribute: a building, what the map calls it, how many reports it has and what they say. */
export type Wrong = { place: string; on: string; name: string | null; n: number; tags: Partial<Record<Tag, number>> };
/** Whether this site has a database to keep reports in. next.config.ts decides it. */
export const REPORTS = process.env.NEXT_PUBLIC_REPORTS === "1";

const like = (x: unknown, shape: RegExp): x is string => typeof x === "string" && shape.test(x);

/** Reads a report that anyone may have sent, or gives null. Whatever a report doesn't have is left out. */
export function parse(sent: unknown, places: { has(id: string): boolean }): Report | null {
  const { id, place, on, tags, note, version } = (sent && typeof sent === "object" ? sent : {}) as Record<string, unknown>;
  if (!like(id, /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/) || typeof place !== "string" || !places.has(place) || !like(on, /^[wrn]\d{1,15}$/) || !like(version, /^([0-9a-f]{40})?$/)) return null;
  if (!Array.isArray(tags) || !tags.length || tags.length > TAGS.length || !tags.every((t) => TAGS.includes(t as Tag))) return null;
  // One line without hidden characters. A page from before there was a text box sends no words.
  const words = tags.includes("other") && typeof note === "string" ? note.replace(/[\s\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]+/gu, " ").trim() : "";
  if (words.length > NOTE) return null;
  return { id, place, on, tags: TAGS.filter((t) => tags.includes(t)), ...(words && { note: words }), version };
}
