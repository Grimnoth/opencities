import { COLOGNE, COLOGNE_TREES, cologneRoof, cologneTrees, slate } from "../cologne.mjs";
import { nrwWalls } from "../eubucco.mjs";
import { mapterhornGround } from "../portugal.mjs";

// The old town and the cathedral stand on a low rise above the Rhine, and the railway runs on banks, so `hilly` keeps the ground's 19 m.
export default {
  box: COLOGNE, joins: true, hilly: true, mostTrees: 122000,
  outlines: nrwWalls, roof: cologneRoof, clay: slate, ground: (box, say) => mapterhornGround(box, say, "North Rhine-Westphalia"), whole: true,
  groundSource: { name: "Geobasis NRW, Digitales Geländemodell (DGM1), through Mapterhorn", license: "Datenlizenz Deutschland Zero 2.0", url: "https://mapterhorn.com/attribution/", used: "Ground heights" },
  source: { name: "Geobasis NRW, 3D building models LoD2, through EUBUCCO v0.1", license: "ODbL-1.0 (EUBUCCO); Datenlizenz Deutschland Zero 2.0 (Geobasis NRW)", url: "https://doi.org/10.5281/zenodo.7225259", used: "Heights of walls of buildings that the map has no height for. The roofs on top are typical" },
  trees: { read: cologneTrees, source: COLOGNE_TREES, whole: true, every: true },
};
