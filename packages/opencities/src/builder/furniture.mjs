import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside, METERS } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";
import { binsIn, furnishedIn, furnitureIn } from "./records.mjs";

export const KINDS = ["hydrant", "bin", "bench", "planter", "wallace"];
const compass = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split(" ");
function direction(value) {
  const s = String(value).trim().toUpperCase(), i = compass.indexOf(s);
  if (i >= 0) return i * 22.5;
  return /^\d+(\.\d+)?$/.test(s) && +s < 360 ? +s : null;
}

function localDirection(value) {
  return Number.isFinite(value) ? ((value % 360) + 360) % 360 : null;
}

function outside(t) {
  if (["yes", "room", "area"].includes(t.indoor) || ["indoor", "underground", "roof", "rooftop", "bridge"].includes(t.location)) return false;
  if (["private", "no", "customers", "residents", "permit"].includes(t.access) || (t.tunnel && t.tunnel !== "no")) return false;
  if ([t.level, t.layer].some((v) => v != null && !String(v).split(";").some((n) => n.trim() && +n === 0))) return false;
  return !Object.keys(t).some((k) => /^(disused|removed|demolished|abandoned)(:|$)/.test(k) && t[k] !== "no");
}

/** A long bench can bend. Take its middle by distance and look across the seat there. */
function middle(e, wide) {
  if (e.type === "node") return e;
  if (e.type === "relation" && e.bounds) {
    const { minlat, maxlat, minlon, maxlon } = e.bounds;
    return { lat: (minlat + maxlat) / 2, lon: (minlon + maxlon) / 2 };
  }
  const line = (e.geometry ?? e.members?.flatMap((m) => m.geometry ?? [m]) ?? []).filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (!line.length) return;
  const a = line[0], b = line.at(-1);
  if (e.type === "relation" || (a.lat === b.lat && a.lon === b.lon)) {
    let south = a.lat, north = south, west = a.lon, east = west;
    for (const p of line) { south = Math.min(south, p.lat); north = Math.max(north, p.lat); west = Math.min(west, p.lon); east = Math.max(east, p.lon); }
    return { lat: (south + north) / 2, lon: (west + east) / 2 };
  }
  const lengths = line.slice(1).map((p, i) => Math.hypot((p.lon - line[i].lon) * wide, (p.lat - line[i].lat) * METERS));
  let left = lengths.reduce((s, d) => s + d, 0) / 2;
  for (const [i, d] of lengths.entries()) {
    if (left > d || !d) { left -= d; continue; }
    const p = line[i], x = line[i + 1].lon - p.lon, y = line[i + 1].lat - p.lat;
    return { lat: p.lat + y * left / d, lon: p.lon + x * left / d, facing: (Math.round(Math.atan2(x * wide, y * METERS) * 180 / Math.PI) + 450) % 360 };
  }
}

export const PAINTS = ["white", "yellow", "black", "red", "silver", "green", "orange", "blue", "brown"];

/** The color most hydrants have, once at least 20 say so and more than half of those agree. */
export function paintOf(tags) {
  const named = tags.map((t) => (t.colour ?? "").toLowerCase().split(/[^a-z]/)[0]).filter((c) => PAINTS.includes(c));
  const paint = PAINTS.find((c) => named.filter((n) => n === c).length * 2 > named.length);
  return named.length >= 20 && paint ? paint : null;
}

/** How many of a kind the map needs per square kilometer before we add more. Tokyo has few public bins, and its map says so. */
const COMMON = { hydrant: 5, bin: 5, bench: 5, planter: 0.4, wallace: Infinity }; // Wallace fountains are never estimated: only mapped ones stand.
export const mayFill = (kind, n, reach, typed, pillars) => n >= 20 && n >= COMMON[kind] * (reach / 500) ** 2 && (kind !== "hydrant" || (typed >= 20 && pillars * 2 > typed));

