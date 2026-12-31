// The Main Quad at Stanford: the arcades around the court and Memorial Court, the low halls behind them, the gates, and the taller halls at the front and in the corners.
// Plan, roofs and heights follow the USGS laser scan of 2020 (public domain). Arches, windows, carving and colors are estimated from openly licensed photos on Wikimedia Commons and the Historic American Buildings Survey (CA-2172).
// The west half is described, and the east half mirrors it, as the buildings do. Where the two differ, the scan decides.
// Run with: node --experimental-strip-types site/scripts/art/stanford-quad.mjs
import { box, sides } from "./masonry.mjs";
import { CARVED, CUT, DARK, DOOR, FLOOR, GLASS, OLD, STONE, TILE, TURN, WOOD, campus, curve, face, latlon, put, walkOn } from "./stanford-kit.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
/** The middle of the court's long axis, and its paving: 27.6 m above the sea. */
export const QUAD = [37.427506, -122.170245], ZERO = 27.6;
const FOOT = -2.4, EAVE = 5.6, RISE = 0.5, LAMP = "lamp #ffd9a0";

function quad(part) {
  return (fine) => {
    const c = campus(fine), { k, s, o } = c;
    part({ c, k, s, o, fine, ...pieces(c, fine) });
    k.turn(TURN);
    return k;
  };
}

/** How high the arcades' floor lies over the Quad's zero, and its pieces as [west, east, south, north]. */
const PAVED = 0.1, walked = [];

/** The court's eight round planters as [x, y, radius], from their outlines on OpenStreetMap. Their surrounds stand 18 inches over the paving and double as benches. */
const PLANTERS = [[-68.4, 12.95, 8.25], [-67.73, -18.13, 8.17], [-23.48, 11.86, 8.23], [-23.64, -17.93, 8.28], [21.67, -17.3, 8.15], [21.99, 12.51, 8.71], [66.95, -16.87, 9.0], [66.06, 12.3, 8.37]];
/** How high the paving lies around them, over the Quad's zero. The seat is level, and as wide as a bench. */
const COURT = -0.18, SEAT = COURT + 0.457, WIDE = 0.46;

