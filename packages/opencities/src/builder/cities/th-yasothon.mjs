import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Yasothon is a small, flat town beside the Chi river plain, with a reservoir on its east side.
export default {
  box: [15.745, 104.08, 15.84, 104.215], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  // February 1, 2026, had no clouds.
  greenery: { day: "S2B_MSIL2A_20260201T032849_R018_T48PVC_20260201T072029", cover: "ESA_WorldCover_10m_2021_v200_N15E102", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
