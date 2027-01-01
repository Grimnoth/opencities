// How to look up a place for the shared map. Any real place belongs on it.
import { boxOf, METERS, simplify } from "./geo.mjs";
import { LANGUAGES, reads } from "./languages.mjs";
import { getJson } from "./net.mjs";

/** One line for `place.json` about what a place is. Anybody can build any real place, so this never says no. */
export function aboutPlace({ name, kind, population = null, town = true, national = false }) {
  if (national) return `${name} is a protected national or major park.`;
  if (kind === "city" && population) return `${name} has about ${population.toLocaleString("en-US")} people.`;
  return kind === "city" && town ? `${name} is a city, a town or a village.` : `${name} is a real place on OpenStreetMap.`;
}

const TOWNS = new Set(["city", "town", "village", "borough", "suburb", "municipality", "hamlet", "quarter", "neighbourhood", "statistical", "city_district", "county"]);
const PARTS = new Set(["borough", "suburb", "quarter", "neighbourhood", "city_district"]);
/** National parks and wilderness areas: classes 1 and 2 of the international list of protected areas. */
export const isPark = (r) => { const t = r.extratags ?? {}; return r.type === "national_park" || t.boundary === "national_park" || (t.boundary === "protected_area" && /^(1|1a|1b|2)$/i.test(t.protect_class ?? "")) || /national[ _]park/i.test(t.protection_title ?? ""); };
/** Tokyo is a province on the map, linked to the city it is. */
const isTown = (r) => (TOWNS.has(r.addresstype) || /^(city|town)$/.test(r.extratags?.linked_place ?? "")) && (r.category === "place" || r.category === "boundary");
/**
 * Whether an entry on the map is a whole district or province around a town, and not the town: its people, its name in other languages and its border are then those of a far larger area.
 * A district that is also a city says so with `linked_place`. British cities such as Glasgow and York don't, so there it says nothing. Of 440 places looked up on December 31, 2026, this named 15 of 15 wrong ones, two more on main, and Cape Town by mistake.
 */
