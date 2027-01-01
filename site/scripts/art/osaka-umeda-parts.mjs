// Shared pieces for the Osaka landmarks: walls, glass fronts, curved walls, trusses and trees.
import { rect, round } from "./tools.mjs";
export const { PI, cos, sin, hypot, floor, round: near, sign, abs, max, min, sqrt } = Math;

// ---- Straight walls. A ring is [x, z] corners, counterclockwise seen from above. ----
export const flat = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
export const up = (r, y) => r.map(([x, z]) => [x, y, z]);
/** A rectangle with round corners. `r` is one radius, or four from the southwest. */
export function soft(x0, z0, x1, z1, r, n = 6) {
  const q = Array.isArray(r) ? r : [r, r, r, r];
  const c = [[x0 + q[0], z1 - q[0], PI], [x1 - q[1], z1 - q[1], 1.5 * PI], [x1 - q[2], z0 + q[2], 0], [x0 + q[3], z0 + q[3], 0.5 * PI]];
  return c.flatMap(([x, z, a], i) => (q[i] ? Array.from({ length: n + 1 }, (_, k) => { const t = a + (k / n) * (PI / 2); return [x + q[i] * cos(t), z - q[i] * sin(t)]; }) : [[x, z]]));
}
export const block = (s, m, r, y0, y1, o) => s.skin(m, [up(r, y0), up(r, y1)], o);
export const side = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { l, at: (t, y, out = 0) => [a[0] + d[0] * t - d[1] * out, y, a[1] + d[1] * t + d[0] * out] }; };
export const edges = (r) => r.map((a, i) => side(a, r[(i + 1) % r.length]));
export const pane = (s, m, w, t0, t1, y0, y1, out = 0.08) => s.quad(m, w.at(t0, y0, out), w.at(t1, y0, out), w.at(t1, y1, out), w.at(t0, y1, out));
/** A slab standing on a wall, `deep` meters out. */
export function slab(s, m, w, t0, t1, y0, y1, deep, from = 0) {
  const p = [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
  s.quad(m, ...p.map(([t, y]) => w.at(t, y, deep)));
  p.forEach(([t, y], i) => { const [u, v] = p[(i + 1) % 4]; s.quad(m, w.at(t, y, from), w.at(u, v, from), w.at(u, v, deep), w.at(t, y, deep)); });
}
/** An upright fin on a wall, `t` along it, from `a` to `b` meters out. */
export const fin = (s, m, w, t, wide, y0, y1, a, b) => { const p = t - wide / 2, q = t + wide / 2; pane(s, m, w, p, q, y0, y1, b); s.quad(m, w.at(p, y0, a), w.at(p, y0, b), w.at(p, y1, b), w.at(p, y1, a)); s.quad(m, w.at(q, y0, b), w.at(q, y0, a), w.at(q, y1, a), w.at(q, y1, b)); s.quad(m, w.at(p, y0, a), w.at(q, y0, a), w.at(q, y0, b), w.at(p, y0, b)); s.quad(m, w.at(p, y1, b), w.at(q, y1, b), w.at(q, y1, a), w.at(p, y1, a)); };
/** The same scatter every time. */
export const chance = (...v) => { const t = sin(v.reduce((k, n, i) => k + n * (12.9898 + i * 65.233), 1.7)) * 43758.5453; return t - floor(t); };
/** A glass front: some panes in other tints, thin uprights, and a line at each floor. */
export function curtain(s, w, y0, y1, { floor: f = 4, pitch = 3, tints = [], share = 0.3, line, thick = 0.9, post, wide = 0.18, out = 0 }) {
  const n = max(1, near(w.l / pitch)), p = w.l / n, rows = max(1, near((y1 - y0) / f)), h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * h;
    if (line) pane(s, line, w, 0, w.l, y, y + thick, out + 0.1);
    for (let i = 0; i < n; i++) { const c = chance(i, j, w.l, w.at(0, 0)[0], w.at(0, 0)[2]); if (c < share && tints.length) pane(s, tints[floor((c / share) * tints.length)], w, i * p + 0.1, (i + 1) * p - 0.1, y + (line ? thick : 0.1), y + h - 0.08, out + 0.05); }
  }
  if (post) for (let i = 1; i < n; i++) pane(s, post, w, i * p - wide / 2, i * p + wide / 2, y0, y1, out + 0.12);
}
/** Square windows in rows. */
export function holes(s, m, w, y0, y1, { floor: f = 4, pitch = 3, wide = 1.6, tall = 1.8, edge = 1 }) { const n = floor((w.l - 2 * edge) / pitch) || 1, p = (w.l - 2 * edge) / n; for (let y = y0 + (f - tall) / 2; y + tall < y1; y += f) for (let i = 0; i < n; i++) pane(s, m, w, edge + p * (i + 0.5) - wide / 2, edge + p * (i + 0.5) + wide / 2, y, y + tall); }
/** A round window. */
export const port = (s, m, w, t, y, r, out = 0.1, n = 12) => { const p = (k) => w.at(t + r * cos((k / n) * 2 * PI), y + r * sin((k / n) * 2 * PI), out); for (let i = 0; i < n; i++) s.tri(m, w.at(t, y, out), p(i), p(i + 1)); };

