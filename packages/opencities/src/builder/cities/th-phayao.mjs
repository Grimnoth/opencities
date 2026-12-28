import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Outlines that computers found inside Wat Si Khom Kham, Wat Phra That Chom Thong and Wat Si Umong Kham, and on the island of Wat Tilok Aram, are left out. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[19.1761, 99.88897, 19.1768, 99.88973], [19.1839, 99.8883, 19.18418, 99.88852], [19.16535, 99.90027, 19.16565, 99.90058], [19.1583, 99.8994, 19.1587, 99.8999]];

// Phayao, a town on the east shore of its lake. The map lacks most of its houses.
export default {
  box: [19.13, 99.85, 19.215, 99.94], outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
