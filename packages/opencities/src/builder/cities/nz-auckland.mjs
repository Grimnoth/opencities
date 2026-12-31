import { AUCKLAND, aucklandDecks, aucklandFine, aucklandGround, aucklandRoofs, aucklandTrees, SCAN } from "../auckland.mjs";

// Auckland. It stands on old volcanoes, whose cones and craters are the shapes that people know, so the ground heights are kept and are close together. `mountains` shows the country around the map, with Rangitoto, the largest of the volcanoes, which is seen from high up.
export default {
  box: AUCKLAND, ground: aucklandGround, groundSource: { ...SCAN, used: "Bare ground, and heights of bridges" }, whole: true, step: 16, hilly: true, mountains: true, mostTrees: 60000, joins: true, roofs: aucklandRoofs, bridges: aucklandDecks,
  // The rim of Maungawhau's crater, and the cliffs under Maungaūika.
  finer: { spots: [[-36.8771, 174.7642, 170], [-36.8279, 174.8120, 230]], read: aucklandFine },
  source: { ...SCAN, used: "Heights and shapes of roofs" },
  // The Flowers Building was a building site when the scan was made: https://www.oneroof.co.nz/news/new-wynyard-quarter-offices-a-real-win-for-businesses-41514
  trueFloors: { w1031519576: 3 },
  trees: { source: { ...SCAN, used: "Positions and heights of trees" }, read: (box) => aucklandTrees(box, { most: 60000 }), every: true, neat: true,
    // The scan sees the Cenotaph in front of the museum as a treetop, and also the cranes, stacks and ships of the container port. `neat` is what keeps trees off these spots, and out of the sea.
    treeless: [[-36.8599, 174.7776, -36.8597, 174.7780], [-36.8434, 174.7694, -36.8368, 174.7735], [-36.8436, 174.7735, -36.8368, 174.7752], [-36.8452, 174.7752, -36.8368, 174.7886]] },
};
