import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";

// Bournemouth and Poole, which have grown into one town around Poole Bay and Poole Harbour. Sea and harbor cover much of the map, so the hills are kept by name. The sea cliffs climb about 30 m in 50, so the ground needs a height every 12 m or so. The laser scan measures its bare ground, roofs and trees.
export default {
  box: [50.63, -2.03, 50.8, -1.81], ground: englandGround, whole: true, hilly: true, step: 12, roofs: englandRoofs, joins: true,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 80000 }), every: true },
};
