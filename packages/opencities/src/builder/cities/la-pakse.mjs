import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// OpenStreetMap lacks most houses of Pakse.
export default {
  box: [15.08, 105.76, 15.16, 105.85],
  outlines: overturePieces,
  houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
