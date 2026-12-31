// Why what a pull request writes in the files of one place needs a person: a private home, a phone number, a closed map, a country's name, or somebody else's credit. by-rule.mjs and the trial in place-lane.mjs ask it, and only by-rule.mjs asks about new names. It only reads text that it is given.
import { closed } from "./buildings-lane.mjs";
import { privateIn } from "./findings.mjs";

const HOME = /\bprivate(ly owned)? (home|house|residence)\b|\bresidence of\b|\bhome of the [\w' -]+ family\b|\blives (here|in this)\b/i;
const MADE = /^places\/[^/]+\/[^/]+\/(facts|about|street|sights|road-facts)\.json$/;
const regionName = (lang, country) => { try { return new Intl.DisplayNames([lang], { type: "region" }).of(country.toUpperCase()); } catch { return null; } };
/** Translations that are the country's name rather than the place's, such as "Singapore" given as the country of Singapore. A landmark may name its country, as a national congress does, so only the place's name counts, and only when the English one has no country in it. */
export function countryNames(place, country) {
  const english = regionName("en", country), names = place?.names;
  if (!names || typeof names !== "object" || (english && String(place.name ?? "").includes(english))) return [];
  return Object.entries(names).flatMap(([lang, said]) => {
    const c = regionName(lang, country);
    said = typeof said === "object" ? said?.name : said;
    if (!c || c === country.toUpperCase() || typeof said !== "string") return [];
    const bare = said.trim().replace(/^(?:the )?(?:country|republic|state) of /i, ""), tail = said.trim().split(/[,，、(（]/).slice(1).map((t) => t.replace(/[)）]/g, "").trim());
    return bare === c || tail.includes(c) ? [`the place's name in "${lang}" is or ends with the country: ${said}`] : [];
  });
}

const byIn = (text) => { try { return JSON.parse(text).by; } catch { return undefined; } };
/** Why the files' contents need a person. `files` have a path and text, the ones that weren't read have none. `old` has main's text of them, by path: somebody who improves another person's building leaves that name in it. */
export function dataReasons(files, { id, fresh, author, country, before, old = new Map() }) {
  const reasons = [], read = new Map(files.filter((f) => typeof f.text === "string").map((f) => [f.path, f.text])), json = (path) => { try { return JSON.parse(read.get(path)); } catch { return undefined; } };
  const placePath = `places/${id}/place.json`, place = read.has(placePath) ? json(placePath) : undefined;
  if (read.has(placePath) && !place) reasons.push("place.json can't be read");
  if (place) {
    if (fresh && !(Array.isArray(place.maintainers) && place.maintainers.length && place.maintainers.every((m) => m?.toLowerCase() === author?.toLowerCase()))) reasons.push(`"maintainers" isn't only the pull request's author`);
    if (!Array.isArray(place.landmarks) || place.landmarks.length !== 5) reasons.push("place.json doesn't list five landmarks");
    reasons.push(...countryNames(place, country));
    // Another place that shares a style is checked against the places that use it, and "places" only checks the changed ones.
    if (!fresh && before && before.style !== place.style) reasons.push("it changes the place's style, which other places' checks depend on");
  }
  for (const [path, text] of read) {
    if (!path.startsWith("places/")) continue;
    // facts, about and street come from OpenStreetMap through a command, where a shop's own website may be a closed map's page. That isn't a source anyone used.
    const link = !MADE.test(path) && closed(text)[0];
    if (link) reasons.push(`${path} links to a closed map or site: ${link}`);
    if (HOME.test(text)) reasons.push(`${path} may be about a private home`);
    if (!path.endsWith(".json")) continue;
    const data = json(path);
    if (data === undefined) { reasons.push(`${path} can't be read`); continue; }
    const found = privateIn(data);
    if (found.length) reasons.push(`${path} may have a phone number or an email address, at ${found[0][0]}`);
    if (/\/(buildings|bridges|businesses|models)\//.test(path) && data?.by !== undefined && String(data.by).toLowerCase() !== author?.toLowerCase() && data.by !== byIn(old.get(path))) reasons.push(`"by" in ${path} isn't the pull request's author`);
  }
  return reasons;
}

/** The files that say what a building or a shop is called and where. The map also names homes after the people who live there, and such a name looks like any other. */
const NAMED = /^places\/[^/]+\/[^/]+\/(?:facts|street|about)\.json$/, MAP_ID = /^[nwr]\d+$/;
/** Fields whose words the site never shows as they are written: it links them, reads hours from them, or has its own word for each. Any other field counts as a name. */
const PLAIN = new Set(["kind", "cuisine", "level", "hours", "entry", "website", "record", "checked", "read", "source", "license", "timeZone", "in", "buried"]);
/** Fields that the site or its tools for agents pass on as written, with what can't hold anybody's name. A use of "yes" is never shown. */
const HARMLESS = { use: /^yes$/, year: /^\P{L}*$/u, wikidata: /^Q\d+(;Q\d+)*$/ };
/** The names, addresses and other free text in such a file, by map id, added to `all`. What stands outside every building, such as a neighborhood, is under "". */
function namesIn(data, all = new Map(), id = "", field = "") {
  if (typeof data === "string") { if (!PLAIN.has(field) && !(Object.hasOwn(HARMLESS, field) && HARMLESS[field].test(data)) && !(MAP_ID.test(field) && data === "bridge")) all.set(id, (all.get(id) ?? new Set()).add(data)); }
  else if (Array.isArray(data)) for (const x of data) namesIn(x, all, id, field);
  else if (data && typeof data === "object") for (const [k, x] of Object.entries(data)) namesIn(x, all, MAP_ID.test(k) ? k : typeof data.id === "string" ? data.id : id, k);
  return all;
}
/** Files of a place that don't have to be looked through for new names, because they hold only places on the map. Every other one is, so a new kind of file is safe on its first day. Buildings, bridges and businesses are too: a change of nothing else lands as a small change and never comes here, so these came with something that only a rule lets through. */
const NAMELESS = /^places\/[^/]+\/[^/]+\/(?:border|sites)\.json$/;
/** Fields for whoever looks after the files, which the site never shows as a name: credits, and remarks on how something was made. */
const REMARKS = new Set(["sources", "source", "shapeSources", "license", "by", "maintainers", "checked", "read", "notes", "about"]);
/** Text that somebody could read as a name, or a phone number. Colors, map ids and the words that only our own code reads, such as `opera-garnier` or `deckPaths`, aren't. */
const wordy = (s) => /^\+\d[\d ()-]{7,}$/.test(s) || /\p{L}/u.test(s) && !/^#[0-9a-f]{3,8}$/i.test(s) && !MAP_ID.test(s) && !/^[a-z0-9][A-Za-z0-9-]*$/.test(s);
/** Every text in a file but the remarks, also the names of its fields, because a name can be one. */
function textsIn(data, all = new Set()) {
  if (typeof data === "string") { if (wordy(data)) all.add(data); }
  else if (Array.isArray(data)) for (const x of data) textsIn(x, all);
  else if (data && typeof data === "object") for (const [k, x] of Object.entries(data)) if (!REMARKS.has(k)) { if (wordy(k)) all.add(k); textsIn(x, all); }
  return all;
}
const parse = (text) => { try { return JSON.parse(text ?? "null"); } catch { return undefined; } };
/** The largest files. Their models have ids that can look like a phone number, so only new text in them counts. */
export const LARGE = /^places\/[^/]+\/[^/]+\/(?:scene|road-facts|rails)\.json$/;
/** Main's own facts of the place, whose names are known already. by-rule.mjs hands them over even when the pull request leaves that file alone. */
export const factsPath = (path) => /^places\/[^/]+\/[^/]+\//.exec(path)?.[0] + "facts.json";
/** Why the names of buildings and shops need a person: one gains a name, an address or other free text that main doesn't have for it, and only somebody who looks can tell whether that is a home. The answer has its map id and never the name, because everybody can read it. */
export function namedAnew(files, old) {
  const had = new Map(), mine = files.filter((f) => NAMED.test(f.path));
  for (const { path } of mine) try { namesIn(JSON.parse(old.get(path) ?? "null"), had); } catch { /* main has no names there that count */ }
  for (const { path, text } of mine) {
    let now;
    try { now = namesIn(JSON.parse(text ?? "")); } catch { return `${path} can't be read`; }
    for (const [id, names] of now) if ([...names].some((n) => !had.get(id)?.has(n))) return `${path} has a new name, address or description${MAP_ID.test(id) ? ` for ${id}` : ""}, and somebody has to see that it isn't a private home`;
  }
  // What the other files say may be anywhere in main's files of that place.
  const known = new Set();
  for (const text of old.values()) textsIn(parse(text), known);
  for (const { path, text } of files) {
    if (!/^places\/.*\.json$/.test(path) || NAMED.test(path) || NAMELESS.test(path)) continue;
    const data = typeof text === "string" ? parse(text) : undefined;
    if (data === undefined) return `${path} can't be read`;
    if ([...textsIn(data)].some((t) => !known.has(t))) return `${path} has a new name or other text, and somebody has to see that it isn't a private home`;
  }
  return null;
}
