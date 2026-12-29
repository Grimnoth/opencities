import { fullName, type Listed } from "./brand.ts";
import { countryNames, isCountry, namesCountry, namesState } from "./countries.ts";
import { plain } from "./pull.ts";

// How a pull request's title is shown on a page of the site: without a prefix for programmers, and without a country or its flag.
// Most titles that hold a country's name hold it inside another name, such as Mexico City, New Mexico or Pakistan Monument Museum. So a country goes only where nothing but the country can be meant.

const FLAGS = /\p{Regional_Indicator}{2}|\u{1F3F4}[\u{E0020}-\u{E007F}]+/gu;
const plainly = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
/** What can stand before a country: "in", a comma, a dash or a bracket. */
const BEFORE = /(?:\s+in\s+(?:the\s+)?|\s*[,，、]\s*|\s+[-–—]\s+|\s*[([]\s*)/giu;
const WORD = "[\\p{L}\\p{M}][\\p{L}\\p{M}.'’-]*", WORDS = new RegExp(`^${WORD}(?:\\s+(?:&\\s+)?${WORD}){0,6}`, "u");
/** A name ends at the end, at a mark, or before a word in small letters. Before a capital it is part of a longer name, as in Japan House. */
const ENDS = /^(?:$|\s*[,，、.:;!?)\]]|\s+[-–—]\s|\s+[^\p{Lu}\s])/u;

