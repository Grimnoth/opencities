import { DBGT, lazioGround, lazioTrees, lazioVolumes, newer, roofOver, tiers, tooTall } from "../lazio.mjs";

// Rome inside its ring road. The heights stop at the gutter, so `roof` puts a typical one on top, and the panel never shows the total.
export default {
  box: [41.81, 12.36, 41.99, 12.65], outlines: (box, say) => lazioVolumes([374], box, say), sections: tiers, doubt: newer, wrong: tooTall, roof: roofOver, ground: (box, say) => lazioGround([374], box, say),
  source: { ...DBGT, used: "Ground heights, heights of buildings that the map has no height for, up to the gutter, and the tiers of tall ones" },
  trees: { source: { ...DBGT, used: "Positions of trees. Their heights are typical, not recorded" }, read: (box) => lazioTrees([374], box) },
};
