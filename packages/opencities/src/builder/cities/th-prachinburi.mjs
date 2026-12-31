import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The porch of the railway station, which our model draws.
const DRAWN = [[14.07060, 101.37362, 14.07067, 101.37374]];

// Prachinburi is an old river town. Most of its houses are missing from OpenStreetMap.
export default {
  box: [14.02, 101.335, 14.10, 101.43], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  greenery: { day: "S2A_MSIL2A_20260112T034201_R061_T47PQR_20260112T073809", cover: "ESA_WorldCover_10m_2021_v200_N12E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
