// Outdoor stairs: long flights up a hill, and sidewalks that are steps. `npm run new` runs this, and `npm run stairs` reads them again. It writes only stairs.json, so nothing else about a place changes.
// They are OpenStreetMap's `highway=steps`, read by way of Overture Maps, which keeps each piece's surface and level.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pack } from "../engine/garden-kinds.mjs";
import { FROM, LANDING, WIDE } from "../engine/stair-kinds.mjs";
import { project, simplify } from "./geo.mjs";
import { overtureRows } from "./overture.mjs";

export const COLUMNS = ["class", "subclass", "names", "sources", "connectors", "road_surface", "road_flags", "level_rules", "width_rules", "geometry"];
const HIDDEN = /tunnel|indoor|covered|construction|abandoned/, SOFT = /unpaved|dirt|gravel/;
export const wayOf = (r) => r.sources?.find((s) => s.dataset === "OpenStreetMap")?.record_id?.match(/^w\d+/)?.[0];
/** Whether people see it from the street. Stairs in stations and passages lie on other levels. */
const open = (r) => !r.road_flags?.some((f) => f.values?.some((v) => HIDDEN.test(v))) && !r.level_rules?.some((l) => l.value);

/** The stairs among Overture's rows, in order of their map id: [id, kind, line, width]. The width is left out when the map has none. Two flights with a short path between them also get that path, as their landing. */
export function stairsFrom(rows, { center, reach }) {
  const { exact: to, from } = project(center), out = [], count = new Map(), ends = new Set(), on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach;
  const lineOf = (r) => (r.geometry?.type === "LineString" ? r.geometry.coordinates.map(([lon, lat]) => to({ lat, lon })).map(([x, y]) => [x / 2, y / 2]) : []);
  const long = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
  const add = (r, kind, line) => {
    const way = wayOf(r), kept = simplify(line, 0.12);
    if (!way || !line.every(on) || long(kept) < 0.5) return false;
    const wide = r.width_rules?.find((w) => !w.between)?.value, n = (count.get(way) ?? 0) + 1;
    count.set(way, n);
    out.push([n > 1 ? `${way}-${n}` : way, kind, pack(kept.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })), ...(wide >= WIDE.least && wide <= WIDE.most ? [Math.round(wide * 10) / 10] : [])]);
    return true;
  };
  // Overture's own order can change from one release to the next.
  const sorted = [...rows].map((r) => [wayOf(r) ?? "", r.geometry?.coordinates?.[0]?.join() ?? "", r]).sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)) || (a[1] < b[1] ? -1 : 1)).map((r) => r[2]);
  for (const r of sorted) if (r.class === "steps" && open(r)) {
    const soft = r.road_surface?.some((s) => !s.between && SOFT.test(s.value));
    if (add(r, soft ? "trail" : "steps", lineOf(r))) for (const c of r.connectors ?? []) ends.add(c.connector_id);
  }
  for (const r of sorted) {
    if (!["footway", "pedestrian", "path"].includes(r.class) || /sidewalk|crosswalk/.test(r.subclass ?? "") || !open(r)) continue;
    const line = lineOf(r), all = long(line), cuts = (r.connectors ?? []).filter((c) => ends.has(c.connector_id)).map((c) => c.at * all).sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1], cuts[i]];
      if (b - a > LANDING || b - a < 0.5) continue;
      const part = [];
      let s = 0;
      for (let k = 0; k + 1 < line.length; k++) {
        const [p, q] = [line[k], line[k + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (t) => [p[0] + ((q[0] - p[0]) * (t - s)) / l, p[1] + ((q[1] - p[1]) * (t - s)) / l];
        if (l && s + l > a && s < b) { if (!part.length) part.push(at(Math.max(a, s))); part.push(at(Math.min(b, s + l))); }
        s += l;
      }
      if (part.length > 1) add(r, "landing", part);
    }
  }
  return out.sort((a, b) => parseInt(a[0].slice(1), 10) - parseInt(b[0].slice(1), 10) || (a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1)));
}

/** Writes `stairs.json`. `read` gives Overture's rows in a box, for tests and for reading many places at once. */
export async function addStairs(folder, say, { read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "stairs.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), box = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], rows = [];
  if (read) rows.push(...(await read(box))); else await overtureRows("transportation/segment", "stairs", box, COLUMNS, (r) => { if (/^(steps|footway|pedestrian|path)$/.test(r.class)) rows.push(r); }, say);
  const flights = stairsFrom(rows, place);
  if (!flights.some((f) => f[1] !== "landing")) { if (existsSync(file)) rmSync(file); return say(`Stairs: the map has none outdoors in ${place.name}.`); }
  writeFileSync(file, `{"source":"${FROM.source}","license":"${FROM.license}","read":"${new Date().toISOString().slice(0, 10)}","flights":[\n${flights.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  const landings = flights.filter((f) => f[1] === "landing").length;
  say(`Stairs: ${flights.length - landings} flights and ${landings} landings in ${place.name}.`);
}
