// Both ends locate a runway. Its painted numbers are magnetic, not its bearing on the map.
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { metersIn } from "./gardens.mjs";
import { METERS, project, simplify } from "./geo.mjs";
import { getBytes, overpass, RECENT } from "./net.mjs";
import { axis } from "./pavement.mjs";
import { clipLine, join as chains } from "./shapes.mjs";

export const AEROWAYS = 'way["aeroway"~"^(runway|taxiway|apron)$"]';
const ROOT = "https://davidmegginson.github.io/ourairports-data/";
export const RUNWAYS = ROOT + "runways.csv", OSM = "https://www.openstreetmap.org/copyright";
const paved = /^(asp(h(alt)?)?|con(c(rete)?)?|pem|paved|bitumen)([- /]|$)/i;
const designator = /^(0?[1-9]|[12]\d|3[0-6])[LRC]?$/;
const feet = (v) => Math.round(Number(v) * 30.48) / 100;
const point = (lat, lon) => lat && lon && Math.abs(+lat) <= 90 && Math.abs(+lon) <= 180 ? [+lat, +lon] : null;
const distance = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
const meters = (p) => ([lat, lon]) => p.exact({ lat, lon }).map((v) => v / 2);
const same = (p, q) => p[0] === q[0] && p[1] === q[1];

// Buckingham Field 06/24: both sources say 122 m wide, on different alignments.
// The FAA lists 23 m without endpoints (https://www.airnav.com/airport/FL59, 2026-12-31).
const disputed = (id, width) => (id === 241068 || id === "w263080805") && width > 120;

/** OurAirports CSV allows commas and doubled quotes inside a field. */
export function records(text, columns) {
  const fields = (line) => {
    const cells = [], field = /(?:"((?:[^"]|"")*)"|([^,"]*))(?:,|$)/y;
    for (let start = 0; ; start = field.lastIndex) {
      const m = field.exec(line);
      if (!m) throw new Error("Invalid OurAirports CSV");
      cells.push((m[1] ?? m[2]).replaceAll('""', '"').trim());
      if (start === line.length || (field.lastIndex === line.length && !line.endsWith(","))) return cells;
    }
  };
  const [head, ...lines] = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/), keys = fields(head), indices = columns.map((name) => keys.indexOf(name));
  if (!lines.length || indices.includes(-1)) throw new Error("Incomplete OurAirports table");
  return lines.map((line) => {
    const row = fields(line);
    if (row.length !== keys.length) throw new Error("Incomplete OurAirports row");
    return indices.map((i) => row[i]);
  });
}

export async function airportCatalog() {
  const read = async (file, columns) => records((await getBytes(ROOT + file, { maxAge: RECENT })).toString(), columns.split(" "));
  const airports = new Map();
  for (const [id, type, name, lat, lon, service, iata] of await read("airports.csv", "ident type name latitude_deg longitude_deg scheduled_service iata_code")) {
    const at = point(lat, lon);
    if (at && /^(large|medium|small)_airport$/.test(type) && !/\b(disused|closed|abandoned)\b/i.test(name)) airports.set(id, { id, name, at, iata, scheduled: service === "yes", runways: [] });
  }
  for (const [id, code, closed, surface, length, width, a, lat, lon, low, b, lat2, lon2, high] of await read("runways.csv", "id airport_ident closed surface length_ft width_ft le_ident le_latitude_deg le_longitude_deg le_displaced_threshold_ft he_ident he_latitude_deg he_longitude_deg he_displaced_threshold_ft")) {
    const airport = airports.get(code);
    if (!airport || closed !== "0" || !paved.test(surface) || !designator.test(a) || !designator.test(b) || !(+id > 0 && +length > 0) || disputed(+id, feet(width))) continue;
    airport.runways.push({ id: +id, ends: [point(lat, lon), point(lat2, lon2)], labels: [a, b], offsets: [feet(low), feet(high)], width: feet(width), length: feet(length) });
  }
  return [...airports.values()];
}

