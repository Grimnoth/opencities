// Drawing tools shared by Gdańsk's landmarks that have their own axes.
import { rect, studio } from "./gdansk-mariacka-gate.mjs";

const { PI, cos, hypot, sin } = Math, LOW = -1, DOWN = -1.2, TAU = 2 * PI;

/** Draws a face seen from both sides. A sloping one gets its underside a little lower, so a roof doesn't cast blotches of shadow on itself. */
export const twoSided = (s) => (m, ...c) => {
  const [a, b, d] = c, [u, v] = [b, d].map((q) => q.map((x, i) => x - a[i])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const tilt = n[1] / (hypot(...n) || 1), top = tilt < 0 ? [...c].reverse() : c, drop = Math.abs(tilt) > 0.2 ? 0.12 : 0;
  s.quad(m, ...top); s.quad(m, ...[...top].reverse().map(([x, y, z]) => [x, y - drop, z]));
};

/** Tools for a building with its own axes: u along `a` from `o`, and v to its left. */
export function site(o, to, { DEEP = "brick #7d3f30", GLASS = "glass #42535f", FRAME = "paint #3a2d28", OAK = "paint #4a2f25", IRON = "metal #2f3133" } = {}) {
  const len = hypot(to[0] - o[0], to[1] - o[1]), a = [(to[0] - o[0]) / len, (to[1] - o[1]) / len], at = [477000 + o[0], 720000 + o[1]], q = studio(at, at, [1, 0]), { k, w, p, s, side } = q, { flat, block } = w;
  const P = (u, v) => [a[0] * u - a[1] * v, a[1] * u + a[0] * v], up = (u, y, v) => { const [e, n] = P(u, v); return [e, y, -n]; }, wall = (u0, v0, u1, v1) => side(P(u0, v0), P(u1, v1)), both = twoSided(s);
  const window = (f, x, wide, y0, y1, { trim = DEEP, head = null, bars = [2, 2], flatter = 1, deep = 0.25, sill = DEEP } = {}) => { const r = p.arch(x, wide, y0, y1, flatter, 8); p.reveal(trim, f, r, 0, -deep); if (head) { const spring = y1 - (wide / 2) * flatter - 0.05; flat(head, f, r.filter(([, y]) => y >= spring - 0.02).concat([]).length > 2 ? [[x + wide / 2, spring], ...r.slice(2), [x - wide / 2, spring]] : r, -deep + 0.03); p.sash(FRAME, GLASS, f, rect(x, wide, y0, spring), -deep, { bars, wide: 0.07, thin: 0.035 }); } else p.sash(FRAME, GLASS, f, r, -deep, { bars, wide: 0.07, thin: 0.035 }); p.trim(trim, f, r, 0.14, 0.03); if (sill) block(sill, f, x - wide / 2 - 0.12, x + wide / 2 + 0.12, y0 - 0.1, y0, -deep, 0.08); return r; };
  const box = (m, top, u0, u1, v0, v1, y0, y1) => { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; const fs = c.map(([x, y], i) => { const [z, t] = c[(i + 1) % 4], f = wall(x, y, z, t); flat(m, f, [[0, y0], [f.long, y0], [f.long, y1], [0, y1]], 0); return f; }); k.lid(top, c.map((x) => P(...x)), y1); return fs; };
  const door = (f, x, wide, h, deep = 0.45, flatter = 1) => { const r = p.arch(x, wide, LOW, h, flatter, 10); p.reveal(DEEP, f, r, 0, -deep); p.sash(OAK, GLASS, f, r, -deep, { bars: [4, 4], wide: 0.12, thin: 0.05 }); p.trim(DEEP, f, r, 0.22, 0.04); return r; };
  /** An even row of windows, `n` of them with `pitch` between their middles around x. */
  const row = (f, x, n, pitch, wide, y0, y1, o) => Array.from({ length: n }, (_, i) => window(f, x + (i - (n - 1) / 2) * pitch, wide, y0, y1, o));
  const cross = (f, x, y) => { s.bar(IRON, f.at(x, y - 0.4, 0.05), f.at(x, y + 0.4, 0.05), 0.06); s.bar(IRON, f.at(x - 0.18, y + 0.15, 0.05), f.at(x + 0.18, y + 0.15, 0.05), 0.06); };
  return { at, k, w, p, s, side, flat, block, P, up, wall, both, window, box, door, row, cross };
}

export const disc = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * cos((i * TAU) / n), y + r * sin((i * TAU) / n)]);

