import { cataloniaGround, cataloniaRoofs, cataloniaTrees, ICGC } from "../icgc.mjs";

// Barcelona climbs from the sea to the hills of Carmel and Montjuïc, whose cliff stands right over the harbor, so its ground needs a height every 15 m and bare rock. The laser scan measures its ground, roofs and trees.
// Its mappers drew every light well of the Eixample as a section of its own, and every corner of it to a few centimeters, which takes the map over the limit for graphics memory. So shafts with the rest of the building all around them stay out, and so do corners that stand out from a straight wall by less than 25 cm.
// The scan shows about 262,000 treetops, more than a map can hold. The woods of Montjuïc and of the three hills around Park Güell stay whole, and the rest thins out toward the edge.
const WOODS = [[41.354, 2.14, 41.3745, 2.178], [41.408, 2.144, 41.424, 2.17]];
const worth = (lat, lon) => (WOODS.some(([s, w, n, e]) => lat > s && lat < n && lon > w && lon < e) ? 20 : 1);
// One line for everything that comes from the scans.
const source = { ...ICGC, used: "Bare ground, heights and shapes of roofs, and positions and heights of trees" };
export default {
  box: [41.32, 2.08, 41.4275, 2.25], ground: cataloniaGround, whole: true, mountains: true, step: 15, wells: { most: 40, under: 0.75 }, slight: 0.5, oldBlocks: true, acrossEdge: true, hilly: true, roofs: cataloniaRoofs, joins: true, mostTrees: 150_000,
  source,
  trees: { source, read: (box) => cataloniaTrees(box, { most: 100_000, worth }), every: true, matched: true },
};
