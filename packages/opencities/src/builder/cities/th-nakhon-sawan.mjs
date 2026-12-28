import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Outlines that computers found where the art draws Phra Chulamani Pagoda, the chedi on Khao Kop, Phasan and the dragon are left out. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[15.71828, 100.12574, 15.71854, 100.1261], [15.71512, 100.13344, 15.7153, 100.1336], [15.70115, 100.14238, 15.70145, 100.1426], [15.69748, 100.12188, 15.69768, 100.122]];

// Nakhon Sawan, where the Ping and the Nan meet. The map lacks most of its houses.
export default {
  box: [15.655, 100.075, 15.760, 100.185], outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
