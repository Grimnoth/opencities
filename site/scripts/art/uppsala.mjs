// Uppsala's landmarks, drawn in code and put on the map as 3D models: the cathedral, the castle, Gustavianum and the church of Gamla Uppsala.
// Plans are from OpenStreetMap. Proportions and colors are estimated from openly licensed photos, listed in SOURCES.md in its folder.
// Run with: node site/scripts/art/uppsala.mjs [cathedral|castle|gustavianum|church]. Run it after npm run new and uppsala-mounds.mjs.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lightShape } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { plan } from "./plan.mjs";
import { farShape } from "./stockholm-kit.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math, folder = fileURLToPath(new URL("../../../places/se/uppsala/", import.meta.url)), json = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const { center } = json("place.json"), { from } = project(center), wanted = process.argv[2], SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/uppsala.mjs";
const latLon = ([x, y]) => { const p = from([x, y]); return [p.lat, p.lon].map((v) => Math.round(v * 1e7) / 1e7); };
const BRICK = "brick #935f4f", PALE = "stone #cfc6b6", ROOF = "metal #3d4144", PANE = "glass #39444a", DARK = "paint #231f1c", GOLD = "gold #c9a045";
/** A building's own drawing board. Spots are meters east and north of `m`, its middle in meters from the map's center. */
const board = (m) => { const o = m.map((v) => v * 2), b = plan(o), L = (u, v) => [o[0] + 2 * u, o[1] + 2 * v]; return { o, b, L, at: (u, v, z) => b.at(L(u, v), z), rect: (u0, u1, v0, v1) => [L(u0, v0), L(u1, v0), L(u1, v1), L(u0, v1)] }; };
const cross = (b, c, z, tall, w = 0.22) => { b.bar(GOLD, c, z, c, z + tall, w); b.bar(GOLD, [c[0], c[1] - tall * 0.55], z + tall * 0.65, [c[0], c[1] + tall * 0.55], z + tall * 0.65, w); };

