import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Nan, in a valley among forested hills. The map lacks most of its houses.
export default {
  box: [18.7, 100.7, 18.85, 100.84], outlines: overturePieces, hilly: true,
  // Inside the temples that are drawn by hand, the outlines that computers found are the same halls and chedis again.
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => ![[18.7743, 100.7713, 18.7749, 100.772], [18.7578, 100.7914, 18.7586, 100.7921], [18.7759, 100.7718, 18.7766, 100.7725], [18.7692, 100.7502, 18.7701, 100.7512], [18.7747, 100.7688, 18.7751, 100.7694]].some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
