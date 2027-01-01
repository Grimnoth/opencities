// Draws the Cathedral of Syracuse: the Baroque front on Piazza Duomo, the Greek temple's columns in the north wall with battlements above, the nave, the chapels and the round drum over the choir.
//   node site/scripts/art/syracuse-cathedral.mjs .cache/syracuse/cathedral.glb
// All positions are meters east and north of 37.059595, 15.293815, and heights are above the ground in front of the church (16.98 m above the sea in the survey).
// The outlines and gutter heights in VOLUMES are from the region's survey, Carta Tecnica 1:2000 (Regione Siciliana, CC BY 4.0). They agree with the outline in OpenStreetMap.
// Estimated from openly licensed photos: everything on the front (columns, cornices, openings, statues, cross, steps), the pitch of the roofs, the windows, the battlements and the spacing of the temple columns.
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, hypot, round, abs, sign } = Math, s = shape(), at = (e, n, y) => [e, y, -n];
const WALL = "ashlar #d9c6a0", FRONT = "ashlar #e4d4b4", TRIM = "stone #eadcbf", OLD = "ashlar #cbb58b", GREEK = "stone #d6c298", PLASTER = "plaster #d9c5a0", PALE = "plaster #e9dfc9", TILE = "tile #a98c66", FLAT = "stone #b9a684", MARBLE = "stone #efe8d8", STEP = "stone #cfc2a6", DARK = "glass #37393b", HOLE = "paint #3a3128", IRON = "metal #33302d";

// Height of the gutter, then the outline.
const VOLUMES = {
  nave: [19.4, [[-32.79, -3.76], [1.96, -4.35], [12.56, -4.53], [12.92, 7.74], [-32.67, 8.81]]],
  northAisle: [13.02, [[-33.06, 8.8], [12.92, 7.74], [23.2, 7.49], [23.45, 12.74], [15, 12.59], [3.05, 13.09], [-3.62, 13.49], [-9.84, 13.51], [-17.49, 13.28], [-33.04, 13.64]]],
  southAisle: [12.77, [[-32.8, -8.12], [-27.74, -8.22], [-6.87, -8.5], [-6.95, -14.87], [-6.45, -14.39], [1.75, -14.6], [1.96, -4.35], [-32.79, -3.76]]],
  southChapels: [13.42, [[1.75, -14.6], [7.14, -14.74], [22.93, -14.79], [22.93, -4.71], [1.96, -4.35]]],
  roundChapel: [12.95, [[22.93, -14.79], [33.76, -15.23], [33.93, -8.72], [34.04, -4.89], [22.93, -4.71]]],
  crucifix: [16.13, [[-20.46, -8.36], [-27.74, -8.22], [-27.69, -13.3], [-25.85, -15.43], [-23.03, -15.58], [-20.78, -13.62]]],
  sacristy: [14.9, [[-20.46, -8.36], [-20.78, -13.62], [-17.84, -17.95], [-8.91, -18.34], [-8.91, -16.45], [-6.95, -14.87], [-6.87, -8.5]]],
  corner: [10.95, [[-20.78, -13.62], [-21.08, -17.8], [-17.84, -17.95]]],
  choir: [19.67, [[12.56, -4.53], [24.78, -4.73], [25, 7.45], [12.92, 7.74]]],
  apse: [13.02, [[24.78, -4.73], [34.04, -4.89], [34.36, 7.23], [25, 7.45]]],
  eastRooms: [12.45, [[33.93, -8.72], [42.84, -8.94], [43.2, 5.68], [34.32, 5.72], [34.04, -4.89]]],
  northEast: [13.95, [[23.2, 7.49], [34.36, 7.23], [34.51, 13.79], [25, 13.94], [25.02, 12.77], [23.45, 12.74]]],
  stair: [16.5, [[34.32, 5.72], [37.02, 5.75], [37.08, 8.57], [34.39, 8.62]]],
};

