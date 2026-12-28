import { GEDTM, townGround } from "../gedtm.mjs";

// On December 27, 2026, OpenStreetMap gave these buildings heights far above their mapped floors (likely entered in feet instead of meters, plus an 84 m open roof).
// Dropping the mistaken `height` lets the builder use their `building:levels` (or typical height for the open roof).
const BAD_HEIGHT = new Set([665791010, 842239026, 1190255237, 1190255239, 1318756473, 1464498628]);

function cleanHeights(buildings) {
  for (const b of buildings) {
    if (b.type === "way" && BAD_HEIGHT.has(b.id) && b.tags?.height) delete b.tags.height;
  }
  return 0;
}

// Kochi, Kerala: low coastal islands and backwaters around the Vembanad lagoon — Fort Kochi, Mattancherry, Willingdon Island, Bolgatty Island, and Ernakulam.
export default {
  box: [9.89, 76.19, 10.05, 76.35],
  ground: townGround,
  groundSource: GEDTM,
  flat: true,
  joins: true,
  square: true,
  roofs: cleanHeights,
  // March 10, 2026 was almost completely cloud-free (0.62%) over tile 43PFM covering the entire Kochi map.
  greenery: {
    day: "S2A_MSIL2A_20260310T051241_R019_T43PFM_20260310T105217",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
