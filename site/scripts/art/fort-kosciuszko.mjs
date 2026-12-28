// Fort Kościuszko around Kościuszko Mound in Kraków: the barracks with two towers, two bastions, two curtain walls and the two passages under the mound.
// The plan and the heights follow GUGiK's open LoD2 model. Windows, battlements, gates and colors are read by eye from photos on Wikimedia Commons. The western half is a ruin and is not part of the model.
// In meters: x to the east and y to the north of a point south-west of the mound, and heights above the sea less that of the map's ground at the model's spot.
//   node site/scripts/art/fort-kosciuszko.mjs fort-kosciuszko.glb
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { parts } from "./krakow-parts.mjs";

const { PI, cos, sin, max, min, round, hypot } = Math, [file = "fort-kosciuszko.glb"] = process.argv.slice(2), O = [563900, 243400], M = [75, 55], SPOT = [O[0] + M[0], O[1] + M[1]];
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const SEA = groundAt("pl/krakow")(...SPOT), g = parts(), { s, xyz } = g, L = (p) => [p[0] - M[0], p[1] - M[1]], side = (a, b) => g.side(L(a), L(b)), Y = (z) => z - SEA, LOW = Y(284);
const BRICK = "brick #9c4f37", DARK = "brick #843f2c", STONE = "stone #b8ab90", ROOF = "copper #4f6256", GLASS = "glass #39434b", FRAME = "paint #d8d4c8", YELLOW = "paint #d9a916", BLACK = "paint #2a2623", IRON = "metal #54585a";
const deck = (m, ring, z) => { const q = ring.map(L), h = q.map((_, i) => Y(typeof z === "number" ? z : z(ring[i]))); for (const t of ShapeUtils.triangulateShape(q.map(([x, y]) => new Vector2(x, y)), [])) { let [a, b, c] = t; if ((q[b][0] - q[a][0]) * (q[c][1] - q[a][1]) - (q[b][1] - q[a][1]) * (q[c][0] - q[a][0]) < 0) [b, c] = [c, b]; s.tri(m, xyz(q[a], h[a]), xyz(q[b], h[b]), xyz(q[c], h[c])); } };
const arc = (u, y, r, n = 8) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i * PI) / n), y + r * sin((i * PI) / n)]);

