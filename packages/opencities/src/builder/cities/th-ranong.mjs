import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Ranong, between forested hills and the mangroves of its river mouth. Most of its houses are missing from OpenStreetMap.
export default {
  box: [9.93, 98.605, 10.005, 98.675], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  greenery: { day: "S2A_MSIL2A_20260326T035211_R104_T47PMM_20260326T084309", cover: "ESA_WorldCover_10m_2021_v200_N09E096", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
