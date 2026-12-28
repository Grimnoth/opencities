// The Laie Hawaii Temple: a white cross of concrete under a square tower with carved friezes, and the lower halls around it.
// The place, size and height of every block, roof and parapet are measured in the public 2020 laser scan. The six tall windows of each arm, the bands of gold fretwork, the hanging ornaments, the lettering, the friezes and the porch follow openly licensed photos on Wikimedia Commons, some from 1921.
// Typical, not recorded: the single figures in the friezes, and the doors and windows of the lower halls.
//   node site/scripts/art/laie-temple.mjs OUT.glb
import { strokes } from "./deco-letters.mjs";
import { TURN, zero } from "./laie.mjs";
import { kit, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { abs, cos, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/laie-temple.mjs OUT.glb");
const k = kit(), bar = k.bar, ZERO = zero(), Z = (v) => v + 4.6 - ZERO, LOW = Z(-1);
k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
const WHITE = "paint #efece4", TRIM = "paint #f6f4ee", SHADE = "paint #e3dfd5", ROOF = "concrete #d5d1c7", TAN = "paint #c49a5c", GLASS = "glass #3c4a52", LEAD = "metal #7c868a", INK = "metal #1d2023", BRONZE = "metal #4c4a45";
/** A box from u0 to u1 and v0 to v1. */
const block = (m, u0, u1, v0, v1, low, high) => k.box(m, (u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0, low, high);
const ring = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** A flat roof behind a parapet: walls, an inner face, a coping and the roof lying lower. */
function hall(u0, u1, v0, v1, low, high, { roof = high - 0.35, thick = 0.32, m = WHITE, cap = TRIM, sides = [1, 1, 1, 1], drip = 0.05 } = {}) {
  const r = ring(u0, u1, v0, v1), inner = k.inset(r, thick);
  r.forEach((a, i) => { const b = r[(i + 1) % 4]; if (sides[i]) k.quad(m, [...a, low], [...b, low], [...b, high], [...a, high]); });
  k.skin(m, [[inner, high], [inner, roof]], { cap: false }); k.flat(ROOF, inner, roof);
  k.skin(cap, [[k.inset(r, -drip), high - 0.14], [k.inset(r, -drip), high], [inner, high]], { cap: false }); k.skin(cap, [[r, high - 0.16], [k.inset(r, -drip), high - 0.14]], { cap: false });
}
/** The fret: white strokes that meet and part on a band of gold, one figure after another. */
function fret(w, u0, u1, z0, z1, o = 0.03) {
  const H = z1 - z0, t = H * 0.13, face = (m, a, b, c, d, e) => k.quad(m, w.p(a, c, e), w.p(b, c, e), w.p(b, d, e), w.p(a, d, e)), many = max(1, Math.round((u1 - u0) / (H * 1.55))), step = (u1 - u0) / many;
  w.block(TAN, u0, u1, z0, z1, o); for (const z of [z0, z1 - t * 0.8]) face(TRIM, u0, u1, z, z + t * 0.8, o + 0.015);
  for (let i = 0; i < many; i++) { const a = u0 + i * step, s = (f) => a + f * step; for (const [p, q, c, d] of [[0.06, 0.16, 0.2, 0.8], [0.3, 0.4, 0.2, 0.8], [0.16, 0.3, 0.44, 0.56], [0.52, 0.62, 0, 0.62], [0.62, 0.8, 0.52, 0.64], [0.78, 0.88, 0.3, 1]]) face(TRIM, s(p), s(q), z0 + H * c, z0 + H * d, o + 0.015); }
}
/** One carved figure in a long robe, half sunk in the wall. `tall` is its height and `arm` where it points. */
function figure(w, u, z, tall, deep, seed, m = TRIM) {
  const f = (i) => roll(seed * 7.3 + i), q = tall / 1.75, lean = (f(1) - 0.5) * 0.12, sit = f(2) < 0.2, broad = 1 + 0.5 * f(7), rows = [[0, 0.25, 1], [0.3, 0.23, 0.65], [0.55, 0.25, 0.95], [0.85, 0.2, 0.7], [1.05, 0.23, 0.95], [1.3, 0.27, 0.9], [1.42, 0.2, 0.7], [1.47, 0.07, 0.5], [1.53, 0.085, 0.75], [1.61, 0.105, 0.85], [1.7, 0.09, 0.7], [1.76, 0.03, 0.35]].map(([h, r, d]) => [h, h < 1.42 ? r * broad : r, d]);
  const line = rows.map(([h, r, d]) => { const c = w.p(u + lean * h, z + h * q * (sit && h < 1 ? 0.7 : sit ? 1 : 1), 0), R = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU, s = r * q * (0.8 + 0.5 * roll(seed + i * 3.1 + h * 9)), x = cos(a) * deep * d, y = sin(a) * s; return [c[0] + w.n[0] * x + w.d[0] * y, c[1] + w.n[1] * x + w.d[1] * y]; }); return [R, c[2]]; });
  k.skin(m, line);
  // Both arms, bent at the elbow, and sometimes a staff or a fold of cloth that falls from the shoulder.
  for (const side of [-1, 1]) { const elbow = [u + side * (0.3 + 0.08 * f(4 + side)) * q + lean, z + (0.98 + 0.12 * f(5 + side)) * q], hand = [u + side * (0.08 + 0.42 * f(8 + side)) * q, z + (0.85 + 0.65 * f(10 + side)) * q]; k.bar(m, w.p(u + side * 0.22 * q + lean, z + 1.3 * q, deep * 0.55), w.p(...elbow, deep * 0.8), 0.11 * q); k.bar(m, w.p(...elbow, deep * 0.8), w.p(...hand, deep * 1.05), 0.085 * q); }
  if (f(12) < 0.25) k.bar(m, w.p(u + 0.36 * q, z, deep * 0.6), w.p(u + 0.3 * q, z + 1.6 * q, deep * 0.7), 0.045); k.bar(m, w.p(u - 0.16 * q, z + 1.3 * q, deep * 0.9), w.p(u + (0.2 * f(13) - 0.05) * q, z + 0.1 * q, deep), 0.07 * q);
}
/** A carved frieze: a sunken panel, a far row of small figures and a near row of larger ones around one in the middle. */
function frieze(w, u0, u1, z0, z1, seed) {
  w.block(SHADE, u0, u1, z0, z1, 0.02); for (const [a, b, c, d] of [[u0 - 0.06, u1 + 0.06, z0 - 0.07, z0], [u0 - 0.06, u1 + 0.06, z1, z1 + 0.05], [u0 - 0.06, u0, z0, z1], [u1, u1 + 0.06, z0, z1]]) w.block(TRIM, a, b, c, d, 0.05);
  const H = z1 - z0, L = u1 - u0, far = Math.round(L / 0.33), near = Math.round(L / 0.42);
  for (let i = 0; i < 22; i++) { const u = u0 + 0.3 + (L - 1.2) * roll(seed * 11 + i), z = z0 + H * (0.45 + 0.42 * roll(seed * 13 + i)), l = 0.4 + 0.6 * roll(seed + i * 2); w.block(TRIM, u, min(u + l, u1 - 0.1), z, z + 0.05 + 0.06 * roll(i), 0.05); }
  for (let i = 0; i < far; i++) figure(w, u0 + 0.3 + ((i + 0.3 * roll(seed + i)) * (L - 0.6)) / far, z0 + H * (0.16 + 0.12 * roll(seed + i * 5)), H * (0.6 + 0.12 * roll(seed * 3 + i)), 0.1, seed * 31 + i, SHADE);
  for (let i = 0; i < near; i++) { const t = (i + 0.5) / near, mid = abs(t - 0.5) < 0.6 / near; figure(w, u0 + 0.22 + t * (L - 0.44), z0 + 0.02, H * (mid ? 0.93 : 0.5 + 0.34 * roll(seed * 5 + i)), 0.17, seed * 57 + i); }
}
/** The hanging ornament at each corner of an arm: a plate with a flower over a strip of gold chevrons. */
function pendant(w, u, top, low) {
  w.block(TRIM, u - 0.24, u + 0.24, low, top - 0.75, 0.1); w.block(TRIM, u - 0.11, u + 0.11, top - 0.75, top + 0.55, 0.12); w.block(TRIM, u - 0.34, u + 0.34, top - 0.95, top - 0.78, 0.12);
  for (let i = 0; i < 6; i++) w.block(TAN, u - 0.065, u + 0.065, top - 0.68 + i * 0.2, top - 0.56 + i * 0.2, 0.15);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = [u, top - 1.12]; k.bar(TAN, w.p(c[0] + 0.03 * cos(a), c[1] + 0.03 * sin(a), 0.12), w.p(c[0] + 0.14 * cos(a), c[1] + 0.14 * sin(a), 0.12), 0.045); }
  const z0 = low + 0.12, z1 = top - 1.32, n = Math.round((z1 - z0) / 0.19); for (let i = 0; i < n; i++) { const z = z0 + ((z1 - z0) * i) / n, h = ((z1 - z0) / n) * 0.62, v = (s) => [w.p(u - 0.15, z + s, 0.115), w.p(u, z + 0.1 + s, 0.115), w.p(u + 0.15, z + s, 0.115)], [a, b, c] = v(0), [d, e, f] = v(h); k.quad(TAN, a, b, e, d); k.quad(TAN, b, c, f, e); }
  w.block(TAN, u - 0.07, u + 0.07, low - 0.42, low - 0.14, 0.05);
}
/** The end of an arm: six tall windows between piers, small ones over them, a cornice and the ornaments. */
function end(a, b, { words, foot = 2.6, base = LOW, top = Z(17.35) } = {}) {
  const w = k.wall(WHITE, a, b, base, top), mid = w.long / 2, pitch = 1.33, sill = Z(foot + 1.6), head = Z(15.25);
  for (let i = 0; i < 6; i++) { const u = mid + (i - 2.5) * pitch; w.window(u, sill, head, 0.72, { deep: 0.42, glass: GLASS, frame: TRIM, jamb: SHADE, bars: 3, rows: 0, bar: 0.035 }); w.window(u, Z(15.5), Z(15.85), 0.72, { deep: 0.3, glass: GLASS, frame: TRIM, jamb: SHADE, bars: 1, bar: 0.05 }); for (const z of [13.35, 10.9, 8.4]) if (Z(z) > sill + 0.5) w.block(TRIM, u - 0.36, u + 0.36, Z(z), Z(z + 0.13), -0.3, { back: -0.42 }); w.block(TRIM, u - 0.44, u + 0.44, Z(15.38), Z(15.47), 0.05); w.block(TRIM, u - 0.44, u + 0.44, Z(15.88), Z(15.97), 0.05); }
  for (let i = 0; i <= 6; i++) { const u = mid + (i - 3) * pitch; w.block(WHITE, u - 0.2, u + 0.2, sill - 0.3, Z(15.2), 0.16, { lean: 0.02 }); }
  // The field of windows lies a step behind the corners.
  for (const s of [-1, 1]) { const u = mid + s * (mid - 0.72); w.block(WHITE, u - 0.72, u + 0.72, base, Z(16.28), 0.2); w.block(WHITE, mid + s * 4.55 - 0.2, mid + s * 4.55 + 0.2, sill - 0.3, Z(15.2), 0.12); pendant({ ...w, block: (m, u0, u1, z0, z1, o) => w.block(m, u0, u1, z0, z1, o + 0.2), p: (x, z, o = 0) => w.p(x, z, o + 0.2) }, mid + s * (mid - 0.62), Z(16.1), Z(13.35)); }
  w.block(WHITE, 1.42, w.long - 1.42, base, sill - 0.3, 0.2); w.course(TRIM, 0, w.long, [[0.2, Z(16.2)], [0.27, Z(16.26)], [0.27, Z(16.36)], [0.02, Z(16.46)]]); w.block(TRIM, 1.42, w.long - 1.42, Z(15.98), Z(16.05), 0.12);
  w.course(TRIM, 0, w.long, [[0.34, base], [0.34, Z(foot - 0.1)], [0.2, Z(foot + 0.05)]]); w.done();
  if (words) strokes(k, INK, words, 0.31, (u, z) => w.p(mid + u, Z(16.66) + z, 0.06), { gap: 0.18, thick: 0.13 });
}
/** A plain side of an arm: the fret under a parapet that steps back. */
function side(a, b, { base = LOW, foot, top = Z(17.35) } = {}) { const w = k.wall(WHITE, a, b, base, top); w.done(); if (w.long > 1) { fret(w, 0.12, w.long - 0.12, Z(15.35), Z(15.86)); w.course(TRIM, 0, w.long, [[0, Z(15.86)], [0.1, Z(15.9)], [0.1, Z(16.02)], [0.02, Z(16.06)]]); w.block(TRIM, 0, w.long, Z(15.27), Z(15.35), 0.06); w.block(WHITE, 0, w.long, Z(16.05), Z(16.72), 0.12); } if (foot !== undefined) w.course(TRIM, 0, w.long, [[0.14, base], [0.14, Z(foot + 0.9)], [0, Z(foot + 1)]]); return w; }

