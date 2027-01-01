// Draws the Supreme Court on Parliament Square, the former Middlesex Guildhall: its tower, its deep porch, and the carved gables along its roof edge.
//   node site/scripts/art/london-supreme-court.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, grow, landmark, mix, moved, side } from "./london-kit.mjs";

const ZERO = 4.06, LOW = 2, STREET = 4.9, BAND = 8.1, STRING = 18.9, TOP = 21.3, RIDGE = 24.9; // The map's ground, the foot of the walls, the pavement, and the ledges above it.
const B = { ...M, stone: "stone #d8d0be", trim: "stone #e0d9c9", dark: "stone #b9b09d", slate: "slate #59606a", lead: "lead #8b9196", louver: "paint #4b4a46", oak: "paint #4a3a2c" };
const S = [-16.8, -16.3, 13.3, 14.2, 14.4]; // Corners along the south side.

await landmark((d) => {
  const { k } = d;
  /** Two or three lights between stone bars, with a bar across. */
  const lights = (cols = 2, rows = 2) => (f) => d.sash(f, cols, rows, { bar: 0.15, edge: 0.1, m: B.trim });
  const spire = (u, v, z, h, r = 0.2, n = 8) => { k.turned(B.trim, u, v, [[r, z], [r, z + h * 0.4], [r * 1.5, z + h * 0.43], [r * 1.5, z + h * 0.5], [r * 0.9, z + h * 0.54], [r * 0.3, z + h * 0.88], [r * 0.75, z + h * 0.92], [0.02, z + h]], n); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; d.bar(B.trim, [u + Math.cos(a) * r, v + Math.sin(a) * r, z + h * 0.6], [u + Math.cos(a) * r * 1.6, v + Math.sin(a) * r * 1.6, z + h * 0.66], 0.05, 0.1); } };
  const spike = (f, s, e, z, h, r, n) => spire(...f.plan(s, e), z, h, r, n);
  /** A pointed opening's head, filled with stone above two curves. */
  const point = (m, f, c, half, y, rise, e0, e1, wide) => { const line = (g) => Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [c + g * half * Math.cos((t * Math.PI) / 2) ** 0.85, y + rise * Math.sin((t * Math.PI) / 2)]; }); for (const g of [-1, 1]) { const p = line(g); for (let i = 0; i < 7; i++) { const [a, b] = [p[i], p[i + 1]], q = [a, b, [b[0] + g * wide * (1 - i / 9), b[1] + wide], [a[0] + g * wide, a[1] + (i ? wide : 0)]]; k.slab(m, f, g > 0 ? q.reverse() : q, e0, e1); } } };
  /** A window on the roof edge under a carved canopy, between two spires. */
  const gable = (f, c, w = 1.5, tall = 1) => {
    const y = 21.6, a = c - w / 2 - 0.32, b = c + w / 2 + 0.32;
    d.front(moved(f, 0.12), a, b, STRING, y + 0.35, [{ y: [STRING + 0.35, y - 0.25], w: w - 0.3, at: [c], arch: true, rise: 0.55, frame: 0, fill: lights(2, 1) }], { m: B.stone }); k.pane(B.stone, side(f.plan(b, -0.5), f.plan(a, -0.5)), 0, b - a, STRING, y + 0.35, 0);
    for (const s of [side(f.plan(a, -0.5), f.plan(a, 0.12)), side(f.plan(b, 0.12), f.plan(b, -0.5))]) k.pane(B.stone, s, 0, s.long, STRING, y + 0.35, 0);
    for (const u of [a, b]) { k.block(B.trim, f, u - 0.17, u + 0.17, STRING, y + 0.4, 0, 0.42); spike(f, u, 0.18, y + 0.4, 1.5 * tall, 0.17, 6); }
    const top = y + 0.35 + 1.15 * tall; d.curb(B.trim, f, a, b, y + 0.35, y + 0.5, -0.5, 0.3); k.slab(B.stone, f, [[a + 0.15, y + 0.5], [b - 0.15, y + 0.5], [c + 0.3, top - 0.35], [c + 0.2, top], [c - 0.2, top], [c - 0.3, top - 0.35]], -0.3, 0.2); point(B.trim, f, c, w / 2 - 0.12, y - 0.8, 0.95, 0.12, 0.36, 0.18);
    spike(f, c, 0, top, 0.9 * tall, 0.13, 6); for (const g of [-0.42, 0.42]) k.block(B.trim, f, c + g - 0.12, c + g + 0.12, y + 0.75, y + 1.15, 0.2, 0.3);
  };
  /** The low wall between the gables: carved panels with shields. */
  const edge = (f, a, b, e = [0, 0]) => {
    d.run(B.trim, f, a, b, [[0, STRING - 0.45], [0.32, STRING - 0.25], [0.36, STRING], [0, STRING + 0.12]], e); d.curb(B.stone, f, a, b, STRING, TOP - 0.2, -0.4, 0.05); d.curb(B.trim, f, a, b, TOP - 0.2, TOP, -0.45, 0.16);
    const n = Math.max(1, Math.round((b - a) / 0.72)); for (let i = 0; i < n; i++) { const c = mix(a, b, (i + 0.5) / n), w = (b - a) / n / 2 - 0.07; for (const [p, q, y0, y1] of [[c - w, c - w + 0.09, 19.35, 20.9], [c + w - 0.09, c + w, 19.35, 20.9], [c - w, c + w, 20.8, 20.92], [c - w, c + w, 19.3, 19.42]]) k.block(B.trim, f, p, q, y0, y1, 0.05, 0.13); if (i % 2) k.slab(B.trim, f, [[c, 19.65], [c + 0.19, 19.95], [c + 0.19, 20.5], [c - 0.19, 20.5], [c - 0.19, 19.95]], 0.05, 0.15); }
  };
  /** One wall: rows of narrow windows with small carved heads, a band over the ground floor, and gables on the roof edge. */
  const wall = (f, a, b, { pairs = [], one = [], small = [], up = pairs, gables = up, doors = [], ends = [0, 0], first = true, from = 0 } = {}) => {
    const g = moved(f, from), twin = pairs.flatMap((c) => [c - 0.78, c + 0.78]);
    d.front(g, a, b, LOW, STRING, [
      { y: [5.6, 7.7], w: 0.95, at: twin, frame: 0, fill: lights(1, 2) }, { y: [5.6, 7.5], w: 0.8, at: small, frame: 0, fill: lights(1, 2) },
      { y: [9.4, 12.7], w: 0.98, at: first ? twin : [], frame: 0, fill: lights(1, 2) }, { y: [9.6, 12.6], w: 1.7, at: one, frame: 0, fill: lights(2, 2) }, { y: [9.6, 12.2], w: 0.8, at: small, frame: 0, fill: lights(1, 2) },
      { y: [14.1, 17.4], w: 1.75, at: [...up], frame: 0, fill: lights(2, 2) }, { y: [14.6, 17], w: 0.8, at: small, frame: 0, fill: lights(1, 2) },
    ], { m: B.stone, extra: doors.map((c) => d.hole(g, c, 2.7, STREET - 0.4, 7.9, { arch: true, rise: 1.4, deep: 1.1, fill: d.plain(B.oak) })) });
    d.run(B.trim, g, a, b, [[0, BAND - 0.12], [0.16, BAND], [0.16, BAND + 0.12], [0, BAND + 0.3]], ends); k.block(B.dark, g, a, b, LOW, 5.35, 0, 0.12);
    for (const u of twin) { for (const [y, w] of [[7.72, 0.62], [12.72, 0.64]]) { k.block(B.trim, g, u - w, u + w, y, y + 0.16, 0, 0.17); for (const e of [-1, 1]) k.block(B.trim, g, u + e * (w - 0.08) - 0.12, u + e * (w - 0.08) + 0.12, y - 0.22, y, 0, 0.2); } k.row(B.trim, g, u - 0.4, u + 0.4, 0.27, 0.17, 8.55, 8.8, 0, 0.07); }
    for (const u of one) { k.block(B.trim, g, u - 1.25, u + 1.25, 12.62, 12.85, 0, 0.42); for (const e of [-1, 1]) k.block(B.trim, g, u + e * 1.05 - 0.13, u + e * 1.05 + 0.13, 12.1, 12.62, 0, 0.26); }
    for (const u of up) { k.block(B.trim, g, u - 1.2, u + 1.2, 17.42, 17.6, 0, 0.16); for (const e of [-1, 1]) { k.block(B.trim, g, u + e * 1.08 - 0.26, u + e * 1.08 + 0.26, 17.5, 18.45, 0, 0.36); k.block(B.dark, g, u + e * 1.08 - 0.17, u + e * 1.08 + 0.17, 17.7, 18.2, 0.36, 0.42); } k.row(B.trim, g, u - 0.55, u + 0.55, 0.28, 0.18, 13.45, 13.7, 0, 0.07); }
    edge(g, a, b, ends); for (const u of gables) gable(g, u);
  };
  /** A balcony on brackets with a pierced stone front. */
  const balcony = (f, a, b, y) => {
    d.curb(B.trim, f, a, b, y, y + 0.28, 0, 1.25); d.curb(B.trim, f, a, b, y + 1.05, y + 1.2, 1.05, 1.32); const n = Math.round((b - a) / 0.8); for (let i = 0; i <= n; i++) { const u = mix(a + 0.06, b - 0.06, i / n); d.curb(B.trim, f, u - 0.05, u + 0.05, y + 0.28, y + 1.05, 1.1, 1.22); if (i < n) for (const [p, q] of [[0.3, 1.05], [1.05, 0.3]]) k.s.bar(B.trim, f.at(u, y + p, 1.16), f.at(u + (b - a) / n, y + q, 1.16), -0.045, 0.045); }
    for (const u of bays(a, b, 5)) for (const [t, e] of [[0, 1], [0.3, 0.65], [0.6, 0.3]]) k.block(B.trim, f, u - 0.2, u + 0.2, y - t - 0.3, y - t, 0, e);
    for (const u of [a, b]) { const s = u === a ? side(f.plan(a, 0), f.plan(a, 1.2)) : side(f.plan(b, 1.2), f.plan(b, 0)); d.curb(B.trim, s, 0, s.long, y + 1.05, y + 1.2, -0.12, 0.06); d.curb(B.trim, s, 0, s.long, y + 0.28, y + 1.05, -0.08, 0); }
  };

  // ---------- South, on Broad Sanctuary: a middle that stands back between two ends, with arches under a balcony ----------
  { const f = side([S[1], -24.7], [S[2], -23.7]), n = f.long, e = 5.6, back = moved(f, -0.4);
    wall(f, 0, e, { pairs: [2.7] }); wall(f, n - e, n, { pairs: [n - 2.7] });
    const mid = bays(e, n - e, 5), low = [mid[1], mid[2], mid[3]]; wall(back, e, n - e, { pairs: [], one: mid, small: [], up: [mid[0], mid[1], mid[2], mid[3], mid[4]], doors: low, first: false });
    for (const u of [mid[0], mid[4]]) d.front(moved(back, 0.02), u - 0.6, u + 0.6, 5.5, 7.8, [{ y: [5.7, 7.6], w: 0.8, at: [u], frame: 0, fill: lights(1, 2) }], { m: B.stone });
    for (const u of low) point(B.trim, back, u, 1.35, 6.5, 1.4, 0, 0.16, 0.24); balcony(back, e + 0.5, n - e - 0.5, 8.5); k.slab(B.trim, back, [[mid[2] - 0.5, 13], [mid[2] + 0.5, 13], [mid[2] + 0.4, 14], [mid[2], 14.3], [mid[2] - 0.4, 14]], 0, 0.3);
    for (const s of [side(f.plan(e), back.plan(e)), side(back.plan(n - e), f.plan(n - e))]) k.pane(B.stone, s, 0, s.long, LOW, TOP, 0); }
  for (const f of [side([S[2], -23.7], [S[3], -22.2]), side([S[0], -24.1], [S[1], -24.7])]) wall(f, 0, f.long, { ends: [0, 0] });

  // ---------- East, on Parliament Square ----------
  wall(side([14.2, -22.2], [14.4, -6.6]), 0, 15.6, { pairs: [2.7, 7.8, 12.8] });
  wall(side([14.7, 10.7], [14.9, 25]), 0, 14.3, { pairs: [2.4, 7.2, 12] });
  // The two bays with narrow windows beside the porch, with a carved frieze.
  for (const [v0, v1] of [[-6.6, -1], [5.4, 10.6]]) {
    const f = side([15.3, v0], [15.4, v1]), n = f.long; d.front(f, 0, n, LOW, STRING, [{ y: [5.5, 7.3], w: 0.75, at: bays(0.5, n - 0.5, 4), frame: 0, fill: lights(1, 2) }, { y: [9.6, 11.6], w: 0.8, at: bays(0.5, n - 0.5, 4), frame: 0, fill: lights(1, 2) }, { y: [14.6, 17.4], w: 1.6, at: bays(0.4, n - 0.4, 2), frame: 0, fill: lights(2, 2) }], { m: B.stone });
    d.curb(B.trim, f, 0, n, 7.6, 9.2, -0.1, 0.22); for (let i = 0; i < 12; i++) { const [u, v] = f.plan(0.4 + (i * (n - 0.8)) / 11, 0.22); d.figure(u, v, 7.7, 1.35, B.stone); } d.curb(B.trim, f, 0, n, 9.2, 9.4, -0.1, 0.36);
    edge(f, 0, n); gable(f, n / 2); for (const s of [side([14.4, v0], f.plan(0)), side(f.plan(n), [14.6, v1])]) k.pane(B.stone, s, 0, s.long, LOW, TOP, 0);
  }
  // The porch: a deep pointed arch between two buttresses, with figures around it.
  { const f = side([16.4, -1.2], [16.5, 5.5]), n = f.long, c = n / 2; const big = d.hole(f, c, 3.5, LOW, 17.6, { arch: true, rise: 2.4, deep: 2.1, side: B.trim, fill: d.plain(B.stone) }); k.wall(B.stone, f, 0, n, LOW, 21.9, 0, [big]);
    for (const s of [side([14, -1.2], [16.4, -1.2]), side([16.5, 5.5], [14, 5.5])]) k.pane(B.stone, s, 0, s.long, LOW, 21.9, 0); k.lid(B.lead, [[13, -1.2], [16.4, -1.2], [16.5, 5.5], [13, 5.5]], 21.6);
    for (const [o, h] of [[0, 0.3], [0.32, 0.22], [0.64, 0.14]]) point(B.trim, f, c, 1.75 + o, 15.2, 2.4 + o * 1.3, 0, h, 0.2);
    const in_ = moved(f, -2.1); d.front(in_, c - 1.75, c + 1.75, LOW, 17.4, [{ y: [11.7, 15.6], w: 2.3, at: [c], frame: 0, arch: true, rise: 1, fill: lights(3, 2) }], { m: B.stone, from: 0.03, extra: [d.hole(in_, c, 1.9, LOW, 8.2, { arch: true, rise: 0.8, deep: 0.3, fill: d.plain(B.oak) })] }); point(B.trim, in_, c, 0.95, 7.4, 1.3, 0, 0.4, 0.3); d.curb(B.trim, in_, c - 1.7, c + 1.7, 9.4, 11.2, 0, 0.45); for (const g of [-1.2, -0.4, 0.4, 1.2]) d.figure(...in_.plan(c + g, 0.7), 9.5, 1.6, B.trim); d.curb(B.trim, in_, c - 1.7, c + 1.7, 9.2, 9.45, 0, 0.95);
    for (const g of [-1, 1]) { const u = c + g * 2.75; k.block(B.stone, f, u - 0.5, u + 0.5, LOW, 9.6, 0, 0.85); k.block(B.trim, f, u - 0.58, u + 0.58, 9.6, 9.9, 0, 0.95); k.block(B.stone, f, u - 0.4, u + 0.4, 9.9, 18.2, 0, 0.5); k.block(B.trim, f, u - 0.48, u + 0.48, 18.2, 18.5, 0, 0.6); d.figure(...f.plan(u, 0.55), 9.9, 1.9, B.trim); spike(f, u, 0.2, 18.5, 5, 0.32, 8); for (const y of [12.6, 14.6]) for (const e of [-0.2, 0.2]) k.block(B.trim, f, u + e - 0.05, u + e + 0.05, y, y + 1.6, 0.5, 0.58); }
    d.curb(B.trim, f, 0, n, 18.7, 19, -0.2, 0.3); for (const u of bays(1.2, n - 1.2, 7)) { k.block(B.trim, f, u - 0.05, u + 0.05, 19.1, 21.5, 0, 0.16); d.figure(...f.plan(u + 0.28, 0.2), 19.3, 1.5, B.trim); }
    d.curb(B.trim, f, 0, n, 21.7, 22, -0.5, 0.28); k.slab(B.stone, f, [[0.9, 22], [n - 0.9, 22], [c + 1.1, 23.6], [c - 1.1, 23.6]], -0.5, 0); d.curb(B.trim, f, c - 1.2, c + 1.2, 23.6, 23.8, -0.6, 0.12); d.figure(...f.plan(c, -0.2), 23.8, 2.1, B.trim);
    d.steps(f, c - 1.75, c + 1.75, STREET - 0.1, 5.3, -1, 0.4, B.dark); }

  // ---------- North and west ----------
  { const f = side([14.9, 25], [-12.5, 25]), n = f.long, at = bays(0, n, 6); wall(f, 0, n, { pairs: [at[0], at[5]], one: at.slice(1, 5), up: at, doors: [at[2]] }); point(B.trim, f, at[2], 1.35, 6.5, 1.4, 0, 0.16, 0.24); }
  { const f = side([-12.5, 25], [-16.7, 4.2]), at = bays(0, f.long, 4); wall(f, 0, f.long, { pairs: at, gables: [at[0], at[3]] }); }
  { const f = side([-16.7, 4.2], [-16.8, -24.1]), at = bays(0, f.long, 6); wall(f, 0, f.long, { pairs: at, gables: [at[0], at[4], at[5]] }); const b = side([-18.2, -6.7], [-18.2, -10]); d.front(b, 0, b.long, LOW, 17.2, [{ y: [5.6, 7.6], w: 1.6, at: [b.long / 2], frame: 0, fill: lights(2, 2) }, { y: [9.5, 12.6], w: 2, at: [b.long / 2], frame: 0, fill: lights(3, 2) }, { y: [14, 16.6], w: 2, at: [b.long / 2], frame: 0, fill: lights(3, 2) }], { m: B.stone }); for (const s of [side([-16.7, -6.7], [-18.2, -6.7]), side([-18.2, -10], [-16.7, -10])]) k.pane(B.stone, s, 0, s.long, LOW, 17.2, 0); k.lid(B.lead, [[-18.2, -10], [-16.7, -10], [-16.7, -6.7], [-18.2, -6.7]], 17.2); }

  // ---------- Roofs: a slate ring around flat roofs and the high roof of the old council chamber ----------
  const ring = [[-16.4, -23.9], [13, -23.2], [13.9, -21.9], [14.4, 24.5], [-12.2, 24.5], [-16.3, 4.2]], high = [[-10.6, -18.4], [8.6, -18.4], [8.6, -16], [8.8, 18.6], [-8.4, 18.6], [-10.6, 4]];
  d.slopes(B.slate, ring, TOP - 0.7, high, RIDGE); const inner = [[-7.8, -13.4], [5, -13.4], [5, 13.6], [-7.8, 13.6]]; d.deck(B.lead, high, [[...inner].reverse()], RIDGE); for (const f of around([...inner].reverse())) k.pane(B.lead, f, 0, f.long, 23.2, RIDGE, 0); k.lid(B.lead, inner, 23.3); d.ridged(B.slate, -7.8, 4.6, -4.4, 5.6, 23.3, 26.3, { wall: B.stone });

  // ---------- The tower ----------
  { const p = [[5.2, -3.7], [14.4, -3.7], [14.4, 5], [5.2, 5]], sides = around(p), roof = 35.8;
    for (const f of sides) {
      const n = f.long, c = n / 2, open = d.hole(f, c, 2.9, 27.8, 33.4, { arch: true, rise: 1.9, deep: 0.7, side: B.trim, fill: d.plain(B.louver) }); d.front(f, 0, n, 17, 38, [{ y: [22.6, 25.2], w: 1.3, at: [c], frame: 0, arch: true, rise: 0.4, fill: lights(2, 1) }], { m: B.stone, extra: [open, ...bays(1.9, n - 1.9, 7).map((u) => ({ ...d.hole(f, u, 0.42, 36.4, 37.5, { fill: d.plain(B.louver) }), deep: 0.35 }))] });
      for (let y = 28.1; y < 33; y += 0.42) k.block(B.dark, f, c - 1.4 * (y > 31.5 ? Math.sqrt(Math.max(0, 1 - ((y - 31.5) / 1.9) ** 2)) : 1), c + 1.4 * (y > 31.5 ? Math.sqrt(Math.max(0, 1 - ((y - 31.5) / 1.9) ** 2)) : 1), y, y + 0.09, -0.7, -0.45);
      k.block(B.trim, f, c - 0.13, c + 0.13, 27.8, 33.3, -0.5, -0.12); for (const g of [-0.7, 0.7]) { point(B.trim, f, c + g, 0.6, 30.9, 1.1, -0.45, -0.15, 0.16); k.hoop(B.trim, f, [c + g * 0.05, 32.4], [[0.42, -0.45], [0.42, -0.15], [0.3, -0.15]], 12); } k.block(B.trim, f, c - 1.45, c + 1.45, 29.9, 30.1, -0.45, -0.15);
      point(B.trim, f, c, 1.45, 31.5, 1.9, 0, 0.3, 0.26); k.slab(B.trim, f, [[c - 0.5, 33.6], [c + 0.5, 33.6], [c, 35.2]], 0, 0.3); d.curb(B.trim, f, c - 1.7, c + 1.7, 26.6, 27.8, -0.05, 0.16); k.row(B.stone, f, c - 1.6, c + 1.6, 0.4, 0.26, 26.8, 27.6, 0.16, 0.24);
      for (const y of [25.9, 34.1]) d.run(B.trim, f, 0, n, [[0, y - 0.25], [0.28, y], [0.3, y + 0.16], [0, y + 0.34]], [0, 0]); for (const u of bays(1.4, n - 1.4, 5)) if (Math.abs(u - c) > 0.6) k.slab(B.trim, f, [[u, 34.6], [u + 0.36, 35], [u + 0.36, 35.8], [u - 0.36, 35.8], [u - 0.36, 35]], 0, 0.2);
      d.curb(B.trim, f, 0, n, 38, 38.2, -0.5, 0.14); d.run(B.trim, f, 0, n, [[0, 35.9], [0.2, 36.05], [0.2, 36.2], [0, 36.3]]); k.pane(B.stone, side(f.plan(n, -0.45), f.plan(0, -0.45)), 0, n, roof, 38, 0);
    }
    k.lid(B.lead, p, roof);
    // Eight-sided turrets at the corners, with battlements. The one at the northeast is taller and ends in a spire.
    for (const [u, v] of p) { const c = [u, v], r = 1.25, pl = arc(c, r, 22.5, 337.5, 7), tall = u > 10 && v > 0; d.prism(B.stone, B.lead, pl, 17, 38.6); for (const y of [25.9, 30.2, 34.1, 36.1]) { const g = grow(pl, 0.16); d.prism(B.trim, B.trim, g, y - 0.12, y + 0.14); d.slopes(B.trim, pl, y - 0.4, g, y - 0.12); } for (const f of around(pl)) { d.curb(B.stone, f, 0.05, f.long - 0.25, 38.6, 39.3, -0.25, 0.04); d.curb(B.trim, f, 0, f.long - 0.2, 39.3, 39.42, -0.3, 0.1); if (f.long > 0.5) k.block(B.trim, f, 0.18, f.long - 0.18, 34.6, 35.7, 0, 0.09); } if (tall) { const q = arc([u - 0.1, v - 0.1], 0.8, 22.5, 337.5, 7); d.prism(B.stone, null, q, 38.4, 40.6); for (const f of around(q)) k.block(B.trim, f, 0.1, 0.2, 38.8, 41.2, 0, 0.12); spire(u - 0.1, v - 0.1, 40.5, 3.6, 0.72); } }
    d.pole(7, -2, roof, 45); }

  // ---------- Tall chimneys with twisted corners ----------
  for (const [u, v, w, l, z] of [[-9, -19.6, 1.3, 2.4, 29.2], [8.4, -18.8, 1.4, 2.6, 30.4], [7.6, 19, 2.6, 1.6, 30], [-7.6, 19, 1.4, 2.2, 27], [-6.6, -12.6, 1.5, 1.5, 28], [-12.4, 4, 1.4, 1.4, 25.5], [-12, -7, 1.4, 1.2, 25.5]]) { d.chimney(u, v, w, l, 20.5, z, { m: B.stone, cap: B.trim, pots: 3 }); for (const g of [-1, 1]) for (const h of [-1, 1]) { k.turned(B.trim, u + (g * w) / 2, v + (h * l) / 2, [[0.24, 21], [0.24, z - 1], [0.32, z - 0.9], [0.32, z], [0.02, z + 0.1]], 8); for (let i = 0; i < 6; i++) k.turned(B.trim, u + (g * w) / 2, v + (h * l) / 2, [[0.24, z - 4.6 + i * 0.6], [0.3, z - 4.45 + i * 0.6], [0.24, z - 4.3 + i * 0.6]], 8); } }
}, {
  zero: ZERO, turn: 7.47, building: "w39811548", id: "supreme-court", name: "Supreme Court", at: [51.500405, -0.128125], notes: "Plan and heights are from the Environment Agency's laser scan. The south and east fronts are estimated from photos. The north and west fronts repeat their windows, and the carvings and figures are simple shapes.",
});
