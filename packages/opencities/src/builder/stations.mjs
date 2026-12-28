import { METERS } from "./geo.mjs";

const systems = {
  "us/new-york": ["nyc"], "gb/london": ["tube"], "fr/paris": ["metro"], "us/honolulu": ["skyline"],
  "jp/tokyo": ["tokyo-metro", "toei"], "us/chicago": ["chicago"], "us/washington": ["washington"],
  "hk/hong-kong": ["mtr"], "sg/singapore": ["mrt"], "mx/mexico-city": ["mexico-city"],
  "br/sao-paulo": ["sao-paulo"], "th/bangkok": ["bangkok"], "se/stockholm": ["stockholm"], "cz/prague": ["prague"],
};
const bay = ["us/san-francisco", "us/daly-city", "us/oakland", "us/san-mateo", "us/redwood-city"];
// These photos confirm a descent even though the way has no level. OSM puts
// the subway node at the bottom; start at the other end of the uphill way.
const uphill = new Set([181509070, 1126606215, 1126606216]);
const shelters = new Map([[181509070, "abbesses"], [53671132, "opportune"], [1028576763, "castro"]]);
const market = new Set(["Civic Center", "Powell Street", "Montgomery Street", "Embarcadero"]);
export const systemsIn = (id) => bay.includes(id) ? ["bart", "muni", "vta"] : systems[id] ?? [];

export function stationQuery(box) {
  return `[out:json][timeout:120];
node[railway=subway_entrance](${box})->.doors;
.doors out body;
rel(bn.doors)[public_transport=stop_area];out body;
way(bn.doors)[highway~"^(steps|footway)$"];out body geom;
nwr[railway~"^(station|halt|tram_stop)$"][name](${box});out center;`;
}

function network(t) {
  const name = `${t.network ?? ""};${t.operator ?? ""}`;
  if (/NYC Subway|New York City Transit/.test(name)) return "nyc";
  if (/London Underground/.test(name)) return "tube";
  if (/Métro de Paris/.test(name) || (/RATP/.test(name) && t.station === "subway")) return "metro";
  if (/BART|Bay Area Rapid Transit/.test(name)) return "bart";
  if (/Muni\b|San Francisco Municipal Railway/.test(name)) return "muni";
  if (/VTA\b|Santa Clara Valley Transportation Authority/.test(name)) return "vta";
  if (/Skyline/.test(name)) return "skyline";
  if (/都営地下鉄|都営.+線|東京都交通局/.test(name)) return "toei";
  if (/東京メトロ|東京地下鉄/.test(name)) return "tokyo-metro";
  if (/\bCTA\b|Chicago Transit Authority/.test(name)) return "chicago";
  if (/Washington Metro|\bWMATA\b/.test(name)) return "washington";
  if (/\bMTR\b|港鐵/.test(name) && t.station !== "train") return "mtr";
  if (t.network === "Mass Rapid Transit") return "mrt";
  if (/STC Metro|Sistema de Transporte Colectivo/.test(name)) return "mexico-city";
  if (t.station === "subway" && /Metropolitano de São Paulo|ViaQuatro|Motiva Linha 4|Via ?Mobilidade|LinhaUni/.test(name)) return "sao-paulo";
  if (/ทางด่วนและรถไฟฟ้ากรุงเทพ/.test(name)) return "bangkok";
  if (t.network === "SL" && t.station === "subway") return "stockholm";
  if (t.network === "Pražské metro") return "prague";
}

