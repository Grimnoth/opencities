// Villa Grün on Dillenburg's castle hill: brown walls under a slate roof, a garden front with a pediment on two tall columns, banded stone strips, green shutters and ivy.
// Its walls, roof and heights are from Hesse's survey office (LoD2). The garden front's windows, columns, pediment, roof windows, chimneys, steps and ivy are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-villa.mjs dillenburg-villa.glb
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).villa, t = survey(Number(process.argv[3] ?? 0)), { PI, abs, atan2, cos, sin } = Math;
const WALL = "stone #7f6c53", FOOT = "stone #6f665a", PALE = "stone #cbc4b2", BAND = "stone #9d9584", ROOF = "slate #6c6964", FRAME = "paint #f0ede6", GREEN = "paint #24523c", BRICK = "paint #9a4a38", BLIND = "paint #dedbd2";
const style = { trim: PALE, wide: 0.1, bars: [2, 3], frame: FRAME };

// The garden front faces south-southeast, from its west end to its east end.
const A = [-7.75, -16.87], B = [14.73, -5.71], f = t.wall(A, B), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + 0.22);
const onFront = (w) => w.every(([e, n]) => abs((e - A[0]) * f.u[1] - (n - A[1]) * f.u[0]) < 0.7);
for (const p of parts) t.walls({ walls: p.walls.filter((w) => !onFront(w)) }, [[-99, FOOT], [1, WALL]], [], 4, { every: 2.8, wide: 1.1, style, levels: [[1.6, 4.4], [6, 8.3]] });
for (const p of parts) t.roofs(p, ROOF);

const wings = [1.9, 4.2, 6.4, 18.7, 21, 23.3], middle = [9.7, L / 2, 15.4];
t.facade(at, [[0, -4], [L, -4], [L, 9.3], [0, 9.3]], [[-99, FOOT], [0.7, WALL]], [
  ...wings.flatMap((x) => [[x, 1.2, 1.5, 4.5, style], [x, 1.2, 6.1, 8.5, style]]),
  ...middle.flatMap((x, i) => [[x, 1.2, i === 1 ? 0.75 : 1.5, 4.5, style], [x, 1.2, 6.1, 8.5, style]]),
]);
// Blinds half down on the ground floor, and shutters beside the wings' upper windows.
for (const x of [...wings, ...middle]) t.block(BLIND, at, x - 0.6, x + 0.6, 3.6, 4.5, -0.1, 0.02);
for (const x of wings) for (const k of [-1, 1]) { const c = x + k * 0.9; t.block(GREEN, at, c - 0.24, c + 0.24, 6.1, 8.5, 0, 0.07, true); for (let y = 6.35; y < 8.4; y += 0.25) t.block("paint #1b3f2e", at, c - 0.19, c + 0.19, y, y + 0.06, 0.07, 0.09); }
// Banded stone strips beside the middle and at the corners, the cornice and the columns.
for (const x of [0.4, 8.15, 16.95, L - 0.4]) for (let i = 0; i < 17; i++) t.block(i % 2 ? BAND : PALE, at, x - (i % 2 ? 0.36 : 0.46), x + (i % 2 ? 0.36 : 0.46), 0.5 + i * 0.51, 1.01 + i * 0.51, 0, i % 2 ? 0.12 : 0.17);
t.block(PALE, at, -0.15, L + 0.15, 9, 9.35, 0, 0.35);
for (const x of [11.1, 14]) {
  const c = at(x, 0, 0.55), mid = [c[0], c[1]];
  t.turned(PALE, mid, [[0.55, 0.6], [0.55, 0.95], [0.42, 1.05], [0.36, 8.55], [0.46, 8.7]], 16);
  t.block(PALE, at, x - 0.58, x + 0.58, 8.7, 9, 0, 1.05, true);
  for (const k of [-1, 1]) t.block(BAND, at, x + k * 0.5 - 0.14, x + k * 0.5 + 0.14, 8.45, 8.72, 0.3, 1.02, true);
}
// The pediment with its oval window.
{
  const top = (x, y, o = 0) => at(x, y, o + 0.55);
  t.gabled(top, L / 2, 10.4, 9.35, 9.55, 13.4, 3.5, [], { wall: WALL, roof: ROOF, over: 0.3 });
  t.beams(PALE, top, [[L / 2 - 5.2, 9.55, L / 2, 13.4], [L / 2, 13.4, L / 2 + 5.2, 9.55], [L / 2 - 5.2, 9.45, L / 2 + 5.2, 9.45]], 0.28, 0.08);
  const oval = (a, b) => Array.from({ length: 24 }, (_, i) => [L / 2 + a * cos((i / 24) * 2 * PI), 10.85 + b * sin((i / 24) * 2 * PI)]);
  t.flat(PALE, (a, b) => top(a, b, 0.05), oval(0.95, 0.68)); t.flat("glass #39434c", (a, b) => top(a, b, 0.07), oval(0.74, 0.48));
  t.beams(FRAME, top, [[L / 2 - 0.74, 10.85, L / 2 + 0.74, 10.85], [L / 2 - 0.24, 10.4, L / 2 - 0.24, 11.3], [L / 2 + 0.24, 10.4, L / 2 + 0.24, 11.3]], 0.05, 0.09);
}
// Roof windows, chimneys and the steps down to the garden.
const face = (atan2(-f.u[0], f.u[1]) * 180) / PI;
for (const x of [3.35, 6.5, 18.6, 21.75]) { const p = at(x, 0, -0.8); t.dormer([p[0], p[1]], face, 1.15, 9.75, 11.15, 1.8, { wall: ROOF, roof: ROOF, frame: FRAME }); }
for (const x of [8.4, 20.3]) { const p = at(x, 0, -6); t.turned(BRICK, [p[0], p[1]], [[0.55, 13.5], [0.55, 17.2], [0.66, 17.2], [0.66, 17.4], [0.001, 17.4]], 4, 0.5 + (face + 90) / 90); }
for (let i = 0; i < 4; i++) t.block("stone #a9a39a", at, 10.6, 14.5, -0.2 + i * 0.22, 0.02 + i * 0.22, 0, 3 - i * 0.55);
// Ivy over the ground floor of the wings and up the banded strips.
for (const [x0, x1] of [[0.7, 7.6], [17.5, L - 0.7]]) t.ivy(at, 45, (a, b) => [x0 + a * (x1 - x0), 4.9 + b * 0.8], 31 + Math.round(x0));
for (const x of [0.9, 3.05, 5.3, 7.4, 17.7, 19.85, 22.15, 24.2]) t.ivy(at, 9, (a, b) => [x + (a - 0.5) * 0.35, 1 + b * 3.6], 7 + Math.round(x * 10));
writeFileSync(process.argv[2] ?? "dillenburg-villa.glb", glb(t.s));
