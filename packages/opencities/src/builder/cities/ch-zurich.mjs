import { GROUND, SURFACE, swissBridges, swissFine, swissGround, swissRoofs, swissTrees } from "../switzerland.mjs";

/** The survey flew here in May 2022 and in early spring 2025, so one photo has leaves and the other shows which trees stay green. */
const SUMMER = 2022, WINTER = 2025;

/** Spots along the middle of the Limmat, from the lake to the park behind the museum, and along the quays of the lake. */
const QUAYS = [[47.3643, 8.5456], [47.3654, 8.5450], [47.3665, 8.5441], [47.3661, 8.5415], [47.3655, 8.5385], [47.3676, 8.5429], [47.3687, 8.5427], [47.3698, 8.5425], [47.3709, 8.5424], [47.3720, 8.5422], [47.3731, 8.5422], [47.3742, 8.5423], [47.3753, 8.5426], [47.3764, 8.5429], [47.3775, 8.5426], [47.3786, 8.5418], [47.3797, 8.5410], [47.3808, 8.5405]];

// Zurich. The national laser scan of 2024 has the roofs, the bridges and the treetops, and the bare ground is from 2026.
// The town lies between long wooded hills, so they are all kept, and the lake runs on past the map's edge.
export default {
  box: [47.3, 8.43, 47.45, 8.65], ground: swissGround, whole: true, step: 20, mountains: true, blueLakes: true, groundSource: { ...GROUND, used: "Bare ground" },
  roofs: (buildings, box, more) => swissRoofs(buildings, box, { ...more, photo: { before: SUMMER } }), source: { ...SURFACE, used: "Heights and shapes of roofs, towers that the map has no sections for, and how high bridges stand" },
  bridges: swissBridges,
  // The Limmat runs 2 to 3 m below the streets, between walls. A height every 20 m would turn them into ramps of water.
  // The survey keeps the Rathausbrücke and the Quaibrücke as ground, and lets the river rise to them. Its level is 405.7 m on both sides.
  finer: { spots: QUAYS.map((q) => [...q, 100]), read: swissFine, basins: [
    { up: 405.7, corners: [[47.371, 8.54192], [47.3714, 8.54191], [47.3718, 8.54188], [47.3722, 8.5419], [47.3726, 8.54188], [47.373, 8.54186], [47.3734, 8.5419], [47.3738, 8.54199], [47.3742, 8.54182], [47.3746, 8.5419], [47.375, 8.54197], [47.375, 8.54307], [47.3746, 8.54293], [47.3742, 8.54287], [47.3738, 8.54276], [47.3734, 8.54271], [47.373, 8.54264], [47.3726, 8.54268], [47.3722, 8.54248], [47.3718, 8.54251], [47.3714, 8.54259], [47.371, 8.54282]] },
    { up: 405.7, corners: [[47.367, 8.542], [47.3673, 8.54191], [47.3676, 8.54189], [47.3679, 8.5419], [47.3682, 8.54192], [47.3682, 8.54366], [47.3679, 8.54381], [47.3676, 8.54396], [47.3673, 8.54401], [47.367, 8.54385]] },
  ] },
  trees: { positionsOnly: true, whole: true, every: true, read: (box) => swissTrees(box, { summer: SUMMER, winter: WINTER, say: console.log }), source: { ...SURFACE, used: "Positions and heights of trees" } }, mostTrees: 110000,
};
