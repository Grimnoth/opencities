import { GEDTM, townGround } from "../gedtm.mjs";

export default {
  // Hong Kong, around the harbor. Its towers stand so close that satellite heights put a 40 m hill on Nathan Road.
  box: [22.15, 113.98, 22.4, 114.32], ground: townGround, groundSource: GEDTM,
  // Lion Rock, Kowloon Peak and Tai Mo Shan stand just past the map's edge. April 3, 2025 had no clouds or haze.
  backdrop: { reach: 13_500, step: 110, photo: "S2C_49QHE_20250403_0_L2A" },
};