// ————— Pieces.
function win(f, u, w, y0, y1, rise = 0, m = FRAME) {
  return { ...g.hole(f, { u, w, y0, y1, rise }, 0.3, (h, d) => { if (rise) g.face(GLASS, f, g.arched(u, w, y0, y1, rise, 8), d); else g.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d); g.block(m, f, u - 0.04, u + 0.04, y0, y1 - 0.03, d, d + 0.05); const n = 2; for (let i = 0; i <= n; i++) { const y = y0 + 0.04 + (i * (y1 - rise - y0 - 0.08)) / n; g.block(m, f, u - w / 2, u + w / 2, y - 0.04, y + 0.04, d, d + 0.05); } }), side: DARK };
}
/** Battlements over a row of small teeth. */
function crown(f, z, tall = 1.15) {
  const y = Y(z), n = max(1, round((f.b - f.a) / 2.1)), w = (f.b - f.a) / n; g.block(DARK, f, f.a, f.b, y - 1.05, y - 0.85, 0, 0.12); g.row(DARK, f, f.a + 0.05, f.b - 0.05, 0.5, 0.24, y - 0.85, y - 0.45, 0, 0.24); g.block(BRICK, f, f.a, f.b, y - 0.45, y + 0.35, -0.55, 0.3);
  for (let i = 0; i < n; i++) { const a = f.a + (i + 0.14) * w, b = f.a + (i + 0.86) * w; g.block(BRICK, f, a, b, y + 0.35, y + tall, -0.55, 0.3); g.block(STONE, f, a - 0.05, b + 0.05, y + tall, y + tall + 0.1, -0.62, 0.38); }
}
/** The outer wall: arched windows in pairs under brick arches, with a round vent over each pair. */
function outer(p, q, z, { rows = [292.4, 296.7], every = 5.6, windows = true, slits = false } = {}) {
  const f = side(p, q), len = f.b - f.a, n = windows ? Math.floor((len - 1.2) / every) : 0, holes = [];
  for (let i = 0; i < n; i++) for (const r of rows) { const m = f.a + ((i + 0.5) * len) / n, y = Y(r); for (const e of [-0.98, 0.98]) { const u = m + e; holes.push(win(f, u, 1.1, y, y + 2.1, 0.55)); g.ribbon(DARK, f, arc(u, y + 1.55, 0.83), 0.22, 0, 0.1); g.block(STONE, f, u - 0.68, u + 0.68, y - 0.16, y, 0, 0.15); } g.ribbon(STONE, f, [...arc(m, y + 2.85, 0.24, 10), ...arc(m, y + 2.85, 0.24, 10).map(([a, b]) => [2 * m - a, 2 * (y + 2.85) - b])], 0.14, 0, 0.08); g.face(GLASS, f, Array.from({ length: 10 }, (_, k) => [m + 0.17 * cos((k * PI) / 5), y + 2.85 + 0.17 * sin((k * PI) / 5)]), 0.03); }
  if (slits) { const k = max(1, Math.floor(len / 4.2)); for (let i = 0; i < k; i++) for (const [r, w, h] of [[292.2, 1.3, 0.8], [294.4, 0.7, 0.4], [296.4, 1.3, 0.8], [299, 0.7, 0.4]]) { const u = f.a + ((i + 0.5) * len) / k, y = Y(r); holes.push({ ...g.hole(f, { u, w, y0: y, y1: y + h, rise: 0 }, 0.6, (o, d) => g.pane("glass #1d1f21", f, u - w / 2, u + w / 2, y, y + h, d)), side: STONE }); g.block(STONE, f, u - w / 2 - 0.2, u + w / 2 + 0.2, y - 0.2, y, 0, 0.1); g.block(DARK, f, u - w / 2 - 0.2, u + w / 2 + 0.2, y + h, y + h + 0.24, 0, 0.08); } }
  g.wall(BRICK, f, f.a, f.b, LOW, Y(z), 0, holes); crown(f, z); return f;
}
/** The side to the yard: square windows in pairs under flat arches, and a plain edge of the roof. */
function yard(p, q, z, { every = 5.2, windows = true, arches = false } = {}) {
  const f = side(p, q), len = f.b - f.a, n = windows ? Math.floor((len - 1) / every) : 0, holes = [];
  for (let i = 0; i < n; i++) for (const [r, h] of arches ? [[291.6, 2.9]] : [[292.5, 1.9], [296.7, 1.9]]) { const m = f.a + ((i + 0.5) * len) / n, y = Y(r); if (arches) { holes.push({ ...g.hole(f, { u: m, w: 2, y0: y, y1: y + h, rise: 1 }, 0.5, (o, d) => g.face("wood #4b3527", f, g.arched(m, 2, y, y + h, 1, 8), d)), side: DARK }); g.ribbon(DARK, f, arc(m, y + h - 1, 1.18), 0.3, 0, 0.08); continue; }
    for (const e of [-0.85, 0.85]) { holes.push(win(f, m + e, 1, y, y + h)); g.block(DARK, f, m + e - 0.7, m + e + 0.7, y + h, y + h + 0.26, 0, 0.09); g.block(STONE, f, m + e - 0.62, m + e + 0.62, y - 0.14, y, 0, 0.14); } }
  g.wall(BRICK, f, f.a, f.b, LOW, Y(z), 0, holes); g.block(DARK, f, f.a, f.b, Y(z) - 0.5, Y(z) - 0.25, 0, 0.12); g.block(ROOF, f, f.a, f.b, Y(z) - 0.1, Y(z) + 0.04, -0.3, 0.42); return f;
}
const box = (m, [x, y], w, d, z0, z1) => { const p = L([x, y]); s.box(m, p[0], -p[1], w, d, Y(z0), Y(z1)); };

