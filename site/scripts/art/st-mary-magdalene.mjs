// The Orthodox cathedral of St. Mary Magdalene in Warsaw's Praga, from 1869: a cross of barrel roofs, a large onion dome and four small ones over open belfries.
// The plan follows OpenStreetMap. All heights and the curves of the roofs and domes follow GUGiK's 0.5 m surface model of 2025.
// Windows, columns and ornament are drawn by eye from Commons photos of all sides. The icons in the windows of the apse are left out.
//   node site/scripts/art/st-mary-magdalene.mjs st-mary-magdalene.glb [--light]
import { writeFileSync } from "node:fs";
import { gothic, ngon, sides } from "./gothic.mjs";

const { cos, sin, PI, max, min, hypot, abs } = Math, LIGHT = process.argv.includes("--light"), FOOT = -3;
const WALL = "paint #dcb86e", TRIM = "paint #e8cb8a", SHADE = "paint #c79f55", STONE = "stone #a59c8c", TIN = "copper #47564f", DOME = "copper #435a52", RIB = "copper #5d7b70", LEAD = "metal #3c3f3f", GOLD = "gold #d0a748", GLASS = "glass #3d4650", BAR = "paint #5f5038", DOOR = "paint #3d2c20", IRON = "metal #2f3131";
const g = gothic(), { s } = g, xyz = ([x, y], h) => [x, h, -y], rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], C = [-0.15, 0.3];
const ring = (m, plan, y0, y1, cap = true) => s.skin(m, [y0, y1].map((h) => plan.map((p) => xyz(p, h))), { cap });
const circle = (r, n, [u, y] = [0, 0], from = 0, to = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * 2 * PI; return [u + r * cos(a), y + r * sin(a)]; });
/** The deep cornice that runs round the whole church, 14.3 m up. */
const cornice = (plan, y, out = 0.75, tall = 1.9) => { g.ledge(TRIM, plan, [[0, y - tall], [0.22, y - tall + 0.12], [0.22, y - tall + 0.5], [0.1, y - tall + 0.55], [0.1, y - 0.75], [out * 0.55, y - 0.55], [out * 0.55, y - 0.35], [out, y - 0.12], [out, y]]); g.ledge(LEAD, plan, [[out + 0.03, y - 0.05], [out + 0.03, y + 0.06], [-0.2, y + 0.3]]); };
/** A tall window with a round top in a raised frame. */
function window(f, u, w, y0, y1, d = 0, trim = TRIM) {
  if (!LIGHT) { g.face(trim, f, g.arched(u, w + 0.75, y0 - 0.1, y1 + 0.42, w / 2 + 0.36, 10), d + 0.06); g.hoop(trim, f, [u, y1 - w / 2], [[w / 2 + 0.55, d], [w / 2 + 0.55, d + 0.26], [w / 2 + 0.22, d + 0.26], [w / 2 + 0.22, d + 0.05]], 12, 0, 0.5); }
  g.face(GLASS, f, g.arched(u, w, y0, y1, w / 2, 10), d + 0.1); if (LIGHT) return;
  g.block(BAR, f, u - 0.05, u + 0.05, y0, y1 - 0.05, d + 0.1, d + 0.16); for (let y = y0 + 0.9; y < y1 - 0.3; y += 0.9) g.block(BAR, f, u - w / 2, u + w / 2, y - 0.03, y + 0.03, d + 0.1, d + 0.14); g.block(LEAD, f, u - w / 2 - 0.3, u + w / 2 + 0.3, y0 - 0.4, y0 - 0.05, 0, d + 0.35);
}
/** A round column with a leafy capital. */
const column = ([x, y], r, y0, y1) => { const n = LIGHT ? 6 : 12; g.turned(TRIM, x, y, [[r * 1.35, y0], [r * 1.35, y0 + 0.2], [r, y0 + 0.4], [r * 0.92, y1 - r * 2.4], [r * 1.1, y1 - r * 2.3], [r * 1.05, y1 - r * 2], [r * 1.55, y1 - 0.12]], n); g.square(TRIM, x, y, [[r * 1.5, y1 - 0.14], [r * 1.5, y1]]); };
/** A gold ball and an Orthodox cross. Its lowest bar slants. The arms run across the front. */
function cross([x, y], h, tall, r) {
  g.turned(GOLD, x, y, circle(r, 10, [0, h], -0.25, 0.25).map(([a, b]) => [abs(a) + 0.01, b]), 12); const at = (u, v) => [x + u, h + r + v, -y], b = tall * 0.055;
  s.bar(GOLD, at(0, -0.1), at(0, tall), b); s.bar(GOLD, at(-tall * 0.27, tall * 0.62), at(tall * 0.27, tall * 0.62), b); s.bar(GOLD, at(-tall * 0.13, tall * 0.82), at(tall * 0.13, tall * 0.82), b); s.bar(GOLD, at(-tall * 0.16, tall * 0.33), at(tall * 0.16, tall * 0.2), b);
  if (!LIGHT) for (const [u, v] of [[0, 1], [-0.27, 0.62], [0.27, 0.62]]) g.turned(GOLD, x + u * tall, y, [[0.01, h + r + v * tall - b], [b * 1.1, h + r + v * tall], [0.01, h + r + v * tall + b]], 6);
}
/** An onion dome with raised seams that cross like scales. */
function onion(c, list, n) { g.lathe(DOME, c, n, list); if (LIGHT) return; for (let i = 0; i < n; i++) for (const e of [1, -1]) for (let j = 1; j + 3 < list.length; j++) { const p = (k) => { const [r, h] = list[k], a = ((i + e * k * 0.5) / n) * 2 * PI; return [c[0] + (r + 0.02) * cos(a), h + 0.02, -(c[1] + (r + 0.02) * sin(a))]; }; s.bar(RIB, p(j), p(j + 1), 0.06, 0.05); } }

