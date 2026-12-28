import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Outlines that computers found inside Wat Chumphon Khiri, Wat Mani Phraison's chedi and Wat Thai Watthanaram's pagodas are left out. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[16.7162, 98.56595, 16.71682, 98.56648], [16.71595, 98.57368, 16.7162, 98.57397], [16.69805, 98.5282, 16.69872, 98.52864]];

// Mae Sot, a town in the Moei valley. The map lacks most of its houses.
export default {
  box: [16.655, 98.495, 16.755, 98.595], outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
