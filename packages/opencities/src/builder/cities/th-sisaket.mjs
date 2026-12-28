import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Sisaket is a flat railway town, with a big reservoir on its south side.
export default {
  box: [15.045, 104.26, 15.165, 104.40], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  // February 21, 2026, had no clouds.
  greenery: { day: "S2B_MSIL2A_20260221T032649_R018_T48PVB_20260221T085857", cover: "ESA_WorldCover_10m_2021_v200_N15E102", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
