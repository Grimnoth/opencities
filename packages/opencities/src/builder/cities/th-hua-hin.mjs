import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Hua Hin, a long beach town below a few steep hills. The map lacks about half of its houses.
export default {
  box: [12.4, 99.8, 12.7, 100.1], outlines: overturePieces, houses: unmapped, hilly: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
