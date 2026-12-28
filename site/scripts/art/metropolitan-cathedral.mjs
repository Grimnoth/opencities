// Liverpool's Metropolitan Cathedral, as sections: a round tent of concrete ribs under a glass lantern with a crown of 16 thin points. A simple version and not a replica, because it opened in 1967.
// The cone, the ribs and the lantern are measured from the Environment Agency's laser scan (LIDAR Composite 2022). The outlines of the chapels, the entrance and the platform are OpenStreetMap's.
// Run with: node site/scripts/art/metropolitan-cathedral.mjs
import { mkdirSync, writeFileSync } from "node:fs";

// The middle of the lantern. Everything below is in meters east and north of it.
const LAT = 53.4047234, LON = -2.9687367, KY = 111320, KX = KY * Math.cos((LAT * Math.PI) / 180);
const CONCRETE = "#d3cfc6", STONE = "#bdb8ad", ROOF = "#a9b0b3", GLASS = "#3d5a78", STEEL = "#c9cdd0", TOP = 84.9;
const sections = [], round = (v) => Math.round(v * 100) / 100;
const spot = ([x, y]) => [+(LAT + y / KY).toFixed(7), +(LON + x / KX).toFixed(7)];
const add = (ring, base, top, look) => sections.push({ outline: ring.map(spot), ...(base > 0 && { base: round(base) }), top: round(top), windows: "none", ...look });
const circle = (r, n = 32) => Array.from({ length: n }, (_, i) => [r * Math.cos(((i + 0.5) * 2 * Math.PI) / n), r * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]);
/** A box along a line out from the middle, between two distances. */
const spoke = (turn, r0, r1, half) => { const [c, s] = [Math.cos(turn), Math.sin(turn)]; return [[r0, -half], [r1, -half], [r1, half], [r0, half]].map(([r, t]) => [r * c - t * s, r * s + t * c]); };

const PLATFORM = [[40.8, -29.9], [35.3, -28.1], [26.6, -54.3], [0.5, -45], [-6, -63.7], [-34.4, -54], [-28, -34.9], [-53.9, -26.1], [-44.7, 0], [-49.3, 1.7], [-40.2, 28.8], [-35.5, 27.2], [-23.2, 62.8], [-22.3, 62.5], [-8.7, 104.6], [-7.6, 104.2], [-3.9, 114.9], [6.9, 111], [7.3, 112.2], [62.8, 92.6], [62.6, 91.9], [73.7, 88.2], [70, 77.3], [70.9, 76.9], [56.2, 35.6], [57, 35.3], [44.8, 0.4], [50.1, -1.4]];
const CHAPELS = [[10.2, 29.3], [16.8, 26], [19, 28.8], [21.4, 29.4], [26.8, 24.7], [26.1, 22.6], [23.8, 19.5], [25.3, 17.4], [30, 20.4], [34.6, 11.3], [29, 9.7], [29.8, 6.5], [35.5, 7.6], [35.7, 4.4], [37.5, 4], [37.6, 0.9], [35.9, 0.2], [35.8, -3], [30.3, -2.4], [29.8, -5.8], [35.5, -6.8], [32.2, -16.5], [26.9, -13.8], [25.4, -16.5], [30.4, -19.7], [28.4, -22], [29, -24], [28.5, -25], [27.3, -25.9], [25.4, -25.5], [23.1, -27.7], [19.4, -23.1], [17, -25], [20.3, -29.9], [10.7, -34.7], [8.6, -29], [5.4, -29.8], [7.2, -33.2], [6.5, -36.5], [3.9, -38.6], [0.6, -38.8], [-2.1, -36.9], [-2.9, -35.4], [-2.9, -32.6], [-1.7, -30.3], [-10.3, -28.7], [-16.8, -25.6], [-19.8, -30.2], [-27.6, -23.4], [-23.7, -19.6], [-25.3, -17.6], [-30, -20.7], [-34.6, -10.8], [-29.5, -9.4], [-30.3, -6.8], [-35.4, -7.7], [-36.2, 3.1], [-31.1, 2.5], [-30.7, 5.7], [-35.6, 6.2], [-32.3, 16.8], [-27.8, 14.2], [-26.4, 16.8], [-30.4, 19.4], [-27.4, 23.9], [-23.2, 28], [-19.9, 24.2], [-18.3, 25.5], [-22.1, 31.7], [-19.4, 40], [-11.7, 37.4], [-9.5, 29.8], [-6.5, 30.6], [-7.1, 33.8], [-5.3, 36], [1.1, 36.3], [2.9, 34.4], [2.9, 31]];
const pale = { wall: CONCRETE, roofColor: ROOF };

