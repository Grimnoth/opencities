import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The model of the Kow Leng Jee Shrine stands here, as [south, west, north, east], so the outlines in it stay away.
const DRAWN = [[6.425218, 101.820505, 6.425355, 101.82067]];

// Narathiwat, a fishing town between the Bang Nara River and the sea, with the wooded hill of Khao Tanyong in the east. Most of its houses are missing from OpenStreetMap.
export default {
  box: [6.380, 101.773, 6.484, 101.878], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // September 21, 2025, had no clouds.
  greenery: { day: "S2A_MSIL2A_20250921T033201_R018_T47NRH_20250921T073013", cover: "ESA_WorldCover_10m_2021_v200_N06E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
