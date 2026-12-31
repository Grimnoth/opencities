// Cache-only reader for the coordinate extracts of McCoy et al.'s city inventories.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { shapeIn, tallOf, USUAL, withShape } from "../engine/tree-shapes.mjs";
import { project } from "./geo.mjs";
import { cacheDir } from "./net.mjs";
import { plantOf, speciesShape } from "./plants.mjs";

export const US_TREE_CITIES = Object.freeze("albuquerque atlanta austin cape-coral columbus denver honolulu las-vegas los-angeles minneapolis nashville new-york oakland oklahoma-city pittsburgh portland san-diego san-francisco seattle st-louis tampa washington".split(" "));
const SOURCE = { name: "McCoy et al., 5 million city trees", license: "CC0-1.0", url: "https://datadryad.org/dataset/doi:10.5061/dryad.2jm63xsrf" };
const AROUND = 1000; // 500 m cells; use the cell and its eight neighbors.
const APART = 6; // 3 m, in half meters.
const CITY_REACH = 120_000; // 60 km along each axis, in half meters.
const csv = /,(?:"((?:[^"]|"")*)"|([^",]*))(?=,|$)/gy;
const cell = (x, width) => Math.floor(x / width);
const key = (x, y) => `${x},${y}`;
const add = (counts, name, n = 1) => counts.set(name, (counts.get(name) ?? 0) + n);
const sorted = (counts) => [...counts].sort(([a, n], [b, m]) => m - n || (a < b ? -1 : a > b ? 1 : 0));
const mixOf = (counts) => ({ entries: sorted(counts), total: [...counts.values()].reduce((s, n) => s + n, 0) });

function medianOf(values) {
  values.sort();
  const middle = (values.length - 1) / 2;
  return (values[Math.floor(middle)] + values[Math.ceil(middle)]) / 2;
}

function fields(line) {
  const matches = [...`,${line}`.matchAll(csv)];
  if (!matches.length || matches.at(-1).index + matches.at(-1)[0].length !== line.length + 1) return [];
  return matches.map(([, quoted, bare]) => quoted === undefined ? bare : quoted.replaceAll('""', '"'));
}

function taxon(value) {
  // A capitalized author after a genus isn't a species epithet. Keep hybrid epithets.
  const m = value.trim().match(/^(?:×\s*|x\s+)?([A-Za-z][A-Za-z-]*)(?:\s+(?:([x×])\s+)?([a-z][a-z-]*)(?=\s|$))?/u);
  if (!m || /^(?:unknown|other|tree|na|none|unidentified|unassigned|null|not)$/i.test(m[1]) || /\bunknown\b|\?/i.test(value)) return null;
  const genus = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
  return m[3] && !/^(?:sp|spp|species|unknown)$/.test(m[3]) ? `${genus} ${m[2] ? "x " : ""}${m[3]}` : genus;
}

