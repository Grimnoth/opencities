// The Filene Center at Wolf Trap National Park for the Performing Arts, near Tysons, Virginia: an open theater of Douglas fir, built again in 1984 after a fire.
// Roof heights and plan are from the laser scan. The National Park Service gives the stage tower (125 feet) and the stage opening (70 by 44 feet 8 inches). Shapes and colors are from the open photos in SOURCES.md.
// `s` runs from the lawn to the back of the stage and `t` across, in meters from the front of the stage. Height 0 is the ground beside the stage.
//   node site/scripts/art/tysons-filene-center.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(); if (!out) throw new Error("Say where to save it.");
const WOOD = "wood #a5653c", DEEP = "wood #7d4a2c", PALE = "wood #b98a5c", ROOF = "metal #4d5653", FLAT = "stone #a9a69d", COLUMN = "stone #d3cab8", DARK = "stone #2b2724", SEAT = "wood #6a3f2b", FLOOR = "stone #8f877b", RAIL = "wood #93806a";
const A = (-26.2 * Math.PI) / 180, X0 = 2.25, Y0 = -2.15, UP = 9, LOW = -4, C = 2.5;
const P = (s, t) => [X0 + s * Math.cos(A) - t * Math.sin(A), Y0 + s * Math.sin(A) + t * Math.cos(A)], V = (s, t, z) => [...P(s, t), z + UP];
/** A box between two values of s and two of t, with heights as in the scan. */
const box = (m, s0, s1, t0, t1, z0, z1) => k.prism(m, [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], z0 + UP, z1 + UP, { base: true });
/** Upright boards along a wall, every `each` meters. */
const ribs = (a, b, z0, z1, each, m = DEEP, wide = 0.28) => { const w = k.wall(WOOD, P(...a), P(...b), z0 + UP, z1 + UP), n = Math.round(w.long / each); for (let i = 0; i <= n; i++) { const u = Math.min(w.long - wide / 2, Math.max(wide / 2, (w.long * i) / n)); w.block(m, u - wide / 2, u + wide / 2, z0 + UP, z1 + UP, 0.3); } return w; };
const around = (s0, s1, t0, t1, z0, z1, each) => { for (const [a, b] of [[[s0, t0], [s1, t0]], [[s1, t0], [s1, t1]], [[s1, t1], [s0, t1]], [[s0, t1], [s0, t0]]]) ribs(a, b, z0, z1, each).done(); };

// The stage tower, with its opening to the seats and the tall dark slot on its side.
const T0 = -16.5, T1 = 25.5, S1 = 21.5;
for (const [a, b] of [[[0.8, T0], [S1, T0]], [[S1, T0], [S1, T1]], [[S1, T1], [0.8, T1]]]) { const w = ribs(a, b, LOW - 9, 30.5, 1.9); if (a[1] === T1) w.block(DARK, 8.5, 10.6, 8 + UP, 30 + UP, 0.34); w.done(); }
{ const w = k.wall(WOOD, P(0.8, T1), P(0.8, T0), LOW - 9 + UP, 30.5 + UP), m = T1 - C, h = 10.67; w.window(m, 1, 5.6 + UP, 2 * h, { deep: 3, glass: DARK, frame: DEEP, bars: 1, bar: 0.25 }); for (let u = 1; u < w.long; u += 1.9) w.block(DEEP, u - 0.14, u + 0.14, 21 + UP, 30.5 + UP, 0.3); w.done(); }
k.flat(FLAT, [P(1, T0), P(S1, T0), P(S1, T1), P(1, T1)], 26.4 + UP); for (const [s0, s1, t0, t1, z] of [[1, 3.4, T0, T1, 30], [17.5, 20, -10, 9, 29.6], [5, 15, -2, 5, 27.6]]) box(s0 === 1 ? WOOD : FLAT, s0, s1, t0, t1, 26, z);
for (const [s0, s1, t0, t1] of [[1, S1, T0, T0 + 0.5], [1, S1, T1 - 0.5, T1], [S1 - 0.5, S1, T0, T1]]) box(WOOD, s0, s1, t0, t1, 26, 30.5);

