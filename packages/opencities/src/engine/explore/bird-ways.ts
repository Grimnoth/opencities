import { dayOf, inSeason, type Season } from "../season.ts";
import type { Way } from "./bird-looks.ts";

/** Where birds come down: on pavement, on grass, along the edge of a roof, in the top of a tree, on a lamp, on water, on land beside it, or on a stem of tall grass. */
export type Seat = "ground" | "lawn" | "roof" | "tree" | "lamp" | "water" | "shore" | "stem" | "wire";
export type Habit = {
  /** The fewest and the most birds that keep together. */ many: [number, number];
  /** How near someone who stands still may come, and how fast they fly, in meters and meters per second. */ shy: number; fast: number;
  /** How they like each kind of spot. */ seats: Partial<Record<Seat, number>>;
  /** How much this species likes a power line, when one is visible nearby. */
  wire?: number;
  /** How they get about on the ground, how fast, and how far from where they came down. */ step: "walk" | "hop" | "dash" | "still"; pace: number; roam: number;
  /** The share of their flight that is gliding, and how often the whole flock circles before it lands. */ glide: number; wheel: number;
  /** Runs from people first and flies only when it must. */ runs?: boolean;
  /** Out by day, by night, or both. Most birds sleep in the dark. */ out?: "night" | "both";
  /** Never comes down where people see it. */ sky?: boolean;
};

