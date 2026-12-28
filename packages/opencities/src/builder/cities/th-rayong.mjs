import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Rayong lies along a flat coast at the mouth of its river. The map lacks most of its houses.
export default {
  box: [12.58, 101.17, 12.78, 101.38], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