// Some records locate the thresholds instead of the pavement ends. Extend only when
// the published length accounts for the missing distance, never twice.
export function runwayEnds(row, center) {
  const { ends, offsets, length } = row;
  if (!ends.every(Boolean) || !(length > 0) || !offsets.every((v) => v >= 0)) return null;
  const p = project(center), [a, b] = ends.map(([lat, lon]) => p.exact({ lat, lon })), span = distance(a, b) / 2;
  if (span < 60 || length > 7000 || offsets[0] + offsets[1] >= Math.min(span, length)) return null;
  const gap = length - span, tolerance = Math.max(10, length * 0.025);
  if (Math.abs(gap) <= tolerance) return ends;
  const choices = [offsets];
  if (offsets.every(Boolean)) choices.push([offsets[0], 0], [0, offsets[1]]);
  const fits = choices.filter(([x, y]) => Math.abs(gap - x - y) <= tolerance);
  if (fits.length !== 1) return null;
  return [a, b].map((q, i) => {
    const { lat, lon } = p.from(q.map((v, k) => v + (i ? 1 : -1) * fits[0][i] * (b[k] - a[k]) / span));
    return [+lat.toFixed(7), +lon.toFixed(7)];
  });
}

export function airportBox({ center: [lat, lon], reach }) {
  const dy = reach / METERS, dx = dy / Math.cos(lat * Math.PI / 180);
  return [lat - dy, lon - dx, lat + dy, lon + dx];
}