/** How each kind of bird lives. Distances and speeds are typical ones for birds that know people. */
export const HABITS: Record<Way, Habit> = {
  flock: { many: [4, 12], shy: 1.9, fast: 11, seats: { ground: 5, lawn: 2, roof: 3, lamp: 0.4, tree: 0.6 }, step: "walk", pace: 0.45, roam: 2.2, glide: 0.12, wheel: 0.5 },
  pair: { many: [1, 3], shy: 2.6, fast: 12, seats: { ground: 3, lawn: 3, roof: 2, lamp: 1, tree: 1 }, step: "walk", pace: 0.35, roam: 2, glide: 0.08, wheel: 0 },
  chicken: { many: [3, 8], shy: 2.1, fast: 6, seats: { lawn: 6, ground: 4 }, step: "walk", pace: 0.4, roam: 4, glide: 0, wheel: 0, runs: true },
  crow: { many: [1, 3], shy: 4.5, fast: 9, seats: { lawn: 3, ground: 1.5, roof: 2.5, lamp: 1.5, tree: 2 }, step: "walk", pace: 0.45, roam: 4, glide: 0.2, wheel: 0.1 },
  song: { many: [1, 2], shy: 3.2, fast: 8, seats: { tree: 5, lawn: 2.5, ground: 1, roof: 0.7, lamp: 0.5 }, step: "hop", pace: 0.8, roam: 2, glide: 0.25, wheel: 0 },
  lawn: { many: [1, 2], shy: 3.6, fast: 10, seats: { lawn: 9, shore: 1.5, ground: 0.5 }, step: "dash", pace: 1.5, roam: 6, glide: 0.1, wheel: 0 },
  parrot: { many: [3, 9], shy: 4, fast: 13, seats: { tree: 7, lawn: 2 }, step: "walk", pace: 0.25, roam: 2, glide: 0.1, wheel: 0.6 },
  tern: { many: [1, 2], shy: 3, fast: 8, seats: { tree: 8 }, step: "still", pace: 0, roam: 0, glide: 0.1, wheel: 0.7 },
  gull: { many: [1, 5], shy: 3.4, fast: 9, seats: { ground: 1.5, roof: 3, lamp: 2, water: 2, shore: 3 }, step: "walk", pace: 0.32, roam: 3, glide: 0.65, wheel: 0.55, out: "both" },
  water: { many: [2, 7], shy: 2.4, fast: 14, seats: { water: 9, shore: 1.5 }, step: "walk", pace: 0.3, roam: 7, glide: 0, wheel: 0.15, runs: true, out: "both" },
  graze: { many: [4, 10], shy: 2.6, fast: 13, seats: { lawn: 4, shore: 4, water: 2.5 }, step: "walk", pace: 0.35, roam: 5, glide: 0.05, wheel: 0.3, runs: true },
  perch: { many: [1, 3], shy: 5, fast: 12, seats: { lamp: 2, roof: 1, water: 4, shore: 2 }, step: "still", pace: 0.2, roam: 5, glide: 0.3, wheel: 0 },
  wader: { many: [1, 1], shy: 6, fast: 8, seats: { shore: 8, lawn: 1 }, step: "still", pace: 0.3, roam: 4, glide: 0.1, wheel: 0 },
  nightwader: { many: [1, 2], shy: 4.5, fast: 8, seats: { shore: 7, tree: 2 }, step: "still", pace: 0.25, roam: 3, glide: 0.1, wheel: 0, out: "both" },
  ibis: { many: [2, 6], shy: 2.6, fast: 10, seats: { lawn: 8, shore: 2, ground: 1 }, step: "walk", pace: 0.4, roam: 5, glide: 0.2, wheel: 0.2 },
  air: { many: [5, 10], shy: 0, fast: 12, seats: {}, step: "still", pace: 0, roam: 0, glide: 0.5, wheel: 1, sky: true },
  soar: { many: [1, 2], shy: 0, fast: 9, seats: {}, step: "still", pace: 0, roam: 0, glide: 0.96, wheel: 1, sky: true },
  owl: { many: [1, 1], shy: 7, fast: 7, seats: { tree: 6, roof: 2.5, lamp: 2 }, step: "still", pace: 0, roam: 0, glide: 0.5, wheel: 0, out: "night" },
};
const EGRET: Partial<Habit> = { many: [2, 6], shy: 3, seats: { lawn: 9, shore: 2 }, step: "walk", pace: 0.4 };
const FINCH: Partial<Habit> = { seats: { lawn: 5, tree: 4, ground: 1 }, step: "hop", pace: 0.6, wheel: 0.2 };
/** Birds that live a little differently from others of their kind. */
const OWN: Record<string, Partial<Habit>> = { "cattle-egret": EGRET, "eastern-cattle-egret": EGRET, "golden-plover": { many: [1, 1] }, kookaburra: { shy: 2.4 }, "burrowing-owl": { seats: { lawn: 1 }, out: "both" }, starling: { many: [6, 14] }, bushtit: { ...FINCH, seats: { tree: 1 } }, "azure-winged-magpie": { ...FINCH, step: "walk" }, "red-crested-cardinal": { many: [2, 4], seats: { lawn: 6, ground: 2, tree: 1 } },
  ...Object.fromEntries(["goldfinch", "american-goldfinch", "junco", "white-throated-sparrow", "white-crowned-sparrow", "waxbill", "scaly-munia"].map((id) => [id, FINCH])) };
const WIRE_BIRDS = /(?:^|-)(?:pigeon|dove|sparrow|starling|myna|crow|raven|rook|jackdaw|magpie|grackle)$/;
export const habitOf = (id: string, way: Way): Habit => ({ ...HABITS[way], ...OWN[id], ...(WIRE_BIRDS.test(id) ? { wire: 5 } : {}) });

/** Kinds whose birds look different from each other, and how many of each there are among them. */
const MIXED: Record<string, [id: string, share: number][]> = {
  pigeon: [["pigeon", 6], ["pigeon-dark", 3], ["pigeon-pied", 1]], mallard: [["mallard", 1], ["mallard-hen", 1]], "house-sparrow": [["house-sparrow", 1], ["house-sparrow-hen", 1]],
  blackbird: [["blackbird", 1], ["blackbird-hen", 1]], cardinal: [["cardinal", 1], ["cardinal-hen", 1]],
};
/** Which look each bird of a flock has. Chickens are a rooster, some hens and their chicks. */
export function membersOf(id: string, count: number, chance = Math.random): string[] {
  if (id === "chicken") return Array.from({ length: count }, (_, i) => (i === 0 ? "hen" : i === 1 ? "rooster" : i === 2 && count > 5 ? "hen" : "chick"));
  const mixed = MIXED[id];
  if (!mixed) return Array<string>(count).fill(id);
  const all = mixed.reduce((n, [, k]) => n + k, 0);
  return Array.from({ length: count }, () => { let at = chance() * all; return (mixed.find(([, k]) => (at -= k) < 0) ?? mixed[0])[0]; });
}
/** One of a list, more often the heavier it is. */
export function pick<T>(list: readonly (readonly [T, number])[], chance = Math.random): T | undefined {
  let at = chance() * list.reduce((n, [, k]) => n + k, 0);
  return (list.find(([, k]) => (at -= k) < 0) ?? list[list.length - 1])?.[0];
}

