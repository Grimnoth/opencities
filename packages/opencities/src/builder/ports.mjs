// Container ports: the outlines of their terminals and the big cranes, from OpenStreetMap. `npm run new` runs this, and `npm run ports` reads them again. It writes only ports.json, so nothing else about a place changes.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pack } from "../engine/port-kinds.mjs";
import { area, boxOf, inside, project, simplify } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";
import { ringsOf } from "./piers.mjs";

const FILTERS = ['way["industrial"~"port|container"]', 'relation["industrial"~"port|container"]', 'way["man_made"="container_terminal"]', 'relation["man_made"="container_terminal"]', 'way["landuse"="industrial"]["name"~"[Cc]ontainer|コンテナ"]', 'node["man_made"="crane"]', 'way["man_made"="crane"]'];
/** Hectares. Smaller yards are depots, without a quay for large ships. */
const LEAST = 5;
/** How far a crane may stand from the outline of its terminal, in meters. The map often ends a terminal just before its quay. */
const BESIDE = 90;

/** Terminals for containers that the map doesn't call so, and the page of the port that does. */
export const KNOWN = {
  w27234567: "https://www.oaklandseaport.com/facilities/seaport-facilities", w27234584: "https://www.oaklandseaport.com/facilities/seaport-facilities", w27234534: "https://www.oaklandseaport.com/facilities/seaport-facilities",
  w1208387139: "https://nwseaportalliance.com/terminal-18", w307509764: "https://www.portseattle.org/news/ssa-marine-brings-four-largest-cranes-west-coast-terminal-5-seattle",
  w666016405: "https://portoflosangeles.org/Business/Terminals/Container", r9256990: "https://portoflosangeles.org/Business/Terminals/Container",
  r18491464: "https://miamidade.gov/portmiami/container-terminals.asp", r18491465: "https://miamidade.gov/portmiami/container-terminals.asp", r18491466: "https://miamidade.gov/portmiami/container-terminals.asp",
  w557412429: "https://gaports.com/cargo/container/", w1126744103: "https://pib.gov.in/PressReleasePage.aspx?PRID=2218315",
};
/** Terminals whose cranes still stand, while we know of no containers there today: only the cranes are drawn. */
export const IDLE = new Set(["w27234770", "w27234812", "w307511370", "w307511442"]);
/** What the map calls a container terminal, but isn't one now: cruise ships and events in Sydney, wind turbines in Gdańsk, as the map's own note says, Copenhagen's old terminal, which has moved (https://www.mynewsdesk.com/copenhagen-malmo-port-cmp/news/after-56-years-container-operations-move-from-levantkaj-to-ydre-nordhavn-516217), and Havana's, because we found no page that says it is still in use. */
const NOT = new Set(["w241998146", "w434179460", "w1188598243", "w30746057", "w235085962"]);
/** Places where long rows of these cranes stand outside every outlined terminal, and the page that says they are for containers. In Oakland they are Howard Terminal's, which is empty. */
export const ROWS_IN = { "us/oakland": "https://www.oaklandseaport.com/facilities/seaport-facilities", "us/long-beach": "https://www.msci.org/wp-content/uploads/2018/12/Port-of-Long-Beach-Facts-at-a-Glance.pdf" };
const LABEL = /container (\S+ )?(terminal|port)|コンテナ(ターミナル|埠頭|バース)|contenedores|contentores|kontenerowy/i;

/** Whether the map says that ships bring containers here. */
export function isTerminal(t) {
  if (t.natural || t.building || t.leisure || /^(proposed|construction|harbour|railway)$/.test(t.landuse ?? "") || /depot|stacking/.test(t.industrial ?? "")) return false;
  return t.man_made === "container_terminal" || t.industrial === "container_terminal" || /^container/.test(t.cargo ?? "") || t["seamark:harbour:category"] === "container" || (t.landuse === "industrial" && LABEL.test([t.name, t["name:en"]].join(" ")) && !/rail/i.test(t.name ?? ""));
}
const away = ([x, y], r) => Math.min(...r.map(([a, b], i) => { const [c, d] = r[(i + 1) % r.length], dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a + dx * t - x, b + dy * t - y); }));

