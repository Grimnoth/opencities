import { readFileSync } from "node:fs";
import { EA, englandDecks, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { paintListed } from "../listed.mjs";

/**
 * What old buildings are made of here. The churches are dark red Heavitree stone and brown-purple volcanic stone. Houses inside the walls are mostly plaster over a wooden frame, with some brick. Southernhay and the other Georgian rows are warm red brick, and the terraces and villas of the 1820s are white or cream stucco.
 * The list says where a building stands and not what it is made of, so which house gets which color is a guess.
 */
const PAINTS = {
  church: { walls: ["#9c7463", "#a58272", "#927a6e", "#a9897a"], roofs: ["#686c70", "#73767a"] },
  quay: { walls: ["#a5725f", "#9a8273", "#a9816c", "#8f7467"], roofs: ["#5f656b", "#6b6f73"] },
  old: { walls: ["#e9e2d2", "#ded3bd", "#f0ebdf", "#d8c6a8", "#a9654e", "#cdb79a", "#e4d8c4", "#b3725a"], roofs: ["#5f656b", "#6b6f73", "#80594a", "#676258"] },
  brick: { walls: ["#ad6349", "#a65c44", "#b56d52", "#9f5842"], roofs: ["#5b6167", "#666a6e"] },
  stucco: { walls: ["#efeadd", "#e8dfcb", "#f2eee4", "#e3d6bd", "#dccdb0"], roofs: ["#5b6167", "#666a6e"] },
  town: { walls: ["#e9e2d2", "#ad6349", "#ded3bd", "#a5614b", "#efeadd", "#b98a70"], roofs: ["#5b6167", "#666a6e", "#7c5a4c"] },
  topsham: { walls: ["#efeadd", "#e6dcc6", "#a8634c", "#f1ede2", "#d9c5a5", "#c98f76", "#d6dcdc"], roofs: ["#5f656b", "#7c5a4c", "#6b6f73"] },
  village: { walls: ["#efeadd", "#e8dcc3", "#e3cfae", "#a5725f", "#e9e2d2"], roofs: ["#6b6f73", "#8b7a5e", "#7c5a4c"] },
};
const listed = () => JSON.parse(readFileSync(new URL("./gb-exeter-listed.json", import.meta.url), "utf8")).buildings;
const LIST = { name: "Historic England, National Heritage List for England, edited by OpenCities", license: "OGL-UK-3.0", url: "https://historicengland.org.uk/listing/the-list/data-downloads/", notice: "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026", used: "Where old buildings stand, to paint them as stone, brick or plaster" };
async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, options);
  options.say?.(`Painted ${paintListed(buildings, listed(), options.center, PAINTS, got.sections)} old buildings as stone, brick or plaster.`);
  return { ...got, also: [LIST] };
}

/** The old city inside its walls, where mappers drew the lawns of the Cathedral Green and the gardens around the castle. */
const OLD_TOWN = [[50.7268, -3.5335], [50.7278, -3.5295], [50.7255, -3.5255], [50.7195, -3.5280], [50.7185, -3.5350], [50.7205, -3.5380], [50.7228, -3.5370]];

// Exeter, on a ridge above the River Exe, from the hills of Pennsylvania down to the old port of Topsham. The laser scan measures its roofs, bare ground and trees. `mountains` draws the Haldon Hills past the map's edge.
export default {
  box: [50.64, -3.62, 50.80, -3.40], ground: englandGround, whole: true, hilly: true, mountains: true, step: 16, roofs, joins: true, rails: true, bridges: englandDecks,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 70000 }), every: true, curb: true },
  // April 8, 2026, had no clouds over the city. The grass was fresh, and the plowed fields showed Devon's red earth.
  greenery: { day: "S2C_MSIL2A_20260408T112111_R037_T30UVB_20260408T150520", cover: "ESA_WorldCover_10m_2021_v200_N48W006", mapped: OLD_TOWN, source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens and farmland that the map doesn't have" } },
};
