import type { Blossoms } from "opencities/engine";
import type { Season } from "opencities/season";
import { countryNames } from "./countries.ts";

export const NAME = "OpenCities";
export type Person = { name: string; /** A square picture in `site/public/brand/builders`, 464 pixels wide, that they agreed to. Their initials show without it. */ photo?: string; linkedin?: string; /** Their other pages, only ones they list themselves on GitHub or their own site. */ github: string; x?: string; youtube?: string; website?: string };
/** The people who run it, on the About page in this order. */
export const BUILDERS: (Person & { photo: string; linkedin: string })[] = [
  { name: "Andy Szybalski", photo: "/brand/builders/andy-szybalski.webp", linkedin: "https://www.linkedin.com/in/andyszy", github: "https://github.com/andyszy", x: "https://x.com/andyszy", website: "https://andy.bigwhitebox.org/" },
  { name: "William Zhu", photo: "/brand/builders/william-zhu.webp", linkedin: "https://www.linkedin.com/in/william-wei-zhu/", github: "https://github.com/william-wei-zhu", x: "https://x.com/WilliamZhu3541", youtube: "https://www.youtube.com/channel/UCfMZjG2MKviY-Y70d6SRx9w", website: "https://williamzhu.ai" },
  { name: "Boxuan Zhou", photo: "/brand/builders/boxuan-zhou.webp", linkedin: "https://www.linkedin.com/in/boxuan-zhou", github: "https://github.com/zhou-boxuan" },
  { name: "Ben Young", photo: "/brand/builders/ben-young.webp", linkedin: "https://www.linkedin.com/in/obenyoung/", github: "https://github.com/Grimnoth", website: "https://benyoung.ai" },
  { name: "Rafael Kovashikawa", photo: "/brand/builders/rafael-kovashikawa.webp", linkedin: "https://www.linkedin.com/in/rkovashikawa/", github: "https://github.com/kovashikawa", x: "https://x.com/rafaelkov", website: "https://kovashikawa.com/about/" },
];
/** The people who review and merge with them, in a second row on the About page. */
export const REVIEWERS: Person[] = [
  { name: "Sze Wong", photo: "/brand/builders/sze-wong.webp", linkedin: "https://www.linkedin.com/in/szeywong/", github: "https://github.com/szewong", website: "https://www.szewong.com" },
  { name: "Anushk Pokharna", photo: "/brand/builders/anushk-pokharna.webp", linkedin: "https://www.linkedin.com/in/anushk05", github: "https://github.com/AnushkCoder", x: "https://x.com/pokharna_anushk", website: "https://anushk.tech" },
];
const [a, b, c, d] = ["William Zhu", "Boxuan Zhou", "Ben Young", "Rafael Kovashikawa"].map((name) => BUILDERS.find((p) => p.name === name)!);
/** The core builders to write to about privacy. Somebody joins them only after agreeing to it. Their names and links are for a sentence with `<a>{a}</a>`, `<b>{b}</b>`, `<c>{c}</c>` and `<d>{d}</d>`. */
export const PEOPLE = { values: { a: a.name, b: b.name, c: c.name, d: d.name }, links: { a: a.linkedin, b: b.linkedin, c: c.linkedin, d: d.linkedin } };
export const TAGLINE = "Build our cities in 3D, together.";
export const SITE = "https://opencities.dev";
export const REPO = "https://github.com/william-wei-zhu/opencities";
/** Our own pages elsewhere, for the footer, link previews and posts. */
export const X_NAME = "@Open_Cities";
export const X_PAGE = "https://x.com/Open_Cities";
export const LINKEDIN_PAGE = "https://www.linkedin.com/company/open-cities-oss";
/** Our chat. This invitation never expires. */
export const DISCORD_PAGE = "https://discord.gg/ct9mxYj3J9";
/** What every shared link shows on X: a large picture, and whose page it is. */
export const ON_X = { card: "summary_large_image", site: X_NAME } as const;
/** For people who build their own things on our cities. See docs/package.md. */
export const PACKAGE = "https://www.npmjs.com/package/opencities";
export type Listed = { /** The days its cherries, jacarandas or ipês flower. */ blossoms?: Blossoms; /** The days its Christmas lights are on. */ merry?: Season; id: string; name: string; region: string | null; /** Only for finding it. Never shown. */ country: string; kind: "city" | "park"; center: [number, number]; population?: number; buildings: number | null; edits: number; /** Buildings someone can already go into. */ insides?: string[]; picture?: boolean; /** The day it was added. Older places have none. */ added?: string; /** The moment it went live, for places of the last two days. */ joined?: string; /** What other languages call it. */ names?: Record<string, { name: string; region?: string | null }>; /** Its usual name, when `name` is in another language. */ english?: string; /** Its region on the map, when `region` is in another language. */ state?: string | null; /** The city that it is part of, as Flatbush is of New York. With its `id` and what other languages call it once that city is on the map. */ within?: { city: string; id?: string; names?: Record<string, string> } | null; /** Its state or province, also in this language, when `region` says its city. Only for finding it. */ wider?: string | null };
/** The place with its name and region in a language, or as they are on the map. */
export const placeIn = (p: Listed, language: string): Listed => { const n = p.names?.[language], city = p.within?.names?.[language];
  if (!n && !city) return p;
  // A city that isn't on the map yet has no translated name, unless the map files the part under that city as its region. Any other region could be a country.
  return { ...p, name: n?.name ?? p.name, region: p.within ? city ?? (p.region === p.within.city ? n?.region : null) ?? p.within.city : n?.region ?? p.region, english: p.name, state: p.within?.city ?? p.region, ...(p.within && { wider: [p.region, n?.region].filter(Boolean).join(" ") }) };
};
/** Countries of their own to many people, though the map files them as regions. */
export const NATIONS = ["England", "Scotland", "Wales", "Northern Ireland"];
/** The city that a place is part of, or else its state or province. Nothing when it has none or shares its name. Never its country, so the map takes no side on whose a place is. */
export const where = (p: Listed) => { const said = p.state === undefined ? p.within?.city ?? p.region : p.region, state = p.state ?? said; return !said || !state || state === p.country || NATIONS.includes(state) || state === (p.english ?? p.name) || said === p.name ? "" : said; };
/** "Boston, Massachusetts", or "Hong Kong" alone. */
export const fullName = (p: Listed) => [p.name, where(p)].filter(Boolean).join(", ");
/** Letters only, without accents, so "sao paulo" finds São Paulo. The ʻokina goes too, so "kaalawai" finds Kaʻalāwai. */
export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\u02bb\u02bc]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = new WeakMap<Listed, string>();
/** The country behind a place, in every language. Hong Kong and Jerusalem are found by both of their names. */
const countryOf = (p: Listed) => { const code = p.id.split("/")[0]; return [p.country, ...countryNames(code), ...(code === "gb" ? ["UK"] : []), ...(code === "hk" ? countryNames("cn") : []), ...(p.id === "il/jerusalem" ? [...countryNames("ps"), ...countryNames("ps", "short")] : [])].join(" "); };
/** Everything that finds a place: its names in every language, its region and its country. */
export const textOf = (p: Listed) => { let t = words.get(p); if (!t) words.set(p, (t = plain(`${p.name} ${p.english ?? ""} ${p.region ?? ""} ${p.state ?? ""} ${p.wider ?? ""} ${p.within ? `${p.within.city} ${Object.values(p.within.names ?? {}).join(" ")}` : ""} ${countryOf(p)} ${p.kind === "park" ? "park" : ""} ${Object.values(p.names ?? {}).map((n) => `${n.name} ${n.region ?? ""}`).join(" ")}`))); return t; };
/** Prefer a whole name, then a prefix. Population breaks ties, not the order of folders. */
export const search = (places: Listed[], query: string) => {
  const q = plain(query);
  if (!q) return places;
  const parts = q.split(" ");
  const rank = (name: string) => name === q ? 2 : Number(name.startsWith(q));
  const score = (p: Listed) => Math.max(rank(plain(p.name)), p.english ? rank(plain(p.english)) : 0);
  return places.filter((p) => {
    const text = ` ${textOf(p)}${p.id === "gb/london" ? " greater london" : ""}`;
    return parts.every((w) => text.includes(` ${w}`));
  }).sort((a, b) => score(b) - score(a) || (b.population ?? 0) - (a.population ?? 0));
};
