import { IPR, PRAGUE, pragueGround, pragueRoofs, pragueTrees } from "../prague.mjs";

// Prague. Every roof's gutter, ridge and color are measured, so roofs are drawn as they stand.
export default {
  box: PRAGUE, ground: pragueGround, whole: true, roofs: pragueRoofs,
  source: { ...IPR, used: "Bare ground, heights, shapes and colors of roofs, and towers that the map has no sections for" },
  trees: { source: { ...IPR, used: "Positions of trees. Their heights are typical, not recorded" }, read: pragueTrees },
};
