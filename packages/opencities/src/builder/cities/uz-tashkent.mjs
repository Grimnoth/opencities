import { GEDTM, townGround } from "../gedtm.mjs";

// The world's usual height model counts the television tower and dense blocks as ground, which put a false hill of 41 m under the tower.
export default {
  box: [41.25, 69.15, 41.4, 69.37],
  ground: townGround,
  groundSource: GEDTM,
};
