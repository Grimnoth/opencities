// Three landmarks of Reno: the Reno Arch over Virginia Street, the Pioneer Center with its golden dome, and the Fleischmann Planetarium with its curved roof.
// Places and heights come from OpenStreetMap and the public domain USGS 3DEP laser scan of 2017. The arch and the Pioneer Center also follow the photos on Wikimedia Commons that SOURCES.md lists.
//   node site/scripts/art/reno-landmarks.mjs arch|pioneer|planetarium OUT.glb
import { strokes } from "./deco-letters.mjs";
import { lift } from "./reno.mjs";
import { gon, kit, rect } from "./temple-kit.mjs";

const [what, out] = process.argv.slice(2), { abs, atan2, cos, hypot, max, PI, sin } = Math, TAU = 2 * PI, k = kit(), bar = k.bar;
if (!out) throw new Error("Say which one, and where to save it.");
k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);

/** The Reno Arch. `u` runs along it to the east, `v` through it to the north. */
function arch() {
  const A = (15.1 * PI) / 180, P = (u, v, z) => [u * cos(A) - v * sin(A), u * sin(A) + v * cos(A), z], BLUE = "paint #223a8c", SILVER = "metal #c9ced3", DARK = "metal #55595e", STONE = "stone #26272a", WORD = "neon #cfd2d6";
  /** A flat shape with thickness, from an outline of [u, up], counterclockwise as seen from the south. */
  const plate = (m, ring, v0, v1, edge = m) => { for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; k.quad(edge, P(b[0], v0, b[1]), P(a[0], v0, a[1]), P(a[0], v1, a[1]), P(b[0], v1, b[1])); } };
  const strip = (m, low, high, v0, v1, edge = m) => { for (let i = 0; i + 1 < low.length; i++) { const [a, b, c, d] = [low[i], low[i + 1], high[i + 1], high[i]]; k.quad(m, P(a[0], v0, a[1]), P(b[0], v0, b[1]), P(c[0], v0, c[1]), P(d[0], v0, d[1])); k.quad(m, P(b[0], v1, b[1]), P(a[0], v1, a[1]), P(d[0], v1, d[1]), P(c[0], v1, c[1])); } plate(edge, [...low, ...[...high].reverse()], v0, v1, edge); };
  // The two towers: on each side of the board an upright leg, and a second one that joins its top in a quarter circle.
  for (const s of [-1, 1]) {
    for (const [v0, v1] of [[-0.98, -0.6], [0.6, 0.98]]) {
      const n = 12, inner = [], outer = []; outer.push([6.2, 0.9], [6.2, 12.9]); inner.push([6.78, 0.9], [6.78, 12.05]); for (let i = 1; i <= n; i++) { const a = PI / 2 - (i / n) * (PI / 2); outer.push([6.2 + 2.3 * cos(a), 10.4 + 2.5 * sin(a)]); inner.push([6.78 + 1.14 * cos(a), 10.4 + 1.65 * sin(a)]); } outer.push([8.5, 0.9]); inner.push([7.92, 0.9]);
      const f = (l) => l.map(([u, z]) => [s * u, z]); s > 0 ? strip(SILVER, f(inner), f(outer), v0, v1, "metal #aeb4ba") : strip(SILVER, f(outer), f(inner), v0, v1, "metal #aeb4ba");
    }
    k.prism(DARK, rect(...P(s * 7.35, 0, 0).slice(0, 2), 0.42, 0.5, 15.1), 0.8, 11.4); const c = P(s * 7.35, 0, 0);
    for (const [w, d, z0, z1] of [[3, 2.9, -0.3, 0.34], [2.8, 2.65, 0.34, 0.6], [2.55, 2.35, 0.6, 0.92]]) k.prism(STONE, rect(c[0], c[1], w, d, 15.1), z0, z1);
  }
  // The board across the street, with its slogan on both sides.
  const N = 40, top = (u) => 7.1 - 1.42 * (u / 8.3) ** 2, us = Array.from({ length: N + 1 }, (_, i) => -8.3 + (16.6 * i) / N), low = (u) => { const t = max(0, abs(u) - 7.3); return top(u) - 1.62 + t * 1.45; }, at = (f) => us.map((u) => [u, f(u)]), cut = (f) => (u) => max(low(u), f(u));
  strip(BLUE, at((u) => low(u) + 0.2 * (abs(u) < 7.6)), at((u) => max(low(u) + 0.2 * (abs(u) < 7.6), top(u) - 0.24)), -1.16, 1.16); strip(SILVER, at(cut((u) => top(u) - 0.24)), at(top), -1.24, 1.24); strip(SILVER, at(low), at((u) => low(u) + 0.2 * (abs(u) < 7.6) + 0.02), -1.22, 1.22);
  for (const s of [-1, 1]) strokes(k, WORD, "THE BIGGEST LITTLE CITY IN THE WORLD", 0.72, (a, b) => { const u = a * 0.985, slope = atan2(-2 * 1.42 * u, 8.3 ** 2), w = u - sin(slope) * b, z = top(u) - 1.2 + b * cos(slope); return s < 0 ? P(w, -1.175, z) : P(-w, 1.175, z); }, { gap: 0.2, thick: 0.16, deep: 0.05 });
  // The panel over it in three plain steps, the city's name, and a plain ball on a pole.
  for (const [w, z0, z1, d] of [[6.15, 6.05, 7.2, 0.6], [4.5, 7.2, 9, 0.61], [3.62, 9, 11.1, 0.62]]) k.prism(BLUE, rect(0, 0, 2 * w, 2 * d, 15.1), z0, z1, { base: true });
  for (const s of [-1, 1]) strokes(k, WORD, "RENO", 2.5, (a, b) => (s < 0 ? P(a, -0.66, 7.95 + b) : P(-a, 0.66, 7.95 + b)), { gap: 0.26, thick: 0.17, deep: 0.08 });
  const n = 10, R = 0.85, Z = 13.1; k.bar(SILVER, P(0, 0, 11), P(0, 0, Z), 0.12);
  k.skin(SILVER, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI - PI / 2; return [gon(0, 0, max(0.01, R * cos(a)), 16), Z + R * sin(a)]; }));
}

