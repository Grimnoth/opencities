// A headline that Claude's review suggests for a contributor's certificate, such as "tbrecheisen added Mesa". Claude reads text that
// anybody can write, so its suggestion is used only when it passes every rule here, and otherwise the certificate keeps the headline
// that the site makes itself. Each rule turns a doubt into no headline, never into a changed one.
// It lives beside claude-review.mjs and needs nothing else, because the review's job checks out only site/scripts and .github.

export const LONGEST = 60;
/** The site's languages, as in LANGUAGES in site/src/lib/language.ts. A test keeps the two the same. */
export const LOCALES = ["en", "zh", "es", "fr", "ja", "de", "pt", "it", "ko", "hi", "pl", "ru", "he", "fi", "ar", "id", "tr", "vi", "ne", "th"];
/** What people also write besides the names a browser knows, as ALSO in site/src/lib/countries.ts. A test keeps the two the same. */
export const ALSO = ["臺灣", "USA", "US", "U.S.", "U.S.A.", "United States of America", "UK", "U.K.", "Great Britain", "UAE", "England", "Scotland", "Wales", "Northern Ireland", "Turkey", "Czech Republic", "Burma", "Korea", "Holland", "The Netherlands", "Ivory Coast", "Macau", "Republic of China", "People's Republic of China", "PRC", "ROC", "Hong Kong SAR", "Macau SAR", "Palestine"];
/**
 * The only words a headline may use besides the names of what the pull request changed: what someone did, to which part. So lowercase
 * words can't name a person, a business or a country either, and anything else means no headline.
 */
const WORDS = new Set(`
added built rebuilt shaped reshaped modeled modelled remodeled remodelled improved polished corrected fixed redrew drew redid raised lowered
lit relit planted replanted gave paved laid opened restored detailed refined simplified sharpened colored coloured painted roofed mapped
measured moved straightened smoothed leveled levelled lifted dug ran carved finished extended widened narrowed completed traced framed
the a an of in on at to and with into through around along across beside by its their
ground streets street roads road paths path trees tree native park parks garden gardens walls wall roofs roof towers tower spire spires
dome domes crown facade facades windows window steps stairs arches arch columns campus grounds square plaza harbor harbour waterfront
shore beach beaches river bridge bridges trains train tracks track station stations lights light colors colours heights height shape
shapes outline outlines skyline center centre old town main law courts court churches church shrine temple hall halls museum market
houses homes buildings building landmarks landmarks block blocks quarter district neighborhood neighbourhood anchors piers deck hill hills
cliffs cliff peak peaks waterfall waterfalls lake lakes canal canals island islands port docks dock fort walls gate gates
`.split(/\s+/).filter(Boolean));
/** Characters a name may hold, digits too, as "Hangar 107" does. */
const NAME = /^[\p{L}\p{M}\p{N} '’\-.,&()]+$/u;
/** Words that sell, or ask a reader to do something, which a name in a pull request's files must not hold either. */
const SELLING = /\b(buy|sale|sales|discount|cheap|cheapest|deal|deals|offer|offers|coupon|promo|order|shop now|booking|subscribe|follow|click|win|free|sponsor|sponsored|advert|www|com|net|org|http|https)\b/i;

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
let countries;
/** Every country's name in every language of the site, as site/src/lib/countries.ts finds them. */
export function countryNames() {
  if (countries) return countries;
  const shown = LOCALES.map((l) => new Intl.DisplayNames([l], { type: "region", fallback: "none" })), letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const codes = letters.flatMap((a) => letters.map((b) => a + b)).filter((c) => c !== "GE");
  const names = codes.flatMap((c) => shown.flatMap((n) => { try { return n.of(c) ?? []; } catch { return []; } }));
  return (countries = new Set([...ALSO, ...names].map(plain)));
}
let longest = 0;
/** Whether a country's name is anywhere in the words, as up to as many words in a row as the longest name has, such as "Democratic Republic of the Congo". */
export function namesCountry(said) {
  const words = plain(said).split(" ").filter(Boolean), names = countryNames();
  longest ||= Math.max(...[...names].map((n) => n.split(" ").filter(Boolean).length));
  return words.some((_, i) => Array.from({ length: longest }, (_, k) => k + 1).some((n) => i + n <= words.length && names.has(words.slice(i, i + n).join(" "))));
}

/** A name from a pull request's files that a headline may use: plain letters, no link, nothing that sells, and well formed. The names of
 * places may hold a country's name, as "Mexico City" does, because the site shows them. A building's name may not. */
export function nameOk(name, place = false) {
  if (typeof name !== "string" || !name.isWellFormed()) return false;
  const n = name.normalize("NFC").trim();
  return n.length > 1 && n.length <= 80 && NAME.test(n) && !SELLING.test(n) && !/\p{L}\.\p{L}{2,}/u.test(n) && (place || !namesCountry(n));
}

/**
 * The suggested headline when it passes every rule, or null.
 * - It begins with the contributor's username, and is at most 60 letters long.
 * - It names at least one of `names` as a whole name, the places and works that the pull request changed, and every other word is from WORDS.
 *   So it can't name a person, a business, a country or anything else from the description.
 * - When `must` is given, it names that: the place or building that the certificate's picture shows.
 * @param {string} said
 * @param {{ user: string, names: string[], must?: string }} rules
 */
export function headlineOf(said, { user, names, must }) {
  if (!couldBe(said, user)) return null;
  const headline = said.normalize("NFC").replace(/\s+/g, " ").trim(), rest = headline.slice(user.length + 1);
  // The longest names first, so "Bishop Museum" goes before "Bishop", and only whole names, so "Land" isn't found in "Parkland".
  const known = [...new Set(names.map((n) => n.normalize("NFC").trim()))].sort((a, b) => b.length - a.length), found = new Set();
  let left = ` ${rest} `;
  for (const name of known) left = left.replace(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{M}\\p{N}])`, "gu"), () => { found.add(name); return " , "; });
  if (!found.size || (must && !found.has(must))) return null;
  // Between the names: only plain words from the list, with a comma where a name was.
  return left.split(/[\s,]+/).filter(Boolean).every((w) => WORDS.has(w)) ? headline : null;
}
/** Whether a suggestion could pass before its names are known: the username first, short, well formed, and no hidden characters. */
export function couldBe(said, user) {
  if (typeof said !== "string" || !user || !said.isWellFormed()) return false;
  const headline = said.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!headline.startsWith(`${user} `) || [...headline].length > LONGEST) return false;
  const rest = headline.slice(user.length + 1);
  return /^\p{Ll}/u.test(rest) && !/[\p{Cc}\p{Cf}]/u.test(rest);
}

/** Where the review keeps its suggestion: the line right after its mark, hidden, and written so it can't end the hidden part. */
export const headlineMark = (headline) => `<!-- headline ${encodeURIComponent(headline)} -->`;
/** The suggestion in a review's comment, only from the line right after the review's own mark. */
export function headlineIn(comment, mark) {
  const found = new RegExp(`^${mark.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n\\n<!-- headline ([A-Za-z0-9%\\-_.!~*'()]{1,800}) -->\\n`).exec(comment ?? "");
  try { return found ? decodeURIComponent(found[1]) : null; } catch { return null; }
}
