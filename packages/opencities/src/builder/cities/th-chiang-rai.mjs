import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Chiang Rai, on the Kok River between low hills. The map lacks most of its houses.
export default {
  box: [19.75, 99.65, 20.02, 99.95], outlines: overturePieces, houses: unmapped, hilly: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
