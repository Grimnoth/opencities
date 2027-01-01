import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { measure, styleFor } from "../engine/explore/signs/index.js";
import { insideOf, METERS } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";
import { ROADS } from "./roads.mjs";
import { stationQuery, stationsFrom, systemsIn } from "./stations.mjs";

const streets = [...Object.keys(ROADS).filter((k) => !k.startsWith("motorway") && k !== "access"), "service", "road"];
const raised = (v) => v && v !== "no";
const districts = { "us/honolulu": "Waikiki", "us/new-orleans": "French Quarter" };
// The standalone builder runs without TypeScript. The tests compare this with PLATED.
export const plated = new Set(["fr/paris", "gb/london", "nl/amsterdam", "us/new-york"]);
export const twoLines = (style) => ["generic", "new-orleans", "hong-kong", "korea", "seoul", "tokyo", "osaka", "dublin", "helsinki", "kuala-lumpur", "brussels", "wellington", "athens", "bangkok", "mumbai", "jerusalem", "dubai", "taipei", "macau", "beijing", "shanghai"].includes(style);
const mapped = new Set(["san-francisco", "los-angeles", "new-orleans", "korea", "berlin", "tokyo", "hong-kong", "waikiki", "chicago"]);
// A library example isn't evidence for a city-wide design. See signs/DISTRICTS.md.
const cityPlates = new Set([
  "honolulu", "new-york", "london", "paris", "lisbon", "rome", "venice", "florence", "madrid", "barcelona", "amsterdam",
  "vienna", "prague", "budapest", "copenhagen", "stockholm", "helsinki", "brussels", "dublin", "edinburgh", "liverpool",
  "athens", "istanbul", "zurich", "boston", "philadelphia", "washington-dc", "seattle", "portland", "miami-beach",
  "beverly-hills", "santa-fe", "savannah", "toronto", "montreal", "vancouver", "mexico-city", "havana", "san-juan",
  "singapore", "bangkok", "taipei", "shanghai", "beijing", "macau", "mumbai", "jerusalem", "buenos-aires", "rio-de-janeiro",
  "sydney", "wellington", "cape-town", "warsaw", "osaka", "seoul", "sao-paulo", "ottawa", "calgary", "brasilia",
  "oakland", "redwood-city", "bandung", "kuala-lumpur", "krakow", "gdansk",
]);

export function signPlace(folder, place) {
  const path = place.id === "au/sydney" ? new URL("./sydney-sign-border.json", import.meta.url) : join(folder, "border.json");
  if (!existsSync(path)) return place;
  const rings = JSON.parse(readFileSync(path, "utf8")).rings.map((ring) => insideOf(ring, .002));
  return { ...place, contains: (at) => rings.reduce((hit, ring) => hit !== ring(at), false) };
}

// A district with its own signs need not contain the center of the map.
export function signStyle({ center, id, kind, contains }, at) {
  if (kind === "park" || plated.has(id)) return;
  const [country, city] = (id ?? "").split("/");
  const own = styleFor({ city: districts[id] ?? city, country }) ?? styleFor({ lat: center[0], lon: center[1], country });
  if (own && !mapped.has(own)) {
    if (!cityPlates.has(own)) return "generic";
    if (own === "portland" && center[1] > -120) return "generic";
    return at && contains && !contains(at) ? "generic" : own;
  }
  if (!own || (at && styleFor({ lat: at[0], lon: at[1], country }) !== own)) return "generic";
  // The regional box also covers independent cities, including Culver City and West Hollywood.
  if (own === "los-angeles" && (id !== "us/los-angeles" || (at && contains && !contains(at)))) return "generic";
  return own;
}

export const latin = (s) => /\p{Script=Latin}/u.test(s) && /^[\p{Script=Latin}\p{M}\p{N}\p{P}\p{Zs}]+$/u.test(s);
const han = /\p{Script=Han}/u, hangul = /\p{Script=Hangul}/u;