export function stationsFrom(rows, place) {
  const systems = systemsIn(place.id), wide = METERS * Math.cos(place.center[0] * Math.PI / 180);
  const distance = (a, b) => Math.hypot((a.lat - b.lat) * METERS, (a.lon - b.lon) * wide);
  const heading = (a, b) => (Math.round(Math.atan2((b.lon - a.lon) * wide, (b.lat - a.lat) * METERS) * 180 / Math.PI) + 360) % 360;
  const stations = [], doors = [], paths = new Map(), areas = new Map();
  for (const row of rows) if (row.type === "relation" && row.tags?.public_transport === "stop_area") {
    const members = new Set(row.members.map((m) => m.type + m.ref));
    for (const key of members) {
      if (!areas.has(key)) areas.set(key, []);
      areas.get(key).push({ members, system: network(row.tags) });
    }
  }
  for (const row of rows) {
    const { tags: t = {}, id, type } = row;
    if (type === "way" && t.highway && row.geometry) {
      for (const node of [row.nodes[0], row.nodes.at(-1)]) {
        if (!paths.has(node)) paths.set(node, []);
        paths.get(node).push(row);
      }
    } else if (t.railway === "subway_entrance") doors.push(row);
    else {
      if (!t.name || !["station", "halt", "tram_stop"].includes(t.railway)) continue;
      if (t.railway === "tram_stop" && t.light_rail !== "yes") continue;
      const at = row.center ?? row, key = type + id;
      // Paris often identifies the network only on the stop area, not on each line's station.
      const system = t.station === "train" ? undefined : network(t) ?? areas.get(key)?.find((a) => a.system)?.system ??
        (place.id === "fr/paris" && t.station === "subway" && !t.network ? "metro" : undefined);
      if (Math.max(Math.abs(at.lat - place.center[0]) * METERS, Math.abs(at.lon - place.center[1]) * wide) > place.reach) continue;
      stations.push({ at, system, name: t.name, key });
    }
  }
  const signs = [], served = new Set();
  for (const door of doors) {
    const system = network(door.tags), area = areas.get("node" + door.id);
    if (door.tags.station === "train" || ["PATH", "Metro-North Railroad", "LIRR", "Elizabeth Line", "Trenes Suburbanos de México"].includes(door.tags.network)) continue;
    let station, matched = false, best = 250;
    for (const s of stations) {
      if (system && system !== s.system) continue;
      const member = area?.some((a) => a.members.has(s.key)) ?? false;
      const d = distance(s.at, door);
      if (member !== matched ? member : d < best) {
        station = s; matched = member; best = d;
      }
    }
    // Don't label another network's entrance after a nearby subway station.
    if (!station || !systems.includes(station.system)) continue;
    const ways = paths.get(door.id) ?? [];
    const reverse = ways.find((w) => uphill.has(w.id) && w.tags.highway === "steps" && w.tags.incline === "up" && w.nodes[0] === door.id);
    const down = (way) => {
      const t = way.tags, first = way.nodes[0] === door.id;
      if (t.incline === (first ? "up" : "down") || t.bridge === "yes") return false;
      return t.location === "underground" || t.tunnel === "yes" || Number(t.layer) < 0 || t.level?.split(";").some((n) => Number(n) < 0);
    };
    const steps = reverse ?? ways.find((w) => w.tags.highway === "steps" && down(w));
    const way = steps ?? ways.find(down) ?? ways[0];
    const next = way && way.geometry[way.nodes[0] === door.id ? 1 : way.geometry.length - 2];
    const top = reverse?.geometry.at(-1) ?? door;
    const angle = reverse ? heading(top, reverse.geometry.at(-2)) : next ? (heading(door, next) + (down(way) ? 0 : 180)) % 360 : heading(door, station.at);
    const shelter = steps && (bay.includes(place.id) && market.has(station.name) ? "market" : shelters.get(steps.id));
    signs.push([top.lat, top.lon, station.system, station.name, angle, ...(steps ? [1] : []), ...(shelter ? [shelter] : [])]);
    served.add(station);
  }
  for (const s of stations) if (!served.has(s) && systems.includes(s.system) && ["bart", "muni", "vta", "skyline"].includes(s.system)) {
    signs.push([s.at.lat, s.at.lon, s.system, s.name, 0]);
  }
  return signs;
}
