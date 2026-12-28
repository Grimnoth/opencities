// Cardiff City Hall in Cathays Park, drawn in code: the front with its dome and dragon, the clock tower, the marble hall's long roof and the ranges around the courts.
// The plan and the heights are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020). Fronts and colors are read from openly licensed photos on Wikimedia Commons, so parts smaller than about a meter are estimated, and the sculptures are only hinted at.
// Run with: node site/scripts/art/cardiff-city-hall.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-city-hall.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, around, bays, box, landmark, M, side } from "./london-kit.mjs";

const { PI, cos, sin } = Math;
/** Heights are above the sea, and the street is 13.1 m up. The plan runs along the front, from its left end to its right. */
const ZERO = 13.1, FLOOR = 18.9, TOP = 24.8, STONE = "stone #d5cfc2", TRIM = M.trim, LEAD = "lead #7f878b", SLATE = M.slate, FACE = "paint #26303a";

function cityHall(d) {
  const { k } = d;
  /** One wall with arched windows below and square ones above, between a plinth and a balustrade. */
  const wall = (f, a, b, n, { arch = true, ends = [0, 0], top = TOP, rail = true, upper = true } = {}) => {
    const at = n ? bays(a, b, n) : [], w = n ? Math.min(1.75, ((b - a) / n) * 0.52) : 0;
    const holes = d.front(f, a, b, 12, top, [
      { y: [14.7, 18.1], w, at, arch, cols: 4, rows: 4, frame: 0.22, key: arch ? 0.35 : 0 },
      ...(upper ? [{ y: [20.2, 23], w: w * 0.86, at, cols: 3, rows: 4, frame: 0.2, sill: true }] : []),
    ], { m: STONE });
    d.courses(STONE, f, a, b, 14.3, FLOOR - 0.35, { pitch: 0.62, out: 0.07, holes });
    d.band(f, a, b, 12, 14.2, 0.22, TRIM, ends); d.band(f, a, b, FLOOR - 0.35, FLOOR, 0.24, TRIM, ends); d.cornice(f, a, b, top, { out: 0.75, h: 0.95, teeth: 0.7, ends, m: TRIM });
    if (rail) d.balustrade(f, a, b, top, top + 1.15, { every: n ? (b - a) / n : 4, gap: 0.5 });
  };
  const block = (plan, list, o = {}) => { around(plan).forEach((f, i) => { if (list[i] !== null) wall(f, 0, f.long, list[i], { ends: [1, 1], ...o }); }); k.lid(LEAD, plan, (o.top ?? TOP) - 0.1); };

  // ---------- The ranges ----------
  block(box(-41, 42, -44.5, -33), [null, null, null, null], {});
  { const f = side([-41, -44.5], [42, -44.5]); wall(f, 12, 28.5, 7); wall(f, 54.5, 70.5, 7); }
  { const w = side([-41, 35], [-41, -35]); wall(w, 0, 31, 10); wall(w, 41.4, 70, 9); }
  { const e = side([42, -35], [42, 34.5]); wall(e, 0, 24.4, 9); wall(e, 48, 69.5, 8); }
  { const n = side([32, 49.6], [-32, 49.6]); wall(n, 0, 64, 19); for (const u of [-32, 32]) wall(u < 0 ? side([u, 49.6], [u, 44]) : side([u, 44], [u, 49.6]), 0, 5.6, 1); }
  // The walls around the northern court.
  for (const [a, b, n] of [[[-30.5, 10], [-30.5, 35], 7], [[-30.5, 35], [20.5, 35], 14], [[20.5, 35], [20.5, 13], 6]]) { const f = side(a, b); wall(f, 0, f.long, n, { arch: false, rail: false }); }
  for (const p of [box(-41, -30.5, -35, 35), box(29, 42, -35, 35), box(-32, 32, 35, 49.6), box(-30.5, -19, -33, -9), box(20.5, 29, 12, 35)]) k.lid(LEAD, p, TOP - 0.1);
  for (const [a, b, c, e, h, along] of [[-39.6, -31.6, -34, 34, 26.6, "v"], [31, 40.6, -34, 34, 26.6, "v"], [-31, 31, 37, 48.2, 26.8, "u"], [21.6, 28.4, 13, 34, 27.4, "v"], [-28.5, 28.5, -43, -34.6, 27, "u"]]) d.ridged(SLATE, a, b, c, e, TOP - 0.2, h, { along, hip: 3, cap: LEAD });
  // Rooms between the front and the marble hall, around small light wells.
  d.prism(STONE, LEAD, box(-13.5, 15.5, -34, -9), 12, 24.9); d.ridged(SLATE, -5, 9, -34, -9, 24.9, 29.2, { along: "v", wall: STONE, cap: LEAD });
  d.prism(STONE, LEAD, box(15.5, 29.5, -30, -9), 12, 21.4); d.prism(STONE, LEAD, box(-30.5, -19, -33, -9), 12, 24.2);
  d.prism(STONE, LEAD, box(-28, -17, 9, 24), 12, 21.8); d.prism(STONE, LEAD, box(-14, -2, 27, 31.5), 12, 16); d.prism(STONE, LEAD, box(-8, 3, 16, 21), 12, 17.6);
  // The plain upper walls of the ranges over the southern courts.
  for (const [a, b] of [[[29, -9], [29, -33]], [[-30.5, -33], [-30.5, -9]], [[29, -33], [-30.5, -33]]]) { const f = side(a, b); k.wall(STONE, f, 0, f.long, 12, TOP - 0.1); }
  // A chimney tower stands in the court.
  d.box(STONE, -1.4, 4.4, 28, 33.2, 12, 30); d.cornice(side([-1.4, 28], [4.4, 28]), 0, 5.8, 30, { out: 0.4, h: 0.6 }); d.box(TRIM, -0.4, 3.4, 29, 32.2, 30, 37.4); d.box(TRIM, -0.7, 3.7, 28.7, 32.5, 36.6, 37.2);

  // ---------- The marble hall ----------
  { const u0 = -19.5, u1 = 20.6, v0 = -11.6, v1 = 8.6, eave = 30.4; for (const f of around(box(u0, u1, v0, v1))) { const n = f.long > 30 ? 9 : 3; k.wall(STONE, f, 0, f.long, 20, eave, 0, bays(1, f.long - 1, n).map((u) => d.hole(f, u, 2.2, 25.6, 29.2, { arch: true, cols: 3, rows: 3 }))); d.cornice(f, 0, f.long, eave, { out: 0.6, h: 0.8, ends: [1, 1], m: TRIM }); }
    const mid = (v0 + v1) / 2, half = (v1 - v0) / 2, n = 10, line = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [mid - half * cos(a), eave + 4.9 * sin(a) ** 0.8]; });
    for (let i = 0; i < n; i++) d.roof(LEAD, [u0 - 0.3, ...line[i]], [u1 + 0.3, ...line[i]], [u1 + 0.3, ...line[i + 1]], [u0 - 0.3, ...line[i + 1]]);
    for (const [u, o] of [[u0 - 0.3, -1], [u1 + 0.3, 1]]) for (let i = 0; i < n; i++) d.face(STONE, [o, 0, 0], [u, eave, -mid], [u, line[i][1], -line[i][0]], [u, line[i + 1][1], -line[i + 1][0]]);
    for (let u = u0 + 4; u < u1; u += 4.5) for (let i = 0; i < n; i++) d.bar(LEAD, [u, line[i][0], line[i][1] + 0.05], [u, line[i + 1][0], line[i + 1][1] + 0.05], 0.3, 0.2); }
  // The east side has a broad middle with a lower hall behind it.
  block(box(20.6, 44, -10.6, 13), [6, 7, 6, 0], { top: 27.4 }); d.ridged(SLATE, 22, 42.6, -9, 11.6, 27.4, 29.8, { hip: 6, cap: LEAD });
  block(box(-43, -24.6, -6.4, 4), [3, 0, 3, 3], { top: 29 });

  // ---------- Four corner pavilions ----------
  for (const [u, v] of [[-35, -41.2], [35.8, -41.2], [-35, 39.4], [35.6, 39.4]]) {
    const plan = box(u - 6.2, u + 6.2, v - 6, v + 6);
    for (const f of around(plan)) {
      wall(f, 0, f.long, 2, { ends: [1, 1], top: TOP, rail: false });
      // A tall attic with a carved group between columns, under a broken curve.
      k.wall(STONE, f, 0.4, f.long - 0.4, TOP, 29.2, -0.4, [d.hole(f, f.long / 2, 2.6, 25.5, 28.2, { arch: true, cols: 3, rows: 3 })]);
      for (const t of [0.12, 0.3, 0.7, 0.88]) d.pilaster(f, f.long * t, 0.9, TOP, 28.6, { from: -0.4, cap: "ionic", out: 0.3, m: STONE, trim: TRIM });
      d.pediment(f, f.long / 2, 3.2, 28.6, 1.3, -0.8, -0.1, { curved: true, out: 0.35, thick: 0.35, m: STONE });
      d.cornice(f, 0.4, f.long - 0.4, 29.3, { out: 0.5, h: 0.7, from: -0.4, ends: [1, 1], m: TRIM });
      for (const t of [0.21, 0.79]) { const [x, y] = f.plan(f.long * t, 0.2); d.figure(x, y, TOP + 0.1, 2.4, TRIM); }
    }
    d.mansard(LEAD, LEAD, box(u - 5.4, u + 5.4, v - 5.2, v + 5.2), 29.3, 30.6, 2.2); d.urn(u, v, 30.6, 1.5);
  }

  // ---------- The front with the dome ----------
  { const u0 = -11.6, u1 = 13.6, c = 1, top = 25.6, f = side([u0, -52], [u1, -52]), m = c - u0;
    for (const g of [side([u0, -44.5], [u0, -52]), side([u1, -52], [u1, -44.5])]) { wall(g, 0, 7.5, 2, { top, ends: [1, 1], rail: false }); }
    const big = d.hole(f, m, 4.4, 19.9, 25.2, { arch: true, cols: 5, rows: 5, deep: 0.6, side: TRIM }), low = [2.7, 22.5].map((u) => d.hole(f, u, 1.8, 14.8, 18.2, { arch: true, cols: 4, rows: 4 })), high = [2.7, 22.5].map((u) => d.hole(f, u, 1.5, 20.4, 23.2, { cols: 3, rows: 4 })), door = d.hole(f, m, 3, 13.2, 17.6, { arch: true, cols: 2, rows: 3, deep: 0.8 });
    k.wall(STONE, f, 0, f.long, 12, top, 0, [big, door, ...low, ...high]); for (const h of [...low, ...high]) d.dress(f, h, 0, { frame: 0.2 }); d.dress(f, big, 0, { frame: 0.45, key: 0.7, sill: false });
    d.courses(STONE, f, 0, f.long, 14.3, FLOOR - 0.35, { holes: [...low, door], out: 0.07 }); d.band(f, 0, f.long, FLOOR - 0.35, FLOOR, 0.24, TRIM, [1, 1]); d.band(f, 0, f.long, 12, 14.2, 0.22, TRIM, [1, 1]);
    for (const u of [5.2, 7.9, 17.3, 20]) { d.pilaster(f, u, 1.1, FLOOR, 24.6, { out: 0.5, cap: "ionic", m: STONE, trim: TRIM }); const [x, y] = f.plan(u, 0.7); d.figure(x, y, 25.7, 2.6, TRIM); }
    d.cornice(f, 0, f.long, top, { out: 0.8, h: 1, teeth: 0.7, ends: [1, 1], m: TRIM }); d.pediment(f, m, 4.4, top - 0.1, 1.9, -0.6, 0.5, { curved: true, out: 0.6, thick: 0.6, m: STONE });
    k.lid(LEAD, box(u0, u1, -52, -36), top + 0.02);
    // The square block under the dome, with carved groups at its corners.
    const y0 = -43.6, base = [c - 8, c + 9, y0 - 7.8, y0 + 7.8]; d.prism(STONE, LEAD, box(...base), top, 29); for (const g of around(box(...base))) { d.cornice(g, 0, g.long, 29.2, { out: 0.45, h: 0.6, ends: [1, 1], m: TRIM }); for (const t of [0.12, 0.88]) d.box(TRIM, g.plan(g.long * t)[0] - 0.8, g.plan(g.long * t)[0] + 0.8, g.plan(g.long * t)[1] - 0.8, g.plan(g.long * t)[1] + 0.8, 29.2, 30.6); }
    const ring = arc([c + 0.5, y0], 8, 0, 352.5, 47); d.drum(STONE, ring, 29.2, 30.6); d.ledge(TRIM, ring, [[0, 30.3], [0.35, 30.5], [0.35, 30.8], [-0.3, 30.85]]);
    d.dome(LEAD, c + 0.5, y0, 7.9, 30.8, 7.6, { ribs: 16, stop: 0.86, wide: 0.3 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.2; k.turned(TRIM, c + 0.5 + 6.6 * cos(a), y0 + 6.6 * sin(a), [[0.55, 33.4], [0.6, 34.4], [0.02, 35.3]], 8); }
    // The lantern, and the dragon of Wales on top.
    const L = [c + 0.5, y0]; k.turned(TRIM, ...L, [[2.3, 37.4], [2.3, 38.4], [1.7, 38.6]], 16); d.ring(...L, 1.45, 38.6, 41, 8, 0.24, { m: STONE }); k.turned("paint #59626a", ...L, [[1, 38.6], [1, 41]], 10); k.turned(TRIM, ...L, [[1.9, 41], [1.9, 41.4], [1.5, 42.2], [0.9, 42.9], [0.7, 43.4]], 16);
    const p = (x, y, z) => [L[0] + x, L[1] + y, z], D = "metal #4b5250"; d.limb(D, p(1, 0, 44.1), p(-0.7, 0, 44.6), 0.42, 0.36); d.limb(D, p(-0.7, 0, 44.6), p(-1.2, 0, 45.7), 0.32, 0.22); d.limb(D, p(-1.2, 0, 45.7), p(-1.85, 0, 45.6), 0.26, 0.12); d.limb(D, p(1, 0, 44.1), p(2, 0, 43.8), 0.3, 0.12); d.limb(D, p(2, 0, 43.8), p(2.3, 0, 45), 0.13, 0.04);
    for (const g of [-1, 1]) { d.limb(D, p(-0.6, g * 0.25, 44.4), p(-0.9, g * 0.35, 43.3), 0.16, 0.12); d.limb(D, p(0.8, g * 0.25, 44), p(0.7, g * 0.35, 43.3), 0.2, 0.12); for (const o of [1, -1]) d.face(D, [0, o, 0], [L[0] - 0.4, 44.9, -(L[1] + g * 0.2)], [L[0] + 0.9, 44.6, -(L[1] + g * 0.2)], [L[0] + 1.6, 46.2, -(L[1] + g * 1.6)], [L[0] - 0.1, 46.5, -(L[1] + g * 1.8)]); }
    // The porch that carriages drove through.
    const q = box(c - 4.4, c + 5.4, -58.6, -52); for (const [i, g] of around(q).entries()) { if (i === 2) continue; const h = g.long / 2, w = i ? 3 : 4.2; k.wall(STONE, g, 0, g.long, 12, 18.2, 0, [{ u0: h - w / 2, u1: h + w / 2, y0: 12, y1: 17, deep: 0.7, arch: true, open: true, side: TRIM }]); d.cornice(g, 0, g.long, 18.4, { out: 0.55, h: 0.8, ends: [1, 1], m: TRIM }); d.balustrade(g, 0.3, g.long - 0.3, 18.4, 19.3, { gap: 0.5 }); for (const t of [0.09, 0.91]) d.pilaster(g, g.long * t, 0.9, 13, 17.5, { out: 0.35, cap: "ionic", m: STONE, trim: TRIM }); }
    k.lid(LEAD, q, 18.42); }

  // ---------- The clock tower ----------
  { const c = [-30, -1], sq = (r) => box(c[0] - r, c[0] + r, c[1] - r, c[1] + r);
    for (const f of around(sq(4.9))) {
      k.wall(STONE, f, 0, f.long, 24, 43.6, 0, [30, 35, 40].map((y) => d.hole(f, f.long / 2, 0.9, y, y + 2, { cols: 2, rows: 3 }))); for (const t of [0.09, 0.91]) k.block(STONE, f, f.long * t - 0.85, f.long * t + 0.85, 24, 43, 0, 0.22);
      d.band(f, 0, f.long, 33.2, 33.6, 0.2, TRIM, [1, 1]); d.cornice(f, 0, f.long, 44.4, { out: 0.8, h: 1.1, teeth: 0.7, ends: [1, 1], m: TRIM });
    }
    k.lid(LEAD, sq(4.9), 44.4);
    // The clocks, with a pair of columns and a figure at each corner.
    for (const f of around(sq(3.9))) {
      const u = f.long / 2; k.wall(STONE, f, 0, f.long, 44.4, 54.4, 0, [d.hole(f, u, 1.8, 45.2, 47.6, { cols: 2, rows: 3, arch: true })]);
      for (const t of [0.1, 0.24, 0.76, 0.9]) d.column(f, f.long * t, 0.35, 45, 53, 0.38, { cap: "ionic", m: STONE, trim: TRIM });
      d.cornice(f, -0.4, f.long + 0.4, 54.4, { out: 0.95, h: 1.3, teeth: 0.6, ends: [1, 1], m: TRIM }); d.pediment(f, u, 2.6, 53.6, 1.5, 0, 0.6, { curved: true, out: 0.4, thick: 0.45, m: STONE });
      k.hoop(M.gold, f, [u, 50.6], [[1.85, 0.05], [1.85, 0.3], [1.6, 0.3], [1.6, 0.2]], 28); k.hoop(FACE, f, [u, 50.6], [[1.6, 0.21], [0.01, 0.21]], 28);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.hoop(M.gold, f, [u + 1.3 * cos(a), 50.6 + 1.3 * sin(a)], [[0.15, 0.26], [0.01, 0.26]], 6); }
      for (const [a, l] of [[PI / 3, 0.8], [2.4, 1.2]]) d.s.quad(M.gold, f.at(u - 0.07, 50.6, 0.3), f.at(u + 0.07, 50.6, 0.3), f.at(u + cos(a) * l + 0.04, 50.6 + sin(a) * l, 0.3), f.at(u + cos(a) * l - 0.04, 50.6 + sin(a) * l, 0.3));
      const [x, y] = f.plan(-0.7, 0.7); d.figure(x, y, 44.4, 4.4, TRIM); d.urn(...f.plan(-0.2, 0.2), 54.5, 2.2);
    }
    k.lid(LEAD, sq(4.6), 54.5);
    // Round stages that get smaller, each with its own columns.
    for (const [r, y0, y1, count] of [[2.9, 54.4, 60.6, 8], [2, 61.6, 65.8, 8]]) { const plan = arc(c, r - 0.5, 22.5, 337.5, 7); d.drum(STONE, plan, y0, y1, (f) => d.hole(f, f.long / 2, f.long * 0.42, y0 + 1, y1 - 1, { arch: true, cols: 2, rows: 4, deep: 0.2 })); d.ring(...c, r, y0, y1 - 0.4, count, r * 0.1, { m: STONE, cap: "plain" }); k.turned(TRIM, ...c, [[r + 0.3, y1 - 0.4], [r + 0.55, y1], [r + 0.55, y1 + 0.3], [r * 0.72, y1 + 1]], 16); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; d.urn(c[0] + (r + 0.25) * cos(a), c[1] + (r + 0.25) * sin(a), y1 + 0.3, r * 0.45); } }
    d.dome(LEAD, ...c, 1.55, 66.7, 2.2, { ribs: 8, stop: 0.9, wide: 0.12, n: 16 }); k.turned(TRIM, ...c, [[0.6, 68.6], [0.5, 69.6], [0.75, 69.8], [0.4, 70.4], [0.16, 71], [0.05, 72.3]], 10); }
}

await landmark(cityHall, {
  id: "city-hall", name: "Cardiff City Hall", building: "r11222910", replaces: ["w810111820", "w817977682"], at: [51.48527, -3.17879], zero: ZERO, turn: 36.7, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  notes: "Drawn in code by site/scripts/art/cardiff-city-hall.mjs. The plan and the heights are measured from the laser scan of November 2020. The windows, columns, sculptures and colors are estimated from photos.",
});
