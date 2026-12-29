/** What a place adds to the leaderboard. `scripts/prepare.mjs` writes these for every place. */
export type Size = { /** Meters from the center to the edge. */ reach: number; /** Buildings that stand on the map. */ drawn: number; /** Buildings that the map data knows there. */ mapped: number; population: number };
/** Every way to rank people, in the order the page shows them. */
export const RANKINGS = ["land", "places", "buildings", "density", "population", "custom", "reach"] as const;
export type Ranking = (typeof RANKINGS)[number];

type Spot = { id: string; center: [number, number]; added?: string | null };
type Did = { added?: number; buildings?: number; bridges?: number };
type Person = { user: string; founder: boolean; places: { place: Spot; did: Did }[] };
export type Leader = { user: string; /** The places behind each score, by id, the one that counts most first. */ places: Record<Ranking, string[]>; /** How many buildings and bridges they improved in each place, by id. */ made: Record<string, number>; /** When they added their last place. */ last: string; scores: Record<Ranking, number> };

const DEGREE = 111_320, RAD = Math.PI / 180;

/** The land on these maps in km². A map is a square, twice its reach wide, and ground on two maps counts once. */
export function landOf(maps: { center: [number, number]; reach: number }[]): number {
  const boxes = maps.map(({ center: [lat, lon], reach }) => { const up = reach / DEGREE, side = up / Math.cos(lat * RAD); return { south: lat - up, north: lat + up, west: lon - side, east: lon + side }; });
  const lines = [...new Set(boxes.flatMap((b) => [b.south, b.north]))].sort((a, b) => a - b);
  let land = 0;
  // Between two neighboring lines, every map is a plain strip, so only their widths have to be joined.
  for (let i = 1; i < lines.length; i++) {
    const middle = (lines[i - 1] + lines[i]) / 2;
    let wide = 0, end = -Infinity;
    for (const b of boxes.filter((b) => b.south < middle && b.north > middle).sort((a, b) => a.west - b.west)) { wide += Math.max(0, b.east - Math.max(b.west, end)); end = Math.max(end, b.east); }
    land += (lines[i] - lines[i - 1]) * wide * Math.cos(middle * RAD);
  }
  return (land * DEGREE * DEGREE) / 1e6;
}

function kilometers([a, b]: [number, number], [c, d]: [number, number]) {
  const h = Math.sin(((c - a) * RAD) / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin(((d - b) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Contributors and what they score in every ranking, without the founder. */
export function leaders(people: Person[], sizes: Record<string, Size>): Leader[] {
  return people.filter((c) => !c.founder).map(({ user, places }) => {
    const own = places.filter((p) => p.did.added).map((p) => p.place).sort((a, b) => (a.added ?? "9999").localeCompare(b.added ?? "9999")), known = own.flatMap((p) => (sizes[p.id] ? [{ center: p.center, ...sizes[p.id] }] : []));
    const by = (of: (s: Size) => number) => [...own].sort((a, b) => (sizes[b.id] ? of(sizes[b.id]) : 0) - (sizes[a.id] ? of(sizes[a.id]) : 0)).map((p) => p.id), made = ({ did }: { did: Did }) => (did.buildings ?? 0) + (did.bridges ?? 0), dense = (s: Size) => s.mapped / ((2 * s.reach) / 1000) ** 2;
    const ends = own.flatMap((a, i) => own.slice(i + 1).map((b) => ({ a, b, far: kilometers(a.center, b.center) }))).reduce<{ a: Spot; b: Spot; far: number } | null>((most, x) => (x.far > (most?.far ?? 0) ? x : most), null);
    const sum = (of: (s: Size) => number) => known.reduce((n, s) => n + of(s), 0);
    return {
      user,
      places: {
        land: by((s) => s.reach), places: own.map((p) => p.id), buildings: by((s) => s.drawn), density: by(dense), population: by((s) => s.population),
        custom: places.filter((p) => made(p) > 0).sort((a, b) => made(b) - made(a)).map((p) => p.place.id),
        reach: ends ? [ends.a.id, ends.b.id, ...own.filter((p) => p !== ends.a && p !== ends.b).map((p) => p.id)] : own.map((p) => p.id),
      },
      made: Object.fromEntries(places.flatMap((p) => (made(p) > 0 ? [[p.place.id, made(p)]] : []))),
      last: own.at(-1)?.added ?? "9999",
      scores: {
        land: landOf(known), places: own.length, buildings: sum((s) => s.drawn), population: sum((s) => s.population),
        density: Math.max(0, ...known.map(dense)),
        custom: places.reduce((n, p) => n + made(p), 0),
        reach: ends?.far ?? 0,
      },
    };
  });
}

/** What each place counts for in every ranking, by id, so the globe can show it. */
export function heights(people: Person[], sizes: Record<string, Size>): Record<string, Record<Ranking, number>> {
  const custom = new Map<string, number>();
  for (const { places } of people) for (const { place, did } of places) custom.set(place.id, (custom.get(place.id) ?? 0) + (did.buildings ?? 0) + (did.bridges ?? 0));
  return Object.fromEntries(Object.entries(sizes).map(([id, s]) => { const land = ((2 * s.reach) / 1000) ** 2; return [id, { land, places: 1, buildings: s.drawn, density: Math.round(s.mapped / land), population: s.population, custom: custom.get(id) ?? 0, reach: 1 }]; }));
}

/** Whether a place was on the map by a day, counted in days since 1970. The oldest places have no date, so they were there from the start. */
export const onMap = (added: string | null | undefined, day: number | null) => day === null || !added || Date.parse(added) / 864e5 <= day;

/** Everyone with a score in one ranking, the highest first. People who show the same whole number share a rank, and whoever got there first is listed first. */
export function ranked(people: Leader[], by: Ranking): (Leader & { rank: number })[] {
  const shown = (l: Leader) => Math.round(l.scores[by]), all = people.filter((l) => l.scores[by] > 0).sort((a, b) => shown(b) - shown(a) || a.last.localeCompare(b.last) || a.user.localeCompare(b.user));
  return all.map((l) => ({ ...l, rank: 1 + all.findIndex((x) => shown(x) === shown(l)) }));
}
