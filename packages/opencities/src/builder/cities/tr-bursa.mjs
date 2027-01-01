import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// OSM way 1451372515 marks the demolished hotel's site as under construction.
// Keep the older footprint out until the site is redeveloped.
const site = [[29.022428, 40.2042382], [29.0225958, 40.2041376], [29.0220405, 40.2035976], [29.0218729, 40.2036981]];

export default {
  box: [40.13, 28.96, 40.25, 29.13], outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces, [...taken, site]),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Building footprints missing from OpenStreetMap" },
};