function pieces(c, fine) {
  const { k, s, o } = c;
  /** The west half as it is, or mirrored for the east. */
  const half = (e) => {
    const m = ([x, y]) => [e < 0 ? x : -x, y], F = (a, b) => (e < 0 ? face(a, b) : face(m(b), m(a))), B = ([x0, x1, y0, y1]) => (e < 0 ? [x0, x1, y0, y1] : [-x1, -x0, y0, y1]);
    return {
      c, e, F, B, u: (v) => (e < 0 ? v : -v),
      low: (b, more) => c.hip(B(b), EAVE, RISE, { mat: OLD, ...more }), hip: (b, ...more) => c.hip(B(b), ...more),
      bend: (at, r, from, to) => (e < 0 ? curve(at, r, from, to) : curve(m(at), r, 180 - to, 180 - from)),
      floor([x0, x1, y0, y1]) { if (!fine) return; const [a, b, p, q] = B([x0, x1, y0, y1]); walked.push([a, b, p, q]); k.s.skin(FLOOR, [-0.5, PAVED].map((y) => box(a, b, p, q).map(([x, n]) => [x, y, -n]))); },
      /** Lanterns that hang under the arches' roof. */
      lamps(from, to, n) { if (!fine) return; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y] = m([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]); s.bar(DARK, [x, 4.25, -y], [x, 5.4, -y], 0.03); k.turned(LAMP, x, y, [[0.1, 3.75], [0.17, 3.95], [0.15, 4.2]], 6); k.turned(DARK, x, y, [[0.2, 4.2], [0.03, 4.36]], 6); } },
      /** A low hall: its walls, with windows two by two and a door. Sides are listed as south, east, north, west. */
      hall(b, open = [1, 1, 1, 1]) {
        const p = B(b);
        for (const [i, f] of sides(box(...p)).entries()) {
          const w = f.long / 2, list = c.spread(-w + 0.8, w - 0.8, 4.3), door = Math.floor(list.length / 2);
          if (!open[i]) { k.pane(STONE, f, -w, w, -0.6, 5.5, 0); continue; }
          c.wall(f, -w, w, -0.6, 5.5, list.flatMap((u, j) => (j === door ? [{ u0: u - 0.75, u1: u + 0.75, y0: 0.1, y1: 3.1, deep: 0.35, side: CUT, fill(_, d) { k.pane(DOOR, f, u - 0.75, u + 0.75, 0.1, 2.4, d); k.pane(GLASS, f, u - 0.75, u + 0.75, 2.4, 3.1, d); k.pane(DARK, f, u - 0.03, u + 0.03, 0.1, 2.4, d + 0.02); } }] : c.lights(f, [u], [[1.05, 1.7], [3, 0.7]], { n: 2, w: 1.05, gap: 0.3 }))));
        }
      },
      /** A tall hall's wall: arches with a walk behind them, and rows of lights above. */
      tall(f, u0, u1, { eave, pitch, span, spring = 2.2, rows, n = 3, w = 1.05, gap = 0.4, end = 0.8, walk = 3.6, arches = true, mat = STONE }) {
        const list = c.spread(u0 + end, u1 - end, pitch), lights = c.lights(f, list, rows, { n, w, gap });
        const split = arches ? min(rows[0][0] - 0.5, spring + min(span, (u1 - u0 - end * 2) / list.length - 0.6) / 2 + 1.2) : 0;
        c.wall(f, u0, u1, split, eave, lights, mat);
        if (fine) { k.mould(CUT, f, u0, u1, [[0, rows[0][0] - 0.32], [0.12, rows[0][0] - 0.27], [0.12, rows[0][0] - 0.08], [0, rows[0][0]]]); k.row(WOOD, f, u0, u1, 0.75, 0.15, eave - 0.2, eave, 0, 0.55); }
        if (!arches) { k.pane(mat, f, u0, u1, FOOT, 0, 0); return; }
        k.pane(mat, f, u0, u1, FOOT, 0.05, 0);
        c.arcade(f, u0, u1, { base: 0.05, top: split, spring, span, ends: [end, end], n: list.length, deep: 0.8, blind: !fine });
        if (!fine) return;
        k.wall(STONE, f, u0, u1, 0.05, split, -walk, c.lights(f, list, [[1, 2.1], [3.3, 0.8]], { n: 3, w: 0.95, gap: 0.3, deep: 0.25 }));
        s.quad(FLOOR, f.at(u0, 0.05, 0), f.at(u1, 0.05, 0), f.at(u1, 0.05, -walk), f.at(u0, 0.05, -walk)); s.quad(WOOD, f.at(u0, split, -walk), f.at(u1, split, -walk), f.at(u1, split, 0), f.at(u0, split, 0));
        for (const u of [u0, u1]) { const q = [f.at(u, 0.05, -0.75), f.at(u, 0.05, -walk), f.at(u, split, -walk), f.at(u, split, -0.75)]; s.quad(STONE, ...(u === u0 ? q : [...q].reverse())); }
      },
      /** The top of a wall whose eaves climb from one end to the other. */
      climb(a, b, y, y0, y1) { const f = F(a, b), w = f.long / 2, [p, q] = e < 0 ? [y0, y1] : [y1, y0]; k.slab(STONE, f, [[-w, y], [w, y], [w, q], [-w, p]], -0.3, 0); },
      /** The rounded corner of a tall hall, with its great arch. */
      corner(f, eave, rows) {
        const w = f.long / 2, r = 2.45, spring = 2.35, N = fine ? 12 : 6, at = (i) => -w + (2 * w * i) / N;
        for (let i = 0; i < N; i++) {
          const [a, b] = [at(i), at(i + 1)], m = (a + b) / 2;
          if (!fine || (i > 1 && i < 5) || (i > 6 && i < 10)) c.wall(f, a, b, 6.1, eave, c.lights(f, [m], rows, { n: 1, w: min(0.85, b - a - 0.15) })); else k.pane(STONE, f, a, b, 6.1, eave, 0);
          if (!fine || b < -r || a > r) k.pane(STONE, f, a, b, FOOT, 6.1, 0);
          else k.pane(STONE, f, a, b, FOOT, 0.05, 0);
          if (fine) { k.mould(CUT, f, a, b, [[0, 6], [0.14, 6.05], [0.14, 6.25], [0, 6.3]]); k.row(WOOD, f, a, b, 0.7, 0.15, eave - 0.2, eave, 0, 0.55); }
        }
        if (!fine) { c.arch(DARK, f, 0, r, spring, 0, 0.12, 6); return; }
        const lo = [...Array(N)].map((_, i) => at(i)).filter((a, i) => !(at(i + 1) < -r || a > r)), [u0, u1] = [lo[0], lo.at(-1) + (2 * w) / N];
        k.wall(STONE, f, u0, u1, 0.05, 6.1, 0, [{ u0: -r, u1: r, y0: 0.05, y1: spring + r, deep: 2.6, arch: true, side: CUT, fill(_, d) { c.arch(DARK, f, 0, r, spring, 0.05, d, 12); k.pane(DOOR, f, -1.6, 1.6, 0.05, 2.8, d + 0.05); k.pane(GLASS, f, -1.5, 1.5, 2.9, 4, d + 0.05); } }]);
        k.hoop(CARVED, f, [0, spring], [[r + 1.05, 0], [r + 1.05, 0.2], [r + 0.6, 0.26], [r + 0.55, 0.12], [r, 0.12], [r, 0]], 24, 0, 0.5);
        for (const u of [-r - 0.55, r + 0.55]) { k.block(CARVED, f, u - 0.6, u + 0.6, spring - 0.32, spring + 0.05, 0, 0.32); for (const t of [-0.3, 0.3]) { const p = f.at(u + t, 0, 0.12); k.turned(CUT, p[0], -p[2], [[0.24, 0.05], [0.19, 0.3], [0.18, spring - 0.32]], 8); } }
        for (let i = 0; i < 7; i++) { const e = 3.4 + i * 0.3, y = 0.05 - i * 0.27; if (y < -1.95) break; k.block(CUT, f, -e, e, y - 0.6, y, 0, 0.9 + i * 0.36); }
      },
      /** A gate with a gable: one great arch and two smaller ones, both ways through. */
      gate(f, deep) {
        const main = 2.8, side = 2.1, S = [[-7.35, side, 2.15], [0, main, 2.4], [7.35, side, 2.15]], W = 10.4;
        for (const g of [f, { ...f, at: (u, y, d = 0) => f.at(-u, y, -deep - d) }]) {
          if (!fine) { k.pane(STONE, g, -W, W, -0.5, 5.5, 0); for (const [u, r, y] of S) c.arch(DARK, g, u, r, y, 0, 0.04, 6); k.slab(STONE, g, [[-W, 5.5], [W, 5.5], [0, 10.55]], -0.4, 0); continue; }
          k.wall(STONE, g, -W, W, 0, 5.5, 0, S.map(([u, r, y]) => ({ u0: u - r, u1: u + r, y0: 0, y1: y + r, deep: 0.9, arch: true, open: true, side: CUT })));
          k.wall(STONE, { ...g, at: (u, y, d) => g.at(-u, y, -0.9 - d) }, -W, W, 0, 5.5, 0, S.map(([u, r, y]) => ({ u0: -u - r, u1: -u + r, y0: 0, y1: y + r, deep: 0.01, arch: true, open: true, side: CUT })));
          k.slab(STONE, g, [[-W, 5.5], [W, 5.5], [0, 10.55]], -0.6, 0);
          for (const [u, r, y] of S) {
            const wide = r > 2.5 ? 0.95 : 0.75;
            k.hoop(CARVED, g, [u, y], [[r + wide, 0], [r + wide, 0.16], [r + wide - 0.12, 0.2], [r + 0.12, 0.14], [r, 0]], 28, 0, 0.5);
            const n = r > 2.5 ? 20 : 15; for (let j = 0; j < n; j++) { const a = ((j + 0.5) / n) * PI, q = r + wide / 2; k.hoop(CUT, g, [u + q * cos(a), y + q * sin(a)], [[0.24, 0.17], [0.17, 0.24], [0.06, 0.18]], 6); }
          }
          // Fluted piers with a column at each side, on carved capitals.
          for (const e of [-1, 1]) { const m = e * 4.02; k.block(CARVED, g, m - 1.28, m + 1.28, 1.95, 2.42, -0.95, 0.16); k.block(CUT, g, m - 0.62, m + 0.62, 0, 1.95, -0.9, 0.08); for (let i = -3; i <= 3; i++) k.pane(STONE, g, m + i * 0.17 - 0.03, m + i * 0.17 + 0.03, 0.25, 1.85, 0.09); for (const t of [-0.92, 0.92]) for (const d of [-0.12, -0.75]) { const p = g.at(m + t, 0, d); k.turned(CUT, p[0], -p[2], [[0.26, 0], [0.26, 0.15], [0.19, 0.25], [0.18, 1.75], [0.27, 1.96]], 8); } k.block(CARVED, g, min(e * 9.45, e * 10.4), max(e * 9.45, e * 10.4), 1.9, 2.17, -0.95, 0.12); }
          // Three slits and two round mosaics.
          for (const u of [-1.35, 0, 1.35]) { const y = u ? 6.95 : 7.05, h = u ? 1.3 : 1.65; k.pane(DARK, g, u - 0.16, u + 0.16, y, y + h, 0.02); k.hoop(CUT, g, [u, y + h], [[0.3, 0.05], [0.16, 0.05]], 8, 0, 0.5); }
          for (const u of [-4.15, 4.15]) { o.disc("paint #a9a48c", g, [u, 5.75], 0.66, 0.03, 20); k.hoop(CARVED, g, [u, 5.75], [[0.84, 0], [0.84, 0.09], [0.66, 0.09], [0.66, 0.03]], 20); k.hoop("paint #a0584a", g, [u, 5.75], [[0.62, 0.045], [0.53, 0.045]], 20); for (let j = 0; j < 8; j++) { const a = (j / 8) * 2 * PI; o.disc("paint #5f7f78", g, [u + 0.33 * cos(a), 5.75 + 0.33 * sin(a)], 0.12, 0.05, 6); } o.disc("paint #c9a45a", g, [u, 5.75], 0.13, 0.055, 8); }
        }
      },
      /** The small gable in the long outer arcade. */
      porch(y) {
        const roofs = o.ridge.bind(o);
        for (const [f] of [[F([-141.1, y + 3.1], [-141.1, y - 3.1])], [F([-134.2, y - 3.1], [-134.2, y + 3.1])]]) {
          c.arcade(f, -3.1, 3.1, { n: 1, span: 4.5, spring: 2.2, ends: [0.55, 0.55], top: 5.5 });
          k.slab(STONE, f, [[-3.1, 5.5], [3.1, 5.5], [0, 8.05]], -0.5, 0);
        }
        const [a, b] = e < 0 ? [-141.8, -133.5] : [133.5, 141.8];
        roofs("u", a, b, [[y - 3.5, 5.4], [y, 8.35], [y + 3.5, 5.4]], { mat: OLD, thick: 0.2 });
      },
      /** The stone tower over a side entrance. */
      tower() {
        const b = B([-95.7, -88.7, -9.7, 4.1]), top = 14.4;
        for (const f of sides(box(...b))) {
          const w = f.long / 2, wide = f.long > 10;
          if (wide && fine) {
            k.wall(STONE, f, -w, w, 0, 10.6, 0, [{ u0: -2.9, u1: 2.9, y0: 0, y1: 6.7, deep: 1.1, arch: true, open: true, side: CUT }]);
            k.wall(STONE, { ...f, at: (u, y, d) => f.at(-u, y, -1.1 - d) }, -w + 0.9, w - 0.9, 0, 9, 0, [{ u0: -2.9, u1: 2.9, y0: 0, y1: 6.7, deep: 0.01, arch: true, open: true, side: CUT }]);
            k.hoop(CARVED, f, [0, 3.8], [[3.95, 0], [3.95, 0.16], [2.95, 0.16], [2.9, 0]], 28, 0, 0.5);
            for (const u of [-3.4, 3.4]) k.block(CARVED, f, u - 0.6, u + 0.6, 3.4, 3.8, -1.1, 0.2);
          } else k.pane(STONE, f, -w, w, 0, 10.6, 0);
          if (wide && !fine) c.arch(DARK, f, 0, 2.9, 3.8, 0, 0.05, 6);
          // A row of slender blind arches under the eaves, and a clock over the entrance.
          const row = c.spread(-w + 0.7, w - 0.7, 0.98).filter((u) => !wide || abs(u) > 1.5);
          if (fine) { k.wall(STONE, f, -w, w, 10.6, top - 0.1, 0, row.map((u) => ({ u0: u - 0.27, u1: u + 0.27, y0: 11.1, y1: 13.4, deep: 0.3, arch: true, side: CUT, fill(_, d) { c.arch(DARK, f, u, 0.27, 13.13, 11.1, d, 6); } }))); k.mould(CUT, f, -w, w, [[0, 10.45], [0.14, 10.55], [0.14, 10.75], [0, 10.8]]); k.row(WOOD, f, -w, w, 0.8, 0.16, top - 0.32, top - 0.1, 0, 0.6); }
          else { k.pane(STONE, f, -w, w, 10.6, top - 0.1, 0); k.pane(DARK, f, -w + 0.7, w - 0.7, 11.3, 13.2, 0.03); }
          if (wide) { k.hoop(CARVED, f, [0, 12.3], [[1.3, 0], [1.3, 0.14], [1.02, 0.14], [1, 0.05]], fine ? 28 : 10); o.disc("paint #e9e2cf", f, [0, 12.3], 1.02, 0.06, fine ? 28 : 10); if (fine) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; s.bar(DARK, f.at(0.8 * cos(a), 12.3 + 0.8 * sin(a), 0.08), f.at(0.95 * cos(a), 12.3 + 0.95 * sin(a), 0.08), 0.06); } s.bar(DARK, f.at(0, 12.3, 0.1), f.at(0.42, 12.62, 0.1), 0.07); s.bar(DARK, f.at(0, 12.3, 0.1), f.at(-0.2, 13.08, 0.1), 0.05); } }
        }
        c.hip([b[0] - 0.75, b[1] + 0.75, b[2] - 0.7, b[3] + 0.7], top, 0.6, { mat: TILE });
        if (fine) k.lid(WOOD, box(...b), 9, true);
      },
    };
  };
  return { half };
}

