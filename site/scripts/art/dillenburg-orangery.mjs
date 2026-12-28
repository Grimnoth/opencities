// Dillenburg's orangery at the state stud: walls of rubble stone with round-headed windows, a hipped slate roof with small roof windows and an eight-sided turret with an open lantern.
// Its walls, roof and heights are from Hesse's survey office (LoD2). The windows, door, roof windows, ivy and turret are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-orangery.mjs dillenburg-orangery.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).orangerie, t = survey(Number(process.argv[3] ?? 0)), { PI } = Math;
const WALL = "stone #9d8767", SAND = "stone #b79d8c", ROOF = "slate #5d5753", RED = "paint #a85547", FRAME = "wood #5b3b2a", DOOR = "paint #e8e6df";
const arched = { arch: "round", trim: SAND, wide: 0.3, bars: [2, 5], frame: FRAME, deep: 0.3 };
const door = { trim: SAND, wide: 0.12, bars: [4, 6], glass: DOOR, frame: "paint #c9c6bd", deep: 0.25 };
const spot = ([a, b], [c, d], k) => [a + (c - a) * k, b + (d - b) * k];
const row = (from, to, n) => Array.from({ length: n }, (_, i) => [...spot(from, to, (i + 0.5) / n), 1.25, 1.3, 4.5, arched]);

// The main house: four windows to the south, and a door between two windows to the west.
const SOUTH = [[-11.05, -7.25], [11.61, -6.05]], WEST = [[-11.61, 3.39], [-11.05, -7.25]], EAST = [[11.61, -6.05], [11.05, 4.58]];
t.walls(parts[0], [[-99, WALL]], [
  ...row(...SOUTH, 4),
  [...spot(...WEST, 0.19), 1.05, 1.3, 4.3, arched], [...spot(...WEST, 0.5), 2.2, 0.3, 3.7, door], [...spot(...WEST, 0.81), 1.05, 1.3, 4.3, arched],
  ...row(...EAST, 3),
  ...row([11.05, 4.58], [4.96, 4.25], 1), ...row([-5.47, 3.72], [-11.61, 3.39], 1),
], 4);
t.walls(parts[1], [[-99, WALL]], row([4.8, 7.25], [-5.63, 6.7], 3), 4);
for (const p of parts) t.roofs(p, ROOF);

// Ivy climbs the south wall between the second and third window.
{ const f = t.wall(...SOUTH), mid = f.long / 2; t.ivy(f.at, 60, (a, b) => [mid + (a - 0.5) * 2.4 * (1.1 - b * 0.4), 0.6 + b * 5.3], 11); }

// Small roof windows: two on each long side and one on each short side.
const small = { wall: RED, roof: ROOF, frame: RED, glass: RED };
for (const [e, n, face] of [[-4, -5.3, -87], [5, -4.8, -87], [-4.5, 3.0, 93], [4.5, 3.5, 93], [-9.9, -1.8, 183], [9.9, -0.7, 3]]) t.dormer([e, n], face, 0.65, 7.55, 8.25, 1.3, small);

// The turret on the ridge: a flared slate foot, a lantern with red arches, a curved cap and a weathervane.
const mid = [0, -1.35];
t.turned(ROOF, mid, [[1.55, 9.4], [1.55, 11.1], [1.3, 11.45], [1.3, 12.2]], 8, 0.5); t.turned(RED, mid, [[1.3, 12.15], [1.42, 12.25], [1.42, 12.35], [1.15, 12.4]], 8, 0.5);
t.turned(ROOF, mid, [[1.12, 12.35], [1.12, 14.3]], 8, 0.5); t.turned(RED, mid, [[1.12, 14.2], [1.42, 14.45], [1.42, 14.62], [1.2, 14.68]], 8, 0.5);
t.turned(ROOF, mid, [[1.22, 14.66], [1.12, 15.15], [0.88, 15.6], [0.5, 15.95], [0.1, 16.1]], 8, 0.5);
for (let i = 0; i < 8; i++) { const s = t.side(mid, 1.12, 8, i, 0.5); t.window((x, y, d) => s.at(x, y, d + 0.1), 0, 0.46, 12.6, 14.05, { arch: "round", glass: i % 2 ? ROOF : "glass #1f2226", frame: RED, trim: RED, side: RED, bars: [1, 1], wide: 0.09 }); }
t.turned(DARK, mid, [[0.1, 16], [0.05, 16.5], [0.18, 16.65], [0.05, 16.8], [0.03, 17.7], [0.001, 17.72]], 8);
t.flat("metal #5a5d61", (x, y) => [mid[0] + x, mid[1], y], [[0.04, 17.15], [0.8, 17.25], [0.04, 17.45]]); t.flat("metal #5a5d61", (x, y) => [mid[0] - x, mid[1], y], [[-0.55, 17.3], [-0.04, 17.22], [-0.04, 17.38]]);
writeFileSync(process.argv[2] ?? "dillenburg-orangery.glb", glb(t.s));
