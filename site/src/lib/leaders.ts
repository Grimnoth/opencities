import { plain } from "./brand.ts";

/** Every way to rank people. */
export const RANKINGS = ["places", "custom"] as const;
export type Ranking = (typeof RANKINGS)[number];

/** Whether a place was on the map on a day, counted in days since 1970. Without a day, everything is. A place without a date was there from the start. */
export const onMap = (added: string | null | undefined, day: number | null) => day === null || !added || Date.parse(added) / 864e5 <= day;

/** The types of change that the list of recent ones can be narrowed to. */
export const TYPES = ["added", "buildings", "other"] as const;
export type Type = (typeof TYPES)[number];
/** What type a change is. A new place counts as one, also when it came with custom buildings. "other" is everything without a place of its own, such as the site, the engine or a city's streets. */
export const typeOf = ({ did }: { did?: { added?: number } }): Type => (did ? (did.added ? "added" : "buildings") : "other");
/** The changes that the page lists. The founder's work on the site itself would crowd out everyone else, so only their places and buildings are in it. Their certificates still work. */
export const listed = <C extends { user: string; did?: { added?: number } }>(changes: C[], founder: string) => changes.filter((c) => typeOf(c) !== "other" || c.user.toLowerCase() !== founder);

/** Writing without spaces between words, where a search may start anywhere. */
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
/** Whether every word that was typed is part of someone's username or begins a word in what they did, such as "ana eiffel". `text` has been through `plain`. */
export function matches(user: string, text: string, typed: string) {
  const name = user.toLowerCase(), whole = typed.trim().toLowerCase(), words = plain(typed).split(" ").filter(Boolean);
  return name.includes(whole) || (words.length > 0 && words.every((w) => name.includes(w) || (JOINED.test(w) ? text.includes(w) : ` ${text}`.includes(` ${w}`))));
}

type Spot = { id: string; added?: string | null };
type Person = { user: string; founder: boolean; places: { place: Spot; did: { added?: number; buildings?: number; bridges?: number } }[] };
export type Leader = { user: string; /** How much they did in each place, by id. One for a place they added, or the buildings and bridges they improved there. */ made: Record<Ranking, Record<string, number>>; /** When they added their last place. */ last: string; scores: Record<Ranking, number> };

/** Contributors and what they score in every ranking, without the founder. */
export function leaders(people: Person[]): Leader[] {
  return people.filter((c) => !c.founder).map(({ user, places }) => {
    const added = places.filter((p) => p.did.added).map((p) => p.place), custom = places.map((p) => [p.place.id, (p.did.buildings ?? 0) + (p.did.bridges ?? 0)] as const).filter(([, n]) => n);
    return {
      user, last: added.map((p) => p.added ?? "9999").sort().at(-1) ?? "9999",
      made: { places: Object.fromEntries(added.map((p) => [p.id, 1])), custom: Object.fromEntries(custom) },
      scores: { places: added.length, custom: custom.reduce((n, [, x]) => n + x, 0) },
    };
  });
}

/** Everyone with a score in one ranking, the highest first. People with the same score share a rank, and whoever got there first is listed first. */
export function ranked(people: Leader[], by: Ranking): (Leader & { rank: number })[] {
  const all = people.filter((l) => l.scores[by] > 0).sort((a, b) => b.scores[by] - a.scores[by] || a.last.localeCompare(b.last) || a.user.localeCompare(b.user));
  return all.map((l) => ({ ...l, rank: 1 + all.findIndex((x) => x.scores[by] === l.scores[by]) }));
}