// ---------------------------------------------------------------- the cathedral
// The outline from OpenStreetMap, without the west towers.
const CHURCH = [[-40, 18], [-37.5, 18], [-37.5, 19.5], [-35.5, 19.5], [-35.5, 18], [-31, 18], [-31, 19.5], [-29, 19.5], [-29, 18], [-24.5, 18], [-24.5, 19.5], [-22, 19.5], [-22, 18], [-18, 18], [-18, 19.5], [-16, 19.5], [-16, 18], [-11, 18], [-11, 22.5], [9.5, 22.5], [9.5, 21.5], [13.5, 21.5], [13.5, 24], [16, 24], [16, 21.5], [20, 21.5], [20, 24], [22, 24], [22, 21.5], [26, 21.5], [26, 23.5], [28.5, 23.5], [28.5, 21.5], [34, 21], [34.5, 23.5], [36.5, 22.5], [35.5, 20.5], [38.5, 19], [39.5, 16.5], [42.5, 16.5], [43.5, 19], [45.5, 18], [44.5, 16], [47, 14], [49, 15], [50, 13], [47.5, 11.5], [47.5, 8.5], [50, 8.5], [50, 6.5], [52.5, 6.5], [53.5, 8.5], [55, 8], [54.5, 5.5], [56.5, 3], [59, 4], [59.5, 2.5], [57.5, 1.5], [57.5, -2], [59.5, -3], [59, -5], [57, -4], [54.5, -6.5], [55.5, -8.5], [54, -9.5], [53, -7], [50, -7], [50, -9], [48, -9], [48, -12], [50.5, -13], [49.5, -15], [47.5, -14], [45.5, -16.5], [46, -18.5], [44.5, -19.5], [43.5, -17], [40, -17], [39, -19.5], [36.5, -21], [37.5, -23.5], [35.5, -24], [34.5, -21.5], [29.5, -21.5], [29.5, -24], [26.5, -24], [26.5, -21.5], [22.5, -21.5], [22.5, -23.5], [20.5, -23.5], [20.5, -21.5], [16, -21.5], [16, -23.5], [14, -23.5], [14, -21.5], [10.5, -21.5], [-4.5, -21], [-4.5, -18.5], [-8.5, -18.5], [-8.5, -20], [-10.5, -20], [-10.5, -18.5], [-15, -18.5], [-15, -20], [-17.5, -20], [-17.5, -18.5], [-22, -18.5], [-22, -20], [-24, -20], [-24, -18.5], [-28.5, -18], [-28.5, -20], [-30.5, -20], [-30.5, -18.5], [-35, -18.5], [-35, -20], [-37.5, -20], [-37.5, -18], [-40, -18]].reverse();
function cathedral() {
  const { o, b, L, at, rect } = board([-133.5, -762]), LOW = 14, EAVE = 26.5, RIDGE = 37;
  // Aisles and chapels with their buttresses, and a pointed window between each two.
  const walls = CHURCH.map(([u, v]) => L(u, v));
  walls.forEach((p, i) => { const q = walls[(i + 1) % walls.length]; b.s.quad(PALE, b.at(p, -3), b.at(q, -3), b.at(q, 1.4), b.at(p, 1.4)); b.s.quad(BRICK, b.at(p, 1.4), b.at(q, 1.4), b.at(q, LOW), b.at(p, LOW)); if (hypot(q[0] - p[0], q[1] - p[1]) / 2 > 3) { const [u, v] = CHURCH[i], [w, x] = CHURCH[(i + 1) % CHURCH.length]; if ((v + x) / 2 < -20.5 && u < 9 && w < 11 && u > -5) return; b.row(PANE, p, q, 1, 2, 4.4, 11.6, { arch: true, frame: PALE }); } });
  const top = [[-40, -18.2], [-4, -18.2], [-4, -21], [34.5, -21.2], [40, -17], [44, -16.5], [48, -12.5], [48, -8.5], [54, -6.5], [57, -3], [57, 2.5], [53.5, 6], [48, 8.5], [47.5, 13], [43.5, 16.5], [39, 17], [34, 21], [9.5, 21.4], [-11, 21.4], [-11, 18], [-40, 18]];
  // Low roofs lean against the high church, all the way round the choir.
  const lean = (u, v) => (u > 33 ? [33.5 + (u - 33.5) * 0.14, Math.max(-5, Math.min(5, v * 0.3))] : [u, v < 0 ? -5.3 : 5.3]);
  top.forEach((p, i) => { const q = top[(i + 1) % top.length]; if (p[0] === -40 && q[0] === -40) return; b.s.quad(ROOF, at(...p, LOW - 0.1), at(...q, LOW - 0.1), at(...lean(...q), 19.5), at(...lean(...p), 19.5)); });
  for (const [u, v, r] of [[41.3, 10, 6.2], [41.8, -10.3, 6.2], [50.6, 0, 6]]) b.lathe(ROOF, L(u, v), [[LOW + 0.6, r], [18.6, 0.1]], 8, 0.5);
  // The high nave, choir and transept.
  const nave = [[-41, -5.3], [33.5, -5.3], [36.4, -2.2], [36.4, 2.2], [33.5, 5.3], [-41, 5.3]]; b.block(BRICK, nave.map((p) => L(...p)), 12, EAVE);
  for (const [p, q, n] of [[[-39, -5.3], [-4, -5.3], 5], [[9, -5.3], [33, -5.3], 4], [[33, 5.3], [9, 5.3], 4], [[-4, 5.3], [-39, 5.3], 5]]) b.row(PANE, L(...p), L(...q), n, 1.7, 20.6, 25.2, { arch: true, frame: PALE });
  b.ridge(ROOF, BRICK, rect(-41, 33.5, -6, 6), EAVE - 0.2, RIDGE);
  for (const [p, q] of [[[33.5, -6], [37, -2.4]], [[37, -2.4], [37, 2.4]], [[37, 2.4], [33.5, 6]]]) b.s.tri(ROOF, at(...p, EAVE - 0.2), at(...q, EAVE - 0.2), at(33.5, 0, RIDGE));
  const W = [-3, 8], MID = 2.5; b.block(BRICK, rect(W[0], W[1], -22.6, 22.5), 0, EAVE);
  { const e = EAVE - 0.2, a = at(MID, -22, RIDGE), c = at(MID, 22, RIDGE); b.s.quad(ROOF, at(W[1] + 0.6, -22, e), at(W[1] + 0.6, 22, e), c, a); b.s.quad(ROOF, at(W[0] - 0.6, 22, e), at(W[0] - 0.6, -22, e), a, c); }
  // The fronts of the transept: a gable between two heavy corners, a tall window, a small rose and a portal of pale stone.
  for (const k of [-1, 1]) {
    const v = k * 22.7, w = (a, z0, z1, by = 0) => at(MID + a * -k, v + k * by, z0 + z1), face = (m, l, by) => { for (let i = 1; i + 1 < l.length; i++) b.s.tri(m, w(l[0][0], l[0][1], 0, by), w(l[i][0], l[i][1], 0, by), w(l[i + 1][0], l[i + 1][1], 0, by)); };
    face(BRICK, [[-6.2, EAVE], [6.2, EAVE], [0, RIDGE + 1.2]], 0.1); const back = [[-6.2, EAVE], [0, RIDGE + 1.2], [6.2, EAVE]]; face(BRICK, back, -0.9);
    for (const s of [-1, 1]) { const e = [[s * 6.2, EAVE], [0, RIDGE + 1.2]], q = [w(...e[0], 0, 0.3), w(...e[1], 0, 0.3), w(...e[1], 0, -1), w(...e[0], 0, -1)]; b.s.quad(ROOF, ...(s > 0 ? q : [...q].reverse())); }
    for (const s of [-1, 1]) { const u = MID + s * 7.6; b.block(BRICK, rect(u - 2.3, u + 2.3, Math.min(v - k * 4, v + k * 2.2), Math.max(v - k * 4, v + k * 2.2)), -3, 27.5); b.s.skin(ROOF, [rect(u - 2.5, u + 2.5, Math.min(v - k * 4.2, v + k * 2.4), Math.max(v - k * 4.2, v + k * 2.4)).map((p) => b.at(p, 27.5)), Array.from({ length: 4 }, () => at(u, v - k, 29.4))]); }
    const [p, q] = [L(MID - 5.2 * -k, v + k * 0.02), L(MID + 5.2 * -k, v + k * 0.02)];
    b.row("brick #7b4d41", p, q, 1, 6.4, 9.6, 25, { arch: true }); b.row(PANE, p.map((n, i) => n + (i ? k * 0.2 : 0)), q.map((n, i) => n + (i ? k * 0.2 : 0)), 1, 4.6, 10.4, 24, { arch: true });
    for (const t of [-1.15, 0, 1.15]) b.s.bar(PALE, w(t, 10.4, 0, 0.32), w(t, 21.5, 0, 0.32), 0.18);
    const disc = (m, r, by) => face(m, Array.from({ length: 16 }, (_, i) => [r * cos((i / 8) * PI), 30.6 + r * sin((i / 8) * PI)]), by); disc(PALE, 1.9, 0.16); disc(PANE, 1.5, 0.22);
    face(PALE, [[-4.4, 0], [4.4, 0], [4.4, 6.4], [0, 10], [-4.4, 6.4]], 0.3); face(DARK, [[-1.8, 0], [1.8, 0], [1.8, 3.8], [1, 5.6], [0, 6.4], [-1, 5.6], [-1.8, 3.8]], 0.36);
  }
  // The slender spire over the crossing.
  const C = L(MID, 0); b.lathe(ROOF, C, [[33, 3.2], [38.5, 2.5], [41, 2.3]], 8, 0.5); b.lathe(DARK, C, [[40.8, 1.5], [48.4, 1.4]], 8, 0.5);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, p = L(MID + 2.05 * cos(a), 2.05 * sin(a)); b.bar(ROOF, p, 40.8, p, 50, 0.5); b.lathe(ROOF, p, [[50, 0.4], [53.6, 0.04]], 4); }
  b.lathe(ROOF, C, [[48, 2.4], [49, 2.4], [50, 1.9], [60, 1.15], [74, 0.16]], 8, 0.5); b.lathe(GOLD, C, [[73.8, 0.2], [74.5, 0.5], [75.2, 0.1]], 8); cross(b, C, 75.2, 3.8, 0.2);
  // Between the towers: the portal, the great rose, a gallery and a gable.
  const X = -55; b.block(BRICK, rect(X, -39, -4, 4), -3, 34); const w = (v, z, by = 0) => at(X - by, -v, z), face = (m, l, by) => { for (let i = 1; i + 1 < l.length; i++) b.s.tri(m, w(...l[0], by), w(...l[i], by), w(...l[i + 1], by)); }, ring = (r, z, n = 24) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), z + r * sin((i / n) * 2 * PI)]);
  face(BRICK, [[-3.6, 34], [3.6, 34], [0, 40.6]], 0); face(BRICK, [[-3.6, 34], [0, 40.6], [3.6, 34]], -1.2); for (const s of [-1, 1]) { const q = [w(s * 3.8, 34, 0.25), w(0, 41, 0.25), w(0, 41, -1.3), w(s * 3.8, 34, -1.3)]; b.s.quad(ROOF, ...(s > 0 ? q : q.reverse())); }
  b.row(DARK, L(X, 3.4), L(X, -3.4), 4, 1.15, 28.8, 33.6, { arch: true, frame: PALE }); face(PALE, [[-3.5, 27.8], [3.5, 27.8], [3.5, 28.5], [-3.5, 28.5]], 0.3);
  face(PALE, ring(3.35, 23), 0.1); face(PANE, ring(2.85, 23), 0.18); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI, p = [2.85 * cos(a), 2.85 * sin(a)]; b.s.bar(PALE, w(p[0], 23 + p[1], 0.24), w(-p[0], 23 - p[1], 0.24), 0.18); }
  face(PALE, ring(0.7, 23, 12), 0.32); face(PALE, [[-3.4, 0], [3.4, 0], [3.4, 10], [0, 17.6], [-3.4, 10]], 0.7); face("stone #b7ad9c", [[-2.7, 0], [2.7, 0], [2.7, 6.4], [1.6, 9.6], [0, 11.4], [-1.6, 9.6], [-2.7, 6.4]], 0.78); face(DARK, [[-1.5, 0], [1.5, 0], [1.5, 5], [-1.5, 5]], 0.86); for (const s of [-1, 1]) { const q = [w(s * 3.4, 0, 0.7), w(s * 3.4, 10, 0.7), w(s * 3.4, 10, 0), w(s * 3.4, 0, 0)]; b.s.quad(PALE, ...(s < 0 ? q.reverse() : q)); const r = [w(s * 3.4, 10, 0.7), w(0, 17.6, 0.7), w(0, 17.6, 0), w(s * 3.4, 10, 0)]; b.s.quad(PALE, ...(s < 0 ? r.reverse() : r)); }
  // The two west towers, with buttresses that step in as they rise, and spires of dark copper.
  for (const k of [-1, 1]) {
    const u0 = -55, u1 = -40, v0 = k < 0 ? -18.5 : 3.5, v1 = v0 + 15, cu = -47.5, cv = (v0 + v1) / 2, c = L(cu, cv), SHOULDER = 51;
    b.block(PALE, rect(u0 - 0.15, u1, v0 - 0.15, v1 + 0.15), -3, 1.4); b.block(BRICK, rect(u0, u1, v0, v1), 1, SHOULDER, ROOF);
    for (const z of [18.4, 34.5, 50.2]) b.block(PALE, rect(u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2), z, z + 0.45);
    const sides = [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]];
    sides.forEach(([p, q], i) => {
      const P = L(...p), Q = L(...q), inner = (i === 0 && k > 0) || (i === 2 && k < 0);
      b.row(PANE, P, Q, 1, 3.2, 37.5, 47.6, { arch: true, frame: PALE }); if (i !== 1 && !inner) { b.row(PANE, P, Q, 1, 1.6, 4.4, 12.8, { arch: true, frame: PALE }); b.row(DARK, P, Q, 2, 0.6, 21.5, 24, { inset: 4.6 }); b.row("brick #7b4d41", P, Q, 5, 1.1, 28.6, 33.4, { arch: true, inset: 2.6 }); }
      // Middle bar of the belfry window.
      const m = b.blend(P, Q, 0.5), d = [(q[1] - p[1]) / 15, -(q[0] - p[0]) / 15], g = [m[0] + d[0] * 0.4, m[1] + d[1] * 0.4]; b.bar(PALE, g, 37.5, g, 46, 0.24);
      // A brick gable at the foot of the spire on each side.
      const s = (t, z, by) => b.at([P[0] + (Q[0] - P[0]) * t + d[0] * by * 2, P[1] + (Q[1] - P[1]) * t + d[1] * by * 2], z);
      b.s.tri(BRICK, s(0.24, SHOULDER, 0), s(0.76, SHOULDER, 0), s(0.5, 58.5, 0)); b.s.quad(ROOF, s(0.77, SHOULDER, 0.2), s(0.77, SHOULDER, -3.6), s(0.5, 58.9, -3.6), s(0.5, 58.9, 0.2)); b.s.quad(ROOF, s(0.23, SHOULDER, -3.6), s(0.23, SHOULDER, 0.2), s(0.5, 58.9, 0.2), s(0.5, 58.9, -3.6));
      // Buttresses at both ends of the side.
      if (i !== 1) for (const t of [2.3, 12.7]) {
        if (inner) continue; const x = [p[0] + ((q[0] - p[0]) * t) / 15, p[1] + ((q[1] - p[1]) * t) / 15], n = [(q[0] - p[0]) / 15, (q[1] - p[1]) / 15];
        for (const [deep, z0, z1] of [[4.2, -3, 18], [2.9, 17, 34], [1.7, 33, 47]]) { const f = (a, e) => L(x[0] + n[0] * a + d[0] * e, x[1] + n[1] * a + d[1] * e), r = [f(-1.6, -0.2), f(-1.6, deep), f(1.6, deep), f(1.6, -0.2)]; b.block(BRICK, r, z0, z1, ROOF); const l = r.map((e, j) => b.at(e, z1 + (j === 0 || j === 3 ? 2.4 : 0))), y = r.map((e) => b.at(e, z1)); b.s.quad(ROOF, l[0], l[1], l[2], l[3]); b.s.tri(BRICK, l[0], y[0], y[1]); b.s.tri(BRICK, y[2], y[3], l[3]); }
      }
    });
    b.lathe(ROOF, c, [[SHOULDER - 0.2, 8], [57, 6.9], [83, 3.35], [109, 0.4]], 8, 0.5);
    // Small dormers with points of their own, two thirds of the way up the spire.
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI, p = L(cu + 3.7 * cos(a), cv + 3.7 * sin(a)); b.lathe(ROOF, p, [[74, 1.05], [80.5, 1.05], [87.5, 0.05]], 4, 0.5); b.lathe(DARK, L(cu + 4 * cos(a), cv + 4 * sin(a)), [[76, 0.85], [79.4, 0.85]], 4, 0.5); }
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = L(cu + i * 6.4, cv + j * 6.4); b.lathe(BRICK, p, [[SHOULDER - 0.5, 1.2], [54.2, 1.2]], 4, 0.5); b.lathe(ROOF, p, [[54.1, 1.35], [58, 0.05]], 4, 0.5); }
    b.lathe(GOLD, c, [[108.6, 0.45], [109.6, 0.9], [110.6, 0.4], [111.4, 0.7], [112.2, 0.2]], 8); cross(b, c, 112.2, 6.5, 0.3);
  }
  return { b, o };
}

