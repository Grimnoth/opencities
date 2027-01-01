// Everything street level needs beyond the map itself. `npm run new` runs this, so no place needs work by hand.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import timeZoneAt from "@photostructure/tz-lookup";
import { houseNumber, nameOnly } from "../private.mjs";
import { CLOSED } from "../sources.mjs";
import { overpass, RECENT } from "./net.mjs";
import { number } from "./sections.mjs";

const AMENITY = "restaurant|cafe|fast_food|bar|pub|ice_cream|food_court|pharmacy|bank|cinema|theatre|nightclub", ISSHOP = new RegExp(`^(${AMENITY})$`);
/** Some places list a page this project can't link to. */
const web = (v) => { try { const u = new URL(/^https?:/i.test(v) ? v : `https://${v}`); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !u.username && !CLOSED.test(u.hostname) ? u.href : undefined; } catch { return undefined; } };
const said = (v) => v !== undefined && v !== "no";

/** The shops, restaurants and services with a name. Nothing is guessed, so a missing field stays missing. */
export function shopsFrom(elements) {
  const seen = new Set(), shops = [];
  for (const { type, id, tags: t = {}, ...e } of elements) {
    const at = e.center ?? e, local = nameOnly(t.name?.trim() ?? ""), name = nameOnly(t["name:en"]?.trim() ?? "") || local, kind = ISSHOP.test(t.amenity ?? "") ? t.amenity : t.shop;
    if (!name || !kind || /^(vacant|no)$/.test(kind) || !Number.isFinite(at.lat) || t.opening_hours === "closed") continue;
    if (Object.keys(t).some((k) => /^(disused|abandoned|demolished|closed):(shop|amenity)$/.test(k))) continue;
    // The same shop is sometimes drawn twice, as a point and as a building.
    const same = `${name.toLowerCase()} ${at.lat.toFixed(4)} ${at.lon.toFixed(4)}`;
    if (seen.has(same)) continue;
    seen.add(same);
    shops.push({
      id: `${type[0]}${id}`, name, signName: local && local !== name ? local : undefined, kind, at: [at.lat, at.lon].map((n) => Math.round(n * 1e5) / 1e5), cuisine: t.cuisine,
      address: t["addr:street"] ? [houseNumber(t["addr:housenumber"]), t["addr:street"]].filter(Boolean).join(" ") : undefined,
      website: web(t.website ?? t["contact:website"] ?? ""), hours: t.opening_hours, level: t.level, checked: /^\d{4}-\d{2}-\d{2}$/.test(t["check_date:opening_hours"] ?? t.check_date ?? "") ? t["check_date:opening_hours"] ?? t.check_date : undefined,
    });
  }
  return shops.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Buildings that stand above the street, such as elevated stations and skyways, with how high their underside is when
 * the map says. Otherwise "bridge", or 0 for a station, which counts only where a street runs beneath it. Also buildings that are underground.
 */
export function liftedFrom(elements) {
  const raised = {}, buried = [];
  for (const { type, id, tags: t = {} } of elements) {
    if (!said(t.building)) continue;
    const key = `${type[0]}${id}`, layer = number(t.layer) ?? 0, base = number(t.min_height) ?? (number(t["building:min_level"]) ?? 0) * 3.4;
    if (t.location === "underground" || layer < 0) buried.push(key);
    // A layer alone isn't enough. People also give one to ordinary buildings that stand over a tunnel.
    else if (base >= 2.5 || t.building === "bridge" || said(t.bridge) || (layer > 0 && (said(t.railway) || said(t.public_transport) || /^(train_station|transportation)$/.test(t.building)))) raised[key] = base >= 2.5 ? Math.round(base * 10) / 10 : t.building === "bridge" || said(t.bridge) ? "bridge" : 0;
  }
  return { raised, buried };
}

/** The middle of the box around an outline, which is what the free service calls an element's center. */
const withCenter = (e) => {
  const line = (e.geometry ?? e.members?.flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean), mid = (k) => { const v = line.map((p) => p[k]); return (Math.min(...v) + Math.max(...v)) / 2; };
  return line.length ? { ...e, center: { lat: mid("lat"), lon: mid("lon") } } : e;
};

/** Writes `street.json`. Running it again fills the gap if the map was busy. `extract` is a downloaded map, which saves asking at all. */
export async function addStreet(folder, say, { extract } = {}) {
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = json("place.json"), scene = json("scene.json"), [lat, lon] = place.center, today = new Date().toISOString().slice(0, 10);
  const dLat = scene.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map((n) => n.toFixed(5)), box = `(${edges.join(",")})`;
  const readExtract = extract && (await import("./extract.mjs")).readExtract;
  const ask = async (filters, out) => extract ? readExtract(extract, [filters.flatMap((f) => ["node", "way", "relation"].map((type) => type + f))], edges.map(Number))[0].map(withCenter) : overpass(`[out:json][timeout:180];(${filters.map((f) => `nwr${f}${box};`).join("")});out ${out};`, { maxAge: RECENT });
  try {
    const shops = shopsFrom(await ask(["name", "name:en"].flatMap((key) => [`["${key}"]["amenity"~"^(${AMENITY})$"]`, `["${key}"]["shop"]`]), "tags center"))
      // A mall can touch the edge of the map while its middle lies outside.
      .filter((s) => !place.private?.includes(s.id) && Math.abs(s.at[0] - lat) <= dLat && Math.abs(s.at[1] - lon) <= dLon), drawn = new Set([...scene.buildings.map((b) => b[0]), ...(scene.parts ?? []).map((p) => p[9])]);
    const { raised, buried } = liftedFrom(await ask(['["building"]["layer"]', '["building"]["min_height"]', '["building"]["building:min_level"]', '["building"="bridge"]', '["building"]["bridge"]', '["building"]["location"="underground"]'], "tags"));
    let paths;
    const { drawsPaths } = await import("./records.mjs");
    if (drawsPaths(place.center)) {
      const { project } = await import("./geo.mjs"), { streetPaths } = await import("./copenhagen-streets.mjs");
      const filters = ['way["highway"~"^(cycleway|pedestrian)$"]', 'way["highway"="path"]["bicycle"="designated"]', ...["cycleway", "cycleway:left", "cycleway:right", "cycleway:both"].map((k) => `way["highway"]["${k}"]`)];
      const ways = extract ? readExtract(extract, [filters], edges.map(Number))[0] : await overpass(`[out:json][timeout:180];(${filters.map((f) => f + box + ";").join("")});out body geom;`, { maxAge: RECENT });
      paths = streetPaths(ways, project(place.center), scene.reach * 2);
    }
    // A city that paves only what the map says is paved with stones asks for those alone.
    if (!paths && (await import("./records.mjs")).pavesWalks(place.center)) {
      const { streetPaths } = await import("./copenhagen-streets.mjs"), { overBridge, pavedPaths } = await import("./paved.mjs"), { surfacedIn } = await import("./records.mjs"), filters = ['way["highway"="pedestrian"]', 'relation["highway"="pedestrian"]["surface"]'];
      const found = extract ? readExtract(extract, [filters], edges.map(Number))[0] : await overpass(`[out:json][timeout:180];(${filters.map((f) => f + box + ";").join("")});out body geom;`, { maxAge: RECENT });
      // Walls that stand on the ground, so the paving of a street between houses reaches them.
      const walls = [...scene.buildings.map((b) => b.slice(2)), ...(scene.parts ?? []).filter((p) => p[1] < 4).map((p) => p.slice(10))];
      // What lies on a contributed bridge keeps its road there, and isn't paved on the ground below. Nothing is asked for an empty list.
      const { known, p } = await (await import("./streets.mjs")).readStreets(folder, place, undefined, []), bridged = overBridge(known, p);
      paths = pavedPaths(found.map(surfacedIn(place.center)).filter((e) => !bridged(e)), (ways) => streetPaths(ways, p, scene.reach * 2), walls);
    }
    // The coarse zone lookup puts Petra across the border in winter.
    const timeZone = place.id?.startsWith("jo/") ? "Asia/Amman" : timeZoneAt(lat, lon);
    const about = { paths, source: "OpenStreetMap contributors", license: "ODbL", read: today, timeZone, raised: Object.fromEntries(Object.entries(raised).filter(([id]) => drawn.has(id))), buried: buried.filter((id) => drawn.has(id)) };
    writeFileSync(join(folder, "street.json"), `${JSON.stringify(about).slice(0, -1)},"shops":[\n${shops.map((s) => JSON.stringify(s)).join(",\n")}\n]}\n`);
    const up = Object.keys(about.raised).length;
    say(`Street level: ${shops.length} shops and restaurants, ${shops.filter((s) => s.hours).length} with opening hours, and ${up === 1 ? "1 building that stands" : `${up} buildings that stand`} above the street.`);
  } catch (e) { throw new Error(`Shops for street level couldn't be read: ${e.message}`); }
}