add(PLATFORM, 0, 3, { wall: STONE, roofColor: "#aaa69c" });
add(CHAPELS, 0, 17, pale);
// The entrance with the bells above it, the porch behind it, the round chapel and the small pyramid at the north end.
add([[-19.1, -38.1], [-7, -42.1], [-10.7, -53.1], [-24.2, -48.6], [-20.5, -37.6]], 0, 28, { ...pale, roof: "slope", roofHeight: 16, slopeToward: 19 });
add([[-13.9, -27.2], [-16.8, -25.6], [-19.1, -29.3], [-15.7, -31.1], [-19.1, -38.1], [-8.2, -41.7], [-6.7, -33.7], [-3, -34.1], [-1.7, -30.3], [-6.4, -29.7]], 0, 12, pale);
add([[17.3, 30.9], [5.4, 35.2], [7, 47.2], [23.4, 41.4]], 0, 22, { ...pale, roof: "slope", roofHeight: 10, slopeToward: 199 });
add([[10.2, 29.3], [4.8, 30.8], [5.4, 35.2], [17.3, 30.9], [15.1, 27.1]], 0, 12, pale);
add([[33.2, 28.3], [29.1, 29], [26.8, 24.7], [21.4, 29.4], [24.8, 32.7], [24.1, 37.1], [24.5, 39.3], [26, 41.7], [28.3, 43.5], [31.1, 44.2], [33.4, 44.3], [36, 43.5], [38.2, 41.6], [40.1, 37.1], [39.2, 32.5], [37.8, 30.7], [35.8, 29.1]], 0, 10, { wall: "#8f9a9e", roofColor: ROOF, windows: "glass" });
add([[63.6, 90.8], [73, 87.6], [69.9, 78.4], [60.5, 81.6]], 0, 10, { wall: STONE, roofColor: STONE, roof: "pointed", roofHeight: 5 });
// The cone, which would come to a point 52 m up, inside the lantern.
add(circle(30.7, 48), 0, 52.4, { wall: CONCRETE, roofColor: ROOF, roof: "pointed", roofHeight: 31.4 });
// The lantern grows a little narrower toward the top.
[[10.6, 39, 48], [10.3, 48, 56.5], [10, 56.5, 64]].forEach(([r, base, top]) => add(circle(r), base, top, { wall: GLASS, roofColor: ROOF, windows: "glass" }));
add(circle(10), 64, 65.7, { wall: STEEL, roofColor: ROOF, roof: "pointed", roofHeight: 1.6 });
for (let i = 0; i < 16; i++) {
  const turn = ((-7.9 + 22.5 * i) * Math.PI) / 180, out = (((90 - (turn * 180) / Math.PI) % 360) + 360) % 360, slope = { wall: CONCRETE, roofColor: CONCRETE, roof: "slope", slopeToward: Math.round(out) % 360 };
  // Each rib runs down the cone, then more steeply to the ground outside it.
  add(spoke(turn, 10.4, 30.7, 0.65), 16, 43, { ...slope, roofHeight: 21 });
  add(spoke(turn, 30.7, 47, 0.65), 0, 22, { ...slope, roofHeight: 19 });
  // The ribs of the lantern end in the points of the crown.
  add(spoke(turn, 9.9, 10.9, 0.3), 40, 66, { wall: STEEL, roofColor: STEEL });
  add(spoke(turn, 9.7, 10.4, 0.35), 66, TOP, { wall: STEEL, roofColor: STEEL, roof: "pointed", roofHeight: round(TOP - 66 - 0.5) });
  // Thin struts tie the points together.
  const next = turn + Math.PI / 8, at = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
  for (const [up, r] of [[69, 10.05], [73, 10.05]]) add([at(turn, r - 0.1), at(turn, r + 0.1), at(next, r + 0.1), at(next, r - 0.1)], up, up + 0.2, { wall: STEEL, roofColor: STEEL });
}

const id = "w44722328", folder = "places/gb/liverpool/buildings", page = "https://en.wikipedia.org/wiki/Liverpool_Metropolitan_Cathedral";
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/${id}.json`, JSON.stringify({
  id, name: "Liverpool Metropolitan Cathedral", by: "jasoncartwright", facts: { height: { value: 84.86, source: page, checked: "2026-12-26" } },
  shapeSources: ["https://environment.data.gov.uk/survey", "https://www.openstreetmap.org/way/44722328", page],
  notes: "The cone, the ribs and the lantern are measured from the laser scan, which is too coarse for the thin points above 66 m. Their height comes from Wikipedia. The struts between them and all colors are estimated.", sections }, null, 1) + "\n");
console.log(`${id}: ${sections.length} sections`);
