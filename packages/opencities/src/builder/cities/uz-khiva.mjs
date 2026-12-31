import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// OpenStreetMap lacks many courtyard houses outside the old city.
export default {
  box: [41.33, 60.29, 41.43, 60.43],
  outlines: overturePieces,
  houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Building footprints missing from OpenStreetMap" },
};
