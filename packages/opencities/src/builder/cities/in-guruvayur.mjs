import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Guruvayur, Kerala: a temple town on low land, about 3 km from the beach at Chavakkad. The map lacks many of the houses among the palms.
export default {
  box: [10.54, 75.985, 10.65, 76.095],
  ground: townGround,
  groundSource: GEDTM,
  calm: true, joins: true, square: true,
  outlines: overturePieces, houses: unmapped,
  // Coconut palms stand in most gardens. The share of the typical trees is a guess, because no open survey counts them here.
  palms: () => 0.5,
  source: {
    name: "Overture Maps Foundation, from Google Open Buildings",
    license: "CC BY 4.0, also offered under ODbL-1.0",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // December 11, 2026 was almost cloud-free (0.0005%) over tile 43PFM, which covers the whole map.
  greenery: {
    day: "S2B_MSIL2A_20261211T052229_R062_T43PFM_20261211T085942",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
