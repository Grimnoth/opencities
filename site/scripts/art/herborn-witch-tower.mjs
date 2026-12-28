// The Hexenturm, a round tower at the southeast edge of Herborn's old town: rough stone below, and on top a wider room with ten slate sides, white windows and a pointed roof.
// Its place, its width and the height of its roof are from Hesse's survey office (LoD2 and its surface model). The slate room, windows, openings and the stub of the old wall are drawn by eye from a photo, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/herborn-witch-tower.mjs herborn-witch-tower.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3])), { PI, cos, sin } = Math, O = [0, 0], LOW = -4;
const WALL = "stone #83745d", LOWER = "stone #857354", SHINGLE = "slate #6c737c", ROOF = "slate #66676a", WOOD = "paint #3f3029", HOLE = "paint #26241f", WHITE = "paint #f0f0ec", IRON = "metal #55595d", LEAD = "metal #8a9093";
/** The side that the photo shows, in degrees: 0 is east and 90 north. */
const SEEN = -5, R = 2.75, SIDES = 10, turn = SEEN / 36 - 0.5, wide = (r) => r / cos(PI / SIDES);
/** A place on the round wall, `a` degrees around: across, up and out. */
const on = (a, r = R) => { const g = (a * PI) / 180, out = [cos(g), sin(g)]; return (x, y, d = 0) => [out[0] * (r + d) - out[1] * x, out[1] * (r + d) + out[0] * x, y]; };

t.turned(LOWER, O, [[R + 0.04, LOW], [R, 7]], 32); t.turned(WALL, O, [[R, 7], [R, 13.2]], 32);
// The slate room: a skirt that leans out at its foot, straight walls and a window in every side.
t.turned(WOOD, O, [[R - 0.05, 12.75], [wide(3.13), 12.98]], SIDES, turn); t.turned(SHINGLE, O, [[wide(3.16), 12.98], [wide(2.98), 13.65], [wide(2.94), 15.5]], SIDES, turn);
for (let i = 0; i < SIDES; i++) {
  const w = t.side(O, wide(2.96), SIDES, i, turn), beam = on(((i + turn) * 360) / SIDES);
  t.block("paint #4b5056", w.at, -0.5, 0.5, 13.74, 13.82, -0.05, 0.12); t.window((x, y, d = 0) => w.at(x, y, d + 0.12), 0, 0.74, 13.86, 15.04, { frame: WHITE, trim: WHITE, wide: 0.07, out: -0.03, side: WHITE, bars: [3, 4], deep: 0.09 });
  t.block(WOOD, beam, -0.1, 0.1, 12.55, 12.8, -0.1, 0.42, true);
}
t.turned(WOOD, O, [[wide(2.9), 15.35], [3.42, 15.3], [3.5, 15.42]], SIDES, turn); t.turned(ROOF, O, [[3.52, 15.4], [0.12, 20.95]], SIDES, turn);
// The rail that keeps snow on the roof.
t.turned(IRON, O, [[3.4, 15.86], [3.4, 15.91]], SIDES, turn); for (let i = 0; i < 40; i++) t.block(IRON, on(((i / 4 + turn) * 360) / SIDES, i % 4 ? 3.24 : 3.38), -0.015, 0.015, 15.5, 15.9, -0.03, 0);
t.turned(LEAD, O, [[0.17, 20.8], [0.07, 21.65], [0.15, 21.68], [0.22, 21.85], [0.15, 22.02], [0.03, 22.06], [0.025, 23.1], [0.001, 23.12]], 10);
for (const k of [1, -1]) t.flat("metal #3a3432", (x, y) => { const [e, n] = on(SEEN + 90, 0)(0, 0, k * x); return [e, n, y]; }, k > 0 ? [[0.02, 22.4], [0.26, 22.4], [0.26, 22.62], [0.02, 22.62]] : [[-0.26, 22.4], [-0.02, 22.4], [-0.02, 22.62], [-0.26, 22.62]]);
// Small openings in the stone.
for (const [a, y, h] of [[SEEN + 42, 10.7, 0.5], [SEEN - 26, 6.1, 0.55], [SEEN + 165, 10.2, 0.5], [SEEN - 120, 9, 0.5]]) t.block(HOLE, on(a), -0.12, 0.12, y, y + h, -0.15, 0.03);
// What is left of the town wall.
{ const at = on(SEEN + 88), m = "stone #766b5b"; t.block(m, at, -0.35, 0.35, LOW, 5.4, -0.4, 0.45); t.block(m, at, -0.35, 0.35, LOW, 4.1, 0.4, 1.7); }
writeFileSync(process.argv[2] ?? "herborn-witch-tower.glb", glb(t.s));
