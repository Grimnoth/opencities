// Herborn's castle: a long house of quarry stone on the edge of its hill, with round towers under pointed slate roofs, and a slate-clad top floor toward the court.
// Walls, roofs and heights are from Hesse's survey office (LoD2, and DOM1 for what it leaves out). Windows, dormers and the tower with its four pinnacles are drawn by eye from two photos on Wikimedia Commons, which SOURCES.md names.
// Run with: node site/scripts/art/herborn-castle.mjs herborn-castle.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, FRAME, LEAD, SLATE, STONE, survey, TRIM } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("herborn.json", import.meta.url), "utf8")).schloss, t = survey(Number(process.argv[3])), LEVEL = -3;
const [middle, wing, south, , , slate, west, bay, court, , north] = [0, 1, 2, 3, 4, 5, 6, 7, 9, 9, 10].map((i) => parts[i]);
const E = { side: [1, 0] }, W = { side: [-1, 0] }, tall = { bars: [2, 3], trim: TRIM, wide: 0.1 }, small = { bars: [2, 2], trim: TRIM, wide: 0.1 };
/** Windows along a line from one spot to another: [how far along from 0 to 1, width, bottom, top]. */
const row = ([a, b], [c, d], list, o) => list.map(([k, w, y0, y1, own]) => [a + (c - a) * k, b + (d - b) * k, w, y0, y1, { ...o, ...own }]);

/** A window in a white box that stands out of its wall, for walls that the survey splits right where the window sits. */
function proud(a, b, x, w, y0, y1) { const f = t.wall(a, b); t.block(FRAME, f.at, x - w / 2 - 0.08, x + w / 2 + 0.08, y0 - 0.08, y1 + 0.08, -0.1, 0.16); t.window((q, y, d) => f.at(q, y, d + 0.36), x, w, y0, y1, { side: FRAME, bars: [2, 2] }); }

