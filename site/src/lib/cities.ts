import { plain } from "./brand.ts";
import type { Claim } from "./claims.ts";
import { countryNames } from "./countries.ts";

/** Name, region, latitude, longitude, millions of people, part of the world (an index in `PARTS`) and country code, which only tells claims apart and is never shown. */
export type City = [string, string, number, number, number, number, string];
/** The parts of the world. Browsers can't name them all, so `part.africa` and the others hold their names. */
export const PARTS = ["africa", "asia", "europe", "north", "oceania", "south"] as const;
type Spot = { name: string; center: [number, number] };
/** A large city that isn't on the map yet. */
export type OpenCity = { name: string; region: string; center: [number, number]; /** In millions. */ people: number; part: number; country: string };
export type Part = { code: (typeof PARTS)[number]; lit: number; all: number; /** Where to look for it. */ at: [number, number]; far: number };

const D = Math.PI / 180, SEEN: [number, number, number][] = [[2, 20, 3], [28, 92, 3.6], [50, 16, 3], [36, -98, 3], [-22, 145, 3], [-16, -60, 3]];
/** How close a place on the map has to be, in kilometers, to count as that city: closer than Delft is to The Hague, or a little farther when both have the same name. */
const NEAR = 9, NAMED = 40;
const isThere = ([name, , a, b]: City, { name: other, center: [c, d] }: Spot) => Math.hypot(a - c, (((b - d + 540) % 360) - 180) * Math.cos(a * D)) * 111.2 < (name === other ? NAMED : NEAR);

/** The large cities that aren't on the map yet, the largest first, and how far each part of the world has come. */
export function stillOpen(cities: City[], places: Spot[]): { open: OpenCity[]; parts: Part[] } {
  const lit = cities.map((c) => places.some((p) => isThere(c, p)));
  return {
    open: cities.flatMap(([name, region, lat, lon, people, part, country], i) => (lit[i] ? [] : [{ name, region, center: [lat, lon] as [number, number], people, part, country }])).sort((a, b) => b.people - a.people),
    parts: PARTS.map((code, k) => { const of = cities.flatMap((c, i) => (c[5] === k ? [lit[i]] : [])), [lat, lon, far] = SEEN[k]; return { code, lit: of.filter(Boolean).length, all: of.length, at: [lat, lon], far }; }),
  };
}

/** The states and provinces that people write after a city of the United States, Canada or Australia. */
const STATES = new Set("alabama,alaska,arizona,arkansas,california,colorado,connecticut,delaware,florida,georgia,hawaii,idaho,illinois,indiana,iowa,kansas,kentucky,louisiana,maine,maryland,massachusetts,michigan,minnesota,mississippi,missouri,montana,nebraska,nevada,new hampshire,new jersey,new mexico,new york,north carolina,north dakota,ohio,oklahoma,oregon,pennsylvania,rhode island,south carolina,south dakota,tennessee,texas,utah,vermont,virginia,washington,west virginia,wisconsin,wyoming,alberta,british columbia,manitoba,new brunswick,newfoundland and labrador,nova scotia,ontario,prince edward island,quebec,saskatchewan,new south wales,queensland,south australia,tasmania,victoria,western australia".split(","));

/** Who is building each city now. Two cities can share a name, so a claim that fits both, or that names another country or state, counts for neither. */
export function buildersOf(cities: { name: string; region: string; country: string }[], claims: Claim[]): (Claim | undefined)[] {
  const found: (Claim | undefined)[] = cities.map(() => undefined);
  for (const claim of claims) {
    const [city, ...where] = claim.name.split(",").map(plain), countries = claim.full.split(",").map(plain);
    const fits = cities.flatMap((c, i) => {
      if (plain(c.name) !== city) return [];
      // A claim from a pull request has no region, and its country in every language.
      if (claim.full !== claim.name) { if (c.country && !countryNames(c.country).some((n) => countries.includes(plain(n)))) return []; }
      else if (where.length && !(c.region ? where.includes(plain(c.region)) : !where.some((w) => STATES.has(w)))) return [];
      return [i];
    });
    if (fits.length === 1) found[fits[0]] ??= claim;
  }
  return found;
}
