// What Birmingham's Victorian and Edwardian landmarks share: walls with windows, turrets and domes, on top of the drawing kit of the football grounds.
import { ground, steps } from "./football-ground.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, sin, hypot, round, max } = Math, rad = (d) => (d * PI) / 180;

/** `turn` is as in `ground`. `STONE` is the material of frames and bands, and `GLASS` of windows. */
export function kit({ turn, STONE = "ashlar #cabd9d", GLASS = "glass #46525b", LEAD = "lead #9aa1a6", GREY = "metal #8d9294" }) {
  const k = ground({ turn }), { face, tube, solid } = k;
  /** A window on the wall from `a` to `b`, seen from the side `n`: `at` meters along it, with a stone frame and a round top if `arch`. */
  const pane = (a, b, n, at, w, z0, z1, { arch = false, m = GLASS, frame = STONE, bars = 0, out = 0.06 } = {}) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = hypot(n[0], n[1]), e = [n[0] / N, n[1] / N], spot = (s, z, o) => [a[0] + t[0] * (at + s) + e[0] * o, a[1] + t[1] * (at + s) + e[1] * o, z];
    const plate = (mat, half, lo, hi, o) => { const top = arch ? steps(180, 0, 30).map((d) => [half * cos(rad(d)), hi - half + half * sin(rad(d))]) : [[-half, hi], [half, hi]], pts = [[-half, lo], ...top, [half, lo]]; for (let i = 1; i + 1 < pts.length; i++) face(mat, [pts[0], pts[i], pts[i + 1]].map(([s, z]) => spot(s, z, o)), [e[0], e[1], 0]); };
    if (frame) plate(frame, w / 2 + 0.3, z0 - 0.3, z1 + 0.3, out);
    plate(m, w / 2, z0, z1, out + 0.05);
    for (let i = 1; i <= bars; i++) { const s = -w / 2 + (w * i) / (bars + 1); face(STONE, [[s - 0.09, z0], [s + 0.09, z0], [s + 0.09, z1 - (arch ? w * 0.12 : 0)], [s - 0.09, z1 - (arch ? w * 0.12 : 0)]].map(([x, z]) => spot(x, z, out + 0.09)), [e[0], e[1], 0]); }
  };
  /** Windows spread evenly over a wall, about `every` meters apart. */
  const panes = (a, b, n, every, w, z0, z1, o = {}) => { const l = hypot(b[0] - a[0], b[1] - a[1]), c = max(1, round((l - (o.edge ?? 1.5) * 2) / every)); for (let i = 0; i < c; i++) pane(a, b, n, (o.edge ?? 1.5) + ((i + 0.5) * (l - (o.edge ?? 1.5) * 2)) / c, w, z0, z1, o); };
  const ring = (c, r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = rad(turn) + ((i + 0.5) / n) * 2 * PI; return [c[0] + r * cos(a), c[1] + r * sin(a)]; });
  /** A dome with ribs of its own shape, over a round or many-sided plan. */
  const dome = (m, c, r, z0, z1, n = 24, rows = 6, top = 0) => { for (let j = 0; j < rows; j++) { const [p, q] = [j, j + 1].map((i) => (i / rows) * (PI / 2)), A = ring(c, mix(top, r, cos(p)), n), B = ring(c, mix(top, r, cos(q)), n), [za, zb] = [p, q].map((v) => mix(z0, z1, sin(v))); for (let i = 0; i < n; i++) { const o = (i + 1) % n, out = [A[i][0] + A[o][0] - 2 * c[0], A[i][1] + A[o][1] - 2 * c[1], r]; face(m, [[...A[i], za], [...A[o], za], [...B[o], zb]], out); face(m, [[...A[i], za], [...B[o], zb], [...B[i], zb]], out); } } };
  /** A little round tower with a lead cap and a finial. */
  const turret = (c, r, z0, z1, m = STONE) => { solid(m, ring(c, r, 10), z0, z1, STONE); solid(STONE, ring(c, r + 0.22, 10), z1 - 0.7, z1, STONE); dome(LEAD, c, r * 0.98, z1, z1 + r * 1.05, 10, 4); tube(GREY, [...c, z1 + r], [...c, z1 + r + 1.6], 0.14, 0.05, 5); };
  return { ...k, pane, panes, ring, dome, turret };
}