// ————— The barracks, bent in the middle, with a round-cornered bay outside and two towers in the yard.
const EAST = [[103.7, -2.8], [115.5, 24.7], [122, 54.2]], BAY = [[122, 54.2], [128.3, 54], [131.5, 60.9], [127.3, 67.4], [121.1, 66.3]], NORTH = [[121.1, 66.3], [110.5, 94.7], [95.8, 118.9]], IN1 = [[80.9, 110.9], [93.4, 91], [96.9, 83], [105.9, 59], [105.4, 55.2], [100.3, 33], [96.9, 24], [89.1, 6]];
const slope = (p) => { const out = [...EAST, ...BAY, ...NORTH].some((q) => q[0] === p[0] && q[1] === p[1]); return out ? 302.9 : 301.5; }, chain = (list, f) => list.slice(1).forEach((q, i) => f(list[i], q));
chain(EAST, (p, q) => outer(p, q, 303)); chain(BAY, (p, q) => outer(p, q, 303.4, { windows: hypot(q[0] - p[0], q[1] - p[1]) > 6.9 })); chain(NORTH, (p, q) => outer(p, q, 303)); outer([95.8, 118.9], [80.9, 110.9], 302.4, { windows: false, slits: true }); chain(IN1, (p, q) => yard(p, q, 301.6)); outer([89.1, 6], [103.7, -2.8], 302.4, { windows: false, slits: true });
deck(ROOF, [...EAST, ...BAY.slice(1, -1), ...NORTH, ...IN1], slope);
for (const [a, b, k] of [[[93.5, 8], [103, 27], 5], [[104, 36], [110, 55], 5], [[110, 62], [102, 84], 5], [[98, 95], [88, 111], 4]]) for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; for (const d of [0, 2.4]) { box(BRICK, [x + d, y + d * 0.3], 0.9, 0.7, 301, 303.6); box(DARK, [x + d, y + d * 0.3], 1.1, 0.9, 303.35, 303.6); } }
/** A tower: the stair block in the yard with a stepped front, the wide block behind it and a round turret on top. */
function tower(front, back, mast) {
  const [a, b] = front, f = side(a, b), m = (f.a + f.b) / 2, holes = [win(f, m, 1.7, Y(296.6), Y(298.4)), win(f, m, 1.7, Y(300.9), Y(303.1))], y = Y(291);
  holes.push({ ...g.hole(f, { u: m, w: 2, y0: y, y1: y + 3.3, rise: 0.7 }, 0.45, (h, d) => { g.face("wood #4b3527", f, g.arched(m, 2, y, y + 3.3, 0.7, 8), d); g.block(YELLOW, f, m - 0.04, m + 0.04, y, y + 3.2, d, d + 0.05); }), side: DARK }); g.wall(BRICK, f, f.a, f.b, LOW, Y(305.8), 0, holes);
  g.block(STONE, f, f.a, f.b, Y(295.6), Y(295.85), 0, 0.14); g.block(STONE, f, m - 1.25, m + 1.25, Y(300.5), Y(300.75), 0, 1); for (const e of [-0.9, 0, 0.9]) g.block(STONE, f, m + e - 0.13, m + e + 0.13, Y(299.9), Y(300.5), 0, 0.7); g.row(IRON, f, m - 1.2, m + 1.2, 0.24, 0.04, Y(300.75), Y(301.7), 0.92, 0.96); g.block(IRON, f, m - 1.2, m + 1.2, Y(301.7), Y(301.76), 0.9, 0.98); for (const e of [-1, 1]) g.block(DARK, f, m + e * 1.05 - 0.12, m + e * 1.05 + 0.12, Y(296.5), Y(298.7), 0, 0.12); g.block(DARK, f, m - 1.2, m + 1.2, Y(298.5), Y(298.75), 0, 0.14);
  const w = f.b - f.a; for (const [k, z] of [[1, 306.4], [0.62, 307.2], [0.3, 308.1]]) { g.block(BRICK, f, m - (w * k) / 2, m + (w * k) / 2, Y(305.6), Y(z), -0.5, 0.05); g.block(STONE, f, m - (w * k) / 2 - 0.05, m + (w * k) / 2 + 0.05, Y(z), Y(z) + 0.1, -0.55, 0.12); }
  const [p, q, r, t] = back, ring = [a, b, p, t]; for (const [c, d] of [[b, p], [t, a]]) { const h = side(c, d); g.wall(BRICK, h, h.a, h.b, LOW, Y(305.8), 0, []); g.block(DARK, h, h.a, h.b, Y(305.4), Y(305.8), 0, 0.15); } deck(ROOF, ring, 305.8);
  const c = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; back.forEach((u, i) => { const v = back[(i + 1) % 4], h = side(v, u), n = (h.a + h.b) / 2; g.wall(BRICK, h, h.a, h.b, Y(300), Y(308.1), 0, [win(h, n, 1.2, Y(303.8), Y(305.8), 0.6)]); g.row(DARK, h, h.a + 0.1, h.b - 0.1, 0.6, 0.28, Y(307.2), Y(307.7), 0, 0.25); g.block(ROOF, h, h.a - 0.3, h.b + 0.3, Y(308.05), Y(308.2), -0.3, 0.5); deck(ROOF, [v, u, c], (e) => (e === c ? 308.7 : 308.15)); });
  const [x, yy] = L(c); g.turned(BRICK, x, yy, [[1.25, Y(308.2)], [1.25, Y(311)], [1.55, Y(311.3)], [1.55, Y(311.7)]], 16); g.turned(ROOF, x, yy, [[1.5, Y(311.7)], [0.01, Y(311.72)]], 16); for (let i = 0; i < 8; i++) { const v = (i * PI) / 4; s.box(BRICK, x + 1.3 * cos(v), -(yy + 1.3 * sin(v)), 0.6, 0.6, Y(311.6), Y(312.4)); }
  if (mast) { for (const [i, j] of [[0, 1], [0.87, -0.5], [-0.87, -0.5]]) s.bar(IRON, xyz([x + i * 0.3, yy + j * 0.3], Y(311.7)), xyz([x + i * 0.12, yy + j * 0.12], Y(321)), 0.06); for (let z = 312.5; z < 321; z += 0.9) s.bar(IRON, xyz([x - 0.25, yy], Y(z)), xyz([x + 0.25, yy], Y(z + 0.45)), 0.05); }
}
tower([[98.1, 33], [96.6, 27.8]], [[102.4, 24.7], [109.8, 22.5], [112.4, 29.8], [104.9, 32.3]], false); tower([[92.4, 90], [94.6, 84.4]], [[100.7, 85.5], [108, 88.8], [104.7, 96.3], [97.3, 92.8]], true);