// The low rooms beside and behind it.
around(1, 22, -29, T0, LOW - 9, 2.4, 2.2); k.flat(FLAT, [P(1, -29), P(22, -29), P(22, T0), P(1, T0)], 2.3 + UP); around(1, 22, T1, 32, LOW - 9, 2.4, 2.2); k.flat(FLAT, [P(1, T1), P(22, T1), P(22, 32), P(1, 32)], 2.3 + UP);
around(S1, 31, -30, 32, LOW - 9, 7.8, 2.4); k.flat(ROOF, [P(S1, -30.5), P(31, -30.5), P(31, 32.5), P(S1, 32.5)], 8.1 + UP); box(ROOF, S1, 31, -30.4, 32.4, 7.6, 8.05); box(WOOD, S1, 24.5, -10, 24, 8, 12.6);
around(31, 39, -29, 31, LOW - 9, 3, 2.4); k.quad(ROOF, V(39.8, 32, 2.8), V(30.9, 32, 7.9), V(30.9, -30, 7.9), V(39.8, -30, 2.8)); k.quad(ROOF, V(39.8, -30, 2.3), V(39.8, 32, 2.3), V(39.8, 32, 2.8), V(39.8, -30, 2.8));
for (const [t, f] of [[-29, 1], [31, 0]]) { const q = [V(31, t, 2.9), V(39, t, 2.9), V(31, t, 7.6)]; k.tri(WOOD, ...(f ? q : q.reverse())); }
// The long hall at the back: low edges, a slope on both sides and a level top.
around(31, 57, -13, 16.5, LOW - 9, 3.4, 2.4);
{ const line = [[-14, 3.1], [-4, 8.2], [7.5, 8.2], [17.5, 3.1]]; for (let i = 0; i < 3; i++) { const [[a, y], [b, z]] = [line[i], line[i + 1]]; k.quad(ROOF, V(30.9, a, y), V(58, a, y), V(58, b, z), V(30.9, b, z)); } const e = [[-13, 3.3], [16.5, 3.3], [7.5, 7.9], [-4, 7.9]].map(([t, z]) => V(57, t, z)); k.quad(WOOD, ...e); for (let i = 0; i < 3; i++) k.bar(DEEP, V(58, ...line[i]), V(58, ...line[i + 1]), 0.3, 0.5); }