/** Reads only city, taxon and coordinates. Counts every coordinate near the bulk in the precision estimate, even without a taxon. */
export function readUsTrees(file) {
  const lines = gunzipSync(readFileSync(file)).toString("utf8").split(/\r?\n/);
  if (fields(lines[0].replace(/^\uFEFF/, "")).join(",") !== "city,species,latitude,longitude") throw new Error(`${file}: expected city,species,latitude,longitude`);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const row = fields(lines[i]);
    if (row.length !== 4) throw new Error(`${file}:${i + 1}: expected four inventory fields`);
    const [city, value, latitude, longitude] = row, lat = Number(latitude), lon = Number(longitude);
    if (!latitude.trim() || !longitude.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    rows.push([city, value, lat, lon]);
  }
  if (!rows.length) throw new Error(`${file}: no rows with coordinates`);
  const center = [2, 3].map((k) => medianOf(Float64Array.from(rows, (r) => r[k])));
  const { exact } = project(center);
  const points = new Map(), species = new Map(), shapes = new Map(), towns = new Map();
  let total = 0, far = 0, shared = 0, named = 0, south = Infinity, west = Infinity, north = -Infinity, east = -Infinity;
  for (const [city, value, lat, lon] of rows) {
    const [x, y] = exact({ lat, lon });
    if (Math.abs(x) > CITY_REACH || Math.abs(y) > CITY_REACH) { far++; continue; }
    const town = city.trim();
    if (town && !/^(?:na|n\/a|none|null|unincorporated)$/i.test(town)) add(towns, town);
    const k = key(lat, lon), plant = taxon(value);
    if (!points.has(k)) points.set(k, { lat, lon, count: 0, plants: new Map() });
    const point = points.get(k);
    if (++point.count === 2) shared += 2;
    else if (point.count > 2) shared++;
    total++;
    south = Math.min(south, lat); west = Math.min(west, lon); north = Math.max(north, lat); east = Math.max(east, lon);
    if (!plant) continue;
    named++;
    add(species, plant);
    add(point.plants, plant);
    if (!shapes.has(plant)) shapes.set(plant, speciesShape(plant));
  }
  if (!total) throw new Error(`${file}: no rows within 60 km of the median on both axes`);
  return { name: sorted(towns)[0]?.[0], total, far, named, shared, duplicateShare: shared / total, points, species, shapes, box: [south, west, north, east] };
}

function inventoryAt(city) {
  try { return readUsTrees(join(cacheDir, "us-trees", `${city}.csv.gz`)); }
  catch (error) { if (error.code !== "ENOENT") throw error; return null; }
}

/** Apply a survey without changing any positions, heights, or existing evidence from the map. */
export function matchUsTrees(rows, center, inventory) {
  const rough = inventory.duplicateShare >= 0.5, width = rough ? AROUND : APART, grid = new Map(), mixes = new Map();
  const p = project(center), cityCounts = new Map();
  for (const point of inventory.points.values()) {
    const [x, y] = p.exact(point), k = key(cell(x, width), cell(y, width));
    if (rough) {
      let local = grid.get(k), trees = 0;
      for (const [name, count] of point.plants) {
        const shape = inventory.shapes.get(name);
        if (shape === USUAL) continue;
        if (!local) grid.set(k, local = { counts: new Map(), trees: 0, spots: 0 });
        add(local.counts, shape, count);
        add(cityCounts, shape, count);
        trees += count;
      }
      if (trees) { local.trees += trees; local.spots++; }
    } else if (point.plants.size === 1) {
      const shape = inventory.shapes.get(point.plants.keys().next().value);
      if (shape === USUAL) continue;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push([x, y, shape]);
    }
  }
  const cityMix = mixOf(cityCounts);
  const rowsWithShapes = Int16Array.from(rows);
  let matched = 0, changed = 0;
  for (let i = 0; i < rows.length; i += 3) {
    const x = rows[i], y = rows[i + 1], a = cell(x, width), b = cell(y, width);
    let shape = USUAL;
    if (rough) {
      const k = key(a, b);
      if (!mixes.has(k)) {
        const counts = new Map();
        let trees = 0, spots = 0;
        for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) {
          const local = grid.get(key(u, v));
          if (!local) continue;
          trees += local.trees;
          spots += local.spots;
          for (const [candidate, count] of local.counts) add(counts, candidate, count);
        }
        mixes.set(k, trees >= 30 && spots >= 5 ? mixOf(counts) : cityMix);
      }
      const { entries, total } = mixes.get(k);
      let hash = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
      hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
      let draw = ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32 * total;
      for (const [candidate, count] of entries) if ((draw -= count) < 0) { shape = candidate; break; }
    } else {
      let nearest = Infinity;
      for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) {
        for (const [east, north, candidate] of grid.get(key(u, v)) ?? []) {
          const distance = (x - east) ** 2 + (y - north) ** 2;
          if (distance > APART ** 2) continue;
          if (distance < nearest) { nearest = distance; shape = candidate; }
          else if (distance === nearest && shape !== candidate) shape = USUAL;
        }
      }
    }
    if (shape === USUAL) continue;
    matched++;
    if (shapeIn(rows[i + 2]) !== USUAL) continue;
    rowsWithShapes[i + 2] = withShape(tallOf(rows[i + 2]), shape);
    changed++;
  }
  return { rows: rowsWithShapes, matched, changed, method: rough ? "neighborhood or citywide mix" : "within 3 m" };
}

