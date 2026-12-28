import { addRoofs } from "../bavaria.mjs";
import { NRW_TREES, nrwTrees } from "../nrw-trees.mjs";
import { nrwHouses } from "../nrw.mjs";
import { mapterhornGround } from "../portugal.mjs";

// Oelde. The state's 3D model and laser scans cover all of North Rhine-Westphalia, so another town there only needs a box of its own.
export default {
  box: [51.74, 8.0, 51.91, 8.29], outlines: nrwHouses, sections: addRoofs, ground: (box, say) => mapterhornGround(box, say, "North Rhine-Westphalia"), whole: true, step: 16,
  groundSource: { name: "Geobasis NRW, Digitales Geländemodell (DGM1), through Mapterhorn", license: "Datenlizenz Deutschland Zero 2.0", url: "https://mapterhorn.com/attribution/", used: "Ground heights" },
  source: { name: "Geobasis NRW, 3D building models LoD2, edited by OpenCities", license: "Datenlizenz Deutschland Zero 2.0", url: "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/3d-gebaeudemodelle", used: "Heights of buildings that the map has no height for, and the shapes of roofs. Their colors come from the aerial photos" },
  trees: { source: NRW_TREES, read: nrwTrees, whole: true, spread: true },
};
