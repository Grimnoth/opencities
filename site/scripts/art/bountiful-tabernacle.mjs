// The Bountiful Tabernacle, from 1863: a white Greek Revival meetinghouse with a columned porch, a two-stage tower with a balustrade and five spires, and the low brick wings around it.
// Its plan comes from OpenStreetMap. The roofs, eaves and tower steps come from the public domain USGS 3DEP laser scan of 2013. The front follows a public domain photo listed in SOURCES.md, and the tall side windows a public domain photo from about 1870.
// Typical, not recorded: the back walls of the wings and their windows.
//   node site/scripts/art/bountiful-tabernacle.mjs OUT.glb
import { gon, kit, rect } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, cos, max, PI, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-tabernacle.mjs OUT.glb");
export const SPOT = [40.888865, -111.879424];
const k = kit(), g = grounds("us/bountiful", SPOT).ground, Z = g(-21.5, 0), LOW = -5;
const STUCCO = "paint #e9e8e6", TRIM = "paint #efecdf", WOOD = "paint #f3f3f0", SHADE = "paint #dedbcd", BRICK = "brick #dfd8c6", ROOF = "slate #6d7275", STEP = "stone #c3b39b", GLASS = "glass #39444c", DARK = "dull #2a2d2f", IRON = "metal #232628", LOUVER = "paint #9da1a1", BRONZE = "metal #3b3129";
// Bars get their faces the right way around, so they catch the light.
const bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
const z = (v) => v + Z, box = (m, x0, x1, y0, y1, a, b) => k.prism(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z(a), z(b), { base: a > 0.3 });

// ---- Roofs ----

/** A gabled roof over a box, with a thin edge. `along` is the way its ridge runs: "x" or "y". `ends` says which gables stand free. */
function roof(x0, x1, y0, y1, along, eave, ridge, { over = 0.35, thick = 0.22, m = ROOF, trim = TRIM } = {}) {
  const X = along === "x", [a0, a1, b0, b1] = X ? [x0, x1, y0, y1] : [y0, y1, x0, x1], mid = (b0 + b1) / 2, slope = (ridge - eave) / (b1 - mid), p = (a, b, h) => (X ? [a, b, z(h)] : [b, a, z(h)]), face = (mm, ...q) => (X ? k.quad(mm, ...q) : k.quad(mm, ...q.reverse()));
  const A0 = a0 - over, A1 = a1 + over;
  for (const s of [-1, 1]) {
    const e = mid + s * (b1 - mid + over), he = eave - slope * over, q = [p(A0, e, he + thick), p(A1, e, he + thick), p(A1, mid, ridge + thick), p(A0, mid, ridge + thick)]; face(m, ...(s < 0 ? q : q.reverse()));
    const u = [p(A0, e, he), p(A1, e, he), p(A1, mid, ridge), p(A0, mid, ridge)]; face(trim, ...(s < 0 ? u.reverse() : u));
    const v = [p(A0, e, he), p(A1, e, he), p(A1, e, he + thick), p(A0, e, he + thick)]; face(trim, ...(s < 0 ? v : v.reverse()));
    for (const [a, f] of [[A0, -1], [A1, 1]]) { const w = [p(a, e, he), p(a, mid, ridge), p(a, mid, ridge + thick), p(a, e, he + thick)]; face(trim, ...(s * f > 0 ? w : w.reverse())); }
  }
}
/** The triangle of wall under a gable. `side` is the way it looks along the ridge: -1 or 1. */
const gable = (m, at, b0, b1, eave, ridge, along, side) => { const c = (b0 + b1) / 2, t = along === "x" ? [[at, b0, z(eave)], [at, b1, z(eave)], [at, c, z(ridge)]] : [[b1, at, z(eave)], [b0, at, z(eave)], [c, at, z(ridge)]]; k.tri(m, ...(side > 0 ? t : t.reverse())); };
/** Small square teeth under a cornice, between two spots at any slope. */
function teeth(m, a, b, out, size, every) { const n = round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / every); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = a.map((v, j) => v + (b[j] - v) * t); k.box(m, p[0] + (out[0] * size) / 2, p[1] + (out[1] * size) / 2, abs(out[0]) ? size : size * 0.8, abs(out[1]) ? size : size * 0.8, p[2] - size, p[2]); } }

