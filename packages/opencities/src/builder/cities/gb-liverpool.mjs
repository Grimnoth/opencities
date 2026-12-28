import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";

/** What looked like trees to the laser, as boxes: the masts of a tall ship at the quay of the Royal Albert Dock, and the edge of the Victoria Tower at Salisbury Dock. */
const FALSE_TREES = [[53.4007, -2.9921, 53.4011, -2.9917], [53.4214, -3.0052, 53.4217, -3.005]];
const trees = async (box) => (await englandTrees(box)).filter((t) => !FALSE_TREES.some(([south, west, north, east]) => t.lat > south && t.lon > west && t.lat < north && t.lon < east));

// Liverpool. Every roof and tree is measured. A sandstone ridge climbs from the docks to Everton and Edge Hill, so the ground heights are kept. Mappers drew 143,000 buildings here, most of them single houses in terraces.
export default {
  box: [53.33, -3.11, 53.49, -2.8], ground: englandGround, whole: true, hilly: true, joins: true, roofs: englandRoofs,
  source: { ...EA, used: "Ground heights, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: trees },
};