// ---------------------------------------------------------------- the castle
function castle() {
  const { o, b, L, at } = board([-44.8, -1265.5]), PINK = "plaster #d99a82", TRIM = "plaster #ece3d4", FOOT = "plaster #d9d4c9", OLD = "stone #8f887c", GRASS = "lawn #6f7f4c", FLOOR = -15, l = (r) => r.map((p) => L(...p));
  const windows = (p, q, n, rows, inset = 1.5) => rows.forEach(([w, z0, z1, arch]) => b.row(PANE, L(...p), L(...q), n, w, z0, z1, { inset, frame: TRIM, arch: !!arch }));
  const STORIES = [[1.3, 1.6, 3.6], [1.2, 5.6, 6.8], [1.5, 8.8, 12], [1.3, 14.6, 16.4]], wing = (r, eave) => { const g = l(r); b.block(FOOT, g, FLOOR, 0.2); b.block(PINK, g, 0.2, eave - 0.6); b.block(TRIM, b.grown(g, 0.35), eave - 0.6, eave); };
  // The long wing along the courtyard.
  const A = [-8.2, 48.5], B = [21.8, -24], B2 = [34.3, -18.8], A2 = [4.7, 53.9]; wing([A, B, B2, A2], 17.6); b.ridge(ROOF, PINK, l([[-8.6, 48.9], [22.2, -25.5], [35, -20.2], [4.6, 54.4]]), 17.5, 21.6);
  windows(A, B, 17, STORIES); windows(B2, A2, 17, STORIES); windows(B2, A2, 17, [[1.5, -6, -2.6, true]]);
  // The taller block at its north end, under a curved gable.
  const N = [-19.7, 77], N2 = [-7.2, 82.2]; wing([N, A, A2, N2], 18.6); windows(N, A, 7, STORIES); windows(A2, N2, 7, STORIES);
  const curve = Array.from({ length: 11 }, (_, i) => [i / 10, 18.6 + 6.2 * sin((i / 10) * PI) ** 0.75]), on = (p, q, t, z, by = 0) => at(p[0] + (q[0] - p[0]) * t + by * -0.924, p[1] + (q[1] - p[1]) * t + by * -0.383, z);
  for (let i = 0; i < 10; i++) { const [t, z] = curve[i], [t1, z1] = curve[i + 1]; b.s.quad(ROOF, on(N, A, t, z + 0.3, 0.3), on(N, A, t1, z1 + 0.3, 0.3), on(N2, A2, t1, z1 + 0.3, -0.3), on(N2, A2, t, z + 0.3, -0.3)); b.s.quad(PINK, on(N, A, t, 18.4), on(N, A, t1, 18.4), on(N, A, t1, z1 + 0.3), on(N, A, t, z + 0.3)); b.s.quad(PINK, on(N2, A2, t1, 18.4), on(N2, A2, t, 18.4), on(N2, A2, t, z + 0.3), on(N2, A2, t1, z1 + 0.3)); }
  // The deep south wing, with a pediment to the west.
  const P = [-9.7, -42], Q = [0.8, -67.5], R = [45, -50], S = [34.8, -24.2]; wing([P, Q, R, S], 19.4); b.ridge(ROOF, TRIM, l([[-10.6, -42.4], [35, -23.5], [46, -50.2], [0.5, -68.6]]), 19.3, 26.4, [0, 0.28]);
  windows(P, Q, 5, STORIES, 2); windows(Q, R, 9, STORIES, 2.5); windows(Q, R, 9, [[2, -5.6, -2, true]], 2.5); windows(S, P, 9, STORIES, 2);
  const tr = (m, t0, t1, z0, z1, by) => { const e = (t, z) => on(P, Q, t, z, by); b.s.tri(m, e(t0, z0), e(t1, z0), e((t0 + t1) / 2, z1)); }; tr(TRIM, 0, 1, 19.4, 26.2, 0.7); tr(PINK, 0.09, 0.91, 20, 25.2, 0.78);
  b.block(PINK, l([[15.3, -32], [13.8, -27.5], [21.8, -24], [24, -29]]), -3, 17.4, ROOF);
  // Two round towers under domes.
  for (const [u, v, r, eave] of [[-8.6, 85, 8.6, 21.6], [46.6, -47.4, 8.1, 21.6]]) {
    const c = L(u, v), n = 32; b.lathe(FOOT, c, [[FLOOR, r + 0.15], [0.2, r + 0.1]], n); b.lathe(PINK, c, [[0.2, r], [eave - 0.5, r]], n); b.lathe(TRIM, c, [[eave - 0.6, r], [eave - 0.5, r + 0.4], [eave, r + 0.45]], n);
    b.lathe(ROOF, c, [[eave - 0.05, r + 0.5], ...[0, 0.2, 0.4, 0.6, 0.8, 0.93, 1].map((t) => [eave + 0.3 + (r - 0.8) * 0.92 * sin((t * PI) / 2), (r + 0.1) * cos((t * PI) / 2) + 0.35])], n); b.lathe(ROOF, c, [[eave + r * 0.86, 0.5], [eave + r * 0.92 + 0.6, 0.35], [eave + r * 0.92 + 1, 0.9], [eave + r * 0.92 + 1.7, 0.95], [eave + r * 0.92 + 2.4, 0.1]], 10);
    for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * 2 * PI, d = 0.06, f = (g) => L(u + (r + 0.03) * cos(g), v + (r + 0.03) * sin(g)); for (const [w, z0, z1] of [...STORIES, [1.2, 18, 19.8]]) b.row(PANE, f(a - d * 2), f(a + d * 2), 1, w, z0, z1, { frame: TRIM }); }
  }
  // What is left of the older castle to the southwest: low walls and a round bastion, grown over with grass.
  b.block(OLD, l([[-5.2, -53.5], [-23.7, -61], [-30.7, -45.5], [-54.2, -54.5], [-46.7, -73.5], [-31.2, -81], [-17.7, -76], [0.8, -67.5]]), FLOOR, 5.2, GRASS); b.lathe(OLD, L(-41.6, -83), [[FLOOR, 10.6], [6.4, 10.1]], 14); b.lathe(GRASS, L(-41.6, -83), [[6.38, 10], [6.8, 8.5], [7.2, 0.1]], 14);
  { const p = [-17.7, -76], q = [0.8, -67.5]; b.row(TRIM, L(...p), L(...q), 1, 5, -9, -1.6, { arch: true }); }
  // The doors toward the courtyard, and chimneys along the ridges.
  b.row(TRIM, L(9.5, 5.7), L(12.2, -0.8), 1, 3, 0, 4.6, { arch: true }); b.row("wood #a87a3a", L(9.4, 5.7), L(12.1, -0.8), 1, 2.1, 0, 4, { arch: true });
  for (const [u, v, z] of [[1, 41, 21], [7, 26, 21], [13.5, 11, 21], [20, -5, 21], [2, -52.5, 25.4], [14, -47.8, 25.6], [26, -43, 25.6]]) b.block("metal #33363a", l([[u - 0.9, v - 0.7], [u + 0.9, v - 0.7], [u + 0.9, v + 0.7], [u - 0.9, v + 0.7]]), z - 1.6, z + 1.6);
  return { b, o };
}