// The roof over the seats: one raised panel in the middle and a folded wing on each side, open below.
const wing = (q) => [[-43.2, C + q * 11.2, 9.9], [-31.8, C + q * 33, 9.6], [0.8, C + q * 16.8, 18], [0.8, C + q * 11.2, 20]];
const slab = (corners, thick, m = ROOF) => { const top = corners.map((c) => V(...c)), low = corners.map(([s, t, z]) => V(s, t, z - thick)), n = corners.length, u = [top[1], top[2], top[0]], up = (u[0][0] - u[2][0]) * (u[1][1] - u[2][1]) - (u[0][1] - u[2][1]) * (u[1][0] - u[2][0]) > 0, ring = up ? [...top] : [...top].reverse(), under = up ? [...low] : [...low].reverse(); for (let i = 1; i + 1 < n; i++) { k.tri(m, ring[0], ring[i], ring[i + 1]); k.tri(PALE, under[0], under[i + 1], under[i]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.quad(m, under[i], under[j], ring[j], ring[i]); } };
for (const q of [-1, 1]) { slab(wing(q), 0.9); const [a, b, c, d] = wing(q); for (let i = 1; i < 7; i++) { const f = i / 7, mix = (p, r) => p.map((v, n) => v + (r[n] - v) * f); k.bar(ROOF, V(...mix(a, d)), V(...mix(b, c)), 0.25, 0.3); } }
slab([[-44, C - 11.6, 11.6], [0.8, C - 11.6, 21.2], [0.8, C + 11.6, 21.2], [-44, C + 11.6, 11.6]], 1.5); for (let i = -3; i <= 3; i++) k.bar(ROOF, V(-43.9, C + i * 3.3, 11.65), V(0.8, C + i * 3.3, 21.25), 0.25, 0.25);

// Tall fins of wood carry the edges. The gaps between them are open.
for (const q of [-1, 1]) for (let i = 0; i <= 7; i++) {
  const f = i / 7, s = -31 + f * 31, t = C + q * (31.6 - f * 15.6), high = 8.6 + f * 8.3, low = -5 - f * 8, a = P(s - 0.55, t - q * 1.6), b = P(s + 0.55, t - q * 1.6), c = P(s + 0.55, t + q * 0.5), d = P(s - 0.55, t + q * 0.5), foot = P(s + 0.55, t - q * 0.4), foot2 = P(s - 0.55, t - q * 0.4), ring = q > 0 ? [a, b, c, d] : [d, c, b, a], base = q > 0 ? [foot2, foot, c, d] : [d, c, foot, foot2];
  k.skin(WOOD, [[base, low + UP], [ring, high + UP]]);
}
// The balcony goes around the back of the seats, on round columns.
{
  const outer = [[-17, C - 24.2], [-29.8, C - 30.2], [-40.6, C - 11.5], [-40.6, C + 11.5], [-29.8, C + 30.2], [-17, C + 24.2]], inner = [[-14, C - 17], [-25.5, C - 21], [-31.5, C - 8.5], [-31.5, C + 8.5], [-25.5, C + 21], [-14, C + 17]];
  for (let i = 0; i < 5; i++) {
    const [a, b, c, d] = [outer[i], outer[i + 1], inner[i + 1], inner[i]], w = k.wall(WOOD, P(...b), P(...a), 0.8 + UP, 4.3 + UP), n = Math.round(w.long / 2.6), turned = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
    const g = turned ? [a, b, c, d] : [d, c, b, a]; const side = turned ? w : k.wall(WOOD, P(...a), P(...b), 0.8 + UP, 4.3 + UP);
    for (let j = 0; j < n; j++) { const u = (side.long * (j + 0.5)) / n, h = side.long / n / 2; if (j % 4 === 1) side.block(PALE, u - h + 0.15, u + h - 0.15, 1.2 + UP, 4 + UP, 0.12); side.block(DEEP, u - h - 0.1, u - h + 0.1, 0.8 + UP, 4.3 + UP, 0.2); }
    side.done(); k.skin(DEEP, [[g.map((p) => P(...p)), 0.8 + UP], [g.map((p) => P(...p)), 1 + UP]], { base: true }); k.flat(FLOOR, g.map((p) => P(...p)), 4.3 + UP);
    const front = k.wall(WOOD, P(...(turned ? c : d)), P(...(turned ? d : c)), 0.8 + UP, 5.2 + UP); front.done();
    const m = Math.round(side.long / 1.1); for (let j = 0; j <= m; j++) { const p = side.p((side.long * j) / m, 0, 0.05); k.bar(RAIL, [p[0], p[1], 4.3 + UP], [p[0], p[1], 5.5 + UP], 0.1, 0.1); } for (const z of [4.9, 5.5]) k.bar(RAIL, side.p(0, z + UP, 0.05), side.p(side.long, z + UP, 0.05), 0.16, 0.14);
  }
  for (const [s, t] of [[-39.4, C - 10.4], [-39.4, C + 10.4], [-31, C - 26.5], [-31, C + 26.5], [-30.5, C - 7], [-30.5, C + 7], [-22, C - 19.5], [-22, C + 19.5]]) { const [x, y] = P(s, t); k.lathe(COLUMN, x, y, [[0.55, LOW - 6 + UP], [0.55, 1 + UP]], 16); }
  for (const q of [-1, 1]) for (const s of [-39, -29]) { const t = C + q * (s === -39 ? 10.6 : 27), [x, y] = P(s, t); k.lathe(WOOD, x, y, [[0.42, 4.3 + UP], [0.42, (s === -39 ? 10.6 : 9) + UP]], 10); }
  // A footbridge on each side, from the balcony to the hill.
  for (const q of [-1, 1]) { const a = P(-32, C + q * 29), b = P(-42, C + q * 50), long = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [-d[1], d[0]]; k.bar(RAIL, [...a, 1.3 + UP], [...b, 1.3 + UP], 3.2, 0.5); for (const e of [-1.5, 1.5]) { const o = ([x, y], z) => [x + n[0] * e, y + n[1] * e, z + UP]; for (const z of [2.1, 2.7]) k.bar(RAIL, o(a, z), o(b, z), 0.14, 0.12); for (let u = 0; u <= long; u += 1.6) { const p = [a[0] + d[0] * u, a[1] + d[1] * u]; k.bar(RAIL, o(p, 1.5), o(p, 2.7), 0.1, 0.1); } } for (const u of [0.3, 0.65]) { const p = [a[0] + d[0] * long * u, a[1] + d[1] * long * u]; k.lathe(COLUMN, ...p, [[0.35, LOW - 6 + UP], [0.35, 1.2 + UP]], 10); } }
}
// Rows of seats down to the stage.
for (let i = 0; i < 20; i++) { const s = -38 + i * 1.75, half = i < 5 ? 13 + i * 2.6 : 25 - (i - 5) * 0.8, z = -4.2 - i * 0.2; box(FLOOR, s, s + 1.75, C - half, C + half, -12, z); for (const [a, b] of [[-half + 0.5, -7.5], [-6, 6], [7.5, half - 0.5]]) box(SEAT, s + 0.5, s + 1.1, C + a, C + b, z, z + 0.85); }
k.save(out);
