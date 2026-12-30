import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The terrace of Krue Se Mosque, which our model draws. Seen from above, it looks like a house.
const DRAWN = [[6.87287, 101.30286, 6.8729, 101.303]];

// Pattani, on the flat coast around the mouth of the Pattani River. Most of its houses are missing from OpenStreetMap.
export default {
  box: [6.83, 101.229, 6.914, 101.315], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  greenery: { day: "S2C_MSIL2A_20260706T032511_R018_T47NQH_20260706T083010", cover: "ESA_WorldCover_10m_2021_v200_N06E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
