// Piers, floating docks and the outlines of marinas. `npm run new` runs this, and `npm run piers` reads them again. It writes only piers.json, so nothing else about a place changes.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BROAD, isArea, pack, WIDE } from "../engine/pier-kinds.mjs";
import { metersIn } from "./gardens.mjs";
import { project, simplify } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";
import { ROADS } from "./roads.mjs";

const FILTERS = ['way["man_made"="pier"]', 'way["leisure"="marina"]', 'relation["leisure"="marina"]'];
const size = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0)) / 2;
const longOf = (line) => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/** Whether cars use a pier. Then it is a street, and keeps its place among them. */
export const isDriven = (t) => Boolean(ROADS[t.highway]) && t.highway !== "pedestrian";
/** Joins the outer lines of a relation into closed rings. A ring with a gap, as where a map ends, is left out. */
export function ringsOf({ type, geometry, members = [] }) {
  const left = type === "way" ? [geometry ?? []] : members.filter((m) => m.type === "way" && m.role !== "inner").map((m) => m.geometry ?? []), out = [];
  const lines = left.filter((l) => l.length > 1 && l.every(Boolean)).map((l) => l.map(({ lat, lon }) => [lat, lon]));
  while (lines.length) {
    let line = lines.pop();
    while (!same(line[0], line.at(-1))) {
      const i = lines.findIndex((l) => same(l[0], line.at(-1)) || same(l.at(-1), line.at(-1)));
      if (i < 0) break;
      const [next] = lines.splice(i, 1);
      line = line.concat((same(next[0], line.at(-1)) ? next : next.reverse()).slice(1));
    }
    if (line.length > 3 && same(line[0], line.at(-1))) out.push(line.slice(0, -1));
  }
  return out;
}

/** The piers and marinas of a place, each in order of its map id: [id, kind, line, width] and [id, outline]. The width is left out when the map has none. `drawn` holds the ids that a 3D model already shows. */
export function piersFrom(elements, { center, reach }, drawn = new Set()) {
  const { exact: to, from } = project(center), piers = new Map(), marinas = [], seen = new Set();
  const meters = (l) => l.map(([lat, lon]) => to({ lat, lon }).map((v) => v / 2)), back = (l) => pack(l.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })), near = (l) => l.some(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach);
  for (const e of elements) {
    const t = e.tags ?? {}, key = `${e.type[0]}${e.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (t.leisure === "marina") for (const ring of ringsOf(e)) { const r = simplify(meters(ring), 1); if (r.length > 2 && near(r)) marinas.push([key, back(r)]); }
    if (t.man_made !== "pier" || e.type !== "way" || drawn.has(key) || isDriven(t)) continue;
    if (t.indoor === "yes" || t.tunnel || t.location === "underground" || !(e.geometry?.length > 1) || !e.geometry.every(Boolean)) continue;
    const raw = e.geometry.map(({ lat, lon }) => [lat, lon]), line = simplify(meters(raw), 0.15), closed = raw.length > 3 && same(raw[0], raw.at(-1)) && t.area !== "no", floating = t.floating === "yes";
    if (!near(line)) continue;
    if (!closed) { const long = longOf(line), wide = metersIn(t.width, WIDE); if (long >= 2) piers.set(key, [key, floating ? "float" : "pier", back(line), ...(wide ? [wide] : [])]); continue; }
    const ring = line.slice(0, -1);
    if (ring.length < 3) continue;
    const broad = (2 * size(ring)) / longOf(line);
    if (size(ring) >= 2 && broad < BROAD) piers.set(key, [key, floating ? "raft" : "deck", back(ring)]);
  }
  const order = (a, b) => (a[0][0] === b[0][0] ? Number(a[0].slice(1)) - Number(b[0].slice(1)) : a[0][0] < b[0][0] ? -1 : 1);
  return { piers: [...piers.values()].sort(order), marinas: marinas.sort(order) };
}

/** Writes `piers.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addPiers(folder, say, { extract, read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "piers.json"), models = existsSync(join(folder, "scene.json")) ? JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")).models ?? [] : [], [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [FILTERS], edges)[0] : await overpass(`[out:json][timeout:180];(${FILTERS.map((f) => `${f}(${box});`).join("")});out body geom;`, { maxAge: RECENT });
  const { piers, marinas } = piersFrom(found, place, new Set(models.flatMap((m) => [m.id, m.building, ...(m.replaces ?? [])]).filter(Boolean)));
  if (!piers.length) { if (existsSync(file)) rmSync(file); return say(`Piers: the map has none in ${place.name} that aren't drawn already.`); }
  const rows = (list) => list.map((r) => JSON.stringify(r)).join(",\n");
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","piers":[\n${rows(piers)}\n],"marinas":[\n${rows(marinas)}\n]}\n`);
  say(`Piers: ${piers.filter((p) => !isArea(p[1])).length} lines and ${piers.filter((p) => isArea(p[1])).length} narrow outlines in ${place.name}, and ${marinas.length} marinas.`);
}
