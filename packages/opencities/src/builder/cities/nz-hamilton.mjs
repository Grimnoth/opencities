import { GROUND, HAMILTON, hamiltonBridges, hamiltonFine, hamiltonGround, hamiltonRoofs, hamiltonTrees, SURFACE } from "../hamilton.mjs";

// Hamilton, from the city council's laser scan of 2025. `step`: the river and its gullies lie up to 20 m below the streets, and the usual 32 m between ground heights would soften their banks.
const MOST = 60_000;
// Roofs, trees and bridges come from the same scan, so they share one credit.
const SCAN = { ...SURFACE, used: "Heights, shapes and colors of roofs, positions and heights of trees, and heights of bridges" };
export default {
  box: HAMILTON, ground: hamiltonGround, whole: true, hilly: true, step: 20, groundSource: { ...GROUND, used: "Bare ground" },
  // The terraces around the temple, and the enclosed gardens above the river.
  finer: { spots: [[-37.8264, 175.2249, 165], [-37.807, 175.3029, 75]], read: hamiltonFine, rough: 0.1 },
  roofs: hamiltonRoofs, bridges: hamiltonBridges, joins: true, source: SCAN,
  // The scan knows where a tree stands and how tall it is, but not its species. Those come from OpenStreetMap.
  trees: { positionsOnly: true, whole: true, every: true, read: (box) => hamiltonTrees(MOST)(box, console.log), source: SCAN }, mostTrees: MOST,
};