/** The Pioneer Center: a shallow dome of folded golden panels on five points, with walls of dark glass under it and the stage house behind. */
function pioneer() {
  const C = [-2.4, -0.4], tips = [[20.5, -7.4], [12.1, 19.3], [-16.8, 19.1], [-25.3, -8.1], [-2.7, -24.2]], up = lift([39.52429, -119.8114], 1371.4), dome = (x, y) => 11.3 - ((x + 1.9) ** 2 + (y + 0.3) ** 2) / 66, GOLD = ["gold #c5a552", "gold #b8984a", "gold #d0b264"], WHITE = "concrete #ebe8e1", FLOOR = -0.8, edge = (i, t) => { const [a, b] = [tips[i], tips[(i + 1) % 5]], p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = [p[0] - C[0], p[1] - C[1]], q = 1 + (0.62 * sin(t * PI) * 2.6) / hypot(...d); return [C[0] + d[0] * q, C[1] + d[1] * q]; };
  const n = 9, spot = (i, r, c) => { if (!r) return C; const e = edge(i, c / r), t = (r / n) * 0.985; return [C[0] + (e[0] - C[0]) * t, C[1] + (e[1] - C[1]) * t]; }, z = (p, h = 0) => [...p, dome(...p) + h];
  for (let i = 0; i < 5; i++) for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) for (const t of [[spot(i, r, c), spot(i, r + 1, c), spot(i, r + 1, c + 1)], ...(c < r ? [[spot(i, r, c), spot(i, r + 1, c + 1), spot(i, r, c + 1)]] : [])]) { const m = [0, 1].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3), top = z(m, 0.42); for (let j = 0; j < 3; j++) k.tri(GOLD[(i + r + c + j) % 3], z(t[j]), z(t[(j + 1) % 3]), top); }
  const N = 28, foot = (t) => FLOOR + 3.55 * sin(t * PI) ** 0.75; for (let i = 0; i < 5; i++) for (let j = 0; j < N; j++) {
    const [a, b] = [j / N, (j + 1) / N], [p, q] = [edge(i, a), edge(i, b)], inn = (e, t) => [C[0] + (e[0] - C[0]) * t, C[1] + (e[1] - C[1]) * t], hi = (e) => dome(...e) + 0.12;
    k.quad(WHITE, [...p, foot(a)], [...q, foot(b)], [...q, hi(q)], [...p, hi(p)]); k.quad(WHITE, [...p, hi(p)], [...q, hi(q)], [...inn(q, 0.965), hi(q)], [...inn(p, 0.965), hi(p)]); k.quad("concrete #d8d5cd", [...inn(p, 0.93), foot(a)], [...inn(q, 0.93), foot(b)], [...q, foot(b)], [...p, foot(a)]);
    const g = 0.92, [r, s] = [inn(p, g), inn(q, g)]; if (foot(a) > FLOOR + 0.3 || foot(b) > FLOOR + 0.3) { k.quad("glass #23292d", [...r, FLOOR - 1.5], [...s, FLOOR - 1.5], [...s, max(foot(b), FLOOR) + 0.4], [...r, max(foot(a), FLOOR) + 0.4]); if (j % 2) k.bar("metal #3a3d40", [...r, FLOOR - 0.5], [...r, foot(a) + 0.2], 0.09); }
  }
  k.prism("concrete #d6d1c5", [[20.8, -8.1], [33.8, -3.9], [24.5, 24.5], [11.5, 20.3]], -3, 16.2, { cap: false }); k.flat("dull #a9a69e", [[20.8, -8.1], [33.8, -3.9], [24.5, 24.5], [11.5, 20.3]], 15.7);
  raise(up);
}

