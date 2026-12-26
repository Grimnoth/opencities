import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Honolulu climbs from the beach into the Koʻolau Range, which goes on past the map's edge. The map lacks most houses in neighborhoods such as Kaimukī.
export default {
  box: [21.22, -157.97, 21.42, -157.7], outlines: overturePieces, houses: unmapped, mountains: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
