import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// OpenStreetMap lacks most houses of Levittown and Fairless Hills, whose maps overlap, so they share this file.
export default {
  box: [40.11, -74.9, 40.21, -74.78],
  outlines: overturePieces,
  houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
