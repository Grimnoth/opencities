import { readFileSync } from "node:fs";
import { EA, englandDecks, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { paintListed } from "../listed.mjs";

/** What old buildings are made of here: honey-colored sandstone in the center, some of it still dark from coal smoke, and red and brown brick around it. Which building gets which color is a guess. */
const PAINTS = {
  stone: { walls: ["#c8b086", "#b99f74", "#d2bf99", "#a68e69", "#c0a97f", "#94815f"], roofs: ["#5f666d", "#6b7077", "#767b80"] },
  brick: { walls: ["#9a5a47", "#a86a53", "#8a5345", "#94604c", "#7e4b3f"], roofs: ["#5f666d", "#6b7077", "#565b61"] },
};
const listed = () => JSON.parse(readFileSync(new URL("./gb-newcastle-and-gateshead-listed.json", import.meta.url), "utf8")).buildings;
const LIST = { name: "Historic England, National Heritage List for England, edited by OpenCities", license: "OGL-UK-3.0", url: "https://historicengland.org.uk/listing/the-list/data-downloads/", notice: "© Historic England 2026. Contains Ordnance Survey data © Crown copyright and database right 2026", used: "Where old buildings stand, to paint them as stone or brick" };
async function roofs(buildings, box, options) {
  const got = await englandRoofs(buildings, box, options);
  options.say?.(`Painted ${paintListed(buildings, listed(), options.center, PAINTS, got.sections)} old buildings as stone or brick.`);
  return { ...got, also: [LIST] };
}

// Newcastle upon Tyne and Gateshead, which face each other across a gorge about 30 m deep, so the ground needs a height every 12 m. The laser scan measures the ground, the roofs, the trees, and how high the bridges and motorways stand.
export default {
  box: [54.86, -1.78, 55.06, -1.43], ground: englandGround, whole: true, hilly: true, step: 12, joins: true, roofs, bridges: (box, say) => englandDecks(box, say, { tallest: 40, every: true }),
  source: { ...EA, used: "Bare ground, heights and shapes of roofs, and heights of raised roads and railways" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 50000 }) },
};
