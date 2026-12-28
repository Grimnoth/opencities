import { readFileSync } from "node:fs";
import { englandGround, englandRoofs, englandTrees, flight } from "../england.mjs";
import { inside, METERS } from "../geo.mjs";
import { paintListed } from "../listed.mjs";

const SCAN = flight(2019);
/** The old town and the meadows of the Stour lie between 5 and 16 m above the sea. Drawn as one even level, its lanes, courts and lawns are as sharp as on a flat map. St Martin's Hill, the slopes of St Dunstan's and the hills of the university keep their height above it. */
const TOWN = 11, FROM = 16, RISES = 23;
export const evened = (z) => (z === undefined || z >= RISES ? z : z <= FROM ? TOWN : TOWN + ((z - FROM) / (RISES - FROM)) * (RISES - TOWN));

/** The city inside its medieval walls, and St Augustine's Abbey beside it. Mappers drew the lawns and paths of the precincts here. */
const OLD_TOWN = [[51.2752, 1.0742], [51.2741, 1.0772], [51.2743, 1.0795], [51.2763, 1.0826], [51.2768, 1.0850], [51.2768, 1.0905], [51.2791, 1.0905], [51.2796, 1.0868], [51.2821, 1.0858], [51.2838, 1.0838], [51.2832, 1.0790], [51.2814, 1.0752], [51.2790, 1.0745]];
const OLD_RING = OLD_TOWN.map(([lat, lon]) => [lon, lat]);

/** Along the southern city wall the ground behind it was heaped up to its walk. The wall, its towers, that bank and the Dane John, a Roman burial mound, are models of their own, so the ground there is even. */
const WALLS = [[51.2768, 1.0736], [51.2737, 1.0762], [51.2736, 1.0803], [51.2762, 1.0834], [51.2776, 1.0856], [51.2800, 1.0856], [51.2800, 1.0736]].map(([lat, lon]) => [lon, lat]);
const land = (z, lat, lon) => (z !== undefined && inside([lon, lat], WALLS) ? TOWN : evened(z));
/** The cathedral's grounds and the abbey, where mappers drew every lawn. Elsewhere the satellite says where gardens are. */
const LAWNS = [[51.2790, 1.0800], [51.2796, 1.0868], [51.2821, 1.0858], [51.2813, 1.0797]];

/** What the scan takes for treetops: pieces of the abbey, the city wall and the cathedral. */
const NOT_TREES = [[51.27461, 1.07775], [51.27588, 1.08118], [51.27773, 1.08424], [51.2778, 1.08432], [51.27834, 1.08743], [51.27857, 1.08493], [51.27961, 1.08374], [51.27993, 1.08561]];
const trees = async (box) => (await englandTrees(box, { most: 70000, scan: SCAN })).filter((t) => !NOT_TREES.some(([lat, lon]) => Math.hypot(t.lat - lat, (t.lon - lon) * 0.625) < 5e-5));

/**
 * What old buildings are made of here. Kent has little building stone, so only the churches and the priory have it: cream stone from Caen in Normandy, gray ragstone and flint. Houses in the old streets have timber frames under pale plaster, or fronts of red brick and of tiles that look like brick, and nearly all have orange and brown clay tiles.
 * The list says where a building stands and not what it is made of, so which house gets which color is a guess.
 */
const PAINTS = {
  stone: { walls: ["#c2b696", "#b5ab92", "#a59d8b", "#cabd9d"], roofs: ["#8f5f48", "#84594a", "#7d7a74"] },
  old: { walls: ["#ebe5d6", "#e4dac2", "#d9cba8", "#9c5f49", "#8c5443", "#ece8de", "#c9b48b", "#a96f55"], roofs: ["#95583f", "#8a5440", "#a0634a", "#7e4f3f", "#8d5d46"] },
  brick: { walls: ["#96604a", "#b59c72", "#e6e1d4", "#8a5544", "#c2ab80"], roofs: ["#5e6469", "#666b70", "#8a5642"] },
  village: { walls: ["#ebe5d6", "#9c5f49", "#8c5443", "#e4dac2", "#a96f55"], roofs: ["#95583f", "#8a5440", "#a0634a", "#7e4f3f"] },
};
/** Kent's clay tiles, Welsh slate, and the brown and red concrete tiles of later houses. */
const PEG = ["#98603f", "#8e5a41", "#a3694a", "#825440"], SLATE = ["#5b6066", "#666a6e", "#53595f"], LATER = ["#76564a", "#87584a", "#6b5c54", "#8f5c47", "#7f6455"], LEAD = "#98a0a5";
const listed = () => JSON.parse(readFileSync(new URL("./gb-canterbury-listed.json", import.meta.url), "utf8")).buildings;
const LIST = { name: "Historic England, National Heritage List for England, edited by OpenCities", license: "OGL-UK-3.0", url: "https://historicengland.org.uk/listing/the-list/data-downloads/", notice: "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026", used: "Where old buildings stand, to paint them as stone, brick or plaster" };
/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const of = (list, name) => list[Math.floor(roll(`${name} shade`) * list.length)];

/** The scan has no colors. Seen from above, most roofs in the old town are clay tiles, the terraces around it are slate, and later houses have brown or red tiles. A color that the map records stays. */
async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, { ...options, scan: SCAN }), [lat0, lon0] = options.center, kx = Math.cos((lat0 * Math.PI) / 180);
  options.say?.(`Painted ${paintListed(buildings, listed(), options.center, PAINTS, got.sections)} old buildings as stone, brick or plaster.`);
  for (const b of buildings) {
    if (!b.official) continue;
    const t = b.tags ?? {}, p = (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry)?.find(Boolean);
    if (!p || t["roof:colour"]) continue;
    const away = Math.hypot(p.lat - lat0, (p.lon - lon0) * kx) * METERS, old = inside([p.lon, p.lat], OLD_RING), row = old ? `${b.id}` : `${t["addr:street"] ?? ""} ${Math.round(p.lat * 1500)} ${Math.round(p.lon * 900)}`, r = roll(row);
    const kind = b.official.church ? null : t["roof:material"] === "slate" ? SLATE : old ? (r < 0.68 ? PEG : r < 0.86 ? SLATE : LATER) : away < 1500 ? (r < 0.5 ? SLATE : r < 0.75 ? PEG : LATER) : r < 0.08 ? SLATE : r < 0.24 ? PEG : LATER;
    const color = kind ? of(kind, row) : LEAD;
    for (const o of [b.official, ...(b.official.pieces ?? [])]) o.color ||= color;
  }
  return { ...got, also: [LIST] };
}

// Canterbury, by the River Stour. The laser scan of December 2019 measures its roofs, bare ground and trees.
export default {
  box: [51.2, 0.96, 51.36, 1.21], whole: true, level: true, joins: true, roofs,
  ground: async (box, say) => { const at = await englandGround(box, say, undefined, { scan: SCAN }); return (lat, lon) => land(at(lat, lon), lat, lon); },
  source: { ...SCAN.source, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...SCAN.source, used: "Positions and heights of trees" }, read: trees, every: true },
  // May 27, 2026, was without clouds. It shows the gardens behind the houses, and the fields and orchards around the city, which few mappers draw.
  greenery: { day: "S2B_MSIL2A_20260527T105619_R094_T31UCS_20260527T133135", cover: "ESA_WorldCover_10m_2021_v200_N51E000", mapped: LAWNS, source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens and farmland that the map doesn't have" } },
};
