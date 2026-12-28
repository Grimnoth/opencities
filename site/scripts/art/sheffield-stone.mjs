// What Sheffield's stone buildings share: walls with windows, roofs, pinnacles, parapets and spires, drawn with the pieces in football-ground.mjs.
import { ground, UP } from "./sheffield-pieces.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, sin, hypot, max, round, sqrt } = Math;

/** `turn` is how many degrees "along" points north of east, and `spot` is where the model hangs. Plans run counterclockwise, so walls face outward. `m` names the materials: wall, trim, roof, glass and dark. */
export function masons({ turn = 0, spot = [0, 0] }, m) {
  const k = ground({ turn, spot }), { face, tube } = k;
  /** One wall, seen from outside with `a` on its left. at(s, z, o) is a spot s meters along it, z high and o out. */
  const side = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]]; return { l, t, n, N: [...n, 0], at: (s, z, o = 0) => [a[0] + t[0] * s + n[0] * o, a[1] + t[1] * s + n[1] * o, z] }; };
  const sides = (plan) => plan.map((a, i) => side(a, plan[(i + 1) % plan.length]));
  const panel = (c, w, s0, s1, z0, z1, o = 0) => face(c, [w.at(s0, z0, o), w.at(s1, z0, o), w.at(s1, z1, o), w.at(s0, z1, o)], w.N);
  /** A block that stands out from a wall. */
  const block = (c, w, s0, s1, z0, z1, o = 0.3, from = 0) => { panel(c, w, s0, s1, z0, z1, o); face(c, [w.at(s0, z1, from), w.at(s1, z1, from), w.at(s1, z1, o), w.at(s0, z1, o)], UP); face(c, [w.at(s0, z0, from), w.at(s1, z0, from), w.at(s1, z0, o), w.at(s0, z0, o)], [0, 0, -1]); for (const [s, d] of [[s0, -1], [s1, 1]]) face(c, [w.at(s, z0, from), w.at(s, z1, from), w.at(s, z1, o), w.at(s, z0, o)], [w.t[0] * d, w.t[1] * d, 0]); };
  /** The line over an opening, from its left end to its right one, with z above its springing. */
  const head = (r, arch, n = 8) => arch === "round" ? Array.from({ length: n + 1 }, (_, i) => [-r * cos((i / n) * PI), r * sin((i / n) * PI)]) : arch === "pointed" ? Array.from({ length: n + 1 }, (_, i) => { const x = mix(-r, r, i / n), q = 0.6 * r; return [x, sqrt(max(0, (r + q) ** 2 - (Math.abs(x) + q) ** 2))]; }) : [[-r, 0], [r, 0]];
  const rise = (r, arch) => max(...head(r, arch).map(([, z]) => z));
  /** A window `w` wide in the middle of `s`, from z0 to z1 at the top of its arch, with a stone frame, bars up and bars across. */
  const window = (wall, s, w, z0, z1, { arch = "flat", cols = 2, rows = 2, frame = 0.28, out = 0.16, bar = 0.11, glass = m.glass, trim = m.trim, sill = true } = {}) => {
    const r = w / 2, base = z1 - rise(r, arch), top = head(r, arch).map(([x, z]) => [s + x, base + z]), big = head(r + frame, arch).map(([x, z]) => [s + x, base + z]), P = ([x, z], o) => wall.at(x, z, o), topAt = (x) => { for (let i = 1; i < top.length; i++) if (x <= top[i][0] + 1e-6) return mix(top[i - 1][1], top[i][1], (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1)); return base; };
    for (let i = 0; i + 1 < top.length; i++) { const [a, b] = [top[i], top[i + 1]]; face(glass, [P([a[0], z0], 0.04), P([b[0], z0], 0.04), P(b, 0.04), P(a, 0.04)], wall.N); if (frame) { const [c, d] = arch === "flat" ? [[a[0] - frame, a[1] + frame], [b[0] + frame, b[1] + frame]] : [big[i], big[i + 1]]; face(trim, [P(a, out), P(b, out), P(d, out), P(c, out)], wall.N); face(trim, [P(a, 0), P(b, 0), P(b, out), P(a, out)], [0, 0, -1]); } }
    if (frame) for (const d of [-1, 1]) { const x = s + d * r; panel(trim, wall, Math.min(x, x + d * frame), max(x, x + d * frame), z0, base, out); face(trim, [P([x, z0], 0), P([x, base], 0), P([x, base], out), P([x, z0], out)], [-d * wall.t[0], -d * wall.t[1], 0]); }
    if (sill) block(trim, wall, s - r - frame * 1.3, s + r + frame * 1.3, z0 - 0.25, z0, out + 0.12);
    for (let i = 1; i < cols; i++) { const x = s - r + (w * i) / cols; panel(trim, wall, x - bar / 2, x + bar / 2, z0, topAt(x), 0.1); }
    for (let i = 1; i < rows; i++) { const z = z0 + ((base - z0) * i) / rows * (arch === "flat" ? 1 : 1.12); panel(trim, wall, s - r, s + r, z - bar / 2, z + bar / 2, 0.1); }
  };
  /** Rings with n sides around a spot, from [radius, height] pairs. */
  const turned = (c, [x, y], list, n = 8, off = 0.5) => { const ring = ([r, z]) => Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a), z]; }); for (let j = 0; j + 1 < list.length; j++) { const A = ring(list[j]), B = ring(list[j + 1]), slope = list[j][0] - list[j + 1][0], up = list[j + 1][1] - list[j][1]; for (let i = 0; i < n; i++) { const h = (i + 1) % n, a = ((i + 0.5 + off) / n) * 2 * PI, N = [cos(a) * (up || 0), sin(a) * (up || 0), slope]; if (list[j][0] < 0.01) face(c, [A[i], B[h], B[i]], N); else if (list[j + 1][0] < 0.01) face(c, [A[i], A[h], B[i]], N); else face(c, [A[i], A[h], B[h], B[i]], N); } } };
  /** A square post with a pyramid on it. */
  const pinnacle = (c, at, z, w, h, body = 0.45, turned2 = 0.5) => turned(c, at, [[w * 0.707, z], [w * 0.707, z + h * body], [w * 0.9, z + h * body], [w * 0.9, z + h * body + 0.12], [w * 0.5, z + h * body + 0.12], [0, z + h]], 4, turned2);
  /** A roof over four corners, with its ridge halfway between the sides p0-p1 and p3-p2. `hip` is how far the ridge stays from each end. */
  const roof = (c, [p0, p1, p2, p3], z0, z1, { hip = [0, 0], gable = m.wall } = {}) => {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = mid(p0, p3), r = mid(p1, p2), l = hypot(r[0] - q[0], r[1] - q[1]), on = (t) => [mix(q[0], r[0], t), mix(q[1], r[1], t), z1], A = on(hip[0] / l), B = on(1 - hip[1] / l), up = (p) => [...p, z0];
    const d = [p0[0] - p3[0], p0[1] - p3[1]], e = [r[0] - q[0], r[1] - q[1]];
    face(c, [up(p0), up(p1), B, A], [...d, 1]); face(c, [up(p3), up(p2), B, A], [-d[0], -d[1], 1]);
    face(hip[0] ? c : gable, [up(p0), up(p3), A], [-e[0], -e[1], hip[0] ? 1 : 0]); face(hip[1] ? c : gable, [up(p1), up(p2), B], [e[0], e[1], hip[1] ? 1 : 0]);
  };
  /** A low open parapet of balusters between posts. */
  const balustrade = (w, z, h = 1.1, { from = 0, to = w.l, step = 3.6, o = 0.05 } = {}) => { const n = max(1, round((to - from) / step)); const both = (s0, s1, a, b) => { panel(m.trim, w, s0, s1, a, b, o); face(m.trim, [w.at(s0, a, o - 0.25), w.at(s1, a, o - 0.25), w.at(s1, b, o - 0.25), w.at(s0, b, o - 0.25)], w.N.map((v) => -v)); }; both(from, to, z, z + 0.22); both(from, to, z + h - 0.2, z + h); face(m.trim, [w.at(from, z + h, o - 0.25), w.at(to, z + h, o - 0.25), w.at(to, z + h, o), w.at(from, z + h, o)], UP); for (let i = 0; i <= n; i++) { const s = mix(from + 0.25, to - 0.25, i / n); block(m.trim, w, s - 0.25, s + 0.25, z, z + h + 0.1, o + 0.08, o - 0.33); if (i < n) { const e = mix(from + 0.25, to - 0.25, (i + 1) / n), c = round((e - s) / 0.52); for (let j = 1; j < c; j++) { const q = mix(s, e, j / c); both(q - 0.11, q + 0.11, z + 0.22, z + h - 0.2); } } } };
  /** Battlements along a wall. */
  const battlements = (w, z, h = 0.9, { from = 0, to = w.l, step = 1.7, o = 0.1 } = {}) => { const n = max(1, round((to - from) / step)); block(m.trim, w, from, to, z, z + h * 0.45, o, o - 0.35); for (let i = 0; i < n; i++) { const s = mix(from, to, (i + 0.5) / n); block(m.trim, w, s - step * 0.28, s + step * 0.28, z + h * 0.45, z + h, o, o - 0.35); } };
  /** A plain body: walls from z0 to z1 around a plan. */
  const body = (plan, z0, z1, c = m.wall) => { for (const w of sides(plan)) panel(c, w, 0, w.l, z0, z1); };
  const band = (w, z, h = 0.35, o = 0.22, c = m.trim) => block(c, w, 0, w.l, z, z + h, o);
  return { ...k, side, sides, panel, block, window, turned, pinnacle, roof, balustrade, battlements, body, band, tube };
}
export const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
