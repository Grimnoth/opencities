import { catalonia, ICGC } from "../catalonia.mjs";

// Badalona, from its beaches to the monastery in the hills of the Serralada de Marina. The laser scan measures its roofs, bare ground, bridges and trees.
// The grid reaches 5% past the map, and 40 m more.
export const scan = catalonia({ area: { center: [41.4485, 2.2375], half: 3716 } });

/** Short footbridges whose ends the map would lay on the ground beside their abutments, by OpenStreetMap way: [latitude, longitude, meters above the sea], as the scan sees their decks. */
const FOOTBRIDGES = {
  // Both sidewalks of the Carretera de Canyet over the freeway.
  1188753982: [[41.46496, 2.23835, 82.1], [41.46445, 2.2388, 79.9]],
  1188753983: [[41.46504, 2.23853, 82.6], [41.46453, 2.23897, 80.3]],
  // Beside the Rambla de Guipúscoa.
  1168916832: [[41.42568, 2.20922, 14.4], [41.42564, 2.20918, 14.4], [41.42556, 2.20907, 14]],
};
/** The height of one of them at a point in meters from the map's center. Undefined for every other road. */
function roadSurvey(p, low) {
  const lines = Object.fromEntries(Object.entries(FOOTBRIDGES).map(([id, l]) => [id, l.map(([lat, lon, up]) => [...p.exact({ lat, lon }).map((v) => v / 2), up - low])]));
  return (id, x, y) => lines[id]?.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a))[2];
}

export default {
  box: [41.4275, 2.19, 41.51, 2.3], ground: scan.ground, whole: true, step: 24, hilly: true, roofs: scan.roofs, bridges: scan.decks, roadSurvey,
  groundSource: { ...ICGC, used: "Bare ground, and heights, shapes and colors of roofs" },
  source: { ...ICGC, used: "Bare ground, and heights, shapes and colors of roofs" },
  // The map calls the Palau Olímpic a stadium and doesn't mention its roof.
  roofed: ["w236210974"],
  trees: { source: { ...ICGC, used: "Positions and heights of trees" }, read: scan.trees({ most: 70000 }), whole: true, every: true },
};
