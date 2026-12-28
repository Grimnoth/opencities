// 81 Bay Street. Simplified surveyed outlines from City Planning building
// 2604 in Toronto's 3D Massing dataset, Open Government Licence – Toronto.
// Canam and the Council on Vertical Urbanism give the as-built top as 241.3 m.
//   node site/scripts/art/toronto-cibc-south.mjs .cache/toronto-cibc-south.glb
import { writeFileSync } from "node:fs";
import { glb, shape } from "./tools.mjs";
import { volume } from "./toronto-cibc-square.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Usage: node site/scripts/art/toronto-cibc-south.mjs OUT.glb");

const at = [43.644263, -79.377735];
const building = shape();
const plinth = [
  [2.1, 78.5], [-6.5, 81.1], [-11.3, 65.1], [7.9, 58.8], [5.2, 49.9],
  [-8.3, 53.5], [-24.7, -1], [-29.4, -5.3], [-39.5, -0.3], [-42.7, -14.6],
  [-49.9, -38.4], [-34.7, -43], [-27.8, -20.1], [63.5, -47.8], [85.4, 24],
  [79.5, 29], [62.8, -26.2], [27.3, -15.4], [47.4, 50.7], [12.2, 73.8],
];
const concourse = [
  [-24.5, -8.8], [-27.8, -20], [51.3, -44.1], [73.1, 27.7], [24.9, 60.4],
  [26.5, 65.8], [12.8, 75.2], [-6.5, 81.1], [-11.3, 65.1], [-3, 62.5],
  [-5.9, 52.8], [-8.3, 53.5], [-24.7, -1], [-22.3, -1.7],
];
const podium = [
  [-13.6, 20.5], [-22.1, -8.1], [10.6, -20.5], [16.1, -19.7],
  [26.9, -19.2], [25.3, -24.9], [54.7, -33.8], [73.9, 30], [47.4, 48.1],
  [44.7, 39.9], [35, 42.9], [32, 50.1], [3.6, 58.8], [-2.1, 58], [-10.7, 29.6],
];
const northShaft = [[-22.1, -8.1], [16.4, -19.7], [25, 8.7], [-13.6, 20.5]];
const southShaft = [[-13.6, 20.5], [25, 8.7], [36.2, 46.5], [-2.1, 58]];
const mechanicalRoof = [[-13.6, -5.4], [10.6, -12.8], [16.3, 5.9], [-7.9, 13.3]];

const roofColor = "paint #65747b";
const lobbyColor = "paint #5a747c";
const podiumColor = "paint #647f8a";
const shaftColor = "paint #638795";
const crownColor = "paint #718b99";

volume(building, plinth, -0.4, 6.7, lobbyColor, roofColor);
volume(building, concourse, 6.7, 24.5, lobbyColor, roofColor);
volume(building, podium, 24.5, 41, podiumColor, roofColor);
volume(building, northShaft, 41, 233.7, shaftColor, roofColor);
volume(building, southShaft, 41, 215.1, shaftColor, roofColor);
volume(building, southShaft, 215.1, 217.3, crownColor, roofColor);
volume(building, mechanicalRoof, 233.7, 241.3, crownColor, roofColor);

writeFileSync(out, glb(building));
console.log(`Anchor ${at.join(", ")} · 241.3 m · ${[...building.sets.values()].reduce((sum, face) => sum + face.length / 9, 0)} triangles`);
