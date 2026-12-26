import { addRoofs, BAVARIA, bavariaGround, bavariaHouses, bavariaTrees, LDBV } from "../bavaria.mjs";

// Geisenfeld. Bavaria's survey office measured the whole state, so a wider box here is nearly all another Bavarian town needs. The photo in `ground.mjs` uses the same box.
export default {
  box: BAVARIA, outlines: bavariaHouses, sections: addRoofs, ground: bavariaGround, whole: true,
  source: { ...LDBV, name: `${LDBV.name}, 3D building models LoD2, edited by OpenCities`, url: `${LDBV.url}lod2`, used: "Heights of buildings that the map has no height for, and the shapes of roofs, with their colors from the aerial photo" },
  groundSource: { ...LDBV, name: `${LDBV.name}, terrain model DGM1, edited by OpenCities`, url: `${LDBV.url}dgm1`, used: "Ground heights" },
  trees: { whole: true, read: bavariaTrees, source: { ...LDBV, name: `${LDBV.name}, surface model DOM20, edited by OpenCities`, url: `${LDBV.url}dom20`, used: "Positions and heights of trees" } },
};
