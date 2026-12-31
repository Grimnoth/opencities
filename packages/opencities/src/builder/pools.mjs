// Splash pools and fountains that people can wade in. `npm run new` runs this, and `npm run pools` reads them again. It writes only pools.json, and it keeps the pools that someone built by hand, which have a "by".
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MOST, SIZES } from "../engine/pool-kinds.mjs";
import { metersIn } from "./gardens.mjs";
import { area, boxOf, inside, project, simplify } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

const FILTERS = ['way["amenity"="fountain"]', 'way["leisure"~"^(paddling_pool|splash_pad)$"]', 'way["leisure"="swimming_pool"]["swimming_pool"~"^(kids|wading|splash)$"]', 'way["playground"~"^(splash_pad|splashpad)$"]', 'way["water"~"^(fountain|reflecting_pool)$"]', 'relation["amenity"="fountain"]', 'relation["playground"~"^(splash_pad|splashpad)$"]', 'relation["water"~"^(fountain|reflecting_pool)$"]'];
/** What the map calls each one, how deep it usually is, how far its edge stands out of the water, and its floor. */
function kindOf(t) {
  if (t.leisure === "splash_pad" || /^splash_?pad$/.test(t.playground ?? "") || t.fountain === "splash_pad") return { depth: 0.04, rim: 0.02, floor: "stone", jets: "many" };
  if (t.leisure === "paddling_pool" || (t.leisure === "swimming_pool" && /^(kids|wading|splash)$/.test(t.swimming_pool ?? ""))) return { depth: 0.35, rim: 0.08, floor: "tiles" };
  if (t.water === "reflecting_pool") return { depth: 0.4, rim: 0.12, floor: "granite" };
  if (t.amenity === "fountain" || t.water === "fountain") return { depth: 0.4, rim: 0.3, floor: "stone", jets: t.fountain === "nozzle" || t.fountain === "splash" ? "many" : "one" };
}
const round = (n) => Math.round(n * 1e6) / 1e6;

/** The pools that the map shows, in order of their map id. Depths come from the map where it has them. Otherwise they are the usual ones, and so are the jets. */
export function poolsFrom(elements, { center, reach }) {
  const { exact, from } = project(center), out = new Map();
  for (const { type, id, geometry, members, tags: t = {} } of elements) {
    const kind = kindOf(t);
    if (!kind || type === "node") continue;
    if (t.indoor === "yes" || /^(roof|indoor|underground)$/.test(t.location ?? "") || (t.covered && t.covered !== "no") || Number(t.layer) < 0 || t.tunnel || /^(no|private)$/.test(t.access ?? "")) continue;
    const point = ([x, y]) => { const p = from([x * 2, y * 2]); return [round(p.lat), round(p.lon)]; }, depth = metersIn(t.depth, SIZES.depth) ?? kind.depth, basins = [], jets = [];
    // A relation can hold several pools. Each outline that is closed by itself is one.
    for (const points of type === "relation" ? (members ?? []).filter((m) => m.role !== "inner").map((m) => m.geometry) : [geometry]) {
      if (!(points?.length > 3) || !points.every(Boolean)) continue;
      const line = points.map((p) => exact(p)).map(([x, y]) => [x / 2, y / 2]), first = line[0], last = line.at(-1);
      if (first[0] !== last[0] || first[1] !== last[1] || !line.every(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach)) continue;
      const ring = simplify(line, 0.08).slice(0, -1), size = ring.length < 3 ? 0 : Math.abs(area(ring)) * 4;
      // `area` counts in half meters. A few square meters are a birdbath, and hectares are a lake.
      if (size < 4 || size > 20_000) continue;
      const middle = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length], wide = Math.sqrt(size);
      basins.push({ ring: ring.map(point), depth, rim: kind.rim, floor: kind.floor });
      if (kind.jets === "one" && inside(middle, ring)) jets.push([...point(middle), metersIn(t.height, SIZES.high) ?? Math.round(Math.max(0.6, Math.min(4, wide * 0.3)) * 10) / 10]);
      if (kind.jets === "many") {
        const step = Math.max(1.6, wide / 5), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
        for (let x = middle[0] - Math.floor((middle[0] - Math.min(...xs)) / step) * step; x < Math.max(...xs); x += step) for (let y = middle[1] - Math.floor((middle[1] - Math.min(...ys)) / step) * step; y < Math.max(...ys); y += step) if (jets.length < 30 && inside([x, y], ring)) jets.push([...point([x, y]), 1.1]);
      }
    }
    if (!basins.length) continue;
    const key = `${type[0]}${id}`;
    out.set(key, { id: key, ...(t["name:en"] || t.name ? { name: t["name:en"] ?? t.name } : {}), basins, ...(jets.length && { jets }) });
  }
  return [...out.values()].sort((a, b) => (a.id[0] === b.id[0] ? Number(a.id.slice(1)) - Number(b.id.slice(1)) : a.id[0] < b.id[0] ? -1 : 1));
}