// ---- The meetinghouse ----

const X0 = -13.4, X1 = 14, Y = 7.65, EAVE = 9.75, RIDGE = 14.15, front = k.wall(STUCCO, [X0, Y], [X0, -Y], z(LOW), z(EAVE), { top: (u) => z(EAVE + (RIDGE - EAVE) * (1 - abs(u - Y) / Y)) });
// u runs from the north corner to the south one. The two pairs of doors under the porch, the tablet between them, and the fans above.
for (const s of [-1, 1]) front.window(Y + s * 3.02, z(2.22), z(5.0), 2.1, { arch: "flat", deep: 0.3, glass: TRIM, frame: TRIM, bars: 2, rows: 0, bar: 0.07, jamb: TRIM });
front.window(Y, z(10.75), z(10.76), 1.95, { arch: "round", rise: 0.62, deep: 0.22, glass: GLASS, frame: TRIM, bars: 1, bar: 0.06, jamb: TRIM });
front.window(Y, z(12.25), z(12.72), 0.8, { deep: 0.14, glass: DARK, frame: TRIM, bars: 1, bar: 0.05 });
front.done();
{ const p = (u, h, o = 0) => front.p(u, z(h), o); // The fan's rays, the panels of the doors, the tablet and its frame.
  for (let i = 1; i < 8; i++) { const a = (i / 8) * PI, d = [cos(a) * 0.93, sin(a) * 0.93 * 0.62]; k.bar(TRIM, p(Y + d[0] * 0.3, 10.76 + d[1] * 0.3, -0.16), p(Y + d[0], 10.76 + d[1], -0.16), 0.04); } front.block(TRIM, Y - 1.15, Y + 1.15, z(10.6), z(10.74), 0.1);
  for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map((v) => (v / 12) * PI); k.bar(TRIM, p(Y + cos(a) * 1.05, 10.76 + sin(a) * 1.05 * 0.66, 0.02), p(Y + cos(b) * 1.05, 10.76 + sin(b) * 1.05 * 0.66, 0.02), 0.12, 0.1); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const c = Y + s * 3.02 + t * 0.52; for (const [a, b] of [[2.42, 3.2], [3.36, 4.14], [4.28, 4.86]]) for (const q of [-0.21, 0.21]) { front.block(SHADE, c + q - 0.15, c + q + 0.15, z(a), z(b), -0.285, { back: -0.32 }); front.block(TRIM, c + q - 0.1, c + q + 0.1, z(a + 0.06), z(b - 0.06), -0.27, { back: -0.3 }); } }
  for (const s of [-1, 1]) { const c = Y + s * 3.02; k.bar(BRONZE, p(c, 2.3, -0.2), p(c, 4.95, -0.2), 0.05); for (const t of [-1, 1]) { k.bar(IRON, p(c + t * 0.13, 3.1, -0.2), p(c + t * 0.13, 3.55, -0.2), 0.045); front.block(TRIM, c + t * 1.3 - 0.2, c + t * 1.3 + 0.2, z(2.22), z(5.08), 0.09); } front.block(TRIM, c - 1.6, c + 1.6, z(5.08), z(5.3), 0.13); front.block(TRIM, c - 1.7, c + 1.7, z(5.3), z(5.38), 0.2); }
  front.block(BRONZE, Y - 0.3, Y + 0.3, z(3.85), z(4.4), 0.05); front.block(BRONZE, Y - 0.22, Y + 0.22, z(4.4), z(4.5), 0.05);
  // Broad flat strips at the corners, and the ends of the cornice that turn in under the gable.
  for (const [u0, u1] of [[0, 1.55], [2 * Y - 1.55, 2 * Y]]) { front.block(STUCCO, u0, u1, z(LOW), z(EAVE - 0.95), 0.05); front.block(TRIM, u0, u1, z(EAVE - 0.95), z(EAVE - 0.5), 0.1); front.course(TRIM, u0 - (u0 ? 0 : 0.45), u1 + (u0 ? 0.45 : 0), [[0.1, z(EAVE - 0.52)], [0.2, z(EAVE - 0.4)], [0.24, z(EAVE - 0.22)], [0.45, z(EAVE - 0.12)], [0.5, z(EAVE + 0.06)], [0.05, z(EAVE + 0.16)]]); teeth(TRIM, p(u0 + 0.05, EAVE - 0.26, 0.2), p(u1 - 0.05, EAVE - 0.26, 0.2), [-1, 0], 0.14, 0.27); }
  front.block(STUCCO, 0, 2 * Y, z(LOW), z(1.9), 0.09); }