export const isDistrict = (r) => ["county", "state_district", "province", "state"].includes(r.addresstype) && !r.extratags?.linked_place && r.address?.country_code !== "gb";
/** The town to build. The search often finds a district first when it shares the town's name, so a town of that name inside it goes first. */
export function townIn(towns) {
  const first = towns.find(people) ?? towns[0];
  if (!first || !isDistrict(first)) return first;
  const [south, north, west, east] = (first.boundingbox ?? []).map(Number), own = towns.filter((t) => !isDistrict(t) && slug(t.name) === slug(first.name) && t.lat >= south && t.lat <= north && t.lon >= west && t.lon <= east);
  return own.find(people) ?? own[0] ?? first;
}
const people = (r) => parseInt((r.extratags?.population ?? "").replace(/[ ,.]/g, ""), 10) || null;
const search = (q) => getJson(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: "8", extratags: "1", addressdetails: "1", "accept-language": "en" })}`);

/** Hong Kong, Macau, the U.S. Virgin Islands and the two halves of Saint Martin have country codes of their own, which the map leaves out. The code decides the folder, the side of the road and the name in each language. The island is one place, so search finds it under both of its names. */
const OWN = { "CN-HK": { code: "hk", country: "Hong Kong SAR, China", region: null }, "CN-MO": { code: "mo", country: "Macau SAR, China", region: null }, "US-VI": { code: "vi", country: "U.S. Virgin Islands", region: null }, "FR-MF": { code: "mf", country: "Saint Martin and Sint Maarten", region: null }, "NL-SX": { code: "sx", country: "Saint Martin and Sint Maarten", region: null } };
export const countryOf = (a) => (OWN[a["ISO3166-2-lvl3"]] ?? OWN[a["ISO3166-2-lvl4"]] ?? { code: a.country_code ?? "xx", country: a.country ?? null, region: a.state ?? a.province ?? a.region ?? null });

/** Open country: protected areas of any class, mountains, lakes, forests, islands, ruins and spots without houses. */
const isWild = (r) => { const t = r.extratags ?? {}; return t.boundary === "protected_area" || /^(natural|waterway|geological|mountain_pass)$/.test(r.category) || (r.category === "boundary" && r.type !== "administrative") || (r.category === "place" && /^(island|islet|archipelago|locality|sea|ocean)$/.test(r.type)) || (r.category === "leisure" && /^(park|nature_reserve|garden|common)$/.test(r.type)) || (r.category === "landuse" && /^(forest|meadow|farmland|grass|vineyard|orchard)$/.test(r.type)) || (r.category === "historic" && /^(archaeological_site|ruins|battlefield)$/.test(r.type)); };
/**
 * The engine draws two kinds of places, and everything gets the nearer one. A park has peaks, waterfalls, hiking paths and a wide map. Everything else is a city,
 * also a campus, a whole region, and an island whose people the map counts.
 */
export const kindOf = (r, wantsPark) => isTown(r) && !(wantsPark && isPark(r)) ? "city" : isPark(r) || (isWild(r) && !people(r)) ? "park" : "city";
/** What the search found that was asked for. A town goes before a street or a mountain of the same name, unless it is in another country than the best match: "Mount Etna" is the volcano, not the village in Indiana. */
export function bestOf(found, wantsPark) {
  const first = found[0], wild = first && !isTown(first) && isWild(first), towns = found.filter((r) => isTown(r) && !(wild && r.address?.country_code !== first.address?.country_code));
  return (wantsPark && found.find(isPark)) || townIn(towns) || (wild && first) || found.find(isPark) || first;
}

/** Finds a place by name in OpenStreetMap, with its people count from OpenStreetMap or Wikidata. */
export async function lookUp(query) {
  const wantsPark = /\b(park|parc|parque|parco|nationalpark)\b/i.test(query);
  const hit = bestOf(await search(query), wantsPark);
  if (!hit) return null;
  const kind = kindOf(hit, wantsPark);
  const wikidata = hit.extratags?.wikidata ?? null;
  let population = people(hit), populationSource = population ? `https://www.openstreetmap.org/${hit.osm_type}/${hit.osm_id}` : null;
  if (!population && wikidata && kind === "city") {
    const item = await getJson(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetclaims", entity: wikidata, property: "P1082", format: "json" })}`).catch(() => null);
    const year = (c) => c.qualifiers?.P585?.[0]?.datavalue?.value?.time ?? "";
    const best = (item?.claims?.P1082 ?? []).filter((c) => c.mainsnak.datavalue).sort((a, b) => Number(b.rank === "preferred") - Number(a.rank === "preferred") || year(b).localeCompare(year(a)))[0];
    if (best) [population, populationSource] = [Math.round(Number(best.mainsnak.datavalue.value.amount)), `https://www.wikidata.org/wiki/${wikidata}`];
  }
  const a = hit.address ?? {}, city = a.city ?? a.municipality;
  // Only a hint: maps name the parts of a city differently from place to place.
  const around = PARTS.has(hit.addresstype) && city && slug(city) !== slug(hit.name) ? city : null;
  return { name: hit.name, around, whole: kind === "city" && isDistrict(hit), district: PARTS.has(hit.addresstype) || hit.addresstype === "county", ...countryOf(a), center: [Number(hit.lat), Number(hit.lon)], kind, town: isTown(hit), national: kind === "park" && isPark(hit), population, populationSource, wikidata, osm: `${hit.osm_type}/${hit.osm_id}` };
}

/** The place that already shows this one under another name, such as `us/yosemite` for "Yosemite National Park". Another part of a large park or island, past the edge of that map, is a place of its own, if someone chose it with `--at`. `all` holds [folder, place.json]. */
export const copyOf = (all, osm, at = null) => all.find(([, p]) => p.osm === osm && (!at || Math.max(Math.abs(at[0] - p.center[0]), Math.abs(at[1] - p.center[1]) * Math.cos((at[0] * Math.PI) / 180)) * METERS < p.reach)) ?? null;

