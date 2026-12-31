import { EA, englandDecks, englandGround, englandRoofs, englandTrees } from "../england.mjs";

// Bromsgrove, a market town in a shallow valley below the Lickey Hills. The laser scan measures its bare ground, roofs, raised roads and trees.
// The scan takes the sails of Danzey Green Windmill for leaves, so no tree stands within 13 m of it.
const MILL = [52.311969, -2.072117], bySails = (t) => Math.hypot((t.lat - MILL[0]) * 111320, (t.lon - MILL[1]) * 68060) < 13;

export default {
  box: [52.293, -2.122, 52.3699, -1.996], ground: englandGround, whole: true, hilly: true, step: 10, joins: true, roofs: englandRoofs, bridges: englandDecks,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: async (box) => (await englandTrees(box, { most: 60000 })).filter((t) => !bySails(t)) },
};
