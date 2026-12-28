// The Bismarcktempel above Dillenburg: an open octagonal pavilion of grey-blue iron on a stone plinth, with reddish relief panels, a dome, a little lantern and a white pennant.
// All of it is drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sizes and the way it faces are estimated.
// Run with: node site/scripts/art/dillenburg-bismarck.mjs dillenburg-bismarck.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3] ?? 0)), { PI, cos, sin, sqrt } = Math;
const IRON = "metal #4a5266", DARK = "metal #3a4052", RELIEF = "paint #b06f6a", CEILING = "paint #d8cfae", STONE = "stone #8d8473", BRICK = "stone #8a5a47", WHITE = "paint #f2f2ee";
const C = [0, 0], R = 2.25, TURN = 0.5;
const ring = (m, steps) => t.turned(m, C, steps, 8, TURN);

// The stone plinth, which reaches down into the slope, and the floor.
ring(STONE, [[2.55, -4], [2.4, 1], [0.001, 1]]);
ring(BRICK, [[2.46, 0.82], [2.46, 1.02], [2.3, 1.05]]);

for (let i = 0; i < 8; i++) {
  const { at, half } = t.side(C, R, 8, i, TURN), h = half;
  // The parapet with its relief panel. The side toward the hill is the way in.
  if (i !== 0) {
    t.block(IRON, at, -h, h, 1, 2.15, -0.16, 0);
    t.block(DARK, at, -h, h, 2.15, 2.28, -0.2, 0.06);
    t.block(RELIEF, at, -h + 0.2, h - 0.2, 1.28, 1.92, 0, 0.03);
    for (let k = 0; k < 9; k++) t.block("paint #8d4f4d", at, -h + 0.3 + k * 0.15, -h + 0.39 + k * 0.15, 1.4 + (k % 3) * 0.08, 1.7 + (k % 2) * 0.12, 0.03, 0.05);
  }
  // An arch between each pair of columns, the frieze above it and the cornice.
  const arch = Array.from({ length: 10 }, (_, k) => { const a = PI - (k / 9) * PI; return [(h - 0.09) * cos(a), 4.25 + 0.8 * sin(a)]; });
  t.beams(IRON, at, arch.slice(1).map((p, k) => [...arch[k], ...p]), 0.1, -0.05);
  t.block(IRON, at, -h, h, 5.08, 5.6, -0.14, 0);
  t.block(RELIEF, at, -h + 0.18, h - 0.18, 5.24, 5.44, 0, 0.03);
  t.block(DARK, at, -h - 0.06, h + 0.06, 5.6, 5.82, -0.2, 0.16);
  // A slender column at each corner.
  const a = ((i + TURN) / 8) * 2 * PI, p = [(R - 0.06) * cos(a), (R - 0.06) * sin(a)];
  t.turned(DARK, p, [[0.17, 1], [0.17, 2.3], [0.12, 2.45], [0.09, 2.6], [0.075, 4.15], [0.13, 4.25], [0.13, 4.35], [0.075, 4.45], [0.09, 5.1]], 8);
}
// The dome with its pale ceiling inside.
ring(IRON, [[2.3, 5.8], [2.1, 6.15], [1.6, 6.5], [0.9, 6.78], [0.55, 6.85]]);
ring(CEILING, [[0.001, 6.45], [1.2, 6.2], [1.85, 5.75], [2.12, 5.15]]);
// The lantern, the pole and the pennant.
ring(DARK, [[0.75, 6.8], [0.75, 7], [0.55, 7.05]]);
ring("paint #8a2f2a", [[0.42, 7.05], [0.42, 7.75]]);
for (let i = 0; i < 8; i++) { const a = ((i + TURN) / 8) * 2 * PI; t.turned(IRON, [0.55 * cos(a), 0.55 * sin(a)], [[0.05, 7], [0.05, 7.8]], 6); }
ring(DARK, [[0.001, 7.75], [0.72, 7.75], [0.7, 7.9], [0.45, 8.15], [0.08, 8.3], [0.001, 8.3]]);
t.turned("metal #c9ccd1", C, [[0.05, 8.25], [0.035, 10.9], [0.001, 10.95]], 8);
// The pennant flies toward the southeast, with a notched end. Both faces are drawn.
const flag = (x, y, o = 0) => [x * 0.707 + o * 0.707, -x * 0.707 + o * 0.707, y];
for (const o of [-0.015, 0.015]) { const f = (x, y) => flag(x, y, o); t.flat(WHITE, f, [[0.03, 9.75], [1.15, 10.7], [0.03, 10.3]]); t.flat(WHITE, f, [[0.03, 10.3], [1.15, 11.35], [0.03, 10.8]]); t.flat(WHITE, f, [[0.03, 9.75], [0.03, 10.3], [1.15, 10.7]]); t.flat(WHITE, f, [[0.03, 10.3], [0.03, 10.8], [1.15, 11.35]]); }
writeFileSync(process.argv[2] ?? "dillenburg-bismarck.glb", glb(t.s));
