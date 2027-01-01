import { GEDTM, townGround } from "../gedtm.mjs";

// Limerick, on both banks of the River Shannon, with its oldest part on King's Island.
export default {
  box: [52.61, -8.72, 52.71, -8.53], ground: townGround, groundSource: GEDTM, hilly: true,
  // May 30, 2023, had no clouds over the city.
  greenery: { day: "S2A_MSIL2A_20230530T114351_R123_T29UNU_20240908T030942", cover: "ESA_WorldCover_10m_2021_v200_N51W009", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
