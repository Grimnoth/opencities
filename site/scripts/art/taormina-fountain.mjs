// Draws the Quattro Fontane on Piazza Duomo in Taormina: round steps, four small columns with sea horses, and three bowls one above the other under the town's centaur.
//   node site/scripts/art/taormina-fountain.mjs .cache/taormina/fountain.glb
// Positions are meters east and north of the middle of OpenStreetMap's way 552706846, 37.851036, 15.282607, and heights are above the square. The radius of 4.25 m is that outline's.
// Every height and the figures are estimated from three openly licensed photos.
import { stones } from "./taormina-stone.mjs";

const { PI, cos, sin } = Math, k = stones(5), { s } = k, STEP = "stone #aba596", BLOCK = "ashlar #bdb6a5", CARVED = "stone #cfcabd", WATER = "glass #6f8d8c";
const ring = (r, n = 8, from = 0.5) => Array.from({ length: n }, (_, i) => [r * cos(((i + from) / n) * 2 * PI), r * sin(((i + from) / n) * 2 * PI)]);
/** A creature in a few round shapes: a body on its haunches, a neck and a head. */
const horse = ([e, n], y, a, h = 0.75) => { const d = [cos(a), sin(a)], p = (x, up) => k.at(e + d[0] * x * h, n + d[1] * x * h, y + up * h); s.bar(CARVED, p(-0.42, 0.22), p(0.3, 0.3), 0.36 * h, 0.42 * h); s.bar(CARVED, p(0.22, 0.3), p(0.36, 0.88), 0.24 * h, 0.28 * h); s.bar(CARVED, p(0.3, 0.86), p(0.68, 0.72), 0.18 * h, 0.2 * h); s.bar(CARVED, p(0.3, 0.05), p(0.62, 0.12), 0.2 * h); s.bar(CARVED, p(-0.4, 0.25), p(-0.62, 0.62), 0.2 * h); s.bar(CARVED, p(-0.62, 0.6), p(-0.36, 0.78), 0.14 * h); };

// Four round steps with a wide platform. The lowest reaches into the ground, because the square slopes.
for (const [r, y0, y1] of [[4.25, -2.5, 0.4], [3.88, 0.3, 0.75], [3.5, 0.7, 1.1], [3.1, 1.05, 1.45]]) { k.prism(BLOCK, ring(r, 32), y0, y1, STEP); }
// Four small columns stand at the edge, each with a sea horse on top and a bowl on the outer side.
for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * PI, c = [4.25 * cos(a), 4.25 * sin(a)], o = [4.6 * cos(a), 4.6 * sin(a)]; k.turned(CARVED, c, [[-2, 0.36], [0.15, 0.36], [0.2, 0.24], [1.5, 0.22], [1.6, 0.33], [1.75, 0.33]], 14); horse(c, 1.75, a); k.turned(CARVED, o, [[-2, 0.25], [0.1, 0.25], [0.15, 0.15], [0.7, 0.15], [0.85, 0.36], [1.12, 0.36]], 14); k.lid(WATER, ring(0.29, 14).map(([e, n]) => [e + o[0], n + o[1]]), 1.13); }
// The middle: a block, a pillar with four crouching figures, and the great eight-sided bowl.
k.prism(STEP, ring(0.98), 1.4, 1.72, STEP); k.prism(CARVED, ring(0.8), 1.7, 2.1, CARVED); k.turned(CARVED, [0, 0], [[2.1, 0.26], [3.4, 0.26]], 10);
for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI, c = [0.48 * cos(a), 0.48 * sin(a)]; k.turned(CARVED, c, [[2.1, 0.2], [2.35, 0.24], [2.6, 0.16], [2.95, 0.2], [3.05, 0.09], [3.12, 0.13], [3.28, 0.12], [3.4, 0.05]], 9); for (const j of [-0.4, 0.4]) s.bar(CARVED, k.at(...c, 2.92), k.at(0.62 * cos(a + j), 0.62 * sin(a + j), 3.38), 0.1); }
k.turned(CARVED, [0, 0], [[3.36, 0.5], [3.55, 0.95], [3.72, 1.22], [3.8, 1.22], [3.88, 1.32], [4.02, 1.32]], 8, 0.5); k.lid(WATER, ring(1.18), 4.035);
for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * PI; horse([0.98 * cos(a), 0.98 * sin(a)], 4.02, a, 0.42); }
// Children hold up the second bowl. A vase, a crown of leaves and the centaur stand above it.
k.turned(CARVED, [0, 0], [[4.02, 0.4], [4.2, 0.3], [4.9, 0.2], [5, 0.3]], 12); for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI, c = [0.3 * cos(a), 0.3 * sin(a)]; k.turned(CARVED, c, [[4.05, 0.16], [4.4, 0.17], [4.62, 0.13], [4.68, 0.06], [4.72, 0.1], [4.88, 0.1], [4.94, 0.03]], 8); }
k.turned(CARVED, [0, 0], [[4.95, 0.3], [5.1, 0.6], [5.3, 0.78], [5.42, 0.8]], 20); k.lid(WATER, ring(0.74, 20), 5.425); k.turned(CARVED, [0, 0], [[5.42, 0.3], [5.55, 0.4], [5.75, 0.4], [5.86, 0.3], [5.95, 0.37], [6.1, 0.34], [6.16, 0.12]], 14);
k.turned(CARVED, [0, 0], [[6.14, 0.16], [6.4, 0.18], [6.55, 0.12], [6.78, 0.16], [6.86, 0.06], [6.92, 0.1], [7.06, 0.1], [7.13, 0.02]], 10); s.bar(CARVED, k.at(-0.05, 0, 6.35), k.at(-0.3, 0, 6.3), 0.2); s.bar(CARVED, k.at(0.02, 0.1, 6.76), k.at(0.12, 0.34, 6.7), 0.07); k.turned(CARVED, [0.14, 0.38], [[6.7, 0.02], [6.78, 0.08], [6.86, 0.02]], 8); s.bar(CARVED, k.at(0.02, -0.1, 6.76), k.at(0.12, -0.28, 6.72), 0.07); s.bar(CARVED, k.at(0.12, -0.28, 6.5), k.at(0.12, -0.3, 7.15), 0.04);

k.save(process.argv[2], ".cache/taormina/fountain.glb");