/** The planetarium: one curved sheet of roof, high at the south and low along both sides, over walls of glass and stone. */
function planetarium() {
  const z = (x, y) => { let t = 0, i = 0; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4 - a; b++) t += FIT[i++] * (x / 20) ** a * (y / 20) ** b; return t; };
  const ring = [[-9.2, -13.1], [-10.8, -8.1], [-12.4, -3.2], [-14, 1.8], [-12.8, 6.2], [-9.7, 9.6], [-7, 12.6], [-4.2, 15.6], [-1.4, 18.6], [0.4, 19.8], [2.4, 20.3], [4.7, 20.1], [6.6, 19.4], [8.3, 18.1], [9.5, 16.6], [10.8, 12.5], [12.1, 8.4], [13.4, 4.3], [14.6, 0.4], [15, -3.6], [11.2, -7.3], [8.5, -10.1], [5.7, -12.8], [2.5, -15.9], [0.5, -17.3], [-1.8, -18.2], [-3.7, -18.2], [-5.8, -17.7], [-7.6, -16.6], [-8.5, -15.1]], C = [0.4, 0.6], at = (p, t) => [C[0] + (p[0] - C[0]) * t, C[1] + (p[1] - C[1]) * t], WHITE = "concrete #e9e6dd", n = 10, up = lift([39.54588, -119.8194], 1406.4);
  for (let i = 0; i < ring.length; i++) { const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; for (let j = 0; j < n; j++) { const [t, s] = [j / n, (j + 1) / n], q = (p, r, h = 0) => { const e = at(p, r); return [...e, z(...e) + h]; }; if (!j) k.tri(WHITE, q(a, 0), q(a, s), q(b, s)); else k.quad(WHITE, q(a, t), q(a, s), q(b, s), q(b, t)); if (j > 6) k.quad("concrete #d5d2c9", q(a, t, -0.4), q(b, t, -0.4), q(b, s, -0.4), q(a, s, -0.4)); }
    k.quad(WHITE, [...a, z(...a) - 0.4], [...b, z(...b) - 0.4], [...b, z(...b)], [...a, z(...a)]); const [c, d] = [at(a, 0.88), at(b, 0.88)]; k.quad(b[1] < -11 || a[1] < -11 ? "glass #3b4850" : "stone #b8a58c", [...c, -4], [...d, -4], [...d, z(...d) - 0.35], [...c, z(...c) - 0.35]); if (a[1] < -11) k.bar("metal #75797c", [...c, -1], [...c, z(...c) - 0.4], 0.12); }
  // The two low walls that reach out at the sides.
  for (const r of [[[-21.1, 0.8], [-13.6, 1.9], [-12.6, 6.2], [-17.1, 7.2], [-18.6, 4.7]], [[13.6, -4.6], [19.2, -8], [18.6, -0.9], [14.6, -1]]]) k.prism("stone #a8957c", r, -4, 4.6);
  raise(up);
}
function raise(up) { for (const list of k.s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] += up; }
// The roof's heights in the scan, as one smooth surface over its outline.
const FIT = [9.12, -3.422, 2.048, 0.094, -0.011, 0.126, 4.36, -0.183, -0.351, -7.225, 0.649, 1.178, -0.202, -0.668, 1.324];

({ arch, pioneer, planetarium })[what]();
k.save(out);
