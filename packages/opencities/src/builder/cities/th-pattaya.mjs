import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Pattaya. Khao Phra Tamnak, the hill between its two beaches, is real, so only towers are taken out of the world's heights. More than half of the map is sea, which would otherwise make the hill count as flat.
// The map lacks many houses inland, so Overture's outlines fill them in. They have no heights, so each gets the usual one for its size.
export default {
  box: [12.8, 100.75, 13.02, 101.0], bare: 40, hilly: true, outlines: overturePieces, houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