const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const lid = (m, out, y) => { const o = ccw(out), up = typeof y === "function" ? y : () => y; for (const f of ShapeUtils.triangulateShape(o.map(([a, b]) => new Vector2(a, b)), [])) s.tri(m, ...f.map((i) => at(...o[i], up(...o[i])))); };
const prism = (m, out, y0, y1, roof = FLAT) => { for (const [p, q] of pairs(ccw(out))) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); lid(roof, out, y1); };
/** A wall seen from outside: from its left foot, how far to the right, up and out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y) }; };
/** A block that stands on a wall, from x0 to x1, y0 to y1 and z0 out to z1. */
const block = (m, f, x0, x1, y0, y1, z0, z1) => s.skin(m, [y0, y1].map((y) => [f.p(x0, y, z1), f.p(x1, y, z1), f.p(x1, y, z0), f.p(x0, y, z0)]), { base: true });
/** A flat shape on a wall, given as points that run counterclockwise, with its thickness. */
const slab = (m, f, pts, z0, z1) => { const p = ccw(pts); for (const t of ShapeUtils.triangulateShape(p.map(([a, b]) => new Vector2(a, b)), [])) { const q = t.map((i) => p[i]); s.tri(m, ...q.map(([x, y]) => f.p(x, y, z1))); s.tri(m, ...q.reverse().map(([x, y]) => f.p(x, y, z0))); } for (const [a, b] of pairs(p)) s.quad(m, f.p(...a, z0), f.p(...b, z0), f.p(...b, z1), f.p(...a, z1)); };
/** The outline of an opening with a round top. */
const arch = (x, half, y0, crown, n = 10) => [[x - half, y0], [x + half, y0], ...Array.from({ length: n + 1 }, (_, i) => [x + half * cos((i / n) * PI), crown - half + half * sin((i / n) * PI)])];
/** Dark arched opening with a stone band around it. */
const opening = (f, x, half, y0, crown, { m = DARK, z = 0, band = 0.28, out = 0.18, sill = true } = {}) => {
  slab(m, f, arch(x, half, y0, crown), z - 0.05, z + 0.04);
  if (!band) return;
  const o = arch(x, half + band / 2, y0, crown + band / 2).slice(1), line = [...o, [x - half - band / 2, y0]]; for (let i = 0; i + 1 < line.length; i++) s.bar(TRIM, f.p(...line[i], z + out / 2), f.p(...line[i + 1], z + out / 2), band, out);
  if (sill) block(TRIM, f, x - half - band * 1.6, x + half + band * 1.6, y0 - 0.25, y0, z, z + out + 0.12);
};
/** A turned shape around a spot on a wall, from [height, radius] pairs. */
const turned = (m, spot, list, sides = 16) => { const [e, , w] = spot; s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) / sides) * 2 * PI; return [e + max(r, 0.02) * cos(a), y, w - max(r, 0.02) * sin(a)]; }))); };
/** Two rows of leaves, corner scrolls and a square slab: the top of a Corinthian column. */
const capital = (f, x, z, y0, y1, r) => {
  const h = y1 - y0, c = f.p(x, 0, z); turned(TRIM, c, [[y0, r], [y0 + h * 0.08, r * 1.15], [y0 + h * 0.14, r], [y0 + h * 0.6, r * 1.1], [y0 + h * 0.86, r * 1.4]], 10);
  for (const [k, from, to] of [[0, 0.1, 0.44], [0.5, 0.36, 0.72]]) for (let i = 0; i < 8; i++) {
    const a = ((i + k) / 8) * 2 * PI, q = (t, rr, y) => { const b = a + t; return [c[0] + rr * cos(b), y0 + h * y, c[2] - rr * sin(b)]; };
    s.quad(TRIM, q(-0.3, r * 1.12, from), q(0.3, r * 1.12, from), q(0.24, r * 1.32, to), q(-0.24, r * 1.32, to)); s.quad(TRIM, q(-0.24, r * 1.32, to), q(0.24, r * 1.32, to), q(0.14, r * 1.62, to - 0.06), q(-0.14, r * 1.62, to - 0.06));
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) s.bar(TRIM, f.p(x + i * r * 0.85, y0 + h * 0.62, z + j * r * 0.85), f.p(x + i * r * 1.32, y0 + h * 0.86, z + j * r * 1.32), r * 0.34);
  block(TRIM, f, x - r * 1.5, x + r * 1.5, y0 + h * 0.86, y1, z - r * 1.5, z + r * 1.5);
};
/** A Corinthian column that gets thinner toward the top, on its round foot. */
const column = (f, x, z, y0, y1, r) => {
  const cap = r * 2.15, c = f.p(x, 0, z); block(TRIM, f, x - r * 1.4, x + r * 1.4, y0, y0 + r * 0.35, z - r * 1.4, z + r * 1.4);
  turned(TRIM, c, [[y0 + r * 0.35, r * 1.36], [y0 + r * 0.55, r * 1.38], [y0 + r * 0.68, r * 1.12], [y0 + r * 0.85, r * 1.22], [y0 + r * 0.98, r * 1.04], [mix(y0, y1, 0.36), r * 0.99], [y1 - cap, r * 0.84]], 18); capital(f, x, z, y1 - cap, y1, r * 0.84);
};
/** A flat pilaster with a simpler top. */
const pilaster = (f, x, z, y0, y1, w, thick = 0.22) => {
  const h = w * 0.95; block(TRIM, f, x - w * 0.6, x + w * 0.6, y0, y0 + w * 0.35, z - 0.05, z + thick + 0.12); block(FRONT, f, x - w / 2, x + w / 2, y0 + w * 0.35, y1 - h, z - 0.05, z + thick); block(TRIM, f, x - w / 2, x + w / 2, y1 - h, y1 - h * 0.15, z - 0.05, z + thick + 0.04);
  for (const [k, a, b] of [[4, 0.95, 0.6], [3, 0.6, 0.28]]) for (let i = 0; i < k; i++) { const u = x - w / 2 + ((i + 0.5) * w) / k, q = w / k * 0.42; s.quad(TRIM, f.p(u - q, y1 - h * a, z + thick + 0.05), f.p(u + q, y1 - h * a, z + thick + 0.05), f.p(u + q, y1 - h * b, z + thick + 0.22), f.p(u - q, y1 - h * b, z + thick + 0.22)); }
  block(TRIM, f, x - w * 0.62, x + w * 0.62, y1 - h * 0.15, y1, z - 0.05, z + thick + 0.24);
};
/** The beam, the plain band and the deep cornice above columns, on the stretch from x0 to x1. `z` is the face of the beam. */
const beam = (f, x0, x1, y0, y1, z, back = -0.4, teeth = true) => {
  const h = y1 - y0, y = (t) => y0 + h * t;
  for (const [a, b, out, m] of [[0, 0.24, 0.04, TRIM], [0.24, 0.3, 0.14, TRIM], [0.3, 0.6, 0, FRONT], [0.6, 0.7, 0.2, TRIM], [0.76, 0.88, 0.66, TRIM], [0.88, 1, 0.84, TRIM]]) block(m, f, x0 - out, x1 + out, y(a), y(b), back, z + out);
  block(TRIM, f, x0 - 0.24, x1 + 0.24, y(0.7), y(0.76), back, z + 0.24);
  if (teeth) { const n = max(1, round((x1 - x0) / 0.62)); for (let i = 0; i < n; i++) { const u = mix(x0, x1, (i + 0.5) / n); block(TRIM, f, u - 0.13, u + 0.13, y(0.68), y(0.765), z, z + 0.6); } }
};
/** A person in a robe, `h` meters tall. It has no face. */
const statue = (e, n, y, h, { hat = false, staff = 0, halo = false } = {}) => {
  const c = at(e, n, 0), k = h / 3.9; turned(MARBLE, c, [[y, 0.62 * k], [y + 0.25 * k, 0.66 * k], [y + 1.5 * k, 0.56 * k], [y + 2.5 * k, 0.62 * k], [y + 3 * k, 0.58 * k], [y + 3.18 * k, 0.24 * k], [y + 3.28 * k, 0.17 * k], [y + 3.42 * k, 0.25 * k], [y + 3.62 * k, 0.27 * k], ...(hat ? [[y + 3.68 * k, 0.3 * k], [y + 4.05 * k, 0.32 * k], [y + 4.4 * k, 0.04]] : [[y + 3.82 * k, 0.17 * k], [y + 3.9 * k, 0.04]])], 9);
  for (const j of [-1, 1]) { s.bar(MARBLE, at(e, n + j * 0.55 * k, y + 2.9 * k), at(e - 0.35 * k, n + j * 0.78 * k, y + 2.05 * k), 0.27 * k); s.bar(MARBLE, at(e - 0.3 * k, n + j * 0.76 * k, y + 2.05 * k), at(e - 0.75 * k, n + j * 0.45 * k, y + 2.35 * k), 0.2 * k); }
  for (let i = -2; i <= 2; i++) s.bar(MARBLE, at(e - 0.52 * k, n + i * 0.2 * k, y + 0.1), at(e - 0.5 * k, n + i * 0.12 * k + 0.12 * k, y + 2.5 * k), 0.13 * k);
  if (staff) s.bar(IRON, at(e - 0.6 * k, n + staff * 0.95 * k, y), at(e - 0.6 * k, n + staff * 0.95 * k, y + 4.3 * k), 0.08);
  if (halo) for (let i = 0; i < 10; i++) { const p = (j) => at(e, n + 0.42 * cos((j / 10) * 2 * PI), y + 3.72 * k + 0.42 * sin((j / 10) * 2 * PI)); s.bar(IRON, p(i), p(i + 1), 0.06); }
};

