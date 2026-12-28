// Plac Nowy in Kraków: the round market hall of brick with twelve sides, a ring under a wide low roof around a taller middle with a glass lantern, and the stalls around it.
// The plan and the stalls follow OpenStreetMap, and the hall's roofs GUGiK's open LoD2 model. The windows, the piers and the entrance were measured in photos, scaled by those roofs.
// In meters from the middle of the hall, in a frame turned 8 degrees counterclockwise, so that a corner points along x.
//   node site/scripts/art/plac-nowy.mjs plac-nowy.glb
import { writeFileSync } from "node:fs";
import { at, fabric } from "./krakow-fabric.mjs";
import { COLORS, kazimierz } from "./krakow-kazimierz.mjs";

const [file = "plac-nowy.glb"] = process.argv.slice(2);
if (file === "--at") { console.log(at("plac-nowy")); process.exit(); }
const BRICK = "brick #b5673c", STONE = "stone #cbbd9f", ROOF = "tile #4b4744", RIB = "tile #3b3836", TIN = "copper #6d7371", SEAM = "copper #595f5d", GUTTER = "copper #4f7a64", WOOD = "wood #4b3a2c", GREEN = "metal #2f5a45", RED = "metal #8f4a45", GRAY = "metal #6a6d6c", CREAM = "plaster #d9d3ae", { GLASS, IRON, BLACK } = COLORS, LOW = -1;
const b = fabric("plac-nowy", { low: LOW, eave: STONE, glass: GLASS, bar: IRON, frame: null, lid: RIB }), { g, s, xyz } = b, { slope } = kazimierz(b), { PI, cos, sin, hypot, atan2 } = Math;
const corner = (r, i, y) => { const a = (i * PI) / 6; return y === undefined ? [r * cos(a), r * sin(a)] : [r * cos(a), r * sin(a), y]; }, R = 13.8, H = 3.95, DOOR = 6;
/** A ring of twelve roof pieces from radius a to radius c. */
const ring = (m, line, a, ya, c, yc, o = {}) => { for (let i = 0; i < 12; i++) slope(m, line, [corner(a, i, ya), corner(a, i + 1, ya), corner(c, i + 1, yc), corner(c, i, yc)], { pitch: 0.7, under: 0.12, ...o }); };

