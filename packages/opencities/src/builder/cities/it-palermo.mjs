import { flownIn, groundFrom, ISLAND, islandRoofs, islandSpots, roofIn } from "../sicily.mjs";

/** The old town inside its former walls, drawn roughly by hand, as [longitude, latitude]. */
const OLD_TOWN = [[13.3500, 38.1135], [13.3540, 38.1190], [13.3585, 38.1225], [13.3625, 38.1240], [13.3680, 38.1215], [13.3720, 38.1175], [13.3730, 38.1140], [13.3690, 38.1105], [13.3640, 38.1080], [13.3590, 38.1065], [13.3530, 38.1085]];
let known;
const ground = (box) => (known ??= islandSpots(box).then((spots) => groundFrom(spots)));

// Palermo. The heights stop at the gutter, so `roof` puts a typical one on top, and the panel never shows the total.
export default {
  box: [38.05, 13.27, 38.18, 13.44], roofs: islandRoofs({ ground, roof: roofIn([OLD_TOWN]), doubt: flownIn(2012) }), ground, mountains: true, towers: true,
  source: { ...ISLAND, used: "Ground heights, and heights of buildings that the map has no height for, up to the gutter" },
};
