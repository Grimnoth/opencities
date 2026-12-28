import { BELFAST, CITY, COAST, belfastGround, belfastRoofs, belfastTrees } from "../belfast.mjs";

// Belfast, between the shipyard's docks at sea level and the basalt cliffs of Cave Hill, 360 m up. So the ground needs a height every 10 m or so, and bare rock. Three laser scans measure its ground, roofs and trees.
export default {
  box: BELFAST, ground: belfastGround, whole: true, mountains: true, step: 10, roofs: belfastRoofs, joins: true,
  groundSource: { ...COAST, used: "Bare ground, roofs and trees beside the river and the docks" },
  source: { ...CITY, used: "Bare ground, roofs and trees in the rest of the city" },
  trees: { source: { ...CITY, used: "Bare ground, roofs and trees in the rest of the city" }, read: (box) => belfastTrees(box, { most: 70000 }), every: true },
  // HMS Caroline lies afloat in the Alexandra Dry Dock.
  flooded: ["w906862508"],
};