/** What other languages call a place and its region, from OpenStreetMap. The site has a file for each of these languages. */
export async function namesOf(osm, languages = LANGUAGES) {
  const names = {}, [type, id] = osm.split("/");
  for (const l of languages) {
    const [hit] = await getJson(`https://nominatim.openstreetmap.org/lookup?${new URLSearchParams({ osm_ids: `${type[0].toUpperCase()}${id}`, format: "jsonv2", addressdetails: "1", "accept-language": l === "zh" ? "zh-Hans,zh-CN,zh" : l })}`), a = hit?.address ?? {};
    // The free service takes one question a second.
    await new Promise((r) => setTimeout(r, 1100));
    const region = countryOf(a).region;
    if (hit?.name && reads(hit.name, l)) names[l] = { name: hit.name.replace(/ \([^)]*\)$/, ""), region: reads(region, l) ? region : undefined };
  }
  return names;
}

/** The most points a border may have, as `npm run check` allows. */
const MOST = 4000;
/** Makes a border with too many points simpler, a little at a time, and leaves the others as they are. A municipality can be far wider than its map, with a long border through the mountains. */
export function lighten(rings, most = MOST) {
  const count = (list) => list.reduce((n, r) => n + r.length, 0);
  let light = rings;
  for (let off = 25; count(light) > most && off < 1000; off *= 1.25) {
    light = rings.map((r) => {
      const wide = METERS * Math.cos((r[0][0] * Math.PI) / 180), flat = r.map(([lat, lon], i) => [lon * wide, lat * METERS, i]), s = simplify(flat, off);
      return s.length > 2 ? s.map(([, , i]) => r[i]) : r;
    });
  }
  return light;
}

/** A place's real border from OpenStreetMap, so roaming changes cities where the cities do. Only the parts near the map are kept. */
export async function borderOf(osm, { center: [lat, lon], reach }) {
  const [type, id] = osm.split("/");
  const [hit] = await getJson(`https://nominatim.openstreetmap.org/lookup?${new URLSearchParams({ osm_ids: `${type[0].toUpperCase()}${id}`, format: "jsonv2", polygon_geojson: "1", polygon_threshold: "0.0002" })}`), shape = hit?.geojson;
  if (!/Polygon$/.test(shape?.type)) return null;
  const up = reach / METERS, side = up / Math.cos((lat * Math.PI) / 180);
  const rings = (shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates).flat().map((r) => r.slice(0, -1).map(([x, y]) => [Math.round(y * 1e5) / 1e5, Math.round(x * 1e5) / 1e5]))
    .filter((r) => { const [s, w, n, e] = boxOf(r); return s < lat + up && n > lat - up && w < lon + side && e > lon - side; });
  return rings.length ? { source: `https://www.openstreetmap.org/${osm}`, checked: new Date().toISOString().slice(0, 10), rings: lighten(rings) } : null;
}

/** How many Wikipedias write about each Wikidata entry, which tells a landmark from a rock with a name. */
export async function fameOf(ids) {
  const fame = {}, all = [...new Set(ids)].filter((q) => /^Q\d+$/.test(q));
  for (let i = 0; i < all.length; i += 50) {
    const { entities } = await getJson(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetentities", ids: all.slice(i, i + 50).join("|"), props: "sitelinks", format: "json" })}`);
    for (const [q, e] of Object.entries(entities ?? {})) fame[q] = Object.keys(e.sitelinks ?? {}).filter((k) => /wiki$/.test(k) && k !== "commonswiki").length;
  }
  return fame;
}

/** Where to center the map: "lat, lon", or the name of a spot such as "Yosemite Village". */
export async function spot(text) {
  const n = text.split(",").map(Number);
  if (n.length === 2 && n.every(Number.isFinite)) return n;
  const [hit] = await search(text);
  if (!hit) throw new Error(`Nothing called "${text}" was found.`);
  return [Number(hit.lat), Number(hit.lon)];
}

/** The furthest a map may reach from its center, in meters. Trees are saved as half meters in 16 bits, which end just past 16 km, and the ground is drawn 5% wider than the map. */
export const FURTHEST = 15_000;
/** Meters from the center to the edge of the map. Larger places get larger maps. */
export const reachOf = ({ kind, population }) => (kind === "park" ? 6000 : Math.round(Math.min(6000, Math.max(1500, 1000 * Math.sqrt((population || 5000) / 3000))) / 100) * 100);
export const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