/** Where a place is, for the birds that leave it in winter: the country code of its folder, such as `fr`, its state or province, and its middle. */
export type Where = { country: string; region?: string; lat: number; lon: number };
/** Part of the world: some countries, and in them some states or provinces, between two latitudes, or only east of the Rocky Mountains. */
type Area = { countries: readonly string[]; regions?: readonly string[]; /** From this latitude north. */ north?: number; /** Below this latitude. */ south?: number; eastOfRockies?: boolean };
/** Birds that are here only from `from` to `to` in an area, and away the rest of the year. */
export type Stay = Season & { birds: readonly string[]; area: Area; source: string; checked: string; note?: string };

const EUROPE = ["ad", "al", "at", "ba", "be", "bg", "by", "ch", "cz", "de", "dk", "ee", "es", "fi", "fr", "gb", "gr", "hr", "hu", "ie", "is", "it", "li", "lt", "lu", "lv", "mc", "md", "me", "mk", "mt", "nl", "no", "pl", "pt", "ro", "rs", "se", "si", "sk", "sm", "ua", "va"];
const NORTH_AMERICA = ["us", "ca"];
const SOUTH = ["Alabama", "Arizona", "Arkansas", "Florida", "Georgia", "Kentucky", "Louisiana", "Mississippi", "New Mexico", "North Carolina", "Oklahoma", "South Carolina", "Tennessee", "Texas"];
const MID_ATLANTIC = ["Delaware", "District of Columbia", "Maryland", "New Jersey", "New York", "Pennsylvania", "Virginia", "West Virginia"];
const NORTH = ["Connecticut", "Maine", "Massachusetts", "New Hampshire", "Rhode Island", "Vermont", "Illinois", "Indiana", "Iowa", "Kansas", "Michigan", "Minnesota", "Missouri", "Nebraska", "North Dakota", "Ohio", "South Dakota", "Wisconsin", "Ontario", "Quebec", "New Brunswick", "Nova Scotia", "Prince Edward Island", "Newfoundland and Labrador"];
const FWS = "https://www.fws.gov/media/table-chimney-swift-migration-timing", BTO_SWIFT = "https://bto.org/understanding-birds/birdfacts/swift";

