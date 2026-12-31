// A place's houses.json: which local house styles its ordinary buildings get, and where. People write it by hand. See "Give a neighborhood its house style" in AGENTS.md.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { recordsOf } from "./builder/years-file.mjs";
import { HOUSES, styleHouses } from "./engine/houses.ts";

/** The name of each road, in the scene's order. */
const namesOf = (facts) => facts?.roads.name.map((n) => facts.names[n]);

/** What `cut` needs to give a place its house styles, or undefined for a place without any. */
export function housesOf(folder, place) {
  const read = (f) => (existsSync(join(folder, f)) ? JSON.parse(readFileSync(join(folder, f), "utf8")) : undefined), houses = read("houses.json");
  if (!houses) return undefined;
  // A landmark keeps its own look, and a shop has no front steps.
  const facts = read("facts.json"), { years, fronts } = recordsOf(folder, facts) ?? {}, known = { years, fronts, facts, shops: (read("street.json")?.shops ?? []).filter((s) => !s.level || `${s.level}`.split(/[;,]/).includes("0")).map((s) => s.at), streets: namesOf(read("road-facts.json")), keep: new Set((place.landmarks ?? []).flatMap((l) => [l.id, ...(l.also ?? [])])) };
  return (data, numbers) => styleHouses(data, place.center, houses, numbers, known);
}

const RULE = ["style", "skip", "area", "streets", "buildings", "facing", "walls", "roofs", "years", "front", "height", "size", "share", "source", "checked"], DAY = /^\d{4}-\d{2}-\d{2}$/;
const range = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && n >= 0) && v[0] < v[1];
/** What is wrong with a houses.json. */
export function checkHouses(houses, center, roads, years = false) {
  if (!houses || typeof houses !== "object" || !Array.isArray(houses.rules) || !houses.rules.length) return ['needs "rules", a list with at least one house style'];
  const bad = Object.keys(houses).filter((k) => !["about", "rules"].includes(k)).map((k) => `has "${k}", which isn't a field we use`);
  if (houses.about !== undefined && !(typeof houses.about === "string" && houses.about.length <= 600)) bad.push('"about" must be a text of at most 600 letters');
  houses.rules.forEach((r, i) => {
    const say = (m) => bad.push(`rule ${i + 1} ${m}`);
    if (!r || typeof r !== "object") return say("must be one rule");
    for (const k of Object.keys(r)) if (!RULE.includes(k)) say(`has "${k}", which isn't a field we use`);
    if (r.skip !== undefined ? r.skip !== true || r.style !== undefined : !Object.hasOwn(HOUSES, r.style ?? "")) say(`needs a "style" from engine/houses.ts, or "skip": true. The styles are ${Object.keys(HOUSES).join(", ")}`);
    if (r.area !== undefined && !(Array.isArray(r.area) && r.area.length >= 3 && r.area.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0] - center[0]) < 0.3 && Math.abs(p[1] - center[1]) < 0.5))) say('has an "area" that isn\'t three or more [latitude, longitude] corners on this map');
    for (const k of ["walls", "roofs"]) if (r[k] !== undefined && !(Array.isArray(r[k]) && r[k].length && r[k].every((c) => /^#[0-9a-f]{6}$/.test(c)))) say(`has "${k}" that isn't a list of colors such as "#8d4f38"`);
    if (r.streets !== undefined && !(Array.isArray(r.streets) && r.streets.length && r.streets.every((s) => typeof s === "string" && s))) say('has "streets" that isn\'t a list of names');
    else if (r.streets) { const known = new Set(roads?.names); for (const s of r.streets) if (!known.has(s)) say(`names the street "${s}", which road-facts.json doesn't have`); }
    if (r.buildings !== undefined && !(Array.isArray(r.buildings) && r.buildings.length && r.buildings.every((id) => /^[wr]\d+$/.test(id)))) say('has "buildings" that isn\'t a list of map ids such as "w825379781"');
    if (r.facing !== undefined && !(r.facing && typeof r.facing === "object" && !Array.isArray(r.facing) && Object.entries(r.facing).every(([id, v]) => r.buildings?.includes?.(id) && Number.isFinite(v) && v >= 0 && v < 360))) say('has a "facing" that isn\'t a compass bearing from 0 to 360 for some of its "buildings"');
    if (r.years !== undefined && !(range(r.years) && r.years.every(Number.isInteger))) say('has "years" that aren\'t [first, last]');
    else if ((r.years || r.front) && !years) say('has "years" or a "front", and neither the map nor a years.json says when buildings here were built. For a city whose records we know, npm run years makes it');
    if (r.front !== undefined && !(typeof r.front === "string" && r.front)) say('has a "front" that isn\'t a word from years.json, such as "brownstone"');
    for (const k of ["height", "size"]) if (r[k] !== undefined && !range(r[k])) say(`has a "${k}" that isn't [lowest, highest]`);
    if (r.share !== undefined && !(r.share > 0 && r.share <= 1)) say('has a "share" that isn\'t above 0 and at most 1');
    if (r.style && !(typeof r.source === "string" && /^https:\/\/\S+$/.test(r.source) && DAY.test(r.checked ?? ""))) say('needs a "source", the page that says these houses stand there, and the day you "checked" it');
  });
  return bad;
}

/** What is wrong with a years.json. A building that has left the map since then does no harm. */
export function checkYears(file) {
  const bad = [], link = (v) => typeof v === "string" && /^https:\/\/\S+$/.test(v), now = new Date().getFullYear() + 1, seen = new Set();
  const only = (o, keys) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) bad.push(`has "${k}", which isn't a field we use. Only years and fronts are kept, and never an owner`); };
  const ids = (list, what) => { if (!Array.isArray(list) || !list.every((id) => /^[wr]\d+$/.test(id))) return void bad.push(`needs a list of map ids for ${what}`); for (const id of list) { if (seen.has(id)) bad.push(`has ${id} twice`); seen.add(id); } };
  only(file, ["read", "from", "fronts"]);
  if (!DAY.test(file?.read ?? "")) bad.push('needs the day it was "read"');
  if (!Array.isArray(file?.from) || !file.from.length) return [...bad, 'needs "from", the records that the years come from'];
  for (const f of file.from) {
    only(f, ["source", "license", "url", "rough", "about", "years"]);
    if (!f?.source || !f.license || !link(f.url)) bad.push('needs the "source", "license" and "url" of its records');
    if (f?.about !== undefined && !(Array.isArray(f.about) && f.about.every((id) => /^[wr]\d+$/.test(id)))) bad.push('has "about" that isn\'t a list of map ids');
    for (const [y, list] of Object.entries(f?.years ?? {})) { if (!/^\d{4}$/.test(y) || y < 1000 || y > now) bad.push(`has the year "${y}"`); ids(list, y); }
  }
  seen.clear();
  for (const [front, list] of Object.entries(file.fronts ?? {})) ids(list, `"${front}"`);
  return bad;
}