function plainNames(t, name, country) {
  const clean = (s) => s?.trim().replace(/\s+/g, " ");
  const roman = (s) => s && latin(s) && streetName(s, "generic", country);
  // The first line is the name the map gives, in every country. Mumbai's map adds the street's other name in brackets.
  let local = country === "in" ? name.replace(/\s*\([^()]*\)$/, "") : name, english;
  if (latin(local)) return [local];
  // Split only at a change of alphabet, not at a number or within a word.
  if (/\p{Script=Latin}/u.test(local)) {
    for (const gap of local.matchAll(/\s*[-–—/|(（]\s*|\s+/gu)) {
      const a = local.slice(0, gap.index).trim(), b = local.slice(gap.index + gap[0].length).replace(/[)）]$/, "").trim();
      const [native, other] = latin(a) ? [b, a] : [a, b];
      if (/\p{L}/u.test(native) && !/\p{Script=Latin}/u.test(native) && roman(other) && /\p{Script=Latin}.*\p{Script=Latin}/u.test(other)) {
        local = native; english = other;
        break;
      }
    }
  }
  const keys = Object.keys(t).filter((k) => /^name:[a-z]{2,3}(?:-Latn|_rm)$/i.test(k)).sort();
  for (const [rank, s] of [t["name:en"], t.int_name, english, ...keys.map((k) => t[k])].map(clean).entries()) {
    if (s !== local && roman(s)) return [local, s, rank];
  }
  return [local];
}

/** The map sometimes puts both lines in `name`, with either one first. */
function lettering(style, t, country) {
  const name = t.name.trim().replace(/\s+/g, " "), tag = (k) => t[`name:${k}`]?.trim();
  if (style === "generic") return plainNames(t, name, country);
  if (!twoLines(style)) return [name];
  const roman = (...keys) => keys.map(tag).find((s) => s !== name && streetName(s, style, country) && latin(s));
  if (style === "new-orleans") return [name, roman("fr")];
  if (style === "dublin") {
    if (!streetName(name, style, country)) return [];
    const irish = roman("ga");
    return irish ? [irish, name] : [name, roman("en")];
  }
  if (style === "helsinki") return [name, roman("sv")];
  if (style === "kuala-lumpur") {
    const former = t.old_name?.trim();
    return [name, former && latin(former) && former.toUpperCase() !== name.toUpperCase() ? former : undefined];
  }
  if (style === "brussels" && latin(tag("fr") ?? "") && latin(tag("nl") ?? "")) return [tag("fr"), tag("nl")];
  if (style === "wellington") return [name, roman("mi")];
  if (style === "mumbai" && latin(name) && /\p{Script=Devanagari}/u.test(tag("mr") ?? "")) {
    const [english] = plainNames(t, name, country);
    if (!streetName(english, style, country)) return [];
    const [marathi] = plainNames(t, tag("mr"), country);
    return streetName(marathi, style, country) ? [marathi, english] : [english];
  }
  if (!mapped.has(style) && style !== "seoul" && style !== "osaka") return plainNames(t, name, country);
  if (style === "tokyo" || style === "osaka") {
    if (!latin(name)) for (const [rank, key] of ["en", "ja_rm", "ja-Latn"].entries()) {
      const other = roman(key);
      if (other) return [name, other, rank];
    }
    return [name];
  }
  const hk = style === "hong-kong", local = hk ? han : hangul;
  const native = (s) => s && local.test(s) && !/\p{Script=Latin}/u.test(s);
  if (hk) {
    const pair = name.match(/^([\p{Script=Han}·]+)[\s/(-]*(\p{Script=Latin}.*?)[)]?$/u)
      ?? name.match(/^(\p{Script=Latin}.*?)[\s/(-]*([\p{Script=Han}·]+)[)]?$/u);
    if (pair && latin(pair[2])) return [pair[1], pair[2]];
    if (pair && latin(pair[1])) return [pair[2], pair[1]];
  }
  const own = native(name) ? name : (hk ? ["zh", "zh-Hant", "yue"] : ["ko"]).map(tag).find(native);
  const english = latin(name) ? name : hk ? roman("en") : roman("en", "ko-Latn", "ko_rm");
  return own ? [own, english] : [english];
}

