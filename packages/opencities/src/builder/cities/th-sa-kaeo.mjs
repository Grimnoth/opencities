import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Outlines that computers found where the art draws the hall of Wat Sa Kaeo and the city pillar shrine are left out, and so is one on the open path to the shrine. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[13.81838, 102.06744, 13.81847, 102.06753], [13.80251, 102.11755, 13.8026, 102.11767], [13.80218, 102.11753, 13.80226, 102.11762]];

// Sa Kaeo is a town among rice fields. Most of its houses are missing from OpenStreetMap.
export default {
  box: [13.765, 102.005, 13.89, 102.135], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  greenery: { day: "S2C_MSIL2A_20251231T034151_R061_T47PRR_20251231T062811", cover: "ESA_WorldCover_10m_2021_v200_N12E102", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