// The house toward the town, from the slate gable to the middle tower.
t.walls(middle, [[-99, STONE]], [
  ...row([0.65, 1.2], [0.45, 10.6], [[0.36, 1.1, 13.4, 15.2], [0.84, 1.1, 13.4, 15.2], [0.2, 1.15, 9.6, 11.6], [0.54, 1.15, 9.6, 11.6], [0.84, 1.15, 9.6, 11.6], [0.2, 1.15, 5.6, 7.6], [0.54, 1.15, 5.6, 7.6], [0.84, 1.3, 4.3, 7.7]], { ...E, ...tall }),
  ...row([-9.3, 1.5], [-9.95, 7], [[0.2, 1.1, 10.4, 12.3], [0.75, 1.1, 10.4, 12.3], [0.2, 1.1, 6.6, 8.5], [0.75, 1.1, 6.6, 8.5]], { ...W, ...tall }),
  ...row([-8.7, -4.5], [-9.3, 1.5], [[0.3, 1.1, 10.4, 12.3], [0.75, 1.1, 10.4, 12.3]], { ...W, ...tall }),
]);
t.roofs(middle, SLATE);
// The top floor toward the court is hung with slate and stands out a little.
{
  const f = t.wall([-9.91, 6.9], [-8.83, -4.9]), at = (x, y, o = 0) => f.at(x, y, o + 0.18);
  t.facade(at, [[0, 13.5], [f.long, 13.5], [f.long, 17.25], [0, 17.25]], [[-99, SLATE]], [0.18, 0.38, 0.6, 0.82].map((k) => [f.long * k, 0.95, 14.5, 16, { trim: FRAME, wide: 0.06 }]));
  t.block(DARK, f.at, 0, f.long, 13.3, 13.5, -0.1, 0.32);
}
// The tall house at the south end.
t.walls(south, [[-99, STONE]], [
  ...row([1.1, -5], [1.2, -14], [[0.2, 0.9, 13, 14.7], [0.62, 0.8, 16.2, 18], [0.72, 0.8, 16.2, 18], [0.66, 1.1, 12.4, 14.2], [0.3, 1.1, 9, 10.9], [0.66, 1.1, 9, 10.9], [0.3, 1.1, 5.4, 7.2], [0.66, 1.1, 5.4, 7.2]], { ...E, ...tall }),
  ...row([-10.2, -6.4], [-9.9, -14.6], [[0.2, 1, 15.6, 17.4], [0.75, 1, 15.6, 17.4]], { ...W, ...tall }),
  [-6, -15.5, 1, 15.4, 17.1, { side: [0, -1], ...tall }], [-3, -16.2, 1, 15.4, 17.1, { side: [0, -1], ...tall }], [-6, -15.5, 1, 10.4, 12.2, { side: [0, -1], ...tall }],
]);
t.roofs(south, SLATE);
for (const y of [-7.6, -11.2]) { t.dormer([-0.1, y], 0, 1, 20.5, 21.5, 2.2, { wall: SLATE }); t.dormer([-8.9, y], 180, 1, 20.5, 21.5, 2.2, { wall: SLATE }); }
// The projecting bay under a slate gable, and the long dormer beside it.
t.walls(slate, [[-99, STONE], [14.2, SLATE]], [
  [3.59, -0.55, 0.8, 14.8, 16.1, { ...E, bars: [2, 2], trim: FRAME, wide: 0.07 }], [3.74, -2.1, 0.8, 14.8, 16.1, { ...E, bars: [2, 2], trim: FRAME, wide: 0.07 }],
]);
t.roofs(slate, DARK, 0.16);
proud([3.84, -3.24], [3.53, 0.27], 2.03, 0.72, 17, 18);
{
  const f = t.wall([1.15, 1.1], [0.95, 7]), top = 17.35, back = 3.6;
  t.facade(f.at, [[0, 14.95], [f.long, 14.95], [f.long, top], [0, top]], [[-99, SLATE]], [[1.4, 0.95, 15.5, 16.9, { bars: [2, 2], trim: FRAME, wide: 0.07 }], [4.4, 0.95, 15.5, 16.9, { bars: [2, 2], trim: FRAME, wide: 0.07 }]]);
  t.quad(DARK, f.at(-0.1, top, 0.2), f.at(f.long + 0.1, top, 0.2), f.at(f.long + 0.1, top + 3.0, -back), f.at(-0.1, top + 3.0, -back));
  t.quad(SLATE, f.at(0, 14.95, -0.6), f.at(0, 14.95, 0), f.at(0, top, 0), f.at(0, top + 2.9, -back)); t.quad(SLATE, f.at(f.long, 14.95, 0), f.at(f.long, 14.95, -0.6), f.at(f.long, top + 2.9, -back), f.at(f.long, top, 0)); t.quad(STONE, f.at(0, 14.95, 0), f.at(0, 14.95, -0.6), f.at(f.long, 14.95, -0.6), f.at(f.long, 14.95, 0));
}
// The bent north end, with its gable, the great chimney and rows of windows.
t.walls(north, [[-99, STONE]], [
  ...row([-1.75, 16], [-4.8, 23.6], [[0.12, 0.85, 13.6, 14.9], [0.25, 0.85, 13.6, 14.9], [0.46, 0.75, 13.6, 14.9], [0.57, 0.75, 13.6, 14.9], [0.86, 0.95, 13.6, 14.9], [0.2, 1.1, 10, 11.8], [0.52, 1.1, 10, 11.8], [0.86, 0.8, 10, 11.2], [0.24, 1.3, 5.4, 7.7], [0.7, 1.2, 5.6, 7.7, { trim: "stone #8c4a3c" }], [0.5, 0.9, 1.2, 2.6]], { side: [0.92, 0.38], ...tall }),
  ...row([-14.4, 22.7], [-7.4, 25.4], [[0.12, 0.7, 13, 14.5], [0.5, 0.95, 10.4, 12.1], [0.45, 0.75, 14.4, 15.9], [0.3, 0.8, 17.4, 18.6]], { side: [-0.36, 0.93], ...small }),
  ...row([-11.4, 16], [-14.4, 22.6], [[0.2, 0.6, 13.4, 15.2], [0.32, 0.6, 13.4, 15.2], [0.62, 0.6, 13.4, 15.2], [0.74, 0.6, 13.4, 15.2], [0.3, 1, 9.4, 11], [0.7, 1, 9.4, 11]], { side: [-0.92, -0.38], ...small }),
]);
t.roofs(north, SLATE);
for (const [e, n] of [[-12.4, 19.1], [-13, 20.6]]) t.dormer([e, n], 203, 0.95, 17.5, 18.9, 1.7);
t.dormer([-1.5, 9.2], 0, 0.9, 18.3, 19.2, 1.6); t.dormer([-4.3, 20], 23, 0.9, 18.6, 19.5, 1.6); t.dormer([-8.6, -1.5], 180, 0.9, 18.1, 18.9, 1.5);
{
  // The gable rises above the roof in rough steps on its way to the chimney.
  const f = t.wall([-4.9, 26.45], [-14.4, 22.75]), mid = 5.35;
  for (const [a, b, y0, y1] of [[mid - 2.6, mid - 1.7, 18.5, 20.8], [mid - 1.9, mid - 0.7, 19, 22.4]]) t.block(STONE, f.at, a, b, y0, y1, -0.75, 0.02, true);
  t.block(STONE, f.at, mid - 0.95, mid + 0.95, 20.4, 25, -1.55, 0.04, true); t.block(TRIM, f.at, mid - 1.15, mid + 1.15, 25, 25.45, -1.75, 0.24, true);
  for (let i = 0; i < 4; i++) for (const d of [0.02, -1.75]) t.block(TRIM, f.at, mid - 1.15 + i * 0.68, mid - 0.89 + i * 0.68, 25.45, 26.4, d, d + 0.22, true);
  for (let i = 1; i < 3; i++) for (const x of [mid - 1.15, mid + 0.93]) t.block(TRIM, f.at, x, x + 0.22, 25.45, 26.4, -1.75 + i * 0.6, -1.5 + i * 0.6, true);
  t.block("paint #2c2b2a", f.at, mid - 0.9, mid + 0.9, 25.45, 26.3, -1.5, -0.02, true); t.block(TRIM, f.at, mid - 1.15, mid + 1.15, 26.4, 26.85, -1.75, 0.24, true);
}
{ const f = t.wall([-4.9, 6], [-4.9, 7.3]); t.block(SLATE, f.at, 0, 1.3, 21.8, 24.1, -0.55, 0.55, true); t.block(DARK, f.at, -0.15, 1.45, 24.1, 24.25, -0.7, 0.7, true); }
// Toward the court: a low house on a slant and a bay, both slate above and stone below.
for (const part of [court, bay]) t.walls(part, [[-99, STONE], [13.4, SLATE]], part === court ? row([-14.3, 14.5], [-11.6, 15.7], [], W) : [], 6);
t.roofs(court, SLATE);
{
  const c = [-11.6, 9.4];
  t.turned(DARK, c, [[3.15, 16.9], [2.6, 17.6], [0.01, 19.4]], 8, 0.5);
  for (const [a, w] of [[150, 0.8], [195, 1], [240, 0.8]]) { t.port(c, 2.62, a, w, 14.3, 15.9, { bars: [2, 3], trim: SLATE }); t.port(c, 2.62, a, w, 9.4, 11.4, { bars: [2, 3] }); }
}
for (const x of [0.75, 1.95]) proud([-11.56, 15.7], [-14.3, 14.55], x, 0.7, 14.4, 15.8);
// The long low wing on the west side of the court: plaster under a steep slate roof with red dormers.
const PLASTER = "paint #d8d1c2", RED = "paint #8a3a30";
t.walls(west, [[-99, STONE], [8.2, SLATE]], [...row([-24.6, -10.1], [-10.6, -5.8], [0.12, 0.28, 0.44, 0.6, 0.76, 0.9].map((k) => [k, 0.95, 9, 10.6, { trim: RED }]), { side: [-0.3, 0.95], bars: [2, 3] }), ...row([-19.4, -14.95], [-10.1, -12.6], [0.15, 0.4, 0.65, 0.88].map((k) => [k, 0.95, 5.4, 7.2]), { side: [0.24, -0.97], ...tall })]);
t.roofs(west, SLATE); t.walls(wing, [[-99, PLASTER]]); t.roofs(wing, LEAD); t.walls(parts[11], [[-99, STONE]]); t.roofs(parts[11], LEAD);
for (const k of [0.22, 0.5, 0.78]) t.dormer([-24.2 + 14 * k, -10.85 + 4.35 * k], 107, 0.8, 12.7, 13.5, 1.4, { trim: RED, wide: 0.08 });

