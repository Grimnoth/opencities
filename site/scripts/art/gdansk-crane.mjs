// The Crane (Żuraw) in Gdańsk, drawn by gdansk.mjs.
// s is meters along the hoist house toward the river, n across it toward the north, and y above the street.
// The plan follows OpenStreetMap, and the roofs GUGiK's open surface model. Stages, boards, openings, bands and niches are drawn by eye from openly licensed photos.
import { walls } from "./gdansk-walls.mjs";
import { lift, masonry } from "./masonry.mjs";
import { mix } from "./tools.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const BRICK = "brick #94604d", DEEP = "brick #784b3d", WOOD = "paint #663a28", BOARD = "paint #4b2a1d", UNDER = "paint #21150f", TILE = "concrete #a9513a", RIDGE = "concrete #b05a42", DARK = "paint #1d1815", STONE = "stone #bdb5a3", PANE = "glass #55645c", FRAME = "paint #7a3529", IRON = "metal #2c2927", PALE = "paint #cfc3b1";
const FOOT = -2.5, LOW = 15.2, EAVE = 25, TOP = 30.3, BACK = -9.5;

export function crane() {
  const k = masonry(), { s } = k, { wall, flat, block, pointed, oval, reveal } = walls(k);
  const P = (a, n, y) => [a, y, -n], pick = (n, i) => abs(sin(n * 12.9898 + i * 78.233) * 43758.5453) % 1;

  // The two round towers. Each plan runs around the river side, from the city front to the hoist house.
  const SOUTH = [[BACK, -13.4], [-7, -13.4], [-5.1, -13.9], [-3.9, -14], [-2.4, -14.1], [-1.2, -14], [-0.3, -13.6], [0.6, -12.9], [1.3, -12], [1.7, -11.1], [1.9, -10.2], [1.8, -8.9], [1.3, -8], [0.7, -7.2], [0.6, -3.6]];
  const NORTH = [[0.4, 3.6], [0.6, 7.8], [1.4, 8.7], [1.9, 10.9], [1.7, 11.9], [1.2, 12.9], [0.8, 13.6], [0.1, 14.2], [-1.1, 14.8], [-2.3, 15], [-3.6, 15], [-4.8, 14.6], [-6, 13.8], [-8.3, 13.6], [BACK, 11.8]];
  /** Points along a plan every so often, so that curved bands and small openings can follow it. */
  const run = (plan) => { const at = [0]; for (let i = 1; i < plan.length; i++) at.push(at[i - 1] + hypot(plan[i][0] - plan[i - 1][0], plan[i][1] - plan[i - 1][1])); return { long: at.at(-1), on: (t) => { const i = max(1, at.findIndex((v) => v >= t - 1e-6)), a = plan[i - 1], b = plan[i], q = (t - at[i - 1]) / (at[i] - at[i - 1]), d = [(b[0] - a[0]) / (at[i] - at[i - 1]), (b[1] - a[1]) / (at[i] - at[i - 1])]; return { p: [mix(a[0], b[0], q), mix(a[1], b[1], q)], d }; } }; };
  for (const [g, plan] of [[-1, SOUTH], [1, NORTH]]) {
    const r = run(plan), band = (m, y0, y1, d) => { for (let i = 0; i + 1 < plan.length; i++) block(m, wall(plan[i], plan[i + 1]), -0.02, hypot(plan[i + 1][0] - plan[i][0], plan[i + 1][1] - plan[i][1]) + 0.02, y0, y1, -0.1, d); };
    /** A small flat face on the wall, t meters along the plan. */
    const face = (t) => { const { p: [x, n], d } = r.on(t); return wall([x - d[0] * 2, n - d[1] * 2], [x + d[0] * 2, n + d[1] * 2]); };
    for (let i = 0; i + 1 < plan.length; i++) { const f = wall(plan[i], plan[i + 1]); s.quad(BRICK, f.at(0, FOOT), f.at(f.long, FOOT), f.at(f.long, LOW), f.at(0, LOW)); }
    band(BRICK, 14.5, 14.75, 0.1); band(DEEP, 14.75, 14.95, 0.03); band(BRICK, 14.95, 15.2, 0.22); band(BRICK, 11.75, 11.95, 0.07); band(DEEP, 11.55, 11.75, 0.02); band(BRICK, FOOT, 0.5, 0.12);
    // Holes left by the builders' scaffolding, in rows.
    for (const y of [3.1, 12.35, 13.55]) for (let t = 1; t < r.long - 0.6; t += 1.55) { const f = face(t); block(DARK, f, 1.9, 2.1, y, y + 0.2, 0, 0.015); }
    // Iron ends of beams, and dark bricks scattered about.
    for (let i = 0; i < 46; i++) { const f = face(0.5 + pick(i, g) * (r.long - 1)), y = 0.6 + pick(i, 3) * 13; block(i % 3 ? DEEP : "brick #a87460", f, 1.8, 2.2 + 0.3 * pick(i, 5), y, y + 0.14, 0, 0.012); }
    // Arched openings under the roof, shuttered windows below them, and slits framed in stone near the street.
    const river = g < 0 ? r.long - 7 : 7, step = g < 0 ? -1 : 1, spots = [-3.9, 0.4, 5.2, 9.4];
    for (const t of spots.map((v) => river + step * v)) if (t > 1 && t < r.long - 0.7) {
      const f = face(t); flat(DARK, f, pointed(2, 0.8, 12.75, 14.3, 0.55), 0.03); block(DEEP, f, 1.5, 2.5, 12.6, 12.75, 0, 0.1); reveal(DEEP, f, pointed(2, 0.94, 12.7, 14.42, 0.55), 0.08, -0.05);
      const shutter = (y0, y1, w) => { block(FRAME, f, 2 - w, 2 + w, y0, y1, -0.05, 0.08); for (const q of [-1, 1]) for (const e of [0, 1]) block(PANE, f, 2 + (q < 0 ? -w + 0.09 : 0.05), 2 + (q < 0 ? -0.05 : w - 0.09), mix(y0, y1, e / 2) + 0.07, mix(y0, y1, (e + 1) / 2) - 0.05, 0, 0.1); block(STONE, f, 2 - w - 0.1, 2 + w + 0.1, y0 - 0.14, y0, 0, 0.14); };
      shutter(9.4, 10.75, 0.52); if (t !== river + step * 9.4) shutter(5.5, 7.1, 0.75);
      block(STONE, f, 1.55, 2.45, 1, 2.6, -0.05, 0.1); block(DARK, f, 1.78, 2.22, 1.25, 2.35, 0, 0.12);
    }
    // A carved plaque, on the north tower only.
    if (g > 0) { const f = face(river + 2.7); flat(STONE, f, oval(2, 13.35, 0.75, 0.95, 20), 0.1); flat("stone #a98d7c", f, oval(2, 13.35, 0.5, 0.68, 20), 0.14); }
    // Rain pipes where the round wall meets the straight one.
    for (const t of [river - step * 0.9, river + step * 12]) if (t > 0 && t < r.long) { const f = face(t); s.bar(IRON, f.at(2, 0, 0.14), f.at(2, 14.2, 0.14), 0.17); s.bar(IRON, f.at(2, 14.2, 0.14), f.at(2, 15, 0.55), 0.17); }

    // The tiled roof. Its ridge runs across the house and ends in a cone over the round wall.
    const wide = plan.map(([a, n]) => [-3.8 + (a + 3.8) * 1.1, n + (abs(n) > 4 ? g * 0.6 * min(1, (abs(n) - 4) / 5) : 0)]), ridge = ([, n]) => P(-3.9, g * min(max(abs(n), 3.4), 9.2), 23.6), low = LOW - 0.15;
    for (let i = 0; i + 1 < plan.length; i++) {
      const [c, d] = [wide[i], wide[i + 1]], kick = (q) => { const e = ridge(q), t = 0.13; return P(mix(q[0], e[0], t), mix(q[1], -e[2], t), low + (23.6 - low) * 0.105); };
      s.quad(TILE, P(...c, low), P(...d, low), kick(d), kick(c)); s.quad(TILE, kick(c), kick(d), ridge(d), ridge(c)); s.quad(UNDER, P(...plan[i], low), P(...plan[i + 1], low), P(...d, low), P(...c, low)); s.quad(IRON, P(...c, low - 0.14), P(...d, low - 0.14), P(...d, low + 0.06), P(...c, low + 0.06));
    }
    const back = (n) => P(-10.1, n, low), end = g * 9.2, corner = g < 0 ? -13.9 : 12.3, q = [back(g * 3.3), back(corner), P(-3.9, end, 23.6), P(-3.9, g * 3.3, 23.6)]; s.quad(TILE, ...(g < 0 ? q : [...q].reverse())); { const t = [back(corner), P(...(g < 0 ? wide[0] : wide.at(-1)), low), P(-3.9, end, 23.6)]; s.tri(TILE, ...(g < 0 ? t : t.reverse())); }
    s.quad(UNDER, ...((l) => (g < 0 ? l : l.reverse()))([P(-9.4, g * 3.3, low), P(-9.4, corner, low), P(-10.1, corner, low), P(-10.1, g * 3.3, low)]));
    s.bar(RIDGE, P(-3.9, g * 3.3, 23.65), P(-3.9, end, 23.65), 0.32); s.bar(RIDGE, P(-3.9, end, 23.6), back(corner), 0.26); for (let i = 1; i < wide.length - 1; i += 2) if (abs(plan[i][1]) > 8.6) s.bar(RIDGE, ridge(wide[i]), P(...wide[i], low + 0.05), 0.13);
    // Dormers toward the city.
    for (const n of g < 0 ? [-4.8, -8.5] : [5, 8.8]) { const y = 16.6, a = -10.1 + (y - low) * 0.735, w = 0.62, f = wall([a, n + w], [a, n - w]); block(WOOD, f, 0, 2 * w, y, y + 1.5, -1.3, 0); block(PANE, f, 0.15, 2 * w - 0.15, y + 0.2, y + 1.25, 0, 0.03); block(BOARD, f, w - 0.04, w + 0.04, y + 0.2, y + 1.25, 0, 0.05); s.quad(TILE, P(a - 0.3, n + w + 0.2, y + 1.4), P(a - 0.3, n - w - 0.2, y + 1.4), P(a + 2.6, n - w - 0.2, y + 3.1), P(a + 2.6, n + w + 0.2, y + 3.1)); }
  }

  // The front toward the city: one wide brick wall, with the hoist house rising from its middle.
  const f = wall([BACK, 11.8], [BACK, -13.4]), C = 11.8, holes = [], gate = pointed(C, 3.7, 0, 4.8, 0.72, 9);
  const niches = [-11, -8.6, -6.2, -3.9, 3.9, 6.4, 8.9, 11.4].map((x) => pointed(C + x, 1.45, 5.9, 11.1, 0.8)), upper = [-9.7, -7.4, -5.1, 4.8, 7.2, 9.6].map((x) => pointed(C + x, 1.05, 12.95, 14.4, 0.58)), tall = pointed(C, 3, 13, 22.9, 0.85, 9), twin = [-1.1, 1.1].map((x) => pointed(C + x, 1.75, 9.4, 11.1, 0.62)), low = pointed(C + 11.6, 1.6, 0.6, 4.2, 0.8);
  holes.push([gate[0], gate[1], ...gate.slice(2)].map(([x, y]) => [x, max(y, FOOT + 0.02)]), ...niches, ...upper, ...twin, low);
  flat(BRICK, f, [[0, FOOT], [f.long, FOOT], [f.long, LOW], [C + 3.55, LOW], [C - 3.55, LOW], [0, LOW]], 0, holes.map((h) => (h === holes[0] ? h.map(([x, y], i) => (i < 2 ? [x, FOOT + 0.02] : [x, y])) : h)));
  for (const h of [...niches, ...upper, ...twin, low]) { reveal(DEEP, f, h, 0, -0.3); flat(BRICK, f, h, -0.3); }
  // Windows with small panes, set into the niches.
  const window = (x, y0, y1, w, d) => { block(IRON, f, C + x - w, C + x + w, y0, y1, d - 0.05, d + 0.03); const nx = max(2, round(w / 0.24)), ny = max(2, round((y1 - y0) / 0.42)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) block(PANE, f, C + x - w + 0.05 + ((2 * w - 0.05) / nx) * i, C + x - w + ((2 * w - 0.05) / nx) * (i + 1), y0 + 0.05 + ((y1 - y0 - 0.05) / ny) * j, y0 + ((y1 - y0 - 0.05) / ny) * (j + 1), d, d + 0.05); };
  for (const x of [-8.6, -6.2, 6.4, 8.9, 11.4]) { window(x, 9.4, 10.5, 0.46, -0.28); if (x !== 11.4) window(x, 6.3, 7.4, 0.46, -0.28); }
  for (const x of [-3.9, 3.9]) for (const y of [9.7, 6.7]) block(DARK, f, C + x - 0.13, C + x + 0.13, y, y + 0.75, -0.3, -0.26);
  for (const x of [-9.7, -7.4, -5.1, 4.8, 7.2, 9.6]) window(x, 13.05, 13.95, 0.34, -0.28);
  window(-4.6, 2.1, 3.9, 0.78, 0); window(9.1, 0.6, 2.6, 0.72, 0); window(9.1, 3.7, 4.8, 0.42, 0); window(6.3, 3.5, 4.6, 0.52, 0); window(-8.6, 2, 3.6, 0.85, 0); window(-11, 2, 3.6, 0.6, 0); window(11.6, 1, 2.4, 0.6, -0.28);
  for (const [x, w, y] of [[-6.6, 1.05, 2.9], [4.2, 1.15, 2.7], [6.2, 1.05, 2.8]]) { flat(DARK, f, pointed(C + x, w, 0, y, 0.55), 0.04); reveal(DEEP, f, pointed(C + x, w + 0.24, 0, y + 0.13, 0.55), 0.09, 0); }
  flat(PANE, f, pointed(C, 0.42, 5.9, 7.5, 0.6), 0.04); reveal(DEEP, f, pointed(C, 0.62, 5.8, 7.64, 0.6), 0.09, 0);
  for (const y of [12.1, 12.75]) block(BRICK, f, 0, f.long, y, y + 0.16, 0, 0.09); block(BRICK, f, 0, C - 3.35, 14.8, 15.2, 0, 0.16); block(BRICK, f, C + 3.35, f.long, 14.8, 15.2, 0, 0.16); block(STONE, f, C + 4.6, f.long - 1.8, 5.7, 5.82, 0, 0.08); block(BRICK, f, 0, C - 2.6, 5.7, 5.86, 0, 0.09); block("stone #8d8478", f, 0, C - 1.9, FOOT, 0.45, 0, 0.1); block("stone #8d8478", f, C + 1.9, f.long, FOOT, 0.45, 0, 0.1);
  for (const x of [-2.35, 2.35]) block(BRICK, f, C + x - 0.09, C + x + 0.09, 5.9, 11.35, 0, 0.1); block(BRICK, f, C - 2.44, C + 2.44, 11.35, 11.53, 0, 0.1); reveal(DEEP, f, pointed(C, 4.1, 0, 5.1, 0.72, 9), 0.1, 0);
  s.bar(IRON, f.at(f.long - 0.35, 0, 0.12), f.at(f.long - 0.35, 14.6, 0.12), 0.16);
  // Its upper part, with one tall niche and three windows under pale arches.
  const h = { at: (x, y, d = 0) => f.at(x, y, d + 0.02) }, W = 3.45; flat(BRICK, h, [[C - W, LOW - 2.5], [C + W, LOW - 2.5], [C + W, EAVE], [C - W, EAVE]], 0, [tall]); reveal(DEEP, h, tall, 0, -0.35); flat(BRICK, h, tall, -0.35);
  for (const y of [13.9, 17, 20]) { flat(PALE, h, pointed(C, 0.72, y + 1.1, y + 2, 0.62), -0.32); flat(PANE, h, [[C - 0.33, y], [C + 0.33, y], [C + 0.33, y + 1.1], [C - 0.33, y + 1.1]], -0.31); for (const q of [0.35, 0.7]) block(IRON, h, C - 0.33, C + 0.33, y + q, y + q + 0.05, -0.32, -0.28); reveal(DEEP, h, pointed(C, 0.86, y - 0.05, y + 2.1, 0.62), -0.24, -0.34); }
  for (const x of [-2.4, 2.4]) for (const y of [16, 19.3]) { s.bar(IRON, h.at(C + x, y, 0.05), h.at(C + x, y + 0.7, 0.05), 0.07); for (const g of [-1, 1]) s.bar(IRON, h.at(C + x, y + 0.7, 0.05), h.at(C + x + g * 0.3, y + 1.1, 0.05), 0.07); }
  block(BRICK, h, C - W, C + W, 24.2, 24.4, 0, 0.09); block(BRICK, h, C - W, C + W, 24.65, EAVE, 0, 0.18);

  // The gate passage, with a dark ceiling and a raised iron gate toward the river.
  for (const g of [-1, 1]) { const w = g > 0 ? wall([BACK, 1.85], [0.5, 1.85]) : wall([0.5, -1.85], [BACK, -1.85]); s.quad(DEEP, w.at(0, FOOT), w.at(w.long, FOOT), w.at(w.long, 4.8), w.at(0, 4.8)); }
  { const w = wall([BACK, 1.85], [0.5, 1.85]), a = P(BACK, 1.85, 4.8), b = P(0.5, 1.85, 4.8), c = P(0.5, -1.85, 4.8), d = P(BACK, -1.85, 4.8); s.quad(UNDER, a, d, c, b); void w; }
  // The brick sides of the hoist house above the tower roofs, and its river end around the gate.
  for (const g of [-1, 1]) { const w = g < 0 ? wall([BACK, -W], [0.5, -W]) : wall([0.5, W], [BACK, W]); s.quad(BRICK, w.at(0, 12), w.at(w.long, 12), w.at(w.long, EAVE), w.at(0, EAVE)); for (const [y0, y1, d] of [[24.1, 24.3, 0.08], [24.55, EAVE, 0.16]]) block(BRICK, w, 0, w.long, y0, y1, 0, d); }
  const river = wall([0.5, -3.7], [0.5, 3.7]); flat(BRICK, river, [[0, FOOT], [7.4, FOOT], [7.4, 5.6], [0, 5.6]], 0, [[[1.85, FOOT + 0.02], [5.55, FOOT + 0.02], [5.55, 4.3], [1.85, 4.3]]]); flat(BRICK, river, [[0.25, 5.6], [7.15, 5.6], [7.15, EAVE], [0.25, EAVE]], 0);
  for (let i = 0; i <= 8; i++) block(IRON, river, 1.85 + i * 0.44, 1.97 + i * 0.44, 3, 4.3, -0.4, -0.32); for (const y of [3.3, 3.9]) block(IRON, river, 1.85, 5.55, y, y + 0.1, -0.42, -0.3);

  // The timber front. Its outline from the side: each stage hangs out farther over the river than the one below.
  const SIDE = [[0.5, 5.1], [4.2, 5.1], [4.2, 8.7], [5.5, 9.9], [5.5, 19.7], [6, 19.9], [6, 22.2], [8.5, 24], [8.5, EAVE], [0.5, EAVE]], H = 3.2, SLOT = 0.72;
  for (const g of [-1, 1]) {
    const outer = g < 0 ? wall([0.5, -H], [8.5, -H]) : wall([8.5, H], [0.5, H]), x = (a) => (g < 0 ? a - 0.5 : 8.5 - a), ring = SIDE.map(([a, y]) => [x(a), y]); flat(WOOD, outer, g < 0 ? ring : [...ring].reverse(), 0);
    // Upright boards, each a little different, with a lapped joint every few meters.
    for (let a = 0.7; a < 8.4; a += 0.33) { const y0 = a < 4.2 ? 5.1 : a < 5.5 ? mix(8.7, 9.9, (a - 4.2) / 1.3) : a < 6 ? 19.9 : mix(22.2, 24, (a - 6) / 2.5); block(round(a * 3) % 3 ? BOARD : UNDER, outer, x(a) - 0.022, x(a) + 0.022, y0, EAVE, 0, 0.025); }
    for (const y of [10, 13.2, 16.5, 19.8]) block(BOARD, outer, min(x(0.5), x(5.5)), max(x(0.5), x(5.5)), y, y + 0.12, 0, 0.07); for (const [a, y] of [[2, 21.5], [4, 21.5], [6.5, 23.6], [2, 23.6]]) block(DARK, outer, x(a) - 0.12, x(a) + 0.12, y, y + 0.35, 0, 0.04);
    // The river faces, on both sides of the slot for the rope.
    for (let i = 1; i < SIDE.length - 2; i++) {
      const [a, y0] = SIDE[i], [b, y1] = SIDE[i + 1], n0 = g < 0 ? -H : SLOT, n1 = g < 0 ? -SLOT : H; s.quad(a === b ? WOOD : UNDER, P(a, n0, y0), P(a, n1, y0), P(b, n1, y1), P(b, n0, y1)); if (a !== b) continue;
      const w = wall([a, n0], [a, n1]); for (let v = 0.16; v < w.long; v += 0.31) block(BOARD, w, v - 0.022, v + 0.022, y0, y1, 0, 0.025);
      block(BOARD, w, 0, w.long, y0, y0 + 0.16, 0, 0.08); if (y1 - y0 > 5) for (const y of [13.2, 16.5]) block(BOARD, w, 0, w.long, y, y + 0.12, 0, 0.07);
    }
    s.quad(UNDER, ...((l) => (g < 0 ? l : l.reverse()))([P(0.5, -H * -g * -1, 5.1), P(0.5, g * SLOT, 5.1), P(4.2, g * SLOT, 5.1), P(4.2, g * H, 5.1)]));
    // The inner sides of the slot.
    const inner = g < 0 ? wall([8.5, -SLOT], [0.5, -SLOT]) : wall([0.5, SLOT], [8.5, SLOT]), z = (a) => (g < 0 ? 8.5 - a : a - 0.5), hole = SIDE.map(([a, y]) => [z(a), y]); flat(BOARD, inner, g < 0 ? [...hole].reverse() : hole, 0);
    // A tiled skirt over the foot of the timber, on both sides.
    const q = [P(0.55, g * H, 10.6), P(3.4, g * H, 10.6), P(3.4, g * 6.25, 4.7), P(0.55, g * 6.25, 4.7)], c = [P(0.55, g * H, 10.3), P(3.4, g * H, 10.3), P(3.4, g * 6.1, 4.6), P(0.55, g * 6.1, 4.6)]; s.quad(TILE, ...(g < 0 ? [...q].reverse() : q)); s.quad(UNDER, ...(g < 0 ? c : [...c].reverse()));
    const end = wall([3.3, -6.6], [3.3, 6.6]), e = (n) => n + 6.6, tri = [[e(g * H), 5.1], [e(g * 6), 5.1], [e(g * 6), 5.3], [e(g * H), 10.4]]; flat(WOOD, end, g > 0 ? tri : [...tri].reverse(), 0); for (let n = H + 0.3; n < 6; n += 0.31) block(BOARD, end, e(g * n) - 0.022, e(g * n) + 0.022, 5.1, 10.4 - (n - H) * 1.82, 0, 0.025);
    s.bar(BOARD, P(3.42, g * H, 10.6), P(3.42, g * 6.25, 4.75), 0.24); { const u = [P(0.55, g * H, 5.1), P(3.3, g * H, 5.1), P(3.3, g * 6, 5.1), P(0.55, g * 6, 5.1)]; s.quad(UNDER, ...(g > 0 ? [...u].reverse() : u)); }
    // Two posts on stone feet carry it, with slanting braces.
    const n = g * 2.35; k.square(WOOD, 3.6, n, [[0.21, 0.6], [0.21, 5.1]]); k.square(STONE, 3.6, n, [[0.36, FOOT], [0.36, 0.5], [0.24, 0.7]]); s.bar(WOOD, P(3.6, n, 3.4), P(3.6, n + g * 1.4, 5.1), 0.24); s.bar(WOOD, P(3.6, n, 3.4), P(3.6, n - g * 1.2, 5.1), 0.24); s.bar(WOOD, P(3.6, n, 3.4), P(2, n, 5.1), 0.24);
  }
  // Inside the slot: a dark back wall, floors, railings, the two hoist wheels' axles and the rope.
  const back = wall([2.4, -SLOT], [2.4, SLOT]); block(DARK, back, 0, SLOT * 2, 5.1, EAVE, -0.3, 0);
  for (const [y, a] of [[5.1, 4.1], [10, 5.3], [12.6, 5.3], [15.1, 5.3], [17.4, 5.3], [19.9, 5.7]]) { const w = wall([a, -SLOT], [a, SLOT]); block(WOOD, w, 0, SLOT * 2, y, y + 0.22, 2.4 - a, 0); block(WOOD, w, 0, SLOT * 2, y + 1.05, y + 1.17, -0.12, 0); for (let v = 0.08; v < SLOT * 2; v += 0.17) block(BOARD, w, v - 0.025, v + 0.025, y + 0.2, y + 1.05, -0.09, -0.03); }
  for (const y of [7.6, 14.2]) { const w = wall([3.6, -SLOT], [3.6, SLOT]); s.bar(WOOD, w.at(0, y), w.at(SLOT * 2, y), 0.42); }
  s.bar("paint #8b7a5c", P(9.1, 0, 26.2), P(9.1, 0, 7.4), 0.07); k.turned(IRON, 9.1, 0, [[0.05, 6.7], [0.17, 6.85], [0.17, 7.2], [0.05, 7.45]], 8);

  // The roof: steep and tiled, a full slope at the city end and a short one over the river. Its foot flares out.
  const E = 4.05, F = 9, B = -10.2, KICK = 0.17, at = (n) => (n < 1 - KICK ? mix(TOP, 25.6, n / (1 - KICK)) : mix(25.6, 24.75, (n - 1 + KICK) / KICK)), n1 = E * (1 - KICK), y1 = 25.6, cut = 0.42, r0 = P(-6.1, 0, TOP), r1 = P(6.7, 0, TOP), ny = at(cut);
  for (const g of [-1, 1]) {
    const put = (m, ...l) => { const r = g < 0 ? l : l.reverse(); for (let i = 1; i + 1 < r.length; i++) s.tri(m, r[0], r[i], r[i + 1]); }, b1 = P(mix(B, -6.1, KICK), g * n1, y1), hip = P(F, g * E * cut, ny);
    put(TILE, P(B, g * E, 24.75), P(F, g * E, 24.75), P(F, g * n1, y1), b1); put(TILE, b1, P(F, g * n1, y1), hip, r1, r0); put(UNDER, P(F, g * E, 24.7), P(B, g * E, 24.7), P(B, g * 3.3, 24.7), P(F, g * 3.0, 24.7));
    for (const [a, b] of [[P(F, g * E, 24.75), P(F, g * n1, y1)], [P(F, g * n1, y1), hip]]) s.bar(BOARD, a, b, 0.3); s.bar(RIDGE, hip, r1, 0.26); s.bar(RIDGE, P(B, g * E, 24.8), b1, 0.26); s.bar(RIDGE, b1, r0, 0.26); s.bar(IRON, P(B, g * E, 24.7), P(F, g * E, 24.7), 0.17);
  }
  s.tri(TILE, P(F, -E * cut, ny), P(F, E * cut, ny), r1); s.bar(BOARD, P(F, -E * cut, ny), P(F, E * cut, ny), 0.24); s.bar(RIDGE, r0, r1, 0.32); s.bar(IRON, P(B, -E, 24.7), P(B, E, 24.7), 0.17);
  { const a = P(B, E, 24.75), b = P(B, -E, 24.75), c = P(mix(B, -6.1, KICK), -n1, y1), d = P(mix(B, -6.1, KICK), n1, y1); s.quad(TILE, a, b, c, d); s.tri(TILE, d, c, r0); s.quad(UNDER, P(B, -E, 24.7), P(B, E, 24.7), P(BACK, E, 24.7), P(BACK, -E, 24.7)); }
  { const w = wall([-9, 0.75], [-9, -0.75]); block(WOOD, w, 0.1, 1.4, 26, 27.5, -1.4, 0); block(PANE, w, 0.3, 1.2, 26.15, 27.2, 0, 0.03); block(BOARD, w, 0.72, 0.78, 26.15, 27.2, 0, 0.05); s.quad(TILE, P(-9.35, 0.95, 27.4), P(-9.35, -0.95, 27.4), P(-6.6, -0.95, 29.2), P(-6.6, 0.95, 29.2)); }
  // The boarded gable over the river, with the opening where the beam and its small hood come out.
  const gable = wall([8.65, -E], [8.65, E]), m = E; flat(WOOD, gable, [[m - 3.2, 23.7], [m + 3.2, 23.7], [m + 3.5, 25], [m + n1 - 0.1, y1], [m + E * cut, ny], [m - E * cut, ny], [m - n1 + 0.1, y1], [m - 3.5, 25]], 0, [[[m - 0.7, 23.72], [m + 0.7, 23.72], [m + 0.7, 26.9], [m - 0.7, 26.9]]]);
  for (let v = -3.1; v <= 3.1; v += 0.31) if (abs(v) > 0.72) block(BOARD, gable, m + v - 0.022, m + v + 0.022, 23.7, min(ny, at(abs(v) / E)) - 0.05, 0, 0.025); s.quad(DARK, ...[[m - 0.7, 23.7], [m + 0.7, 23.7], [m + 0.7, 26.9], [m - 0.7, 26.9]].map(([x, y]) => gable.at(x, y, -0.9)));
  s.quad(UNDER, P(8.65, -H, 23.95), P(8.65, H, 23.95), P(8.5, H, 23.95), P(8.5, -H, 23.95)); s.quad(BOARD, gable.at(m - 1, 26, 0.75), gable.at(m + 1, 26, 0.75), gable.at(m + 1, 26.85, 0), gable.at(m - 1, 26.85, 0)); s.quad(UNDER, gable.at(m - 1, 26.8, 0), gable.at(m + 1, 26.8, 0), gable.at(m + 1, 25.95, 0.75), gable.at(m - 1, 25.95, 0.75)); for (const n of [-0.35, 0.35]) s.bar(WOOD, P(7.8, n, 25.5), P(9.35, n, 25.5), 0.3); k.hoop(IRON, wall([9.1, -1], [9.1, 1]), [1, 25.85], [[0.36, -0.09], [0.36, 0.09]], 14);
  s.turn(-18.97);
  return s;
}
