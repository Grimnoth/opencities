import { GEDTM, townGround } from "../gedtm.mjs";
import { inside } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Microsoft and Google took the old fort's walls and steps right behind A Famosa's arch for a house. The map has a wall, a footpath and 75 steps there.
const FORT_WALLS = [[102.250067, 2.191988], [102.250058, 2.191871]];

export default {
  // The usual heights hold the tops of trees and towers. `hilly`: St. Paul's Hill stands only about 25 m above a flat coast, so the map would count as flat without it. The map lacks most houses outside the old town.
  box: [2.1, 102.15, 2.29, 102.35], ground: townGround, groundSource: GEDTM, hilly: true, outlines: overturePieces, houses: (pieces, taken) => unmapped(pieces, taken).filter((q) => !FORT_WALLS.some((at) => inside(at, q.ring))),
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  // August 15, 2026 had no clouds over the city. Without it, St. Paul's Hill and the wild ground by the sea looked like bare sand.
  greenery: { day: "S2C_MSIL2A_20260815T032531_R018_T47NRC_20260815T081814", cover: "ESA_WorldCover_10m_2021_v200_N00E102", source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
};