// ---------------------------------------------------------------- the four arms and the blocks between them
const EAVE = 14.3, R = 5.55, W = 5.7, TOP = 19.7;
const FRONT = rect(C[0] - W, C[0] + W, -16.4, 0), NORTH = rect(-14, 0, C[1] - W + 0.1, C[1] + W - 0.1), SOUTH = rect(0, 13.8, C[1] - W + 0.1, C[1] + W - 0.1), EAST = rect(C[0] - W + 0.4, C[0] + W - 0.4, 0, 12.6), BLOCK = rect(-11.45, 11.3, -11, 11.6);
for (const p of [FRONT, NORTH, SOUTH, EAST, BLOCK]) { ring(WALL, p, FOOT, EAVE); cornice(p, EAVE); g.ledge(TRIM, p, [[0.35, FOOT], [0.35, 5.5], [0.5, 5.6], [0.5, 5.9], [0.05, 6.2]]); g.ledge(LEAD, p, [[0.52, 5.86], [0.52, 5.96], [0.05, 6.24]]); g.ledge(STONE, p, [[0.45, FOOT], [0.45, 0.7], [0.35, 0.8]]); }
ring(TIN, rect(-11.4, 11.25, -10.95, 11.55), EAVE, EAVE + 0.35);
/** A barrel roof from the middle of the church out to `q`, along one of the four sides. */
const arc = (r, y0, up = 1, n = LIGHT ? 12 : 24) => Array.from({ length: n + 1 }, (_, i) => [r * cos((i / n) * PI), y0 + r * up * sin((i / n) * PI)]);
function barrel(turn, q, r, high, m = TIN) { const at = (p, o, h) => ({ 0: [C[0] + p, h, o], 1: [o, h, -(C[1] + p)], 2: [C[0] - p, h, -o], 3: [-o, h, -(C[1] - p)] })[turn], a = arc(r, EAVE + 0.1, (high - EAVE - 0.1) / r); for (let i = 0; i + 1 < a.length; i++) { const [p0, h0] = a[i], [p1, h1] = a[i + 1]; s.quad(m, at(p0, q, h0), at(p0, 0, h0), at(p1, 0, h1), at(p1, q, h1)); } }
barrel(0, 15.6, R, TOP); barrel(1, 13.2, R, TOP); barrel(3, 13.4, R, TOP); barrel(2, 12.3, R - 0.3, TOP);
/** The great round gable over an arm, with its rings, teeth and roundel. */
function lunette(f, r, y, thick) {
  const half = arc(r, y), k = r / 5.8; g.slab(WALL, f, half, -thick, 0); g.hoop(TRIM, f, [0, y], [[r + 0.12, -thick], [r + 0.12, 0.55], [r - 0.55 * k, 0.55], [r - 0.6 * k, 0.32], [r - 1.05 * k, 0.32], [r - 1.1 * k, 0]], LIGHT ? 14 : 32, 0, 0.5); g.hoop(LEAD, f, [0, y], [[r + 0.18, -thick], [r + 0.18, 0.62], [r + 0.02, 0.62]], LIGHT ? 14 : 32, 0, 0.5);
  if (LIGHT) return;
  g.hoop(SHADE, f, [0, y], [[r - 1.35 * k, 0.03], [r - 1.5 * k, 0.03]], 28, 0, 0.5); for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * PI, q = r - 1.85 * k; g.hoop(TRIM, f, [q * cos(a), y + q * sin(a)], [[0.34 * k, 0], [0.34 * k, 0.16], [0.2 * k, 0.16]], 8, a / (2 * PI) - 0.25, a / (2 * PI) + 0.25); }
  g.hoop(TRIM, f, [0, y + 1.75 * k], [[1.3 * k, 0], [1.3 * k, 0.2], [1.0 * k, 0.2], [1.0 * k, 0.02]], 24); for (const e of [-1, 1]) g.slab(SHADE, f, [[e * 1.5 * k, y + 0.7], [e * 2.7 * k, y + 0.7], [e * 1.7 * k, y + 2.6 * k]], 0, 0.08); g.block(TRIM, f, -r + 1.2 * k, r - 1.2 * k, y + 0.05, y + 0.4, 0, 0.18);
}
const faces = { front: sides(FRONT)[0], north: sides(NORTH)[3], south: sides(SOUTH)[1] };
for (const [k, f] of Object.entries(faces)) {
  lunette(f, W, EAVE + 0.15, 0.9);
  for (const u of [-1.35, 1.35]) window(f, u, 1.55, 8.9, 12.9, 0); if (!LIGHT) for (const u of [-2.75, 0, 2.75]) { const p = f.at(u, 0, 0.3); column([p[0], -p[2]], 0.24, 8.8, 12.2); }
  // Pairs of tall columns at both ends, on the high base
  for (const e of [-1, 1]) { g.block(TRIM, f, e * 4.6 - 1.25, e * 4.6 + 1.25, FOOT, 5.9, 0, 0.9); g.block(LEAD, f, e * 4.6 - 1.32, e * 4.6 + 1.32, 5.9, 6.05, 0, 0.98); for (const u of [4.05, 5.1]) { const p = f.at(e * u, 0, 0.42); column([p[0], -p[2]], 0.4, 6.05, 12.4); } g.block(TRIM, f, e * 4.6 - 1.2, e * 4.6 + 1.2, 12.4, 13.5, 0, 0.95); g.block(TRIM, f, e * 4.6 - 1.45, e * 4.6 + 1.45, 13.5, 14.3, 0, 1.4); g.block(LEAD, f, e * 4.6 - 1.5, e * 4.6 + 1.5, 14.3, 14.45, 0, 1.45); }
  // The round arch over the door, or a blind one on the sides
  g.hoop(TRIM, f, [0, 5.95], [[2.75, 0], [2.75, 0.4], [2.3, 0.4], [2.25, 0.22], [1.75, 0.22], [1.7, 0.05]], LIGHT ? 12 : 26, 0, 0.5); if (!LIGHT) { g.hoop(TRIM, f, [0, 6.95], [[0.62, 0], [0.62, 0.16], [0.46, 0.16]], 18); for (const u of [-0.75, 0.75]) g.hoop(TRIM, f, [u, 6.05], [[0.68, 0], [0.68, 0.14], [0.54, 0.14]], 12, 0, 0.5); for (const e of [-1, 1]) g.block(SHADE, f, e * 2.5 - 0.55, e * 2.5 + 0.55, 7.95, 8.5, 0, 0.05); }
  if (k !== "front") { window(f, 0, 1.3, 2.2, 4.9, 0.36); continue; }
  g.block(DOOR, f, -1.05, 1.05, 1.7, 5.1, 0.3, 0.5); g.block(TRIM, f, -1.35, 1.35, 5.1, 5.5, 0.3, 0.75); if (!LIGHT) { for (const e of [-1, 1]) { for (const u of [1.65, 2.3]) { const p = f.at(e * u, 0, 0.62); column([p[0], -p[2]], 0.2, 2.8, 5.2); } g.block(LEAD, f, e * 2 - 0.65, e * 2 + 0.65, 2.6, 2.8, 0.3, 0.95); } g.block(LEAD, f, -0.02, 0.02, 1.7, 5.1, 0.5, 0.52); s.bar(GOLD, f.at(-0.52, 2.9, 0.55), f.at(-0.52, 4.6, 0.55), 0.09); s.bar(GOLD, f.at(-0.8, 4.1, 0.55), f.at(-0.24, 4.1, 0.55), 0.09); }
  for (let i = 0; i < 10; i++) g.block(STONE, f, -3.3 - i * 0.12, 3.3 + i * 0.12, FOOT, 1.7 - i * 0.17, 0.3, 1.9 + i * 0.36);
  const t = f.at(0, 0, -0.9); s.bar(IRON, [t[0], 19.8, t[2]], [t[0], 22, t[2]], 0.14); s.bar(IRON, [t[0] - 0.65, 21.2, t[2]], [t[0] + 0.65, 21.2, t[2]], 0.14);
}
// The blocks in the corners: a window, columns and a gable with a pointed top on both outer sides
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
sides(BLOCK).forEach((f, i) => { for (const e of [-1, 1]) {
  const u = e * 8.55 * (i % 2 ? 0.985 : 1); window(f, u, 1.45, 7, 11.3); if (!LIGHT) for (let k = -2; k <= 2; k++) g.hoop(TRIM, f, [u + k * 0.55, 12.1], [[0.27, 0], [0.27, 0.12], [0.17, 0.12]], 8, 0, 0.5);
  if (!LIGHT) window(f, u, 1.1, 2, 4.2, 0.36);
  const h = 2.65, up = [...arc(h, EAVE + 0.2, 0.86, 16).slice(0, 7), [0.55, EAVE + 2.75], [0, EAVE + 3.15], [-0.55, EAVE + 2.75], ...arc(h, EAVE + 0.2, 0.86, 16).slice(10)].map(([x, y]) => [u + x, y]);
  g.slab(WALL, f, up, -1.6, 0.05); for (let k = 0; k + 1 < up.length; k++) { const [a, b] = [up[k], up[k + 1]]; s.bar(TRIM, f.at(a[0], a[1], 0.12), f.at(b[0], b[1], 0.12), 0.5, 0.42); s.quad(TIN, f.at(a[0], a[1] + 0.05, 0.4), f.at(a[0], a[1] + 0.05, -1.7), f.at(b[0], b[1] + 0.05, -1.7), f.at(b[0], b[1] + 0.05, 0.4)); s.quad(TIN, f.at(b[0], b[1] + 0.05, 0.4), f.at(b[0], b[1] + 0.05, -1.7), f.at(a[0], a[1] + 0.05, -1.7), f.at(a[0], a[1] + 0.05, 0.4)); }
  if (!LIGHT) g.hoop(TRIM, f, [u, EAVE + 0.75], [[1.15, 0.05], [1.15, 0.2], [0.85, 0.2]], 14, 0, 0.5);
  const p = f.at(e * (f.long / 2 - 0.55), 0, 0.3); column([p[0], -p[2]], 0.36, 6.1, 12.4);
} });

