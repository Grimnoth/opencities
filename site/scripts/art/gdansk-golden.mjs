// The Golden Gate in Gdańsk, drawn by gdansk.mjs.
// u is meters along the street toward the market, v across it toward the north, both from the middle of the passage, and y above the street.
// The plan follows OpenStreetMap. The roof, railing, ledges and feet of the statues are measured from GUGiK's open surface model. The rest is drawn by eye from openly licensed photos.
import { parts } from "./gdansk-parts.mjs";
import { walls } from "./gdansk-walls.mjs";
import { masonry } from "./masonry.mjs";

const { PI, abs, cos, sin } = Math;
const WALL = "stone #c4bba6", CREAM = "stone #d9d1bd", PALE = "stone #dedad0", GRAY = "stone #83857f", FOOT = "stone #b9bcb8", PLINTH = "stone #a48578", GOLD = "gold #c99a35", GREEN = "paint #7d9a6e", GLASS = "glass #3f4b55", IRON = "metal #35312e", RED = "paint #a8604a", ROOF = "concrete #b9b9b4", RENDER = "stone #cbc4b2", DARK = "stone #6f6a62";
const HALF = 7.04, DEEP = 4.05, COLUMNS = [-6.42, -2.9, 2.9, 6.42], AXIS = 4.68, LEDGE = 13.95;

