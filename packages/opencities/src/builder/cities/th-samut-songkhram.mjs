import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The outlines that the drawn halls of Wat Amphawan Chetiyaram and Wat Bang Kaphom replace, as south, west, north and east.
const DRAWN = [[13.42589, 99.95334, 13.42633, 99.95412], [13.4148, 99.96343, 13.41503, 99.96359]];

// Samut Songkhram and Amphawa lie on the Mae Klong near the sea, on flat land full of canals and orchards.
export default {
  box: [13.385, 99.926, 13.469, 100.014], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // January 12, 2026, had no clouds. Orchards and coconut palms fill the land between the canals.
  greenery: { day: "S2A_MSIL2A_20260112T034201_R061_T47PNQ_20260112T073809", cover: "ESA_WorldCover_10m_2021_v200_N12E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
