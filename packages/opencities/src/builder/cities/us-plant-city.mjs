import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// OpenStreetMap lacks most houses of Plant City.
export default {
  box: [27.98, -82.17, 28.06, -82.08],
  outlines: overturePieces,
  houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
