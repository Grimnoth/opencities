import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The outlines that computers found where the twin halls of Wat Phra Si Rattana Mahathat, the gates of Wat Pa Lelai and the chedis of Wat Phra Rup are drawn by hand, as south, west, north and east.
const DRAWN = [[14.48069, 100.11384, 14.48081, 100.11401], [14.47433, 100.09425, 14.47483, 100.09464], [14.47038, 100.11231, 14.47052, 100.11243]];

// Suphan Buri, on both banks of the Tha Chin, among rice fields. The map lacks most of its houses.
export default {
  box: [14.432, 100.064, 14.517, 100.153], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // January 12, 2026, had no clouds.
  greenery: { day: "S2A_MSIL2A_20260112T034201_R061_T47PPS_20260112T073809", cover: "ESA_WorldCover_10m_2021_v200_N12E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
