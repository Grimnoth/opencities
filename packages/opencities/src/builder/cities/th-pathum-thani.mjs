import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Pathum Thani is a flat riverside town on both banks of the Chao Phraya, north of Bangkok. Many of its houses are missing from OpenStreetMap.
export default {
  box: [13.985, 100.495, 14.05, 100.57], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  // January 12, 2026, had no clouds.
  greenery: { day: "S2A_MSIL2A_20260112T034201_R061_T47PPR_20260112T073809", cover: "ESA_WorldCover_10m_2021_v200_N12E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
