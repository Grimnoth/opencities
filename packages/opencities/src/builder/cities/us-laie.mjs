import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Lāʻie lies on a narrow shelf between the reef and the Koʻolau Range, which goes on past the map's edge.
export default {
  box: [21.58, -158.0, 21.71, -157.86], outlines: overturePieces, houses: unmapped, mountains: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
