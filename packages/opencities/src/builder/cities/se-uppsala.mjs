import { SWEDEN, swedenGround } from "../sweden.mjs";

// Uppsala. A flat clay plain crossed by a long gravel ridge, with the castle and the mounds of Gamla Uppsala on it. The laser scan covers all of Sweden.
export default {
  box: [59.78, 17.50, 59.95, 17.80], ground: swedenGround, groundSource: SWEDEN,
  // The fields begin where the houses end, and OpenStreetMap's farmland isn't drawn. July 14, 2026 had almost no clouds.
  // The fields on the plain are large. 350 by 200 m is typical, not measured.
  greenery: { plot: [700, 400], day: "S2B_MSIL2A_20260714T101559_R065_T33VXG_20260714T141323", cover: "ESA_WorldCover_10m_2021_v200_N57E015", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021 and 2026) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Gardens and farmland that the map doesn't have" } },
};
