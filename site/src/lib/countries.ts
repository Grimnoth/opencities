import { LANGUAGES } from "./language.ts";

// The site shows a place by its city, and its state or province. It takes no side on which country a place belongs to, so countries are only for finding places, and never shown.
/** The US state has the same name, so it stays. */
const STATES = new Set(["GE"]);
/** What people also write, besides the names a browser knows. */
const ALSO = ["臺灣", "USA", "US", "U.S.", "U.S.A.", "United States of America", "UK", "U.K.", "Great Britain", "UAE", "England", "Scotland", "Wales", "Northern Ireland", "Turkey", "Czech Republic", "Burma", "Korea", "Holland", "The Netherlands", "Ivory Coast", "Macau", "Republic of China", "People's Republic of China", "PRC", "ROC", "Hong Kong SAR", "Macau SAR", "Palestine"];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

const named: { long?: Intl.DisplayNames[]; short?: Intl.DisplayNames[] } = {};
/** What each language of the site calls a country, by its two letters. A few have a shorter name that people write more often. */
export function countryNames(code: string, style: "long" | "short" = "long"): string[] {
  const names = (named[style] ??= Object.keys(LANGUAGES).map((l) => new Intl.DisplayNames([l], { type: "region", fallback: "none", style })));
  try { return [...new Set(names.flatMap((n) => n.of(code.toUpperCase()) ?? []))]; } catch { return []; }
}

let all: Set<string> | undefined;
function everyName() {
  if (all) return all;
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  return (all = new Set([...ALSO, ...letters.flatMap((a) => letters.map((b) => a + b)).filter((c) => !STATES.has(c)).flatMap((c) => countryNames(c))].map(plain)));
}
/** Whether a name on its own is a country's, in any language of the site. */
export const isCountry = (name: string) => everyName().has(plain(name));
/** "Fengyuan, Taichung, Taiwan" without its country. Only a whole part after a comma goes, so "Mexico City" and "Atlanta, Georgia" stay. */
export const withoutCountry = (said: string) => { const [first, ...rest] = said.split(/([,，、]\s*)/); let kept = first; for (let i = 0; i < rest.length; i += 2) if (!everyName().has(plain(rest[i + 1]))) kept += rest[i] + rest[i + 1]; return kept; };

