import { LDBV } from "../bavaria.mjs";
import { MUNICH, munichGround, munichRoofs, munichTrees } from "../munich.mjs";

// Munich. Mappers drew more buildings than the map can hold, so `joins` turns the smallest ones into blocks. Around these spots each building keeps every step of its roof: Marienplatz, the Residenz, the Karlsplatz, the university, the Deutsches Museum, Nymphenburg and the Olympic Park.
const SIGHTS = [[48.1372, 11.5755], [48.1412, 11.578], [48.139, 11.5656], [48.1505, 11.5807], [48.13, 11.5833], [48.1583, 11.5033], [48.1745, 11.5536]];
export default {
  box: MUNICH, joins: true, square: true, whole: true, mostTrees: 110_000,
  roofs: (buildings, box, more) => munichRoofs(buildings, box, { ...more, focus: SIGHTS, near: 700 }),
  source: { ...LDBV, name: `${LDBV.name}, 3D building models LoD2, edited by OpenCities`, url: `${LDBV.url}lod2`, used: "Heights of buildings, and the shapes of roofs, with their colors from the aerial photo" },
  ground: munichGround, groundSource: { ...LDBV, name: `${LDBV.name}, terrain model DGM1, edited by OpenCities`, url: `${LDBV.url}dgm1`, used: "Ground heights" },
  trees: { whole: true, every: true, read: munichTrees, source: { ...LDBV, name: `${LDBV.name}, surface model DOM20, edited by OpenCities`, url: `${LDBV.url}dom20`, used: "Positions and heights of trees" } },
};