// ---- The body of the church: walls and roofs of the survey ----
const V = VOLUMES; for (const [k, m, roof] of [["nave", PLASTER, TILE], ["southAisle", PLASTER, TILE], ["southChapels", PLASTER, TILE], ["roundChapel", PLASTER, FLAT], ["crucifix", PLASTER, TILE], ["sacristy", PLASTER, TILE], ["corner", PLASTER, TILE], ["choir", PLASTER, FLAT], ["apse", PLASTER, FLAT], ["eastRooms", WALL, FLAT], ["northEast", PLASTER, FLAT], ["stair", PLASTER, TILE]]) prism(m, V[k][1], 0, V[k][0], roof);
prism(OLD, V.northAisle[1], 0, 12.6, FLAT);
/** A roof with its ridge along the middle from a to b. The gables at the ends are walls. */
const gable = (a, b, half, y, rise, over = 0.45, ends = PLASTER) => {
  const f = face(a, b), w = half + over, e = y - (rise * over) / half; for (const k of [-1, 1]) for (const [d, turn] of [[0, 0], [-0.22, 1]]) { const q = [f.p(0, e + d, k * w), f.p(f.l, e + d, k * w), f.p(f.l, y + rise + d, 0), f.p(0, y + rise + d, 0)]; s.quad(TILE, ...((k < 0) !== Boolean(turn) ? q.reverse() : q)); }
  for (const k of [-1, 1]) s.bar(TRIM, f.p(0, e - 0.14, k * (w - 0.12)), f.p(f.l, e - 0.14, k * (w - 0.12)), 0.28, 0.24); s.bar(TILE, f.p(0, y + rise + 0.04, 0), f.p(f.l, y + rise + 0.04, 0), 0.36, 0.24);
  s.tri(ends, f.p(f.l, y, half), f.p(f.l, y, -half), f.p(f.l, y + rise, 0)); s.tri(ends, f.p(0, y, -half), f.p(0, y, half), f.p(0, y + rise, 0));
};
gable([-32.7, 2.53], [12.75, 1.6], 6.2, 19.4, 2.3);
// The low roofs of the aisles lean on the nave.
{ const roof = (list, y0, y1) => { for (let i = 0; i + 1 < list.length; i++) { const [[e0, lo0, hi0], [e1, lo1, hi1]] = [list[i], list[i + 1]], q = [at(e0, lo0, y0), at(e1, lo1, y0), at(e1, hi1, y1), at(e0, hi0, y1)]; s.quad(TILE, ...(lo0 > hi0 ? q.reverse() : q)); } };
  roof([[-33, 12.9, 8.75], [3, 12.5, 7.95], [23.2, 12.1, 7.5]], 12.62, 14.4); roof([[-32.8, -8.2, -3.7], [1.9, -8.6, -4.3]], 12.8, 14.6); roof([[1.9, -14.7, -4.3], [22.9, -14.8, -4.7]], 13.45, 15.6);
  for (const [e, a, b, m] of [[23.2, 12.1, 7.5, 1]]) s.tri(PLASTER, at(e, a, 12.6), at(e, a - 0.01, 12.62), at(e, b, 14.4)); s.tri(PLASTER, at(22.92, -14.8, 13.4), at(22.92, -4.7, 13.4), at(22.92, -4.7, 15.6)); s.tri(PLASTER, at(1.9, -14.7, 13.4), at(1.9, -4.3, 15.6), at(1.9, -4.3, 13.4)); }
// Hipped roofs over the chapels on the south side.
for (const [k, rise] of [["crucifix", 1.7], ["sacristy", 1.9]]) { const o = ccw(V[k][1]), y = V[k][0], c = o.reduce((t, p) => [t[0] + p[0] / o.length, t[1] + p[1] / o.length], [0, 0]); for (const [a, b] of pairs(o)) s.tri(TILE, at(...a, y), at(...b, y), at(...c, y + rise)); }
// The drum over the choir, with a low cone of tiles.
{ const c = at(18.68, 1.56, 0); turned(PLASTER, c, [[19.5, 5.42], [22.6, 5.42], [22.7, 5.62], [23, 5.62], [23.05, 5.45], [23.42, 5.45]], 40); turned(TRIM, c, [[23.05, 5.6], [23.42, 5.85]], 40); turned(TILE, c, [[23.4, 5.9], [25.7, 0.25], [25.9, 0.05]], 40);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, m = [18.68 + 5.42 * cos(a), 1.56 + 5.42 * sin(a)], f = face([m[0] + sin(a), m[1] - cos(a)], [m[0] - sin(a), m[1] + cos(a)]); opening(f, 1, 0.75, 20.9, 22.3, { z: 0.06, band: 0.2, out: 0.14 }); }
  const d = at(28.41, -9.6, 0); turned(PLASTER, d, [[12.9, 4.26], [14.35, 4.26]], 28); turned(TILE, d, [[14.3, 4.5], [15.4, 3.4], [16, 1.9], [16.2, 0.1]], 28); }