/** Keep the source coordinates so a new height grid doesn't need new downloads. */
export function airportsFrom(place, catalog, ways) {
  const { center, reach } = place, local = meters(project(center));
  const [s, w, n, e] = airportBox(place);
  const here = ({ lat, lon }) => lat >= s && lat <= n && lon >= w && lon <= e;
  const runways = [], taxiways = [], aprons = [], lines = new Map();
  for (const airport of catalog) {
    if (Math.abs(airport.at[0] - center[0]) * METERS > reach + 10000 || Math.max(...local(airport.at).map(Math.abs)) > reach + 10000) continue;
    for (const row of airport.runways) {
      const ends = runwayEnds(row, airport.at);
      if (!ends || !(row.width >= 5 && row.width <= 150) || !clipLine(ends.map(local), reach).length) continue;
      runways.push({ airport: airport.id, record: row.id, ends, width: row.width, labels: row.labels, offsets: row.offsets });
    }
  }
  const aeroways = ways.filter((w) => w.tags?.aeroway && (!w.type || w.type === "way"));
  for (const { id, tags: t, geometry: g } of aeroways.sort((a, b) => a.id - b.id)) {
    if (!g?.every(Boolean) || g.length < 2 || t.disused === "yes" || t.abandoned === "yes" || t.construction || t.proposed) continue;
    // A runway can cross the square without a node inside it. Join all its
    // available segments before testing the extent, even those past an edge.
    if (t.aeroway !== "runway" && !g.some(here)) continue;
    if (t.surface && !paved.test(t.surface)) continue;
    const points = g.map(({ lat, lon }) => [lat, lon]), closed = same(points[0], points.at(-1));
    if (t.aeroway === "runway" && !closed && t.area !== "yes" && !t.highway) {
      const ref = (t.ref ?? "").toUpperCase().replaceAll(" ", "");
      // Some heliports map a landing pad as a runway, e.g. H1 in Scottsdale.
      const width = metersIn(t.width, [5, 150]);
      if (/^H\d+$/.test(ref) || disputed(`w${id}`, width)) continue;
      if (!lines.has(ref)) lines.set(ref, []);
      lines.get(ref).push({ id: `w${id}`, points, width, surface: t.surface, displaced: t.runway === "displaced_threshold" });
    } else if (t.aeroway === "taxiway" || t.aeroway === "apron") {
      const simplified = simplify(points, 0.000004);
      if (closed && simplified.length >= 4 && (t.aeroway === "apron" || t.area === "yes")) aprons.push({ id: `w${id}`, points: simplified.slice(0, -1) });
      else if (!closed && t.aeroway === "taxiway" && t.area !== "yes") taxiways.push({ id: `w${id}`, points: simplified, width: metersIn(t.width, [2, 80]) });
    }
  }
  // A single strip can have several ways in either direction, especially at displaced thresholds.
  for (const [ref, parts] of lines) strip: for (const path of chains(parts.map((r) => r.points))) {
    const ends = [path[0], path.at(-1)];
    if (!clipLine(ends.map(local), reach).length) continue;
    // Measure in the runway's frame so neighboring cities agree on the same strip.
    const frame = project(ends[0]), at = meters(frame), [a, b] = ends.map(at), length = distance(a, b);
    if (length < 60 || length > 7000 || simplify(path.map(at), 4).length !== 2) continue;
    const pieces = parts.filter((r) => path.some((q) => same(q, r.points[0])) && path.some((q) => same(q, r.points.at(-1))));
    const ids = pieces.map((r) => r.id), landing = pieces.filter((r) => !r.displaced), labels = ref.split("/");
    for (const r of runways) {
      const [u, v] = r.ends.map(at), catalogLine = axis(u, v), span = catalogLine.length;
      // Rounded catalog positions can fall just off the pavement. Only allow
      // that extra margin for the same designators, including the L/R suffix.
      const sameStrip = labels.length === 2 && r.labels.length === 2 && r.labels.every((l) => labels.some((v) => v.replace(/^0/, "") === l.replace(/^0/, "")));
      const margin = sameStrip ? Math.max(100, r.width / 2) : r.width / 2;
      const along = [a, b].map((q) => catalogLine.along(...q));
      const overlap = Math.min(span, Math.max(...along)) - Math.max(0, Math.min(...along));
      const off = Math.max(...[a, b].map(([x, y]) => Math.abs((x - u[0]) * catalogLine.dz - (y - u[1]) * catalogLine.dx)));
      if (overlap <= 0 || off >= margin || [a, b].some((q) => Math.max(distance(q, u), distance(q, v)) >= span + 500)) continue;
      (r.ways ??= []).push(...ids);
      // Only realign when the mapped centerline leaves the catalog pavement.
      // A short fragment (sometimes just a threshold) can't establish the bearing.
      if (r.record && landing.length && overlap >= span / 2 && off > r.width / 2) {
        // Keep the catalog span and end order even if OSM stops at a threshold.
        const line = axis(a, b), start = line.along(...u), end = line.along(...v);
        const middle = (start + end) / 2, half = Math.sign(end - start) * span / 2;
        r.ends = [middle - half, middle + half].map((d) => {
          const { lat, lon } = frame.from(line.at(d).map((v) => v * 2));
          return [+lat.toFixed(7), +lon.toFixed(7)];
        });
      }
      // Taxiways can join mapped pavement beyond a published runway end.
      // Carry only the asphalt that far, not the threshold or the markings.
      if (r.record) {
        const line = axis(...r.ends.map(at)), d = [a, b].map((q) => line.along(...q));
        const beyond = [-Math.min(...d), Math.max(...d) - line.length].map((v, i) => Math.max(r.pavedBeyond?.[i] ?? 0, Math.round(v * 100) / 100));
        if (beyond.some(Boolean)) r.pavedBeyond = beyond;
      }
      continue strip;
    }
    const width = pieces.find((r) => r.width)?.width;
    if (!width || !landing.length || !pieces.some((r) => r.surface)) continue;
    if (labels.length === 2 && labels.every((v) => designator.test(v))) {
      // Use the numbers only to tell which end is which, never to rotate the strip.
      const bearing = Math.atan2(b[0] - a[0], b[1] - a[1]), angle = parseInt(labels[0]) * Math.PI / 18;
      if (Math.cos(angle - bearing) < 0) labels.reverse();
    } else labels.length = 0;
    // The nearest ordinary segment starts where the displaced pieces end.
    const thresholds = landing.flatMap((r) => [at(r.points[0]), at(r.points.at(-1))]);
    const offsets = [a, b].map((end) => Math.round(100 * Math.min(...thresholds.map((q) => distance(end, q)))) / 100);
    if (offsets[0] + offsets[1] < length) runways.push({ ways: ids, ends, width, labels, offsets });
  }
  if (!runways.length) return null;
  return { runways, taxiways, aprons };
}

export function airportQuery(places) {
  return `[out:json][timeout:120];(${places.map((p) => `${AEROWAYS}(${airportBox(p).map((v) => v.toFixed(6)).join(",")});`).join("")});out geom;`;
}

