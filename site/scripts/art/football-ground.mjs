// What Manchester's two football grounds share: stands with rows of seats, roofs, walls and tubes, drawn in the ground's own directions.
import { ShapeUtils, Vector2 } from "three";
import { mix, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, max, min, round } = Math, rad = (d) => (d * PI) / 180;
export const UP = [0, 0, 1], DOWN = [0, 0, -1];

/** Spots are [along, across, up] in meters. `turn` is how many degrees "along" points north of east, and `spot` is where the model hangs on the map. */
export function ground({ turn = 0, spot = [0, 0] } = {}) {
  const g = shape(), c = cos(rad(turn)), s = sin(rad(turn));
  const p = ([u, v, h]) => { const x = u - spot[0], y = v - spot[1]; return [x * c - y * s, h, -(x * s + y * c)]; };
  /** A flat piece, seen from the side that `n` points to. */
  const face = (m, pts, n) => {
    const [a, b, d] = pts, x = b.map((q, i) => q - a[i]), y = d.map((q, i) => q - a[i]), k = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], q = (k < 0 ? [...pts].reverse() : pts).map(p);
    for (let i = 1; i + 1 < q.length; i++) g.tri(m, q[0], q[i], q[i + 1]);
  };
  /** A plan filled at a height, or at the height that `h` gives for each corner. */
  const flat = (m, plan, h, n = UP) => { const z = typeof h === "function" ? h : () => h; for (const t of ShapeUtils.triangulateShape(plan.map(([x, y]) => new Vector2(x, y)), [])) face(m, t.map((i) => [...plan[i], z(...plan[i])]), n); };
  /** A wall between two spots, in bands: [material, bottom, top]. The top of the last band may differ at the two ends. */
  const wall = (bands, a, b, n) => { for (const [m, lo, hi, hi2 = hi, lo2 = lo] of bands) face(m, [[...a, lo], [...b, lo2], [...b, hi2], [...a, hi]], n); };
  const turning = (plan) => plan.reduce((t, a, i) => { const b = plan[(i + 1) % plan.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0);
  /** Walls along a line of spots, seen from its right side, or from outside when it is closed. */
  const walls = (bands, line, { closed = false } = {}) => { const w = closed && turning(line) < 0 ? -1 : 1; for (let i = 0; i + (closed ? 0 : 1) < line.length; i++) { const a = line[i], b = line[(i + 1) % line.length]; wall(typeof bands === "function" ? bands(i) : bands, a, b, [(b[1] - a[1]) * w, (a[0] - b[0]) * w, 0]); } };
  const solid = (m, plan, h0, h1, lid = m) => { walls([[m, h0, h1]], plan, { closed: true }); flat(lid, plan, h1); };
  const box = (m, [x, y], w, d, h0, h1, { turn: q = 0, lid = m } = {}) => { const e = cos(rad(q)), f = sin(rad(q)); solid(m, [[-w, -d], [w, -d], [w, d], [-w, d]].map(([i, j]) => [x + (i * e - j * f) / 2, y + (i * f + j * e) / 2]), h0, h1, lid); };
  const tube = (m, a, b, r0, r1 = r0, n = 6) => {
    const A = p(a), B = p(b), d = B.map((v, i) => v - A[i]), l = hypot(...d), t = d.map((v) => v / l), o = abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], x3 = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let u = x3(t, o); const lu = hypot(...u); u = u.map((v) => v / lu); const w = x3(t, u), ring = (q, r) => Array.from({ length: n }, (_, i) => { const f = (i / n) * 2 * PI; return q.map((v, j) => v + r * (cos(f) * u[j] + sin(f) * w[j])); }), P = ring(A, r0), Q = ring(B, r1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(m, P[i], P[j], Q[j], Q[i]); }
  };
  /** Joins two lines of the same number of spots. `n` is where the piece faces. */
  const strip = (m, a, b, n) => { for (let i = 0; i + 1 < a.length; i++) { const f = typeof n === "function" ? n(i) : n; face(m, [a[i], a[i + 1], b[i + 1]], f); face(m, [a[i], b[i + 1], b[i]], f); } };
  /** Rows of seats from a front line up to a back line, as steps with stairs between the blocks. `mid` is a spot that the rows look toward. */
  const seats = (m, front, back, rows, { mid = [0, 0], stairs = "concrete #9a9c9b", every = 0 } = {}) => {
    const at = (i, t) => front[i].map((v, k) => mix(v, back[i][k], t));
    for (let r = 0; r < rows; r++) for (let i = 0; i + 1 < front.length; i++) {
      const [a, b] = [at(i, r / rows), at(i + 1, r / rows)], [c1, d1] = [at(i, (r + 1) / rows), at(i + 1, (r + 1) / rows)], look = [mid[0] - a[0], mid[1] - a[1], 0], q = every && i % every === every - 1 && hypot(b[0] - a[0], b[1] - a[1]) < 3 ? stairs : m, z = c1[2], z2 = d1[2];
      face(q, [a, b, [b[0], b[1], z2], [a[0], a[1], z]], look);
      face(q, [[a[0], a[1], z], [b[0], b[1], z2], d1, c1], UP);
    }
  };
  /** A field with stripes and its lines, `long` by `wide`, around the middle. */
  const field = (h, { long = 105, wide = 68, stripes = 18, edge = [4, 4], grass = ["plain #4f8238", "plain #5b9140"], turned = 0 } = {}) => {
    const c2 = cos(rad(turned)), s2 = sin(rad(turned)), f = (x, y, z = h) => [x * c2 - y * s2, x * s2 + y * c2, z], X = long / 2, Y = wide / 2, L = "paint #eef1ec";
    face(grass[0], [f(-X - edge[0], -Y - edge[1], h - 0.03), f(X + edge[0], -Y - edge[1], h - 0.03), f(X + edge[0], Y + edge[1], h - 0.03), f(-X - edge[0], Y + edge[1], h - 0.03)], UP);
    for (let i = 0; i < stripes; i++) { const a = -X + (i * long) / stripes, b = a + long / stripes; face(grass[i % 2], [f(a, -Y), f(b, -Y), f(b, Y), f(a, Y)], UP); }
    const line = (x0, y0, x1, y1, w = 0.09) => { const l = hypot(x1 - x0, y1 - y0), i = ((y1 - y0) / l) * w, j = ((x0 - x1) / l) * w, z = h + 0.05; face(L, [f(x0 - i, y0 - j, z), f(x1 - i, y1 - j, z), f(x1 + i, y1 + j, z), f(x0 + i, y0 + j, z)], UP); };
    line(-X, -Y, X, -Y); line(-X, Y, X, Y); line(-X, -Y, -X, Y); line(X, -Y, X, Y); line(0, -Y, 0, Y);
    for (const k of [-1, 1]) { for (const [d, w] of [[16.5, 20.16], [5.5, 9.16]]) { line(k * X, -w, k * (X - d), -w); line(k * X, w, k * (X - d), w); line(k * (X - d), -w, k * (X - d), w); } }
    for (let i = 0; i < 32; i++) line(9.15 * cos((i * PI) / 16), 9.15 * sin((i * PI) / 16), 9.15 * cos(((i + 1) * PI) / 16), 9.15 * sin(((i + 1) * PI) / 16));
    for (const k of [-1, 1]) { const W = "paint #f3f3f0", a = f(k * X, -3.66), b = f(k * X, 3.66); for (const q of [a, b]) tube(W, q, [q[0], q[1], h + 2.44], 0.08, 0.08, 4); tube(W, [a[0], a[1], h + 2.44], [b[0], b[1], h + 2.44], 0.08, 0.08, 4); }
  };
  return { g, p, face, flat, wall, walls, solid, box, tube, strip, seats, field };
}

