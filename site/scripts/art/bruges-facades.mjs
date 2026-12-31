// Makes packages/opencities/src/builder/cities/be-bruges-facades.json and places/be/bruges/houses.json: what Flanders' heritage inventory says about the old houses of Bruges.
// The inventory describes nearly every old house in words: whether its ridge runs back from the street ("diephuis") or along it ("breedhuis"), whether it has a stepped gable ("trapgevel") and of how many steps, and what its front is painted.
// Only those plain facts are kept, by the map id of the house. No names, addresses or texts.
//   node site/scripts/art/bruges-facades.mjs Bruges.osm.pbf CACHE_FOLDER
// The builder reads the first file, and the second one looks at the built place, so run this again after "npm run new".
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fromGrid } from "../../../packages/opencities/src/builder/brussels.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { area, boxOf, inside, middle, project, tidy } from "../../../packages/opencities/src/builder/geo.mjs";

const SITE = "https://inventaris.onroerenderfgoed.be/erfgoedobjecten", CENTER = [51.2087, 3.2243], BOX = [51.192, 3.205, 51.228, 3.25];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function ask(url) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "OpenCities builder" }, signal: AbortSignal.timeout(60_000) }); if (r.ok) return await r.json(); await r.body?.cancel(); if (r.status === 404) return null; throw new Error(`${r.status} from ${url}`); } catch (e) { if (i > 4) throw e; }
    await wait(4000 * (i + 1));
  }
}
/** The front's paint or material, from the inventory's words. `m` is brick, `n` stone, `p` plaster of an unnamed color, and the others are colors of paint. */
export function paintIn(text) {
  const t = text.toLowerCase(), painted = "(?:be|ge)?(?:schilder|kalk|pleister|verf|cement)\\w*";
  for (const [key, words] of [["w", "(?:ge)?witt?e?"], ["g", "(?:licht|donker)?grijz?s?e?"], ["r", "(?:donker)?(?:rood|rode|roze|oudroze)"], ["y", "(?:licht)?(?:oker)?(?:geel|gele|oker)"], ["b", "(?:beige|crème|creme|ivoor)\\w*"], ["v", "(?:groen|groene)"]]) if (new RegExp(`\\b${words}[- ]?${painted}`).test(t)) return key;
  if (/bepleister|gepleister|gecementeerd|beschilderde|beschilderd\b/.test(t)) return "p";
  if (/natuurstenen (?:gevel|lijstgevel|voorgevel)|arduinen (?:gevel|voorgevel)/.test(t)) return "n";
  return /baksteen|bakstenen/.test(t) ? "m" : "";
}
/** Words before "trapgevel", in the same sentence, that put it in the past: the front of today took its place. */
const GONE = /verbouwing(?:en)? van|verbouwen van|afbraak van|slopen van|sloop van|in (?:de )?plaats van|vervanging|vervangen van|vervangt|verving|af te breken|afgebroken|\b(?:tot|v[oó][oó]r) (?:circa )?\d{4}|\bin \d{4}: 1\d|\bnog (?:voorzien|twee|een|één)\b|vertoonde|(?:afgebeeld|voorgesteld|weergegeven) (?:als|met)|schildert|kern van|sporen van|resten? van|restant van/;
/** Words that only count close to it, because they can also be about the whole house. */
const PAST = /oorspronkelijk|voormalig|vroeger|voorheen|eertijds|zonder|afgeknotte|afgetopte/, BEGAN = /^(?:oorspronkelijk|voorheen|vroeger|eertijds)/;
/** Words that put it at the side, at the back, on a dormer or on another house, unless a word for the front comes between. */
const ASIDE = /dakvenster|dakkapel|achtergevel|achterhuis|achterbouw|zijgevel|zijpuntgevel|binnenplaats|naburig|aanpalend|tegen de|naast de|gevat tussen (?:de|twee|beide)|kapel met|bijgebouw|tuinhuisje|tuinzijde|achteraan|achterzijde/g, FRONT = /voorgevel|straatgevel|straatzijde|voorhuis|hoofdgevel|voorzien van/;
/** Words after it that end it: it was changed into another front. */
const ENDED = /^[^.;:]{0,70}?\b(?:(?:verbouwd|omgevormd|gewijzigd|herleid|veranderd) (?:tot|in)\b|vervangen door|afgebroken|gesloopt|tot (?:de |een )?(?:[a-zë-]+[, ]+){0,3}(?:lijst|scherm|punt|tuit|klok)gevel)|^ uitgewerkte dakvensters/;
/** Houses whose text the rules above misread, after reading it whole: the front was replaced in a later sentence, or the gable is on a rear building, on a dormer or on the water. */
const NOT_ON_STREET = new Set(["w328959297", "w507604370", "w507604372", "w507978988", "w773617283"]);
/** The steps on each side of a stepped gable on the street: 0 for none, and 1 when the text gives no number. A text often names more than one gable, so each is read by itself, with its whole sentence. */
export function stepsIn(text) {
  const t = text.toLowerCase().replace(/\s+/g, " ").replace(/\b(nr|nrs|ca|v|arch|st|o\.a|resp|cf|[a-z])\. /g, "$1 ");
  let found = 0;
  for (const m of t.matchAll(/(\S*?)trapgevels?\b/g)) {
    if (/zij|achter/.test(m[1])) continue;
    const before = t.slice(0, m.index).split(/[.;¶]\s/).at(-1), after = t.slice(m.index + m[0].length), aside = [...before.matchAll(ASIDE)].at(-1);
    // "Verbouwing van puntgevel tot huidige trapgevel" is the other way around.
    if ((GONE.test(before) && !/ (?:tot|door|in) (?:(?:een|de|het|huidige|verankerde|bakstenen) )*$/.test(before)) || PAST.test(before.slice(-45)) || BEGAN.test(before.trim()) || ENDED.test(after)) continue;
    if (aside && !FRONT.test(before.slice(aside.index + aside[0].length))) continue;
    const near = t.slice(m.index, m.index + 60), steps = Math.min(14, Number(near.match(/^[^.;]*?\((\d+)/)?.[1] ?? near.match(/(\d+) (?:treden|trappen)/)?.[1]) || 1);
    found = Math.max(found, steps);
  }
  return found;
}
/** What a text says: [ridge (1 back from the street, 2 along it, 0 not said), steps of its gable, paint]. */
export function factsIn(text) {
  const t = text.toLowerCase(), deep = /diephui|nok loodrecht/.test(t), wide = /breedhui|nok parallel|nok evenwijdig/.test(t);
  return [deep === wide ? 0 : deep ? 1 : 2, stepsIn(t), paintIn(t)];
}
const plain = (html) => (html ?? "").replace(/<div class="biblio">[\s\S]*/, "").replace(/<[^>]+>/g, " ").replace(/&\w+;/g, " ");
const street = (s) => (s ?? "").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");

const ABOUT = "Houses that Flanders' heritage inventory describes with a stepped gable on the street. Some of its records cover a row, and then the houses closest to the street get it. The walls have the color that it names. The number of steps and windows, the doors and the niches are typical.";
/** The gable that its text puts on the street, although the ridge of its first wing crosses that way. */
const ON_ITS_STREET = new Set(["w508032284"]);
/** Whether the ridge of a house's front section runs across a bearing, and not toward it. Sections are those of scene.json: [top, base, roof, rise, turn, look, wall, tile, group, id, ...outline], where roof 3 is a gable. */
export function crosses(sections, face) {
  const out = [Math.sin((face * Math.PI) / 180), Math.cos((face * Math.PI) / 180)], rings = sections.filter((p) => p[1] < 2 && p[2] === 3).map((p) => [p, Array.from({ length: (p.length - 10) / 2 }, (_, i) => [p[10 + i * 2], p[11 + i * 2]])]);
  if (!rings.length) return false;
  const reach = (ring, u) => { const v = ring.map((q) => q[0] * u[0] + q[1] * u[1]); return [Math.min(...v), Math.max(...v)]; }, [p, ring] = rings.reduce((a, b) => (reach(b[1], out)[1] > reach(a[1], out)[1] + 1 ? b : a));
  // The viewer runs a ridge along the outline's longer side, unless the section says to turn it.
  let long = 0, u = [1, 0];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > long) [long, u] = [l, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]]; });
  const size = (d) => { const [a, b] = reach(ring, d); return b - a; };
  if (size(u) < size([-u[1], u[0]]) !== Boolean(p[4])) u = [-u[1], u[0]];
  return Math.abs(u[0] * out[0] + u[1] * out[1]) < 0.7;
}

