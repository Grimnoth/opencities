// Hedges, shrubs and flower beds. `npm run new` runs this, and `npm run gardens` reads them again. It writes only gardens.json, so nothing else about a place changes.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LIMITS, pack } from "../engine/garden-kinds.mjs";
import { project, simplify } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

const FILTERS = ['way["barrier"="hedge"]', 'way["natural"="shrubbery"]', 'way["landuse"="flowerbed"]', 'node["natural"="shrub"]'];
/** Meters from a tag such as "1.5", "1,5 m" or "6 ft", or nothing when it says something else or makes no sense. */
export function metersIn(tag, [least, most]) {
  const [, n, unit] = String(tag ?? "").trim().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(m|ft|')?$/) ?? [];
  if (!n) return undefined;
  const v = Number(n) * (unit && unit !== "m" ? 0.3048 : 1);
  return v >= least && v <= most ? Math.round(v * 100) / 100 : undefined;
}
/** A closed line is usually a hedge around something. A narrow one is the outline of the hedge itself, such as a strip 2 m wide. */
export function filled(ring, tags) {
  if (tags.area) return tags.area === "yes";
  const long = ring.reduce((s, p, i) => s + Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]), 0), size = Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;
  return size / long < (long > 16 ? 1.2 : 0.5);
}

/** What the map says is planted, in order of its map id: [id, kind, line, height, width]. The last two are left out when the map has neither. */
export function gardensFrom(elements, { center, reach }) {
  const { exact: to, from } = project(center), out = new Map(), on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach * 2;
  for (const { type, id, lat, lon, geometry, tags: t = {} } of elements) {
    if (t.indoor === "yes" || /^(roof|indoor|underground)$/.test(t.location ?? "") || Number(t.layer) < 0 || t.tunnel) continue;
    const bed = t.landuse === "flowerbed", bush = t.natural === "shrubbery", key = `${type[0]}${id}`;
    if (type === "node") {
      if (t.natural === "shrub" && Number.isFinite(lat) && on(to({ lat, lon }))) { const high = metersIn(t.height, LIMITS.high); out.set(key, [key, "shrub", pack([[lat, lon]]), ...(high ? [high] : [])]); }
      continue;
    }
    if (type !== "way" || (!bed && !bush && t.barrier !== "hedge") || !(geometry?.length > 1) || !geometry.every(Boolean)) continue;
    const line = geometry.map((p) => to(p)).map(([x, y]) => [x / 2, y / 2]), first = line[0], last = line[line.length - 1], closed = line.length > 3 && first[0] === last[0] && first[1] === last[1];
    if (!line.some(([x, y]) => on([x * 2, y * 2]))) continue;
    const area = closed && (bed || bush || filled(line.slice(0, -1), t));
    if ((bed || bush) && !closed) continue;
    const kept = simplify(line, 0.12), corners = area ? kept.slice(0, -1) : kept;
    if (corners.length < (area ? 3 : 2)) continue;
    const high = bed ? undefined : metersIn(t.height, LIMITS.high), wide = area ? undefined : metersIn(t.width, LIMITS.wide);
    out.set(key, [key, bed ? "bed" : area ? "block" : "hedge", pack(corners.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })), ...(high || wide ? [high ?? 0] : []), ...(wide ? [wide] : [])]);
  }
  return [...out.values()].sort((a, b) => (a[0][0] === b[0][0] ? Number(a[0].slice(1)) - Number(b[0].slice(1)) : a[0][0] < b[0][0] ? -1 : 1));
}

/** Writes `gardens.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addGardens(folder, say, { extract, read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "gardens.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [FILTERS], edges)[0] : await overpass(`[out:json][timeout:180];(${FILTERS.map((f) => `${f}(${box});`).join("")});out tags geom;`, { maxAge: RECENT });
  const plants = gardensFrom(found, place);
  if (!plants.length) { if (existsSync(file)) rmSync(file); return say(`Gardens: the map has no hedges, shrubs or flower beds in ${place.name}.`); }
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","plants":[\n${plants.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  const n = (k) => plants.filter((p) => p[1] === k).length;
  say(`Gardens: ${n("hedge") + n("block")} hedges, ${n("bed")} flower beds and ${n("shrub")} shrubs in ${place.name}.`);
}