// Tiles over the apse and the rooms at the north-east corner, a hipped roof each.
const hip = (x0, x1, n0, n1, y, rise) => { const inset = min(x1 - x0, n1 - n0) / 2, m = (n0 + n1) / 2, q = [at(x0, n0, y), at(x1, n0, y), at(x1, n1, y), at(x0, n1, y)], a = at(x0 + inset, m, y + rise), b = at(x1 - inset, m, y + rise); s.quad(TILE, q[0], q[1], b, a); s.tri(TILE, q[1], q[2], b); s.quad(TILE, q[2], q[3], a, b); s.tri(TILE, q[3], q[0], a); };
hip(24.95, 34.3, -4.6, 7.2, 13.03, 1.7); hip(24.1, 34.6, 7.3, 13.85, 13.96, 1.3); hip(34.1, 43.1, -8.7, 5.6, 12.46, 1.6);

// Windows high in the nave, over the aisles.
const naveN = face([12.92, 7.74], [-32.67, 8.81]), naveS = face([-32.79, -3.76], [12.56, -4.53]);
for (let i = 0; i < 8; i++) { opening(naveN, 6 + i * 4.75, 0.5, 15.2, 17.9, { band: 0.18, out: 0.1 }); opening(naveS, 6.5 + i * 4.75, 0.5, 15.9, 18.1, { band: 0.18, out: 0.1 }); }

// ---- The north wall on Piazza Minerva ----
const north = face([3.05, 13.3], [-33.04, 13.64]), across = (e) => 3.05 - e;
// Three rough steps of the temple, then ten Doric columns that are half hidden in the wall. The wide square slabs on their tops still stick out.
block(GREEK, north, 0, 34.4, 0, 0.34, -0.2, 1.05); block(GREEK, north, 0, 34.4, 0.34, 0.68, -0.2, 0.7); block(GREEK, north, 0, 34.4, 0.68, 1, -0.2, 0.36);
block(OLD, north, -0.2, 36, 0.9, 10.05, -0.6, 0); block(OLD, north, -0.2, 22.6, 0.95, 9.5, -0.2, 0.26); block(GREEK, north, -0.2, 36, 10.05, 11.6, -0.6, 0.22); block(TRIM, north, -0.2, 36, 11.6, 11.8, -0.6, 0.34);
for (let i = 0; i < 9; i++) {
  const x = 1.15 + i * 4.12, spot = north.p(x, 0, -0.45);
  turned(GREEK, spot, [[1, 0.96], [4.2, 0.91], [8.95, 0.72], [9.05, 0.78], [9.15, 0.74], [9.55, 1.12]], 20); block(GREEK, north, x - 1.18, x + 1.18, 9.55, 10.08, -0.6, 0.86);
  // Near the front the columns stand free of the wall, with arched windows between them. Farther on, the wall almost covers them.
  if (i >= 5 && i < 8) opening(north, x + 2.06, 0.3, 6.3, 8.4, { band: 0, z: 0.03 }); else if (i < 5 && i !== 4) block(HOLE, north, x + 1.89, x + 2.23, 6.6, 8.9, 0, 0.29);
  // Grooved blocks of the Greek frieze.
  for (const u of [x, x + 2.06]) for (const k of [-1, 0, 1]) if (u < 35) block(GREEK, north, u + k * 0.28 - 0.1, u + k * 0.28 + 0.1, 10.25, 11.5, 0.2, 0.3);
}
{ const x = across(-16.65); block(TRIM, north, x - 1.05, x + 1.05, 1, 5.3, 0.2, 0.5); block(HOLE, north, x - 0.62, x + 0.62, 1, 4.7, 0.2, 0.54); block(TRIM, north, x - 1.3, x + 1.3, 5.3, 5.65, 0.2, 0.8); block(STEP, north, x - 1.6, x + 1.6, 0, 1, 0, 2); for (let i = 0; i < 3; i++) block(STEP, north, x + 1.6 + i * 0.4, x + 2 + i * 0.4, 0, 0.75 - i * 0.25, 0, 2); }
// The wall above, with round-topped battlements from the Norman years, and plain blocks toward the choir.
block(WALL, north, -0.2, 36, 11.8, 13.02, -0.65, 0.1);
for (let i = 0; i < 17; i++) { const x = 11.1 + i * 1.46; slab(WALL, north, arch(x, 0.55, 13, 14.6, 8), -0.5, 0.05); } for (let i = 0; i < 6; i++) block(WALL, north, 0.2 + i * 1.75, 1.35 + i * 1.75, 13, 13.8, -0.5, 0.05);
// The striped wall of the chapel east of the temple columns, and the plastered corner.
const east = face([23.45, 12.95], [3.35, 13.35]); block(OLD, east, 0, east.l - 0.5, 0, 12.9, -0.5, 0.45); block(TRIM, east, 0, east.l - 0.5, 12.9, 13.25, -0.6, 0.65); block(WALL, east, 0, east.l - 0.5, 13.25, 14, -0.4, 0.4);
for (let y = 1.6; y < 12.4; y += 1.5) block("ashlar #d1bc93", east, 0, east.l - 0.5, y, y + 0.5, 0.4, 0.475); block(OLD, east, 0, east.l - 0.5, 0, 1.5, 0, 0.62);
for (const x of [11.4, 15.8]) { block(TRIM, east, x - 0.85, x + 0.85, 4.7, 7.6, 0.4, 0.6); block(DARK, east, x - 0.5, x + 0.5, 5.1, 7.1, 0.4, 0.64); block(TRIM, east, x - 1, x + 1, 7.6, 7.85, 0.4, 0.8); }
const corner = face([34.51, 13.79], [25, 13.94]); for (const [x, w, y0, y1] of [[7.2, 1, 3.4, 5.6], [7.2, 1, 11, 12.5], [2.6, 1, 3.4, 5.6]]) { block(TRIM, corner, x - w / 2 - 0.22, x + w / 2 + 0.22, y0 - 0.22, y1 + 0.22, 0, 0.1); block(DARK, corner, x - w / 2, x + w / 2, y0, y1, 0, 0.13); } for (const x of [6.4, 8]) { block(TRIM, corner, x - 0.62, x + 0.62, 7.3, 9.9, 0, 0.1); block(DARK, corner, x - 0.4, x + 0.4, 7.5, 9.6, 0, 0.13); }
block(TRIM, corner, 0, corner.l, 6.6, 6.85, 0, 0.16); block(TRIM, corner, -0.2, corner.l + 0.2, 13.6, 13.95, -0.2, 0.4); block(WALL, corner, corner.l - 1.1, corner.l + 0.05, 0, 13.6, -0.3, 0.2);
// Plain windows on the walls to the east and south.
for (const [a, b, n] of [[[42.84, -8.94], [43.2, 5.68], 4], [[1.75, -14.6], [22.93, -14.79], 5], [[22.93, -14.79], [33.76, -15.23], 2]]) { const f = face(a, b); for (let i = 0; i < n; i++) { const x = ((i + 0.5) * f.l) / n; block(TRIM, f, x - 0.7, x + 0.7, 7.7, 10.1, 0, 0.1); block(DARK, f, x - 0.48, x + 0.48, 7.95, 9.85, 0, 0.13); } }

