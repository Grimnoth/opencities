// Solar panels on roofs, on the ground and over parking, and the outlines of historic districts, whose houses never get panels that the map doesn't show.
// `npm run new` runs this, and `npm run solar` reads them again. It writes only solar.json, so nothing else about a place changes. `engine/solar-plan.ts` lays them on the roofs when the site is built.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pack } from "../engine/garden-kinds.mjs";
import { inside, middle, project, simplify } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

const FILTERS = [...["way", "node", "relation"].flatMap((t) => [`${t}["power"~"^(generator|plant)$"]["generator:source"="solar"]`, `${t}["power"="plant"]["plant:source"="solar"]`]),
  ...["way", "relation"].flatMap((t) => [`${t}["historic"="district"]`, `${t}["boundary"~"^(historic|heritage)$"]`, `${t}["boundary"="protected_area"]["protect_class"="22"]`, `${t}["boundary"="protected_area"]["designation"="conservation_area"]`])];

const sunny = (t) => /^(generator|plant)$/.test(t.power ?? "") && [t["generator:source"], t["plant:source"], t["generator:method"], t["plant:method"]].some((v) => /solar|photovolt/i.test(v ?? ""));
const historic = (t) => !t.building && (t.historic === "district" || /^(historic|heritage)$/.test(t.boundary ?? "") || (t.boundary === "protected_area" && (t.protect_class === "22" || t.designation === "conservation_area")));
/** Where the map says it is: on a roof, on the ground, over parking, or nothing. */
export function whereOf(t) {
  const said = `${t.location ?? ""} ${t["generator:place"] ?? ""} ${t.parking ?? ""}`;
  if (/parking|carport|canopy|shelter/.test(said) || t.amenity === "parking" || /^(carport|roof)$/.test(t.building ?? "") || t.man_made === "canopy") return "cover";
  return /roof/.test(said) ? "roof" : /ground|surface|outdoor|field/.test(said) || t.power === "plant" ? "ground" : "";
}
/** How many panels, from "24" or nothing when it says something else. */
const countOf = (t) => { const n = Number(t["generator:solar:modules"]); return Number.isInteger(n) && n > 0 && n < 100_000 ? n : 0; };

/** The rings of a relation's outer edge, joined from its ways. */
function outer({ members = [] }) {
  const left = members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry?.length > 1 && m.geometry.every(Boolean)).map((m) => m.geometry), out = [], same = (a, b) => a.lat === b.lat && a.lon === b.lon;
  while (left.length) {
    let ring = left.pop();
    for (let more = true; more && !same(ring[0], ring[ring.length - 1]); ) {
      more = false;
      const end = ring[ring.length - 1], i = left.findIndex((l) => same(l[0], end) || same(l[l.length - 1], end));
      if (i >= 0) { const [next] = left.splice(i, 1); ring = [...ring, ...(same(next[0], end) ? next : [...next].reverse()).slice(1)]; more = true; }
    }
    if (ring.length > 3 && same(ring[0], ring[ring.length - 1])) out.push(ring);
  }
  return out;
}

/** What the map shows, in order of map id: `panels` as [id, where, outline or spot, count], and `old` as [id, outline]. The count is left out when the map has none. */
export function solarFrom(elements, { center, reach }) {
  const { exact: to, from } = project(center), limit = reach * 2, panels = [], old = [], on = (p) => Math.max(...p.map(Math.abs)) <= limit;
  const spots = (line) => pack(line.map((p) => { const q = from(p); return [q.lat, q.lon]; }));
  for (const e of elements) {
    const { type, id, tags: t = {} } = e, key = `${type[0]}${id}`, sun = sunny(t);
    if ((!sun && !historic(t)) || t.location === "underground" || t.indoor === "yes" || Object.keys(t).some((k) => /^(disused|abandoned|demolished|proposed):/.test(k))) continue;
    const row = (line) => [key, whereOf(t), spots(line), ...(countOf(t) ? [countOf(t)] : [])];
    if (type === "node") { if (sun && Number.isFinite(e.lat) && t.power === "generator") { const p = to(e); if (on(p)) panels.push({ row: row([p]), ring: [p] }); } continue; }
    const rings = type === "way" ? [e.geometry ?? []] : outer(e);
    rings.forEach((line, i) => {
      if (line.length < 4 || !line.every(Boolean)) return;
      const ring = simplify(line.map((p) => to(p)), sun ? 0.2 : 8).slice(0, -1), size = Math.abs(ring.reduce((s, [x, y], k) => { const [a, b] = ring[(k + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 8;
      if (ring.length < 3 || line[0].lat !== line[line.length - 1].lat || line[0].lon !== line[line.length - 1].lon) return;
      const name = i ? `${key}-${i + 1}` : key;
      if (!sun) { if (ring.some(on) || inside([0, 0], ring)) old.push([name, spots(ring)]); return; }
      if (on(middle(ring)) && size >= 1.5) panels.push({ row: [name, ...row(ring).slice(1)], ring, plant: t.power === "plant" });
    });
  }
  // A plant is the fence around its panels. Where the map has the panels too, only those count.
  const cells = new Map(), CELL = 200, cell = ([x, y]) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const p of panels) if (!p.plant) { const m = middle(p.ring), k = cell(m), l = cells.get(k); if (l) l.push(m); else cells.set(k, [m]); }
  const full = ({ ring }) => {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) if (cells.get(`${i},${j}`)?.some((m) => inside(m, ring))) return true;
    return false;
  };
  const order = (a, b) => (a[0][0] === b[0][0] ? parseInt(a[0].slice(1)) - parseInt(b[0].slice(1)) || a[0].length - b[0].length : a[0][0] < b[0][0] ? -1 : 1);
  return { panels: panels.filter((p) => !p.plant || !full(p)).map((p) => p.row).sort(order), old: old.sort(order) };
}

/** Writes `solar.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addSolar(folder, say, { extract, read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "solar.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [FILTERS], edges)[0] : await overpass(`[out:json][timeout:180];(${FILTERS.map((f) => `${f}(${box});`).join("")});out tags geom;`, { maxAge: RECENT });
  const { panels, old } = solarFrom(found, place);
  if (!panels.length && !old.length) { if (existsSync(file)) rmSync(file); return say(`Solar panels: the map has none in ${place.name}.`); }
  const list = (rows) => (rows.length ? `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]` : "[]");
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","panels":${list(panels)},"old":${list(old)}}\n`);
  say(`Solar panels: ${panels.length} on the map in ${place.name}, and ${old.length} historic districts.`);
}
