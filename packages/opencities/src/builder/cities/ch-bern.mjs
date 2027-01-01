import { BERN, GROUND, SURFACE, swissGround, swissRoofs, swissTrees } from "../bern.mjs";

// Bern, from the survey office's laser scan. `step`: the old town stands about 35 m over the Aare on three sides, and the usual 32 m between ground heights would soften the banks.
const MOST = 60_000;
// Roofs and trees come from the same scan, so they share one credit.
const SCAN = { ...SURFACE, used: "Heights, shapes and colors of roofs, and positions and heights of trees" };
export default {
  box: BERN, ground: swissGround, whole: true, hilly: true, step: 16, groundSource: { ...GROUND, used: "Bare ground" },
  roofs: swissRoofs, source: SCAN,
  trees: { positionsOnly: true, whole: true, every: true, read: (box) => swissTrees(MOST)(box, console.log), source: SCAN }, mostTrees: MOST,
};