// The raking cornice, with its row of teeth.
for (const s of [-1, 1]) { const at = (o, h, d) => [X0 - o, s * (Y + 0.35 - d * (Y + 0.35)), z(EAVE - 0.05 + (RIDGE - EAVE + 0.35) * d + h)]; for (const [o0, h0, o1, h1] of [[0, -0.62, 0.1, -0.6], [0.1, -0.6, 0.12, -0.36], [0.12, -0.36, 0.42, -0.24], [0.42, -0.24, 0.48, 0.05]]) { const q = [at(o0, h0, 0), at(o0, h0, 1), at(o1, h1, 1), at(o1, h1, 0)]; k.quad(TRIM, ...(s > 0 ? q : q.reverse())); } teeth(TRIM, at(0.12, -0.36, 0.06), at(0.12, -0.36, 0.985), [-1, 0], 0.15, 0.3); }
for (const s of [-1, 1]) {
  // The long sides: three tall windows of small panes, of which the third stands over the roof of the wing.
  const w = s > 0 ? k.wall(STUCCO, [X1, Y], [X0, Y], z(LOW), z(EAVE)) : k.wall(STUCCO, [X0, -Y], [X1, -Y], z(LOW), z(EAVE)), at = (x) => (s > 0 ? X1 - x : x - X0);
  for (const x of [-8.1, -2.6]) { w.window(at(x), z(3.5), z(8), 1.35, { deep: 0.28, glass: GLASS, frame: WOOD, bars: 4, rows: 7, bar: 0.05, sill: 0.14, jamb: TRIM }); w.block(TRIM, at(x) - 0.92, at(x) + 0.92, z(8.02), z(8.26), 0.1); for (const q of [-1, 1]) w.block(TRIM, at(x) + q * 0.79 - 0.1, at(x) + q * 0.79 + 0.1, z(3.5), z(8.02), 0.06); }
  w.done(); w.block(STUCCO, 0, w.long, z(LOW), z(1.9), 0.09);
  w.block(TRIM, 0, w.long, z(EAVE - 0.95), z(EAVE - 0.5), 0.08); w.course(TRIM, 0, w.long, [[0.08, z(EAVE - 0.52)], [0.2, z(EAVE - 0.4)], [0.24, z(EAVE - 0.26)], [0.42, z(EAVE - 0.16)], [0.46, z(EAVE + 0.02)], [0.05, z(EAVE + 0.2)]]); teeth(TRIM, [X0, s * (Y + 0.2), z(EAVE - 0.28)], [X1, s * (Y + 0.2), z(EAVE - 0.28)], [0, s], 0.14, 0.28);
}
roof(X0, X1, -Y, Y, "x", EAVE, RIDGE, { over: 0.44, thick: 0.2 });

// ---- The porch ----

