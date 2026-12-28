import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Outlines that the landmarks in site/scripts/art/uthai-thani.mjs already draw, or that lie on their stairs, avenue and terrace, as [south, west, north, east] around a first corner.
const DRAWN = [[15.378541, 100.016927, 15.378568, 100.016955], [15.378613, 100.017008, 15.37864, 100.017036], [15.378343, 100.016885, 15.37837, 100.016913], [15.383936, 100.030503, 15.383963, 100.030531], [15.329544, 100.069043, 15.329822, 100.069303], [15.329822, 100.069009, 15.330101, 100.069269], [15.330101, 100.068975, 15.330379, 100.069236], [15.330379, 100.068941, 15.330658, 100.069202], [15.330658, 100.068907, 15.330936, 100.069168], [15.33097, 100.068962, 15.330997, 100.06899], [15.33101, 100.068867, 15.331037, 100.068895]];

// Uthai Thani, on the Sakae Krang River, and Wat Tha Sung to the southeast. The map lacks most of its houses.
export default {
  box: [15.305, 99.990, 15.412, 100.101], outlines: overturePieces, hilly: true,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
