import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The great chedi, the twenty chedis and the old teak house are drawn by hand, so the outlines that computers found there are left out.
const DRAWN = [[18.3009, 99.5087, 18.3018, 99.5098], [18.32165, 99.5146, 18.3221, 99.51495], [18.29401, 99.50791, 18.29415, 99.50821]];

// Lampang, on both banks of the Wang River. The map lacks most of its houses.
export default {
  box: [18.24, 99.44, 18.36, 99.57], outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