/** Parts of a country that the site shows as a region, as in "London, England". */
const REGIONS = new Set(["england", "scotland", "wales", "northern ireland"]);
/** English words that are a country in another language, such as Iceland in German. */
const WORDS = new Set(["island"]);
/** "Japanese", "Dutch" and so on, in English, the language of titles. */
const PEOPLES = new Set(`Afghan Albanian Algerian American Andorran Angolan Argentine Argentinian Armenian Australian Austrian Azerbaijani Bahamian Bahraini Bangladeshi Barbadian Belarusian Belgian Belizean Beninese Bhutanese Bolivian Bosnian Botswanan Brazilian British Bruneian Bulgarian Burkinabe Burmese Burundian Cambodian Cameroonian Canadian Chadian Chilean Chinese Colombian Comorian Congolese Croatian Cuban Cypriot Czech Danish Djiboutian Dominican Dutch Ecuadorian Egyptian Emirati Eritrean Estonian Ethiopian Fijian Filipino Finnish French Gabonese Gambian Georgian German Ghanaian Greek Grenadian Guatemalan Guinean Guyanese Haitian Honduran Hungarian Icelandic Indian Indonesian Iranian Iraqi Irish Israeli Italian Ivorian Jamaican Japanese Jordanian Kazakh Kazakhstani Kenyan Korean Kosovar Kuwaiti Kyrgyz Laotian Latvian Lebanese Liberian Libyan Lithuanian Luxembourgish Malagasy Malawian Malaysian Maldivian Malian Maltese Mauritanian Mauritian Mexican Moldovan Mongolian Montenegrin Moroccan Mozambican Namibian Nepalese Nepali Nicaraguan Nigerian Nigerien Norwegian Omani Pakistani Palestinian Panamanian Paraguayan Peruvian Polish Portuguese Qatari Romanian Russian Rwandan Salvadoran Samoan Saudi Senegalese Serbian Singaporean Slovak Slovakian Slovene Slovenian Somali Spanish Sudanese Surinamese Swazi Swedish Swiss Syrian Taiwanese Tajik Tanzanian Thai Togolese Tongan Tunisian Turkish Turkmen Ugandan Ukrainian Uruguayan Uzbek Venezuelan Vietnamese Yemeni Zambian Zimbabwean`.toLowerCase().split(" "));
/** Scripts that write words without spaces or join small words to a name. */
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}]/u;
/** Letters that stand for a country, as people write them in English. Small letters are words, such as "us". */
const LETTERS = /(?<![\p{L}\p{N}])(?:U\.? ?S\.?(?: ?A\.?)?|U\.? ?K\.?|U\.? ?A\.? ?E\.?|PRC|ROC|DPRK)(?![\p{L}\p{N}])/u;
/** Two capitals anywhere, or two letters of any size alone in brackets. */
const CODES = /(?<![\p{L}\p{N}])(\p{Lu}{2})(?![\p{L}\p{N}])|[([]\s*(\p{L}{2})\s*(?=[,，、/)\]])/gu;
/** Codes that mean something else in a title about this project. */
const OTHER = /(?<!\b(?:in|of|from|to|across) [([]?)\b(?:AI|CI|ID|PR|TV)\b/g;
/** "Republic of Georgia" says which one it is, whatever else has the name. */
const STATE = /(?<![\p{L}\p{N}])(?:republic|kingdom|sultanate|emirate|principality|grand duchy|nation|country) of (?:the )?((?:[\p{L}\p{M}]+ ?){1,4})/giu;
/** Whether a text names a country as a state, so that no place of the same name can be meant. */
export const namesState = (text: string) => [...text.normalize("NFKC").replace(/\s+/g, " ").matchAll(STATE)].some((m) => { const w = m[1].trim().split(" "); return w.some((_, i) => { const n = w.slice(0, i + 1).join(" "); return isCountry(n) || plain(n) === "georgia"; }); });

let guarded: { words: Set<string>; short: Set<string>; joined: string[] } | undefined;
function everything() {
  if (guarded) return guarded;
  const chinese = new Intl.DisplayNames(["zh-Hant"], { type: "region", fallback: "none" });
  const said = [...ALSO, "America", ...[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].flatMap((a) => [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].flatMap((b) => [...countryNames(a + b), ...countryNames(a + b, "short"), chinese.of(a + b) ?? []].flat()))].filter((n) => !REGIONS.has(plain(n)) && !WORDS.has(plain(n)));
  // A name of three letters or fewer, such as "Mỹ", is a word in another language once its marks are gone, so it counts only as it is written.
  const short = (n: string) => n.replace(/[^\p{L}]/gu, "").length < 4, joined = (n: string) => JOINED.test(n);
  return (guarded = {
    words: new Set(said.filter((n) => !joined(n) && !short(n)).map(plain)), short: new Set(said.filter((n) => !joined(n) && short(n) && !/^[A-Z.]+$/.test(n)).map((n) => n.normalize("NFC").toLowerCase())),
    joined: [...new Set(said.filter(joined).map((n) => plain(n).replace(/ /g, "")))].filter((n) => [...n].length > 1),
  });
}
/**
 * Whether a text names a country anywhere, for a last look before it is shown. `but` are names that may stay although they hold a country's, such as Mexico City.
 * It would rather be wrong about a Jordan who is a person than miss one. Here Georgia counts too, since nothing says which one is meant.
 */
export function namesCountry(text: string, but: string[] = []): boolean {
  const { words, short, joined } = everything();
  text = text.normalize("NFKC");
  // Longest first, so "New Mexico City" isn't cut in the middle. A mark in place of a name keeps the words around it apart.
  const keep = [...new Set(but.map(plain))].filter(Boolean).sort((a, b) => b.length - a.length);
  const rest = keep.reduce((s, n) => s.replaceAll(` ${n} `, " | "), ` ${plain(text)} `), said = rest.trim().split(/\s+/);
  for (let i = 0; i < said.length; i++) {
    if (PEOPLES.has(said[i])) return true;
    for (let n = 1; n <= 8 && i + n <= said.length; n++) if (words.has(said.slice(i, i + n).join(" "))) return true;
  }
  const close = rest.replace(/ /g, "");
  if (joined.some((n) => close.includes(n))) return true;
  if (LETTERS.test(text) || text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{M}]+/u).some((w) => short.has(w))) return true;
  return [...text.replace(OTHER, "").matchAll(CODES)].some((m) => countryNames(m[1] ?? m[2]).length > 0);
}
