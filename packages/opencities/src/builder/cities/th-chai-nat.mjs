import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Outlines that computers found where the art draws the relic tower, the hilltop pagoda and the city pillar shrine are left out. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[15.15938, 100.15212, 15.15943, 100.15218], [15.20684, 100.1463, 15.20695, 100.14662], [15.1843, 100.12282, 15.1845, 100.12296]];

// Chai Nat is a riverside town on the Chao Phraya, with a few low hills to the north. Many of its houses are missing from OpenStreetMap.
export default {
  box: [15.145, 100.095, 15.222, 100.178], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  greenery: { day: "S2A_MSIL2A_20260112T034201_R061_T47PPS_20260112T073809", cover: "ESA_WorldCover_10m_2021_v200_N15E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