// A bridge or tunnel approach sometimes has the same name without the map tag.
const approaches = {
  fr: /^(?:Pont|Petit-Pont|Entrée|Sortie|Souterrain|Résidence|Rampe|Tunnel) /i,
  pl: /^(?:most|tunel|wiadukt|estakada|łącznica) /iu,
  cz: /^(?:most|tunel|nájezd|sjezd) | (?:most|tunel)$/iu,
  it: /^(?:ponte|viadotto|galleria|rampa|sottopasso|svincolo) /i,
  pt: /^(?:ponte|viaduto|túnel|acesso) /iu,
  th: /^(?:สะพาน|อุโมงค์|ทางขึ้น|ทางลง|ทางลาด)/u,
  ie: /^(?:Bridge of|Droichead) /iu,
  in: / (?:flyover|overbridge|underpass|पुल|पूल|उड्डाणपूल|भुयारी मार्ग)$/iu,
  iq: /^(?:جسر|نفق|مجسر|مخرج|مدخل) /u,
  il: /^(?:גשר|מנהרת|מחלף|جسر|نفق) /u,
  hk: /(?:橋|隧道|交匯處|迴旋處|地下行車道|通道|繞道)$/u,
  // Tokyo also names planning routes, turn lanes and junctions.
  jp: /(?:橋|隧道|線(?:支線\d+)?|[0-9]号|[0-9]番|交差点|レーン|降車場|地下道|散歩道|遊歩道路?|商栄会)$/u,
};
export const english = new Set(["us", "gb", "ca", "au", "nz", "ie", "in", "sg", "hk", "za"]);
// Some older street queries included named approaches and country labels.
// Omit the whole crossing rather than inventing a shorter inscription.
const brazil = /^(?:ponte|viaduto|túnel|passarela|alça|acesso|saída) |^(?:(?:avenida|rua|praça|alameda|travessa|largo) )?(?:república d[oa] )?(?:Brasil|Peru|Portugal|Uruguai|México|Venezuela|Chile|Argentina|Estados Unidos|Colômbia|Bolívia|Japão|Alemanha|Itália)$/iu;
const exclusions = {
  "kuala-lumpur": /^(?:jambatan|terowong|susur|jalan layang|lebuh ?raya) | (?:flyover|tunnel|bridge)$/iu,
  helsinki: /(?:silta|tunneli|ramppi|bron|tunneln)$/iu,
  gdansk: /^kładka /iu,
  brasilia: brazil, "sao-paulo": brazil, "rio-de-janeiro": brazil,
  ottawa: /^(?:pont|passerelle|tunnel) /iu,
  toronto: /^(?:Canada Boulevard|Portugal Square)$/iu,
  warsaw: /^Polska$/iu,
  seoul: /(?:교량|터널|지하차도|고가차도|나들목|분기점|교)$/u,
};
function streetName(s, style, country) {
  if (!s || s.length > 60 || !/\p{L}/u.test(s) || /[()[\]{}（）【】;<>!！\p{C}]/u.test(s.replace(/[\u200c\u200d]/g, ""))) return false;
  if (/(?<!\p{N})\/|\/(?!\p{N})/u.test(s)) return false;
  // Keep 42nd Street, Avenue 26 and dates, but not a route reference.
  if (/^(?:[A-Za-z]{1,2}|[A-Z]{2}[- ]?[A-Z]|Route|Highway|US Route|Interstate)[- .]*\p{N}+\p{L}?$/u.test(s)) return false;
  if (approaches[country]?.test(s) || exclusions[style]?.test(s)) return false;
  if (!english.has(country)) return true;
  if (/^(?:pier|fort|building|lot|gate|alley)\b.*\d+\s*[a-z]?$/i.test(s)) return false;
  if (/^(?:unnamed road|private (?:road|drive)|parking lot)$|\b(?:private|driveway|parking garage|access road|service road|turnaround|entrance|exit|ramp)$/i.test(s)) return false;
  if (/\b(?:station arcade|roundabout|tunnel|bridge(?: approach)?)$|\b(?:expressway|freeway)(?: (?:north|south|east|west))?$/i.test(s)) return false;
  return style === "generic" || !/\b(?:trail|footpath|building|house|estate)$/i.test(s);
}

