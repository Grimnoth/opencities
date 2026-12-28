// Herborn's station from 1907, seen from the square in front: a hall with a curved gable and a clock, a wing on each side, a slate pavilion on the left and a round turret on the right.
// The outline and the heights of the roofs are from Hesse's survey office (LoD2 and its surface model). The survey leaves out the gable, the pavilion's own roof and the turret's dome, so their shapes and all windows of the front are drawn by eye from a photo, which SOURCES.md names. The sides and the platform side are estimated.
// Run with: node site/scripts/art/herborn-station.mjs herborn-station.glb
import { writeFileSync } from "node:fs";
import { survey, LEAD } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3])), { PI, cos, hypot, sin } = Math;
const WALL = "stone #b89e6e", BASE = "stone #857a66", RED = "stone #ad6148", WHITE = "paint #eeebe2", ROOF = "slate #4d5158", SHINGLE = "slate #747980", WOOD = "paint #5b4435", FLAT = "paint #b9bab6", GLASS = "glass #39434c";
// [across, out, up]: across runs along the front from left to right, 0 is the hall's left corner, and out is toward the square. Up is from 207 m above sea.
const L = hypot(0.235, 0.972), u = [0.235 / L, -0.972 / L], o = [u[1], -u[0]], LOW = -6;
const spot = (s, d) => [-12.6 + u[0] * s + o[0] * d, 28 + u[1] * s + o[1] * d], p3 = ([s, d, z]) => [...spot(s, d), z];
const front = (d) => (s, z, q = 0) => [...spot(s, d + q), z];
/** Roof planes, each a flat outline. */
const roof = (m, ...faces) => t.roofs({ roofs: faces.map((f) => f.map(p3)) }, m);
/** A wall from one corner to the next, with its outside on the right. Its top may have more corners, as [along, up]. */
const wall = (a, b, top, bands, windows = []) => { const w = t.wall(spot(...a), spot(...b)); t.facade(w.at, [[0, LOW], [w.long, LOW], ...(typeof top === "number" ? [[w.long, top], [0, top]] : top)], bands, windows); return w; };
const stone = [[-99, BASE], [0.4, WALL]], half = [[-99, BASE], [0.4, WALL], [4.3, WHITE]], win = { frame: WOOD, trim: RED, wide: 0.2, bars: [2, 4] }, small = { frame: "paint #ece9e2", bars: [3, 3] };
const even = (long, every, w, y0, y1, st) => { const n = Math.max(1, Math.round(long / every)); return Array.from({ length: n }, (_, i) => [(long * (i + 0.5)) / n, w, y0, y1, st]); };
const ball = (s, d, z, r = 0.2) => t.turned(RED, spot(s, d), Array.from({ length: 7 }, (_, i) => [r * sin((i / 6) * PI), z + r - r * cos((i / 6) * PI)]), 10);
const chimney = (s, d, w, top) => { const at = front(d); t.block(WHITE, at, s - w / 2, s + w / 2, 9, top, -w, 0, true); t.block("metal #6b6f73", at, s - w / 2 - 0.06, s + w / 2 + 0.06, top, top + 0.12, -w - 0.06, 0.06, true); };
const arch = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], ...Array.from({ length: 13 }, (_, i) => [x + (w / 2) * cos((i / 12) * PI), y1 - w / 2 + (w / 2) * sin((i / 12) * PI)])];

