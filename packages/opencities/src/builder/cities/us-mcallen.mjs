import { inside } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// McAllen. OpenStreetMap has about one in seven of its buildings, so Overture's outlines fill in the rest. The town is nearly level, and `hilly` keeps the few meters it falls, which the laser scan measured.
/** The block of the McAllen Texas Temple. Overture still has a building there from before the temple, and the map has everything that stands there now. */
const BLOCK = [[-98.21202, 26.26742], [-98.21105, 26.26707], [-98.21027, 26.26725], [-98.21004, 26.26873], [-98.21108, 26.26893], [-98.21192, 26.26916], [-98.21228, 26.26868]];
export default {
  box: [26.16, -98.31, 26.3, -98.14], joins: true, hilly: true, houses: unmapped,
  outlines: async (box, say) => (await overturePieces(box, say)).filter((p) => !inside(p.ring[0], BLOCK)),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