/** The court with its arcades, the low halls around it, both towers and the gate to Memorial Court. */
const court = quad(({ half, fine, k, o, s }) => {
  half(-1).gate(face([-10.4, 34.1], [10.4, 34.1]), 7.7);
  o.ridge("v", 33.7, 42.2, [[-10.9, 5.5], [0, 10.85], [10.9, 5.5]], { mat: OLD, thick: 0.22 });
  for (const [x, y, r] of PLANTERS) {
    const n = fine ? 48 : 16;
    if (!fine) { k.turned(CARVED, x, y, [[r, FOOT / 2], [r, SEAT], [r - WIDE, SEAT]], n); k.turned("planting #5d6b45", x, y, [[r - WIDE, SEAT]], n); continue; }
    // A wall set back a little under a seat with a soft edge, and the ground cover just below it.
    k.turned(CUT, x, y, [[r - 0.05, FOOT / 2], [r - 0.05, SEAT - 0.1]], n);
    s.skin(CARVED, [[r - 0.05, SEAT - 0.1], [r, SEAT - 0.08], [r, SEAT - 0.02], [r - 0.02, SEAT], [r - WIDE, SEAT], [r - WIDE, SEAT - 0.12]].map(([q, h]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [x + q * cos(a), h, -(y + q * sin(a))]; })), { cap: false });
    k.turned("planting #5d6b45", x, y, [[r - WIDE, SEAT - 0.1], [r - WIDE, SEAT - 0.05]], n);
  }
  for (const e of [-1, 1]) {
    const h = half(e), { F, low, hall, floor, lamps } = h, arc = (a, b, more) => { const f = F(a, b); h.c.arcade(f, -f.long / 2, f.long / 2, more); };
    // Around the court.
    arc([-88.9, 34.5], [-10.4, 34.5]); arc([-88.9, 5.5], [-88.9, 34.5]); arc([-88.9, -39.9], [-88.9, -10.7]); arc([-10.3, -39.9], [-88.9, -39.9]);
    // Behind the arcades, where a passage leads out between two halls.
    arc([-10.4, 41.3], [-20.2, 41.3]); arc([-60, 41.3], [-68, 41.3]); arc([-90, 41.3], [-134.2, 41.3]);
    arc([-68, -46.6], [-60, -46.6]); arc([-25, -46.6], [-11.7, -46.6]); arc([-134.2, -46.6], [-90, -46.6]);
    // The outer walks of the wings, and both sides of the entrances.
    arc([-141.1, 41.3], [-141.1, 5.5]); arc([-141.1, -10.7], [-141.1, -46.6]); arc([-141.1, 5.5], [-95.7, 5.5]); arc([-95.7, -10.7], [-141.1, -10.7]);
    // The small gardens inside the wings.
    arc([-110.7, 13], [-119.2, 13]); arc([-119.2, 33.8], [-110.7, 33.8]); arc([-110.7, -39.2], [-119.2, -39.2]); arc([-119.2, -18.2], [-110.7, -18.2]);
    for (const b of [[-136.6, -119.2, 10, 36.6], [-110.7, -93.4, 10, 36.6], [-136.6, -119.2, -41.8, -15.2], [-110.7, -93.4, -41.8, -15.2], [-90, -68, 39.4, 56.7], [-60, -20.2, 39.4, 56.7], [-90, -68, -61.8, -44.8], [-60, -25, -61.8, -44.8]]) hall(b);
    // Roofs. Where two meet, the higher one wins, as on the real roof.
    for (const b of [[-141.8, -9, 33.8, 42], [-141.8, -10.8, -47.3, -39.2], [-90.7, -67.3, 33.8, 57.3], [-60.7, -19.5, 33.8, 57.3], [-90.7, -67.3, -62.5, -39.2], [-60.6, -24.4, -62.5, -39.2]]) low(b);
    for (const [y0, y1] of [[4.8, 42], [-47.3, -10]]) for (const b of [[-141.8, -118.5, y0, y1], [-111.4, -88.2, y0, y1], [-141.8, -88.2, y0, y0 + 8.2], [-141.8, -88.2, y1 - 8.2, y1]]) low(b);
    for (const b of [[-141, -10.4, 34.6, 41.2], [-141, -88.9, 5.6, 12.9], [-141, -88.9, -18.2, -10.8], [-141, -11, -46.5, -40], [-141, -136.6, 5.6, 41], [-141, -136.6, -46.5, -10.8], [-93.4, -89, 5.6, 41], [-93.4, -89, -46.5, -10.8]]) floor(b);
    lamps([-88, 37.2], [-11, 37.2], 9); lamps([-91.2, 6], [-91.2, 34], 4); lamps([-91.2, -40], [-91.2, -11], 4); lamps([-88, -42.4], [-12, -42.4], 9); lamps([-138.9, 6], [-138.9, 41], 4); lamps([-138.9, -46], [-138.9, -11], 4); lamps([-136, 7.8], [-94, 7.8], 5); lamps([-136, -13], [-94, -13], 5);
    h.tower();
  }
});

