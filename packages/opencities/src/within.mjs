// Whether a place is part of a city, such as Flatbush in New York. One rule for every place, wherever it is: see "Is it part of a city?" in AGENTS.md.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { within } from "./engine/area-window.ts";

const ITEM = /^Q\d+$/;
const HOW = "Read the first sentence of its Wikipedia article. If it says the place is part of a city, add \"within\" to its place.json, else \"within\": null and \"alone\". \"Is it part of a city?\" in AGENTS.md shows both";

/** The size of a border, in square degrees at the equator. Only to say which of two is larger. */
const sizeOf = (border) => border.reduce((sum, r) => sum + Math.abs(r.reduce((n, [lat, lon], i) => { const [b, l] = r[(i + 1) % r.length]; return n + lon * b - l * lat; }, 0)) * Math.cos((r[0][0] * Math.PI) / 180), 0);
/** Whether a place has to say if it is part of another: its middle lies inside the other's border. A smaller border never holds a larger place, though the middle of New York lies in Manhattan's. */
const asks = (place, city) => place.within === undefined && city.within?.wikidata !== (place.wikidata ?? null) && Boolean(city.border?.length) && within(city.border, place.center) > 0 && !(place.border?.length && sizeOf(place.border) > sizeOf(city.border));

/** What is wrong with a place's answer, or whether it still needs one. `all` are the places on the map, each with its `border`. `day` and `link` say what is wrong with a day and a page, or null. */
export function checkWithin(place, all, { day, link }) {
  const said = [], { within: city, alone } = place, others = all.filter((o) => o.id !== place.id), me = { ...place, border: place.border ?? all.find((o) => o.id === place.id)?.border };
  if (place.part) return said; // The nameless rest of a city, in examples/, already says whose it is.
  const sourced = (x, name) => { for (const m of [link(x?.source, `The "source" of ${name}`), day(x?.checked)]) if (m) said.push(m.startsWith("needs") ? `${name} ${m}` : m); };
  if (city !== undefined && (typeof city !== "object" || Array.isArray(city))) said.push("\"within\" must name a city, or be null");
  else if (city) {
    if (typeof city.city !== "string" || !city.city.trim() || city.city.length > 80 || !ITEM.test(city.wikidata ?? "")) said.push("\"within\" needs the \"city\" and its \"wikidata\" item, such as Q60");
    sourced(city, "\"within\"");
    if (city.wikidata && city.wikidata === place.wikidata) said.push("can't be within itself");
    if (alone) said.push("has both \"within\" and \"alone\". Keep the one that is true");
    const parent = others.find((o) => o.wikidata && o.wikidata === city.wikidata), child = place.wikidata && others.find((o) => o.within?.wikidata === place.wikidata);
    if (parent?.within) said.push(`is within ${parent.name}, which is part of ${parent.within.city} itself. Name ${parent.within.city} instead, never a district in between`);
    if (child) said.push(`is part of ${city.city}, but ${child.id} says that it is within this place. Name ${city.city} there too, never a district in between`);
  } else if (city === null) sourced(alone, "\"alone\"");
  else {
    if (alone) said.push("\"alone\" needs \"within\": null beside it");
    const around = others.find((o) => asks(me, o));
    if (around) said.push(`lies inside the border of ${around.name} (${around.id}) and doesn't say whether it is part of that city. ${HOW}`);
  }
  // A new city can come after a district that is here already, and the check of a pull request looks only at what it changes.
  for (const o of others) if (asks(o, me)) said.push(`${o.id} lies inside this place's border and doesn't say whether it is part of it. That is about ${o.name}, not about this place. ${HOW}`);
  return said;
}

const kept = new Map(), read = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
/** Every place among these folders, with its border. Read once. A file that can't be read is left out here, and its own place's check names it. */
export function placesIn(folders) {
  const key = [process.cwd(), ...folders].join("\n");
  if (!kept.has(key)) kept.set(key, folders.flatMap((f) => {
    const place = read(join(f, "place.json"));
    if (!place || !Array.isArray(place.center)) return [];
    const { id, name, center, kind, wikidata, within } = place, rings = existsSync(join(f, "border.json")) ? read(join(f, "border.json"))?.rings : null;
    return [{ id, name, center, kind, wikidata, within, border: Array.isArray(rings) && rings.every((r) => Array.isArray(r) && r.length > 2 && r.every((p) => Array.isArray(p) && p.every(Number.isFinite))) ? rings : null }];
  }));
  return kept.get(key);
}

/** The first sentence or two of a place's Wikipedia article, and its address. In English, or in the first language that has one. Null when there is none, or it can't be read. */
export async function introOf(wikidata, ask) {
  if (!ITEM.test(wikidata ?? "")) return null;
  try {
    const { entities } = await ask(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetentities", ids: wikidata, props: "sitelinks", format: "json" })}`), links = entities?.[wikidata]?.sitelinks ?? {};
    const key = links.enwiki ? "enwiki" : Object.keys(links).find((k) => /^[a-z]{2,3}wiki$/.test(k));
    if (!key) return null;
    const host = `https://${key.slice(0, -4)}.wikipedia.org`, { title } = links[key];
    const { query } = await ask(`${host}/w/api.php?${new URLSearchParams({ action: "query", prop: "extracts", exintro: "1", explaintext: "1", exchars: "400", redirects: "1", titles: title, format: "json" })}`);
    const text = Object.values(query?.pages ?? {})[0]?.extract?.replace(/\s+/g, " ").trim();
    return text ? { text, source: `${host}/wiki/${encodeURIComponent(title.replaceAll(" ", "_")).replaceAll("%2C", ",")}` } : null;
  } catch { return null; }
}

/** What place.json keeps about it. `said` is what `--within` says, where "none" means that the place stands alone. Without it, a rebuild keeps the answer from before. `find` looks up the city, and `all` are the places on the map. */
export async function answerOf(said, place, old, { find, intro, today, all }) {
  if (!said) return old?.within === undefined ? {} : { within: old.within, ...(old.alone && { alone: old.alone }) };
  const source = intro?.source ?? `https://www.openstreetmap.org/${place.osm}`;
  if (/^none$/i.test(said.trim())) return { within: null, alone: { source, checked: today } };
  const city = await find(said), here = city?.wikidata && all.find((p) => p.wikidata === city.wikidata);
  if (!city?.wikidata) throw new Error(`No city called "${said}" was found. Write it as in --within "New York", or --within none if the place isn't part of a city.`);
  if (city.wikidata === place.wikidata) throw new Error(`${place.name} can't be within itself. Name the city around it, or use --within none.`);
  if (here?.within) throw new Error(`${here.name} is part of ${here.within.city} itself. Use --within "${here.within.city}", never a district in between.`);
  if (!here && (city.kind !== "city" || city.town === false || city.district)) throw new Error(`${city.name} isn't a city. Name the city itself, never a district, county, state or country, or use --within none if there is none.`);
  return { within: { city: here?.name ?? city.name, wikidata: city.wikidata, source, checked: today } };
}
