// Simple faceted CN Tower massing, in meters east, up and south of the shaft axis.
// node site/scripts/art/toronto-cn-tower.mjs .cache/toronto-cn-tower.glb
// OpenStreetMap relation 14629176 gives the footprint and support-arm bearings.
// The tower operator supplies the shaft, observation deck and antenna heights.
import { writeFileSync } from "node:fs";
import { glb, round, shape } from "./tools.mjs";

const output = process.argv[2];
if (!output) throw new Error("Usage: node site/scripts/art/toronto-cn-tower.mjs OUT.glb");

const tower = shape();
const concrete = "concrete #bbb9ae";
const pale = "paint #d4d2c9";
const pod = "paint #77858a";
const wings = [45, 165, 285].map((degrees) => degrees * Math.PI / 180);
const polar = (angle, radius, height, tangent = 0) => [
  radius * Math.cos(angle) - tangent * Math.sin(angle),
  height,
  -radius * Math.sin(angle) - tangent * Math.cos(angle),
];

// Three tapering arms blend into alternate sides of the hexagonal shaft.
// The first ring reaches below the ground to seat the tower on the sloping plaza.
const shaft = [
  // Height, core radius, distance to arm end, arm end half-width.
  [-4, 10.2, 29, 2.9],
  [40, 9.5, 22.8, 2.8],
  [95, 8.5, 16.3, 2.6],
  [175, 7.1, 10.8, 2.1],
  [250, 6.2, 7.4, 1.6],
  [335, 5.5, 5, 1.2],
];
const rings = shaft.map(([height, core, reach, width]) => wings.flatMap((angle) => [
  polar(angle - Math.PI / 6, core, height),
  polar(angle, reach, height, -width),
  polar(angle, reach, height, width),
  polar(angle + Math.PI / 6, core, height),
]));
tower.skin(concrete, rings, { cap: false });

const core = [[335, 5.5], [365, 5.25], [444, 4.7]];
tower.skin(concrete, core.map(([height, radius]) => wings.flatMap((angle) => [
  polar(angle - Math.PI / 6, radius, height),
  polar(angle + Math.PI / 6, radius, height),
])), { cap: false });

// Each band is a single faceted volume between two height and radius pairs.
function profile(sides, levels) {
  const edges = levels.map(([height, radius]) => round(radius, height, sides));
  for (let i = 1; i < edges.length; i++) {
    tower.skin(levels[i][2], [edges[i - 1], edges[i]], { cap: i + 1 === edges.length });
  }
}

// Main observation pod and the smaller observation pod at 447 m.
profile(12, [
  [325, 5.3],
  [333, 18.7, pale],
  [342, 23.1, pale],
  [355, 22.6, pod],
  [361, 5, pale],
]);
profile(10, [
  [438, 4.6],
  [443, 7.5, pale],
  [450, 9.5, pod],
  [453, 2.1, pale],
]);

// A single taper from the 450 m structural level to the verified antenna tip.
profile(6, [
  [450, 2.2],
  [500, 1.55, pale],
  [540, 0.75, pale],
  [553.33, 0.27, pale],
]);

writeFileSync(output, glb(tower));