const P0 = -16.25, PY = 5.2, FLOOR = 2.2;
box(STEP, P0 - 0.05, X0, -PY - 0.1, PY + 0.1, LOW, FLOOR);
for (let i = 0; i < 14; i++) box(STEP, P0 - 0.05 - (14 - i) * 0.31, P0, -6.6, 6.6, i ? FLOOR * (i / 14) - 0.3 : LOW, (FLOOR * (i + 0.5)) / 14.5);
for (const y of [-6.75, 6.75]) box(STUCCO, P0 - 0.2, X0, y - 0.18, y + 0.18, LOW, FLOOR - 0.05);
for (const y of [-6.45, -2.2, 2.2, 6.45]) { const n = 9, p = (i, h) => [P0 - 0.2 - (4.2 * i) / n, y, z(FLOOR * (1 - i / n) + h)]; for (const h of [0.5, 0.92]) k.bar(IRON, p(0, h), p(n, h), 0.045); for (const i of [0, 3, 6, 9]) k.bar(IRON, p(i, 0), p(i, 0.94), 0.05); }
// Four round columns that taper, on low bases, and half ones against the wall.
const column = (x, y, r) => { k.box(TRIM, x, y, r * 2.7, r * 2.7, z(FLOOR), z(FLOOR + 0.12)); k.lathe(TRIM, x, y, [[r * 1.22, z(FLOOR + 0.12)], [r * 1.22, z(FLOOR + 0.2)], [r * 1.02, z(FLOOR + 0.26)], [r, z(FLOOR + 1.2)], [r * 0.84, z(5.2)], [r * 0.98, z(5.22)], [r * 0.98, z(5.27)], [r * 0.86, z(5.29)], [r * 1.12, z(5.4)]], 22); k.box(TRIM, x, y, r * 2.5, r * 2.5, z(5.4), z(5.5)); };
for (const y of [-4.82, -1.68, 1.68, 4.82]) column(P0 + 0.38, y, 0.29); for (const y of [-4.82, 4.82]) k.box(TRIM, X0 - 0.08, y, 0.3, 0.52, z(FLOOR), z(5.5));
{ const r = [[P0 + 0.08, -PY], [X0, -PY], [X0, PY], [P0 + 0.08, PY]]; k.prism(TRIM, r, z(5.5), z(6.06), { base: true }); k.molding(TRIM, r, [[0, z(6.02)], [0.1, z(6.1)], [0.12, z(6.24)], [0.34, z(6.32)], [0.38, z(6.46)], [0, z(6.56)]]); k.molding(TRIM, r, [[0, z(5.72)], [0.05, z(5.74)], [0.05, z(5.78)], [0, z(5.8)]]);
  teeth(TRIM, [P0 + 0.0, -PY, z(6.22)], [P0 + 0.0, PY, z(6.22)], [-1, 0], 0.12, 0.24); for (const s of [-1, 1]) teeth(TRIM, [P0 + 0.1, s * (PY + 0.08), z(6.22)], [X0, s * (PY + 0.08), z(6.22)], [0, s], 0.12, 0.24);
  // Its gable, with a second fan.
  const w = k.wall(STUCCO, [P0 + 0.12, PY], [P0 + 0.12, -PY], z(6.5), z(6.5), { top: (u) => z(6.5 + 2.72 * (1 - abs(u - PY) / PY)) }); w.window(PY, z(7.2), z(7.22), 1.6, { arch: "round", rise: 0.66, deep: 0.16, glass: GLASS, frame: TRIM, bars: 1, bar: 0.05, jamb: TRIM }); w.done(); w.block(TRIM, PY - 1.05, PY + 1.05, z(7.06), z(7.18), 0.08); for (const s of [-1, 1]) w.block(TRIM, PY + s * 0.98 - 0.1, PY + s * 0.98 + 0.1, z(6.58), z(7.08), 0.06);
  for (let i = 1; i < 8; i++) { const a = (i / 8) * PI, d = [cos(a) * 0.76, sin(a) * 0.76 * 0.66], q = (t) => w.p(PY + d[0] * t, z(7.22 + d[1] * t), -0.1); k.bar(TRIM, q(0.28), q(1), 0.035); } for (let i = 0; i < 12; i++) { const q = (v) => { const a = (v / 12) * PI; return w.p(PY + cos(a) * 0.88, z(7.22 + sin(a) * 0.88 * 0.72), 0.02); }; k.bar(TRIM, q(i), q(i + 1), 0.11, 0.09); }
  w.block(TRIM, PY - 0.11, PY + 0.11, z(7.74), z(8.06), 0.09);
  for (const s of [-1, 1]) { const at = (o, h, d) => [P0 + 0.12 - o, s * (PY + 0.3) * (1 - d), z(6.42 + 2.95 * d + h)]; for (const [o0, h0, o1, h1] of [[0, -0.42, 0.07, -0.4], [0.07, -0.4, 0.09, -0.24], [0.09, -0.24, 0.32, -0.14], [0.32, -0.14, 0.36, 0.06]]) { const q = [at(o0, h0, 0.03), at(o0, h0, 1), at(o1, h1, 1), at(o1, h1, 0.03)]; k.quad(TRIM, ...(s > 0 ? q : q.reverse())); } teeth(TRIM, at(0.09, -0.24, 0.1), at(0.09, -0.24, 0.98), [-1, 0], 0.12, 0.25); }
  roof(P0 + 0.1, X0, -PY, PY, "x", 6.5, 9.3, { over: 0.32, thick: 0.14 }); }