// ---- The cross ----

const W = 5.6, F = 13.3, N = 13.1, B = -13.2, TOP = Z(17.35);
end([F, -W], [F, W], { words: "HOLINESS TO THE LORD - THE HOUSE OF THE LORD" }); end([W - 0.2, N], [-W, N]); end([-W, -N], [W - 0.2, -N]);
side([W - 0.2, W], [W - 0.2, N]); side([W - 0.2, -N], [W - 0.2, -W]); side([F, W], [W - 0.2, W]); side([W - 0.2, -W], [F, -W]);
// The arm toward the hill, and the rooms that were built into both of its corners.
side([-W, N], [B, N]); side([B, -N], [-W, -N], { foot: 4.2 }); side([B, N], [B, -N], { foot: 4.2 });
const roofs = [[[B, F - 8, -N, N], 17], [[W - 0.6, F, -W, W], 17.1]];
for (const [[u0, u1, v0, v1], z] of roofs) { k.flat(ROOF, ring(u0 + 0.3, u1 - 0.3, v0 + 0.3, v1 - 0.3), Z(z)); }
/** A parapet's inner face and coping, along a line with the outside on its right. */
const parapet = (line, z = TOP, roof = Z(17), thick = 0.34) => { for (let i = 0; i + 1 < line.length; i++) { const w = k.wall(TRIM, line[i], line[i + 1], roof - 0.1, z); w.block(TRIM, 0, w.long, roof - 0.1, z + 0.02, 0.05, { back: -thick }); k.quad(SHADE, w.p(w.long, roof - 0.1, -thick), w.p(0, roof - 0.1, -thick), w.p(0, z + 0.02, -thick), w.p(w.long, z + 0.02, -thick)); } };
parapet([[F, -W], [F, W], [W - 0.2, W], [W - 0.2, N], [-W, N], [B, N], [B, -N], [-W, -N], [W - 0.2, -N], [W - 0.2, -W], [F, -W]]);
for (const v of [-N, N]) block(TRIM, -W - 0.15, -W + 0.15, min(v, v * 0.54), max(v, v * 0.54), Z(16.9), Z(17.32));
// Square piers stand in the corners between the arms, in three steps, with a slit of glass on both sides.
for (const s of [-1, 1]) for (const [q, z0, z1] of [[1.75, LOW, Z(16.75)], [1.6, Z(16.7), Z(17.35)], [1.4, Z(17.3), Z(18)]]) {
  const u0 = W - 0.3, u1 = u0 + q, v0 = W - 0.1, v1 = v0 + q, r = s > 0 ? ring(u0, u1, v0, v1) : ring(u0, u1, -v1, -v0); k.prism(WHITE, r, z0, z1); k.molding(TRIM, r, [[0, z1 - 0.14], [0.05, z1 - 0.12], [0.05, z1], [-0.05, z1 + 0.01]]);
  if (z0 === LOW) { const lines = s > 0 ? [[[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]]] : [[[u1, -v1], [u1, -v0]], [[u0, -v1], [u1, -v1]]]; for (const [a, b] of lines) { const w = k.wall(WHITE, a, b, LOW, z1); fret(w, 0.1, w.long - 0.1, Z(15.35), Z(15.86)); w.block(TRIM, 0, w.long, Z(15.27), Z(15.35), 0.05); w.block(TRIM, 0, w.long, Z(15.86), Z(15.98), 0.07); } }
}
for (const s of [-1, 1]) { const slit = (w, u) => { w.block(LEAD, u - 0.22, u + 0.22, Z(8.6), Z(14.9), 0.02); w.block(GLASS, u - 0.17, u + 0.17, Z(8.7), Z(14.8), 0.035); for (let z = 9.6; z < 14.5; z += 1.25) w.block(TRIM, u - 0.2, u + 0.2, Z(z), Z(z + 0.09), 0.055); }; const a = k.wall(WHITE, s > 0 ? [W - 0.2, W] : [W - 0.2, -N], s > 0 ? [W - 0.2, N] : [W - 0.2, -W], LOW, TOP); slit(a, s > 0 ? 1.62 + 0.42 : a.long - 2.04); const b = k.wall(WHITE, s > 0 ? [F, W] : [W - 0.2, -W], s > 0 ? [W - 0.2, W] : [F, -W], LOW, TOP); slit(b, s > 0 ? b.long - 1.95 : 1.95); }

