import { readFileSync } from "node:fs";
import { EA, englandFine, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { inside, METERS } from "../geo.mjs";
import { paintListed } from "../listed.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** The old town on the hill, inside the line of the Roman walls and the cathedral's close, with Steep Hill and Newport, as [lat, lon]. */
const HILL = [[53.2306, -0.5432], [53.2306, -0.5330], [53.2345, -0.5312], [53.2376, -0.5330], [53.2400, -0.5375], [53.2386, -0.5440], [53.2340, -0.5450]].map(([lat, lon]) => [lon, lat]);
/** Orange clay pantiles, Welsh slate, the red and brown tiles of later houses, and lead. Read from openly licensed photos in soft daylight. */
const PANTILE = ["#a8674a", "#9c5f45", "#b07252", "#925843"], SLATE = ["#5c6167", "#676b6f", "#545a60"], LATER = ["#7f5647", "#8d5a45", "#6f5d53", "#975f49"], LEAD = "#9aa1a5";
/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const of = (list, name) => list[Math.floor(roll(`${name} shade`) * list.length)];

/**
 * What the listed buildings are made of. The cathedral, the gates and most houses of its close are warm limestone from quarries beside the city. Other old houses on the hill are red-brown brick, some with cream render or stone, and the High Street has more render.
 * The list says where a building stands and not what it is made of, so which house gets which color is a guess.
 */
const PAINTS = {
  stone: { walls: ["#c4b08a", "#b9a47e", "#cdbb97", "#bba883"], roofs: ["#a8674a", "#9c5f45", "#676b6f", "#8d5a45"] },
  close: { walls: ["#93604c", "#a06a53", "#86574a", "#c4b08a", "#e3d9c3", "#9a6650", "#ded0b2"], roofs: ["#a8674a", "#b07252", "#9c5f45", "#5c6167", "#925843"] },
  high: { walls: ["#93604c", "#e3d9c3", "#a06a53", "#d8ccb2", "#c4b08a", "#7f5346", "#ece5d6"], roofs: ["#5c6167", "#9c5f45", "#676b6f", "#7f5647"] },
  brick: { walls: ["#93604c", "#a06a53", "#86574a", "#b39a72", "#9a6650"], roofs: ["#5c6167", "#676b6f", "#8d5a45"] },
  village: { walls: ["#c4b08a", "#b9a47e", "#a06a53", "#cdbb97"], roofs: ["#a8674a", "#9c5f45", "#8d5a45"] },
};
const listed = () => JSON.parse(readFileSync(new URL("./gb-lincoln-listed.json", import.meta.url), "utf8")).buildings;
const LIST = { name: "Historic England, National Heritage List for England, edited by OpenCities", license: "OGL-UK-3.0", url: "https://historicengland.org.uk/listing/the-list/data-downloads/", notice: "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026", used: "Where old buildings stand, to paint them as stone, brick or render" };

const FOUND = { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" };
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Roofs for the map's buildings, and for the houses that Microsoft found in aerial photos: the map lacks most of the suburbs. Where the laser saw nothing stand, there is no house. The scan has no colors. Seen from above, most roofs on the hill are pantiles, the terraces below it are slate or its later replacements, and newer houses have brown or red tiles. The share of each is a guess from photos, and a color that the map records stays. */
async function roofs(buildings, box, options) {
  const pieces = unmapped(await overturePieces(box, options.say), buildings.map(lineOf).filter((l) => l.length > 3)), own = new Set(buildings.map((b) => b.id));
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  const got = await englandRoofs([...buildings, ...houses], box, options), stands = (b) => b.official?.rise || b.tags.height, [lat0, lon0] = options.center, kx = Math.cos((lat0 * Math.PI) / 180);
  for (const b of [...buildings, ...houses]) {
    if (!b.official) continue;
    const t = b.tags ?? {}, p = (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry)?.find(Boolean), said = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t["roof:colour"] ?? "")?.[1];
    if (!p) continue;
    // A terrace was built at once, so it has one kind of roof.
    const away = Math.hypot(p.lat - lat0, (p.lon - lon0) * kx) * METERS, old = inside([p.lon, p.lat], HILL), house = `${b.id}`, row = old ? house : `${t["addr:street"] ?? ""} ${Math.round(p.lat * 1500)} ${Math.round(p.lon * 900)}`, r = roll(row);
    const kind = b.official.church ? null : t["roof:material"] === "slate" ? SLATE : old ? (r < 0.62 ? PANTILE : r < 0.86 ? SLATE : LATER) : away < 1900 ? (r < 0.5 ? SLATE : r < 0.68 ? PANTILE : LATER) : r < 0.1 ? SLATE : r < 0.3 ? PANTILE : LATER;
    const color = said ? `#${said.length === 3 ? [...said].map((c) => c + c).join("") : said}` : kind ? of(kind, old ? house : row) : LEAD;
    for (const o of [b.official, ...(b.official.pieces ?? [])]) o.color ||= color;
  }
  options.say?.(`Painted ${paintListed(buildings, listed(), options.center, PAINTS, got.sections)} old buildings as stone, brick or render.`);
  // The wings of these houses have no map id to belong to.
  return { ...got, sections: got.sections.filter((s) => own.has(Math.floor(s.id / 100))), houses: pieces.flatMap((q, i) => (stands(houses[i]) ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])), also: [LIST, FOUND] };
}

// Lincoln, whose cathedral and castle stand on the edge of a limestone ridge, about 60 m above the River Witham and the flat land beside it. The slope between them is steep enough to need a height every 10 m.
export default {
  box: [53.165, -0.66, 53.295, -0.42], ground: englandGround, whole: true, hilly: true, step: 10, joins: true, rails: true, roofs,
  // The castle's walls stand on steep banks with gates cut through them, and the Witham runs between quay walls under High Bridge. OpenStreetMap's outlines lie 3 m south of the scan there.
  finer: { spots: [[53.2350, -0.5410, 135], [53.2285, -0.5405, 70]], read: (center, half) => englandFine([center[0] + 3 / METERS, center[1]], half) },
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 60000 }) },
};
