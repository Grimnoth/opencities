// Draws the Old War Office on Whitehall: rough stone below, giant columns above, and a domed turret on each corner.
//   node site/scripts/art/london-old-war-office.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, box, grow, landmark, moved, side } from "./london-kit.mjs";

const ZERO = 2.4, STREET = 4; // The map's ground at the middle, and the street.
const B = { ...M, stone: "stone #d5cfc1", trim: "stone #dfdacd", block: "ashlar #c8c1b1", slate: "slate #666b70" };
const LOW = STREET - 2, MID = 13.6, ORDER = 14.2, CAP = 23.6, LEDGE = 25.6, ATTIC = 30.6;
// The four round corners: [u, v, radius, first angle, last angle].
const CORNERS = [[20, -40, 6, -90, -30.2], [67.7, 42, 6, -30.2, 97.9], [-67, 23.9, 5.5, 97.9, 180], [-67, -40.5, 5.5, 180, 270]];
const round = CORNERS.map(([u, v, r, a, b]) => arc([u, v], r, a, b, Math.round((b - a) / 15)));

await landmark((d) => {
  const { k } = d;
  /** The ledges that every wall shares. */
  const ledges = (f, e = [0, 0], from = 0) => {
    d.band(f, 0, f.long, MID - 0.5, MID, 0.45, B.trim, e, from); d.band(f, 0, f.long, STREET + 0.2, STREET + 1, 0.2, B.trim, e, from);
    k.pane(B.stone, f, 0, f.long, CAP, LEDGE - 0.6, from + 0.05); d.cornice(f, 0, f.long, LEDGE, { from, out: 0.95, h: 1, m: B.trim, teeth: 0.62, ends: e });
  };
  const base = (f, at, from = 0, w = 1.35) => {
    const holes = at.flatMap((u) => [d.hole(f, u, w, 5.5, 8.6, { rows: 4 }), d.hole(f, u, w, 10.2, 12.6, { rows: 3 })]);
    k.wall(B.stone, f, 0, f.long, LOW, MID, from, holes); d.courses(B.block, f, 0, f.long, STREET + 1, MID - 0.5, { pitch: 0.58, from, holes }); d.band(f, 0, f.long, 9.2, 9.5, 0.25, B.trim, [0, 0], from);
  };
  const upper = (at, hood) => [{ y: [15.2, 18.7], w: 1.45, at, cols: 3, rows: 5, m: B.trim, hood }, { y: [20.4, 22.6], w: 1.35, at, rows: 3, m: B.trim }];
  /** The bay at the end of a front: a three-part window between piers, under a curved pediment. */
  const bay = (f) => {
    const m = f.long / 2, g = moved(f, 0.9), holes = [d.hole(g, m, 2.2, 15.4, 19.6, { cols: 4, rows: 5 }), ...[-1, 1].map((e) => d.hole(g, m + e * 2.05, 0.95, 15.4, 19.6, { cols: 2, rows: 5 })), d.hole(g, m, 2.6, 20.6, 22.3, { arch: true, rise: 1.2, cols: 4, rows: 1 })];
    base(g, [m - 2.05, m, m + 2.05], 0, 1.2); k.wall(B.stone, g, 0, f.long, MID, CAP, 0, holes); ledges(g);
    for (const e of [-1, 1]) { d.pilaster(g, m + e * (m - 0.95), 1.15, ORDER, CAP, { cap: "ionic", m: B.stone, trim: B.trim, out: 0.35 }); d.column(g, m + e * 1.32, 0.12, ORDER, 19.9, 0.24, { cap: "ionic", m: B.stone, trim: B.trim, n: 10 }); }
    k.block(B.trim, g, m - 2.7, m + 2.7, 19.9, 20.4, 0, 0.35); k.hoop(B.trim, g, [m, 20.5], [[2.75, 0], [2.75, 0.25], [2.2, 0.25], [2.2, 0]], 14, 0, 0.5); d.balustrade(moved(g, 0.3), m - 2.7, m + 2.7, MID, 14.9, { every: 9, d0: -0.3 });
    for (const w of [side(f.plan(0), g.plan(0)), side(g.plan(f.long), f.plan(f.long))]) k.pane(B.stone, w, 0, w.long, LOW, LEDGE, 0);
    d.pediment(g, m, m - 0.4, LEDGE, 2, -1, 0.1, { curved: true, m: B.stone, trim: B.trim, thick: 0.45, out: 0.85, teeth: 0.6 });
    k.block(B.stone, g, m - 3.6, m + 3.6, LEDGE, 31.6, -2.6, -0.7); d.cornice(moved(g, -0.7), m - 3.6, m + 3.6, 31.8, { out: 0.4, h: 0.5, m: B.trim }); k.lid(B.trim, [g.plan(m - 3.6, -2.6), g.plan(m - 3.6, -0.7), g.plan(m + 3.6, -0.7), g.plan(m + 3.6, -2.6)], 31.8);
    for (const e of [-1, 1]) { const [x, , z] = g.at(m + e * 1.3, 0, -0.2); d.figure(x, -z, 27.4, 2.6, B.trim); k.block(B.trim, g, m + e * 3.2 - 0.55, m + e * 3.2 + 0.55, LEDGE, 30.4, -0.8, -0.2); }
    k.hoop(B.trim, g, [m, 29.6], [[0.75, -0.7], [0.75, -0.35], [0.01, -0.2]], 14);
  };
  /** A whole front: a bay at each end, and a row of giant columns or flat piers between them. */
  const front = (a, b, columns, porch) => {
    const f = side(a, b), w = 8.6, piece = (s, t) => side(f.plan(s), f.plan(t));
    bay(piece(0, w)); bay(piece(f.long - w, f.long));
    const g = piece(w, f.long - w), n = Math.round(g.long / 4.15), at = bays(0, g.long, n), step = g.long / n;
    base(g, at); const deep = columns ? -1.5 : 0;
    d.front(moved(g, deep), 0, g.long, MID, CAP, upper(at, "tri"), { m: B.stone }); if (columns) { k.lid(B.trim, [g.plan(0, deep), g.plan(0), g.plan(g.long), g.plan(g.long, deep)], MID + 0.02); k.lid(B.stone, [g.plan(0, deep), g.plan(g.long, deep), g.plan(g.long), g.plan(0)], CAP); }
    for (let i = 0; i <= n; i++) { const u = Math.min(g.long - 0.7, Math.max(0.7, i * step)); if (columns) { d.column(g, u, -0.6, ORDER - 0.5, CAP, 0.55, { cap: "ionic", m: B.stone, trim: B.trim, n: 16 }); d.pilaster(moved(g, deep), u, 0.9, ORDER - 0.5, CAP, { m: B.stone, trim: B.trim }); } else d.pilaster(g, u, 1, ORDER - 0.5, CAP, { cap: "ionic", m: B.stone, trim: B.trim, out: 0.35 }); }
    for (const u of at) d.balustrade(g, u - step / 2 + 0.75, u + step / 2 - 0.75, MID, 14.8, { every: 9, d0: columns ? -0.9 : -0.02, d1: columns ? -0.5 : 0.3 });
    ledges(g); d.balustrade(g, 0, g.long, LEDGE, 27, { every: step });
    if (porch) { const p = g.long / 2; for (const e of [-1, 1]) { for (const u of [1.9, 3.9]) { k.block(B.trim, g, p + e * u - 0.5, p + e * u + 0.5, STREET, 9.6, 0, 2.8); for (let y = 4.4; y < 9.2; y += 1.15) k.block(B.stone, g, p + e * u - 0.62, p + e * u + 0.62, y, y + 0.6, 0, 2.95); } k.block(B.stone, g, ...(e < 0 ? [p - 4.6, p - 1.4] : [p + 1.4, p + 4.6]), 9.6, 11.3, 0, 3.1); } k.block(B.stone, g, p - 1.4, p + 1.4, 9.6, 10.8, 0, 2.8); d.pediment(g, p, 1.6, 10.8, 1.1, 0, 2.8, { curved: true, m: B.stone, trim: B.trim, thick: 0.35, out: 0.35 }); k.pane(B.door, g, p - 1.3, p + 1.3, STREET, 9.5, 0.12); d.steps(g, p - 5, p + 5, STREET, 4.8, 0, 0.9, B.dark); }
  };
  front(round[2].at(-1), round[3][0], true, true); front(round[3].at(-1), round[0][0], true, true); front(round[0].at(-1), round[1][0], false); front(round[1].at(-1), round[2][0], false);

  // ---------- The round corners and their turrets ----------
  for (const [i, line] of round.entries()) {
    const [cu, cv, r] = CORNERS[i], full = arc([cu, cv], r, 0, 360, 24).slice(0, -1);
    for (let j = 0; j + 1 < line.length; j++) {
      const f = side(line[j], line[j + 1]), m = f.long / 2, e = [0.13, 0.13], at = j % 2 ? [m] : [], holes = at.flatMap((u) => [d.hole(f, u, 1.1, 5.5, 8.6, { rows: 4 }), d.hole(f, u, 1.1, 10.2, 12.6, { rows: 3 })]);
      k.wall(B.stone, f, 0, f.long, LOW, MID, 0, holes); d.courses(B.block, f, 0, f.long, STREET + 1, MID - 0.5, { pitch: 0.58, holes });
      d.front(f, 0, f.long, MID, CAP, upper(at, "tri").map((o) => ({ ...o, w: 1 })), { m: B.stone }); ledges(f, e); if (j % 2 === 0) d.column(f, m, 0.2, ORDER - 0.5, CAP, 0.5, { cap: "ionic", m: B.stone, trim: B.trim });
    }
    for (const [j, f] of around(full).entries()) { d.front(f, 0, f.long, LEDGE, 30.6, j % 3 === 0 ? [{ y: [27, 29], w: 0.95, at: [f.long / 2], rows: 3, m: B.trim }] : [], { m: B.stone }); d.cornice(f, 0, f.long, 31, { out: 0.55, h: 0.6, m: B.trim, ends: [0.13, 0.13] }); }
    k.lid(B.lead, full, 31.02); for (const f of around(arc([cu, cv], r, 7.5, 367.5, 12).slice(0, -1))) d.balustrade(f, 0, f.long, 31, 32.3, { every: 9, m: B.trim });
    // Two open stages, each smaller than the one below, and a dome.
    const eight = (q) => Array.from({ length: 8 }, (_, j) => { const a = ((j + 0.5) * Math.PI) / 4 + (i === 0 ? 0.52 : 0); return [cu + q * Math.cos(a), cv + q * Math.sin(a)]; });
    for (const [j, f] of around(eight(3.5)).entries()) {
      const m = f.long / 2, wide = j % 2 === 1; k.wall(B.stone, f, 0, f.long, 31, 36.4, 0, [d.hole(f, m, wide ? 1.3 : 0.9, 32.8, wide ? 35.7 : 35.3, { arch: true, fill: d.plain(B.door), deep: 0.4 })]);
      if (wide) d.dress(f, { u0: m - 0.65, u1: m + 0.65, y0: 32.8, y1: 35.7, arch: true }, 0, { m: B.trim, frame: 0.25 }); else for (const e of [-0.85, 0.85]) d.column(f, m + e, 0.42, 32.2, 36.4, 0.23, { cap: "ionic", m: B.stone, trim: B.trim, n: 10 });
      d.cornice(moved(f, wide ? 0 : 0.45), 0, f.long, 37.2, { out: 0.45, h: 0.8, m: B.trim, ends: [0.41, 0.41] });
    }
    k.lid(B.lead, eight(4), 37.2);
    for (const [j, f] of around(eight(2.95)).entries()) { const m = f.long / 2; k.wall(B.stone, f, 0, f.long, 37.1, 40.3, 0, [d.hole(f, m, j % 2 ? 1.1 : 0.7, 37.7, j % 2 ? 39.8 : 39.4, { arch: true, fill: d.plain(B.door), deep: 0.35 })]); if (j % 2) d.pediment(f, m, 1.15, 40.2, 0.65, -0.5, 0.15, { curved: true, m: B.stone, trim: B.trim, thick: 0.25, out: 0.25 }); else k.block(B.trim, f, m - 0.45, m + 0.45, 37.2, 38.6, 0, 0.5); d.cornice(f, 0, f.long, 40.5, { out: 0.3, h: 0.4, m: B.trim, ends: [0.41, 0.41] }); }
    d.dome(B.lead, cu, cv, 2.9, 40.4, 3.1, { n: 28, steps: 9, stop: 0.96 }); d.urn(cu, cv, 43.3, 2.3);
  }

  // ---------- The attic behind the balustrade, the roofs and the courts ----------
  const plan = round.flat(), inner = grow(plan, -2.4);
  for (const f of around(inner)) if (f.long > 0.5) { k.pane(B.stone, f, 0, f.long, LEDGE, ATTIC, 0); d.cornice(f, 0, f.long, ATTIC + 0.1, { out: 0.4, h: 0.5, m: B.trim }); }
  for (const [i, line] of round.entries()) { const next = round[(i + 1) % 4][0]; const f = side(line.at(-1), next); k.lid(B.lead, [f.plan(0), f.plan(f.long), f.plan(f.long, -2.5), f.plan(0, -2.5)], LEDGE + 0.04); }
  const west = [-39.2, -15.2, -31.6, 10], tri = [[15.4, -16.6], [22, -16.6], [37.6, 27], [15.4, 23]];
  const nw = side(round[1].at(-1), round[2][0]), up = (u) => { const t = (nw.plan(0)[0] - u) / -nw.t[0]; return nw.plan(t, -2.4)[1]; }, ne = side(round[0].at(-1), round[1][0]), out = (v) => ne.plan((v - ne.plan(0)[1]) / ne.t[1], 0)[0] - 2.8;
  k.lid(B.lead, [[-70, -43.6], [west[0], -43.6], [west[0], up(west[0])], [-70, up(-70)]], ATTIC); k.lid(B.lead, [[west[0], -43.6], [24, -43.6], [out(west[2]), west[2]], [west[0], west[2]]], ATTIC); k.lid(B.lead, [[west[0], west[3]], [west[1], west[3]], [west[1], up(west[1])], [west[0], up(west[0])]], ATTIC);
  k.lid(B.lead, [[west[1], west[2]], [out(west[2]), west[2]], [out(-16.6), -16.6], [15.4, -16.6], [15.4, up(15.4)], [west[1], up(west[1])]], ATTIC); k.lid(B.lead, [tri[1], [out(-16.6), -16.6], [out(27), 27], tri[2]], ATTIC); k.lid(B.lead, [tri[3], tri[2], [out(27), 27], [68, 44], [15.4, up(15.4)]], ATTIC);
  for (const court of [box(...west), tri]) { for (const f of around([...court].reverse())) { const at = bays(0.5, f.long - 0.5, Math.max(1, Math.round(f.long / 4))); d.front(f, 0, f.long, LOW, ATTIC, [[5.5, 8.4], [10.2, 12.6], [15, 18.4], [20.4, 22.6], [25.6, 27.8]].map((y) => ({ y, w: 1.35, at, m: B.trim, frame: 0 })), { m: B.stone }); d.band(f, 0, f.long, MID - 0.3, MID, 0.15, B.trim); d.cornice(f, 0, f.long, ATTIC + 0.1, { out: 0.35, h: 0.5, m: B.trim }); } k.lid(B.dark, court, STREET); }
  // The steep roofs over the middle and the ranges beside it.
  d.mansard(B.slate, B.lead, box(-14.6, 14.8, -31, 27), ATTIC, 38.4, 5.5); d.mansard(B.slate, B.lead, [[-44, 12], [-16, 12], [-16, 28], [-44, 24]], ATTIC, 34, 2.5); d.mansard(B.slate, B.lead, [[16, 28], [58, 30], [59, 40], [16, 38]], ATTIC, 34.2, 2.5); d.mansard(B.slate, B.lead, [[26, -14], [32, -14], [52, 21], [40.5, 21]], ATTIC, 37.4, 2.2); d.mansard(B.slate, B.lead, box(-61, -48, -33, -17), ATTIC, 34, 2.5);
  for (const [u, v, w, l] of [[-20.5, 29, 4, 4], [-46, 5, 1.4, 4], [-46, -20, 1.4, 4], [-30, -38, 4, 1.4], [-3, -38, 4, 1.4], [-62, 8, 1.4, 4], [-62, -8, 1.4, 4]]) d.chimney(u, v, w, l, ATTIC, 35.5, { m: B.stone, cap: B.trim, pots: 6 });
  d.pole(-60, -8, ATTIC, 44);
}, {
  zero: ZERO, turn: 14.92, building: "r78616", id: "old-war-office", name: "Old War Office", at: [51.50553, -0.12536], notes: "Plan and heights are from the Environment Agency's laser scans. The front on Whitehall and the turrets are estimated from photos, and the other fronts follow them. The statues are simple shapes, and the hotel's new rooftop is only a plain roof.",
});
