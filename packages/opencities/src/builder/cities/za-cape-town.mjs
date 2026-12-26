import { capeGround, TOWN } from "../capetown.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Cape Town, between the harbor and Table Mountain. `peaks` lifts summits such as Lion's Head to the height the map gives.
export default {
  box: [-34.02, 18.33, -33.85, 18.52], ground: capeGround, groundSource: TOWN, outlines: overturePieces, houses: unmapped, mountains: true, peaks: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
