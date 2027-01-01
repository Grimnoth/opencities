import { GEDTM, townGround } from "../gedtm.mjs";

// Guangzhou lies on the flat banks of the Pearl River, with Yuexiu Hill and the first slopes of Baiyun Mountain to the north.
export default {
  // The world's usual heights hold rooftops, which put false hills under the old town.
  box: [23, 113.1, 23.25, 113.45], ground: townGround, groundSource: GEDTM, bare: true,
  // October 7, 2026 had no clouds. The map has few of the city's trees.
  greenery: { day: "S2A_MSIL2A_20261007T030151_R032_T49QGF_20261007T062706", cover: "ESA_WorldCover_10m_2021_v200_N21E111", source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
};