for (const y of [-3, 3]) { k.box(IRON, P0 + 1.5, y, 0.22, 0.22, z(5.38), z(5.5)); k.box("lamp #ffe9c4", P0 + 1.5, y, 0.3, 0.3, z(5.14), z(5.38)); }

// ---- The tower ----

const TX = -10.4, sq = (h) => rect(TX, 0, 2 * h, 2 * h);
/** Four sides of one stage: `draw(w, long)` puts things on each. */
const sides = (h, low, high, m, draw) => { const r = sq(h); for (let i = 0; i < 4; i++) { const w = k.wall(m, r[i], r[(i + 1) % 4], z(low), z(high)); draw(w, 2 * h); w.done(); } };
// Boards at the foot, and a ledge over them.
sides(2.46, 9.5, 14.62, WOOD, (w, l) => { for (let h = 11; h < 14.5; h += 0.2) w.course(WOOD, 0, l, [[0, z(h)], [0.035, z(h + 0.02)], [0.004, z(h + 0.2)]]); }); k.molding(WOOD, sq(2.46), [[0, z(14.4)], [0.06, z(14.44)], [0.16, z(14.6)], [0.16, z(14.7)], [-0.2, z(14.76)]]);
// The first stage: paired pilasters, and a round panel on each side where a clock could be.
sides(2.2, 14.7, 16.75, WOOD, (w, l) => { for (const c of [0.24, 0.8, l - 0.8, l - 0.24]) { w.block(WOOD, c - 0.17, c + 0.17, z(14.76), z(16.3), 0.09); w.block(WOOD, c - 0.21, c + 0.21, z(14.76), z(14.92), 0.13); w.block(WOOD, c - 0.21, c + 0.21, z(16.18), z(16.3), 0.13); } const c = l / 2, n = 32, q = (v, r) => w.p(c + r * cos((v / n) * TAU), z(15.52 + r * sin((v / n) * TAU)), 0.05); for (let i = 0; i < n; i++) k.bar(WOOD, q(i, 0.64), q(i + 1, 0.64), 0.09, 0.09); for (const [a, b] of [[[c - 0.86, 14.92], [c - 0.86, 16.12]], [[c - 0.86, 16.12], [c + 0.86, 16.12]], [[c + 0.86, 16.12], [c + 0.86, 14.92]], [[c + 0.86, 14.92], [c - 0.86, 14.92]]]) k.bar(SHADE, w.p(a[0], z(a[1]), 0.02), w.p(b[0], z(b[1]), 0.02), 0.05); });
k.molding(WOOD, sq(2.2), [[0, z(16.3)], [0.13, z(16.34)], [0.13, z(16.72)], [0.2, z(16.76)], [0.22, z(16.9)], [0.46, z(17)], [0.5, z(17.14)], [0.5, z(17.2)], [-0.5, z(17.26)]]);
/** Curled brackets in pairs under an eave. */
const brackets = (h, top, out, size, list) => { const r = sq(h); for (let i = 0; i < 4; i++) { const w = k.wall(WOOD, r[i], r[(i + 1) % 4], z(top - 1), z(top)); for (const u of list(2 * h)) { w.block(WOOD, u - size / 2, u + size / 2, z(top - size * 2.1), z(top), out, { lean: -out * 0.45 }); } } };
brackets(2.33, 16.98, 0.2, 0.13, (l) => [0.2, 0.42, 0.78, 1, l / 2 - 0.11, l / 2 + 0.11, l - 1, l - 0.78, l - 0.42, l - 0.2]);
k.flat(ROOF, sq(2.6), z(17.24));
// The balustrade, with a small urn on each corner.
{ const h = 2.42, r = sq(h); for (let i = 0; i < 4; i++) { const a = r[i], b = r[(i + 1) % 4], q = (t, v) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z(v)]; k.bar(WOOD, q(0, 17.4), q(1, 17.4), 0.09); k.bar(WOOD, q(0, 17.96), q(1, 17.96), 0.11, 0.08); for (let j = 1; j < 17; j++) { const [x, y] = q(j / 17, 0); k.lathe(WOOD, x, y, [[0.035, z(17.42)], [0.06, z(17.56)], [0.03, z(17.72)], [0.04, z(17.94)]], 6, { cap: false }); } k.box(WOOD, ...a, 0.2, 0.2, z(17.22), z(18.04)); k.box(WOOD, ...a, 0.26, 0.26, z(18.04), z(18.1)); k.lathe(WOOD, ...a, [[0.05, z(18.1)], [0.1, z(18.2)], [0.08, z(18.28)], [0.02, z(18.42)]], 8); } }
// The belfry: louvers, pilasters, and the deep cornice that carries the spires.
sides(1.56, 17.2, 20.3, WOOD, (w, l) => { const c = l / 2; w.window(c, z(18.02), z(19.2), 0.62, { deep: 0.16, glass: LOUVER, frame: WOOD, bars: 1, bar: 0.05 }); for (let h = 18.1; h < 19.15; h += 0.13) w.course(LOUVER, c - 0.29, c + 0.29, [[-0.15, z(h)], [-0.07, z(h + 0.02)], [-0.15, z(h + 0.12)]]); w.block(WOOD, c - 0.45, c + 0.45, z(19.24), z(19.36), 0.09); for (const u of [0.18, 0.62, l - 0.62, l - 0.18]) { w.block(WOOD, u - 0.13, u + 0.13, z(17.24), z(19.72), 0.08); w.block(WOOD, u - 0.17, u + 0.17, z(19.6), z(19.74), 0.12); } });
k.molding(WOOD, sq(1.56), [[0, z(19.74)], [0.1, z(19.78)], [0.1, z(20.1)], [0.17, z(20.16)], [0.2, z(20.36)], [0.4, z(20.5)], [0.44, z(20.72)], [0.46, z(20.94)], [-0.4, z(21)]]); brackets(1.66, 20.44, 0.17, 0.1, (l) => Array.from({ length: 11 }, (_, i) => 0.12 + ((l - 0.24) * i) / 10)); k.flat(WOOD, sq(1.7), z(20.97));
// Five spires: four slender ones at the corners and the tall one in the middle.
const spire = (x, y, r, low, tip) => { const w = (q) => rect(x, y, q * 2, q * 2); k.box(WOOD, x, y, r * 2.3, r * 2.3, z(low), z(low + 0.12)); k.skin(WOOD, [[w(r), z(low + 0.1)], [w(r * 0.62), z(low + (tip - low) * 0.4)], [w(r * 0.6), z(low + (tip - low) * 0.41)], [w(0.012), z(tip)]]); };
for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) spire(TX + i * 1.3, j * 1.3, 0.32, 20.96, 24.1); spire(TX, 0, 0.66, 20.96, 26.6);