export async function golden() {
  const k = masonry(), { s } = k, w = walls(k), { wall, flat, block } = w, p = parts(k, w), { reveal } = p;
  // The two fronts, seen from outside. Both are the same but for their words and figures.
  const fronts = [
    { f: wall([DEEP, -HALF], [DEEP, HALF]), turn: 90, words: "CONCORDIA RESPVBLICAE PARVAE CRESCVNT DISCORDIA MAGNAE CONCIDVNT" },
    { f: wall([-DEEP, HALF], [-DEEP, -HALF]), turn: 270, words: "ES MVSSE FRIEDE SEIN INWENDIG IN DEINEN MAVREN VND GLVCK IN DEINEN PALASTEN" },
  ];
  const X = (x) => x + HALF, gate = p.arch(X(0), 3.8, 0, 6.2), doors = [-4.65, 4.65].map((x) => p.ring(X(x), 1.45, 0, 2.75)), grilles = [-4.65, 4.65].map((x) => p.ring(X(x), 1.45, 4.45, 6.25));
  const lights = [-4.65, -1.17, 1.17, 4.65], low = lights.map((x) => p.ring(X(x), 1.44, 8.25, 9.95)), high = lights.map((x) => p.arch(X(x), 1.44, 10.35, 12.15));
  for (const { f, words } of fronts) {
    flat(WALL, f, [[0, 0], [2 * HALF, 0], [2 * HALF, LEDGE], [0, LEDGE]], 0, [gate, ...doors, ...grilles, ...low, ...high]);
    p.trim(CREAM, f, gate, 0.42, 0.06); block(CREAM, f, X(-2.45), X(-1.88), 4.2, 4.42, 0, 0.12); block(CREAM, f, X(1.88), X(2.45), 4.2, 4.42, 0, 0.12);
    for (const r of doors) p.trim(CREAM, f, r, 0.12, 0.05);
    for (const r of grilles) {
      p.trim(CREAM, f, r, 0.12, 0.05, true); reveal(DARK, f, r, 0, -0.5); flat("paint #1d1b1a", f, r, -0.5);
      const [[x0, y0], [x1, y1]] = [r[0], r[2]]; for (let i = 1; i < 7; i++) s.bar(IRON, f.at(x0 + ((x1 - x0) * i) / 7, y0, -0.12), f.at(x0 + ((x1 - x0) * i) / 7, y1, -0.12), 0.055); for (let i = 1; i < 8; i++) s.bar(IRON, f.at(x0, y0 + ((y1 - y0) * i) / 8, -0.09), f.at(x1, y0 + ((y1 - y0) * i) / 8, -0.09), 0.045);
      // A red marble ball in a gilded ring above, and gilded diamonds below.
      const c = (x0 + x1) / 2; k.hoop(CREAM, f, [c, 6.72], [[0.34, 0], [0.34, 0.06], [0.24, 0.06]], 20); k.hoop(GOLD, f, [c, 6.72], [[0.26, 0.06], [0.24, 0.1], [0.21, 0.06]], 20); p.ball(RED, f.at(c, 6.72, 0.02), 0.21, 12);
      block(CREAM, f, x0 - 0.75, x1 + 0.75, 3.98, 4.34, 0, 0.09);
      for (const o of [-0.96, 0, 0.96]) { const ring = p.ring(c + o, 0.78, 4.06, 4.26); flat(GOLD, f, ring, 0.095); const q = [f.at(c + o - 0.3, 4.16, 0.17), f.at(c + o + 0.3, 4.16, 0.17)], e = p.ring(c + o, 0.72, 4.085, 4.235).map((z) => f.at(...z, 0.1)); s.quad(PALE, e[0], e[1], q[1], q[0]); s.quad(PALE, q[0], q[1], e[2], e[3]); s.tri(PALE, e[1], e[2], q[1]); s.tri(PALE, e[3], e[0], q[0]); }
      block(GOLD, f, c - 0.19, c + 0.19, 3.1, 3.86, 0, 0.04); block(PALE, f, c - 0.14, c + 0.14, 3.15, 3.81, 0, 0.12); block(CREAM, f, x0 - 0.75, x1 + 0.75, 2.98, 3.04, 0, 0.05);
    }
    for (const [list, y] of [[low, 9.95], [high, 12.15]]) for (const r of list) { reveal(CREAM, f, r, 0, -0.32); p.trim(CREAM, f, r, 0.1, 0.05, true); p.sash(GREEN, GLASS, f, r, -0.32, { bars: [6, 4], wide: 0.12, thin: 0.045 }); }
    // Raised panels between the windows, gilded bars beside the arches, and a gilded face on each keystone.
    for (const x of [-5.72, -3.62, -2.22, 2.22, 3.62, 5.72]) for (const [a, b] of [[8.35, 9.95], [10.3, 11.05]]) { const r = p.ring(X(x), 0.42, a, b); flat(PALE, f, r, 0.03, [p.ring(X(x), 0.32, a + 0.05, b - 0.05)]); }
    for (const x of [-5.72, -3.62, -2.22, 0, 2.22, 3.62, 5.72]) { block(CREAM, f, X(x) - 0.3, X(x) + 0.3, 11.16, 11.4, 0, 0.1); block(GOLD, f, X(x) - 0.27, X(x) + 0.27, 11.17, 11.21, 0, 0.12); }
    for (const x of lights) { p.ball(GOLD, f.at(X(x), 12.36, 0.1), 0.13, 8, 0.17); for (const g of [-1, 1]) s.bar(GOLD, f.at(X(x) + g * 0.1, 12.45, 0.08), f.at(X(x) + g * 0.24, 12.72, 0.05), 0.07); }
    // The gilded orb and the hanging fruit between the middle windows.
    p.ball(GOLD, f.at(X(0), 11.95, 0.1), 0.2, 12, 0.27); p.ball(GOLD, f.at(X(0), 8.45, 0.1), 0.13, 10);
    for (let i = 0; i < 9; i++) { const y = 10.95 - i * 0.24, r = 0.2 - i * 0.012; for (const g of i % 2 ? [-0.6, 0.6] : [-1, 0, 1]) p.ball(i % 3 ? PALE : GOLD, f.at(X(g * r * 0.75), y, 0.08), r * 0.55, 7); }
    // The city's arms over the arch: a red shield with two crosses and a crown.
    block(GOLD, f, X(-0.36), X(0.36), 6.02, 6.86, 0, 0.12); flat("paint #9c2f28", f, [[X(-0.22), 6.3], [X(0), 6.08], [X(0.22), 6.3], [X(0.22), 6.74], [X(-0.22), 6.74]], 0.14); for (const y of [6.36, 6.54]) { block(PALE, f, X(-0.03), X(0.03), y - 0.08, y + 0.08, 0.13, 0.17); block(PALE, f, X(-0.08), X(0.08), y - 0.03, y + 0.03, 0.13, 0.17); } for (const g of [-0.42, 0.42]) p.ball(GOLD, f.at(X(g), 6.4, 0.06), 0.15, 8, 0.32); p.ball(GOLD, f.at(X(0), 6.95, 0.08), 0.2, 8, 0.14);
    // The ledge between the floors, with its inscription, and the crowning one with gilded leaves.
    const beam = (x0, x1, d) => { p.slabs(GRAY, f, x0, x1, [[7.02, 7.14, d + 0.05], [7.14, 7.22, d + 0.1]], 0, d); block(GRAY, f, x0, x1, 7.22, 7.62, 0, d + 0.02); p.slabs(GRAY, f, x0, x1, [[7.62, 7.72, d + 0.12], [7.72, 7.84, d + 0.24], [7.84, 8, d + 0.42], [8, 8.08, d + 0.48]], 0, d); };
    const crown = (x0, x1, d) => { p.slabs(GRAY, f, x0, x1, [[12.72, 12.86, d + 0.05]], 0, d); block(GRAY, f, x0, x1, 12.86, 13.24, 0, d + 0.02); p.slabs(GRAY, f, x0, x1, [[13.24, 13.36, d + 0.12], [13.36, 13.5, d + 0.26], [13.5, 13.62, d + 0.36], [13.62, 13.84, d + 0.55], [13.84, LEDGE, d + 0.62]], 0, d); };
    beam(0, 2 * HALF, 0.06); crown(0, 2 * HALF, 0.06); p.letters(GOLD, f, words, 0.95, 2 * HALF - 0.95, 7.28, 7.55, 0.09);
    for (const [a, b] of [[-5.75, -3.55], [-2.25, 2.25], [3.55, 5.75]]) for (let x = a, i = 0; x < b; x += 0.24, i++) { p.ball(GOLD, f.at(X(x), 13.05 + 0.05 * (i % 2 ? 1 : -1), 0.08), 0.1, 6, 0.07); if (i % 3 === 0) p.ball(PALE, f.at(X(x), 13.05, 0.09), 0.13, 6); }
    // Columns in front of the wall, on tall feet, two floors high.
    const out = AXIS - DEEP;
    for (const x of COLUMNS) {
      const at = f.at(X(x), 0, out), spot = [at[0], -at[2]];
      block(PLINTH, f, X(x) - 0.67, X(x) + 0.67, 0, 0.5, 0, 1.33); block(FOOT, f, X(x) - 0.58, X(x) + 0.58, 0.5, 2.0, 0, 1.24); p.slabs(PALE, f, X(x) - 0.55, X(x) + 0.55, [[2, 2.1, 0.08], [2.1, 2.22, 0.12]].map(([a, b, d]) => [a, b, d])); block(PALE, f, X(x) - 0.65, X(x) + 0.65, 2, 2.22, 0, 1.31);
      p.column({ shaft: PALE, trim: CREAM, gold: GOLD }, spot, 2.22, 7.02, 0.335, "ionic"); beam(X(x) - 0.36, X(x) + 0.36, 1.0);
      block(GOLD, f, X(x) - 0.27, X(x) + 0.27, 7.24, 7.6, 1, 1.05); p.ball(DARK, f.at(X(x), 7.42, 1.05), 0.13, 8, 0.15);
      block(GRAY, f, X(x) - 0.52, X(x) + 0.52, 8.08, 8.32, 0, 1.15); p.column({ shaft: PALE, trim: CREAM, gold: GOLD }, spot, 8.32, 12.72, 0.3, "corinthian"); crown(X(x) - 0.33, X(x) + 0.33, 0.95); block(GOLD, f, X(x) - 0.22, X(x) + 0.22, 12.9, 13.2, 0.95, 1);
      // The feet of the statues.
      block(CREAM, f, X(x) - 0.36, X(x) + 0.36, LEDGE, 15.2, 0.05, 1.02); p.slabs(GRAY, f, X(x) - 0.3, X(x) + 0.3, [[15.2, 15.32, 0.16]]); block(GRAY, f, X(x) - 0.48, X(x) + 0.48, 15.2, 15.34, -0.1, 1.16); block(PALE, f, X(x) - 0.3, X(x) + 0.3, 15.34, 15.52, 0.33, 0.93);
      for (const [y, r] of [[14.25, 0.08], [14.6, 0.11], [14.95, 0.08]]) p.ball(GOLD, f.at(X(x), y, 1.02), r, 8);
    }
    // The railing, with small posts and gilded balls on them.
    const post = (x) => { block(CREAM, f, X(x) - 0.2, X(x) + 0.2, LEDGE, 15.16, -0.2, 0.24); for (const y of [14.3, 14.75]) p.ball(GOLD, f.at(X(x), y, 0.24), 0.07, 7); };
    const gaps = [[-6.95, -5.45, 0], [-5.45, -3.8, 4], [-1.95, -0.85, 3], [-0.65, 0.65, 4], [0.85, 1.95, 3], [3.8, 5.45, 4]];
    for (const x of [-5.75, -4.65, -3.6, -2.2, -0.77, 0.77, 2.2, 3.6, 4.65, 5.75]) post(x);
    for (const [a, b] of [[-5.55, -4.85], [-4.45, -3.8], [-2, -0.97], [-0.57, 0.57], [0.97, 2], [3.8, 4.45], [4.85, 5.55]]) p.railing(CREAM, PALE, f, X(a), X(b), LEDGE + 0.04, 15.12, 0.02, 0.27);
    block(GRAY, f, 0, 2 * HALF, 15.12, 15.3, -0.26, 0.3); block(GRAY, f, 0, 2 * HALF, LEDGE, LEDGE + 0.1, -0.3, 0.32);
  }
  // The ends: plain walls with the ledges running around, and a railing.
  for (const f of [wall([-DEEP, -HALF], [DEEP, -HALF]), wall([DEEP, HALF], [-DEEP, HALF])]) {
    flat(RENDER, f, [[0, 0], [2 * DEEP, 0], [2 * DEEP, LEDGE], [0, LEDGE]], 0); p.slabs(GRAY, f, 0, 2 * DEEP, [[7.72, 7.9, 0.1], [7.9, 8.08, 0.18], [13.36, 13.62, 0.2], [13.62, LEDGE, 0.34]]);
    for (const x of [0.3, 2.8, 5.3, 7.8]) block(CREAM, f, x - 0.2, x + 0.2, LEDGE, 15.16, -0.4, 0); for (const x of [0.5, 3, 5.5]) p.railing(CREAM, PALE, f, x, x + 2.1, LEDGE + 0.04, 15.12, -0.2, 0.27); block(GRAY, f, 0, 2 * DEEP, 15.12, 15.3, -0.46, 0.06);
  }
  k.lid(ROOF, [[-DEEP, -HALF], [DEEP, -HALF], [DEEP, HALF], [-DEEP, HALF]], 14.05);
  // The passages run right through, with a door frame inside the big one.
  const f = fronts[0].f; reveal(RENDER, f, gate, 0, -2 * DEEP); for (const r of doors) reveal(RENDER, f, r, 0, -2 * DEEP);
  for (const g of [-1, 1]) for (const d of [-2.4, -5.6]) { block(CREAM, f, X(g * 1.9) - 0.14, X(g * 1.9) + 0.14, 0, 4.4, d - 0.35, d + 0.35); }
  for (const d of [-2.4, -5.6]) { const a = p.arch(X(0), 3.8, 4.3, 6.2), b = p.arch(X(0), 3.5, 4.3, 6.05); for (let i = 2; i + 1 < a.length; i++) { s.quad(CREAM, f.at(...b[i], d + 0.35), f.at(...b[i], d - 0.35), f.at(...b[i + 1], d - 0.35), f.at(...b[i + 1], d + 0.35)); for (const e of [0.35, -0.35]) e > 0 ? s.quad(CREAM, f.at(...a[i], d + e), f.at(...a[i + 1], d + e), f.at(...b[i + 1], d + e), f.at(...b[i], d + e)) : s.quad(CREAM, f.at(...a[i + 1], d + e), f.at(...a[i], d + e), f.at(...b[i], d + e), f.at(...b[i + 1], d + e)); } }
  s.bar(IRON, f.at(X(0), 6.1, -4), f.at(X(0), 5.2, -4), 0.04); p.ball("lamp #ffd9a0", f.at(X(0), 5, -4), 0.2, 8, 0.26);

  // Eight figures, from left to right on each front.
  const { limb, blob, lump } = p, STATUE = "stone #d8cba6";
  const east = [
    { sway: 0.05, left: [[-0.36, 1.32, 0.08], [-0.38, 1.66, 0.12]], right: [[0.36, 1.2, 0.05], [0.4, 0.92, 0.18]], held: [[[-0.33, 1.6, 0.12], [-0.62, 2.06, 0.12], 0.07], [[0.42, 0.95, 0.18], [0.28, 0.5, 0.2], 0.03]] },
    { sway: -0.05, left: [[-0.34, 1.2, 0.06], [-0.5, 1.02, 0.2]], right: [[0.34, 1.24, 0.08], [0.34, 1.55, 0.14]], more: [lump([0.4, 1.62, 0.12], [0.14, 0.19, 0.03])], held: [[[0.26, 1.8, 0.16], [0.54, 1.8, 0.16], 0.03], [[0.26, 1.44, 0.16], [0.54, 1.44, 0.16], 0.03]] },
    { sway: 0.05, left: [[-0.38, 1.36, 0.08], [-0.52, 1.68, 0.14]], right: [[0.36, 1.26, 0.08], [0.52, 1.3, 0.16]], held: [[[-0.5, 1.62, 0.14], [-0.66, 2.16, 0.14], 0.04], [[-0.62, 1.74, 0.14], [-0.44, 1.8, 0.14], 0.04], [[0.38, 1.26, 0.18], [0.72, 1.26, 0.18], 0.025], [[0.4, 1.26, 0.18], [0.4, 1.06, 0.18], 0.015], [[0.7, 1.26, 0.18], [0.7, 1.06, 0.18], 0.015], [[0.33, 1.05, 0.18], [0.47, 1.05, 0.18], 0.05], [[0.63, 1.05, 0.18], [0.77, 1.05, 0.18], 0.05]] },
    { sway: -0.05, left: [[-0.32, 1.22, 0.1], [-0.26, 1.46, 0.2]], right: [[0.38, 1.36, 0.06], [0.44, 1.68, 0.12]], held: [[[-0.3, 1.36, 0.2], [-0.34, 1.7, 0.2], 0.05], [[-0.2, 1.36, 0.2], [-0.18, 1.7, 0.2], 0.05], [[0.4, 1.5, 0.12], [0.55, 2.08, 0.12], 0.03]] },
  ];
  const west = [
    { sway: 0.04, rays: 7, left: [[-0.36, 1.3, 0.08], [-0.42, 1.52, 0.2]], right: [[0.33, 1.2, 0.08], [0.2, 1.32, 0.2]], held: [[[-0.44, 0.05, 0.2], [-0.42, 2.18, 0.2], 0.035], [[-0.5, 1.95, 0.2], [-0.34, 2, 0.2], 0.05], [[-0.5, 1.2, 0.2], [-0.38, 1.26, 0.2], 0.05]] },
    { sway: -0.05, left: [[-0.32, 1.18, 0.1], [-0.12, 1.24, 0.22]], right: [[0.33, 1.2, 0.08], [0.18, 1.4, 0.2]], more: [blob([0.06, 1.42, 0.22], [0.16, 0.14, 0.1]), blob([0.12, 1.6, 0.2], [0.07, 0.08, 0.07])] },
    { sway: 0.05, left: [[-0.36, 1.34, 0.06], [-0.4, 1.66, 0.12]], right: [[0.34, 1.2, 0.08], [0.24, 1.38, 0.2]], more: [limb([0.16, 1.18, 0.2], [0.32, 1.62, 0.16], 0.05, 0.12)], held: [[[0.24, 1.66, 0.2], [0.44, 1.7, 0.2], 0.09]] },
    { sway: -0.05, left: [[-0.38, 1.38, 0.06], [-0.42, 1.68, 0.12]], right: [[0.36, 1.24, 0.08], [0.32, 1.02, 0.2]], held: [...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI; return [[0.3 - cos(a) * 0.2, 1.05 - sin(a) * 0.2, 0.26], [0.3 + cos(a) * 0.2, 1.05 + sin(a) * 0.2, 0.26], 0.035]; }), [[-0.46, 1.6, 0.14], [-0.4, 1.96, 0.14], 0.025]] },
  ];
  for (const [i, { f: g, turn }] of fronts.entries()) for (const [j, pose] of [east, west][i].entries()) { const q = g.at(X(COLUMNS[j]), 0, out0); await p.figure(STATUE, GOLD, [q[0], -q[2]], 15.5, 2.1, pose, turn); }
  s.turn(-22.6);
  return s;
}
const out0 = AXIS - DEEP;
