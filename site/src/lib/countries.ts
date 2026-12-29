import { LANGUAGES } from "./language.ts";

// The site shows a place by its city, and its state or province. It takes no side on which country a place belongs to, so countries are only for finding places, and never shown.
/** The US state has the same name, so it stays. */
const STATES = new Set(["GE"]);
/** What people also write, besides the names a browser knows. */
const ALSO = ["USA", "US", "U.S.", "U.S.A.", "United States of America", "UK", "U.K.", "Great Britain", "UAE", "England", "Scotland", "Wales", "Northern Ireland", "Turkey", "Czech Republic", "Burma", "Korea", "Holland", "The Netherlands", "Ivory Coast", "Macau", "Republic of China", "People's Republic of China", "PRC", "ROC", "Hong Kong SAR", "Macau SAR", "Palestine"];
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
