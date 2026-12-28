import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The towers and gallery of Wat Mahathat, and the tower, gallery and old hall of Wat Aranyikawat, are drawn by hand, so the outlines that computers found there are left out.
const DRAWN = [[13.5462, 99.8137, 13.54676, 99.8142], [13.56688, 99.79843, 13.56721, 99.7989]];

// Ratchaburi, on both banks of the Mae Klong, with limestone hills standing in the plain to the west. The map lacks most of its houses.
export default {
  box: [13.505, 99.772, 13.587, 99.854], hilly: true, ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // January 13, 2026, had no clouds. The wide plain around the town is rice fields that the map doesn't show.
  greenery: { day: "S2C_MSIL2A_20260113T035121_R104_T47PNR_20260113T064318", cover: "ESA_WorldCover_10m_2021_v200_N12E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
