// Draws UCL's main building around its front court: Wilkins's portico and dome, the long ranges beside them, and the wings with their round bays.
//   node site/scripts/art/london-ucl.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
// The parts of 1923 and later are plain on purpose, because their designs may still be protected. See "Copyright and names" in docs/reviewing.md.
import { M, arc, around, bays, box, grow, landmark, mix, moved, side } from "./london-kit.mjs";

const ZERO = 26.79, LOW = 24.5, COURT = 27.1, BAND = 32.4, FLOOR = 31.9, TOP = 40.8; // The map's ground, the foot of the walls, the court, the ledge over the ground floor, the portico's floor, and the walls' top.
const B = { ...M, stone: "stone #d5cfc0", trim: "stone #dfd9cb", dark: "stone #b7b0a1", lead: "lead #959b9f", green: "copper #7f9f92", back: "brick #a99a7e", door: "paint #26282b" };
const PLAIN = "stone #cbc5b6";

await landmark((d) => {
  const { k } = d;
  /** One front in Wilkins's order: small windows below a ledge, tall ones between flat piers above it, and a ledge along the top. */
  const front = (a, b, n, { ends = [0, 0], top = TOP, m = B.stone, skip = [], piers = true, doors = [] } = {}) => {
    const f = side(a, b), at = bays(0, f.long, n), w = f.long / n; d.front(f, 0, f.long, LOW, top, [{ y: [28.9, 31], w: 1.45, at, skip: [...skip, ...doors], cols: 4, rows: 4, frame: 0.12, out: 0.08, m: B.trim }, { y: [34.2, 37.1], w: 1.55, at, skip, cols: 3, rows: 4, frame: 0.2, hood: "flat", m: B.trim }], { m, extra: doors.map((i) => d.hole(f, at[i], 1.6, COURT - 0.5, 30.6, { fill: d.plain(B.door) })) });
    d.band(f, 0, f.long, COURT - 1, 27.9, 0.12, B.dark, ends); d.band(f, 0, f.long, BAND, 32.95, 0.2, B.trim, ends); d.band(f, 0, f.long, 39.15, 39.45, 0.14, B.trim, ends); d.cornice(f, 0, f.long, top, { out: 0.6, h: 0.75, m: B.trim, ends });
    if (piers) for (let i = 0; i <= n; i++) d.pilaster(f, Math.min(f.long - 0.4, Math.max(0.4, i * w)), 0.78, 32.95, 39.15, { m, trim: B.trim, out: 0.16 }); d.courses(m, f, 0, f.long, 28, 32.3, { pitch: 0.55, out: 0.03, joint: 0.03, holes: at.map((u) => ({ u0: u - 0.95, u1: u + 0.95, y0: 27, y1: 31.4 })) });
    return f;
  };
  /** A wall with rows of windows and no moldings, for the backs. */
  const rear = (a, b, top, m = B.back) => { const f = side(a, b), at = bays(0, f.long, Math.max(1, Math.round(f.long / 3.8))); d.front(f, 0, f.long, LOW, top, [{ y: [28.8, 31.2], w: 1.4, at, frame: 0 }, { y: [34, 37], w: 1.4, at, frame: 0 }], { m }); d.curb(B.trim, f, 0, f.long, top - 0.25, top, -0.4, 0.08); };
  /** A plain later part: smooth walls with simple dark panes. */
  const plain = (plan, top, roof = top - 0.3) => { for (const f of around(plan)) { k.pane(PLAIN, f, 0, f.long, LOW, top, 0); if (f.long > 5) for (const [y0, y1] of [[28.7, 31], [34, 37]]) for (const u of bays(0.5, f.long - 0.5, Math.max(1, Math.round(f.long / 3.8)))) k.pane(B.glass, f, u - 0.7, u + 0.7, y0, y1, 0.03); } k.lid(B.lead, plan, roof); };

  // ---------- The long ranges on both sides of the portico ----------
  for (const [v0, v1, n] of [[17.3, 50.7, 10], [-46.4, -14.5, 9]]) {
    front([-7.6, v1], [-7.6, v0], n, { doors: [v0 > 0 ? n - 2 : 1] }); rear([8.9, v0 > 0 ? 13.6 : v0], [8.9, v0 > 0 ? v1 : -10.5], 41.4); const [a, b] = v0 > 0 ? [13.4, v1] : [v0, -12.4];
    d.deck(B.lead, box(-7.9, 8.9, a, b), [], 40.85);
    // Two long rooflights, with a row of small panes over the front.
    for (const [u0, u1] of [[-5.6, -1.2], [3.4, 8.4]]) { d.box(B.green, u0, u1, a, b, 40.8, 42.05); d.box(B.lead, u0 - 0.25, u1 + 0.25, a, b, 42.05, 42.3); for (const f of [side([u0, b], [u0, a]), side([u1, a], [u1, b])]) for (const u of bays(0, f.long, Math.round(f.long / 1.15))) k.pane(B.glass, f, u - 0.45, u + 0.45, 41.1, 41.95, 0.03); }
  }
  for (const [a, b] of [[17.3, 13.4], [-12.4, -14.5]]) k.pane(B.stone, side([-7.6, a], [-7.6, b]), 0, a - b, LOW, TOP, 0);

  // ---------- The portico: ten columns across, three deep, under a wide gable ----------
  { const u = -15.4, v0 = -12.2, v1 = 13.2, c = (v0 + v1) / 2, base = [[-7.6, v0], [-7.6, v1], [u, v1], [u, v0]], at = Array.from({ length: 10 }, (_, i) => mix(v1 - 0.85, v0 + 0.85, i / 9));
    for (const f of [side([u, v1], [u, v0]), side([u, v0], [-7.6, v0]), side([-7.6, v1], [u, v1])]) { k.pane(B.stone, f, 0, f.long, LOW, FLOOR, 0); d.band(f, 0, f.long, FLOOR - 0.35, FLOOR, 0.15, B.trim, [1, 1]); d.courses(B.stone, f, 0, f.long, 27.2, FLOOR - 0.4, { pitch: 0.6, out: 0.04, joint: 0.03 }); }
    k.lid(B.trim, [...base].reverse(), FLOOR); const f = side([u, v1], [u, v0]), g = [[v0, -1], [v1, 1]];
    const col = (x, v) => { const s = side([x, v + 1], [x, v - 1]); d.column(s, 1, 0, FLOOR, 41.3, 0.6, { cap: "leaf", m: B.stone, trim: B.trim, n: 20 }); for (let i = 0; i < 20; i++) { const t = ((i + 0.5) / 20) * 2 * Math.PI, p = (r, y) => [x + Math.cos(t) * r, v + Math.sin(t) * r, y]; d.bar(B.trim, p(0.585, 32.9), p(0.5, 39.8), 0.035, 0.05); } };
    for (const v of at) col(u + 0.85, v); for (const x of [u + 3.45, u + 6.05]) for (const v of [at[0], at[9]]) col(x, v);
    // The wall behind, with its great door.
    const wall = side([-7.6, v1], [-7.6, v0]), m = wall.long / 2; d.front(wall, 0, wall.long, FLOOR, 41.3, [], { m: B.stone, extra: [d.hole(wall, m, 2.3, FLOOR, 36.4, { fill: d.plain(B.door), deep: 0.5 })] }); d.dress(wall, { u0: m - 1.15, u1: m + 1.15, y0: FLOOR, y1: 36.4 }, 0, { frame: 0.4, hood: "flat", sill: false, m: B.trim, out: 0.2 }); for (const v of at) d.pilaster(wall, v1 - v, 1, FLOOR, 41.3, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.2 }); for (const y of [33.1, 38.4]) d.band(wall, 0, wall.long, y, y + 0.18, 0.08, B.trim);
    d.face(B.trim, [0, -1, 0], ...[[-7.6, v0], [-7.6, v1], [u + 0.2, v1 - 0.2], [u + 0.2, v0 + 0.2]].map(([x, v]) => [x, 41.3, -v]));
    for (const s of [side([u + 0.2, v1 - 0.2], [u + 0.2, v0 + 0.2]), side([u + 0.2, v0 + 0.2], [-7.6, v0 + 0.2]), side([-7.6, v1 - 0.2], [u + 0.2, v1 - 0.2])]) { k.pane(B.stone, s, 0, s.long, 41.3, 43.9, 0); d.band(s, 0, s.long, 42, 42.15, 0.08, B.trim, [1, 1]); d.band(s, 0, s.long, 42.35, 42.5, 0.14, B.trim, [1, 1]); d.cornice(s, 0, s.long, 43.9, { out: 0.75, h: 0.75, teeth: 0.42, m: B.trim, ends: [1, 1] }); }
    d.pediment(moved(f, -0.2), m, 12.5, 43.9, 2.6, -1, 0, { m: B.stone, trim: B.trim, thick: 0.5, out: 0.7, teeth: 0.6 }); d.ridged(B.lead, u + 0.4, -3.6, v0 + 0.1, v1 - 0.1, 43.95, 46.5, { wall: B.stone, over: 0.5 });
    d.pole(u + 0.6, c, 46.6, 54.5);
    // Steps up from a terrace, and two flights down to the court between stone blocks.
    d.steps(f, 0.4, f.long - 0.4, 30.4, FLOOR, 0, 0.36, B.trim); const t = side([-22.6, 11.2], [-22.6, -8.2]), e = side([-18, 15.6], [-18, -12.2]); k.lid(B.dark, [[-22.6, -8.2], [-15.4, -8.2], [-15.4, 11.2], [-22.6, 11.2]], 30.35); k.lid(B.dark, [[-18.6, -12.2], [-15.4, -12.2], [-15.4, 15.6], [-18.6, 15.6]], 30.36);
    for (const s of [side([-15.4, 15.6], [-18.6, 15.6]), side([-18.6, -12.2], [-15.4, -12.2]), side([-15.4, 13], [-15.4, 15.6])]) k.pane(B.stone, s, 0, s.long, LOW, 30.36, 0);
    d.box(B.stone, -23.4, -22.4, -4.4, 7.4, LOW, 30.9); d.box(B.trim, -23.5, -22.3, -4.5, 7.5, 30.9, 31.08);
    for (const [p, q] of [[-12.7, -8.2], [11.2, 15.8], [-5.4, -3.9], [6.9, 8.4]]) { const o = Math.abs(p - q) < 2 ? [-24.3, -21.4] : [-24.3, -18]; d.box(B.stone, ...o, p, q, LOW, 30.85); d.box(B.trim, o[0] - 0.12, o[1] + 0.12, p - 0.12, q + 0.12, 30.85, 31.1); }
    for (const [p, q] of [[-8.2, -5.4], [8.4, 11.2]]) d.steps(side([-22.4, q], [-22.4, p]), 0, q - p, COURT, 30.35, -4.4, 0.36, B.trim); k.pane(B.stone, t, 0, t.long, LOW, 30.35, 0); void e; void g; }

  // ---------- The middle and the dome ----------
  d.box(B.stone, -7.6, 9.2, -12.2, 13.5, LOW, 41.6); for (const f of around(box(-7.6, 9.2, -12.2, 13.5))) d.curb(B.trim, f, 0, f.long, 41.6, 42.2, -0.4, 0.15);
  d.prism(B.stone, B.lead, [[9.2, -10.4], [13, -6.6], [13, 9.6], [9.2, 13.4]], LOW, 43.1);
  { const [u, v] = [0.8, 0.9], n = 24, foot = arc([u, v], 7, 0, 345, 23); d.drum(B.stone, foot, 41.5, 47, (f) => d.hole(f, f.long / 2, 0.95, 44.2, 46.3, { cols: 2, rows: 3, deep: 0.2 })); for (const f of around(foot)) { d.band(f, 0, f.long, 43.5, 43.8, 0.12, B.trim, [0.13, 0.13]); d.cornice(f, 0, f.long, 47.2, { out: 0.45, h: 0.6, m: B.trim, ends: [0.13, 0.13] }); } k.lid(B.lead, foot, 47.2);
    d.prism(B.lead, B.lead, arc([u, v], 6.7, 0, 345, 23), 47.1, 47.7); d.dome(B.lead, u, v, 6.45, 47.7, 7.8, { ribs: n, rib: "lead #7f868b", stop: 0.84, n: 48, wide: 0.2 });
    d.prism(B.lead, B.lead, arc([u, v], 1.75, 0, 345, 23), 55, 55.7); d.prism(B.glass, null, arc([u, v], 1.05, 0, 330, 11), 55.7, 57.9); d.ring(u, v, 1.25, 55.7, 57.8, 10, 0.13, { m: B.trim, sides: 8 }); d.prism(B.trim, B.lead, arc([u, v], 1.5, 0, 345, 23), 57.8, 58.2); d.dome(B.lead, u, v, 1.3, 58.2, 0.7, { n: 20, steps: 4, stop: 0.9 }); }
  // The library behind it, with lower rooms on both sides.
  for (const [a, b] of [[[9.4, -5.6], [41, -5.6]], [[41, 8.7], [9.4, 8.7]]]) { const f = side(a, b); d.front(f, 0, f.long, LOW, 41.8, [{ y: [36, 39.8], w: 1.5, at: bays(3.6, f.long, 7), arch: true, frame: 0 }], { m: B.back }); d.curb(B.trim, f, 0, f.long, 41.6, 41.9, -0.4, 0.14); } d.ridged(B.lead, 9.4, 41, -5.6, 8.7, 41.8, 45.4, { wall: B.back }); k.pane(B.back, side([41, -5.6], [41, 8.7]), 0, 14.3, LOW, 41.8, 0);
  for (const p of [box(13, 41, 8.7, 13.6), box(13, 41, -10.5, -5.6)]) { for (const f of around(p)) d.front(f, 0, f.long, LOW, 34.8, f.long > 9 ? [{ y: [29, 32.4], w: 1.4, at: bays(0, f.long, 8), frame: 0 }] : [], { m: B.back }); k.lid(B.lead, p, 34.7); }

  // ---------- The wings north and south of the court, each with a round bay ----------
  for (const e of [1, -1]) {
    const p = e > 0 ? { v: 52.3, w: 51, c: 51.1, back: 66.9, end: -7.7 } : { v: -50.4, w: -49.4, c: -49.4, back: -65.9, end: -10.1 }, run = (a, b, v, n, o) => (e > 0 ? front([a, v], [b, v], n, o) : front([b, v], [a, v], n, o));
    run(-62.9, -45.4, p.v, 5); run(-45.4, -39.5, p.w, 2); run(-30.9, -25.2, p.w, 2); run(-25.2, p.end, p.v, 5);
    for (const u of [-45.4, -25.2]) { const s = (u < -30) === e > 0 ? side([u, p.v], [u, p.w]) : side([u, p.w], [u, p.v]); k.pane(B.stone, s, 0, s.long, LOW, TOP, 0); }
    // The round bay: slim columns between tall windows, and a low roof.
    const bow = e > 0 ? arc([-35.2, p.c], 4.35, 180, 360, 7) : arc([-35.2, p.c], 4.35, 0, 180, 7); bow.slice(0, -1).forEach((a, i) => { const f = side(a, bow[i + 1]), c = f.long / 2; d.front(f, 0, f.long, LOW, 42.3, [{ y: [28.9, 31], w: 1.05, at: [c], cols: 3, rows: 4, frame: 0 }, { y: [33.9, 37.5], w: 1.1, at: [c], cols: 2, rows: 4, frame: 0.14, m: B.trim }], { m: B.stone }); d.band(f, 0, f.long, COURT - 1, 27.9, 0.12, B.dark, [0.22, 0.22]); d.band(f, 0, f.long, BAND, 32.95, 0.2, B.trim, [0.22, 0.22]); d.band(f, 0, f.long, 39.2, 39.5, 0.35, B.trim, [0.22, 0.22]); d.cornice(f, 0, f.long, TOP, { out: 0.7, h: 0.75, m: B.trim, ends: [0.22, 0.22] }); d.curb(B.stone, f, 0, f.long, TOP, 42.3, -0.35, 0); d.curb(B.trim, f, 0, f.long, 42.3, 42.5, -0.4, 0.1); if (i) d.column(f, 0, 0.12, 32.95, 39.2, 0.3, { cap: "leaf", m: B.stone, trim: B.trim, n: 12 }); });
    k.lid(B.lead, bow, 41.9);
    // Roofs that rise from a gutter toward the back, with rooflights.
    const u0 = -62.9, u1 = p.end, z = e > 0 ? [41, 42.2, 43.5, 44.2] : [41, 41.7, 40.6, 42.6], y = [p.v, p.v + e * 5, p.v + e * 6.2, p.back]; for (let i = 0; i < 3; i++) d.roof(B.lead, [u0, y[i], z[i]], [u1, y[i], z[i]], [u1, y[i + 1], z[i + 1]], [u0, y[i + 1], z[i + 1]]); d.roof(B.lead, [-45.4, p.w, 40.9], [-25.2, p.w, 40.9], [-25.2, p.v, 41], [-45.4, p.v, 41]);
    if (e > 0) rear([p.end, p.back], [u0, p.back], 44.4); else rear([u0, p.back], [p.end, p.back], 42.8); for (const u of bays(u0 + 3, u1 - 3, 7)) d.box(B.glass, u - 1.6, u + 1.6, p.back - (e > 0 ? 6.5 : -3.5), p.back - (e > 0 ? 3.5 : -6.5), 42, e > 0 ? 44.4 : 42.9);
    d.chimney(-38, p.back - e, 2.6, 1.1, 41, e > 0 ? 46.6 : 45, { m: B.back, cap: B.trim, pots: 4 });
  }

  // ---------- The northwest wing, on Gower Street ----------
  { const u0 = -79.5, u1 = -62.9; front([u0, 83.2], [u0, 20.9], 17); front([u1, 20.7], [u1, 52.3], 9); rear([u1, 66.9], [u1, 81.1], 41.2); rear([u1, 81.1], [u0, 83.2], 41.2);
    const x = [u0, -73.6, -69.2, u1]; d.roof(B.lead, [x[0], 20.5, 40.9], [x[1], 20.5, 43.5], [x[1], 83.2, 43.5], [x[0], 83.2, 40.9]); d.roof(B.lead, [x[1], 20.5, 43.5], [x[2], 20.5, 43.5], [x[2], 82.4, 43.5], [x[1], 83.2, 43.5]); d.roof(B.lead, [x[2], 20.5, 43.5], [x[3], 20.5, 40.9], [x[3], 81.1, 40.9], [x[2], 82.4, 43.5]); for (const v of bays(23, 80, 9)) d.box(B.glass, -72.8, -70, v - 2, v + 2, 43.4, 43.95);
    // Its pavilion beside the gate.
    const T = 43.6, q = box(-80.7, -61.3, 13.1, 20.9); front([-80.7, 20.9], [-80.7, 13.1], 2, { top: T, ends: [1, 1] }); front([-80.7, 13.1], [-61.3, 13.1], 5, { top: T, ends: [1, 1], doors: [2] }); front([-61.3, 13.1], [-61.3, 20.9], 2, { top: T, ends: [1, 1] }); front([-61.3, 20.9], [-80.7, 20.9], 5, { top: T, ends: [1, 1], skip: [0, 1, 2, 3, 4], piers: false }); k.lid(B.lead, q, 44); for (const f of around(q)) d.parapet(f, 0, f.long, T, 44.6, { m: B.stone, cap: B.trim }); }

  // ---------- Plain: the southwest wing of 1923, and the two corner blocks rebuilt around 1950 ----------
  plain(box(-79.7, -62.6, -74.7, -17), 41.2, 40.9); { const [a, b] = [-74.6, -17]; d.roof(B.lead, [-79.6, a, 40.95], [-71, a, 44.2], [-71, b, 44.2], [-79.6, b, 40.95]); d.roof(B.lead, [-71, a, 44.2], [-62.7, a, 41], [-62.7, b, 41], [-71, b, 44.2]); d.face(PLAIN, [0, 0, 1], [-79.6, 40.95, 74.6], [-62.7, 41, 74.6], [-71, 44.2, 74.6]); }
  plain(box(-80.7, -61.5, -17, -9.4), 44.6, 44.2);
  plain([[-11.4, -67.4], [9.5, -66.1], [13.3, -60.9], [13.2, -46.3], [-7.7, -46.4], [-10.1, -49.7], [-11.4, -58.1]], 43.9, 43.6); d.box(PLAIN, -4, 5, -63, -53.5, 43.5, 45.3); d.box(PLAIN, -0.5, 4, -62, -57, 45, 47.1);
  plain([[-7.7, 50.7], [14.2, 50.7], [14.3, 63], [8.7, 69.1], [-7.6, 69.2]], 41.2, 40.9); d.box(PLAIN, -7.6, 13.6, 54.8, 68.6, 40.8, 44); d.box(PLAIN, -2.8, 4.8, 59.2, 66.4, 43.8, 47.2);
}, {
  zero: ZERO, turn: 34.31, building: "w680050665", replaces: ["w680050665", "r11627754", "w877709709", "w877709713", "w50059489", "w50059492", "w50059493", "w50059498"], id: "ucl-main-building", name: "UCL Main Building", at: [51.524722, -0.133513], notes: "Plan and heights are from the Environment Agency's laser scan. The portico and the ranges beside it are estimated from photos. The wings and the backs repeat the same windows. The southwest wing and the two corner blocks are plain on purpose, because their designs may still be protected.",
});