// ---------------------------------------------------------------- the apse
{
  const n = LIGHT ? 12 : 20, plan = (r) => circle(r, n, [C[0], 11.6], 0, 0.5), P = plan(5.25);
  const wall = (m, r0, y0, r1, y1) => { const a = plan(r0), b = plan(r1); for (let i = 0; i < n; i++) s.quad(m, xyz(a[i], y0), xyz(a[i + 1], y0), xyz(b[i + 1], y1), xyz(b[i], y1)); };
  wall(WALL, 5.25, FOOT, 5.25, 13); for (const [r0, y0, r1, y1] of [[5.6, FOOT, 5.6, 5.5], [5.75, 5.5, 5.75, 5.9], [5.75, 5.9, 5.25, 6.2], [5.45, 12.4, 5.45, 13], [5.45, 13, 5.7, 13.5], [5.7, 13.5, 6, 14], [6, 14, 6, 14.3]]) wall(TRIM, r0, y0, r1, y1); wall(LEAD, 6.02, 14.24, 6.02, 14.36); wall(LEAD, 6.02, 14.36, 5.3, 14.6);
  let last = [5.35, 14.5]; for (let i = 1; i <= 8; i++) { const a = (i / 8) * (PI / 2), next = [max(0.01, 5.35 * cos(a)), 14.5 + 3.3 * sin(a)]; wall(TIN, ...last, ...next); last = next; }
  g.slab(WALL, sides(EAST)[2], arc(5.3, EAVE + 0.1, 0.99), -0.7, 0); g.hoop(TRIM, sides(EAST)[2], [0, EAVE + 0.1], [[5.45, -0.7], [5.45, 0.35], [4.9, 0.35], [4.9, 0]], 24, 0, 0.5);
  for (const a of [18, 54, 90, 126, 162]) { const t = (a * PI) / 180, o = [cos(t), sin(t)], f = { long: 3, at: (u, y, d = 0) => [C[0] + o[0] * (5.2 + d) - o[1] * u, y, -(11.6 + o[1] * (5.2 + d) + o[0] * u)] }; window(f, 0, 1.35, 7, 11, 0.06); }
  for (const a of [36, 72, 108, 144]) { const t = (a * PI) / 180; column([C[0] + 5.5 * cos(t), 11.6 + 5.5 * sin(t)], 0.33, 6.1, 12.4); if (!LIGHT) { g.square(TRIM, C[0] + 5.6 * cos(t), 11.6 + 5.6 * sin(t), [[0.35, 14.3], [0.35, 15.3], [0.45, 15.4], [0.05, 15.9]], a); } }
}