/** When birds that fly south for the winter are here. A bird without a row for its place stays all year, as house swifts and palm swifts do, and as swallows do where we know no dates. Never add dates without a page that gives them. */
export const STAYS: readonly Stay[] = [
  { birds: ["barn-swallow"], area: { countries: EUROPE, north: 45 }, from: "03-20", to: "10-31", source: "https://bto.org/understanding-birds/birdfacts/swallow", checked: "2026-12-31", note: "The first in March, stragglers into October." },
  { birds: ["swift"], area: { countries: EUROPE, north: 45 }, from: "04-20", to: "09-15", source: BTO_SWIFT, checked: "2026-12-31", note: "Late April, most gone by the middle of September." },
  { birds: ["house-martin"], area: { countries: EUROPE, north: 45 }, from: "04-01", to: "10-31", source: "https://www.bto.org/understanding-birds/birdfacts/house-martin", checked: "2026-12-31", note: "April and May until September or October." },
  // Swallows and martins stay all year here, because the same page says some winter in the southwest and on the Mediterranean coast.
  { birds: ["swift"], area: { countries: EUROPE, north: 36, south: 45 }, from: "03-15", to: "09-15", source: "https://elperiodicodeceuta.es/golondrinas-aviones-y-vencejos-regresan-ya-a-la-peninsula-iberica-tras-pasar-el-invierno-en-africa", checked: "2026-12-31", note: `SEO/BirdLife: from the second half of March in the south. The end is an estimate from ${BTO_SWIFT}.` },
  { birds: ["chimney-swift"], area: { countries: ["us"], regions: SOUTH }, from: "03-25", to: "10-15", source: FWS, checked: "2026-12-31", note: "The Southeast and the Southwest, with Texas and Florida." },
  { birds: ["chimney-swift"], area: { countries: ["us"], regions: MID_ATLANTIC }, from: "04-15", to: "10-15", source: FWS, checked: "2026-12-31", note: "The Mid-Atlantic." },
  { birds: ["chimney-swift"], area: { countries: NORTH_AMERICA, regions: NORTH }, from: "04-25", to: "10-10", source: FWS, checked: "2026-12-31", note: "The Northeast, the Midwest and eastern Canada." },
  { birds: ["chimney-swift"], area: { countries: ["us"], regions: ["Colorado"] }, from: "05-01", to: "09-15", source: FWS, checked: "2026-12-31", note: "Denver." },
  { birds: ["barn-swallow"], area: { countries: NORTH_AMERICA, north: 36 }, from: "03-15", to: "10-31", source: "https://mdc.mo.gov/discover-nature/field-guide/barn-swallow", checked: "2026-12-31", note: "Missouri's dates, used for all of North America north of 36 degrees." },
  { birds: ["tree-swallow"], area: { countries: NORTH_AMERICA, north: 36, eastOfRockies: true }, from: "02-25", to: "11-15", source: "https://mdc.mo.gov/discover-nature/field-guide/tree-swallow", checked: "2026-12-31", note: "Missouri's dates, used for North America east of the Rocky Mountains and north of 36 degrees." },
];

/** The eastern foot of the Rocky Mountains, roughly, as latitude and longitude from south to north: Denver and Calgary are east of it, and Banff, Utah and Idaho are west. */
const FRONT: [lat: number, lon: number][] = [[36, -105.4], [41, -105.3], [45, -111], [49, -114], [51.2, -115], [56, -120]];
export function eastOfRockies(lat: number, lon: number) {
  const i = FRONT.findIndex(([a]) => a > lat);
  if (i <= 0) return lon > FRONT[i < 0 ? FRONT.length - 1 : 0][1];
  const [a0, o0] = FRONT[i - 1], [a1, o1] = FRONT[i];
  return lon > o0 + ((lat - a0) / (a1 - a0)) * (o1 - o0);
}
const inArea = ({ countries, regions, north, south, eastOfRockies: east }: Area, w: Where) =>
  countries.includes(w.country) && (!regions || (w.region !== undefined && regions.includes(w.region))) && (north === undefined || w.lat >= north) && (south === undefined || w.lat < south) && (!east || eastOfRockies(w.lat, w.lon));

/** When each bird of a place is here, for the birds that leave it in winter. The first row that fits decides. */
export function staysOf(where: Where | undefined): Map<string, Season> {
  const found = new Map<string, Season>();
  if (where) for (const row of STAYS) if (inArea(row.area, where)) for (const id of row.birds) if (!found.has(id)) found.set(id, { from: row.from, to: row.to });
  return found;
}
/** The day that birds follow: the one the visitor chose, as "03-22", or else today. Null and "" are today, because "" only says that no flowers or lights are out. */
export const birdDay = (chosen: string | null | undefined, now = new Date()) => chosen || dayOf(now);
/** Whether a bird is away on a day, as "12-31". */
export const away = (stays: ReadonlyMap<string, Season>, id: string, day: string) => { const s = stays.get(id); return Boolean(s) && !inSeason(s, day); };