const LOW = [[6.75, 1.5], [8.55, 0.7]], HIGH = [[7.55, 1.9], [9.85, 0.65], [10.9, 0.65]];
/** The tall halls along the front on one side, with Memorial Court's arcade. */
const north = (e) => quad(({ half, c, k, s, o, fine }) => {
  const h = half(e), { F, hip, low, tall, floor, lamps, u } = h, arc = (a, b, more) => { const f = F(a, b); c.arcade(f, -f.long / 2, f.long / 2, more); }, up = (a, b, more) => { const f = F(a, b); tall(f, -f.long / 2, f.long / 2, more); }, wing = { eave: 10.75, pitch: 5.15, span: 3.7, rows: LOW, n: 3, w: 0.95, gap: 0.35 }, plain = { ...wing, arches: false, n: 2, pitch: 4.4 };
  // Memorial Court.
  arc([-20.2, 42], [-20.2, 116.2]); arc([-27.3, 80.6], [-27.3, 56.7]); arc([-13.6, 123.3], [-24.8, 123.3]); arc([-20.2, 116.2], [-13.6, 116.2]);
  low([-28, -19.5, 40, 124]); low([-24.5, -13, 115.5, 124]); floor([-27.2, -20.3, 41.3, 123]); lamps([-23.7, 44], [-23.7, 114], 8);
  // The square lodge at the head of the steps.
  const lodge = h.B([-13.6, -6, 114.5, 124.6]);
  for (const f of sides(box(...lodge))) c.wall(f, -f.long / 2, f.long / 2, FOOT, 7.85, f.long < 8 ? [] : c.lights(f, [0], [[3.4, 1.8]], { n: 1, w: 0.7 }));
  c.hip([lodge[0] - 0.7, lodge[1] + 0.7, lodge[2] - 0.7, lodge[3] + 0.7], 8, 0.42, { mat: TILE });
  // The long outer arcade with its small gable.
  arc([-141.1, 51.9], [-141.1, 41.3]); arc([-134.2, 41.3], [-134.2, 51.9]); arc([-141.1, 74.6], [-141.1, 58.1]); arc([-134.2, 58.1], [-134.2, 69.7]); arc([-134.2, 69.7], [-121, 69.7]);
  h.porch(55); low([-141.8, -133.5, 38, 79]); low([-141.8, -120.4, 69, 80]); floor([-141, -134.3, 41.3, 74.6]); lamps([-137.6, 44], [-137.6, 72], 4);
  // The corner hall.
  up([-141.1, 115.6], [-141.1, 74.6], wing); up([-107, 123.6], [-133.1, 123.6], wing);
  h.corner(h.bend([-133.1, 115.6], 8, 90, 180), 10.75, LOW);
  up([-141.1, 74.6], [-120.9, 74.6], plain); up([-120.9, 74.6], [-120.9, 98.6], { ...plain, eave: 13.2 }); up([-120.9, 98.6], [-107, 98.6], { ...plain, eave: 12.3 });
  h.climb([-141.1, 74.6], [-120.9, 74.6], 10.7, 11.1, 12.75); h.climb([-120.9, 98.6], [-107, 98.6], 12.2, 13.4, 12.5);
  {
    const p = ([x, y]) => (e < 0 ? [x, y] : [-x, y]), A = [-128.5, 86.4], C = [-128.5, 110.3], D = [-106.8, 110.3], T = 15.95, N = fine ? 10 : 4;
    const list = [[[-141.8, 74], 10.9, A, T], [[-120.3, 74], 12.6, A, T], [[-120.3, 98], 13.3, C, T], [[-106.8, 98], 12.4, D, T], [[-106.8, 124.3], 10.9, D, T], ...Array.from({ length: N + 1 }, (_, i) => { const a = (90 + (90 * i) / N) * (PI / 180); return [[-133.1 + 8.7 * cos(a), 115.6 + 8.7 * sin(a)], 10.9, C, T]; })].map(([a, y, b, t]) => [p(a), y, p(b), t]);
    c.tent(e < 0 ? list : list.reverse());
    const [x, y] = p([-121.8, 78.6]); k.turned(STONE, x, y, [[3.9, FOOT], [3.9, 13.3]], fine ? 20 : 10); k.turned(TILE, x, y, [[4.5, 13.25], [4.5, 13.4], [0.05, 14.9]], fine ? 24 : 10);
  }
  // The tall middle hall, with five great arches.
  up([-56.7, 124.4], [-107.1, 124.4], { eave: 14.45, pitch: 8.2, span: 6.3, spring: 2.05, rows: HIGH, n: 4, w: 1.25, gap: 0.5, end: 4.6, walk: 4.5 });
  up([-107.1, 97.3], [-56.7, 97.3], { eave: 14.45, pitch: 5, rows: HIGH, n: 3, w: 1, gap: 0.4, arches: false });
  for (const f of [F([-107.1, 124.4], [-107.1, 97.3]), F([-56.7, 97.3], [-56.7, 124.4])]) k.pane(STONE, f, -f.long / 2, f.long / 2, 8, 14.45, 0);
  hip([-107.8, -56, 96.6, 125.1], 14.6, 0.44);
  if (fine) {
    // Two statues on carved brackets, white figures without any likeness.
    if (e < 0) { const f = F([-56.7, 124.4], [-107.1, 124.4]); for (const u of [-4.1, 4.1]) { k.block(CARVED, f, u - 0.3, u + 0.3, 4.1, 7.1, 0, 0.35); k.block(CARVED, f, u - 0.55, u + 0.55, 7.1, 7.4, 0, 0.75); const p = f.at(u, 0, 0.4); o.figure("paint #ece9e0", p[0], -p[2], 7.4, 2.2); } }
  }
  // The wing behind it.
  if (e < 0) {
    up([-94, 74.2], [-69.6, 74.2], { ...plain, eave: 12.35 }); up([-94, 97.3], [-94, 74.2], { ...plain, eave: 12.35 }); up([-69.6, 74.2], [-69.6, 97.3], { ...plain, eave: 12.35 });
    hip([-94.7, -68.9, 73.5, 100], 12.5, 0.45, { top: 15.6 }); hip([-85.4, -78.4, 93.6, 112], 16.6, 0.2, { top: 17.1 });
    for (const f of sides(box(-85, -78.8, 94, 105))) k.pane(STONE, f, -f.long / 2, f.long / 2, 14, 16.5, 0);
  } else {
    up([-93, 74.8], [-71, 74.8], { ...plain, eave: 8.9, rows: [[1.2, 2], [5.2, 2]] }); up([-93, 97.3], [-93, 74.8], { ...plain, eave: 8.9, rows: [[1.2, 2], [5.2, 2]] }); up([-71, 74.8], [-71, 97.3], { ...plain, eave: 8.9, rows: [[1.2, 2], [5.2, 2]] });
    hip([-93.7, -70.3, 74.1, 104], 9, 0.55, { top: 12.1 });
    // Two round stairs and the raised gable between them.
    for (const x of [70.4, 93.6]) { k.turned(STONE, x, 96.4, [[3.6, FOOT], [3.6, 13.1]], fine ? 20 : 8); k.turned(TILE, x, 96.4, [[4.2, 13], [4.2, 13.15], [0.05, 15.6]], fine ? 24 : 8); }
    c.hip([78, 86.4, 95.6, 113], 17.9, 0.55, { top: 20.2 }); for (const f of sides(box(78.6, 85.8, 96.4, 112))) c.wall(f, -f.long / 2, f.long / 2, 14, 17.8, f.long < 8 ? c.lights(f, [0], [[15.6, 1.6]], { n: 4, w: 1, gap: 0.3 }) : []);
    for (const x of [69.6, 94]) { k.turned(STONE, x, 104, [[1.9, 15], [1.9, 18.2]], 10); k.turned(TILE, x, 104, [[2.3, 18.1], [2.3, 18.25], [0.05, 19.4]], fine ? 16 : 8); }
  }
  // The hall beside Memorial Court.
  up([-24.9, 123.6], [-56.7, 123.6], wing); { const f = F([-24.9, 97], [-24.9, 123.6]); k.pane(STONE, f, -f.long / 2, f.long / 2, FOOT, 10.75, 0); }
  hip([-60, -24.2, 96.4, 124.3], 10.9, 0.43);
  up([-54, 81.2], [-30, 81.2], { ...plain, eave: 12.15 }); up([-54, 97.3], [-54, 81.2], { ...plain, eave: 12.15 }); up([-30, 81.2], [-30, 97.3], { ...plain, eave: 12.15 });
  hip([-54.7, -29.3, 80.5, 112], 12.3, 0.45, { top: 16.1 });
  if (e > 0) {
    // The glass lantern over the stairs.
    const ring = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 + 22.5) * PI) / 180; return [42 + r * cos(a), y, -(101.5 + r * sin(a))]; });
    s.skin("copper #9a5a44", [ring(3.9, 15.8), ring(3.9, 17.6), ring(4.2, 17.6), ring(4.2, 17.8)], { cap: false }); s.skin("glass #6f7f84", [ring(4.1, 17.75), ring(0.7, 19.5)]); k.turned("metal #54585a", 42, 101.5, [[0.8, 19.4], [0.8, 19.8], [0.1, 20.1]], 8);
    if (fine) for (let i = 0; i < 8; i++) s.bar("metal #54585a", ring(4.1, 17.8)[i], ring(0.7, 19.55)[i], 0.1);
  }
});

