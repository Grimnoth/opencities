import { addRoofs } from "../bavaria.mjs";
import { HERBORN, hessenBridges, hessenGround, hessenHouses, hessenTrees, HVBG } from "../hessen.mjs";

// Herborn, on the Dill. Hesse's survey office measured the whole state, but shares it by municipality, so another town there needs its own list of them in `hessen.mjs`. `step`: the castle and the church stand on a spur that the usual 32 meters between ground heights would flatten.
export default {
  box: HERBORN, outlines: hessenHouses, sections: addRoofs, ground: hessenGround, bridges: hessenBridges, whole: true, step: 12, hilly: true,
  source: { ...HVBG, name: `${HVBG.name}, 3D building models LoD2, edited by OpenCities`, used: "Heights of buildings that the map has no height for, and the shapes of roofs, with their colors from the aerial photo" },
  groundSource: { ...HVBG, name: `${HVBG.name}, terrain model DGM1, edited by OpenCities`, used: "Ground heights" },
  trees: { measured: true, read: hessenTrees, source: { ...HVBG, name: `${HVBG.name}, surface model DOM1, edited by OpenCities`, used: "Positions and heights of trees, and heights of bridges" } },
};