// ---- The chapel behind it, and the low brick wings ----

/** Brick walls around a box, with small shuttered windows along the sides that stand free. */
function block(x0, x1, y0, y1, high, free = "", { every = 5.2, size = [1, 1.35], sill = 2.1, m = BRICK } = {}) {
  const c = { s: [[x0, y0], [x1, y0]], e: [[x1, y0], [x1, y1]], n: [[x1, y1], [x0, y1]], w: [[x0, y1], [x0, y0]] };
  for (const [side, [a, b]] of Object.entries(c)) { const w = k.wall(m, a, b, z(LOW), z(high)); if (free.includes(side)) { const n = max(1, round(w.long / every)); if (w.long > 3) for (let i = 0; i < n; i++) { const u = (w.long * (i + 0.5)) / n; w.window(u, z(sill), z(sill + size[1]), size[0], { deep: 0.14, glass: GLASS, frame: WOOD, bars: 3, rows: size[1] > 2 ? 5 : 2, bar: 0.05, sill: 0.1 }); w.block(TRIM, u - size[0] / 2 - 0.14, u + size[0] / 2 + 0.14, z(sill + size[1]), z(sill + size[1] + 0.14), 0.05); for (const q of [-1, 1]) w.block(TRIM, u + q * (size[0] / 2 + 0.07) - 0.07, u + q * (size[0] / 2 + 0.07) + 0.07, z(sill), z(sill + size[1]), 0.04); } w.block(TRIM, 0, w.long, z(high - 0.32), z(high), 0.08); } w.done(); }
}
// The large chapel: two roofs that cross.
block(13, 40.7, -9.5, 9.5, 9.1, "e", { every: 4.7, size: [1.2, 3.4], sill: 3.4 }); block(14.9, 33.8, -14.9, 14.5, 8.5, "ns", { every: 4.7, size: [1.2, 3.4], sill: 4.6 });
roof(13, 40.7, -9.5, 9.5, "x", 9.1, 13.9); roof(14.9, 33.8, -14.9, 14.5, "y", 8.5, 13.95); gable(BRICK, 40.7, -9.5, 9.5, 9.1, 13.9, "x", 1); gable(BRICK, 14.5, 14.9, 33.8, 8.5, 13.95, "y", 1); gable(BRICK, -14.9, 14.9, 33.8, 8.5, 13.95, "y", -1);
const E = 4.85, R = 7.35;
for (const s of [-1, 1]) {
  const [f, b] = s > 0 ? ["n", "s"] : ["s", "n"], Yb = (y0, y1) => (s > 0 ? [y0, y1] : [-y1, -y0]), wing = (x0, x1, y0, y1, along, free, ends, o) => { const [a, c] = Yb(y0, y1); block(x0, x1, a, c, E, free, o); roof(x0, x1, a, c, along, E, R); for (const e of ends) gable(BRICK, e === "w" ? x0 : e === "e" ? x1 : e === f ? (s > 0 ? c : a) : (s > 0 ? a : c), along === "x" ? a : x0, along === "x" ? c : x1, E, R, along, e === "e" || e === "n" ? 1 : -1); };
  wing(5.4, 15.9, 15, 33, "y", `w${f}e`, [f]); wing(9, 38, 15.2, 24.5, "x", f, []); wing(32.2, 43, 12, 31, "y", `${f}ew`, [f]);
  // The entrance to the wing, with a gable of its own that faces the street.
  const [a, c] = Yb(8.7, 21.25), m = (a + c) / 2, w = k.wall(BRICK, [2.55, c], [2.55, a], z(LOW), z(4.9), { top: (u) => z(4.9 + 3.1 * (1 - abs(u - (c - a) / 2) / ((c - a) / 2))) }), mid = (c - a) / 2;
  w.window(mid, z(1.05), z(4), 3.3, { deep: 1.1, glass: GLASS, frame: BRONZE, bars: 4, rows: 1, bar: 0.07, jamb: TRIM }); w.done(); for (const q of [-1, 1]) { w.block(TRIM, mid + q * 1.92 - 0.27, mid + q * 1.92 + 0.27, z(1), z(4.05), 0.12); const L = mid + q * 3, p = w.p(L, z(3), 0.3); k.box(IRON, p[0], p[1], 0.1, 0.1, z(2.75), z(3.1)); k.box("lamp #ffe9c4", p[0], p[1], 0.24, 0.24, z(3.1), z(3.5)); k.skin(IRON, [[rect(p[0], p[1], 0.44, 0.44), z(3.5)], [rect(p[0], p[1], 0.06, 0.06), z(3.74)]]); k.bar(IRON, w.p(L, z(2.85), 0), w.p(L, z(2.85), 0.3), 0.05); }
  w.block(TRIM, mid - 2.25, mid + 2.25, z(4.05), z(4.34), 0.14); w.block(TRIM, mid - 2.35, mid + 2.35, z(4.34), z(4.44), 0.22); for (const [u0, u1] of [[0, 1.9], [2 * mid - 1.9, 2 * mid]]) w.course(TRIM, u0, u1, [[0, z(4.62)], [0.12, z(4.68)], [0.3, z(4.84)], [0.32, z(4.98)], [0, z(5.04)]]);
  for (const q of [-1, 1]) { const at = (o, h, d) => [2.55 - o, m + q * (mid + 0.3) * (1 - d), z(4.84 + 3.2 * d + h)]; for (const [o0, h0, o1, h1] of [[0, -0.34, 0.07, -0.3], [0.07, -0.3, 0.28, -0.12], [0.28, -0.12, 0.34, 0.08]]) { const t = [at(o0, h0, 0), at(o0, h0, 1), at(o1, h1, 1), at(o1, h1, 0)]; k.quad(TRIM, ...(q > 0 ? t : t.reverse())); } }
  block(3.7, 14.9, a, c, 4.9, f, { every: 6 }); roof(2.55, 15.2, a, c, "x", 4.9, 8, { over: 0.32 }); gable(ROOF, 15.3, a, c, 4.9, 8, "x", 1);
  for (let i = 0; i < 6; i++) box(STEP, 2.5 - (6 - i) * 0.32, 2.6, m - 2.2, m + 2.2, i ? 0.1 : LOW, 0.17 * (i + 1)); for (const q of [-1, 1]) { const p = (i, h) => [2.4 - 1.9 * i, m + q * 2.1, z(1.02 - 1 * i + h)]; k.bar(IRON, p(0, 0.9), p(1, 0.9), 0.045); k.bar(IRON, p(0, 0), p(0, 0.92), 0.045); k.bar(IRON, p(1, 0), p(1, 0.92), 0.045); }
}
block(37.4, 47.1, -17.6, 17.2, E, "ens"); roof(37.4, 47.1, -17.6, 17.2, "y", E, R); gable(BRICK, 17.2, 37.4, 47.1, E, R, "y", 1); gable(BRICK, -17.6, 37.4, 47.1, E, R, "y", -1);
void gon; void sin;
k.save(out, { crease: 40 });