// ————— The two bastions beside the gates, each with a higher part.
const V = [[88.3, -12.9], [88.9, -17.3], [102.3, -31.8], [113.8, -31.4], [114.9, -20.2], [101.9, -6.7], [95, -3.8]], IV = [[77.3, 127.5], [86.4, 119.9], [92.6, 122], [97.3, 130.1], [103.8, 139], [101.2, 150], [89.7, 148.8], [78.7, 133.5]];
const loop = (r, f) => r.forEach((p, i) => f(p, r[(i + 1) % r.length], i));
loop(V, (p, q, i) => outer(p, q, 302.8, { windows: i === 4, rows: [292.6, 297], slits: i !== 4 && i !== 0 })); deck(ROOF, V, 302.6); loop(IV, (p, q, i) => outer(p, q, 302.4, { windows: i === 3, rows: [292.6, 297], slits: i > 3 && i < 7 })); deck("brick #8d6a55", IV, 302);
for (const [r, z, top] of [[[[91, -15.4], [103.6, -28.8], [111, -28.6], [111.2, -22], [98, -10.5]], 302.5, 305.4], [[[78.2, 127.6], [86.4, 120.8], [94, 132], [86, 137.4]], 302, 305.4]]) { loop(r, (p, q) => { const f = side(p, q), n = Math.floor((f.b - f.a) / 4); g.wall(BRICK, f, f.a, f.b, Y(z - 1), Y(top), 0, Array.from({ length: n }, (_, i) => win(f, f.a + ((i + 0.5) * (f.b - f.a)) / n, 1.2, Y(z + 0.9), Y(z + 2)))); g.block(ROOF, f, f.a - 0.2, f.b + 0.2, Y(top) - 0.1, Y(top) + 0.06, -0.3, 0.4); }); deck(ROOF, r, top); }