// ---------------------------------------------------------------- domes
/** A round drum with columns between arched windows, scales of small arches, and an onion dome. */
function drum(c, r, y0, [win0, win1], n, wide, list, { open = false, ball, tall, step }) {
  const N = LIGHT ? 16 : 32, top = list[0][1]; g.lathe(WALL, c, n * 2, [[r, y0], [r, top]]); if (!LIGHT) g.lathe(TRIM, c, N, [[r * 1.08, y0], [r * 1.08, y0 + 0.5], [r * 1.02, y0 + 0.6]]);
  sides(ngon(c, r, n * 2)).forEach((f, i) => { if (i % 2) return; window(f, 0, wide, win0, win1, 0.02); if (open) g.face("paint #2f2a22", f, g.arched(0, wide, win0, win1, wide / 2, 8), 0.12); if (!LIGHT) g.hoop(LEAD, f, [0, win1 - wide / 2], [[wide / 2 + 0.68, 0], [wide / 2 + 0.68, 0.4], [wide / 2 + 0.58, 0.4]], 10, 0, 0.5); });
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI, k = r * 1.05; for (const e of LIGHT ? [0] : step) { const b = a + e / k; column([c[0] + k * cos(b), c[1] + k * sin(b)], r * 0.062, win0 - 0.3, win1 - wide * 0.35); } }
  if (!LIGHT) for (let row = 0; row < 2; row++) sides(ngon(c, r * (1.0 + row * 0.0), n * 2, row ? 180 / (n * 2) : 0)).forEach((f) => { const w = f.long * 0.46, y = win1 + 0.35 + (top - win1 - 0.5) * (0.12 + row * 0.42), h = (top - win1) * 0.3; g.slab(TRIM, f, [[-w, y], [w, y], [w * 0.92, y + h * 0.45], [w * 0.45, y + h * 0.85], [0, y + h * 1.15], [-w * 0.45, y + h * 0.85], [-w * 0.92, y + h * 0.45]], -0.3, 0.16); g.slab(SHADE, f, [[-w * 0.6, y], [w * 0.6, y], [w * 0.5, y + h * 0.45], [0, y + h * 0.75], [-w * 0.5, y + h * 0.45]], 0, 0.19); });
  g.lathe(TRIM, c, N, [[r * 0.98, top - 0.7], [r * 1.03, top - 0.45], [r * 1.03, top - 0.1], [r * 0.9, top]]); g.lathe(LEAD, c, N, [[r * 1.05, top - 0.12], [r * 1.05, top], [r * 0.9, top + 0.05]]);
  onion(c, list, LIGHT ? 20 : 36); cross(c, list.at(-1)[1] + ball * 0.7, tall, ball);
}
ring(WALL, ngon(C, 5.6, 4), EAVE, 19.9); ring(TIN, ngon(C, 5.5, 8, 22.5), 19.9, 20.3);
drum(C, 4.95, 19.6, [21.9, 27.2], 8, 1.7, [[4.8, 30.6], [5.35, 31.1], [5.8, 32], [5.98, 32.9], [5.85, 33.6], [5.4, 34.25], [4.6, 34.85], [3.6, 35.4], [2.5, 36.05], [1.6, 36.75], [0.95, 37.6], [0.55, 38.6], [0.34, 39.5]], { ball: 0.55, tall: 3.35, step: [-0.32, 0.32] });
for (const [i, j] of corners) drum([C[0] + i * 8.3, C[1] + j * 8.15], 1.95, 15.4, [17.4, 20.2], 6, 0.95, [[1.85, 21.6], [2.2, 21.85], [2.55, 22.4], [2.65, 23], [2.5, 23.6], [2.1, 24.2], [1.55, 24.8], [0.95, 25.35], [0.55, 26], [0.3, 26.7], [0.18, 27.2]], { open: true, ball: 0.3, tall: 2.65, step: [0] });
for (const [i, j] of corners) ring(WALL, ngon([C[0] + i * 8.3, C[1] + j * 8.15], 2.3, 4), EAVE, 15.6);

const t = [0.5353, -0.8447], A = [1516.9, 1648.4];
if (process.argv[2] === "--at") console.log(`${(52.24 + A[1] / 111320).toFixed(6)}, ${(21.011 + A[0] / (111320 * cos((52.24 * PI) / 180))).toFixed(6)}`);
else { g.place(0, 0, (Math.atan2(t[1], t[0]) * 180) / PI); writeFileSync(process.argv[2], g.save()); let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); } console.log(`${n} triangles, ${high.toFixed(1)} m tall`); }