// ---- The tower ----

const T = 5.35, T2 = 5.6;
block(WHITE, -6.9, 6.9, -6.9, 6.9, Z(16.9), Z(17.9)); k.molding(TRIM, ring(-6.9, 6.9, -6.9, 6.9), [[0, Z(17.8)], [0.04, Z(17.82)], [0.04, Z(17.98)], [-0.3, Z(17.99)]]); k.flat(ROOF, ring(-6.62, 6.62, -6.62, 6.62), Z(17.98));
block(WHITE, -6.05, 6.05, -4.7, 4.7, Z(17.9), Z(18.75)); block(WHITE, -4.7, 4.7, -6.05, 6.05, Z(17.9), Z(18.75));
const tower = ring(-T, T, -T, T);
[[[T2, -T2], [T2, T2]], [[T2, T2], [-T2, T2]], [[-T2, T2], [-T2, -T2]], [[-T2, -T2], [T2, -T2]]].forEach(([a, b], i) => {
  const w = k.wall(WHITE, a, b, Z(17.9), Z(19.28)), m = w.long / 2; for (let j = 0; j < 6; j++) w.window(m + (j - 2.5) * 1.2, Z(18.8 - 0.7), Z(18.8 - 0.14), 0.5, { deep: 0.22, glass: GLASS, frame: TRIM, jamb: SHADE, bars: 1, bar: 0.05 }); w.done();
  for (let u = m - 3.7; u < m + 3.69; u += 0.185) w.block(TAN, u + 0.02, u + 0.15, Z(18.92), Z(19.05), 0.07); w.block(TRIM, m - 3.8, m + 3.8, Z(18.88), Z(18.92), 0.08); w.block(TRIM, m - 3.8, m + 3.8, Z(19.05), Z(19.1), 0.06); w.course(TRIM, 0, w.long, [[0, Z(19.2)], [0.04, Z(19.22)], [0.04, Z(19.32)], [-0.26, Z(19.36)]]);
});
for (const [a, b, seed] of [[[T, -T], [T, T], 3], [[T, T], [-T, T], 5], [[-T, T], [-T, -T], 7], [[-T, -T], [T, -T], 9]]) { const w = k.wall(WHITE, a, b, Z(19.2), Z(21.9)); w.done(); frieze(w, w.long / 2 - 4.3, w.long / 2 + 4.3, Z(19.46), Z(21.36), seed); fret(w, 0, w.long, Z(21.46), Z(21.86), 0.05); w.block(TRIM, 0, w.long, Z(21.4), Z(21.46), 0.07); w.block(TRIM, -0.08, w.long + 0.08, Z(21.86), Z(21.97), 0.1); }
{ const r = k.inset(tower, 0.4); k.skin(TRIM, [[k.inset(tower, -0.09), Z(21.97)], [r, Z(21.97)], [r, Z(21.35)]], { cap: false }); k.flat(ROOF, r, Z(21.35)); }