// ---------------------------------------------------------------- Gustavianum
function gustavianum() {
  const { o, b, L, at } = board([-239, -785.8]), WALL = "plaster #ead9b6", TRIM = "plaster #ece5d6", BASE = "plaster #cbc3b3", TIN = "metal #3b3634", GREEN = "copper #96634a", EAVE = 12.6;
  // Its own axes: t from the south end to the north, and w from the middle toward the cathedral.
  const S = [4, -31.3], N = [-4, 31.6], long = hypot(N[0] - S[0], N[1] - S[1]), d = [(N[0] - S[0]) / long, (N[1] - S[1]) / long], e = [d[1], -d[0]], G = (t, w) => L(S[0] + d[0] * t + e[0] * w, S[1] + d[1] * t + e[1] * w), box = (t0, t1, w) => [G(t0, -w), G(t0, w), G(t1, w), G(t1, -w)], ring = (i, z) => [G(i, i - 6.2), G(i, 6.2 - i), G(long - i, 6.2 - i), G(long - i, i - 6.2)].map((p) => b.at(p, z));
  b.block(BASE, box(-0.1, long + 0.1, 6.3), -3, 3.1); b.block(WALL, box(0, long, 6.2), 3.1, 11); b.block(TRIM, box(-0.08, long + 0.08, 6.28), 10.9, 12.2); b.block(TRIM, box(-0.6, long + 0.6, 6.8), 12.2, EAVE);
  b.s.skin(TIN, [ring(-0.7, EAVE), ring(3.6, 15.5), ring(4.6, 15.9)]);
  const rows = (p, q, n, inset) => { b.row(PANE, p, q, n, 1.35, 1, 2.2, { inset, frame: TRIM }); for (const [z0, z1] of [[4, 6.5], [7.9, 10.4]]) b.row(PANE, p, q, n, 1.5, z0, z1, { inset, frame: TRIM }); };
  rows(G(0, 6.33), G(long, 6.33), 13, 1.2); rows(G(long, -6.33), G(0, -6.33), 13, 1.2); rows(G(-0.12, -6.2), G(-0.12, 6.2), 3, 1.2); rows(G(long + 0.12, 6.2), G(long + 0.12, -6.2), 3, 1.2);
  const door = (long * 6.5) / 13; b.block(TRIM, [G(door - 2.1, 6.2), G(door - 2.1, 6.75), G(door + 2.1, 6.75), G(door + 2.1, 6.2)], -1, 4.1); b.row("wood #4a3226", G(door - 2, 6.8), G(door + 2, 6.8), 1, 1.7, 0, 3.2, { arch: true });
  // The cupola over the anatomical theater, with a sundial globe on top.
  const c = G(long * 0.455, 0), eight = (m, l) => b.lathe(m, c, l, 8, 0.5); eight(TIN, [[13, 6], [18.4, 5.7]]); eight("glass #56626a", [[18.3, 5.6], [19.7, 5.6]]); eight(TIN, [[19.6, 6.5], [19.9, 6.5]]); eight(GREEN, [[19.85, 6.4], [21, 4.9]]); eight("glass #56626a", [[20.9, 4.75], [22.2, 4.75]]);
  for (let i = 0; i < 8; i++) for (const [r, z0, z1] of [[5.65, 18.3, 19.7], [4.8, 20.9, 22.2]]) { const a = ((i + 0.5) / 8) * 2 * PI, p = [c[0] + 2 * r * cos(a), c[1] + 2 * r * sin(a)]; b.bar(TIN, p, z0, p, z1, 0.5); }
  eight(GREEN, [[22.1, 5.3], [22.6, 5.6], [23.8, 5.4], [25, 4.4], [25.8, 2.8], [26.2, 1.2], [26.9, 0.5], [27.8, 0.35]]); b.lathe(GREEN, c, Array.from({ length: 9 }, (_, i) => [28.9 - 1.3 * cos((i / 8) * PI), 1.3 * sin((i / 8) * PI) + 0.02]), 16);
  for (const t of [9, 18, 40, 53]) for (const w of [1, -1]) { const p = [G(t - 0.8, 4.9 * w), G(t - 0.8, 3 * w), G(t + 0.8, 3 * w), G(t + 0.8, 4.9 * w)]; b.block(TIN, p, 13, 15.4); }
  for (const t of [3.6, 45]) b.block(TIN, [G(t - 0.6, -0.5), G(t - 0.6, 0.5), G(t + 0.6, 0.5), G(t + 0.6, -0.5)], 15, 17.4);
  return { b, o };
}