/** The terminals and cranes of a place: [id, outline] and [id, spot], each with "idle" at its end where no ships come today. */
export function portsFrom(elements, { center, reach, id: place }) {
  const { exact, from } = project(center), at = ({ lat, lon }) => exact({ lat, lon }).map((v) => v / 2), back = (l) => pack(l.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; }));
  const yards = [], cranes = [], seen = new Set(), near = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach;
  /** Hectares of an outline that this map draws. */
  const drawn = (r) => { const [a, b, c, d] = boxOf(r); let n = 0; for (let x = a + 20; x < c; x += 40) for (let y = b + 20; y < d; y += 40) if (near([x, y]) && inside([x, y], r)) n++; return n * 0.16; };
  for (const e of elements) {
    const t = e.tags ?? {}, key = `${e.type[0]}${e.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (t.man_made === "crane") {
      if (/tower|travel|jib|floating/.test(t["crane:type"] ?? "") || t.disused === "yes" || e.type === "relation") continue;
      const all = (e.type === "node" ? [e] : e.geometry ?? []).filter(Boolean).map(at), line = all.length > 3 && all[0].join() === all.at(-1).join() ? all.slice(0, -1) : all;
      if (!line.length) continue;
      const spot = [0, 1].map((i) => line.reduce((s, p) => s + p[i], 0) / line.length);
      if (near(spot)) cranes.push({ key, spot, sure: /portal|gantry/.test(t["crane:type"] ?? "") || !t["crane:type"] });
      continue;
    }
    const idle = IDLE.has(key);
    if (NOT.has(key) || !(idle || KNOWN[key] || isTerminal(t))) continue;
    for (const ring of ringsOf(e)) { const r = simplify(ring.map(([lat, lon]) => at({ lat, lon })), 1), size = Math.abs(area(r) * 4) / 1e4; if (size >= LEAST && drawn(r) >= LEAST) yards.push({ key, r, size, idle }); }
  }
  // A port and each of its berths can both be on the map. The largest outline stands for all.
  yards.sort((a, b) => b.size - a.size);
  const kept = yards.filter((y, i) => !yards.slice(0, i).some((o) => y.r.filter((p) => inside(p, o.r)).length > y.r.length / 2));
  const beside = ({ spot }) => kept.some(({ r }) => inside(spot, r) || away(spot, r) < BESIDE), sure = cranes.filter((c) => c.sure), row = (c) => sure.filter((o) => Math.hypot(o.spot[0] - c.spot[0], o.spot[1] - c.spot[1]) < 350).length > 2;
  const used = cranes.filter((c) => beside(c) || (ROWS_IN[place] && c.sure && row(c))), alone = used.filter((c, i) => !used.slice(0, i).some((o) => Math.hypot(o.spot[0] - c.spot[0], o.spot[1] - c.spot[1]) < 12));
  const order = (a, b) => (a[0][0] === b[0][0] ? Number(a[0].slice(1)) - Number(b[0].slice(1)) : a[0][0] < b[0][0] ? -1 : 1);
  return { terminals: kept.map(({ key, r, idle }) => [key, back(r), ...(idle ? ["idle"] : [])]).sort(order), cranes: alone.map((c) => [c.key, back([c.spot]), ...(place === "us/oakland" && !beside(c) ? ["idle"] : [])]).sort(order) };
}

/** Writes `ports.json`, or takes it away where there is no container port. `extract` is a downloaded map, which saves asking at all. */
export async function addPorts(folder, say, { extract, read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "ports.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const found = (read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [FILTERS], edges)[0] : await overpass(`[out:json][timeout:180];(${FILTERS.map((f) => `${f}(${box});`).join("")});out body geom;`, { maxAge: RECENT })) ?? [];
  const { terminals, cranes } = portsFrom(found, place);
  if (!terminals.length && !cranes.length) { if (existsSync(file)) rmSync(file); return say(`Ports: ${place.name} has no container port on the map.`); }
  const rows = (list) => list.map((r) => JSON.stringify(r)).join(",\n");
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","terminals":[\n${rows(terminals)}\n],"cranes":[\n${rows(cranes)}\n]}\n`);
  say(`Ports: ${terminals.length} container terminals and ${cranes.length} cranes in ${place.name}.`);
}
