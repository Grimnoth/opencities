import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Bariloche stands on a lake in the Andes, with Cerro Otto inside its map. The world's heights are fine there, because it has few tall buildings.
// The map lacks most houses uphill, so Overture's outlines fill them in. They have no heights, so each gets the usual one for its size.
export default {
  box: [-41.35, -71.85, -40.95, -71.1], outlines: overturePieces, houses: unmapped, mountains: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
