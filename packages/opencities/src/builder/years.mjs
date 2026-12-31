// When buildings were built, from a city's own open records. `years.json` says it by map id, for the house styles and for a building's panel. Only the year is kept, and never anything about an owner.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { area, boxOf, insideOf, METERS, project, tidy } from "./geo.mjs";
import { yearsIn } from "./records.mjs";

/** How much of a building has to stand in records of one year. */
const MOST = 0.6;
/** How far apart two records may be, in years, to count as one: the parts of a house are often a year or two apart. */
const SAME = 3;
const CELL = 80;

const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
/** The outlines of every building with a map id. One in several sections has several. */
export function outlinesOf(scene) {
  const all = new Map(), add = (id, ring) => { if (!id || ring.length < 3) return; const own = all.get(id); if (own) own.push(ring); else all.set(id, [ring]); };
  for (const [id, , ...ring] of scene.buildings) add(id, pairs(ring));
  for (const p of scene.parts ?? []) add(p[9], pairs(p.slice(10)));
  return all;
}

/** Spots spread evenly inside a ring, about 50 of them, however large it is. */
function spotsIn(ring) {
  const [x0, y0, x1, y1] = boxOf(ring), step = Math.max(1, Math.sqrt(Math.abs(area(ring)) * 4 / 50)), within = insideOf(ring), spots = [];
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) if (within([x, y])) spots.push([x, y]);
  return spots;
}

/** What the records say about each building, by map id. `records` are `{ year, ring }`, with rings in the scene's half meters: the outlines of buildings, or of the land they stand on. A building that stands in records of different years has none, unless one covers most of it. `key` is what to read from a record, and `same` whether two answers count as one. */
export function matchRecords(outlines, records, key = "year", same = (a, b) => Math.abs(a - b) <= SAME) {
  const cells = new Map();
  for (const r of records) {
    if (!r[key]) continue;
    const [x0, y0, x1, y1] = boxOf(r.ring), own = { said: r[key], within: insideOf(r.ring) };
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = `${i},${j}`, there = cells.get(k); if (there) there.push(own); else cells.set(k, [own]); }
  }
  const all = new Map();
  for (const [id, rings] of outlines) {
    const spots = rings.flatMap(spotsIn), seen = new Map();
    for (const p of spots) { const r = cells.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`)?.find((r) => r.within(p)); if (r) seen.set(r.said, (seen.get(r.said) ?? 0) + 1); }
    const [best] = [...seen].sort((a, b) => b[1] - a[1]);
    if (best && [...seen].reduce((n, [v, k]) => n + (same(v, best[0]) ? k : 0), 0) >= spots.length * MOST) all.set(id, best[0]);
  }
  return all;
}

/** Buildings whose record can't be right, or that are too well known to risk it. Cities sometimes record the year of a new survey: New York's list of outlines says 2008 for the Flatiron Building, which the map says is from 1902. So a year far from the map's is left out, and a famous building needs one that agrees. */
export function doubtful(years, facts) {
  return [...years].filter(([id, year]) => { const f = facts[id], known = parseInt(f?.year ?? ""); return known ? Math.abs(known - year) > 10 : Boolean(f?.wikidata); }).map(([id]) => id);
}

/** Map ids by what is said about them, in order, one line each. */
const lines = (all) => { const by = new Map(); for (const [id, said] of all) { const own = by.get(said); if (own) own.push(id); else by.set(said, [id]); } return `{\n${[...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([said, ids]) => `"${said}":${JSON.stringify(ids.sort())}`).join(",\n")}\n}`; };

/** Writes `years.json` for a place whose city publishes such records. It changes nothing else. A city lists its best records first, and a building takes its year from the first that has one. */
export async function addYears(folder, say) {
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = json("place.json"), lists = yearsIn(place.center);
  if (!lists) return say(`${folder}: we don't know of open records there that say when buildings were built.`);
  const scene = json("scene.json"), facts = json("facts.json"), [lat, lon] = place.center, half = scene.reach / METERS, wide = half / Math.cos((lat * Math.PI) / 180), flat = project(place.center), now = new Date().getFullYear();
  const outlines = outlinesOf(scene), left = new Map(outlines), from = [], fronts = new Map(), box = [lat - half, lon - wide, lat + half, lon + wide];
  for (const list of lists) {
    const records = (await list.read(box)).flatMap(({ year, about, front, ring }) => { const r = tidy(ring.map(([lon, lat]) => flat.exact({ lat, lon }))); return r ? [{ year: Number.isInteger(year) && year >= 1600 && year <= now ? year : 0, about, front, ring: r }] : []; });
    const years = matchRecords(left, records), out = list.rough ? doubtful(years, facts) : [];
    for (const id of out) years.delete(id);
    for (const id of years.keys()) left.delete(id);
    for (const [id, front] of matchRecords(outlines, records, "front", (a, b) => a === b)) if (!fronts.has(id)) fronts.set(id, front);
    const about = [...matchRecords(outlines, records, "about", (a, b) => a === b).keys()].filter((id) => years.has(id)).sort(), { name, license, url } = list.source;
    from.push(`${JSON.stringify({ source: name, license, url, ...(list.rough && { rough: list.rough }), ...(about.length && { about }) }).slice(0, -1)},"years":${lines(years)}}`);
    say(`${name}: the years of ${years.size} buildings, from ${records.length} records.${out.length ? ` Left out ${out.length} more: the map gives them another year, or they are famous and no other source confirms it.` : ""}`);
  }
  writeFileSync(join(folder, "years.json"), `{"read":"${new Date().toISOString().slice(0, 10)}","from":[\n${from.join(",\n")}\n]${fronts.size ? `,\n"fronts":${lines(fronts)}` : ""}}\n`);
  say(`Building years: ${outlines.size - left.size} of ${outlines.size} buildings${fronts.size ? `, and what the front of ${fronts.size} is` : ""}.`);
}
