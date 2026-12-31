import { FLORENCE, florenceBridges, florenceFine, florenceGround, florenceRoofs, florenceSpecies, florenceTrees, GROUND, SURFACE, TREES } from "../florence.mjs";

// Florence. The old town lies flat on the Arno, and the hills begin right behind Palazzo Pitti, so the ground comes from the city's own laser scan, with a height every 12 m.
export default {
  box: FLORENCE, ground: florenceGround, whole: true, hilly: true, step: 12, bridges: florenceBridges, groundSource: { ...GROUND, used: "Bare ground" },
  // The Arno runs between quay walls through the whole center, which 12 meters between ground heights would turn into ramps.
  finer: { spots: [[43.7723, 11.2425, 150], [43.7709, 11.2456, 160], [43.7698, 11.2487, 160], [43.7682, 11.2525, 230], [43.7674, 11.2577, 200], [43.7662, 11.2612, 160], [43.766, 11.2645, 160], [43.7651, 11.269, 170]], read: florenceFine },
  roofs: florenceRoofs, source: { ...SURFACE, used: "Heights and shapes of roofs" },
  trees: { measured: true, read: (box) => florenceTrees(box, { most: 62000 }), source: { ...SURFACE, used: "Positions and heights of trees" } }, mostTrees: 85000,
  survey: { read: florenceSpecies, source: { ...TREES, used: "Species of the trees that the city looks after" } },
};