/** The corner halls and low pavilions at the back. */
const south = quad(({ half, c, k, fine }) => {
  for (const e of [-1, 1]) {
    const h = half(e), { F, hip, low, tall, floor, lamps } = h, arc = (a, b, more) => { const f = F(a, b); c.arcade(f, -f.long / 2, f.long / 2, more); }, up = (a, b, more) => { const f = F(a, b); tall(f, -f.long / 2, f.long / 2, more); }, wing = { eave: 10.75, pitch: 5.15, span: 3.7, rows: LOW, n: 3, w: 0.95, gap: 0.35 }, plain = { ...wing, arches: false, n: 2, pitch: 4.4 };
    arc([-141.1, -46.6], [-141.1, -53.9]); arc([-134.2, -53.9], [-134.2, -46.6]); arc([-141.1, -60.1], [-141.1, -71.8]); arc([-134.2, -66.2], [-134.2, -60.1]); arc([-121, -66.2], [-134.2, -66.2]);
    h.porch(-57); low([-141.8, -133.5, -76, -43]); low([-141.8, -120.4, -77, -65.6]); floor([-141, -134.3, -71.8, -46.6]); lamps([-137.6, -70], [-137.6, -48], 3);
    up([-141.1, -71.8], [-141.1, -112.3], wing); up([-133.1, -120.3], [-102.8, -120.3], wing);
    h.corner(h.bend([-133.1, -112.3], 8, 180, 270), 10.75, LOW);
    up([-120.9, -71.8], [-141.1, -71.8], plain); up([-120.9, -94.3], [-120.9, -71.8], { ...plain, eave: 13.2 }); up([-102.8, -94.3], [-120.9, -94.3], { ...plain, eave: 11.6 }); up([-102.8, -120.3], [-102.8, -94.3], plain);
    h.climb([-120.9, -71.8], [-141.1, -71.8], 10.7, 12.75, 11.1); h.climb([-102.8, -94.3], [-120.9, -94.3], 11.5, 11.5, 13.15);
    const p = ([x, y]) => (e < 0 ? [x, y] : [-x, y]), A = [-128.5, -83.5], C = [-128.5, -107.3], D = [-113.5, -107.3], T = 16.2, N = fine ? 10 : 4;
    const list = [[[-120.3, -71.2], 12.6, A, T], [[-141.8, -71.2], 10.9, A, T], ...Array.from({ length: N + 1 }, (_, i) => { const a = (180 + (90 * i) / N) * (PI / 180); return [[-133.1 + 8.7 * cos(a), -112.3 + 8.7 * sin(a)], 10.9, C, T]; }), [[-102.1, -121], 10.9, D, T], [[-102.1, -93.7], 11.3, D, T], [[-120.3, -93.7], 13, C, T]].map(([a, y, b, t]) => [p(a), y, p(b), t]);
    c.tent(e < 0 ? list : list.reverse());
    const [x, y] = p([-121.6, -75.4]); k.turned(STONE, x, y, [[3.6, FOOT], [3.6, 13.3]], fine ? 20 : 10); k.turned(TILE, x, y, [[4.2, 13.25], [4.2, 13.4], [0.05, 14.9]], fine ? 24 : 10);
    // The low pavilion, and the arcade that joins it.
    arc([-102.8, -120.3], [-68.2, -120.3], { base: -0.3 }); arc([-90.4, -113.2], [-102.8, -113.2]); arc([-68.2, -120.3], [-68.2, -97.7]);
    h.hall([-90.4, -71.8, -116.6, -97.7]); low([-102.8, -67.5, -121, -112.5]); low([-91, -67.5, -121, -97]); floor([-102.8, -68.3, -120.2, -113.3]);
  }
});

