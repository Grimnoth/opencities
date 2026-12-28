// Pieces for drawing a building in its own directions: flat faces, walls in bands, boxes and tubes. Sheffield's stone buildings use them.
import { ShapeUtils, Vector2 } from "three";
import { shape } from "./tools.mjs";

const { PI, cos, sin, hypot, abs } = Math, rad = (d) => (d * PI) / 180;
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
  return { g, p, face, flat, wall, walls, solid, box, tube };
}