const report = (inventory, result) => `${inventory.far} rows over 60 km from the median left out; ${(100 * inventory.duplicateShare).toFixed(1)}% of coordinate rows share a spot (${inventory.shared}/${inventory.total})${result ? `; ${result.matched}/${result.rows.length / 3} ${result.method === "within 3 m" ? "matched within 3 m" : "covered by a neighborhood or citywide mix"}, ${result.changed} without a shape` : ""}`;

/** Run after direct map/survey shapes and before regional fallbacks. Missing optional cache files leave the map alone. */
export async function applyUsTreeShapes(place, rows, say = () => {}) {
  const city = place.kind === "city" && place.id?.startsWith("us/") ? place.id.slice(3) : null;
  if (!US_TREE_CITIES.includes(city) || (await import("./records.mjs")).hasCityTreeInventory(place.center)) return null;
  const inventory = inventoryAt(city);
  if (!inventory) return null;
  const result = matchUsTrees(rows, place.center, inventory);
  say(`US tree inventory: ${report(inventory, result)}.`);
  return { ...result, source: { ...SOURCE, used: `Tree shapes from the city inventory (${result.method})` } };
}

/** Produces a candidate region, not a claim that the surveyed trees are representative outside the city. */
export function usTreeRegion(city, inventory) {
  const missing = [];
  const mix = Object.fromEntries(sorted(inventory.species).flatMap(([name, n]) => {
    if (n * 100 <= inventory.named) return [];
    const share = n / inventory.named;
    if (!plantOf(name)) { missing.push([name, share]); return []; }
    return [[name, share]];
  }));
  const [s, w, n, e] = inventory.box;
  const south = s - 0.001, west = w - 0.001, north = n + 0.001, east = e + 0.001;
  const name = inventory.name ?? city.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
  return { missing, region: Object.keys(mix).length ? {
    id: `us-${city}`, name, country: "United States", kind: "city",
    about: "Shares estimated from named, geolocated records in the city inventory. Unregistered taxa and shares of 1% or less are left out.",
    area: [[south, west], [south, east], [north, east], [north, west]],
    woods: [{ mix, source: SOURCE.url, checked: "2026-12-31" }],
  } : null };
}

/** Writes a report to stderr and returns a regional-trees.json fragment. Never writes a map or an inventory. */
export async function reportUsTrees(cities, say) {
  const { hasCityTreeInventory } = await import("./records.mjs"), regions = [];
  let incomplete = false;
  for (const city of cities) {
    if (!US_TREE_CITIES.includes(city)) throw new Error(`No US tree inventory configured for ${city}`);
    const inventory = inventoryAt(city);
    if (!inventory) { say(`${city}: no cache file`); incomplete = true; continue; }
    const folder = join("places", "us", city);
    let place;
    try { place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    const own = place && hasCityTreeInventory(place.center);
    const bytes = place && !own ? readFileSync(join(folder, "trees.bin")) : null;
    if (bytes && bytes.length % 6) throw new Error(`${folder}/trees.bin: expected three Int16 values per tree`);
    const rows = bytes && new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
    say(`${city}: ${report(inventory, rows ? matchUsTrees(rows, place.center, inventory) : null)}${own ? "; existing city inventory kept (mix for reference only)" : place ? "" : "; no local map"}`);
    const { region, missing } = usTreeRegion(city, inventory);
    if (missing.length) say(`${city}: taxa over 1% missing from the plant catalog: ${JSON.stringify(Object.fromEntries(missing))}`);
    if (region) regions.push(region);
    else say(`${city}: no cataloged taxon above 1%; no regional entry`);
  }
  if (incomplete) throw new Error("Some requested US tree inventory cache files are missing");
  return { about: "Candidate city mixes from the CC0 US tree inventories of McCoy et al.", regions };
}