// ---- The front, by Andrea Palma ----
// Seen from the square: x runs to the right (south) from the middle of the front, z comes toward the viewer.
const T = (2 * PI) / 180, MID = [-41.55, 2.75], right = [-sin(T), -cos(T)], F = { p: (x, y, z = 0) => at(MID[0] + right[0] * x + right[1] * z, MID[1] + right[1] * x - right[0] * z, y) }, spot = (x, z) => { const [e, , w] = F.p(x, 0, z); return [e, -w]; };
const HALF = 10.75, FLOOR = 1.3, LOW = 11.3, C1 = 13.6, C2 = 27.3, TOP = 25, SIDES = [-1, 1];
const COLS = [[9.65, 0.95], [5.35, 1.65], [3.12, 2.25]];
// Walls: the wide lower storey, thicker piers behind the pairs of columns, and the narrow upper storey.
block(FRONT, F, -HALF, HALF, 0, C1, -8.6, 0); block(STEP, F, -HALF, HALF, C1 - 0.05, C1 + 0.02, -8.6, 0.2);
block(FRONT, F, -6.3, 6.3, C1, C2 - 0.4, -1.4, 0);
for (const k of SIDES) {
  const span = (a, b) => [min(k * a, k * b), max(k * a, k * b)];
  block(FRONT, F, ...span(2.25, 6.25), FLOOR - 0.3, LOW, 0, 0.55); block(FRONT, F, ...span(2.25, 4.15), FLOOR - 0.3, LOW, 0.5, 1); block(FRONT, F, ...span(8.95, HALF), FLOOR - 0.3, LOW, 0, 0.12);
  for (const [i, [x, z]] of COLS.entries()) {
    const back = [0.1, 0.52, 0.98][i]; pilaster(F, k * x, back, FLOOR + 0.75, LOW, 1.3); block(TRIM, F, k * x - 0.98, k * x + 0.98, FLOOR - 0.02, FLOOR + 0.12, 0, z + 0.98); block(TRIM, F, k * x - 0.9, k * x + 0.9, FLOOR, FLOOR + 0.75, 0, z + 0.9);
    column(F, k * x, z, FLOOR + 0.75, LOW, 0.66); beam(F, k * x - 0.68, k * x + 0.68, LOW, C1, z + 0.55);
  }
  // Side bay: a small door under a gable, and an arched window under a curved lip.
  const x = k * 7.35; beam(F, ...span(6, 8.98), LOW, C1, 0.2);
  block(TRIM, F, x - 1.08, x + 1.08, FLOOR, 5.0, 0, 0.2); opening(F, x, 0.72, FLOOR, 4.35, { m: HOLE, z: 0.2, band: 0.2, out: 0.14, sill: false }); block(TRIM, F, x - 1.3, x + 1.3, 5, 5.25, 0, 0.55); slab(TRIM, F, [[x - 1.3, 5.25], [x + 1.3, 5.25], [x, 6.05]], 0, 0.3); for (const j of SIDES) s.bar(TRIM, F.p(x + j * 1.35, 5.3, 0.3), F.p(x, 6.12, 0.3), 0.16, 0.55);
  block(TRIM, F, x - 1.1, x + 1.1, 7.05, 9, 0, 0.12); opening(F, x, 0.74, 7.3, 9.25, { z: 0.12, band: 0.24, out: 0.2 });
  for (let i = 0; i < 8; i++) { const q = (j) => F.p(x + 1.28 * cos((j / 8) * PI), 9.05 + 1.1 * sin((j / 8) * PI), 0.3); s.bar(TRIM, q(i), q(i + 1), 0.24, 0.5); } for (const j of [-0.36, 0, 0.36]) s.bar(IRON, F.p(x + j, 7.3, 0.2), F.p(x + j, 9.1 - abs(j) * 0.3, 0.2), 0.06); for (const y of [7.8, 8.4]) s.bar(IRON, F.p(x - 0.7, y, 0.2), F.p(x + 0.7, y, 0.2), 0.06);
  // Half of a broken gable rises over each pair of columns toward the middle and stops short.
  const wing = (a, b, y, rise, z0, z1) => { const tilt = rise / (a - b); slab(TRIM, F, [[k * a, y], [k * b, y], [k * b, y + rise], [k * a, y + 0.12]], z0, z1); s.bar(TRIM, F.p(k * (a + 0.25), y + 0.12 - 0.25 * tilt, z1 + 0.05), F.p(k * b, y + rise + 0.1, z1 + 0.05), 0.3, 0.75); for (let i = 1; i < 6; i++) { const u = mix(a, b, i / 6), h = y + rise * (i / 6) - 0.22; block(TRIM, F, k * u - 0.12, k * u + 0.12, h - 0.1, h + 0.1, z1, z1 + 0.3); } };
  // The lower one is curved, the upper one straight.
  { const N = 8, a = 4.75, b = 1.95, q = (i) => [k * mix(a, b, i / N), C1 + 0.1 + 1.85 * sin((i / N) * PI * 0.42) / sin(PI * 0.42)]; slab(TRIM, F, [[k * a, C1], [k * b, C1], ...Array.from({ length: N + 1 }, (_, i) => q(N - i))], 0.6, 2.75);
    for (let i = 0; i < N; i++) { s.bar(TRIM, F.p(...q(i), 1.9), F.p(...q(i + 1), 1.9), 0.3, 2.5); const [x, y] = q(i + 0.5); block(TRIM, F, x - 0.1, x + 0.1, y - 0.42, y - 0.14, 2.7, 3); } }
  // Upper storey: columns on high blocks, set above the lower ones.
  for (const [i, [cx, z]] of [[5.35, 1.4], [3.2, 1.95]].entries()) {
    const back = i ? 0.45 : 0.05; block(FRONT, F, k * cx - 0.8, k * cx + 0.8, C1, 16.3, 0, z + 0.75); block(TRIM, F, k * cx - 0.92, k * cx + 0.92, 16.3, 16.6, 0, z + 0.88); block(TRIM, F, k * cx - 0.88, k * cx + 0.88, C1, C1 + 0.3, 0, z + 0.83);
    pilaster(F, k * cx, back, 16.6, TOP, 1.05); column(F, k * cx, z, 16.6, TOP, 0.55); beam(F, k * cx - 0.58, k * cx + 0.58, TOP, C2, z + 0.45);
  }
  block(FRONT, F, ...span(2.3, 4.2), C1, TOP, 0, 0.45); wing(4, 2.05, C2, 1.9, 0.4, 2.4);
  for (const [a, z] of [[5.9, 1.4], [4.65, 1.4]]) turned(TRIM, F.p(k * a, 0, z), [[C2, 0.22], [C2 + 0.35, 0.12], [C2 + 0.6, 0.24], [C2 + 1.05, 0.03]], 8);
  // A great scroll leans on each side of the upper storey, with leaves of stone above it.
  const curl = Array.from({ length: 26 }, (_, i) => { const a = (i / 25) * 3.1 * PI, r = 1.15 * (1 - i / 31); return [k * (7.75 - r * cos(a)), 15 + r * sin(a)]; }); for (let i = 0; i < 25; i++) s.bar(TRIM, F.p(...curl[i], 0), F.p(...curl[i + 1], 0), 0.3, 0.9);
  slab(FRONT, F, [[k * 6.2, C1], [k * 9, C1], [k * 9, 14.9], [k * 8.1, 16], [k * 7, 16.5], [k * 6.6, 18.6], [k * 6.2, 19.4]], -0.35, 0.2); const S = [[9.2, 15], [8.2, 16.15], [7.1, 16.6], [6.7, 18.6], [6.3, 19.6]]; for (let i = 0; i < 4; i++) s.bar(TRIM, F.p(k * S[i][0], S[i][1], 0), F.p(k * S[i + 1][0], S[i + 1][1], 0), 0.26, 0.85);
  for (const [a, b, c, d] of [[6.5, 17.6, 7.3, 21], [6.7, 17.2, 7.9, 20], [6.9, 16.8, 8.3, 18.9], [7.2, 16.4, 8.6, 17.7]]) { const q = (j) => { const w = j / 5; return F.p(k * (mix(a, c, w ** 1.7) + (w > 0.8 ? 0.25 : 0)), mix(b, d, w ** 0.75) - (w > 0.9 ? 0.3 : 0), 0.05 + 0.3 * w); }; for (let j = 0; j < 5; j++) s.bar(MARBLE, q(j), q(j + 1), 0.4 - j * 0.03, 0.46 - j * 0.04); }
  // Statues on the outer corners: a bishop on the left and a saint with a halo on the right.
  block(FRONT, F, k * 9.65 - 0.95, k * 9.65 + 0.95, C1, 16, -0.9, 1.35); block(TRIM, F, k * 9.65 - 1.1, k * 9.65 + 1.1, 16, 16.35, -1.05, 1.5); block(TRIM, F, k * 9.65 - 1.05, k * 9.65 + 1.05, C1, C1 + 0.25, -0.95, 1.45);
  statue(...spot(k * 9.65, 0.25), 16.35, 3.8, k < 0 ? { hat: true, staff: 1 } : { halo: true });
}
// The middle bay: the great door, a curved gable with a coat of arms, an eagle, and a tablet below the niche.
beam(F, -2.45, 2.45, LOW, C1, 0.55); block(TRIM, F, -2.3, 2.3, FLOOR, 7.6, 0, 0.12);
opening(F, 0, 1.45, FLOOR, 7.25, { m: HOLE, z: 0.12, band: 0.5, out: 0.4, sill: false }); for (let i = -4; i <= 4; i++) s.bar(IRON, F.p(i * 0.31, FLOOR, 0.22), F.p(i * 0.31, 5.8 + (1.45 ** 2 - (i * 0.31) ** 2) ** 0.5 * 0.96, 0.22), 0.07); for (const y of [2.4, 3.6, 4.8, 5.8]) s.bar(IRON, F.p(-1.42, y, 0.22), F.p(1.42, y, 0.22), 0.09);
for (const k of SIDES) { column(F, k * 1.85, 0.55, FLOOR + 0.6, 5.85, 0.21); block(TRIM, F, k * 1.85 - 0.34, k * 1.85 + 0.34, FLOOR, FLOOR + 0.6, 0, 0.9); block(TRIM, F, k * 1.85 - 0.36, k * 1.85 + 0.36, 5.85, 6.15, 0, 0.92); s.bar(TRIM, F.p(k * 2.05, 6.3, 0.4), F.p(k * 1.7, 8.7, 0.4), 0.34, 0.5); turned(TRIM, F.p(k * 2.05, 0, 0.5), [[6.2, 0.08], [6.45, 0.36], [6.75, 0.08]], 8); block(TRIM, F, k < 0 ? -2.25 : 1.35, k < 0 ? -1.35 : 2.25, 8.75, 9.15, 0, 0.85); }
for (let i = 0; i < 12; i++) { const q = (j, r) => F.p(r * cos((j / 12) * PI), 8.95 + r * 0.88 * sin((j / 12) * PI), 0.45); s.bar(TRIM, q(i, 1.55), q(i + 1, 1.55), 0.32, 0.9); }
/** Carved stone read as a cluster of shapes: a shield with a curl on each side and figures beside it. */
const knob = (x, y, z, r) => turned(MARBLE, F.p(x, 0, z), [[y - r, r * 0.3], [y - r * 0.4, r * 0.95], [y + r * 0.4, r * 0.95], [y + r, r * 0.2]], 7);
const crest = (y, z, k, wide = 1) => {
  slab(MARBLE, F, [[0, y - 0.8 * k], [0.45 * k, y - 0.3 * k], [0.5 * k, y + 0.5 * k], [0.2 * k, y + 0.8 * k], [-0.2 * k, y + 0.8 * k], [-0.5 * k, y + 0.5 * k], [-0.45 * k, y - 0.3 * k]], z - 0.4, z + 0.3); knob(0, y + 0.95 * k, z, 0.24 * k);
  for (const j of SIDES) for (const [x, h, r] of [[0.55, 0.55, 0.26], [0.62, 0.1, 0.24], [0.5, -0.4, 0.22], [0.75 + 0.2 * wide, 0.45, 0.26], [0.85 + 0.25 * wide, 0, 0.28], [0.8 + 0.5 * wide, 0.35, 0.2], [0.75 + 0.6 * wide, -0.3, 0.24], [0.7 + 0.85 * wide, -0.45, 0.18]]) knob(j * x * k, y + h * k, z + 0.05, r * k);
};
crest(8.75, 0.45, 0.95, 0.9);
turned(MARBLE, F.p(0, 0, 1.2), [[10.4, 0.1], [10.9, 0.34], [11.7, 0.46], [12.2, 0.3], [12.45, 0.2], [12.7, 0.26], [13, 0.05]], 10); for (const k of SIDES) for (const [a, b] of [[1.75, 12.3], [1.6, 11.9], [1.35, 11.5], [1.05, 11.2]]) s.bar(MARBLE, F.p(k * 0.3, 12, 1.2), F.p(k * a, b, 1.25), 0.3, 0.2);
{ const z = 1.15; slab(TRIM, F, [[-1.9, C1], [1.9, C1], [1.9, 14.3], [1, 14.7], [-1, 14.7], [-1.9, 14.3]], 0.2, z); slab(MARBLE, F, [[-1, 13.5], [1, 13.5], [1.1, 14.5], [-1.1, 14.5]], z, z + 0.35); for (const k of SIDES) s.bar(MARBLE, F.p(k * 1, 13.9, z + 0.2), F.p(k * 1.9, 13.75, z + 0.2), 0.45, 0.25); block(TRIM, F, -2.1, 2.1, 14.7, 15.05, 0, 1.3); block(FRONT, F, -1.8, 1.8, 15.05, 16.3, 0, 0.9); block(TRIM, F, -1.95, 1.95, 16.3, 16.6, 0, 1.1); }
// The niche with Mary, between two small columns under a small cornice and two angels with a shield.
slab(HOLE, F, arch(0, 1.05, 16.6, 21.4), 0, 0.06); block(TRIM, F, -2.2, -1.05, 16.6, 22, 0, 0.5); block(TRIM, F, 1.05, 2.2, 16.6, 22, 0, 0.5); slab(TRIM, F, [[1.05, 20.3], [1.05, 22], [-1.05, 22], ...Array.from({ length: 11 }, (_, i) => [-1.05 * cos((i / 10) * PI), 20.35 + 1.05 * sin((i / 10) * PI)])], 0, 0.5);
for (const k of SIDES) column(F, k * 1.6, 0.78, 16.6, 21.9, 0.24); beam(F, -2, 2, 21.9, 23.1, 0.85, 0, false); statue(...spot(0, 0.75), 16.6, 3.9); crest(23.85, 0.75, 0.95, 1.5);
// The top: a cornice that steps back in the middle, a small gable with figures, and the iron cross.
beam(F, -2.55, 2.55, TOP, C2, 0.4, -1.2); slab(TRIM, F, [[-2.4, C2], [2.4, C2], [0, 28.6]], -0.6, 0.45); for (const k of SIDES) { s.bar(TRIM, F.p(k * 2.4, C2 + 0.05, 0.2), F.p(0, 28.7, 0.2), 0.3, 1.2); s.bar(MARBLE, F.p(k * 1.1, 28.1, 0.4), F.p(k * 0.6, 29.3, 0.4), 0.5); turned(MARBLE, F.p(k * 0.55, 0, 0.4), [[29.2, 0.1], [29.45, 0.26], [29.75, 0.08]], 8); s.bar(MARBLE, F.p(k * 1.1, 28.2, 0.4), F.p(k * 1.7, 28.4, 0.5), 0.36); }
block(TRIM, F, -0.5, 0.5, 28.4, 29.3, -0.4, 0.4); s.bar(IRON, F.p(0, 29.2, 0), F.p(0, 33.4, 0), 0.16); for (const [y, w] of [[32.4, 0.85], [31.5, 1.15]]) { s.bar(IRON, F.p(-w, y, 0), F.p(w, y, 0), 0.14); for (const k of SIDES) s.bar(IRON, F.p(k * w, y - 0.16, 0), F.p(k * w, y + 0.16, 0), 0.12); } for (const k of SIDES) s.bar(IRON, F.p(k * 0.7, 29.2, -0.5), F.p(0, 31.4, 0), 0.08);
// The north side turns the corner with the same pilasters and cornice. An attic runs above it.
{ const f = face([...spot(-HALF, -8.6)], [...spot(-HALF, 0)]); block(TRIM, f, 0, f.l, 0, 1.4, 0, 0.3); for (const x of [0.9, 6.3, 7.75]) pilaster(f, x, 0, 1.4, LOW, 1.25, 0.42); beam(f, 0.2, f.l, LOW, C1, 0.3); beam(f, 5.7, f.l, LOW, C1, 0.5); block(FRONT, f, 0, f.l, C1, 15.4, -1, -0.2); block(TRIM, f, 0, f.l, 15.4, 15.7, -1.1, 0); block(FRONT, f, 0.1, 1.5, C1, 16, -1.1, 0.15); block(TRIM, f, 0, 1.6, 16, 16.3, -1.2, 0.3); }
// Behind the upper storey stands a block with an arch and a clock on the side, and a curved gable at the back.
const bell = [[-41.4, -3.55], [-32.72, -3.7], [-32.67, 8.75], [-41.1, 8.95]], B0 = 24.1; prism(PALE, bell, 0, B0, TILE);
for (const [a, b, clock] of [[bell[2], bell[3], 1], [bell[0], bell[1], 1]]) {
  const f = face(a, b), m = f.l / 2; opening(f, m, 1.95, 15.4, 22.8, { m: HOLE, band: 0.4, out: 0.2 }); block(TRIM, f, 0, f.l, B0 - 0.1, B0 + 0.3, -0.8, 0.35); block(TRIM, f, 0, f.l, B0 + 0.3, B0 + 0.65, -0.8, 0.6); block(PALE, f, 0, f.l, B0 + 0.65, 25.7, -0.7, 0.05);
  slab(PALE, f, [[m - 2.8, 25.7], [m + 2.8, 25.7], [m + 1.7, 26.5], [m + 1.35, 28.5], [m - 1.35, 28.5], [m - 1.7, 26.5]], -0.7, 0.1); block(TRIM, f, m - 1.65, m + 1.65, 28.5, 28.75, -0.85, 0.35); slab(TRIM, f, [[m - 1.65, 28.75], [m + 1.65, 28.75], [m, 29.5]], -0.8, 0.3);
  const N = 20, o = (r, z) => Array.from({ length: N }, (_, i) => [m + r * cos((i / N) * 2 * PI), 27.2 + r * sin((i / N) * 2 * PI)]); slab(TRIM, f, o(1.12), 0.05, 0.16); slab(MARBLE, f, o(0.98), 0.1, 0.2); for (let i = 0; i < 12; i++) { const c = cos((i / 12) * 2 * PI), d = sin((i / 12) * 2 * PI); s.bar(IRON, f.p(m + 0.74 * c, 27.2 + 0.74 * d, 0.21), f.p(m + 0.9 * c, 27.2 + 0.9 * d, 0.21), 0.07, 0.03); } s.bar(IRON, f.p(m, 27.2, 0.22), f.p(m + 0.3, 27.75, 0.22), 0.07, 0.03);
}
{ const f = face(bell[1], bell[2]), pts = [[0.3, 25], [1.9, 25.6], [3.6, 27.2], [5, 27.8], [6.3, 27.95], [7.6, 27.8], [9, 27.2], [10.7, 25.6], [12.2, 25]]; block(TRIM, f, 0, f.l, B0 - 0.1, B0 + 0.5, -0.4, 0.45); slab(PALE, f, [[0, B0], [f.l, B0], ...[...pts].reverse()], -0.7, 0); for (let i = 0; i + 1 < pts.length; i++) s.bar(TRIM, f.p(...pts[i], -0.3), f.p(...pts[i + 1], -0.3), 0.22, 0.95);
  for (const x of [-0.1, f.l - 0.9]) { block(PALE, f, x, x + 1, B0, 26.4, -1, 0.1); block(TRIM, f, x - 0.1, x + 1.1, 26.4, 26.7, -1.1, 0.25); }
  const a = at(-32.9, -3.4, 25.2), b = at(-32.9, 8.4, 25.2), c = at(-40.2, 8.5, 26.6), d = at(-40.4, -3.2, 26.6); s.quad(TILE, a, b, c, d); }

