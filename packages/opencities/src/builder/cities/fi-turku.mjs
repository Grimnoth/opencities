import { GEDTM, townGround } from "../gedtm.mjs";

export default {
  // Turku and its islands. The world's heights change sea level inside this map, from 19 m in the north to -5 m in the south. The city's laser scan ends at the border, so that left a cliff there.
  box: [60.3, 21.95, 60.56, 22.5], ground: townGround, groundSource: GEDTM,
  // The towns next door took the places of 9,400 of the city's own buildings.
  own: true,
};
