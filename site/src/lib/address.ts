import { NATIONS, plain } from "./brand.ts";

/** One map, as `regions.json` lists them. A second map of a city names the city in `part`. */
export type Map3D = { id: string; center: [number, number]; reach: number; link?: boolean; part?: string };
/** An answer of Geoapify, as far as we read it. `address_line1` is the house number and street in the order of its country, or a name. */
export type Answer = { lat: number; lon: number; name?: string; address_line1?: string; housenumber?: string; street?: string; city?: string; state?: string; country?: string; country_code?: string; result_type?: string };
/** An address or a place that was found. `place` is the city or park whose map shows it. Without one, `nearest` is the closest. */
export type Hit = { name: string; note: string; /** The city or town it is in. */ city?: string; at: [lat: number, lon: number]; place?: string; nearest?: { id: string; far: number } };

/** Whether this site finds addresses. It needs a key of Geoapify, so it is off in forks and local copies. `next.config.ts` sets it, and never the key itself. */
export const ADDRESSES = process.env.NEXT_PUBLIC_ADDRESSES === "1";
/** The shortest and the longest text that is looked up. */
export const LEAST = 3, LONGEST = 200;
/** Whether something typed looks like an address: a number, and a word beside it. */
export const isAddress = (typed: string) => { const w = plain(typed).split(" "); return w.some((x) => /^\d{1,6}\p{L}?$/u.test(x)) && w.some((x) => /^\p{L}{2,}/u.test(x)); };
/** What signs and people shorten in ways that aren't simply the beginning of the word. */
const LONG: Record<string, string> = { rd: "road", ln: "lane", blvd: "boulevard", ct: "court", hwy: "highway", pkwy: "parkway", ter: "terrace", cres: "crescent", bd: "boulevard", bld: "boulevard", ctra: "carretera", str: "straße" };
/** The street in an address: without the house number, and with its last word written out. Null when that changes nothing. */
export function streetIn(typed: string): string | null {
  const q = plain(typed), all = q.split(" "), number = (w: string) => /^\d+\p{L}?$/u.test(w);
  let w = all;
  while (w.length > 1 && number(w[0])) w = w.slice(1);
  if (w === all) while (w.length > 1 && number(w[w.length - 1])) w = w.slice(0, -1);
  const last = w.length > 1 && LONG[w[w.length - 1]], street = (last ? [...w.slice(0, -1), last] : w).join(" ");
  return street === q || street.length < 3 ? null : street;
}

/** Meters between two spots, close enough for choosing a city. */
const meters = (a: [number, number], b: [number, number]) => { const r = Math.PI / 180, h = Math.sin(((a[0] - b[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((a[1] - b[1]) * r) / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
/** How near the middle of a map a spot is: 0 there, 1 at its edge. */
const inside = (m: Map3D, [lat, lon]: [number, number]) => Math.max(Math.abs(lat - m.center[0]), Math.abs(lon - m.center[1]) * Math.cos((m.center[0] * Math.PI) / 180)) * 111320 / m.reach;
/** The city or park whose map shows a spot: the one on the screen if it does, or else the one with the spot nearest its middle. */
export function placeAt(maps: Map3D[], at: [number, number], here?: string): string | undefined {
  // A road between two cities belongs to neither.
  const on = maps.filter((m) => (!m.link || m.part) && inside(m, at) < 0.98).map((m) => ({ id: m.part ?? m.id, near: inside(m, at) }));
  return (on.find((m) => m.id === here) ?? on.sort((a, b) => a.near - b.near)[0])?.id;
}

/** Cities are in our own list, and countries are never shown. */
const LARGE = new Set(["city", "county", "state", "country"]);
/** Answers as rows: what it is called, its city and state but never a country, and which of our maps shows it. */
export function hitsOf(answers: Answer[], maps: Map3D[], here?: string): Hit[] {
  const out: Hit[] = [];
  for (const { lat, lon, name, address_line1, street, city, state, country, result_type } of answers) {
    const at: [number, number] = [Number(lat), Number(lon)], own = name || address_line1 || street;
    if (!own || !at.every(Number.isFinite) || own === country || LARGE.has(result_type ?? "")) continue;
    const parts = [name ? street : undefined, city, state].filter((p): p is string => Boolean(p) && p !== own && p !== country && !NATIONS.includes(p!)), note = [...new Set(parts)].join(", ");
    // One street is often many pieces on the map.
    if (out.some((h) => h.name === own && h.note === note)) continue;
    const place = placeAt(maps, at, here), close = place ? undefined : maps.filter((m) => !m.link).reduce<Map3D | undefined>((b, m) => (b && meters(b.center, at) <= meters(m.center, at) ? b : m), undefined);
    out.push({ name: own, note, ...(city && { city }), at, ...(place ? { place } : close && { nearest: { id: close.id, far: Math.round(meters(close.center, at)) } }) });
  }
  return out;
}