// ---- The lower halls ----

const door = (w, u, wide, z0, z1) => { w.window(u, z0, z1, wide, { deep: 0.3, glass: "glass #2c3438", frame: BRONZE, jamb: SHADE, bars: max(2, Math.round(wide / 0.95)), rows: 1, bar: 0.07 }); };
const plain = (a, b, low, high, holes = []) => { const w = k.wall(WHITE, a, b, low, high); for (const h of holes) (h.door ? door(w, h.u, h.wide, h.z0, h.z1) : w.window(h.u, h.z0, h.z1, h.wide, { deep: 0.3, glass: GLASS, frame: TRIM, jamb: SHADE, bars: 2, rows: 0, bar: 0.05 })); w.done(); w.course(TRIM, 0, w.long, [[0.1, low], [0.1, low + 1.3], [0, low + 1.38]]); return w; };
// Toward the sea, a wide hall right across the front.
const A = [4.8, 22.4, -21.6, 21.2]; hall(...A, LOW, Z(10.55), { roof: Z(10.35), sides: [0, 0, 0, 0] }); const G = Z(6.7);
{ const at = (v) => v - A[2]; plain([A[1], A[2]], [A[1], A[3]], LOW, Z(10.55), [{ door: 1, u: at(0), wide: 5.6, z0: G, z1: G + 2.75 }, { door: 1, u: at(-4.9), wide: 2.1, z0: G, z1: G + 2.75 }, { door: 1, u: at(4.9), wide: 2.1, z0: G, z1: G + 2.75 }]); plain([A[0], A[2]], [A[1], A[2]], LOW, Z(10.55)); plain([A[1], A[3]], [A[0], A[3]], LOW, Z(10.55)); }
// A lower wing at each end of it.
for (const [u0, u1, v0, v1, z] of [[5.2, 17, 20.6, 41.6, 10.02], [-3, 16.8, -42.4, -21, 10.02]]) { hall(u0, u1, v0, v1, LOW, Z(z), { roof: Z(z - 0.18), sides: [0, 0, 0, 1] }); plain([u1, v0], [u1, v1], LOW, Z(z)); plain([u0, v0], [u1, v0], LOW, Z(z)); plain([u1, v1], [u0, v1], LOW, Z(z)); }
// The hall on the south side, and the large one toward the hill and the north.
hall(-3, 6, -23.2, -12.6, LOW, Z(11.02), { roof: Z(10.78) }); hall(-22.6, 6, 0.8, 44.6, LOW, Z(11.42), { roof: Z(11.2), sides: [1, 0, 1, 1] }); hall(-22.6, -12.6, -1.6, 1.4, LOW, Z(10.9), { roof: Z(10.7) });
plain([6, 0.8], [6, 44.6], LOW, Z(11.42)); plain([6, 44.6], [-22.6, 44.6], LOW, Z(11.42), [5, 10, 15, 20, 25].map((u) => ({ u, wide: 1.1, z0: Z(8.4), z1: Z(10.2) }))); plain([-22.6, 44.6], [-22.6, 0.8], LOW, Z(11.42), [6, 13, 20, 27, 34].map((u) => ({ u, wide: 1.1, z0: Z(9.6), z1: Z(10.7) })));
for (const [u, v, w, d, h] of [[-15, 32, 2.6, 1.8, 0.9], [-9, 24, 1.6, 1.6, 0.7], [-2, 36, 2.2, 1.4, 0.8]]) { block(SHADE, u - w / 2, u + w / 2, v - d / 2, v + d / 2, Z(11.1), Z(11.2 + h)); }

