import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Yala, a town of ring roads in the valley of the Pattani River, with limestone hills in the west. Most of its houses are missing from OpenStreetMap.
export default {
  box: [6.495, 101.213, 6.597, 101.315], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped,
  // The woods on the hill over the cave temple stay full.
  greenery: { groves: [[6.5285, 101.2285, 450], [6.5318, 101.2262, 220]], day: "S2C_MSIL2A_20260117T033101_R018_T47NQH_20260117T070309", cover: "ESA_WorldCover_10m_2021_v200_N06E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