function publicStreet(t, country) {
  if (!t.name || !streets.includes(t.highway) || raised(t.bridge) || raised(t.tunnel) || t.area === "yes" || t.indoor === "yes" || t.building) return false;
  if (t.highway.endsWith("_link") || raised(t.ramp)) return false;
  if (t["name:signed"] === "no" || t.noname === "yes" || ((t.highway === "service" || t.service) && t.service !== "alley")) return false;
  if (t.service === "alley" && /^(?:\p{L}+\s*[-#]?\s*)?\p{N}+\p{L}?$/u.test(t.name.trim())) return false;
  if (["private", "customers", "no"].includes(t.access) && !["yes", "designated", "permissive"].includes(t.foot)) return false;
  // Only residents drive in many old towns, such as Lisbon's Alfama, but their streets have signs.
  if (english.has(country) && [t.motor_vehicle, t.vehicle].includes("private")) return false;
  if (t.ref && t.ref === t.name && /\p{N}/u.test(t.name)) return false;
  return t.highway !== "pedestrian" || !english.has(country) || !/\b(?:path|park walk|garden walk|walkway|stairs|park loop|trail|footpath)$/i.test(t.name);
}

// A street runs both ways. Double the angle before averaging, so opposite arms agree.
function bearing(arms) {
  let east = 0, north = 0;
  for (const a of arms) { east += Math.sin(2 * a); north += Math.cos(2 * a); }
  return (Math.round(Math.atan2(east, north) * 900 / Math.PI) + 1800) % 1800 / 10;
}

// A name can recur across Dublin. Share spellings only along connected pieces of one street.
function dublinStreets(ways) {
  const streets = new Map(), groups = new Map(), spellings = new Map();
  for (const way of ways) {
    if (!publicStreet(way.tags ?? {}, "ie")) continue;
    const [full, other] = lettering("dublin", way.tags, "ie");
    if (!full) continue;
    const name = other ?? full, nodes = streets.get(name) ?? new Map();
    if (other) spellings.set(way, full);
    streets.set(name, nodes);
    for (const id of way.nodes) {
      const pieces = nodes.get(id) ?? [];
      pieces.push(way);
      nodes.set(id, pieces);
    }
  }
  for (const [name, nodes] of streets) for (const [id] of nodes) {
    const street = { name, variants: new Map(), count: 0 }, pending = [id];
    while (pending.length) {
      const node = pending.pop(), pieces = nodes.get(node);
      if (!pieces) continue;
      nodes.delete(node);
      for (const way of pieces) if (!groups.has(way)) {
        groups.set(way, street);
        pending.push(...way.nodes);
      }
    }
  }
  // Count once per way, in ID order so ties don't depend on the traversal.
  for (const [way, full] of spellings) {
    const street = groups.get(way);
    if (!street) continue;
    const count = (street.variants.get(full) ?? 0) + 1;
    street.variants.set(full, count);
    if (count > street.count) { street.full = full; street.count = count; }
  }
  return groups;
}

/** Only a shared node counts. Lines that cross on the map can be on different levels. */
export function cornersFrom(ways, place) {
  const { center: [lat, lon], reach } = place, style = signStyle(place);
  if (!style) return { names: [], nodes: [], corners: [] };
  const wide = METERS * Math.cos(lat * Math.PI / 180), here = (a, b) => Math.abs(a - lat) * METERS <= reach && Math.abs(b - lon) * wide <= reach;
  const at = new Map(), country = place.id?.split("/")[0];
  const second = new Map([[style, new Map()], ["generic", new Map()]]);
  const ordered = ways.slice().sort((a, b) => a.id - b.id);
  const dublin = style === "dublin" && dublinStreets(ordered);
  function label(way, look) {
    if (look === "dublin") {
      const street = dublin.get(way);
      if (!street?.full) return street?.name;
      const key = `${street.name}\0${street.full}`;
      second.get(look).set(key, street);
      return key;
    }
    const t = way.tags;
    const [full, other, rank = 0] = lettering(look, t, country);
    if (!streetName(full, look, country)) return;
    // A whole dedication can take four meters. Use a mapped short name or leave it out.
    if (mapped.has(look) && measure(look, { name: full, name2: other }).width > 2.5) {
      const short = t.short_name?.trim();
      if (!twoLines(look) && streetName(short, look, country) && measure(look, { name: short }).width <= 2.5) return short;
      return;
    }
    const translations = second.get(look);
    if (other !== full && streetName(other, look, country)) {
      // A former name can apply to just one stretch, not the whole modern road.
      if (look === "kuala-lumpur") {
        const key = `${full}\0${other}`;
        translations.set(key, { full, name: other });
        return key;
      }
      const previous = translations.get(full);
      const companion = look === "jerusalem" && (/\p{Script=Hebrew}/u.test(full) ? t["name:ar"] : t["name:he"])?.trim();
      const third = companion && streetName(companion, look, country) &&
        (/\p{Script=Hebrew}/u.test(full) ? /\p{Script=Arabic}/u : /\p{Script=Hebrew}/u).test(companion) ? companion : undefined;
      if (!previous || rank < previous.rank || (rank === previous.rank && third && !previous.third)) translations.set(full, { full, name: other, rank, third });
    }
    return full;
  }
  for (const way of ordered) {
    const { nodes, geometry, tags: t = {} } = way;
    if (!publicStreet(t, country)) continue;
    const labels = new Map();
    nodes.forEach((id, i) => {
      const p = geometry[i];
      if (!p || !here(p.lat, p.lon)) return;
      if (!at.has(id)) {
        const look = style === "generic" ? style : signStyle(place, [Number(p.lat.toFixed(6)), Number(p.lon.toFixed(6))]);
        at.set(id, { ...p, look, roads: new Map() });
      }
      const { look, roads } = at.get(id);
      if (!labels.has(look)) labels.set(look, label(way, look));
      const name = labels.get(look);
      if (!name) return;
      for (const q of [geometry[i - 1], geometry[i + 1]]) {
        if (!q || (q.lat === p.lat && q.lon === p.lon)) continue;
        if (!roads.has(name)) roads.set(name, []);
        roads.get(name).push(Math.atan2((q.lon - p.lon) * wide, (q.lat - p.lat) * METERS));
      }
    });
  }

  const pairs = new Map();
  for (const [id, p] of at) {
    if (p.roads.size < 2) continue;
    // One piece may have both names and the next just the English one.
    for (const [name, arms] of p.roads) {
      const lines = second.get(p.look).get(name);
      if (!lines) continue;
      for (const alias of p.look === "kuala-lumpur" ? [lines.full] : [lines.full, lines.name]) {
        if (alias !== name && p.roads.has(alias)) { arms.push(...p.roads.get(alias)); p.roads.delete(alias); }
      }
    }
    if (p.roads.size < 2) continue;
    // At a fork prefer the two streets that most nearly cross at right angles.
    const list = [...p.roads.keys()].sort(), translations = second.get(p.look);
    let best = -1, pair;
    for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) {
      const left = translations.get(a), right = translations.get(b);
      const first = left?.full ?? a, next = right?.full ?? b;
      if (first === next) continue;
      if (p.look === "jerusalem" && (first === right?.third || next === left?.third ||
        (left && right && (left.name === right.name || (left.third && left.third === right.third))))) continue;
      const angle = Math.abs(Math.sin((bearing(p.roads.get(a)) - bearing(p.roads.get(b))) * Math.PI / 180));
      if (angle > best) { best = angle; pair = [a, b]; }
    }
    if (!pair) continue;
    const key = JSON.stringify(pair), groups = pairs.get(key) ?? [], point = { ...p, id, pair };
    // A divided crossing can have four nodes. Join through any of them, not just the first.
    const group = [point];
    for (let i = groups.length - 1; i >= 0; i--) if (groups[i].some((q) => Math.hypot((q.lat - p.lat) * METERS, (q.lon - p.lon) * wide) <= 25)) group.push(...groups.splice(i, 1)[0]);
    groups.push(group);
    pairs.set(key, groups);
  }

  const names = [], indexes = new Map(), corners = [], nodes = [];
  const index = (name, look) => {
    const other = second.get(look).get(name);
    const lines = other ? [other.full, other.name, ...(other.third ? [other.third] : [])] : [dublin ? second.get(style).get(name)?.name ?? name : name];
    const key = JSON.stringify(lines);
    if (!indexes.has(key)) { indexes.set(key, names.length); names.push(lines); }
    return indexes.get(key);
  };
  const groups = [...pairs.values()].flat().map((g) => g.sort((a, b) => a.id - b.id));
  for (const g of groups.sort((a, b) => a[0].id - b[0].id)) {
    const middle = (key) => Number((g.reduce((sum, p) => sum + p[key], 0) / g.length).toFixed(6)), a = middle("lat"), b = middle("lon");
    if (!here(a, b)) continue;
    const look = signStyle(place, [a, b]);
    // The lowest node id identifies a crossing even where two maps overlap.
    nodes.push(g[0].id);
    const corner = [a, b, ...g[0].pair.flatMap((name) => [index(name, look), bearing(g.flatMap((p) => p.roads.get(name)))])];
    if (look !== style) corner.push(1);
    corners.push(corner);
  }
  const green = country === "us" && corners.some((c) => style === "generic" || c[6] === 1);
  return { names, nodes, corners, ...(green && { green }) };
}

function save(folder, { names, nodes, corners, stations, ...header }) {
  const rows = corners.map(([a, b, ...rest]) => `[${a.toFixed(6)},${b.toFixed(6)},${rest.join(",")}]`);
  const stops = stations ? `,\n"stations":[\n${stations.map((s) => JSON.stringify(s)).join(",\n")}\n]` : "";
  const data = `${JSON.stringify(header).slice(0, -1)},\n"names":[\n${names.map((n) => JSON.stringify(n)).join(",\n")}\n],\n"nodes":[\n${nodes.join(",\n")}\n],\n"corners":[\n${rows.join(",\n")}\n]${stops}}\n`;
  writeFileSync(join(folder, "signs.json"), data);
  return Buffer.byteLength(data);
}

export function restyle({ green, ...file }, place) {
  const style = signStyle(place) ?? file.style;
  // Older queries retained the names of bridge approaches. Drop the pair, not
  // just one arm, keeping OSM node IDs aligned and street indices compact.
  const skip = ([name]) => exclusions[style]?.test(name);
  if (exclusions[style] && file.names.some(skip)) {
    const used = new Set(), nodes = [];
    file.corners = file.corners.filter((c, i) => {
      if (skip(file.names[c[2]]) || skip(file.names[c[4]])) return false;
      nodes.push(file.nodes[i]);
      used.add(c[2]); used.add(c[4]);
      return true;
    });
    file.nodes = nodes;
    // Fill gaps from the tail so unrelated corners keep their old indices.
    const names = file.names.slice(0, used.size), moved = new Map();
    let tail = file.names.length;
    for (let i = 0; i < names.length; i++) if (!used.has(i)) {
      do tail--; while (!used.has(tail));
      names[i] = file.names[tail];
      moved.set(tail, i);
    }
    file.names = names;
    file.corners = file.corners.map(([x, y, a, u, b, v]) => [x, y, moved.get(a) ?? a, u, moved.get(b) ?? b, v]);
  }
  const corners = file.corners.map((c) => signStyle(place, c) === style ? c.slice(0, 6) : [...c.slice(0, 6), 1]);
  const plain = place.id.startsWith("us/") && corners.some((c) => style === "generic" || c[6] === 1);
  return { ...file, style, corners, ...(plain && { green: true }) };
}

export function restyleSigns(folder, say) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = signPlace(folder, read("place.json")), file = restyle(read("signs.json"), place);
  save(folder, file);
  say(`${place.name}: restyled ${file.corners.length} corners.`);
}

export async function addSigns(folder, say, building = false, stationsOnly = false) {
  const place = signPlace(folder, JSON.parse(readFileSync(join(folder, "place.json"), "utf8"))), style = signStyle(place);
  if (!style && !systemsIn(place.id).length) return say(plated.has(place.id) ? `${place.name} uses street plates from road-facts.json.` : `No street signs for parks: ${place.name}.`);
  const [lat, lon] = place.center, up = place.reach / METERS, side = up / Math.cos(lat * Math.PI / 180);
  const box = [lat - up, lon - side, lat + up, lon + side].map((n) => n.toFixed(7)).join(",");
  const query = `[out:json][timeout:180];way["name"]["highway"~"^(${streets.join("|")})$"](${box});out body geom;`;
  const previous = stationsOnly && JSON.parse(readFileSync(join(folder, "signs.json"), "utf8"));
  if (stationsOnly && !systemsIn(place.id).length) throw new Error(`No station systems configured for ${place.name}.`);
  const options = { maxAge: RECENT, rounds: building ? 1 : 3 }, ways = stationsOnly || !style ? [] : await overpass(query, options);
  const stations = systemsIn(place.id).length ? stationsFrom(await overpass(stationQuery(box), options), place) : undefined;
  if (stationsOnly) {
    save(folder, { ...previous, stations, stationsRead: new Date().toISOString().slice(0, 10) });
    return say(`${place.name}: ${stations.length} station signs, ${stations.filter((s) => s[5]).length} stairs.`);
  }
  const { names, nodes, corners, green } = cornersFrom(ways, place);
  const header = { source: "OpenStreetMap contributors", license: "ODbL", read: new Date().toISOString().slice(0, 10), style: style ?? "generic", green };
  const size = save(folder, { ...header, names, nodes, corners, ...(stations?.length && { stations }) });
  if (stations) say(`${stations.length} station signs, ${stations.filter((s) => s[5]).length} stairs.`);
  say(`${place.name}: ${names.length} street names at ${corners.length} corners (${size} bytes).`);
}
