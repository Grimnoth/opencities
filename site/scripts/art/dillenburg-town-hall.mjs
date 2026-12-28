// Dillenburg's old town hall: two plastered floors with red sandstone frames, a floor of red timber framing and a slate roof with a small clock-less turret.
// Its walls, roof and heights are from Hesse's survey office (LoD2). The windows, doors, timbering, gable and turret are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-town-hall.mjs dillenburg-town-hall.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, SLATE, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).rathaus, t = survey(Number(process.argv[3] ?? 0)), { PI, round, max } = Math;
const WALL = "paint #ebe4d6", SAND = "stone #b97c62", RED = "paint #8b2a22", FRAME = "paint #f2efe8", FOOT = "stone #8a807a", DOOR = "paint #d8d3c6";
const stone = { trim: SAND, wide: 0.14, bars: [2, 3], frame: FRAME }, timber = { trim: RED, wide: 0.08, bars: [2, 3], frame: FRAME, side: RED };
const EAVES = 12.5, BEAM = 8.3;
const main = parts[0];
/** The three outer walls of the main house, each from its left end to its right, and how many windows stand side by side. */
const WALLS = [{ ends: [[-7.74, 2.42], [0.88, -8.3]], n: 5, door: 2 }, { ends: [[0.88, -8.3], [7.74, -3.66]], n: 3, arch: 1 }, { ends: [[-0.99, 7.29], [-7.74, 2.42]], n: 3 }];
for (const { ends: [a, b], n, door, arch } of WALLS) {
  const f = t.wall(a, b), L = f.long, at = (i) => (L * (i + 0.5)) / n, windows = [];
  for (let i = 0; i < n; i++) {
    if (i === door) windows.push([at(i), 1.3, 0.2, 3.7, { arch: "round", trim: SAND, wide: 0.32, glass: DOOR, frame: "wood #9a948a", bars: [2, 3], deep: 0.25 }]);
    else if (i === arch) windows.push([at(i), 2.4, 0.2, 3.9, { arch: "round", trim: SAND, wide: 0.34, bars: [4, 3], frame: FRAME, deep: 0.35 }]);
    else windows.push([at(i), 0.95, 1.3, 3.1, stone]);
    windows.push([at(i), 0.95, 5.3, 7.2, stone], [at(i), 0.85, 9.4, 11.4, timber]);
  }
  t.facade(f.at, [[0, -4], [L, -4], [L, EAVES], [0, EAVES]], [[-99, FOOT], [0.6, WALL]], windows);
  // The timber floor: rails, posts beside every window, and crossed braces between them.
  const beams = [[0, BEAM, L, BEAM], [0, 9.3, L, 9.3], [0, EAVES - 0.15, L, EAVES - 0.15], [0.1, BEAM, 0.1, EAVES], [L - 0.1, BEAM, L - 0.1, EAVES]];
  for (let i = 0; i < n; i++) {
    const x = at(i), l = (L * i) / n, r = (L * (i + 1)) / n;
    for (const k of [-0.55, 0.55]) beams.push([x + k, BEAM, x + k, EAVES]);
    beams.push([l, BEAM, l, EAVES], [l, 10.4, x - 0.55, 10.4], [x + 0.55, 10.4, r, 10.4], [l + 0.05, BEAM + 0.05, x - 0.6, 10.4], [x - 0.6, BEAM + 0.05, l + 0.05, 9.3], [r - 0.05, BEAM + 0.05, x + 0.6, 10.4], [x + 0.6, BEAM + 0.05, r - 0.05, 9.3]);
    for (const k of [-0.28, 0.28]) beams.push([x + k, BEAM, x + k * 0.2, 9.3]);
  }
  t.beams(RED, f.at, beams, 0.17, 0.035);
  t.block(RED, f.at, -0.12, L + 0.12, BEAM - 0.25, BEAM + 0.05, 0, 0.16); t.block(RED, f.at, -0.2, L + 0.2, EAVES - 0.2, EAVES + 0.05, 0, 0.3);
}
t.roofs(main, SLATE);
// The gable above the short side that faces southeast.
{
  const f = t.wall(...WALLS[1].ends), x = f.long / 2, at = (p, q, o = 0) => f.at(p, q, o - 0.25);
  t.gabled(at, x, 3.2, EAVES, 15.3, 17, 3.6, [[x - x - 0.55, 0.75, 13.1, 14.8, timber], [0.55, 0.75, 13.1, 14.8, timber]], { wall: WALL, roof: SLATE, over: 0.3 });
  t.beams(RED, at, [[x - 1.55, EAVES + 0.1, x + 1.55, EAVES + 0.1], [x - 1.55, 15.15, x + 1.55, 15.15], [x - 1.5, EAVES, x - 1.5, 15.2], [x, EAVES, x, 15.2], [x + 1.5, EAVES, x + 1.5, 15.2], [x - 1.5, 15.2, x, 16.9], [x + 1.5, 15.2, x, 16.9]], 0.16, 0.03);
}
// The turret on the ridge: a square foot, an eight-sided slate shaft with red windows and a curved cap with a weathervane.
const mid = [-0.4, -0.4];
t.turned(SLATE, mid, [[1.75, 15.6], [1.75, 18.6]], 4, 0.5 + 38 / 90); t.turned(RED, mid, [[1.75, 18.4], [2.05, 18.7], [2.05, 18.85]], 4, 0.5 + 38 / 90); t.turned(SLATE, mid, [[2.05, 18.8], [1.2, 19.6]], 8, 0.5);
t.turned(SLATE, mid, [[1.15, 19.5], [1.15, 22.6]], 8, 0.5); t.turned(RED, mid, [[1.15, 22.4], [1.42, 22.7], [1.42, 22.85]], 8, 0.5); t.turned(SLATE, mid, [[1.45, 22.8], [1.05, 23.5], [0.95, 24], [0.55, 24.6], [0.12, 24.9]], 8, 0.5);
t.turned(DARK, mid, [[0.1, 24.8], [0.06, 25.5], [0.24, 25.75], [0.06, 26], [0.03, 27.4], [0.001, 27.42]], 8);
t.flat("metal #5a5d61", (x, y) => [mid[0] + x, mid[1], y], [[0.04, 26.7], [0.75, 26.85], [0.04, 27.05]]); t.flat("metal #5a5d61", (x, y) => [mid[0] - x, mid[1], y], [[-0.75, 26.85], [-0.04, 26.7], [-0.04, 27.05]]);
for (let i = 0; i < 8; i += 2) { const s = t.side(mid, 1.15, 8, i, 0.5); t.window((x, y, d) => s.at(x, y, d + 0.1), 0, 0.5, 20.8, 22, { arch: "round", glass: RED, frame: RED, trim: RED, bars: [1, 1], wide: 0.06 }); }
// The small buildings behind it.
for (const p of parts.slice(1)) { t.walls(p, [[-99, WALL]], [], 4, { every: 2.6, wide: 0.8, style: stone, levels: [[1.3, 3], [5.3, 7.1], [9.3, 11]] }); t.roofs(p, SLATE); }
writeFileSync(process.argv[2] ?? "dillenburg-town-hall.glb", glb(t.s));
