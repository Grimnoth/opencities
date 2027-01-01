import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Chumphon, on the plain of the Tha Taphao River. Most of its houses are missing from OpenStreetMap.
export default {
  box: [10.475, 99.15, 10.54, 99.22], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  greenery: { day: "S2C_MSIL2A_20251201T034131_R061_T47PNM_20251201T063318", cover: "ESA_WorldCover_10m_2021_v200_N09E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