const parts = { court, "north-west": north(-1), "north-east": north(1), south };

/** What stops people: only the rooms, so that they can walk the arcades and the gates. Each belongs to the hall that a tap on it opens, by its id on OpenStreetMap. Corners are for the west half, and `e` mirrors them. */
const ring = ([x0, x1, y0, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], round8 = (x, y, r) => Array.from({ length: 8 }, (_, i) => [x + r * cos((i / 4 + 0.125) * PI), y + r * sin((i / 4 + 0.125) * PI)]), bow = (x, y, from) => Array.from({ length: 6 }, (_, i) => { const a = ((from + i * 18) * PI) / 180; return [x + 8 * cos(a), y + 8 * sin(a)]; });
const rooms = (building, e, ...list) => list.map((q) => ({ building, outline: (Array.isArray(q[0]) ? q : ring(q)).map(([x, y]) => latlon(QUAD, [e < 0 ? x : -x, y])) })).map((h) => (e < 0 ? h : { ...h, outline: h.outline.reverse() }));
const QUADS = "r35820", WINGS = [[-136.6, -119.2, 10, 36.6], [-110.7, -93.4, 10, 36.6], [-136.6, -119.2, -41.8, -15.2], [-110.7, -93.4, -41.8, -15.2]], FRONT = [[-90, -68, 39.4, 56.7], [-60, -20.2, 39.4, 56.7], [-90, -68, -61.8, -44.8], [-60, -25, -61.8, -44.8]], PIERS = [[-95.7, -88.7, -9.7, -5.7], [-95.7, -88.7, 0.1, 4.1], ...[[-5.25, -2.8], [-10.4, -9.45]].flatMap((x) => [[...x, 34.1, 35], [...x, 40.9, 41.8]])];
const corner = [[-120.9, 74.6], [-120.9, 98.6], [-107.1, 98.6], [-107.1, 119.9], [-133.1, 119.9], ...bow(-133.1, 115.6, 90), [-137.4, 115.6], [-137.4, 74.6]], back = [[-120.9, -71.8], [-137.4, -71.8], [-137.4, -112.3], ...bow(-133.1, -112.3, 180), [-133.1, -116.6], [-102.8, -116.6], [-102.8, -94.3], [-120.9, -94.3]];
const front = (e, near, middle, far) => [
  ...rooms(middle, e, [-107.1, -56.7, 97.3, 119.9], e < 0 ? [-94, -69.6, 74.2, 97.3] : [-93, -71, 74.8, 97.3]),
  ...rooms(near, e, [-56.7, -24.9, 97.3, 120], [-54, -30, 81.2, 97.3], [-13.6, -6, 114.5, 124.6]),
  ...rooms(far, e, corner, round8(-121.8, 78.6, 3.9)),
];
const [JACKS, JORDAN, SLOAN, BRAUN, , PIGOTT, HISTORY, WALLENBERG, MCCLATCHY] = Array.from({ length: 9 }, (_, i) => `w${836474099 + i}`);
const NOTES = "Plan, roofs and heights follow the USGS laser scan of 2020. Arches, windows, carving and colors are estimated from openly licensed photos on Wikimedia Commons and the Historic American Buildings Survey (CA-2172).";
const MODELS = {
  court: { name: "Main Quad", building: QUADS, houses: [-1, 1].flatMap((e) => rooms(QUADS, e, ...WINGS, ...FRONT, ...PIERS)) },
  "north-west": { name: "Jordan Hall", building: JORDAN, replaces: [JACKS, SLOAN], houses: front(-1, JACKS, JORDAN, SLOAN), facts: { [JORDAN]: "Jordan Hall", [JACKS]: "Margaret Jacks Hall", [SLOAN]: "Sloan Hall" } },
  "north-east": { name: "Wallenberg Hall", building: WALLENBERG, replaces: [MCCLATCHY, HISTORY], houses: front(1, MCCLATCHY, WALLENBERG, HISTORY), facts: { [WALLENBERG]: "Wallenberg Hall", [MCCLATCHY]: "McClatchy Hall", [HISTORY]: "History Corner" } },
  south: { name: "Braun Hall", building: BRAUN, replaces: [PIGOTT], houses: [...rooms(BRAUN, -1, back, round8(-121.6, -75.4, 3.6), [-90.4, -71.8, -116.6, -97.7]), ...rooms(PIGOTT, 1, back, round8(-121.6, -75.4, 3.6), [-90.4, -71.8, -116.6, -97.7])], facts: { [BRAUN]: "Braun Hall", [PIGOTT]: "Pigott Hall" } },
};
for (const [name, draw] of Object.entries(parts)) await put(`main-quad-${name}`, QUAD, ZERO, draw, { notes: NOTES, ...MODELS[name] });
// The arcades' floor and the church's two steps lie a little over the map's ground, so people would sink into them. `floors` in scene.json holds them up.
// The viewer holds people up 0.8 m past a strip's sides, and in a half circle past its ends, so each strip is that much smaller. The steps reach back into the church's wall.
const STEPS = [[-9.3, 10.1, -43.5, -39.1, 27.7], [-9.7, 10.5, -43.5, -38.7, 27.55]];
const strips = [...walked.map((b) => [...b, ZERO + PAVED]), ...STEPS].map(([a, b, p, q, height]) => { const long = b - a > q - p, wide = long ? q - p : b - a, mid = long ? (p + q) / 2 : (a + b) / 2, end = wide / 4; return { width: wide - 1.6, height, ends: (long ? [[a + end, mid], [b - end, mid]] : [[mid, p + end], [mid, q - end]]).map((v) => latlon(QUAD, v)) }; });
// A strip without length is a circle, so people can step onto the planters' seats.
for (const [x, y, r] of PLANTERS) { const at = latlon(QUAD, [x, y]); strips.push({ width: 2 * (r - 0.8), height: ZERO + SEAT, ends: [at, at] }); }
walkOn(strips);
