import { type Listed, plain, search } from "./brand.ts";

export { type ShopList, shopList, type ShopRow, shopRows } from "./shops.ts";

/** Writing without spaces between words, where any part of a name can be what someone looks for. */
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
/** How many typing mistakes a word may have. Short words turn into other words too easily, so in four letters only two swapped ones count. */
const allowed = (w: string) => (w.length < 4 || /\d/.test(w) ? 0 : w.length < 7 ? 1 : 2);

/** Whether `typed` is how a word begins, apart from `most` letters that are wrong, missing, extra or swapped with their neighbor. Gives the number, or null when there are more. */
export function slips(typed: string, word: string, most: number): number | null {
  if (word.startsWith(typed)) return 0;
  if (!most || word.length < typed.length - most) return null;
  // Almost nobody gets the first letter wrong, and this skips most of a large city's shops.
  if (typed[0] !== word[0] && !(typed[0] === word[1] && typed[1] === word[0])) return null;
  const long = Math.min(word.length, typed.length + most);
  let before: number[] = [], last = Array.from({ length: long + 1 }, (_, k) => k);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    let least = i;
    for (let k = 1; k <= long; k++) {
      let n = Math.min(last[k] + 1, row[k - 1] + 1, last[k - 1] + Number(typed[i - 1] !== word[k - 1]));
      if (i > 1 && k > 1 && typed[i - 1] === word[k - 2] && typed[i - 2] === word[k - 1]) n = Math.min(n, before[k - 2] + 1);
      row.push(n);
      least = Math.min(least, n);
    }
    if (least > most) return null;
    before = last; last = row;
  }
  const n = Math.min(...last);
  return n > most ? null : n;
}
const swapped = (a: string, b: string) => { const i = [...a].findIndex((c, k) => c !== b[k]); return i >= 0 && a[i] === b[i + 1] && a[i + 1] === b[i] && b.startsWith(a.slice(i + 2), i + 2); };

/** Something to find, with its names made ready once. */
export type Entry<T> = { it: T; names: { text: string; words: string[] }[] };
export const entry = <T>(it: T, names: (string | undefined)[]): Entry<T> => ({ it, names: [...new Set(names.flatMap((n) => (n ? [plain(n)] : [])))].filter(Boolean).map((text) => ({ text, words: text.split(" ") })) });

/** How well a name fits, lower is better: the whole name, how it begins, words in it. Null when it doesn't fit as typed. */
function fits(text: string, q: string): number | null {
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  if (` ${text}`.includes(` ${q}`)) return 2;
  if (JOINED.test(q) && text.includes(q)) return 2;
  return q.includes(" ") && q.split(" ").every((w) => ` ${text}`.includes(` ${w}`)) ? 3 : null;
}
/** The same with typing mistakes, or with the spaces left out. */
function nearly(words: string[], text: string, typed: string[], q: string): number | null {
  const whole = text.replaceAll(" ", ""), run = q.replaceAll(" ", "");
  if (run.length > 4 && whole.startsWith(run)) return 4;
  let sum = 0;
  for (const w of typed) {
    let best: number | null = null;
    for (const word of words) { const n = slips(w, word, allowed(w)); if (n !== null && (n === 0 || w.length > 4 || swapped(w, word)) && (best === null || n < best)) best = n; }
    if (best === null) return null;
    sum += best;
  }
  return 4 + sum;
}
const bestOf = <T>(e: Entry<T>, score: (n: Entry<T>["names"][number]) => number | null) => e.names.reduce<number | null>((best, n) => { const s = score(n); return s !== null && (best === null || s < best) ? s : best; }, null);

/** What fits, best first and otherwise in the order given. Typing mistakes count only when nothing fits as typed. */
export function find<T>(list: Entry<T>[], query: string, forgive = true): { found: T[]; exact: boolean } {
  const q = plain(query);
  if (!q) return { found: [], exact: true };
  const pick = (score: (n: Entry<T>["names"][number]) => number | null) => list.flatMap((e) => { const s = bestOf(e, score); return s === null ? [] : [{ it: e.it, s }]; }).sort((a, b) => a.s - b.s).map((x) => x.it);
  const found = pick((n) => fits(n.text, q));
  if (found.length || !forgive) return { found, exact: true };
  const typed = q.split(" ");
  return { found: pick((n) => nearly(n.words, n.text, typed, q)), exact: false };
}

/** The spot closest to another one. */
export function closest(spots: [number, number][], [lat, lon]: [number, number]) {
  const wide = Math.cos((lat * Math.PI) / 180), far = (s: [number, number]) => Math.hypot(s[0] - lat, (s[1] - lon) * wide);
  return spots.reduce((a, b) => (far(b) < far(a) ? b : a));
}

const cities = new WeakMap<Listed[], Entry<Listed>[]>();
/** Places whose name is almost what was typed, for when no place fits. Only their own names count, because "main" is one letter from a country somewhere. */
export const nearPlaces = (places: Listed[], query: string) => { let list = cities.get(places); if (!list) cities.set(places, (list = places.map((p) => entry(p, [p.name, p.english])))); return find(list, query).found; };
/** The parts of each city that have a map of their own, by the city's id. A part whose city isn't on the map is in none, and neither is a park, which has a filter of its own. */
export const partsOf = (places: Listed[]) => { const here = new Set(places.map((p) => p.id)), parts = new Map<string, Listed[]>(); for (const p of places) { const city = p.within?.id; if (city && city !== p.id && p.kind !== "park" && here.has(city)) parts.set(city, [...(parts.get(city) ?? []), p]); } return parts; };
/** Every destination once: a city with all its parts is one. */
export const whole = (places: Listed[]) => { const inside = new Set([...partsOf(places).values()].flat()); return inside.size ? places.filter((p) => !inside.has(p)) : places; };
/** The places to show for a search: those that fit as typed, or else the ones that almost do. Without a search, a part of a city is listed under it. */
export const destinations = (places: Listed[], query: string): { cards: Listed[]; exact: boolean } => { if (!plain(query)) return { cards: whole(places), exact: true }; const fit = search(places, query); return fit.length ? { cards: fit, exact: true } : { cards: nearPlaces(places, query), exact: false }; };