// ————— The ring of shops.
for (let i = 0; i < 12; i++) {
  const f = g.side(corner(R, i), corner(R, i + 1)), door = i === DOOR, at4 = door ? [-2.45, 2.45] : [-2.4, -0.8, 0.8, 2.4];
  g.wall(BRICK, f, f.a, f.b, LOW, H, 0, at4.map((u) => ({ ...b.box(f, u, 0.95, 1.05, 2.75, { frame: null, deep: 0.22, lights: 3, cross: 0.6 }), arch: true, rise: 0.12 })));
  g.block(STONE, f, f.a, f.b, LOW, 0.7, 0, 0.1);
  for (const u of at4) { g.block(STONE, f, u - 0.6, u + 0.6, 0.94, 1.05, 0, 0.14); for (const e of [-1, 1]) { g.block(STONE, f, u + e * 0.58 - 0.12, u + e * 0.58 + 0.12, 2.5, 2.82, 0, 0.05); g.block(STONE, f, u + e * 0.55 - 0.08, u + e * 0.55 + 0.08, 1.5, 1.75, 0, 0.04); } g.slab(STONE, f, [[u - 0.09, 2.7], [u + 0.09, 2.7], [u + 0.14, 3.1], [u - 0.14, 3.1]], 0, 0.07); for (let k = -1; k <= 1; k++) g.block(IRON, f, u + k * 0.24 - 0.012, u + k * 0.24 + 0.012, 1.9, 2.65, -0.12, -0.09); if ((i * 7 + Math.round(u * 5)) % 4 === 0) g.pane("paint #2f6a55", f, u - 0.44, u + 0.44, 1.08, 1.95, -0.14); }
  g.block(BRICK, f, f.a, f.b, 3.3, 3.42, 0, 0.06);
  // A pier at the corner, with a stepped cap of stone. Its two halves meet on the corner.
  for (const [u0, u1] of [[f.a, f.a + 0.3], [f.b - 0.3, f.b]]) { g.block(STONE, f, u0, u1, LOW, 0.85, 0, 0.5); g.block(BRICK, f, u0, u1, 0.85, 2.3, 0, 0.42); g.block(STONE, f, u0, u1, 2.3, 2.45, 0, 0.5); g.block(BRICK, f, u0, u1, 2.45, 2.9, 0, 0.26); const q = (u, y, d) => f.at(u, y, d); s.quad(STONE, q(u0, 2.9, 0.34), q(u1, 2.9, 0.34), q(u1, 3.25, 0), q(u0, 3.25, 0)); s.quad(STONE, q(u0, 2.45, 0.5), q(u1, 2.45, 0.5), q(u1, 2.7, 0.24), q(u0, 2.7, 0.24)); }
  // Brackets of wood under the wide eave.
  for (const u of [f.a + 0.15, -1.6, 0, 1.6, f.b - 0.15]) { if (door && Math.abs(u) < 1.5) continue; s.bar(WOOD, f.at(u, 2.95, 0.05), f.at(u, 3.5, 1.05), 0.1); s.bar(WOOD, f.at(u, 3.78, 0), f.at(u, 3.5, 1.5), 0.1, 0.14); }
  if (door) {
    // The entrance steps out of the ring, under a gable of its own.
    const W = 1.35, D = 1.9, T = 4.35, P = { ...f, at: (u, y, d = 0) => f.at(u, y, d + D) }, m = [f.at(-W, 0, D), f.at(W, 0, D), f.at(W, 0, 0), f.at(-W, 0, 0)].map((p) => [p[0], -p[2]]);
    g.wall(BRICK, P, -W, W, LOW, T, 0, [{ u0: -0.75, u1: 0.75, y0: LOW, y1: 2.7, deep: 1.1, arch: true, rise: 0.4, side: BRICK, fill: (h, e) => { g.pane("wood #6b3a26", P, -0.75, 0.75, LOW, 2.7, e); g.pane(GLASS, P, -0.5, 0.5, 0.9, 2, e + 0.02); g.pane(CREAM, P, -0.75, 0.75, 2.15, 2.7, e + 0.02); } }]);
    for (const [p, q] of [[1, 2], [3, 0]]) { const w = g.side(m[p], m[q]); g.wall(BRICK, w, w.a, w.b, LOW, T, 0, []); g.block(STONE, w, w.a, w.b, LOW, 0.8, 0, 0.08); }
    for (const e of [-1, 1]) { g.block(STONE, P, e * 1.05 - 0.32, e * 1.05 + 0.32, LOW, 0.8, 0, 0.1); g.block(IRON, P, e * 1.02 - 0.03, e * 1.02 + 0.03, 3, 3.7, 0.05, 0.1); g.scroll(IRON, P, [e * 1.02, 3.05], 0.13, 0.04, 0.09, { turn: e }); g.slab(STONE, P, [[e * 0.95 - 0.2, 2.45], [e * 0.95 + 0.2, 2.45], [e * 0.95 + 0.2, 2.85], [e * 0.95 - 0.2, 2.85]], 0, 0.06); }
    g.slab(STONE, P, [[-0.12, 2.7], [0.12, 2.7], [0.17, 3.15], [-0.17, 3.15]], 0, 0.1); for (const e of [-3, -2, -1, 1, 2, 3]) g.slab("brick #cc7f4c", P, [[e * 0.2 - 0.07, 2.66 - Math.abs(e) * 0.06], [e * 0.2 + 0.07, 2.66 - Math.abs(e) * 0.06], [e * 0.24 + 0.08, 3 - Math.abs(e) * 0.07], [e * 0.24 - 0.08, 3 - Math.abs(e) * 0.07]], 0, 0.04);
    g.slab(BRICK, P, [[-W, T], [W, T], [0, T + 0.5]], -0.3, 0); const j = (u, y, d) => f.at(u, y, d); for (const e of [-1, 1]) { const a = [j(e * (W + 0.2), T, D + 0.2), j(0, T + 0.62, D + 0.2), j(0, T + 0.62, -1.8), j(e * (W + 0.2), T, -1.8)]; s.quad(ROOF, ...a); s.quad(ROOF, ...[...a].reverse()); g.ribbon(STONE, P, e > 0 ? [[0, T + 0.56], [W + 0.2, T - 0.04]] : [[-W - 0.2, T - 0.04], [0, T + 0.56]], 0.14, 0, 0.2); }
  }
}
// ————— The ring's low roof, with a gutter, and the taller middle.
ring(ROOF, RIB, 15.6, 3.5, 12, 4.62, { under: 0.1 }); ring(ROOF, RIB, 12, 4.62, 9.6, 3.95, { under: 0.1 }); for (let i = 0; i < 12; i++) { s.bar(GUTTER, xyz(corner(15.65, i), 3.46), xyz(corner(15.65, i + 1), 3.46), 0.14, 0.14); s.bar(RIB, xyz(corner(15.6, i), 3.55), xyz(corner(12, i), 4.67), 0.12, 0.08); s.bar(RIB, xyz(corner(12, i), 4.67), xyz(corner(12, i + 1), 4.67), 0.16, 0.08); }
for (const [i, r] of [[1, 12.2], [4, 11.6], [7, 12.3], [9, 11.5], [11, 12.2]]) { const a = ((i + 0.4) * PI) / 6; s.box(GRAY, r * cos(a), -r * sin(a), 0.7, 0.7, 4.3, 5.35); s.box(BLACK, r * cos(a), -r * sin(a), 0.8, 0.8, 5.35, 5.43); }
for (let i = 0; i < 12; i++) { const f = g.side(corner(7.7, i), corner(7.7, i + 1)); g.wall(CREAM, f, f.a, f.b, LOW, 5, 0, [b.box(f, 0, 3, 4.1, 4.75, { frame: null, lights: 6 })]); const n = g.side(corner(9.8, i + 1), corner(9.8, i)); g.wall(CREAM, n, n.a, n.b, LOW, 3.95, 0, []); const l = g.side(corner(1.75, i), corner(1.75, i + 1)); g.wall(CREAM, l, l.a, l.b, 6.5, 8.35, 0, [b.box(l, 0, 0.6, 7, 8.1, { frame: null, lights: 2, cross: 0.6, deep: 0.08 })]); }
ring(TIN, SEAM, 8.2, 4.85, 1.7, 6.8, { pitch: 0.6 }); for (let i = 0; i < 12; i++) { s.bar(SEAM, xyz(corner(8.2, i), 4.9), xyz(corner(1.7, i), 6.85), 0.1, 0.07); const a = corner(2.15, i, 8.3), c = corner(2.15, i + 1, 8.3); s.tri(TIN, xyz(a, 8.3), xyz(c, 8.3), [0, 8.9, 0]); s.tri(SEAM, xyz(c, 8.2), xyz(a, 8.2), [0, 8.3, 0]); s.bar(SEAM, xyz(a, 8.27), xyz(c, 8.27), 0.08, 0.12); } g.turned(IRON, 0, 0, [[0.1, 8.8], [0.06, 9.1], [0.13, 9.2], [0.05, 9.35], [0.02, 10]], 8);