/** What Gdańsk's brick churches share: pointed windows, belts, buttresses, roofs and stepped gables. */
export function church(g, { BRICK, OLD, CREAM, GLASS, TILE, BAR, SILL }) {
  const { k, p, s, flat, block, up, both, w, P } = g;
  const head = (x, wide, y0, y1, round = 0) => (round ? p.arch(x, wide, y0, y1, round, 12) : w.pointed(x, wide, y0, y1));
  const lancet = (f, x, wide, y0, y1, { blind = false, round = 0, trim = OLD, sill = true } = {}) => { const r = head(x, wide, y0, y1, round); p.reveal(trim, f, r, 0, blind ? -0.14 : -0.5); if (blind) flat(CREAM, f, r, -0.14); else p.sash(BAR, GLASS, f, r, -0.5, { bars: [wide > 2 ? 4 : 2, Math.round((y1 - y0) / 0.9)], wide: 0.12, thin: 0.06 }); if (!blind) p.trim(trim, f, r, 0.22, 0.05); if (sill && !blind) k.slab(SILL, f, [[x - wide / 2 - 0.15, y0 - 0.3], [x + wide / 2 + 0.15, y0 - 0.3], [x + wide / 2 + 0.15, y0], [x - wide / 2 - 0.15, y0]], -0.3, 0.14); return r; };
  const plain = (f, y1, holes = [], y0 = DOWN, m = BRICK) => flat(m, f, [[0, y0], [f.long, y0], [f.long, y1], [0, y1]], 0, holes);
  const band = (f, y, { h = 0.22, d = 0.12, m = OLD, x0 = 0, x1 = f.long } = {}) => block(m, f, x0, x1, y, y + h, 0, d);
  const foot = (f, h = 1.1) => block(OLD, f, 0, f.long, DOWN, h, 0, 0.18);
  const buttress = (f, x, wide, deep, y1) => { block(OLD, f, x - wide / 2, x + wide / 2, DOWN, y1 * 0.62, 0, deep); block(OLD, f, x - wide / 2, x + wide / 2, y1 * 0.62, y1, 0, deep * 0.6); for (const [y, a, b] of [[y1 * 0.62, deep * 0.6, deep + 0.08], [y1, 0, deep * 0.6 + 0.08]]) both(SILL, f.at(x - wide / 2 - 0.05, y, b), f.at(x + wide / 2 + 0.05, y, b), f.at(x + wide / 2 + 0.05, y + (b - a) * 0.9, a), f.at(x - wide / 2 - 0.05, y + (b - a) * 0.9, a)); };
  /** A saddle roof along u. `l` and `r` are [v, height] of the two feet, and `end` is u at the far end or a function of v. */
  const saddle = (u0, end, l, [rv, ry], r) => { const u1 = (v) => (typeof end === "function" ? end(v) : end); both(TILE, up(u0, l[1], l[0]), up(u1(l[0]), l[1], l[0]), up(u1(rv), ry, rv), up(u0, ry, rv)); both(TILE, up(u1(r[0]), r[1], r[0]), up(u0, r[1], r[0]), up(u0, ry, rv), up(u1(rv), ry, rv)); s.bar(TILE, up(u0, ry + 0.05, rv), up(u1(rv), ry + 0.05, rv), 0.28); };
  const post = (f, x, y0, y1, r = 0.34, m = OLD) => { const c = f.at(x, 0, -0.3); k.turned(m, c[0], -c[2], [[r, y0], [r, y1], [r * 1.3, y1 + 0.08], [r * 1.3, y1 + 0.25], [0.03, y1 + 0.95]], 4); };
  /** A stepped gable of tall narrow niches between posts, `h` wide on each side of x. */
  const stepped = (f, x, h, y0, top, n) => { const q = (2 * h) / n, rise = (i) => y0 + 1.2 + (top - y0 - 1.2) * (1 - Math.abs(2 * i - n + 1) / n); for (let i = 0; i < n; i++) { const a = x - h + q * i, y = rise(i); block(BRICK, f, a, a + q, y0 - 0.2, y, -0.7, 0.04); const r = w.pointed(a + q / 2, q - 0.62, y0 + 0.45, y - 0.35); if (y - y0 > 1.6) { flat(CREAM, f, r, 0.06); p.trim(OLD, f, r, 0.1, 0.1); } block(OLD, f, a, a + q, y, y + 0.16, -0.75, 0.12); } for (let i = 0; i <= n; i++) post(f, x - h + q * i, y0 - 0.2, Math.max(rise(Math.min(i, n - 1)), rise(Math.max(i - 1, 0))) + 0.5, 0.3); };
  const cross = (e, n, y, h = 1.3, m = "metal #2f3133") => { k.turned(m, e, n, [[0.05, y], [0.03, y + h]], 5); s.bar(m, [e - 0.28, y + h * 0.7, -n], [e + 0.28, y + h * 0.7, -n], 0.05); };
  return { lancet, plain, band, foot, buttress, saddle, post, stepped, cross, P };
}