// ---- Curved walls ----
/** A smooth line through points, cut into short pieces. */
export function smooth(p, step = 2) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)], n = max(1, near(hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  return [...out, p.at(-1)];
}
/** A wall along a bent line, used the same way as a straight one. */
export function bend(p) {
  const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const way = p.map((_, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  return { l: at.at(-1), at(t, y, out = 0) { let i = 1; while (i < p.length - 1 && at[i] < t) i++; const k = (t - at[i - 1]) / (at[i] - at[i - 1]), m = (a, b) => a + (b - a) * k, x = m(way[i - 1][0], way[i][0]), z = m(way[i - 1][1], way[i][1]), l = hypot(x, z); return [m(p[i - 1][0], p[i][0]) - (z / l) * out, y, m(p[i - 1][1], p[i][1]) + (x / l) * out]; } };
}
/** Calls f for each short piece of a stretch of wall. */
export const pieces = (t0, t1, step, f) => { const n = max(1, near((t1 - t0) / step)); for (let i = 0; i < n; i++) f(t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n, i); };
export const strip = (s, m, w, t0, t1, y0, y1, out = 0, step = 2.4) => pieces(t0, t1, step, (a, b) => pane(s, m, w, a, b, y0, y1, out));
/** A shelf along a wall, from `a` to `b` meters out: front, top, underside and ends. */
export function shelf(s, m, w, t0, t1, y0, y1, a, b, step = 2.4, under = m) {
  pieces(t0, t1, step, (p, q) => { pane(s, m, w, p, q, y0, y1, b); s.quad(m, w.at(p, y1, b), w.at(q, y1, b), w.at(q, y1, a), w.at(p, y1, a)); s.quad(under, w.at(p, y0, a), w.at(q, y0, a), w.at(q, y0, b), w.at(p, y0, b)); });
  s.quad(m, w.at(t0, y0, a), w.at(t0, y0, b), w.at(t0, y1, b), w.at(t0, y1, a)); s.quad(m, w.at(t1, y0, b), w.at(t1, y0, a), w.at(t1, y1, a), w.at(t1, y1, b));
}

// ---- Steel ----
/** An open frame of bars around a square, for lift shafts. */
export function lattice(s, m, x, z, w, y0, y1, step, bar) { const c = rect(x, z, w, w, 0); for (let y = y0; y < y1 - 0.1; y += step) c.forEach((p, k) => { const q = c[(k + 1) % 4], t = min(y + step, y1); s.bar(m, [p[0], t, p[2]], [q[0], t, q[2]], bar); s.bar(m, [p[0], y, p[2]], [q[0], t, q[2]], bar * 0.7); }); for (const p of c) s.bar(m, [p[0], y0, p[2]], [p[0], y1, p[2]], bar * 1.4); }
/** A flat truss between two lines of points. */
export const web = (s, m, a, b, n, chord, brace) => { const p = (l, t) => l[0].map((v, i) => v + (l[1][i] - v) * t); s.bar(m, a[0], a[1], chord); s.bar(m, b[0], b[1], chord); for (let i = 0; i < n; i++) { s.bar(m, p(i % 2 ? a : b, i / n), p(i % 2 ? b : a, (i + 1) / n), brace); s.bar(m, p(a, i / n), p(b, i / n), brace); } s.bar(m, a[1], b[1], brace); };

// ---- Life ----
/** A small tree: a trunk and two lumps of leaves. */
export function tree(s, x, z, y, h, [green, light, trunk], seed = x + z) {
  const r = h * (0.24 + 0.1 * chance(seed, 1)), n = 6; s.bar(trunk, [x, y, z], [x, y + h * 0.5, z], h * 0.04);
  for (const [m, dx, dz, a, b, k] of [[green, 0, 0, 0.32, 0.86, 1], [light, r * 0.4 * (chance(seed, 2) - 0.5) * 2, r * 0.5 * (chance(seed, 3) - 0.5) * 2, 0.6, 1, 0.66]]) { const g = (t, q) => round(r * k * q, y + h * (a + (b - a) * t), n, x + dx, z + dz); s.skin(m, [g(0, 0.45), g(0.35, 1), g(0.7, 0.85), g(1, 0.3)], { base: true }); }
}
