import { GEDTM, townGround } from "../gedtm.mjs";

// Cork, whose center lies on an island between two channels of the River Lee, with steep streets up to Shandon and Montenotte in the north.
export default {
  box: [51.85, -8.56, 51.945, -8.39], ground: townGround, groundSource: GEDTM, hilly: true,
  // May 30, 2023, had no clouds over the city.
  greenery: { day: "S2A_MSIL2A_20230530T114351_R123_T29UNT_20240908T030942", cover: "ESA_WorldCover_10m_2021_v200_N51W009", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
