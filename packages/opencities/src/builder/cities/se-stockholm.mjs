import { sodermalmRoofs } from "../stockholm.mjs";
import { SWEDEN, swedenGround } from "../sweden.mjs";

// Stockholm. Its islands are real hills of 20 to 40 m, and the world's heights hold the tops of its buildings. The laser scan covers all of Sweden, and another town only needs a box of its own.
export default { box: [59.2, 17.8, 59.45, 18.3], ground: swedenGround, groundSource: SWEDEN, hilly: true, clay: sodermalmRoofs };