/** Read the saved city. A build or batch can supply ways it already fetched. */
export async function airports(folder, say, { extract, ways, catalog } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"))), file = join(folder, "airports.json");
  const clear = (why) => {
    const old = existsSync(file);
    if (old) rmSync(file);
    say(`${place.id}: ${why}${old ? "; removed airports.json" : ""}.`);
  };
  if (place.kind !== "city") return clear("no airport layer for this kind of place");
  if (place.id === "br/sao-paulo" || existsSync(join(folder, "models", "billy-bishop-airport.json"))) return clear("keeping the custom airport drawing");
  if (ways == null && extract && !statSync(extract).size) throw new Error("The airport map extract is empty.");
  const found = ways ?? (extract ? (await import("./extract.mjs")).readExtract(extract, [[AEROWAYS]], airportBox(place))[0] :
    await overpass(airportQuery([place]), { maxAge: RECENT }));
  const data = airportsFrom(place, catalog ?? await airportCatalog(), found);
  if (!data) return clear("no supported runways");
  const sources = [];
  if (data.taxiways.length || data.aprons.length || data.runways.some((r) => r.ways)) sources.push(OSM);
  if (data.runways.some((r) => r.record)) sources.push(RUNWAYS);
  const rows = Object.entries(data).map(([key, list]) => `"${key}":` + (list.length ? `[\n${list.map((r) => JSON.stringify(r)).join(",\n")}\n]` : "[]"));
  writeFileSync(file, `{"sources":${JSON.stringify(sources)},"read":"${new Date().toISOString().slice(0, 10)}",\n${rows.join(",\n")}}\n`);
  say(`${place.id}: ${data.runways.length} runways, ${data.taxiways.length} taxiways, ${data.aprons.length} aprons.`);
}

export async function allAirports(folders, say, report) {
  const cities = folders.sort().map((folder) => ({ ...JSON.parse(readFileSync(join(folder, "place.json"))), folder })).filter((p) => p.kind === "city");
  const catalog = await airportCatalog();
  if (report) {
    say("Rank\tCode\tIATA\tAirport\tPaved runway meters\tCoverage\tMap");
    for (const row of coverage(catalog, cities)) say(row);
    return;
  }
  // Neighboring cities may see different pieces of one runway. Join their
  // answers by way id, even when the two cities fell in different batches.
  const known = new Map(), refreshed = new Set();
  for (let i = 0; i < cities.length; i += 16) {
    const group = cities.slice(i, i + 16);
    let ways;
    try { ways = await overpass(airportQuery(group), { maxAge: RECENT, rounds: 1 }); }
    catch (e) {
      say(`Airport batch ${group[0].id} to ${group.at(-1).id}: ${e.message}`);
      if (e.message.includes("429")) break;
      continue;
    }
    for (const way of ways) known.set(way.id, way);
    for (const { folder } of group) refreshed.add(folder);
  }
  const ways = [...known.values()];
  const { noteLayers } = await import("./layers.mjs");
  for (const { folder } of cities) {
    // Still cover new maps from the catalog, but never erase existing detail on a failed request.
    if (refreshed.has(folder) || !existsSync(join(folder, "airports.json"))) await airports(folder, say, { ways, catalog });
    if (refreshed.has(folder)) noteLayers(folder, ["airports"]);
  }
  if (refreshed.size < cities.length) throw new Error(`OpenStreetMap detail incomplete for ${cities.length - refreshed.size} cities. Rerun npm run airports -- all later.`);
}

/** Planning proxy for airport size, not passenger traffic. Never used to limit generation. */
export function coverage(catalog, cities) {
  const total = (a) => a.runways.reduce((sum, r) => sum + r.length, 0);
  const ranked = catalog.filter((a) => a.scheduled && total(a) > 0).sort((a, b) => total(b) - total(a) || a.id.localeCompare(b.id));
  return ranked.slice(0, 500).map((airport, i) => {
    const ends = airport.runways.map((r) => r.width >= 5 && r.width <= 150 ? runwayEnds(r, airport.at) : null);
    let best = Infinity, nearest;
    for (const place of cities) {
      const { exact } = project(place.center);
      const needed = Math.max(...ends.flatMap((pair) => pair ?? [airport.at]).map(([lat, lon]) => Math.max(...exact({ lat, lon }).map(Math.abs)) / 2));
      if (needed <= 15000 && needed - place.reach < best) { best = needed - place.reach; nearest = place; }
    }
    const status = ends.includes(null) ? "check runway data" : !nearest ? "new map" : best <= 0 ? "in bounds" : `extend by ${Math.ceil(best)} m`;
    return [i + 1, airport.id, airport.iata, airport.name, Math.round(total(airport)), status, nearest?.id ?? ""].join("\t");
  });
}