export function furnitureFrom(elements, { center: [lat, lon], reach }, { builtIn, benchFacing } = {}) {
  const wide = METERS * Math.cos(lat * Math.PI / 180), here = (x, y) => Math.max(Math.abs(x - lat) * METERS, Math.abs(y - lon) * wide) <= reach;
  const spots = Object.fromEntries(KINDS.map((k) => [k, []])), counts = Object.fromEntries(KINDS.map((k) => [k, 0]));
  let typed = 0, pillars = 0;
  const untyped = [], tags = new Map();
  for (const e of elements) {
    const t = e.tags ?? {}, kind = t.fountain === "wallace" && !/petit/i.test(`${t.name ?? ""} ${t.note ?? ""}`) ? "wallace" : t.emergency === "fire_hydrant" ? "hydrant" : t.amenity === "waste_basket" ? "bin" : t.amenity === "bench" ? "bench" : t.man_made === "planter" || t.barrier === "planter" ? "planter" : null;
    if (!kind) continue;
    counts[kind]++;
    const type = t["fire_hydrant:type"];
    if (kind === "hydrant" && type) { typed++; if (type !== "pillar") continue; pillars++; }
    if (!outside(t)) continue;
    const p = middle(e, wide);
    if (!p || !here(p.lat, p.lon)) continue;
    const row = [e.type[0] + e.id, +p.lat.toFixed(6), +p.lon.toFixed(6)];
    if (!here(row[1], row[2])) continue;
    if (kind === "bench") {
      if (builtIn?.has(row[0])) continue;
      row.push(direction(t.direction) ?? p.facing ?? localDirection(benchFacing?.(row[0], t)), t.backrest === "yes" ? 1 : t.backrest === "no" ? 0 : null);
    }
    if (kind === "hydrant") tags.set(row[0], t);
    (kind === "hydrant" && !type ? untyped : spots[kind]).push(row);
  }
  // Some cities put nearly every hydrant below the pavement.
  if (typed >= 20 && pillars * 10 >= typed * 9) spots.hydrant = spots.hydrant.concat(untyped);
  for (const list of Object.values(spots)) list.sort(([a], [b]) => a.charCodeAt(0) - b.charCodeAt(0) || +a.slice(1) - +b.slice(1));
  const fill = KINDS.filter((k) => mayFill(k, spots[k].length, reach, typed, pillars));
  const paint = paintOf(spots.hydrant.map(([id]) => tags.get(id)));
  // These still count above, because the city does have them.
  const furnished = furnishedIn([lat, lon]);
  if (furnished.length) for (const k of KINDS) spots[k] = spots[k].filter(([, a, b]) => !furnished.some((ring) => inside([a, b], ring)));
  return { counts, file: { source: "OpenStreetMap contributors", license: "ODbL", read: new Date().toISOString().slice(0, 10), fill, typed, pillars, paint, spots } };
}

/** Puts a city's own list of bins, as [number, lat, lon], in place of the map's. Such a list is complete, so the viewer adds no more. */
export function ownBins(file, { source: { name, license, url }, rows }, { center: [lat, lon], reach }) {
  const wide = METERS * Math.cos(lat * Math.PI / 180), seen = new Set();
  const bin = rows.map(([n, a, b]) => [`c${n}`, +a.toFixed(6), +b.toFixed(6)]).filter(([id, a, b]) => /^c[1-9]\d*$/.test(id) && Math.max(Math.abs(a - lat) * METERS, Math.abs(b - lon) * wide) <= reach && !seen.has(id) && seen.add(id)).sort(([a], [b]) => +a.slice(1) - +b.slice(1));
  return { ...file, fill: file.fill.filter((k) => k !== "bin"), bins: { name, license, url }, spots: { ...file.spots, bin } };
}

export function furnitureText({ spots, ...header }) {
  const row = ([id, a, b, ...rest]) => `["${id}",${a.toFixed(6)},${b.toFixed(6)}${rest.map((n) => `,${n}`).join("")}]`;
  const groups = KINDS.map((k) => `"${k}":[\n${spots[k].map(row).join(",\n")}\n]`);
  return `${JSON.stringify(header).slice(0, -1)},\n"spots":{\n${groups.join(",\n")}}}\n`;
}

export async function addFurniture(folder, say, building = false) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8"));
  if (place.kind !== "city") return say(`Street furniture is only read for cities. Skipping ${place.name}.`);
  const [lat, lon] = place.center, up = place.reach / METERS, side = up / Math.cos(lat * Math.PI / 180);
  const box = [lat - up, lon - side, lat + up, lon + side].map((n) => n.toFixed(7)).join(",");
  const tags = ['"emergency"="fire_hydrant"', '"amenity"~"^(waste_basket|bench)$"', '"man_made"="planter"', '"barrier"="planter"', '"fountain"="wallace"'];
  const query = `[out:json][timeout:180];(${tags.map((t) => `nwr[${t}](${box});`).join("")});out body geom;`;
  const own = binsIn(place.center), rules = furnitureIn(place, folder);
  const read = furnitureFrom(await overpass(query, { maxAge: RECENT, rounds: building ? 1 : 3 }), place, rules), { counts } = read;
  const file = own ? ownBins(read.file, { source: own.source, rows: await own.read([lat - up, lon - side, lat + up, lon + side]) }, place) : read.file;
  if (own) counts.bin = file.spots.bin.length;
  writeFileSync(join(folder, "furniture.json"), furnitureText(file));
  for (const k of KINDS) {
    const n = file.spots[k].length;
    say(`${k}: ${counts[k]} read, ${n} kept, ${counts[k] - n} left out${k === "hydrant" ? `, ${counts[k] - file.typed} without a type` : ""}.`);
  }
}
