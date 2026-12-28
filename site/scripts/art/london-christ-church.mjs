// Draws Christ Church Spitalfields: Nicholas Hawksmoor's porch with its great arch, the broad tower, and the tall spire.
//   node site/scripts/art/london-christ-church.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, railing, side } from "./london-parts.mjs";

const ZERO = 14.75, G = 14.6, FLOOR = 16.6, C = [-16.5, 1.95]; // The map's ground, the pavement, the porch floor, and the middle of the spire.
const B = { ...M, stone: "stone #d8d4c8", trim: "stone #e4e0d5", foot: "ashlar #c9c4b6" };
const { cos, sin, PI } = Math;

await landmark((d) => {
  const { k } = d, [cu, cv] = C, walls = (a, b, c, e) => around(box(a, b, c, e));
  const niche = (f, u, w, y0, y1) => { const h = { u0: u - w / 2, u1: u + w / 2, y0, y1, arch: true, deep: 0.35, side: B.trim, fill: d.plain(B.foot)(f) }; return h; }, frame = (f, h, o = {}) => d.dress(f, h, 0, { m: B.trim, sill: true, frame: 0.18, ...o });
  const eye = (f, u, y, r) => { k.hoop(B.trim, f, [u, y], [[r + 0.25, 0], [r + 0.25, 0.14], [r, 0.14], [r, 0.02]], 18); k.hoop(B.glass, f, [u, y], [[r, 0.02], [0.01, 0.02]], 18); for (const e of [0, 1]) k.s.bar(B.white, f.at(u - (e ? 0 : r), y - (e ? r : 0), 0.04), f.at(u + (e ? 0 : r), y + (e ? r : 0), 0.04), -0.035, 0.035); };

  // ---------- The porch: four columns on tall blocks, and a round vault over the way in ----------
  {
    const f = side([-26.4, 9.25], [-26.4, -5.35]), L = f.long, c = L / 2, cols = [1, 4.35, L - 4.35, L - 1], R = 2.35, Y = 30.7, SP = 30.5;
    d.box(B.foot, -26.6, -20, -5.6, 9.5, 11, FLOOR); d.steps(side([-26.6, 7.8], [-26.6, -3.9]), 0, 11.7, G, FLOOR, 0, 0.34, B.foot); for (const v of [8.6, -4.8]) d.box(B.foot, -30.8, -26.4, v - 0.7, v + 0.7, 11, FLOOR + 0.5);
    for (const u of cols) { k.block(B.trim, f, u - 0.92, u + 0.92, FLOOR - 1, 18.7, -1.95, -0.1); d.cornice(f, u - 0.92, u + 0.92, 19, { from: -0.1, out: 0.14, h: 0.3, m: B.trim }); d.column(f, u, -1, 18.9, 28.1, 0.62, { m: B.stone, trim: B.trim, n: 20 }); } // Doric columns.
    for (const u of [1, L - 1]) { d.pilaster(f, u, 1.2, 18.9, 28.1, { from: -6.4, out: 0.5, m: B.stone, trim: B.trim }); d.column(f, u, -4.6, 18.9, 28.1, 0.6, { m: B.stone, trim: B.trim, n: 16 }); k.block(B.trim, f, u - 0.92, u + 0.92, FLOOR - 1, 18.9, -5.5, -3.7); }
    // The beams on both sides of the vault, and the vault itself.
    for (const [a, b] of [[0, c - R], [c + R, L]]) {
      d.curb(B.stone, f, a, b, 28.1, 29.7, -5.6, -0.25); k.s.quad(B.stone, f.at(a, 28.1, -5.6), f.at(b, 28.1, -5.6), f.at(b, 28.1, -0.25), f.at(a, 28.1, -0.25)); d.cornice(f, a, b, Y, { from: -0.25, out: 0.75, h: 1.1, m: B.trim, teeth: 0.7, ends: a ? [0, 1] : [1, 0] }); k.lid(B.lead, [f.plan(a, -0.25), f.plan(b, -0.25), f.plan(b, -6), f.plan(a, -6)], Y);
      const w = a ? side(f.plan(L, -0.25), f.plan(L, -6)) : side(f.plan(0, -6), f.plan(0, -0.25)); k.pane(B.stone, w, 0, w.long, 28.1, 29.7, 0); d.cornice(w, 0, w.long, Y, { out: 0.75, h: 1.1, m: B.trim, teeth: 0.7, ends: a ? [1, 0] : [0, 1] });
    }
    k.hoop(B.trim, f, [c, SP], [[R + 0.75, -6], [R + 0.75, 0.3], [R + 0.45, 0.45], [R, 0.45], [R, -6]], 28, 0, 0.5);
    // The wall behind it: a great door, side doors, and windows above.
    const w = side(f.plan(0, -6.4), f.plan(L, -6.4)), holes = [d.hole(w, c, 2.3, FLOOR - 0.05, 21.6, { arch: true, deep: 0.5, fill: d.plain(B.door) }), ...[3, L - 3].flatMap((u) => [d.hole(w, u, 1.4, FLOOR - 0.05, 20.3, { arch: true, deep: 0.4, fill: d.plain(B.door) }), d.hole(w, u, 1.3, 22.6, 27, { arch: true, cols: 3, rows: 5 })]), d.hole(w, c, 1.6, 24, 28.6, { arch: true, cols: 3, rows: 5 })];
    k.wall(B.stone, w, 0, L, 11, 34.6, 0, holes); for (const h of holes) frame(w, h, { key: 0.35, sill: h.y0 > 20 }); for (const u of [c - 2.6, c + 2.6]) d.pilaster(w, u, 0.75, FLOOR, 30.4, { m: B.stone, trim: B.trim });
  }

  // ---------- The tower: two broad slabs with a hollow between them ----------
  for (const [a, b, faces] of [[-20.8, -18.4, 3], [-14.4, -12.1, 1]]) {
    for (const [i, f] of walls(a, b, -5.25, 9.1).entries()) {
      const L = f.long, c = L / 2, front = i % 2; const holes = front ? (i === faces ? [d.hole(f, c, 2.7, 37.8, 46.9, { arch: true, deep: 0.6, fill: () => (h, e) => { k.pane(B.door, f, h.u0, h.u1, h.y0, h.y1, e); for (let y = h.y0 + 0.4; y < h.y1; y += 0.5) k.block("metal #55585a", f, h.u0, h.u1, y, y + 0.18, e, e + 0.3); } }), ...[2.35, L - 2.35].flatMap((u) => [niche(f, u, 1.25, 36.3, 38.7), niche(f, u, 1.25, 40, 43)])] : []) : [];
      k.wall(B.stone, f, 0, L, front ? 30 : 26, 49.4, 0, holes); for (const h of holes) frame(f, h, h.u1 - h.u0 > 2 ? { frame: 0.4, sill: false } : { frame: 0.12 }); if (i === faces) { eye(f, c, 36, 0.62); for (const u of [2.35, L - 2.35]) for (const g of [-1.35, 1.35]) d.pilaster(f, u + g, 0.55, 35, 44.4, { m: B.stone, trim: B.trim, out: 0.14 }); k.block(B.trim, f, c - 1.7, c + 1.7, 37.3, 37.7, 0, 0.25); }
      for (const [p, q] of front && i === faces ? [[0, c - 1.75], [c + 1.75, L]] : [[0, L]]) d.cornice(f, p, q, 45.1, { out: 0.4, h: 0.6, m: B.trim, teeth: 0.55, ends: [p ? 0 : 1, q === L ? 1 : 0] });
      d.band(f, 0, L, 34.2, 35, 0.3, B.trim, [1, 1]); d.cornice(f, 0, L, 50, { out: 0.6, h: 0.7, m: B.trim, ends: [1, 1] }); for (let u = 0.5; u < L - 0.4; u += 0.95) k.block(B.trim, f, u, u + 0.6, 48.3, 48.95, 0, 0.06); // A row of small panels under the ledge.
    }
    k.lid(B.lead, box(a, b, -5.25, 9.1), 50);
  }
  for (const f of [side([-18.5, -2], [-14.3, -2]), side([-14.3, 5.9], [-18.5, 5.9])]) { const h = d.hole(f, f.long / 2, 1.7, 37.8, 46, { arch: true, fill: d.plain(B.door) }); k.wall(B.stone, f, 0, f.long, 30, 49.4, 0, [h]); frame(f, h); d.cornice(f, 0, f.long, 50, { out: 0.4, h: 0.7, m: B.trim }); } k.lid(B.lead, box(-18.5, -14.3, -2, 5.9), 50);
  d.box(B.stone, -21, -12, -5.3, 9.2, 30, 34.2);

  // ---------- The clock stage, a smaller stage, and the spire ----------
  const four = (h) => around(box(cu - h, cu + h, cv - h, cv + h));
  for (const f of four(3.55)) {
    const c = f.long / 2, h = d.hole(f, c, 1.5, 54.2, 56.4, { arch: true, deep: 0.5, fill: d.plain(B.door) }); k.wall(B.stone, f, 0, f.long, 49.9, 56.4, 0, [h]); frame(f, h, { sill: false }); for (const u of [0.85, f.long - 0.85]) { k.block(B.stone, f, u - 0.85, u + 0.85, 50, 56.3, 0, 0.4); k.block(B.trim, f, u - 0.95, u + 0.95, 53.6, 54, 0, 0.55); } for (const [y, o] of [[50, 1], [50.6, 0.65], [51.2, 0.4]]) k.block(B.stone, f, -o + 0.3, f.long + o - 0.3, y, y + 0.6, 0, o);
    k.hoop(B.trim, f, [c, 52.6], [[1.42, 0.1], [1.42, 0.5], [1.25, 0.5]], 24); k.hoop(B.white, f, [c, 52.6], [[1.28, 0.42], [0.01, 0.42]], 24); k.hoop(B.door, f, [c, 52.6], [[1.24, 0.42], [1.24, 0.46], [0.92, 0.46], [0.92, 0.42]], 24); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; k.s.bar(B.white, f.at(c + 0.96 * cos(a), 52.6 + 0.96 * sin(a), 0.47), f.at(c + 1.2 * cos(a), 52.6 + 1.2 * sin(a), 0.47), -0.04, 0.04); } for (const [a, l] of [[1.15, 0.55], [2.6, 0.85]]) k.s.bar(B.door, f.at(c, 52.6, 0.45), f.at(c + l * cos(a), 52.6 + l * sin(a), 0.45), -0.05, 0.05);
    for (const [p, q] of [[0, 1.7], [f.long - 1.7, f.long]]) d.cornice(f, p, q, 57, { from: 0.4, out: 0.45, h: 0.6, m: B.trim, ends: [p ? 0 : 1, p ? 1 : 0] }); k.pane(B.stone, f, 1.7, f.long - 1.7, 56.3, 57, 0); k.hoop(B.trim, f, [c, 55.65], [[1.45, 0], [1.45, 0.75], [1.1, 0.75], [1.1, 0]], 16, 0, 0.5);
  }
  k.lid(B.stone, box(cu - 3.9, cu + 3.9, cv - 3.9, cv + 3.9), 57);
  for (const f of four(2.9)) { const c = f.long / 2, h = d.hole(f, c, 0.8, 58.4, 60.2, { arch: true, deep: 0.4, fill: d.plain(B.door) }); k.wall(B.stone, f, 0, f.long, 56.9, 61, 0, [h]); frame(f, h, { sill: false }); for (const u of [1.15, f.long - 1.15]) { const g = niche(f, u, 0.6, 58.6, 59.9); k.block(B.foot, f, g.u0, g.u1, g.y0, g.y1, 0, 0.03); frame(f, g, { frame: 0.1 }); } k.block(B.trim, f, -0.1, f.long + 0.1, 57, 57.6, 0, 0.3); d.cornice(f, 0, f.long, 61.6, { out: 0.45, h: 0.6, m: B.trim, ends: [1, 1] }); } k.lid(B.stone, box(cu - 2.95, cu + 2.95, cv - 2.95, cv + 2.95), 61.6);
  { const n = 8, ring = (r) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) * 2 * PI) / n; return [cu + (r / cos(PI / n)) * cos(a), cv + (r / cos(PI / n)) * sin(a)]; }), lv = [[2.75, 61.5], [2.35, 62.6], [2.05, 63.8], [0.3, 80.4]]; for (let i = 0; i + 1 < lv.length; i++) d.slopes(B.stone, ring(lv[i][0]), lv[i][1], ring(lv[i + 1][0]), lv[i + 1][1]); ring(2.05).forEach((p, i) => d.bar(B.trim, [...p, 63.8], [...ring(0.3)[i], 80.4], 0.09, 0.1)); d.ball(cu, cv, 80.3, 0.42, B.gold); d.bar(B.gold, [cu, cv, 81.2], [cu, cv, 83.2], 0.06); d.bar(B.gold, [cu, cv - 0.6, 82.5], [cu, cv + 0.6, 82.5], 0.06); }

  // ---------- The church ----------
  const W = -18.2, E = 26.6, S = -10.1, N = 13.4;
  for (const [i, f] of [side([W, S], [E, S]), side([E, N], [W, N])].entries()) {
    const at = bays(1.2, f.long - 0.8, 9), lower = at.map((u) => d.hole(f, u, 1.5, 17.4, 19.9, { arch: true, cols: 3, rows: 3 })), upper = at.map((u) => d.hole(f, u, 1.7, 22, 26.8, { arch: true, cols: 3, rows: 6 })); k.wall(B.stone, f, 0, f.long, 11, 30.8, 0, [...lower, ...upper]); for (const h of upper) frame(f, h, { frame: 0.3, key: 0.3 }); for (const h of lower) frame(f, h, { frame: 0.22 }); for (const u of at) eye(f, u, 28.6, 0.6);
    k.block(B.foot, f, 0, f.long, 11, 16.8, 0, 0.2); d.band(f, 0, f.long, 20.8, 21.2, 0.12, B.trim, [1, 1]); d.cornice(f, 0, f.long, 31.2, { out: 0.55, h: 0.8, m: B.trim, ends: [1, 1] }); if (!i) { const p = f.plan(17, 0); d.box(B.foot, p[0] - 0.4, p[0] + 10.4, -13.2, -10, 11, 17.2); }
  }
  for (const [a, b] of [[N, 9.2], [-5.3, S]]) { const f = side([W, a], [W, b]), c = f.long / 2, h = [d.hole(f, c, 1.5, FLOOR - 0.6, 20.4, { arch: true, fill: d.plain(B.door) }), d.hole(f, c, 1.8, 23.2, 24.1, { arch: true, cols: 3, rows: 1 })]; k.wall(B.stone, f, 0, f.long, 11, 30.8, 0, h); h.forEach((x) => frame(f, x, { frame: 0.22 })); eye(f, c, 27.6, 0.8); d.cornice(f, 0, f.long, 31.2, { out: 0.55, h: 0.8, m: B.trim, ends: a === N ? [1, 0] : [0, 1] }); k.block(B.foot, f, 0, f.long, 11, 16.8, 0, 0.2); }
  { const f = side([E, S], [E, N]), c = f.long / 2 + 0.3, h = [d.hole(f, c, 3, 19.6, 28, { arch: true, cols: 5, rows: 8 }), ...[-3, 3].map((g) => d.hole(f, c + g, 1.5, 19.6, 25.4, { cols: 3, rows: 6 })), ...[2, f.long - 2].map((u) => d.hole(f, u, 1.6, 21.6, 26, { arch: true, cols: 3, rows: 5 }))]; k.wall(B.stone, f, 0, f.long, 11, 30.8, 0, h); h.forEach((x) => frame(f, x, { frame: 0.35 })); d.cornice(f, 0, f.long, 31.2, { out: 0.55, h: 0.8, m: B.trim, ends: [1, 1] }); k.block(B.foot, f, 0, f.long, 11, 16.8, 0, 0.2); const m = 11.9; k.wall(B.stone, f, 5.2, 18.8, 31.1, 35, -0.2, []); d.pediment(f, m, 6.7, 35, 1.4, -0.6, -0.2, { m: B.stone, trim: B.trim, thick: 0.4, out: 0.4 }); }
  k.lid(B.lead, [[W, S], [E, S], [E, -4.8], [W, -4.8]], 31.2); k.lid(B.lead, [[W, 8.6], [E, 8.6], [E, N], [W, N]], 31.2);
  for (const f of [side([-12, -4.8], [E, -4.8]), side([E, 8.6], [-12, 8.6])]) { k.pane(B.stone, f, 0, f.long, 31, 34.8, 0); for (const u of bays(1.5, f.long - 1.5, 8)) eye(f, u, 32.9, 0.85); d.cornice(f, 0, f.long, 35.1, { out: 0.4, h: 0.5, m: B.trim }); } d.ridged(B.lead, -12, E - 0.2, -4.85, 8.65, 35.1, 36.3, { wall: B.stone, cap: B.lead }); { const f = side([-12, 8.6], [-12, -4.8]); k.pane(B.stone, f, 0, f.long, 31, 35, 0); }
  for (const [a, b] of [[-8.5, -3.9], [7.9, 12.2]]) d.box(B.foot, E, 30.4, a, b, 11, 16);
  railing(d, side([-31.4, 13.6], [-31.4, 9.4]), 0, 4.2, G, 16.2); railing(d, side([-31.4, -5.6], [-31.4, -10]), 0, 4.4, G, 16.2);
}, {
  zero: ZERO, turn: 0, building: "w420026096", id: "christ-church-spitalfields", name: "Christ Church Spitalfields", at: [51.5191, -0.073722], notes: "Plan and heights are from the Environment Agency's laser scans. The west front is estimated from photos taken from the street. The sides and the east end are partly estimated.",
});