// The hall, with a cut-off gable at each end.
roof(ROOF, [[-0.3, 0.45, 6.65], [8.6, 0.45, 6.65], [8.6, 0, 7.29], [-0.3, 0, 7.29]], [[-0.3, 0, 7.29], [19.7, 0, 7.29], [19.7, -3.78, 12.7], [17.2, -6.8, 17], [2.8, -6.8, 17], [-0.3, -3.78, 12.7]], [[-0.3, -14.05, 6.65], [19.7, -14.05, 6.65], [19.7, -9.82, 12.7], [17.2, -6.8, 17], [2.8, -6.8, 17], [-0.3, -9.82, 12.7]], [[-0.3, -3.78, 12.7], [-0.3, -9.82, 12.7], [2.8, -6.8, 17]], [[19.7, -3.78, 12.7], [19.7, -9.82, 12.7], [17.2, -6.8, 17]]);
const end = [[13.7, 7], [9.8, 12.65], [3.8, 12.65], [0, 7]];
wall([0, -13.7], [0, 0], end, stone); wall([19.4, 0], [19.4, -13.7], end, stone); wall([19, 0], [19.4, 0], 7.2, stone);
{
  const at = front(0), three = [2.05, 3.07, 4.02, 5.77, 6.79, 7.76].map((x, i) => (i % 3 === 1 ? [x, 0.76, 4.7, 6.15] : [x, 0.78, 4.4, 5.75])), big = [2.93, 6.64].map((x) => [x, 2.86, 1.1, 3.95]);
  wall([0, 0], [8.7, 0], 7, stone, [...three.map((w) => [...w, { frame: WOOD, bars: [3, 4], side: RED }]), ...big.map((w) => [...w, { frame: WOOD, bars: [4, 4], arch: true, side: RED, deep: 0.25 }])]);
  t.flat(RED, (x, y) => at(x, y, 0.05), [[1.2, 0.85], [8.4, 0.85], [8.4, 6.05], [7.4, 6.05], [7.4, 6.45], [6.2, 6.45], [6.2, 6.05], [3.65, 6.05], [3.65, 6.45], [2.45, 6.45], [2.45, 6.05], [1.2, 6.05]], [...three.map(([x, w, a, b]) => [[x - w / 2, a], [x + w / 2, a], [x + w / 2, b], [x - w / 2, b]]), ...big.map((w) => arch(...w))]);
  t.block(RED, at, 0, 8.7, 6.7, 6.95, 0, 0.2); t.block(LEAD, at, -0.3, 8.6, 6.55, 6.72, 0.3, 0.55, true);
}
// The gable: its edge goes up in three curves with a ledge and a stone ball at each step.
{
  const C = 13.75, D = 0.25, at = (x, y, q = 0) => front(D)(C + x, y, q);
  const curve = ([x0, y0], [x1, y1]) => Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * (PI / 2); return [x0 + (x1 - x0) * (1 - cos(a)), y0 + (y1 - y0) * sin(a)]; });
  const side = [[5.35, 7.2], [5.05, 7.2], [5.05, 8.75], ...curve([5.05, 8.75], [4.3, 10.4]), [3.8, 10.4], ...curve([3.8, 10.5], [2.95, 12.75]), [2.45, 12.75], ...curve([2.45, 12.85], [1.35, 14.65]), [1.1, 14.95], [0.95, 15.6], [0.62, 16.1], [0, 16.3]];
  const outline = [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])], ring = [[-5.35, LOW], [5.35, LOW], ...outline];
  t.facade(at, ring, stone, [[0, 6.6, 0.5, 7.9, { frame: "paint #4a4f52", side: RED, bars: [10, 12], arch: true, deep: 0.45, trim: RED, wide: 0.7, out: 0.06 }]]);
  // The edge stones, the back and the thickness of the gable.
  outline.forEach((a, i) => {
    const b = outline[i + 1]; if (!b) return; const inward = ([x, y]) => [x * (1 - 0.6 / Math.max(1.2, Math.abs(x))), y - (Math.abs(x) < 1.2 ? 0.55 : 0)], c = inward(b), d = inward(a);
    if (i > 1 && i < outline.length - 3) t.quad(RED, at(...a, 0.05), at(...b, 0.05), at(...c, 0.05), at(...d, 0.05));
    t.quad(RED, at(...b, 0.05), at(...a, 0.05), at(...a, -0.5), at(...b, -0.5));
  });
  t.flat(WALL, (x, y) => at(-x, y, -0.5), [[-5.35, 5], [5.35, 5], ...outline]);
  for (const k of [-1, 1]) { ball(C + k * 4.1, D - 0.2, 10.45); ball(C + k * 2.72, D - 0.2, 12.85); const [a, b] = k < 0 ? [-5.2, -3.9] : [3.9, 5.2]; t.block(RED, at, a, b, 8.6, 8.78, 0, 0.16); }
  ball(C, D - 0.2, 16.3, 0.24); t.block(RED, at, -4.4, 4.4, 10.3, 10.48, 0, 0.14); t.block(RED, at, -3, 3, 12.65, 12.82, 0, 0.14);
  wall([C + 5.35, D], [C + 5.35, -0.3], 7.2, stone); wall([C - 5.35, -0.3], [C - 5.35, D], 7.2, stone);
  // The stone bars of the great window.
  for (const x of [-2.1, -0.75, 0.75, 2.1]) t.block(RED, at, x - 0.12, x + 0.12, 0.5, 4.6 + Math.sqrt(3.3 ** 2 - x * x), -0.42, -0.08);
  // The clock in its frame, under a small lead roof.
  t.block("paint #2f5a49", at, -0.85, 0.85, 10.85, 12.65, 0, 0.2); t.block(RED, at, -1.15, -0.85, 10.6, 12.8, 0, 0.35); t.block(RED, at, 0.85, 1.15, 10.6, 12.8, 0, 0.35); t.block(RED, at, -1.2, 1.2, 10.25, 10.6, 0, 0.4);
  t.quad(LEAD, at(-1.3, 12.8, 0.55), at(1.3, 12.8, 0.55), at(1, 13.5, 0.1), at(-1, 13.5, 0.1)); t.quad(LEAD, at(-1.3, 12.8, 0), at(-1.3, 12.8, 0.55), at(-1, 13.5, 0.1), at(-1, 13.5, 0)); t.quad(LEAD, at(1.3, 12.8, 0.55), at(1.3, 12.8, 0), at(1, 13.5, 0), at(1, 13.5, 0.1));
  t.clock((x, y, q) => at(x, y, q + 0.18), 0, 11.75, 0.78, "paint #f2f0e8", "paint #23262a");
  roof(ROOF, [[C, D - 0.3, 14.4], [C, -6, 14.4], [C - 5, -6, 7.2], [C - 5, D - 0.3, 7.2]], [[C, D - 0.3, 14.4], [C, -6, 14.4], [C + 5, -6, 7.2], [C + 5, D - 0.3, 7.2]]);
}
// The porch, with a curved lead roof and steps.
{
  const [a, b, d] = [11.75, 16.15, 1.7], m = (a + b) / 2, up = (x) => 3.55 + 1.05 * cos(((x - m) / (b - a + 0.7)) * PI), at = front(d), n = 10, xs = Array.from({ length: n + 1 }, (_, i) => a - 0.35 + ((b - a + 0.7) * i) / n);
  t.facade(at, [[a, LOW], [b, LOW], ...xs.slice(1, -1).reverse().map((x) => [x, up(x) - 0.1])], stone, [[m, 3, 0.5, 3.75, { arch: "flat", trim: RED, wide: 0.35, frame: "paint #33373b", bars: [4, 2], deep: 0.5, side: RED }]]);
  wall([a, 0], [a, d], 3.6, stone); wall([b, d], [b, 0], 3.6, stone);
  xs.slice(1).forEach((x, i) => { const w = xs[i]; roof("metal #c3c8c9", [[w, 0.2, up(w)], [w, d + 0.6, up(w)], [x, d + 0.6, up(x)], [x, 0.2, up(x)]]); const f = front(d + 0.6); t.quad("metal #c3c8c9", f(w, up(w) - 0.1), f(x, up(x) - 0.1), f(x, up(x) + 0.12), f(w, up(w) + 0.12)); });
  for (let i = 0; i < 3; i++) t.block("stone #6f6c67", at, a + 0.2, b - 0.2, LOW, 0.45 - i * 0.18, 0, 0.45 * (i + 1));
}
// The lower roof between the hall and the right wing comes far down to the front.
roof(ROOF, [[19.4, 0.45, 4.25], [24.2, 0.45, 4.25], [24.2, -8.7, 14.05], [19.4, -8.7, 14.05]], [[19.4, -14, 6.5], [24.2, -14, 6.5], [24.2, -8.7, 14.05], [19.4, -8.7, 14.05]]);
wall([19.1, 0], [23.9, 0], 4.5, stone, [[2, 2.6, 1.05, 3.6, { ...win, arch: true, bars: [4, 4], wide: 0.35 }]]); t.block(RED, front(0), 19.1, 23.9, 4.05, 4.3, 0, 0.2); t.block(LEAD, front(0), 19.2, 24.2, 4.15, 4.32, 0.3, 0.55, true);
wall([23.9, 0], [23.9, -13.7], [[13.7, 6.8], [8.7, 13.9], [0, 4.6]], stone);
chimney(22.3, -7, 1.2, 16);
// The right wing: stone below, white above, and a slate story with small windows under the eaves.
{
  const slate = [...half, [8.8, SHINGLE]], at = front(-5.1), long = 11.6;
  wall([23.9, -5.1], [34, -5.1], 10.4, slate, [[0.75, 0.9, 6, 8.1, win], [3.25, 1.25, 6, 8.1, win], [0.8, 0.9, 1.7, 4.1, win], [3.35, 1.3, 1.7, 4.1, win], ...[0.45, 1.3, 2.6, 3.45].map((x) => [x, 0.65, 9.3, 10.1, small])]);
  t.block(RED, at, 23.9, 34.1, 8.65, 8.85, 0, 0.16); t.block(RED, at, 23.9, 28.8, 4.15, 4.42, 0, 0.06); t.block(WALL, at, 33.45, 34, 4.3, 8.65, 0, 0.05); t.block(LEAD, at, 23.9, 34.3, 10.2, 10.38, 0.2, 0.45, true);
  wall([34, -5.1], [34, -16.7], 10.4, slate, even(long, 2.6, 1.1, 6, 8, win));
  wall([34, -16.7], [23.9, -16.7], [[10.1, 10.4], [5.05, 14], [0, 10.4]], [...half], [...even(10.1, 2.5, 1.2, 1.5, 3.8, win), ...even(10.1, 2.5, 1.1, 6, 8, win)]); wall([23.9, -16.7], [23.9, -8.7], 10.4, half);
  roof(ROOF, [[23.6, -4.7, 10.3], [34.35, -4.7, 10.3], [31.6, -8.6, 14.1], [23.6, -8.6, 14.1]], [[34.35, -4.7, 10.3], [34.35, -12.5, 10.3], [31.6, -8.6, 14.1]], [[23.6, -12.5, 10.3], [34.35, -12.5, 10.3], [31.6, -8.6, 14.1], [23.6, -8.6, 14.1]], [[28.95, -8.6, 14.1], [28.95, -17, 14.1], [34.35, -17, 10.3], [34.35, -12.5, 10.3]], [[28.95, -8.6, 14.1], [28.95, -17, 14.1], [23.55, -17, 10.3], [23.55, -12.5, 10.3]]);
}
// The round turret, with an eight-sided slate story and a dome.
{
  const c = spot(30.7, -5.2), r = 1.75, face = (Math.atan2(o[1], o[0]) * 180) / PI, turn = face / 45 - 0.5, slim = { trim: RED, frame: WOOD, bars: [2, 4] };
  t.turned(BASE, c, [[r + 0.06, LOW], [r + 0.06, 0.6], [r, 0.6]]); t.turned(WALL, c, [[r, 0.6], [r, 4.3]]); t.turned(WHITE, c, [[r, 4.3], [r, 6.9]]);
  t.port(c, r, face + 30, 0.95, -0.1, 2.3, { trim: RED, glass: "paint #8b9c93", frame: "paint #74857c", bars: [2, 1] }); t.port(c, r, face + 12, 0.55, 3.4, 5.1, slim); t.port(c, r, face + 38, 0.55, 3.9, 5.7, slim);
  t.turned(SHINGLE, c, [[r, 6.8], [2.12, 7], [2.12, 9.8]], 8, turn); t.turned(RED, c, [[2.12, 9.7], [2.3, 9.8], [2.3, 9.98], [2.1, 10]], 8, turn);
  t.turned(ROOF, c, [[2.35, 9.98], [2.12, 10.4], [2.1, 11.1], [1.75, 11.8], [1, 12.3], [0.4, 12.75], [0.1, 13.2]], 8, turn); t.turned("metal #a9aeb0", c, [[0.1, 13.1], [0.05, 13.6], [0.18, 13.75], [0.18, 13.9], [0.04, 14.05], [0.001, 14.8]], 8);
  for (const i of [-1, 0, 1, 2]) { const w = t.side(c, 2.12, 8, i, turn); t.block(SHINGLE, w.at, -0.42, 0.42, 7.85, 9.35, -0.1, 0.05); t.window((x, y, d = 0) => w.at(x, y, d + 0.2), 0, 0.65, 8, 9.2, small); }
}
// The left wing: a terrace in front of the upper floor, and a dormer in the roof.
wall([-8, -2.7], [0, -2.7], 4.35, stone, [[2.55, 1.2, 1.4, 3.7, win], [5.3, 1.2, 1.4, 3.7, win]]); t.block(RED, front(-2.7), -7.9, 0, 3.85, 4.1, 0, 0.06); t.flat("paint #a9a69c", (x, y) => [...spot(x, y), 4.35], [[0, -2.55], [0, -4], [-6.7, -4], [-7.9, -2.8], [-7.9, -2.55]]);
wall([-6.8, -3.9], [0, -3.9], 7.1, [[-99, WHITE]], [[2.1, 1.05, 4.4, 6.9, win], [4.8, 1.05, 4.4, 6.9, win]]);
{ const at = front(-2.75), bar = (a, b, c, d, w) => t.block("metal #55595c", at, a, b, c, d, -0.03, 0.03, true); for (const z of [4.55, 4.95, 5.35]) bar(-7.7, 0, z, z + 0.05); for (let i = 0; i < 7; i++) bar(-7.7 + i * 1.25, -7.63 + i * 1.25, 4.35, 5.4); }
roof(ROOF, [[-11.7, -3.5, 6.9], [0, -3.5, 6.9], [0, -8.8, 14.6], [-9.2, -8.8, 14.6], [-11.7, -6.75, 11.62]], [[-11.7, -14.1, 6.9], [0, -14.1, 6.9], [0, -8.8, 14.6], [-9.2, -8.8, 14.6], [-11.7, -10.85, 11.62]], [[-11.7, -6.75, 11.62], [-11.7, -10.85, 11.62], [-9.2, -8.8, 14.6]], [[-5.5, -8.8, 14.6], [-5.5, -17.1, 14.6], [-11.7, -17.1, 6.9], [-11.7, -14.1, 6.9]], [[-5.5, -8.8, 14.6], [-5.5, -17.1, 14.6], [0.7, -17.1, 6.9], [0.7, -14.1, 6.9]]);
wall([-11.4, -16.8], [-11.4, -8], [[8.8, 11.6], [5.95, 11.6], [2.7, 6.9], [0, 6.9]], half, [...even(8.8, 2.9, 1.1, 1.5, 3.7, win), ...even(8.8, 2.9, 1.1, 4.7, 6.4, win)]);
wall([-11.15, -8.1], [-11.15, -3.5], [[4.6, 6.9], [1.35, 11.6], [0, 11.6]], [[-99, SHINGLE]]);
wall([0.4, -16.8], [-11.4, -16.8], [[11.8, 7.1], [5.9, 14.45], [0, 7.1]], half, [...even(11.8, 2.4, 1.2, 1.5, 3.8, win), ...even(11.8, 2.4, 1.1, 4.7, 6.6, win)]);
t.dormer(spot(-4.2, -4.3), (Math.atan2(o[1], o[0]) * 180) / PI, 1.3, 8, 9.3, 2, { wall: ROOF, roof: ROOF, ...small }); chimney(-4.3, -7, 0.9, 16);
// The pavilion on the left corner, with a slate story and a pointed roof.
{
  const ring = [[-11.4, -8], [-11.4, -3.6], [-10.8, -2.6], [-8.1, -2.6], [-6.5, -4.2], [-6.5, -8]], bands = [[-99, BASE], [0.4, WALL], [7.6, SHINGLE]], tip = [-8.7, -5.3, 13.6], back = [-8.7, -9, 14.4], out = [[-11.8, -8], [-11.8, -3.4], [-11, -2.2], [-7.9, -2.2], [-6.1, -4], [-6.1, -8]].map((q) => [...q, 9.5]);
  const windows = [[[2.2, 1.1, 4.6, 7.15, win], [2.2, 1.1, 1.5, 3.7, win]], [], [[1.35, 1.35, 4.6, 7.15, { ...win, bars: [2, 3] }], [2.05, 1, 0.6, 2.9, { ...win, arch: true, glass: "paint #8a4f2a", bars: [1, 1] }], ...[0.55, 1.35, 2.15].map((x) => [x, 0.6, 8.4, 9.2, small])], [], []];
  windows.forEach((w, i) => { const f = wall(ring[i], ring[i + 1], 9.6, bands, w); t.block(RED, f.at, 0, f.long, 7.45, 7.65, 0, 0.14); });
  // White plaster with the stone corners left free.
  const at = front(-2.6), white = (a, b, c, d) => t.flat(WHITE, (x, y) => at(x, y, 0.03), [[a, c], [b, c], [b, d], [a, d]]);
  white(-10.45, -10.35, 4.4, 7.4); white(-8.55, -8.4, 4.4, 7.4); white(-10.5, -8.4, 3.3, 4.3);
  roof(ROOF, [out[0], out[1], tip, back], [out[1], out[2], tip], [out[2], out[3], tip], [out[3], out[4], tip], [out[4], out[5], back, tip]);
  t.turned(LEAD, spot(tip[0], tip[1]), [[0.12, 13.5], [0.05, 13.9], [0.15, 14.1], [0.001, 14.6]], 8);
  for (let i = 0; i < 4; i++) t.block("stone #8d8778", at, -9.95, -8.75, LOW, 0.5 - i * 0.16, 0, 0.3 * (i + 1));
}
// The flat parts: the covered strip along the platform, and a low white building on the right.
wall([24, -16.7], [0.2, -16.7], 6.1, stone, even(23.8, 3, 1.7, 0.6, 3.6, { ...win, bars: [3, 4] })); roof(FLAT, [[0, -13.4, 6.1], [24, -13.4, 6.1], [24, -17, 6.1], [0, -17, 6.1]]);
wall([33.8, -11], [41.4, -11], 5.1, [[-99, WALL], [1.2, WHITE]]); wall([41.4, -11], [41.4, -17.8], 5.1, [[-99, WALL], [1.2, WHITE]]); wall([41.4, -17.8], [33.5, -17.8], 5.1, [[-99, WALL], [1.2, WHITE]]); wall([33.5, -17.8], [33.5, -16.6], 5.1, [[-99, WALL], [1.2, WHITE]]);
roof(FLAT, [[33.5, -10.9, 5.1], [41.5, -10.9, 5.1], [41.5, -17.9, 5.1], [33.5, -17.9, 5.1]]);
writeFileSync(process.argv[2] ?? "herborn-station.glb", glb(t.s));
