import { addRoofs } from "../bavaria.mjs";
import { FREIBERG, GEOSN, sachsenBridges, sachsenFine, sachsenGround, sachsenHouses, sachsenTrees } from "../sachsen.mjs";

// Freiberg, between the Ore Mountains and the Mulde. `step`: the old town lies on a slope above the Münzbach, and the usual 32 meters between ground heights would flatten its lanes.
export default {
  box: FREIBERG, outlines: sachsenHouses, sections: addRoofs, ground: sachsenGround, bridges: sachsenBridges, whole: true, step: 16, hilly: true, mostTrees: 60_000,
  // The gardens of the Freiberg Temple lie on terraces, which need a height every 2 m.
  finer: { spots: [[50.92245, 13.32325, 104]], read: sachsenFine, rough: 0.04 },
  // The benches in the temple's gardens stand in its model.
  furniture: () => ({ builtIn: new Set([8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22].map((n) => `n${10805252400 + n}`)) }),
  source: { ...GEOSN, name: `${GEOSN.name}, 3D building models LoD2, edited by OpenCities`, used: "Heights of buildings that the map has no height for, and the shapes of roofs, with their colors from the aerial photo" },
  groundSource: { ...GEOSN, name: `${GEOSN.name}, terrain model DGM1, edited by OpenCities`, used: "Ground heights" },
  // The surface model knows where a tree stands and how tall it is, but not its species. Those come from OpenStreetMap.
  trees: { positionsOnly: true, whole: true, every: true, read: sachsenTrees, source: { ...GEOSN, name: `${GEOSN.name}, surface model DOM1, edited by OpenCities`, used: "Positions and heights of trees, and heights of bridges" } },
};