// ---- The porch ----

const P = [22.2, 28.9, -7.1, 7.1], roofTop = Z(10.5), under = Z(9.42);
{ const r = ring(...P); k.prism(WHITE, r, under, roofTop - 0.42, { base: true }); k.molding(TRIM, r, [[0, under], [0, roofTop - 0.42], [0.22, roofTop - 0.4], [0.22, roofTop], [-0.35, roofTop + 0.01]]); k.flat(ROOF, k.inset(r, 0.3), roofTop); k.prism(SHADE, k.inset(r, 0.6), under - 0.02, under + 0.1, { base: true }); }
block("stone #cfc9bd", P[0], P[1] + 0.3, P[2] - 0.2, P[3] + 0.2, LOW, G);
for (let i = 0; i < 6; i++) for (const u of i === 0 || i === 5 ? [P[1] - 0.55, P[0] + 2.2] : [P[1] - 0.55]) { const v = P[2] + 0.55 + (i * (P[3] - P[2] - 1.1)) / 5; block(WHITE, u - 0.34, u + 0.34, v - 0.34, v + 0.34, G, under); block(TRIM, u - 0.42, u + 0.42, v - 0.42, v + 0.42, G, G + 0.3); block(TRIM, u - 0.42, u + 0.42, v - 0.42, v + 0.42, under - 0.22, under); for (const [a, b] of [[[u + 0.34, v - 0.34], [u + 0.34, v + 0.34]], [[u + 0.34, v + 0.34], [u - 0.34, v + 0.34]], [[u - 0.34, v - 0.34], [u + 0.34, v - 0.34]]]) { const w = k.wall(WHITE, a, b, G, under); w.block(TAN, 0.26, 0.42, under - 0.85, under - 0.3, 0.02); w.block(TRIM, 0.31, 0.37, under - 0.8, under - 0.35, 0.03); } }
for (const v of [-4.8, 0, 4.8]) { k.prism("lamp #ffe2b0", rect(25.6, v, 0.7, 0.7), under - 0.1, under - 0.03, { base: true }); }
// Lamps in the floor of the roofs throw light up the tower and the arms after dark.
for (const [u, v] of [[9, 8.8], [9, -8.8], [15.2, 3.6], [15.2, -3.6], [15.2, 0]]) { block(BRONZE, u - 0.2, u + 0.2, v - 0.2, v + 0.2, Z(10.35), Z(10.6)); block("lamp #fff0d0", u - 0.15, u + 0.15, v - 0.15, v + 0.15, Z(10.6), Z(10.63)); }
k.s.turn(TURN); k.save(out);