async function main([extract, cache]) {
  mkdirSync(cache, { recursive: true });
  const ids = [];
  for (let page = 1; ; page++) { const file = join(cache, `page-${page}.json`), list = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : (await ask(`${SITE}?gemeente=Brugge&deelgemeente=Brugge&discipline=2&per_pagina=50&pagina=${page}`)).map((o) => o.id); writeFileSync(file, JSON.stringify(list)); ids.push(...list); if (list.length < 50) break; }
  const records = [], left = [...new Set(ids)];
  await Promise.all([1, 2, 3].map(async () => { for (let id; (id = left.shift()); ) {
    const file = join(cache, `${id}.json`);
    if (!existsSync(file)) { const d = await ask(`${SITE}/${id}`); writeFileSync(file, JSON.stringify(d && { text: plain(d.teksten?.[0]?.tekst), short: d.korte_beschrijving, contour: d.locatie?.contour?.coordinates, streets: d.locatie?.elementen?.map((e) => e.straat?.naam) })); await wait(150); }
    const d = JSON.parse(readFileSync(file, "utf8"));
    if (d?.contour) records.push(d);
  } }));
  const [buildings, roads] = readExtract(extract, [['way["building"]', 'relation["building"]'], ['way["highway"]["name"]']], BOX), { to } = project(CENTER), CELL = 60, grid = new Map(), named = new Map();
  for (const r of roads) { const k = street(r.tags["name:nl"] ?? r.tags.name); (named.get(k) ?? named.set(k, []).get(k)).push(r.geometry.filter(Boolean).map(to)); }
  for (const b of buildings) {
    const ring = tidy((b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry ?? []).filter(Boolean).map(to));
    if (!ring || area(ring) < 20) continue;
    const q = { id: b.type[0] + b.id, ring, road: b.tags["addr:street"] }, [x0, y0, x1, y1] = boxOf(ring);
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = `${i},${j}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  }
  /** The compass bearing that a house's front faces, and how far it is from the street: of the walls that face the street, the closest one. */
  const front = (ring, names) => {
    const lines = names.flatMap((n) => named.get(street(n)) ?? []); let best = 30, face = null;
    const turn = ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0) > 0 ? 1 : -1;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long < 5) return;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], out = [(turn * (b[1] - a[1])) / long, (-turn * (b[0] - a[0])) / long];
      for (const l of lines) for (let k = 1; k < l.length; k++) {
        const [p, q] = [l[k - 1], l[k]], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((m[0] - p[0]) * dx + (m[1] - p[1]) * dy) / (dx * dx + dy * dy || 1))), v = [p[0] + dx * t - m[0], p[1] + dy * t - m[1]], d = Math.hypot(...v);
        // A wall that turns away from the street isn't the front, however close it is.
        const cost = d / 2 + (d > 1 ? (1 - (v[0] * out[0] + v[1] * out[1]) / d) * 12 : 0);
        if (cost < best) { best = cost; face = (Math.round((Math.atan2(out[0], out[1]) * 180) / Math.PI) + 360) % 360; }
      }
    });
    return [face ?? -1, best];
  };
  const out = {}, better = new Map(), shared = new Set();
  for (const r of records) {
    const [ridge, steps, paint] = factsIn(`${r.short ?? ""} ${r.text}`), held = [];
    for (const [line] of r.contour) {
      const ring = tidy(line.map(([e, n]) => { const [lon, lat] = fromGrid(e, n); return to({ lat, lon }); })); if (!ring) continue;
      const [x0, y0, x1, y1] = boxOf(ring), near = new Set();
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (const q of grid.get(`${i},${j}`) ?? []) near.add(q);
      for (const q of near) {
        const [a, b, c, d] = boxOf(q.ring); let all = 0, on = 0;
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const p = [a + ((i + 0.5) / 9) * (c - a), b + ((j + 0.5) / 9) * (d - b)]; if (inside(p, q.ring)) { all++; if (inside(p, ring)) on++; } }
        if (on >= all * 0.6 && on > 0) { const [face, away] = front(q.ring, [q.road, ...(r.streets ?? [])].filter(Boolean)); held.push({ q, size: area(ring), face, away }); }
      }
    }
    // A record can hold a few houses, and the sheds behind them. A gable described in one text belongs to the houses on the street, and a text about a whole row doesn't say which.
    const street = held.filter((h) => h.face >= 0 && area(h.q.ring) > 28).sort((a, b) => a.away - b.away), several = /nummers|trapgevels/.test(r.text.toLowerCase()), gabled = new Set(street.length > 5 ? [] : street.slice(0, several ? 3 : 1).filter((h) => !NOT_ON_STREET.has(h.q.id)));
    for (const h of held) {
      // The smallest record that holds a house is about the house itself, and not about its whole street.
      if (held.length > 14 || (better.has(h.q.id) && better.get(h.q.id) <= h.size)) continue;
      better.set(h.q.id, h.size);
      if (gabled.has(h) && steps && gabled.size > 1) shared.add(h.q.id); else shared.delete(h.q.id);
      out[h.q.id] = [gabled.has(h) || !steps ? ridge : 0, gabled.has(h) ? steps : 0, paint, h.face];
    }
  }
  const file = new URL("../../../packages/opencities/src/builder/cities/be-bruges-facades.json", import.meta.url), rows = Object.entries(out).filter(([, v]) => v[0] || v[1] || v[2]).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(file, `{\n${rows.map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  // The map ids of the houses that get a stepped gable up close, and which way each looks. A house of the built place whose ridge crosses that way has its gable on another street, so there the viewer picks the side.
  const PLACE = new URL("../../../places/be/bruges/", import.meta.url), scene = existsSync(new URL("scene.json", PLACE)) ? JSON.parse(readFileSync(new URL("scene.json", PLACE), "utf8")) : null, parts = new Map();
  for (const p of scene?.parts ?? []) (parts.get(p[9]) ?? parts.set(p[9], []).get(p[9])).push(p);
  const drawn = scene && new Set([...parts.keys(), ...scene.buildings.map((b) => b[0])]), stepped = rows.filter(([k, v]) => v[1] && (!drawn || drawn.has(k)));
  const facing = Object.fromEntries(stepped.filter(([k, v]) => v[3] >= 0 && !(v[0] !== 2 && !ON_ITS_STREET.has(k) && crosses(parts.get(k) ?? [], v[3]))).map(([k, v]) => [k, v[3]]));
  writeFileSync(new URL("houses.json", PLACE), `${JSON.stringify({ about: ABOUT, rules: [{ style: "stepped-gable", source: "https://inventaris.onroerenderfgoed.be/hergebruik", checked: "2026-12-30", buildings: stepped.map(([k]) => k), facing }] })}\n`);
  console.log(`${records.length} records describe ${rows.length} houses: ${stepped.length} on the map with a stepped gable, ${stepped.filter(([k]) => shared.has(k)).length} of them from a record about more than one house, ${Object.keys(facing).length} with a known side, ${rows.filter(([, v]) => v[3] < 0).length} without a known front.`);
}
if (import.meta.url === `file://${process.argv[1]}`) await main(process.argv.slice(2));
