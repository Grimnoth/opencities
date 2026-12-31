import { plain } from "./brand.ts";

type Row = { name: string; /** What it is, as in `Look`. */ look?: string; /** One of its names was typed in full. */ whole?: boolean };
export type Group<R> = { title?: string; rows: R[] };
/** How many rows of the city on the screen show when there is something elsewhere too, so that is still in sight. */
const MOST = 8;

/** The first rows, with every kind still among them: whichever kind has the most gives up its last one. */
function trimmed<R extends Row>(rows: R[], most: number) {
  const left = [...rows], many = (r: R) => left.filter((x) => x.look === r.look).length;
  while (left.length > most) { const top = Math.max(...left.map(many)); left.splice(left.findLastIndex((r) => many(r) === top), 1); }
  return left;
}
/** Puts the results in order: the city on the screen, then everywhere else, and last the offer to add what is missing. A name typed in full goes first, wherever it is. A city comes before a shop with its name, so "barcelona" and Enter leads there from Berlin too, but not before a landmark or the city on the screen. */
export function grouped<R extends Row>(local: Group<R>, others: Group<R>, add: R[], q: string): Group<R>[] {
  const isPlace = (r: R) => r.look === "city" || r.look === "park", whole = (g: Group<R>, fits: (r: R) => boolean = () => true) => g.rows.some((r) => (r.whole || plain(r.name) === q) && fits(r));
  const away = (whole(others) && !whole(local)) || (whole(others, isPlace) && !whole(local, (r) => isPlace(r) || r.look === "landmark"));
  const near = { ...local, rows: others.rows.length ? trimmed(local.rows, MOST) : local.rows };
  if (away) return [others, { ...near, rows: [...near.rows, ...add] }].filter((g) => g.rows.length);
  return [near, { ...others, rows: [...others.rows, ...add] }].filter((g) => g.rows.length);
}
/** "new york" as "New York". */
export const titled = (typed: string) => typed.trim().replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase());