// ————— The gates: yellow and black doors under a box on brackets.
for (const [p, q] of [[[101.9, -6.9], [103.4, -2.6]], [[95.7, 118.8], [93.3, 123.1]]]) {
  const f = side(p, q), m = (f.a + f.b) / 2, y = Y(290.6), w = 3, h = 4.6; g.wall(BRICK, f, f.a, f.b, LOW, Y(303), 0, [{ ...g.hole(f, { u: m, w, y0: y - 1, y1: y + h, rise: 1.5 }, 0.5, (o, d) => { g.face(YELLOW, f, g.arched(m, w, y - 1, y + h, 1.5, 10), d); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const b = y - 0.6 + i * 0.85; g.ribbon(BLACK, f, e > 0 ? [[m + 0.1, b + 0.75], [m + 1.42, b]] : [[m - 1.42, b], [m - 0.1, b + 0.75]], 0.24, d, d + 0.04); } g.block(BLACK, f, m - 0.05, m + 0.05, y - 1, y + h - 0.1, d, d + 0.06); }), side: STONE }]);
  g.ribbon(STONE, f, arc(m, y + h - 1.5, 1.65, 12), 0.3, 0, 0.12); crown(f, 303); g.block(BRICK, f, m - 1.9, m + 1.9, Y(297.2), Y(298.8), 0, 0.95); for (let i = 0; i < 5; i++) g.block(STONE, f, m - 1.75 + i * 0.87 - 0.16, m - 1.75 + i * 0.87 + 0.16, Y(296.4), Y(297.2), 0, 0.75); g.row(BRICK, f, m - 1.9, m + 1.9, 0.78, 0.48, Y(298.8), Y(299.3), 0.3, 0.95); const back = side(q, p); g.wall(BRICK, back, back.a, back.b, LOW, Y(303), 0.6, []);
}

// ————— The curtain walls to the west, the piece of Bastion III beside one of them, and the passages into the mound.
const VI = [[26.1, -33.6], [55.5, -29.4], [81.5, -20.9], [88.8, -18.3], [87.5, -14.1], [82.1, -16.1], [79.4, -8.2], [76, -5.6], [55.2, -12.5], [25.6, -18.9]], III = [[2.4, 126.4], [9.4, 125.8], [21.7, 125.2], [21.9, 128.2], [41.6, 127.4], [70.2, 122.1], [72.3, 133.6], [70.2, 135.1], [43.3, 140], [8.1, 140.2], [3.9, 131.9]];
loop(VI, (p, q, i) => (i < 3 ? outer(p, q, 301.6, { rows: [296.4], every: 7 }) : yard(p, q, 301, { windows: i === 7 || i === 8, arches: true, every: 5.6 }))); deck(ROOF, VI, 300.95); loop(III, (p, q, i) => (i > 5 && i < 9 ? outer(p, q, 301.6, { windows: i < 9 && i > 6, rows: [296.4], every: 7 }) : yard(p, q, 301, { windows: i > 0 && i < 5, arches: true, every: 5.6 }))); deck(ROOF, III, 300.95);
for (const [x, y, w, d] of [[16, 134.8, 2, 7.3], [18.4, 135.2, 1.9, 7], [22, 134, 4.3, 7], [26.7, 134.4, 4.4, 7.2]]) { box(BRICK, [x, y], w, d, 300.5, 304.6); box(ROOF, [x, y], w + 0.3, d + 0.3, 304.6, 304.75); }
const PIECE = [[-7.5, 128.4], [-3.2, 123.5], [1.1, 126.5], [3.9, 131.9], [8.1, 140.2], [4.8, 145], [-7.9, 136.3]]; loop(PIECE, (p, q) => yard(p, q, 301.6, { windows: false })); deck(ROOF, PIECE, 301.65);
const SOUTH = [[55.6, 24.4], [61.7, 18.5], [71, 8.9], [74.9, -2.5], [77.2, -1.7], [74.8, 1.9], [80, 3.7], [82.5, 9.9], [72.8, 15.2], [60.1, 28.7]], NORD = [[52.1, 87.4], [57, 83.9], [67.3, 98.4], [75.9, 104.8], [72.5, 110.5], [65.4, 111.5], [63.9, 103.5], [55.5, 91.9]];
for (const r of [SOUTH, NORD]) { loop(r, (p, q) => { const f = side(p, q), len = f.b - f.a, n = len > 7 ? Math.floor(len / 5) : 0; g.wall(BRICK, f, f.a, f.b, LOW, Y(301.6), 0, Array.from({ length: n }, (_, i) => win(f, f.a + ((i + 0.5) * len) / n, 1, Y(296.6), Y(298.2)))); crown(f, 301.6, 0.9); }); deck(ROOF, r, 301.6); }

writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);