// ————— The stalls. Their corners are OpenStreetMap's, east and north of the hall's middle.
const turn = ([x, y]) => { const a = (-8 * PI) / 180; return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; };
/** The four corners in order, starting so that the first side is a long one. */
const four = (l) => { const p = l.map(turn), area = p.reduce((q, [x, y], i) => q + x * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * y, 0); if (area < 0) p.reverse(); const d = (i) => hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]); return d(0) >= d(1) ? p : [...p.slice(1), p[0]]; };
const mid = (a, c, t = 0.5) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
for (const [i, l] of [[[17.5, -13.6], [19.3, -18.3], [23.6, -16.6], [21.7, -12]], [[0.6, -20.3], [2.5, -24.8], [7.3, -22.8], [5.4, -18.3]], [[-16.2, -27.3], [-14.4, -31.7], [-9.4, -29.7], [-11.2, -25.2]], [[22.4, -0.7], [26.9, 1.1], [25.1, 5.7], [20.6, 3.9]], [[6.3, -18], [8.1, -22.5], [13, -20.5], [11.2, -16]], [[11.8, -15.8], [13.6, -20.3], [18.5, -18.4], [16.7, -13.9]], [[-5, -22.7], [-3.2, -27.2], [1.8, -25.1], [-0.1, -20.6]], [[-10.6, -25], [-8.8, -29.5], [-3.8, -27.4], [-5.7, -23]], [[-28.8, 8], [-25.6, 4.3], [-21.6, 7.8], [-24.7, 11.5]], [[-24.2, 12], [-21, 8.3], [-17, 11.9], [-20.1, 15.5]], [[-19.6, 16], [-16.4, 12.4], [-12.3, 15.9], [-15.5, 19.5]]].entries()) {
  const p = four(l), c = mid(p[0], p[2]), inn = p.map((q) => mid(c, q, 0.76)), W = [CREAM, "plaster #cfd3c4", "plaster #c9b98f"][i % 3];
  for (let k = 0; k < 4; k++) { const f = g.side(inn[k], inn[(k + 1) % 4]), a = p[k], z = p[(k + 1) % 4]; g.wall(W, f, f.a, f.b, LOW, 2.7, 0, [k % 2 ? b.box(f, 0, 1.6, 1.05, 2.25, { frame: null, deep: 0.12, lights: 3 }) : { ...b.box(f, -0.5, 1.7, 1.05, 2.25, { frame: null, deep: 0.12, lights: 3 }) }]); g.block(GREEN, f, f.a, f.b, LOW, 0.95, 0, 0.05); if (!(k % 2)) g.pane(GREEN, f, 0.75, 1.5, 0, 2.2, 0.02); g.block(WOOD, f, (k % 2 ? 0 : -0.5) - 1, (k % 2 ? 0 : -0.5) + 1, 0.98, 1.05, 0, 0.3); slope(ROOF, RIB, [[...a, 2.45], [...z, 2.45], [...c, 3.75]], { pitch: 0.45, under: 0.1 }); s.bar(RIB, xyz(a, 2.5), xyz(c, 3.8), 0.1, 0.07); s.bar(GREEN, xyz(mid(c, a, 0.94), LOW), xyz(mid(c, a, 0.94), 2.45), 0.09); }
}
// Long open roofs on green posts, over tables.
for (const [i, l] of [[[-12.9, 21.1], [-11, 19.1], [6.5, 35.3], [4.6, 37.3]], [[11.6, 25.6], [9.1, 24.6], [15.5, 9.4], [17.9, 10.4]], [[-8.6, 18.7], [-6.7, 16.7], [5, 27.7], [3.1, 29.7]], [[13.3, 34.1], [10.8, 33.1], [19.8, 10.6], [22.3, 11.6]]].entries()) {
  const p = four(l), a = mid(p[0], p[3]), z = mid(p[1], p[2]), M = i % 2 ? RED : ROOF, D = i % 2 ? "metal #7a3d39" : RIB, long = hypot(z[0] - a[0], z[1] - a[1]), n = Math.round(long / 2.9);
  slope(M, D, [[...p[0], 2.3], [...p[1], 2.3], [...z, 2.95], [...a, 2.95]], { pitch: 0.4, under: 0.07 }); slope(M, D, [[...p[2], 2.3], [...p[3], 2.3], [...a, 2.95], [...z, 2.95]], { pitch: 0.4, under: 0.07 }); s.bar(D, xyz(a, 2.98), xyz(z, 2.98), 0.16, 0.07);
  for (let k = 0; k <= n; k++) { const t = 0.02 + (0.96 * k) / n, u = mid(mid(p[0], p[1], t), mid(p[3], p[2], t), 0.12), v = mid(mid(p[0], p[1], t), mid(p[3], p[2], t), 0.88); for (const q of [u, v]) s.bar(GREEN, xyz(q, LOW), xyz(q, 2.35), 0.09); s.bar(GREEN, xyz(u, 2.3), xyz(v, 2.3), 0.07); s.bar(GREEN, xyz(mid(u, v), 2.3), xyz(mid(u, v), 2.9), 0.07); if (k < n) { const w = 0.98 / n, A = (e, d) => mid(mid(p[0], p[1], t + w * e), mid(p[3], p[2], t + w * e), d), e0 = [0.12, 0.88]; const [q0, q1, q2, q3] = [A(e0[0], 0.25), A(e0[1], 0.25), A(e0[1], 0.75), A(e0[0], 0.75)]; s.quad(k % 3 ? WOOD : GREEN, xyz(q0, 0.85), xyz(q1, 0.85), xyz(q2, 0.85), xyz(q3, 0.85)); s.quad(BLACK, xyz(q3, 0.79), xyz(q2, 0.79), xyz(q1, 0.79), xyz(q0, 0.79)); for (const q of [q0, q1, q2, q3]) s.bar(IRON, xyz(q, LOW), xyz(q, 0.82), 0.05); } }
}
g.finish(file, b.turn, writeFileSync);
