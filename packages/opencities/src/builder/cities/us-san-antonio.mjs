import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// San Antonio. One map reaches from the temple in Stone Oak to the Alamo, 24 km apart, with 160,000 mapped buildings. Leaving the smallest out would empty most suburbs between the two, so those houses are joined into blocks.
// OpenStreetMap still lacks whole neighborhoods here. Overture's outlines fill them in where people look from: about 3 km around the temple, and around downtown. The rest of the city would take the map over its limits.
const AROUND = [[29.612, -98.523, 29.656, -98.454], [29.399, -98.518, 29.452, -98.456]];
export default {
  box: [29.38, -98.64, 29.67, -98.33], joins: true, houses: unmapped,
  outlines: async (box, say) => { const all = []; for (const spot of AROUND) all.push(...(await overturePieces(spot, say))); return all; },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, around the temple and downtown" },
};
