import { readFileSync } from "node:fs";
import { englandGround, englandRoofs, englandTrees, flight } from "../england.mjs";
import { paintListed } from "../listed.mjs";

const SCAN = flight(2023);
/** The town between the river and the first rises differs by only a few meters. Drawn as one even level, its lawns, courts and paths are as sharp as on a flat map. Castle Hill, the ridge to the west and the chalk hills in the southeast keep their height above it. */
const TOWN = 11, FROM = 15, RISES = 22;
export const evened = (z) => (z === undefined || z >= RISES ? z : z <= FROM ? TOWN : TOWN + ((z - FROM) / (RISES - FROM)) * (RISES - TOWN));

/** The old town with its colleges, from the Fitzwilliam Museum to Castle Hill and from Queen's Road to Jesus College. Mappers drew every lawn and path of its courts. */
const COLLEGES = [[52.1985, 0.1140], [52.1985, 0.1240], [52.2010, 0.1290], [52.2050, 0.1290], [52.2075, 0.1225], [52.2085, 0.1255], [52.2105, 0.1255], [52.2105, 0.1200], [52.2125, 0.1170], [52.2120, 0.1125], [52.2065, 0.1110], [52.2010, 0.1105]];

/** Two lawns that the map lacks: the Front Court of King's College, and Nevile's Court of Trinity College. Their edges are the walls in the laser scan, less a path of about 6 m. */
const LAWNS = [
  [[52.204580, 0.116081], [52.203987, 0.116191], [52.204054, 0.117203], [52.204638, 0.117085]],
  [[52.207166, 0.115182], [52.206873, 0.115071], [52.206779, 0.115735], [52.207072, 0.115846]],
];

/** What the scan takes for a treetop: the fountain in Trinity's Great Court, a corner of the hall beside it, and the edge of the Wren Library's roof. */
const NOT_TREES = [[52.206951, 0.116902], [52.207055, 0.116323], [52.207073, 0.115092]];
const trees = async (box) => (await englandTrees(box, { most: 85000, scan: SCAN })).filter((t) => !NOT_TREES.some(([lat, lon]) => Math.hypot(t.lat - lat, (t.lon - lon) * 0.613) < 5e-5));

/**
 * What old buildings are made of here. Good stone had to come by water, so only the colleges and churches have much of it. Houses in the old streets are yellow-gray local brick, or plaster over a wooden frame, and the terraces around them are the same brick with some red. In the villages, plaster is most common.
 * The list says where a building stands and not what it is made of, so which house gets which color is a guess.
 */
const PAINTS = {
  stone: { walls: ["#cfc3a6", "#c6b998", "#d8cdb3", "#96604a", "#bcae8c"], roofs: ["#77756f", "#6b7077", "#8a5a45"] },
  old: { walls: ["#c3b184", "#b8a67c", "#e2dac6", "#ece7da", "#d9cdb0", "#a87058", "#cbbb94"], roofs: ["#6b7077", "#8a5a45", "#77756f", "#80503f"] },
  brick: { walls: ["#c3b184", "#b8a67c", "#cbbb94", "#bba98a", "#9f6650"], roofs: ["#666a70", "#5a6066", "#77756f"] },
  village: { walls: ["#ece7da", "#e6dcc4", "#dfd2b4", "#c3b184", "#a87058"], roofs: ["#8a5a45", "#80503f", "#9a8a68", "#6b7077"] },
};
const listed = () => JSON.parse(readFileSync(new URL("./gb-cambridge-listed.json", import.meta.url), "utf8")).buildings;
const LIST = { name: "Historic England, National Heritage List for England, edited by OpenCities", license: "OGL-UK-3.0", url: "https://historicengland.org.uk/listing/the-list/data-downloads/", notice: "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026", used: "Where old buildings stand, to paint them as stone, brick or plaster" };
async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, { ...options, scan: SCAN });
  options.say?.(`Painted ${paintListed(buildings, listed(), options.center, PAINTS, got.sections)} old buildings as stone, brick or plaster.`);
  return { ...got, also: [LIST] };
}

// Cambridge, by the River Cam. The laser scan of 2023 measures its roofs, bare ground and trees, and is new enough for Eddington and most of the Biomedical Campus.
export default {
  box: [52.14, 0.03, 52.262, 0.222], whole: true, level: true, joins: true,
  ground: async (box, say) => { const at = await englandGround(box, say, undefined, { scan: SCAN }); return (lat, lon) => evened(at(lat, lon)); },
  roofs,
  source: { ...SCAN.source, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...SCAN.source, used: "Positions and heights of trees" }, read: trees, every: true },
  // June 24, 2026, was almost without clouds. It shows the gardens behind the houses and the fields around the town, which few mappers draw.
  greenery: { day: "S2C_MSIL2A_20260624T110621_R137_T30UYC_20260624T144908", cover: "ESA_WorldCover_10m_2021_v200_N51E000", mapped: COLLEGES, lawns: LAWNS, source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens and farmland that the map doesn't have" } },
};