/** How long the country's name at the start of `text` is, or 0. "US" is a country and "us" isn't. */
function countryAt(text: string, known: (name: string) => boolean): number {
  let words = WORDS.exec(text)?.[0] ?? "";
  while (words) {
    const name = words.replace(/[.'’-]+$/u, ""), said = [words, name].find((n) => (n.replace(/\P{L}/gu, "").length > 3 || !/^\p{Ll}/u.test(n)) && known(n) && ENDS.test(text.slice(n.length)));
    if (said) return said.length;
    words = /\s/.test(words) ? words.replace(/\s+\S+$/u, "").replace(/\s+&$/u, "") : "";
  }
  return 0;
}

/**
 * The title as the site shows it, or "" when only the pull request's number can be shown. `ids` are the places whose files it changes, and `places` every place on the map. `all` is false when it changes more files than were read, so perhaps more places too.
 * A country can be written in more ways than anyone can list, so whatever `cleaned` leaves is looked at once more. If it may still name a country, the title isn't shown:
 * the name of the one place it changes stands in for it. That also hides a harmless title now and then, such as one with Japan House, which only makes it plainer.
 */
export function titled(title: string, ids: string[] = [], places: Listed[] = [], all = true): string {
  if (namesState(title)) return stands(ids, places, all);
  const said = cleaned(title, all ? ids : [], places), mine = places.filter((p) => ids.includes(p.id)), whole = (n: string | null | undefined): n is string => !!n && !isCountry(n) && n !== "Georgia" && namesCountry(n);
  // Names that the site itself shows: every place's and region's that is more than a country's, a city called as its own country, states and provinces with a country in their name, and the places that this one changes.
  const fine = ["New Mexico", "North Holland", "South Holland", ...(all && ids.length && ids.every((id) => id.startsWith("us/")) ? ["Georgia"] : []), ...places.flatMap((p) => [p.name, p.region].filter(whole)), ...places.filter((p) => p.name === p.country).map((p) => p.name), ...mine.flatMap((p) => [fullName(p), p.name]), ...ids.map((id) => id.split("/")[1])];
  if (!namesCountry(said, fine)) return said;
  return stands(ids, places, all);
}
/** What stands in for a title: the name of the only place it changes, if there is one. */
function stands(ids: string[], places: Listed[], all: boolean) {
  const place = all && ids.length === 1 && places.find((p) => p.id === ids[0]);
  return place ? fullName(place) : "";
}

/**
 * The title without the countries that are easy to tell. `ids` are the places whose files the pull request changes, and `places` every place on the map.
 * A country that comes right after the one place's own name, as in "Kyoto in Japan", becomes the name the site gives that place.
 * Where the title doesn't name the place, as in "Shape Kinkaku-ji in Japan", the place's name stands in for the country.
 */
function cleaned(title: string, ids: string[], places: Listed[]): string {
  const place = ids.length === 1 ? places.find((p) => p.id === ids[0]) : undefined;
  const codes = ids.map((id) => id.split("/")[0]), own = new Set(codes.flatMap((c) => countryNames(c)).map(plainly));
  // A place can be called as its country is, such as Singapore, and one that isn't on the map yet is known by its folder.
  const kept = new Set([...places.map((p) => p.name), ...ids.map((id) => id.split("/")[1])].map(plainly));
  const known = (name: string) => !kept.has(plainly(name)) && (isCountry(name) || own.has(plainly(name)) || codes.some((c) => c.toUpperCase() === name));
  const names = [...new Set([place?.name, ids.length === 1 ? ids[0].split("/")[1] : undefined].filter((n): n is string => !!n).map(plainly))];
  const says = (text: string) => names.some((n) => ` ${plainly(text)} `.includes(` ${n} `)), endsWith = (text: string) => names.some((n) => ` ${plainly(text)}`.endsWith(` ${n}`));

  let said = plain(title.normalize("NFC")).replace(FLAGS, " ").replace(/\s+/g, " ").trim();
  // "Japan: add Kyoto" and "[Japan] Add Kyoto".
  const open = /^[[(]\s*/.exec(said)?.[0].length ?? 0, first = countryAt(said.slice(open), known), mark = first && (open ? /^\s*[\])]\s*[:–—-]?\s*/u : /^\s*(?::|[–—-]\s)\s*/u).exec(said.slice(open + first));
  if (first && mark && said.length > open + first + mark[0].length) {
    const rest = said.slice(open + first + mark[0].length);
    said = place && !says(rest) ? `${fullName(place)}: ${rest}` : rest[0].toUpperCase() + rest.slice(1);
  }
  let shown = "", at = 0;
  for (const m of said.matchAll(BEFORE)) {
    const end = m.index + m[0].length, size = m.index < at ? 0 : countryAt(said.slice(end), known);
    if (!size) continue;
    let after = end + size;
    // "In Japan and France" and "in Japan, France".
    for (let next; (next = /^(?:\s*,\s*(?:and\s+)?|\s+(?:and|&|or)\s+)(?:the\s+)?/iu.exec(said.slice(after))); ) {
      const size = countryAt(said.slice(after + next[0].length), known);
      if (!size) break;
      after += next[0].length + size;
    }
    const before = shown + said.slice(at, m.index), bracket = /[([]\s*$/.test(m[0]), close = bracket && /^\s*[)\]]/.exec(said.slice(after));
    if (bracket && !close) continue;
    if (close) after += close[0].length;
    // "In Indonesia and 12 more places" keeps its second half.
    const more = !place && /\sin\s/i.test(m[0]) && /^\s+and\s+(?=\d)/i.exec(said.slice(after));
    if (more) { shown = `${before} in `; at = after + more[0].length; continue; }
    if (place && endsWith(before) && plainly(before).endsWith(plainly(place.name))) shown = before.slice(0, before.length - place.name.length) + fullName(place);
    else if (place && !says(said) && /\sin\s/i.test(m[0])) shown = `${before} in ${fullName(place)}`;
    else shown = before;
    at = after;
  }
  shown += said.slice(at);
  // "Add Kyoto Japan": the country right after the place's name.
  for (const m of shown.matchAll(/\s+/gu)) {
    const before = shown.slice(0, m.index), end = m.index + m[0].length, size = endsWith(before) ? countryAt(shown.slice(end), known) : 0;
    if (size) { shown = (place && plainly(before).endsWith(plainly(place.name)) ? before.slice(0, before.length - place.name.length) + fullName(place) : before) + shown.slice(end + size); break; }
  }
  return shown.replace(/\s+/g, " ").trim();
}