// ---- The raised floor in front, its wide steps, and the low walls with Saint Peter and Saint Paul ----
{ const D = 5.4, W = 10.9, n = 8; block(STEP, F, -W, W, 0, FLOOR, 0, D);
  for (let i = 0; i < n; i++) { const y = FLOOR * (1 - (i + 1) / (n + 1)), d = D + (i + 1) * 0.52; slab2(d, y); }
  // Each step bows out a little in the middle.
  function slab2(d, y) { const edge = Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return [t * (W - 0.4), d + 0.75 * (1 - t * t)]; }); const pts = [[W - 0.4, 0.5], [-(W - 0.4), 0.5], ...edge].map(([x, z]) => spot(x, z)); prism(STEP, pts, 0, y, STEP); }
  for (const k of SIDES) { const x = k * (W + 0.25), f = { p: (u, y, z) => F.p(x + z, y, u) }; for (const [u0, u1, y0, y1, w, m] of [[1.9, 9.6, 0, FLOOR + 0.1, 0.32, WALL], [1.9, 9.6, FLOOR + 1.05, FLOOR + 1.25, 0.26, TRIM]]) block(m, F, x - w, x + w, y0, y1, u0, u1);
    for (let u = 2.3; u < 9.4; u += 0.42) turned(TRIM, F.p(x, 0, u), [[FLOOR + 0.1, 0.13], [FLOOR + 0.35, 0.16], [FLOOR + 0.75, 0.08], [FLOOR + 1.05, 0.13]], 6); for (const u of [2, 5.8]) { block(TRIM, F, x - 0.36, x + 0.36, FLOOR, FLOOR + 1.35, u - 0.36, u + 0.36); turned(TRIM, F.p(x, 0, u), [[FLOOR + 1.35, 0.1], [FLOOR + 1.5, 0.12], [FLOOR + 1.72, 0.27], [FLOOR + 1.98, 0.05]], 10); }
    block(WALL, F, x - 1.2, x + 1.2, 0, 1.7, 9.4, 11.8); block(MARBLE, F, x - 1, x + 1, 1.7, 4.1, 9.6, 11.6); block(MARBLE, F, x - 1.15, x + 1.15, 1.7, 1.95, 9.45, 11.75); block(MARBLE, F, x - 1.2, x + 1.2, 4.1, 4.4, 9.4, 11.8); block(MARBLE, F, x - 0.75, x + 0.75, 4.4, 4.75, 9.85, 11.35); statue(...spot(x, 10.6), 4.75, 2.9); } }

writeFileSync(process.argv[2], glb(s));
let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
console.log(`Syracuse Cathedral: ${n} triangles, ${high.toFixed(1)} m tall, at 37.059595, 15.293815`);
