import { addRoofs } from "../bavaria.mjs";
import { FRANKFURT, frankfurtBridges, frankfurtGround, frankfurtHouses, frankfurtTrees, SIGHTS } from "../frankfurt.mjs";
import { HVBG } from "../hessen.mjs";

// Frankfurt. One map reaches from the Main to the temple in Friedrichsdorf, 16 km apart, so `joins` turns the smallest houses into blocks instead of leaving them out.
// Near the Römer, the towers, the temple and the castle of Bad Homburg, each roof keeps its slopes. Farther out a house has one simple roof, or the map would not fit in a phone's memory.
const NEAR = 900, LOOK = [0, 1, 4, 5].map((i) => SIGHTS[i]), away = (b) => { const q = b.geometry?.[0] ?? b.members?.find((m) => m.geometry)?.geometry?.[0]; return q ? Math.min(...LOOK.map(([lat, lon]) => Math.hypot((q.lat - lat) * 111320, (q.lon - lon) * 71400))) : 1e6; };
export default {
  box: FRANKFURT, joins: true, whole: true, hilly: true, mostTrees: 90_000, outlines: frankfurtHouses, ground: frankfurtGround, bridges: frankfurtBridges,
  sections: (houses, buildings) => { addRoofs(houses, buildings.filter((b) => away(b) >= NEAR)); return addRoofs(houses, buildings.filter((b) => away(b) < NEAR)); },
  source: { ...HVBG, name: `${HVBG.name}, 3D building models LoD2, edited by OpenCities`, used: "Heights of buildings that the map has no height for, and the shapes of roofs, with their colors from the aerial photo" },
  groundSource: { ...HVBG, name: `${HVBG.name}, terrain model DGM1, edited by OpenCities`, used: "Ground heights" },
  // The surface scan knows where a tree stands and how tall it is, but not its species. Those come from OpenStreetMap.
  trees: { positionsOnly: true, whole: true, every: true, read: frankfurtTrees, source: { ...HVBG, name: `${HVBG.name}, surface model DOM1, edited by OpenCities`, used: "Positions and heights of trees, and heights of bridges" } },
};
