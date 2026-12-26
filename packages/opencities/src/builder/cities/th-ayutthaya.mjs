import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Ayutthaya, an island between three rivers on a plain 2 to 5 m above the sea. The world's heights hold treetops and towers, which look like hills. The map lacks many of its houses.
export default {
  box: [14.27, 100.48, 14.45, 100.66], bare: true, flat: true, outlines: overturePieces, houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
