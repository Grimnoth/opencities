// Draws the Foreign Office: arcades and paired columns on Whitehall, a square tower on the park, and a great court in the middle.
//   node site/scripts/art/london-foreign-office.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, box, landmark, side, within } from "./london-kit.mjs";

const ZERO = 4.93, STREET = 4.8; // The map's ground, and the street.
const B = { ...M, stone: "stone #d3ccbb", trim: "stone #ded8c9", block: "ashlar #c6beac", red: "stone #8d5548", slate: "slate #6a7076", sky: "metal #7d8c97" };
const LOW = STREET - 2, ONE = 13.1, TWO = 21, TOP = 29.5, RAIL = 30.8;

await landmark((d) => {
  const { k } = d;
  const crown = (f, e = [0, 0], top = TOP) => { d.cornice(f, 0, f.long, top, { out: 0.85, h: 0.95, m: B.trim, teeth: 0.8, ends: e }); d.balustrade(f, 0, f.long, top, top + 1.3, { every: 4.4 }); };
  /** The rich front: arches below, and two floors of arched windows between paired columns. */
  const rich = (f, { n = Math.round(f.long / 4.7), pairs = true, e = [0, 0], door } = {}) => {
    const at = bays(0, f.long, n), step = f.long / n;
    const low = at.map((u) => d.hole(f, u, 1.7, 7, 11.2, { arch: true, cols: 2, rows: 4, deep: 0.7, ...(door && u === f.long / 2 && { fill: d.plain(B.door) }) }));
    k.wall(B.stone, f, 0, f.long, LOW, ONE - 0.7, 0, low); d.courses(B.block, f, 0, f.long, STREET, ONE - 0.7, { pitch: 0.62, holes: low.map((h) => ({ ...h, u0: h.u0 - 0.35, u1: h.u1 + 0.35, y1: h.y1 + 0.35 })) });
    for (const h of low) k.hoop(B.trim, f, [(h.u0 + h.u1) / 2, 10.35], [[1.3, 0], [1.3, 0.16], [0.86, 0.16], [0.86, 0]], 12, 0, 0.5);
    d.cornice(f, 0, f.long, ONE, { out: 0.45, h: 0.7, m: B.trim, teeth: 0.4, ends: e });
    for (const [y, top] of [[ONE, TWO], [TWO, TOP]]) {
      const holes = at.map((u) => d.hole(f, u, 2.1, y + 1.3, top - 2.1, { arch: true, cols: 2, rows: 3, deep: 0.55 })); k.wall(B.stone, f, 0, f.long, y, top - 0.6, 0, holes);
      for (const u of at) { k.hoop(B.trim, f, [u, top - 3.15], [[1.4, 0], [1.4, 0.15], [1.06, 0.15], [1.06, 0]], 9, 0, 0.5); k.block(B.trim, f, u - 1.45, u + 1.45, top - 3.35, top - 3.1, -0.3, 0.14); for (const g of [-0.42, 0.42]) k.turned(B.red, f.at(u + g, 0, -0.25)[0], -f.at(u + g, 0, -0.25)[2], [[0.13, y + 1.3], [0.11, top - 3.4]], 6); d.balustrade(f, u - 1.2, u + 1.2, y, y + 1.15, { every: 9, d0: 0, d1: 0.28 }); }
      if (pairs) for (let i = 0; i <= n; i++) for (const g of i === 0 ? [0.5] : i === n ? [-0.5] : [-0.42, 0.42]) { const u = i * step + g; k.block(B.trim, f, u - 0.4, u + 0.4, y, y + 1.2, 0, 0.62); d.column(f, u, 0.3, y + 1.2, top - 1.4, 0.27, { cap: "leaf", m: B.stone, trim: B.trim, n: 9, plinth: false }); k.block(B.trim, f, u - 0.36, u + 0.36, top - 1.4, top - 0.65, 0, 0.55); }
      if (top === TWO) d.cornice(f, 0, f.long, TWO, { out: 0.65, h: 0.65, m: B.trim, teeth: 0.45, ends: e });
    }
    crown(f, e);
  };
  /** The calmer front on the park and the side streets. */
  const calm = (f, { n = Math.max(1, Math.round(f.long / 4.3)), e = [0, 0], attic = true } = {}) => {
    const at = bays(0, f.long, n);
    const low = [...at.map((u) => d.hole(f, u, 1.3, 5.3, 6.6, { cols: 2, rows: 2, deep: 0.35 })), ...at.map((u) => d.hole(f, u, 1.55, 8.7, 11.5, { cols: 2, rows: 3, deep: 0.35 }))];
    k.wall(B.stone, f, 0, f.long, LOW, ONE - 0.3, 0, low); d.courses(B.block, f, 0, f.long, STREET, ONE - 0.3, { pitch: 0.72, out: 0.05, holes: low.map((h) => ({ ...h, u0: h.u0 - 0.2, u1: h.u1 + 0.2, y0: h.y0 - 0.2, y1: h.y1 + 0.2 })) });
    d.band(f, 0, f.long, ONE - 0.3, ONE, 0.3, B.trim, e); d.band(f, 0, f.long, TWO - 0.3, TWO, 0.35, B.trim, e);
    d.front(f, 0, f.long, ONE, TWO, [{ y: [14.5, 17.7], w: 1.6, at, cols: 2, rows: 3, m: B.trim, hood: "tri" }], { m: B.stone });
    d.front(f, 0, f.long, TWO, TOP, [{ y: [21.8, 24.3], w: 1.35, at, cols: 2, rows: 3, arch: true, m: B.trim }, ...(attic ? [{ y: [25.6, 26.8], w: 1, at, cols: 2, rows: 1, m: B.trim }] : [])], { m: B.stone });
    crown(f, e);
  };

  // ---------- The outside, counterclockwise from the south-west corner ----------
  const on = (line, draw) => line.slice(0, -1).forEach((p, i) => { const f = side(p, line[i + 1]); f.long < 2.5 ? (k.pane(B.stone, f, 0, f.long, LOW, TOP, 0), crown(f)) : draw(f, i); });
  on([[-73.5, 0], [-79, 0]], (f) => calm(f)); on([[-102.5, -5], [-102.5, -17], [-104, -17], [-104, -40], [-102.5, -40], [-102.5, -50.5], [-92, -50.5], [-92, -51.5], [-74, -51.5], [-74, -50.5], [-43.5, -50.5], [-43.5, -51.7], [-30, -51.7], [-30, -50.7], [1.5, -50.7], [1.5, -52.2], [18.5, -52.2], [18.5, -50.8], [51, -50.8], [51, -52.2], [64, -52.2], [64, -51], [92, -51], [92, -52.2], [103.8, -52.2]], (f) => calm(f));
  const wh = ([u, v]) => [u + 0.7, v], east = [[103.8, -52.2], [102, -40.5], [100.6, -40.7], [98.4, -12.4], [99.9, -12.2], [97.7, 8.2], [96.2, 8], [93.4, 35.4], [94.6, 35.5], [93.6, 47.2]].map(wh);
  on(east, (f, i) => rich(f, { n: i === 0 || i === 8 ? 2 : i === 4 ? 5 : undefined, door: i === 4 }));
  on([wh([93.6, 47.2]), [82, 46], [82, 45], [53, 43], [52, 46.5], [47, 48], [40, 48], [40, 46.5], [18.5, 46.5], [18.5, 48], [2.5, 48], [2.5, 46.5], [-17, 46.5], [-17, 47.6], [-25.5, 47.6], [-25.5, 46], [-58, 46]], (f) => calm(f));
  on([[-73, 35.5], [-73.5, 0]], (f) => calm(f));
  // The statues over the middle of the Whitehall front.
  const mid = side(east[4], east[5]); d.pediment(mid, mid.long / 2, 3.4, RAIL + 0.1, 1, -0.6, 0, { m: B.stone, trim: B.trim, thick: 0.3, out: 0.25 }); for (const t of [0.03, 0.34, 0.42, 0.5, 0.58, 0.66, 0.97]) { const [x, , z] = mid.at(t * mid.long, 0, -0.3); d.figure(x, -z, Math.abs(t - 0.5) < 0.05 ? 32 : Math.abs(t - 0.5) < 0.1 ? 31.6 : RAIL, 2.3, B.trim); }

  // ---------- The roofs and the courts ----------
  const main = box(-26.4, 47, -28.5, 23.4), courts = [box(-59.5, -40.5, 4, 23.4), box(60.5, 77, 6.2, 24), [[60.5, -30], [86.6, -30], [84.6, -12], [60.5, -12]]];
  const plan = [[-103.6, -17], [-103.6, -40], [-102.3, -50.3], [103.2, -51.2], [93.4, 46], [52.5, 43], [47, 46.3], [-58, 46], [-73, 35.6], [-73.3, 0], [-79, 0], [-102.3, -5]];
  d.deck(B.lead, plan, [main, ...courts], TOP + 0.02);
  for (const f of within(main)) rich(f, { pairs: false }); k.lid(B.dark, main, STREET + 0.05);
  for (const c of courts) { for (const f of within(c)) { d.front(f, 0, f.long, LOW, TOP, [[8.5, 11.4], [14.5, 17.6], [21.8, 24.6]].map((y) => ({ y, w: 1.4, at: bays(0, f.long, Math.round(f.long / 4.6)), cols: 2, rows: 2, m: B.trim, frame: 0 })), { m: B.stone }); d.band(f, 0, f.long, TOP - 0.3, TOP + 0.3, 0.2, B.trim); } k.lid(B.lead, c, c === courts[0] ? 8 : c === courts[1] ? 12 : 13.5); }
  for (const [p, u0, u1, v0, v1] of [["u", -72, 46, -48.5, -38.5], ["u", 50, 86, -49, -38.5], ["u", -57, 46, 33.5, 44.5], ["u", 54, 91, 30, 41.5], ["v", -72, -61.5, 2, 34], ["v", -38.5, -28, -26, 22], ["v", 49, 59, -28, 22], ["v", 88, 96, -47, 40]]) d.ridged(B.slate, u0, u1, v0, v1, TOP + 0.3, 32.6, { along: p, hip: 4, cap: B.lead });
  d.ridged(B.slate, 61, 86, -11, 5.5, TOP + 0.3, 34.2, { hip: 4, cap: B.lead }); d.prism(B.sky, null, box(-80, -44, -37, -17), TOP, 31.4); d.ridged(B.sky, -80, -44, -37, -17, 31.4, 35.2, { hip: 6, cap: B.lead }); d.prism(B.stone, B.lead, box(-43, -35, -40, -33), TOP, 36);
  for (let u = -68; u < 90; u += 11.6) for (const v of [-43.5, 38.5]) if (!(v > 0 && u < -58)) d.chimney(u, v, 1.5, 3.4, 31, 35.2, { m: B.stone, cap: B.trim, pots: 5 });
  for (const v of [-32, -20, 14, 26]) d.chimney(92, v, 3.2, 1.5, 31, 35, { m: B.stone, cap: B.trim, pots: 5 });

  // ---------- The pavilion beside Downing Street's garden ----------
  const p = box(-75, -57.8, 35.5, 52.5);
  for (const f of around(p)) {
    const at = [f.long / 2 - 4.6, f.long / 2, f.long / 2 + 4.6], e = [1, 1];
    const low = [...at.map((u) => d.hole(f, u, 1.4, 5.3, 6.6, { cols: 2, rows: 2 })), ...at.map((u) => d.hole(f, u, 1.6, 8.7, 11.6, { cols: 2, rows: 3 }))]; k.wall(B.stone, f, 0, f.long, LOW, ONE, 0, low); d.courses(B.block, f, 0, f.long, STREET, ONE - 0.3, { pitch: 0.72, out: 0.06, holes: low }); d.band(f, 0, f.long, ONE - 0.3, ONE, 0.35, B.trim, e);
    d.front(f, 0, f.long, ONE, TWO, [{ y: [14.6, 19.2], w: 1.9, at, cols: 2, rows: 3, arch: true, m: B.trim }], { m: B.stone }); d.cornice(f, 0, f.long, TWO + 0.4, { out: 0.55, h: 0.7, m: B.trim, ends: e });
    d.front(f, 0, f.long, TWO, TOP + 0.5, [{ y: [22.2, 25], w: 1.4, at, cols: 2, rows: 3, arch: true, m: B.trim }, { y: [26.6, 28], w: 1.1, at, cols: 2, rows: 1, m: B.trim }], { m: B.stone }); d.cornice(f, 0, f.long, TOP + 1, { out: 0.85, h: 1, m: B.trim, teeth: 0.6, ends: e });
    d.front(f, 0, f.long, TOP + 1, 35.4, [{ y: [31.5, 33.7], w: 1.15, at, cols: 2, rows: 2, arch: true, m: B.trim }], { m: B.stone }); d.cornice(f, 0, f.long, 35.9, { out: 0.6, h: 0.7, m: B.trim, ends: e }); d.balustrade(f, 0, f.long, 35.9, 37.4, { every: 5.7 });
    for (const y of [[ONE, 20.2], [TWO + 0.4, 29]]) for (const u of [0.8, f.long / 2 - 2.9, f.long / 2 - 1.8, f.long / 2 + 1.8, f.long / 2 + 2.9, f.long - 0.8]) d.pilaster(f, u, 0.75, y[0], y[1], { cap: "leaf", m: B.stone, trim: B.trim, out: 0.22 });
  }
  k.lid(B.lead, p, 35.95);

  // ---------- The tall tower and the round bay toward St James's Park ----------
  const t = box(-92.3, -79, -8, 5.4);
  for (const f of around(t)) {
    const m = f.long / 2, at = [m - 3.4, m, m + 3.4], e = [1, 1];
    d.front(f, 0, f.long, LOW, 31, [{ y: [5.3, 6.6], w: 1.2, at, cols: 2, rows: 2, frame: 0 }, { y: [8.7, 11.4], w: 1.4, at, cols: 2, rows: 3, m: B.trim }, { y: [14.5, 18.2], w: 1.4, at, cols: 2, rows: 3, arch: true, m: B.trim }, { y: [21.8, 24.4], w: 1.3, at, cols: 2, rows: 3, arch: true, m: B.trim }, { y: [25.8, 27], w: 1, at, cols: 2, rows: 1, m: B.trim }], { m: B.stone });
    for (const y of [ONE, TWO]) d.band(f, 0, f.long, y - 0.3, y, 0.3, B.trim, e); d.cornice(f, 0, f.long, 30.2, { out: 0.7, h: 0.8, m: B.trim, teeth: 0.55, ends: e });
    const g = side(f.plan(0.4, -0.5), f.plan(f.long - 0.4, -0.5)), c = g.long / 2; d.front(g, 0, g.long, 30.2, 41.6, [{ y: [35.4, 39], w: 1.3, at: [c - 2.1, c, c + 2.1], cols: 2, rows: 2, arch: true, m: B.trim }, { y: [31.8, 34.4], w: 1.3, at: [c - 2.1, c, c + 2.1], cols: 2, rows: 2, m: B.trim }], { m: B.stone });
    for (const u of [0.9, g.long - 0.9]) { d.pilaster(g, u, 1.3, 31, 41, { m: B.stone, trim: B.trim, out: 0.25 }); k.block(B.sky, g, u - 0.35, u + 0.35, 33, 39, 0.2, 0.3); } d.band(g, 0, g.long, 34.6, 34.9, 0.15, B.trim, [0, 0]); d.cornice(g, 0, g.long, 42.6, { out: 1, h: 1.2, m: B.trim, teeth: 0.6, ends: e }); d.balustrade(g, 0, g.long, 42.6, 44.4, { every: 4 });
  }
  k.lid(B.lead, box(-92.3, -79, -8, 5.4), 30.22); k.lid(B.lead, box(-91.8, -79.5, -7.5, 4.9), 42.65); d.pole(-85.6, -1.3, 42.6, 56);
  const curve = [...arc([-92.3, -5.5], 9.6, 90, 180, 8)].map(([u, v]) => [u, v - 0.6]);
  for (let i = 0; i < 8; i++) {
    const f = side(curve[i], curve[i + 1]), m = f.long / 2, e = [0.1, 0.1];
    d.front(f, 0, f.long, LOW, 21.8, [{ y: [5.3, 6.6], w: 0.9, at: [m], cols: 2, rows: 1, frame: 0 }, { y: [8.7, 11.4], w: 1, at: [m], cols: 2, rows: 3, m: B.trim }, { y: [14.5, 18], w: 1, at: [m], cols: 2, rows: 3, m: B.trim }], { m: B.stone });
    for (const y of [7.8, ONE]) d.band(f, 0, f.long, y - 0.3, y, 0.3, B.trim, e); d.column(f, 0, 0.1, ONE, 20.2, 0.27, { cap: "leaf", m: B.stone, trim: B.trim, n: 10 }); d.cornice(f, 0, f.long, 21.6, { out: 0.6, h: 0.9, m: B.trim, teeth: 0.45, ends: e }); d.balustrade(f, 0, f.long, 21.6, 22.8, { every: 9 });
  }
  k.lid(B.lead, [...curve, [-92.3, -6.1]], 21.65);
}, {
  zero: ZERO, turn: -4.99, building: "r78291", id: "foreign-office", name: "Foreign, Commonwealth and Development Office", at: [51.502767, -0.127789], notes: "Plan and heights are from the Environment Agency's laser scans. The fronts on Whitehall and the park are estimated from photos, and the fronts on the side streets and the great court follow them. The statues are simple shapes.",
});
