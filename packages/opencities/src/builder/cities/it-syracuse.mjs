import { METERS } from "../geo.mjs";
import { tiers, tooTall } from "../lazio.mjs";
import { beyondTown, flownIn, footOf, groundFrom, ISLAND, islandSpots, oldGrid, roofIn, TOWNS, townLines, townSpots, townVolumes } from "../sicily.mjs";

/** Italy's old grid is this far from UTM zone 33 here, in meters. It holds a correction of 0.5 m east and 2.5 m south, found by laying the corners of the region's buildings over OpenStreetMap's. */
const turn = oldGrid([2020002.7, -2.4]);
/** Ortigia, drawn roughly by hand along its shore, as [longitude, latitude]. */
const ORTIGIA = [[15.2885, 37.0655], [15.2925, 37.0668], [15.2965, 37.0650], [15.2985, 37.0610], [15.2975, 37.0560], [15.2965, 37.0525], [15.2935, 37.0520], [15.2915, 37.0560], [15.2900, 37.0610]];

const reads = new Map();
/** The towns' map measures the ground at the foot of every building too. The island's map fills in the fields between. */
const ground = (box, say) => {
  const key = String(box);
  if (!reads.has(key)) reads.set(key, Promise.all([townSpots(box, turn), townVolumes(box, turn, say).then(footOf), townLines(box, turn), islandSpots(box)]).then((lists) => groundFrom(lists.flat())));
  return reads.get(key);
};
/** The same ground around one spot, for `finer`: from meters east and north of it. */
const close = async ([lat, lon], half) => {
  const dy = half / METERS, kx = METERS * Math.cos((lat * Math.PI) / 180), at = await ground([lat - dy, lon - half / kx, lat + dy, lon + half / kx]);
  return (x, y) => at(lat + y / METERS, lon + x / kx);
};

/** The town's own map, and from the island's map the buildings that it leaves out, most of them workshops and newer houses. */
const outlines = async (box, say) => { const town = await townVolumes(box, turn, say); return [...town, ...(await beyondTown(town, box, await ground(box, say)))]; };

// Syracuse with Ortigia. The heights stop at the gutter, so `roof` puts a typical one on top, and the panel never shows the total.
export default {
  box: [37.0, 15.2, 37.14, 15.37], outlines, sections: (pieces, ...rest) => tiers(pieces.filter((q) => !q.island), ...rest), doubt: flownIn(2003), wrong: tooTall, towers: true, roof: roofIn([ORTIGIA], "canal"),
  hilly: true,
  ground,
  // The old quarries around the Greek Theatre have walls of 20 m, and Castello Maniace stands between the street and the sea.
  finer: { spots: [[37.0762, 15.2765, 330], [37.0536, 15.2954, 130]], read: close },
  source: { ...TOWNS, used: "Ground heights, and heights of buildings that the map has no height for, up to the gutter" },
  groundSource: { ...ISLAND, used: "Ground heights between the town's own, and heights of the buildings that the town's map leaves out" },
};