// ---------------------------------------------------------------- the church of Gamla Uppsala
function church() {
  const { o, b, L, at } = board([-228.8, 3841.8]), STONE = "stone #9b8d7d", WHITE = "plaster #e9e4d8", SHINGLE = "wood #6e6256", RED = "wood #7d3427", TAR = "wood #40372f";
  // Its own axes: a along the church from the west, and w across it to the north.
  const W0 = [-19.3, 0.75], d = [0.9927, -0.1206], e = [0.1206, 0.9927], G = (a, w) => L(W0[0] + d[0] * a + e[0] * w, W0[1] + d[1] * a + e[1] * w), box = (a0, a1, w0, w1) => [G(a0, w0), G(a1, w0), G(a1, w1), G(a0, w1)], half = 8;
  b.block(STONE, box(0, 14, -half, half), -3, 16.6); b.ridge(SHINGLE, STONE, box(-0.2, 14.2, -half - 0.6, half + 0.6), 16.4, 27.6);
  b.block(STONE, box(13.8, 29.5, -half + 0.4, half - 0.4), -3, 8.6); b.ridge(SHINGLE, "brick #9a4f3b", box(13.6, 29.2, -half, half), 8.5, 19.4);
  // The stepped brick gable at the east end, with a white cross.
  for (let i = 0; i < 9; i++) { const w = 7.7 - i * 0.85; b.block("brick #9a4f3b", box(29, 29.8, -w, w), 8.5 + i * 1.28, 8.5 + (i + 1) * 1.28 + 0.2); }
  const E = (w, z) => { const p = G(29.95, w); return b.at(p, z); }; b.s.bar(WHITE, E(0, 14.4), E(0, 18.4), 0.35, 0.2); b.s.bar(WHITE, E(-1.1, 17), E(1.1, 17), 0.2, 0.35);
  const A = G(29.6, 0), apse = (m, list) => b.s.skin(m, list.map(([z, r]) => Array.from({ length: 20 }, (_, i) => { const g = (i / 20) * 2 * PI - 0.1206; return b.at([A[0] + 2 * r * cos(g), A[1] + 2 * r * sin(g)], z); }))); apse(STONE, [[-3, 6.6], [7.4, 6.6]]); apse(WHITE, [[7.3, 6.7], [7.8, 6.8]]); apse("copper #7f9a8a", [[7.8, 7], [14, 0.2]]);
  for (const g of [-0.9, 0, 0.9]) { const f = (h) => { const r = 6.62, q = h - 0.1206; return [A[0] + 2 * r * cos(q), A[1] + 2 * r * sin(q)]; }; b.row(PANE, f(g - 0.2), f(g + 0.2), 1, 1, 2.6, 5.2, { arch: true, frame: WHITE }); }
  b.row(PANE, G(14.5, -half + 0.36), G(28.5, -half + 0.36), 3, 1.3, 2.4, 6.4, { arch: true, frame: WHITE }); b.row(PANE, G(22, half - 0.36), G(14.5, half - 0.36), 1, 1.3, 2.4, 6.4, { arch: true, frame: WHITE }); b.row(PANE, G(0, -half), G(14, -half), 1, 1.3, 2.4, 6.4, { arch: true, frame: WHITE }); b.row(PANE, G(14, half), G(0, half), 1, 1.3, 2.4, 6.4, { arch: true, frame: WHITE });
  for (const [p, q] of [[G(0, half), G(0, -half)], [G(0, -half), G(14, -half)], [G(14, half), G(0, half)]]) b.row(DARK, p, q, 1, 0.5, 11, 13);
  b.row("wood #5a4030", G(0, half), G(0, -half), 1, 2, 0, 3.4, { arch: true, frame: WHITE });
  // The sacristy on the north side.
  b.block(STONE, box(27, 33.5, 5, 12), -3, 3.6); { const [p, q, r, t] = box(26.8, 33.7, 5, 12.3), s = [q, r, t, p]; b.ridge(SHINGLE, "brick #9a4f3b", s, 3.5, 8.4); }
  // The wooden bell tower beside it.
  { const c = L(-5, 32.4), sq = (r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [c[0] + 2 * r * (x * d[0] + y * e[0]), c[1] + 2 * r * (x * d[1] + y * e[1])]), s = (m, l) => b.s.skin(m, l.map(([z, r]) => sq(r).map((p) => b.at(p, z)))); s(RED, [[-3, 5], [1.6, 5]]); s(TAR, [[1.5, 5.5], [8, 3]]); s(RED, [[7.9, 2.6], [12.4, 2.6]]); s(TAR, [[12.3, 3.2], [15.4, 1.9], [19.6, 0.08]]); const q = sq(2.62); for (let i = 0; i < 4; i++) b.row(DARK, q[i], q[(i + 1) % 4], 2, 1.3, 9, 11.6); }
  return { b, o };
}

