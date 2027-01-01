// Parts that the models around the Bountiful Utah Temple share: the green railing and fence with their circles, lamps with globes, benches, pots, the pool, and lawns and beds at measured levels.
import { gon, inside, rect, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const { PI, cos, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
export const GREEN = "metal #35524a", HEDGE = "planting #3f6135", LEAF = ["planting #456d38", "planting #557c3d", "planting #395c37", "planting #62803f"];

/** A garden kit around a spot. `level(v)` is the height of `v` meters over the paving before the temple's doors. */
export function park(at) {
  const k = grounds("us/bountiful", at), bar = k.bar, zero = k.ground(0, 44) + 0.12; k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
  /** How far a spot is from an outline's edge. */
  k.edge = ([x, y], ring) => { let best = 1e9; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); best = min(best, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y)); } return best; };
  k.level = (v) => v + zero; k.strip = (points, wide) => { const [l, r] = k.ribbon(points, wide); return [...r, ...[...l].reverse()]; };
  /** A slender green post with a white globe. */
  k.globe = (x, y, z, tall = 3.3) => { k.lathe(GREEN, x, y, [[0.17, z - 0.1], [0.17, z + 0.1], [0.1, z + 0.18], [0.07, z + 0.5], [0.055, z + tall - 0.5], [0.09, z + tall - 0.44], [0.11, z + tall - 0.36]], 9); k.lathe("lamp #ffedcf", x, y, [[0.09, z + tall - 0.37], [0.2, z + tall - 0.26], [0.24, z + tall - 0.12], [0.2, z + tall + 0.03], [0.08, z + tall + 0.12]], 12); k.lathe(GREEN, x, y, [[0.1, z + tall + 0.1], [0.05, z + tall + 0.17], [0.01, z + tall + 0.27]], 8); };
  /** A small floodlight in the lawn, turned to the temple. */
  k.flood = (x, y) => { const g = k.ground(x, y), a = Math.atan2(-y, -x), t = (a * 180) / PI, q = (u) => [x + cos(a) * u, y + sin(a) * u]; k.box("stone #c9c4b8", x, y, 0.7, 0.7, g - 0.2, g + 0.12, t); k.box("metal #3b4442", ...q(0), 0.3, 0.52, g + 0.16, g + 0.5, t); k.box("lamp #fff3dc", ...q(0.16), 0.03, 0.44, g + 0.21, g + 0.45, t); };
  /** A stone bench with a slatted seat, at a height. */
  k.seat = (x, y, turn, z) => { const a = (turn * PI) / 180, f = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; for (const u of [-0.75, 0.75]) k.box("stone #d9d5ca", ...f(u, 0), 0.2, 0.5, z, z + 0.42, turn); for (const v of [-0.17, 0, 0.17]) k.box("paint #6a5140", ...f(0, v), 1.95, 0.14, z + 0.42, z + 0.48, turn); for (const u of [-0.75, 0.75]) k.box("metal #35524a", ...f(u, 0.27), 0.06, 0.05, z + 0.4, z + 0.9, turn); for (const h of [0.6, 0.76]) k.box("paint #6a5140", ...f(0, 0.29), 1.95, 0.05, z + h, z + h + 0.12, turn); };
  /** A round stone pot with a plant. */
  k.pot = (x, y, z, r, m) => { k.lathe("stone #e2ddd2", x, y, [[r * 0.62, z], [r * 0.66, z + 0.06], [r * 0.9, z + r * 0.9], [r, z + r * 1.05], [r, z + r * 1.18], [r * 0.86, z + r * 1.18], [r * 0.84, z + r * 1.08]], 16, { cap: false }); k.lathe("dull #4d3a2d", x, y, [[r * 0.86, z + r * 1.08], [0.02, z + r * 1.1]], 12); k.bush(x, y, r * 0.95, r * 1.2, m, { z: z + r * 1.05, sides: 9, rings: 4 }); };
  /** A plain round pool. */
  k.basin = (x, y, r, z) => { const water = "metal #4e7688"; k.lathe("stone #e4e0d6", x, y, [[r + 0.42, z - 0.3], [r + 0.42, z + 0.4], [r + 0.46, z + 0.42], [r + 0.46, z + 0.5], [r, z + 0.5], [r, z + 0.2]], 48, { cap: false }); k.lathe(water, x, y, [[r + 0.02, z + 0.36], [r * 0.4, z + 0.365], [0.02, z + 0.37]], 40); for (const [w, h] of [[0.3, 0.26], [0.17, 0.6], [0.08, 0.95]]) k.lathe("paint #e8f1f4", x, y, [[w * 1.1, z + 0.36], [w, z + 0.36 + h * 0.6], [w * 0.4, z + 0.36 + h]], 9); };
  void inside; void rect; void roll; return k;
}

