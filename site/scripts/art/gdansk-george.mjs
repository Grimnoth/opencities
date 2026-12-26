// The mansion of the Brotherhood of St. George in Gdańsk, drawn by gdansk.mjs.
// u is meters toward the market, v toward the north along the old city wall, both from the lantern, and y above the street.
// The plan follows OpenStreetMap. The parapets, turrets, roof and lantern are measured from GUGiK's open surface model. The rest is drawn by eye from openly licensed photos.
import { parts } from "./gdansk-parts.mjs";
import { walls } from "./gdansk-walls.mjs";
import { masonry } from "./masonry.mjs";

const { PI, cos, hypot, sin } = Math;
const BRICK = "brick #935945", DEEP = "brick #754537", LIGHT = "brick #a06852", STONE = "stone #c9bfa9", TILE = "concrete #b4573a", COPPER = "copper #86b5a0", DARK = "metal #3b4440", RED = "paint #8c3a30", GLASS = "glass #55685c", SHADE = "paint #1f1c1a", IRON = "metal #35312e";
const W = -7, E = 6.9, S = -6.7, N = 6.6, WALK = 12.7;

export async function george() {
  const k = masonry(), { s } = k, w = walls(k), { wall, flat, block } = w, p = parts(k, w), { reveal } = p;
  /** Two round arches side by side: the head of each tall panel. */
  const twin = (x, w0, y0, y1, n = 8) => { const r = w0 / 4, c = y1 - r, arc = (m) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [m + r * cos(a), c + r * sin(a)]; }); return [[x - w0 / 2, y0], [x + w0 / 2, y0], ...arc(x + r), ...arc(x - r).slice(1)]; };
  /** A side: tall panels with a window each, and pairs of small windows or doors below. */
  const side = (f, bays, low) => {
    const tall = bays.map((x) => twin(x, 2.1, 4.5, 11.35)), foot = low.map(([x, wide, y0, y1]) => p.arch(x, wide, y0, y1, 0.8));
    flat(BRICK, f, [[0, 0], [f.long, 0], [f.long, WALK], [0, WALK]], 0, [...tall, ...foot]);
    bays.forEach((x, i) => {
      const mid = twin(x, 1.76, 4.62, 11.12), win = p.arch(x, 1.36, 4.62, 8.75, 0.32), a = tall[i];
      reveal(DEEP, f, a, 0, -0.16); flat(LIGHT, f, a, -0.16, [mid]); reveal(DEEP, f, mid, -0.16, -0.32); flat(BRICK, f, mid, -0.32, [win]); reveal(DEEP, f, win, -0.32, -0.6);
      // The window ends flat, under a brick arch and a dark board.
      const pane = p.ring(x, 1.36, 4.62, 8.3); p.sash(RED, GLASS, f, pane, -0.56, { bars: [6, 10], wide: 0.09, thin: 0.028, beams: [6.2, 7.3] }); flat(BRICK, f, [[x - 0.68, 8.3], [x + 0.68, 8.3], [x + 0.5, 8.62], [x, 8.75], [x - 0.5, 8.62]], -0.4); block(DARK, f, x - 0.85, x + 0.85, 8.3, 8.42, -0.32, -0.06);
      block(STONE, f, x - 0.13, x + 0.13, 10.15, 10.62, -0.32, 0.02); block(STONE, f, x - 0.09, x + 0.09, 9.85, 10.15, -0.32, -0.1); block(DARK, f, x - 1.1, x + 1.1, 4.38, 4.52, -0.2, 0.13);
      // Round shafts run up beside each panel.
      for (const g of [-1.13, 1.13]) s.bar(LIGHT, f.at(x + g, 4.5, 0.02), f.at(x + g, 10.8, 0.02), 0.1);
      a.slice(2).forEach((q, j, l) => { if (j) s.bar(DEEP, f.at(...l[j - 1], 0.02), f.at(...q, 0.02), 0.11); });
    });
    low.forEach(([x, wide, y0, y1, kind], i) => {
      const r = foot[i]; reveal(DEEP, f, r, 0, -0.35); r.slice(2).forEach((q, j, l) => { if (j) s.bar(LIGHT, f.at(...l[j - 1], 0.02), f.at(...q, 0.02), 0.13); });
      if (kind === "door") { flat(SHADE, f, r, -0.35); block(IRON, f, x - 0.03, x + 0.03, y0, y1 - 0.1, -0.35, -0.3); return; }
      if (kind === "small") { p.sash(IRON, GLASS, f, r, -0.33, { bars: [4, 5], wide: 0.05, thin: 0.03, posts: 0 }); return; }
      const two = [-1, 1].map((g) => w.pointed(x + g * wide * 0.23, wide * 0.38, y0 + 0.12, y1 - 0.25)); flat(DEEP, f, r, -0.3, two); for (const t of two) { reveal(DEEP, f, t, -0.3, -0.5); p.sash(IRON, GLASS, f, t, -0.5, { bars: [3, 7], wide: 0.04, thin: 0.025, posts: 0 }); }
    });
    for (const [a, b, d] of [[2.86, 2.98, 0.08], [2.98, 3.08, 0.13], [11.75, 11.9, 0.1], [11.9, 12.02, 0.17], [12.02, 12.1, 0.1]]) block(d > 0.12 ? DARK : DEEP, f, 0, f.long, a, b, 0, d);
    block(DEEP, f, 0, f.long, 0, 0.35, 0, 0.09);
  };
  const west = wall([W, N], [W, S]), south = wall([W, S], [E, S]), east = wall([E, S], [E, N]), north = wall([E, N], [W, N]);
  const four = [2.45, 4.95, 8.35, 10.85];
  side(west, four, four.map((x) => [x, 1.75, 0.15, 2.6]));
  side(south, [2.35, 5], [[2.2, 2.1, 0, 2.6, "door"], [4.9, 1.2, 0, 2.5, "door"]]);
  side(east, [3.2, 10.3], [[2.4, 0.9, 1, 2.6, "small"], [4, 0.9, 1, 2.6, "small"], [9.6, 0.9, 1, 2.6, "small"], [11, 0.9, 1, 2.6, "small"]]);
  side(north, four.map((x) => x + 0.3), [[9, 1.75, 0.15, 2.6], [11.5, 1.75, 0.15, 2.6]]);
  block(COPPER, west, 9.6, 10.4, 3.45, 3.95, 0, 0.06);

  // The parapet, with a small block between every two gaps.
  k.lid("lead #6d6f70", [[W, S], [E, S], [E, N], [W, N]], WALK - 0.1);
  const merlons = (f, x0, x1, n) => { const step = (x1 - x0) / n; block(BRICK, f, x0, x1, WALK - 0.1, 12.95, -0.45, 0.04); for (let i = 0; i < n; i++) { const a = x0 + step * i, b = a + step * 0.6; block(BRICK, f, a + step * 0.2, b + step * 0.2, 12.95, 13.72, -0.42, 0.04); block(DEEP, f, a + step * 0.2 - 0.05, b + step * 0.2 + 0.05, 13.72, 13.86, -0.47, 0.09); } };
  for (const f of [west, north]) { merlons(f, 0.6, f.long / 2 - 0.85, 5); merlons(f, f.long / 2 + 0.85, f.long - 0.6, 5); }
  merlons(south, 0.6, 6.4, 5); merlons(east, 0.4, 12.6, 10);
  // Half a turret in the middle of the two free sides, on a carved stone.
  const half = (f, x, steps, m) => { const ring = (r, y) => [[-1, -0.05], [-0.62, 0.75], [0.62, 0.75], [1, -0.05]].map(([a, d]) => f.at(x + a * r, y, d * r)); steps.slice(1).forEach(([r, y], i) => { const a = ring(...steps[i]), b = ring(r, y); for (let j = 0; j < 3; j++) s.quad(m, a[j], a[j + 1], b[j + 1], b[j]); }); const t = ring(...steps.at(-1)); s.quad(m, ...t); };
  for (const f of [west, north]) {
    const x = f.long / 2 - 0.1; half(f, x, [[0.12, 9], [0.3, 9.3], [0.62, 9.95], [0.8, 10.05], [0.8, 10.25]], STONE); half(f, x, [[0.72, 10.25], [0.72, 13.2]], BRICK); half(f, x, [[0.86, 13.2], [0.9, 13.45]], DEEP);
    for (const [a, d] of [[-0.62, 0.1], [-0.36, 0.5], [0.36, 0.5], [0.62, 0.1]]) block(BRICK, f, x + a - 0.19, x + a + 0.19, 13.45, 14.35, d - 0.25, d + 0.12);
    for (const [x0, y0, y1] of [[x, 0, 9]]) { block(LIGHT, f, x0 - 0.24, x0 + 0.24, y0, y1, 0, 0.16); for (const g of [-0.33, 0.33]) s.bar(LIGHT, f.at(x0 + g, 0.2, 0.05), f.at(x0 + g, 9.3, 0.05), 0.12); }
  }

  // The corner turrets, eight-sided, with copper onions.
  const onion = (x, n, r, y, tall) => { k.turned(DARK, x, n, [[r * 1.12, y], [r * 1.2, y + 0.1]], 8); k.turned(COPPER, x, n, [[r * 1.12, y + 0.1], [r * 1.28, y + 0.35], [r * 1.26, y + 0.62], [r * 1.02, y + 0.9], [r * 0.5, y + 1.15], [r * 0.24, y + 1.55], [r * 0.12, y + 2.1], [r * 0.17, y + 2.15], [r * 0.06, y + 2.25]], 8); s.bar(IRON, [x, y + 2.2, -n], [x, y + 2.2 + tall, -n], 0.05); p.ball(DARK, [x, y + 2.2 + tall * 0.4, -n], 0.11, 8); s.quad(DARK, [x, y + 2 + tall, -n], [x + 0.4, y + 2 + tall, -n], [x + 0.4, y + 2.2 + tall, -n], [x, y + 2.2 + tall, -n]); s.quad(DARK, [x, y + 2.2 + tall, -n], [x + 0.4, y + 2.2 + tall, -n], [x + 0.4, y + 2 + tall, -n], [x, y + 2 + tall, -n]); };
  for (const [x, n, foot] of [[W + 0.15, S + 0.1, 4.7], [W + 0.15, N - 0.1, 4.7], [E - 0.1, N - 0.1, 2.6]]) {
    const r = 0.96, turn = (i) => ((i + 0.5) / 8) * 2 * PI;
    k.turned(STONE, x, n, [[0.35, foot - 1.1], [0.55, foot - 0.75], [0.9, foot - 0.35], [1.14, foot - 0.25], [1.14, foot]], 8);
    const oct = (q, y) => Array.from({ length: 8 }, (_, i) => [x + q * cos(turn(i)), y, -(n + q * sin(turn(i)))]); s.skin(BRICK, [oct(r, foot), oct(r, 15.55)], { cap: false });
    for (let i = 0; i < 8; i++) { s.bar(LIGHT, oct(r, foot)[i], oct(r, 15.4)[i], 0.11); const a = turn(i) + PI / 8, h = r * cos(PI / 8) + 0.015, q = (o, y) => [x + cos(a) * h - sin(a) * o, y, -(n + sin(a) * h + cos(a) * o)]; for (const [y0, y1, l] of [[14.1, 15.05, 0.1], [foot + 0.5, 9.4, 0.13], [9.9, 13.4, 0.13]]) s.quad(y0 > 14 ? SHADE : DEEP, q(-l, y0), q(l, y0), q(l, y1), q(-l, y1)); }
    s.skin(DEEP, [oct(1.02, 15.4), oct(1.14, 15.7)]); onion(x, n, 0.95, 15.7, 1.9);
  }
  // The round stairs on the side of the old wall lane.
  { const x = E + 0.75, n = 0.4; k.turned(STONE, x, n, [[0.7, 2.6], [1.3, 3.2], [1.5, 3.4], [1.5, 3.65]], 16); k.turned(BRICK, x, n, [[1.42, 3.65], [1.42, 13.7]], 16); k.turned(DEEP, x, n, [[1.5, 13.6], [1.55, 13.8]], 16); k.turned(TILE, x, n, [[1.55, 13.8], [0.2, 14.75]], 16); k.turned(DARK, x, n, [[0.2, 14.7], [0.12, 15.2], [0.02, 16.4]], 6); for (const y of [6.3, 9.6]) s.quad(SHADE, [x + 1.44, y, 0.15 - n], [x + 1.44, y, -0.15 - n], [x + 1.44, y + 0.8, -0.15 - n], [x + 1.44, y + 0.8, 0.15 - n]); }

  // The steep tiled roof, two dormers, and the copper lantern.
  const base = [[W + 0.75, S + 0.7], [E - 0.7, S + 0.7], [E - 0.7, N - 0.7], [W + 0.75, N - 0.7]], lift = (ring, y) => ring.map(([a, b]) => [a, y, -b]);
  const eaves = lift(base, 12.7), top = lift([[-1.75, -1.75], [1.75, -1.75], [1.75, 1.75], [-1.75, 1.75]], 18.25); s.skin(TILE, [eaves, top]); for (let i = 0; i < 4; i++) s.bar(TILE, eaves[i], top[i], 0.24);
  for (const [n, m] of [[2.2, COPPER], [0.2, TILE]]) { const f = wall([-5.55, n + 0.65], [-5.55, n - 0.65]); block(BRICK, f, 0, 1.3, 13, 14.3, -1.6, 0); p.sash("paint #e0ddd4", GLASS, f, p.ring(0.65, 0.9, 13.35, 14.15), 0.02, { bars: [2, 2], wide: 0.06 }); s.quad(m, f.at(-0.15, 14.3, 0.2), f.at(1.45, 14.3, 0.2), f.at(1.45, 15.5, -2.1), f.at(-0.15, 15.5, -2.1)); }
  const oct = (r, y) => Array.from({ length: 8 }, (_, i) => [r * cos(((i + 0.5) / 8) * 2 * PI), y, -r * sin(((i + 0.5) / 8) * 2 * PI)]), drum = (m, steps) => s.skin(m, steps.map(([r, y]) => oct(r, y)));
  drum(COPPER, [[1.98, 17], [1.9, 20.6]]); drum(DARK, [[2.1, 20.5], [2.18, 20.75], [2, 20.85]]); drum(GLASS, [[1.72, 20.8], [1.72, 24]]);
  for (let i = 0; i < 8; i++) { const a = oct(1.84, 20.8), b = oct(1.84, 24.1), j = (i + 1) % 8, q = (l, t, y) => l[i].map((v, z) => (z === 1 ? y : v + (l[j][z] - v) * t)); s.bar(COPPER, a[i], b[i], 0.24); s.bar(COPPER, q(a, 0.5, 20.8), q(a, 0.5, 24), 0.08); for (const y of [21.1, 22.6, 23.8]) s.bar(COPPER, q(a, 0, y), q(a, 1, y), 0.09); for (let t = 0; t < 5; t++) for (const g of [0, 1]) s.bar(DARK, q(a, t / 5 + (g ? 0.2 : 0), 21.1 + t * 0.02), q(a, t / 5 + (g ? 0 : 0.2), 23.7), 0.018); }
  drum(DARK, [[2, 23.95], [2.2, 24.1], [2.2, 24.25]]); drum(COPPER, [[2.15, 24.25], [2.12, 24.7], [1.9, 25.2], [1.55, 25.5], [1.2, 25.55]]); drum(DARK, [[1.3, 25.5], [1.42, 25.7], [0.9, 26.1]]); drum(COPPER, [[0.86, 26], [0.8, 28.1]]); drum(DARK, [[0.95, 28], [0.92, 28.2]]); drum(COPPER, [[0.8, 28.2], [0.7, 28.5], [0.35, 28.75], [0.2, 28.9]]); drum(IRON, [[0.1, 28.8], [0.05, 29.7]]);
  // St. George stands on his dragon, turned with the wind.
  const { limb, blob } = p;
  await p.carve(COPPER, [limb([-0.75, 29.72, 0], [-0.2, 29.62, 0], 0.09, 0.2), limb([-0.2, 29.62, 0], [0.55, 29.72, 0], 0.22, 0.17), limb([0.55, 29.72, 0], [0.95, 30, 0], 0.13, 0.1), blob([1.1, 30.05, 0], [0.2, 0.1, 0.1]), limb([1.05, 30.1, 0], [0.98, 30.3, 0], 0.04, 0.02), limb([-0.75, 29.72, 0], [-1.05, 29.95, 0], 0.08, 0.05), limb([-1.05, 29.95, 0], [-1.02, 30.3, 0], 0.05, 0.03), limb([-1.02, 30.3, 0], [-0.85, 30.35, 0], 0.03, 0.05), limb([-0.05, 29.75, 0], [0, 30.5, 0], 0.09, 0.1), limb([0.22, 29.8, 0], [0.08, 30.5, 0], 0.09, 0.1), limb([0.03, 30.5, 0], [0.02, 30.98, 0], 0.15, 0.17), blob([0.02, 31.28, 0], [0.11, 0.14, 0.12]), limb([-0.12, 31, 0], [-0.42, 31.1, 0.1], 0.06, 0.05), limb([0.15, 31, 0], [0.35, 30.75, 0.1], 0.06, 0.05)], 0.05, [-1.35, 29.3, -0.4, 1.5, 31.6, 0.4], 0.06, (x, y, z) => [z * 0.8 + x * 0.6, y, x * 0.8 - z * 0.6]);
  { const q = (x, y) => [x * 0.6 + 0.08, y, x * 0.8 - 0.06]; s.bar(COPPER, q(-0.75, 31.8), q(0.5, 30.2), 0.05); }
  s.turn(-22.6);
  return s;
}