// ---------------------------------------------------------------- on the map
const NOTE = "estimated from openly licensed photos on Wikimedia Commons.";
const MODELS = {
  cathedral: [cathedral, 900, { id: "uppsala-cathedral", name: "Uppsala Cathedral", building: "w769941546", notes: `Drawn in code. The plan and the height of the roofs are from OpenStreetMap. The towers' 118.7 m and the 79 m of the spire over the crossing are from the cathedral's own page. Windows, portals, spires and colors are ${NOTE}` }],
  castle: [castle, 700, { id: "uppsala-castle", name: "Uppsala Castle", building: "w24433739", notes: `Drawn in code. The plan is from OpenStreetMap. All heights, the windows and the colors are ${NOTE}` }],
  gustavianum: [gustavianum, 500, { id: "uppsala-gustavianum", name: "Gustavianum", building: "w32119036", notes: `Drawn in code. The plan is from OpenStreetMap. All heights, the windows, the cupola and the colors are ${NOTE}` }],
  church: [church, 400, { id: "gamla-uppsala-church", name: "Gamla Uppsala Church", building: "w25830231", replaces: ["w263960681"], notes: `Drawn in code, with the bell tower beside it. The plan is from OpenStreetMap. All heights, the windows and the colors are ${NOTE}` }],
};
if (wanted && !MODELS[wanted]) throw new Error(`Choose one of ${Object.keys(MODELS).join(", ")}.`);
for (const [key, [draw, far, about]] of Object.entries(MODELS)) {
  if (wanted && wanted !== key) continue;
  const { b, o } = draw(), out = mkdtempSync(join(tmpdir(), "uppsala-")), file = join(out, "model.glb"), data = glb(b.s);
  try { writeFileSync(file, data); await addLandmark(folder, file, { ...about, at: latLon(o), by: "jgerell", source: SELF, license: "ODbL-1.0", credit: "OpenCities, landmarks of Uppsala drawn in code" }, console.log); } finally { rmSync(out, { recursive: true }); }
  // From far away only the walls, roofs and towers remain.
  const light = await lightShape(await farShape((await readGlb(data)).soup, far)), model = { ...json(`models/${about.id}.json`), ...light };
  saveModel(folder, model); writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(json("scene.json"), model, center)));
  console.log(`${about.id}: ${light.faces.reduce((n, f) => n + (f.length - 2) / 3, 0)} triangles from far away.`);
}