/** The green railing: square frames, each with a circle in its upper part. `high` and `wide` give one frame. */
export function railing(k, points, { high = 1, wide = 1, z = (x, y) => k.ground(x, y), circle = 0.62 } = {}) {
  const total = points.slice(1).reduce((t, p, i) => t + hypot(p[0] - points[i][0], p[1] - points[i][1]), 0), step = total / max(1, round(total / (wide + 0.12)));
  for (const [x, y, t] of k.spots(points, step)) { const a = (t * PI) / 180, w = (step - 0.12) / 2, q = (u) => [x + cos(a) * u, y + sin(a) * u], p = (u, v) => [...q(u), z(...q(u)) + v], r = min(w, circle * w * 1.55), c = high - r - 0.03; for (const u of [-w, w]) k.bar(GREEN, p(u, 0), p(u, high), 0.055); k.bar(GREEN, p(-w, high - 0.025), p(w, high - 0.025), 0.055); k.bar(GREEN, p(-w, 0.14), p(w, 0.14), 0.04); k.bar(GREEN, p(-w, c - r - 0.03), p(w, c - r - 0.03), 0.04); for (let i = 0; i < 14; i++) { const [e, f] = [i, i + 1].map((v) => (v / 14) * TAU); k.bar(GREEN, p(r * 0.93 * cos(e), c + r * 0.93 * sin(e)), p(r * 0.93 * cos(f), c + r * 0.93 * sin(f)), 0.045); } for (const u of [-w * 0.33, w * 0.33]) k.bar(GREEN, p(u, 0.14), p(u, c - r - 0.03), 0.028); }
}
/** The tall fence: frames with a circle and one bar between them, and four posts with points every so often. */
export function fence(k, points, skip) {
  const H = 1.75, g = k.ground;
  for (const [i, [x, y, t]] of k.spots(points, 1.1).entries()) {
    if (skip(x, y)) continue; const a = (t * PI) / 180, b = g(x, y), z = (u) => g(x + cos(a) * u, y + sin(a) * u), p = (u, v) => [x + cos(a) * u, y + sin(a) * u, z(u) + v], n = [-sin(a), cos(a)], thin = (u, v0, v1, w) => { const c = p(u, v0), d = p(u, v1), o = [(cos(a) * w) / 2, (sin(a) * w) / 2], q = [(n[0] * w) / 2, (n[1] * w) / 2]; k.quad(GREEN, [c[0] - o[0], c[1] - o[1], c[2]], [c[0] + o[0], c[1] + o[1], c[2]], [d[0] + o[0], d[1] + o[1], d[2]], [d[0] - o[0], d[1] - o[1], d[2]]); k.quad(GREEN, [c[0] - q[0], c[1] - q[1], c[2]], [c[0] + q[0], c[1] + q[1], c[2]], [d[0] + q[0], d[1] + q[1], d[2]], [d[0] - q[0], d[1] - q[1], d[2]]); };
    if (i % 13 === 6) { for (const [u, v, h] of [[-0.2, 0, 2.25], [0.2, 0, 2.25], [0, 0.16, 2.6], [0, -0.16, 2.25]]) { const c = [x + cos(a) * u + n[0] * v, y + sin(a) * u + n[1] * v]; k.prism(GREEN, gon(...c, 0.06, 6), b - 0.2, b + h - 0.35); k.skin(GREEN, [[gon(...c, 0.085, 6), b + h - 0.35], [gon(...c, 0.085, 6), b + h - 0.31], [gon(...c, 0.035, 6), b + h - 0.27], [gon(...c, 0.05, 6), b + h - 0.18], [gon(...c, 0.005, 6), b + h]]); } continue; }
    for (const u of [-0.3, 0.3]) thin(u, 0.08, H, 0.05); thin(0, 0.08, H - 0.62, 0.028); thin(0.55, 0.08, H - 0.62, 0.03); k.bar(GREEN, p(-0.3, H - 0.025), p(0.3, H - 0.025), 0.05); k.bar(GREEN, p(-0.55, H - 0.62), p(0.55, H - 0.62), 0.036); k.bar(GREEN, p(-0.55, 0.14), p(0.55, 0.14), 0.036); for (let j = 0; j < 14; j++) { const [e, f] = [j, j + 1].map((v) => (v / 14) * TAU); k.bar(GREEN, p(0.255 * cos(e), H - 0.325 + 0.255 * sin(e)), p(0.255 * cos(f), H - 0.325 + 0.255 * sin(f)), 0.035); }
  }
}
