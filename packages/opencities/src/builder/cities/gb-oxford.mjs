import { readFileSync } from "node:fs";
import { EA, englandGround, englandRoofs, englandTrees, flight } from "../england.mjs";
import { area, boxOf, inside, METERS } from "../geo.mjs";

/** The flight of early 2023, which has the city center and everything east of it. West of the railway, the 2022 composite fills in. */
export const SCAN = flight(2023);

/** Where the listed buildings are, from Historic England. */
const listed = () => JSON.parse(readFileSync(new URL("./gb-oxford-listed.json", import.meta.url), "utf8")).buildings;
const HE = { name: "Historic England, National Heritage List for England, edited by OpenCities", license: "OGL-UK-3.0", url: "https://historicengland.org.uk/listing/the-list/data-downloads/", notice: "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026", used: "Which old buildings are painted as stone, plaster or brick" };

/**
 * What old buildings are made of here. Colleges, churches and the villages around are golden limestone. Of the houses in the old streets, some are stone and some are plastered and painted. The villas of the suburbs are pale brick, or red. Newer buildings between the colleges mostly match the stone.
 * The list doesn't give a material, so which house gets which is a guess.
 */
const WALLS = { stone: ["#dcc28f", "#d3b984", "#e3cc9d", "#c9ae7e"], old: ["#dcc28f", "#d0b684", "#e8dfcb", "#e0d3b6", "#ebe5d6", "#dfc6a4", "#d6bd93"], villa: ["#d4ba89", "#cbb07d", "#dbc59a", "#a4614c", "#b26d55"], infill: ["#d8c49a", "#cbb88f", "#dcd3c0", "#c6b088", "#e2dac8", "#b98f72"] };
/** Stone slates from Stonesfield, Welsh slate and clay tiles. */
const ROOFS = { stone: ["#857c6d", "#7b7468", "#686c70"], old: ["#857c6d", "#686c70", "#8f6552", "#7b7468"], villa: ["#5f656b", "#686c70", "#8f6552"], infill: ["#686c70", "#7b7468", "#85888a"] };
/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const pick = (list, s) => list[Math.floor(roll(s) * list.length)];
const gap = ([x, y], ring) => { if (inside([x, y], ring)) return 0; let best = Infinity; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); }); return best; };

/** Colors each building that a point of the list stands on or beside, and any other inside `old`, an outline of [lat, lon] corners. It leaves out what the map records a color or material for. Says how many. */
export function paintListed(buildings, points, center, sections = [], old = []) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), to = (lat, lon) => [(lon - center[1]) * kx, (lat - center[0]) * METERS], done = new Map(), core = old.map(([lat, lon]) => to(lat, lon)), spots = points.map(([lat, lon, kind]) => [to(lat, lon), kind]), cells = new Map();
  for (const s of spots) { const k = s[0].map((v) => Math.floor(v / 50)).join(); if (cells.has(k)) cells.get(k).push(s); else cells.set(k, [s]); }
  for (const b of buildings) {
    const line = (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry ?? []).filter(Boolean).map((q) => to(q.lat, q.lon)), t = b.tags ?? (b.tags = {});
    if (line.length < 4 || Math.abs(area(line)) * 4 < (core.length && inside(line[0], core) ? 6 : 40) || t["building:colour"] || t["building:material"]) continue; // `area` expects half meters. Stair towers of colleges are small.
    const [x0, y0, x1, y1] = boxOf(line); let best = 8, kind = null;
    for (let i = Math.floor((x0 - 8) / 50); i <= Math.floor((x1 + 8) / 50); i++) for (let j = Math.floor((y0 - 8) / 50); j <= Math.floor((y1 + 8) / 50); j++) for (const [p, k] of cells.get(`${i},${j}`) ?? []) { const d = gap(p, line); if (d < best) [best, kind] = [d, k]; }
    if (!kind && core.length && inside(line[0], core)) kind = "infill";
    if (!kind) continue;
    const paint = { "building:colour": pick(WALLS[kind], b.id) };
    if (!t["roof:colour"] && !t["roof:material"]) paint["roof:colour"] = pick(ROOFS[kind], `${b.id} roof`);
    Object.assign(t, paint); done.set(b.id, paint);
    for (const o of b.official ? [b.official, ...(b.official.pieces ?? [])] : []) { o.walls = paint["building:colour"]; o.color ||= paint["roof:colour"] ?? ""; }
  }
  for (const s of sections) { const paint = done.get(Math.floor(s.id / 100)); if (paint) s.tags = { ...paint, ...s.tags }; }
  return done.size;
}

/** Huts under trees, such as the boathouse for punts at Magdalen Bridge. The scan reads the top of the tree over them, so they get the height of one floor. */
const HUTS = new Set([993452213, 989024482, 860015915, 839828460]);
export function lowerHuts(buildings, sections = []) {
  for (const b of buildings) if (HUTS.has(b.id)) { delete b.official; b.tags = { ...b.tags, height: "3.5" }; }
  return sections.filter((s) => !HUTS.has(Math.floor(s.id / 100)));
}

async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, { ...options, scan: SCAN });
  if (got.sections) got.sections = lowerHuts(buildings, got.sections); else lowerHuts(buildings);
  options.say?.(`Gave ${paintListed(buildings, listed(), options.center, got.sections, CENTER)} old buildings and their neighbors the color of stone, plaster or brick.`);
  return { ...got, also: [HE, { ...EA, used: "The same, and trees, west of the railway" }] };
}

/** The middle of the city, where new buildings mostly match the stone. */
const CENTER = [[51.7460, -1.2640], [51.7460, -1.2450], [51.7505, -1.2430], [51.7580, -1.2470], [51.7600, -1.2640], [51.7520, -1.2700]];

/** The old city, Port Meadow and the two rivers differ by only a few meters. Drawn as one even level, college lawns and paths are as sharp as on a flat map. Headington Hill, Boars Hill and Wytham rise above it. */
const TOWN = 61, FROM = 67, RISES = 76;
export const evened = (z) => (z === undefined || z >= RISES ? z : z <= FROM ? TOWN : TOWN + ((z - FROM) / (RISES - FROM)) * (RISES - TOWN));

/** The old city and its colleges, where mappers drew every lawn and path. */
const COLLEGES = [[51.7475, -1.2620], [51.7475, -1.2465], [51.7505, -1.2440], [51.7555, -1.2465], [51.7590, -1.2520], [51.7605, -1.2600], [51.7575, -1.2665], [51.7520, -1.2660]];

// Oxford, between the Thames and the Cherwell.
export default {
  box: [51.67, -1.36, 51.84, -1.14], whole: true, level: true, joins: true, rails: true, roofs,
  ground: async (box, say) => { const at = await englandGround(box, say, undefined, { scan: SCAN }); return (lat, lon) => evened(at(lat, lon)); },
  source: { ...SCAN.source, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...SCAN.source, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 85000, scan: SCAN }), every: true },
  // May 25, 2026, had no clouds at all. It shows the gardens behind the houses and the fields around the city, which few mappers draw.
  greenery: { day: "S2C_MSIL2A_20260525T110621_R137_T30UXC_20260525T144513", cover: "ESA_WorldCover_10m_2021_v200_N51W003", mapped: COLLEGES, source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens and farmland that the map doesn't have" } },
};
