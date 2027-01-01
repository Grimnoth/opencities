import { GEDTM, townGround } from "../gedtm.mjs";

// Nenagh, a market town around its round keep, among farmland with many hedges and lines of trees.
export default {
  box: [52.82, -8.27, 52.91, -8.12], ground: townGround, groundSource: GEDTM, hilly: true,
  // May 30, 2023, had no clouds over the town.
  greenery: { day: "S2A_MSIL2A_20230530T114351_R123_T29UNU_20240908T030942", cover: "ESA_WorldCover_10m_2021_v200_N51W009", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