/** Takes out trees that would stand in the water or on the stones of a pool. Those on a flat lawn stay, also where paving lies around it. `rows` is what `trees.bin` holds: east, north and kind, in half meters. */
export function dryTrees(rows, pools, center) {
  const { to } = project(center), out = [], rings = (list) => list.map((b) => b.ring.map(([lat, lon]) => to({ lat, lon }))).map((ring) => ({ ring, box: boxOf(ring) }));
  const all = pools.flatMap((p) => [...p.basins, ...(p.stones ?? [])]), isLawn = (s) => s.grass && !Array.isArray(s.top), lawns = rings(all.filter(isLawn)), hard = rings(all.filter((s) => !isLawn(s)));
  const on = (list, x, y) => list.some(({ ring, box: [a, b, c, d] }) => x >= a && y >= b && x <= c && y <= d && inside([x, y], ring));
  for (let i = 0; i < rows.length; i += 3) { const [x, y] = [rows[i], rows[i + 1]]; if (!on(hard, x, y) || on(lawns, x, y)) out.push(rows[i], rows[i + 1], rows[i + 2]); }
  return Int16Array.from(out);
}
/** Takes the trees out of the pools of a place that was already built. */
export function clearTrees(folder, say = () => {}) {
  const file = join(folder, "trees.bin"), from = join(folder, "pools.json");
  if (!existsSync(file) || !existsSync(from)) return;
  const bytes = readFileSync(file), rows = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), left = dryTrees(rows, JSON.parse(readFileSync(from, "utf8")).pools, JSON.parse(readFileSync(join(folder, "place.json"), "utf8")).center);
  if (left.length === rows.length) return;
  writeFileSync(file, Buffer.from(left.buffer));
  say(`Took ${(rows.length - left.length) / 3} trees out of the pools.`);
}

/** Writes `pools.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addPools(folder, say, { extract, read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "pools.json"), [lat, lon] = place.center;
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).pools.filter((p) => p.by) : [], taken = new Set(kept.flatMap((p) => [p.id, ...(p.replaces ?? [])]));
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [FILTERS], edges)[0] : await overpass(`[out:json][timeout:180];(${FILTERS.map((f) => `${f}(${box});`).join("")});out tags geom;`, { maxAge: RECENT });
  // A 3D model that someone built may already have its fountain.
  const models = join(folder, "models");
  if (existsSync(models)) for (const f of readdirSync(models).filter((f) => f.endsWith(".json"))) { const m = JSON.parse(readFileSync(join(models, f), "utf8")); for (const id of [m.building, ...(m.replaces ?? [])]) if (id) taken.add(id); }
  const pools = [...kept, ...poolsFrom(found, place).filter((p) => !taken.has(p.id))].slice(0, MOST.pools);
  if (!pools.length) { if (existsSync(file)) rmSync(file); return say(`Pools: the map has no splash pools or fountains in ${place.name}.`); }
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","pools":[\n${pools.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  say(`Pools: ${pools.length} splash pools and fountains in ${place.name}${kept.length ? `, ${kept.length} of them built by hand` : ""}.`);
  clearTrees(folder, say);
}
