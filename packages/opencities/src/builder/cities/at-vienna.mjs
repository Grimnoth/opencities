import { austriaGround, GROUND, SURFACE, VIENNA, viennaRoofs, viennaTrees } from "../austria.mjs";

// Vienna. The national laser scan of 2023 has the towers that the city's own surface model of 2015 lacks. The city's building heights stop near the gutter, so roofs are measured from the scan instead.
export default {
  box: VIENNA, ground: austriaGround, whole: true, groundSource: { ...GROUND, used: "Bare ground" },
  roofs: viennaRoofs, source: { ...SURFACE, used: "Heights, shapes and colors of roofs, and towers that the map has no sections for" },
  trees: { whole: true, every: true, read: (box) => viennaTrees(box, console.log), source: { ...SURFACE, used: "Positions and heights of trees" } }, mostTrees: 110000,
};
