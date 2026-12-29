import { cataloniaGround, cataloniaRoofs, cataloniaTrees, ICGC } from "../catalonia.mjs";

// Barcelona climbs from the sea to the hills of Carmel and Montjuïc, whose cliff stands right over the harbor, so its ground needs a height every 10 m and bare rock. The laser scan measures its ground, roofs and trees.
// The scan shows about 262,000 treetops, more than a map can hold. The woods of Montjuïc and of the three hills around Park Güell stay whole, and the rest thins out toward the edge.
const WOODS = [[41.354, 2.14, 41.3745, 2.178], [41.408, 2.144, 41.424, 2.17]];
const worth = (lat, lon) => (WOODS.some(([s, w, n, e]) => lat > s && lat < n && lon > w && lon < e) ? 20 : 1);
export default {
  box: [41.32, 2.08, 41.46, 2.25], ground: cataloniaGround, whole: true, mountains: true, step: 10, hilly: true, roofs: cataloniaRoofs, joins: true, mostTrees: 150_000,
  source: { ...ICGC, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...ICGC, used: "Positions and heights of trees" }, read: (box) => cataloniaTrees(box, { most: 100_000, worth }), every: true, matched: true },
};