/** A round tower: stone, a ring of little arches, a taller drum and a pointed roof. */
function tower(c, r, ring, eave, tip, sides = 28) {
  t.turned(STONE, c, [[r * 1.06, LEVEL - 4], [r, 4], [r, ring]], sides); t.turned(TRIM, c, [[r, ring - 0.35], [r + 0.2, ring - 0.05], [r + 0.2, ring + 0.12], [r + 0.06, ring + 0.2]], sides); t.turned(STONE, c, [[r + 0.06, ring + 0.15], [r + 0.06, eave]], sides);
  t.turned(DARK, c, [[r + 0.06, eave - 0.12], [r + 0.5, eave - 0.1]], sides); t.turned(SLATE, c, [[r + 0.5, eave - 0.1], [r + 0.02, eave + 0.7], [r * 0.5, eave + (tip - eave) * 0.52], [0.05, tip]], 8, 0.5); t.turned(LEAD, c, [[0.07, tip - 0.3], [0.05, tip + 0.4], [0.17, tip + 0.6], [0.03, tip + 0.8], [0.01, tip + 1.3]], 6);
}
const NORTH = [-4.95, 26.25], MID = [1.75, 13.35], SOUTH = [0.2, -15];
tower(NORTH, 2.45, 16.7, 19, 26.4);
for (const [a, y, h] of [[-15, 14, 1.5], [45, 14, 1.5], [-15, 10.3, 1.5], [45, 10.3, 1.5], [40, 5.6, 1.4]]) t.port(NORTH, 2.45, a, 0.65, y, y + h, { bars: [2, 3] });
for (const a of [-20, 60, 140]) t.port(NORTH, 2.5, a, 0.4, 17.7, 18.7, { bars: [1, 1] });
for (const [a, y] of [[-20, 15.4], [130, 14.2]]) t.port(NORTH, 2.45, a, 0.3, y - 0.2, y + 0.8, { bars: [1, 1] });
tower(MID, 2.45, 17.3, 18.9, 26.3);
for (const [y, w, h] of [[13.2, 0.75, 1.4], [9.8, 0.75, 1.5], [5, 0.65, 1]]) t.port(MID, 2.45, 0, w, y, y + h, { bars: [2, 3] });
t.port(MID, 2.45, 0, 0.45, 15.7, 16.5, { bars: [2, 2] }); t.port(MID, 2.5, 0, 0.35, 17.9, 18.7, { bars: [1, 1] });
t.block(STONE, t.wall([0.9, 10.8], [0.9, 16.15]).at, 0, 5.35, LEVEL - 4, 16.9, -2, 0);
// Two slim half towers grow out of the middle one, up to its ring.
for (const n of [-1.75, 1.75]) { const c = [MID[0] + 1.5, MID[1] + n]; t.turned(STONE, c, [[1.05, LEVEL - 4], [0.95, 2], [0.95, 15]], 14); t.turned(TRIM, c, [[0.95, 14.9], [1.08, 15.1], [1.08, 15.3]], 14); t.turned(DARK, c, [[1.15, 15.3], [0.02, 16.7]], 8); }
// The south tower: a drum with a slate gallery, a spire and four pinnacles.
t.turned(STONE, SOUTH, [[2.1, LEVEL - 4], [2, 5], [2, 20.4]], 24); t.turned(TRIM, SOUTH, [[2, 20.1], [2.18, 20.4], [2.18, 20.7]], 24); t.turned(STONE, SOUTH, [[2.1, 20.7], [2.1, 22.6]], 24); t.turned(DARK, SOUTH, [[2.1, 22.5], [2.35, 22.6], [1.45, 23.6]], 24);
t.turned(SLATE, SOUTH, [[1.45, 23.5], [1.4, 25.3]], 8, 0.5); t.turned(SLATE, SOUTH, [[1.6, 25.2], [0.9, 27], [0.04, 29.6]], 8, 0.5); t.turned(LEAD, SOUTH, [[0.06, 29.3], [0.14, 29.9], [0.02, 30.1], [0.01, 30.6]], 6);
for (let i = 0; i < 4; i++) { const a = ((45 + i * 90) * Math.PI) / 180, c = [SOUTH[0] + 1.72 * Math.cos(a), SOUTH[1] + 1.72 * Math.sin(a)]; t.turned(SLATE, c, [[0.02, 22.1], [0.5, 23], [0.5, 25.6]], 8); t.turned(DARK, c, [[0.6, 25.55], [0.32, 26.6], [0.02, 27.7]], 8); t.turned(LEAD, c, [[0.04, 27.6], [0.09, 27.85], [0.01, 28.2]], 5); }
for (let i = 0; i < 4; i++) t.port(SOUTH, 1.36, i * 90, 0.5, 24, 24.9, { bars: [1, 2], trim: SLATE });
// The terrace on the town side, held by a wall.
{ const f = t.wall([3.3, -4.6], [3.5, 10.6]); t.block("stone #b3a283", f.at, 0, f.long, -6, 4.1, -2.9, 0); for (let i = 0; i <= 10; i++) t.block("metal #8b9094", f.at, (f.long - 0.05) * i / 10, (f.long - 0.05) * i / 10 + 0.05, 4.1, 5.1, -0.12, -0.07); for (const y of [4.45, 4.75, 5.08]) t.block("metal #8b9094", f.at, 0, f.long, y, y + 0.04, -0.12, -0.07); }

writeFileSync(process.argv[2] ?? "herborn-castle.glb", glb(t.s));
