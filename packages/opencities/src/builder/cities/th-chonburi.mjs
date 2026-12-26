import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Chonburi lies along a shallow bay, with Khao Sam Muk and other small hills beside flat streets. So much of the map is sea that they would count as flat. The map lacks most houses.
export default {
  box: [13.26, 100.88, 13.4, 101.03], ground: townGround, groundSource: GEDTM, hilly: true, outlines: overturePieces, houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
