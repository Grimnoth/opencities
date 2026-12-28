// Simple skyline massing for SkyTower at Pinnacle One Yonge. Coordinates are meters east, up and south.
// Build with: node site/scripts/art/toronto-skytower.mjs .cache/toronto-skytower.glb
// The landmark anchor is 43.643472, -79.374986 (OSM construction area w579726736).
// City of Toronto 3D Massing (2026), City Planning building 3157, locates the southwest tower:
//   https://open.toronto.ca/dataset/3d-massing/ (Open Government Licence – Toronto).
// The city's Phase 2 site plan distinguishes this podium from Prestige and Phase 3:
//   https://www.toronto.ca/legdocs/mmis/2023/te/bgrd/backgroundfile-240447.pdf#page=18
// Hariri Pontarini Architects documents the twelve-sided profile:
//   https://www.hariripontarini.com/projects/skytower
// The Council on Vertical Urbanism gives the 351.4 m architectural height:
//   https://www.skyscrapercenter.com/building/skytower-at-pinnacle-one-younge/15295
// References checked 2026-12-27. The taper and mechanical cap are approximate.
import { writeFileSync } from "node:fs";
import { along, glb, round, shape } from "./tools.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Use: node site/scripts/art/toronto-skytower.mjs OUT.glb");

const s = shape();
const roofColor = "paint #677583";
const capColor = "paint #8f9faa";
const podiumColor = "paint #8d9da6";
const shaftColor = "paint #68869a";

// Twelve elongated facets follow the City Planning footprint. Subtract the tower center from
// the measured plan offsets, including the skew of the longer faces along Yonge Street.
const tower = [
  [-3.6, -20.5], [4.3, -20.1], [8.8, -18.7], [15.5, -13.7],
  [15.5, -1.5], [11.5, 9.8], [3.5, 20.3], [-3.8, 19.8],
  [-9.4, 17.8], [-15.9, 13.1], [-15.6, 0.7], [-11.6, -9.8],
];
const profile = [[0, 1], [45, 1], [70, 0.992], [220, 0.976], [270, 0.933], [309, 0.871], [334, 0.819], [348.8, 0.795]];
const levels = [24, ...profile.slice(1).map(([height]) => height)];
const towerAt = (height) => {
  const scale = along(profile, height);
  return tower.map(([east, north]) => [east * scale, height, -north * scale]);
};

// The podium is the finished southwest wing, facing Yonge and Downes. Other phases are separate.
const podium = [
  [-8, -42.1], [-5.2, -42.2], [24.1, -29.5], [27.6, -27.3], [28.7, -23.5],
  [12.1, 34], [9.9, 38.7], [6.1, 40.5], [-9.1, 41.7], [-12.1, 40.5],
  [-14.3, 36.9], [-22.1, 16.8], [-23, 11.6], [-22.4, 7.5], [-10.2, -38.7],
];
const podiumAt = (height) => podium.map(([east, north]) => [east, height, -north]);
s.skin(podiumColor, [podiumAt(-0.45), podiumAt(24.35)], { base: true });
s.skin(shaftColor, levels.map(towerAt), { cap: false });
s.skin(roofColor, [towerAt(348.8), towerAt(348.86)]);
s.skin(capColor, [round(4.6, 348.8, 12), round(4.6, 350.65, 12), round(3.65, 351.4, 12)]);

writeFileSync(out, glb(s));
const triangles = [...s.sets.values()].reduce((total, positions) => total + positions.length / 9, 0);
console.log(`${out}: ${triangles.toLocaleString("en")} triangles, 351.4 m architectural height.`);