/** A line around three sides, open to the south: up the west side, around two round corners and down the east side. The third number is 0 on the west and east sides, 1 on the north side, and in between around the corners. */
export function horseshoe({ west, north, east, south, r, from = south, bits = 8, long = 12, side = 8 }) {
  const out = [], add = (x, y, t) => out.push([x, y, t]);
  for (let i = 0; i <= side; i++) add(west, mix(from, north - r, i / side), 0);
  for (let i = 1; i <= bits; i++) { const a = PI - (i / bits) * (PI / 2); add(west + r + r * cos(a), north - r + r * sin(a), i / bits); }
  for (let i = 1; i <= long; i++) add(mix(west + r, east - r, i / long), north, 1);
  for (let i = 1; i <= bits; i++) { const a = PI / 2 - (i / bits) * (PI / 2); add(east - r + r * cos(a), north - r + r * sin(a), 1 - i / bits); }
  for (let i = 1; i <= side; i++) add(east, mix(north - r, from, i / side), 0);
  return out;
}
/** The same line with heights: `side` on the west and east, `north` on the north. */
export const raised = (line, side, north = side) => line.map(([x, y, t]) => [x, y, mix(side, north, t)]);
export const steps = (from, to, size) => { const n = max(1, round(abs(to - from) / size)); return Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)); };
export { max, min };
