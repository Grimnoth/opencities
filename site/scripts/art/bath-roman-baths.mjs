// Draws the Roman Baths: the green Great Bath, open to the sky and five meters below the street, with the terrace and its statues, the King's Bath, the domed concert hall, and the fronts toward the streets around them.
//   node site/scripts/art/bath-roman-baths.mjs places/gb/bath
// Plan and heights: the Environment Agency's laser scan. The front on Stall Street: Baldwin's design, plate CXXI in Mowbray Green's The Eighteenth Century Architecture of Bath (1904).
// The court: openly licensed photos on Geograph (CC BY-SA 2.0): 3781276 and 3781344 by David Dixon, 7821748 by Philip Halling and 8285949 by DS Pugh. The floors of the two baths are cut into the map's ground by `finer.basins` in builder/cities/gb-bath.mjs.
import { M, around, bath, bays, box, moved, side, within } from "./bath-kit.mjs";

Object.assign(M, { water: "paint #869a52", floor: "stone #8d8270", tile: "slate #8a7a5c" });
const BATH = 19.05, FLOOR = 19.5, DECK = 25.1, RAIL = 25.95;

await bath((d) => {
  const { k } = d, L = -0.5, R = 24.8, B = -8.7, T = 3.6;

  // ---------- The Great Bath: the pool, the paving around it, and the walls behind the columns ----------
  k.lid(M.water, box(L + 0.5, R - 0.5, B + 0.4, T - 0.4), BATH); d.deck(M.floor, box(-2.5, 27.5, -11.3, 6.5), [box(L + 0.5, R - 0.5, B + 0.4, T - 0.4)], FLOOR);
  for (const f of within(box(L + 0.5, R - 0.5, B + 0.4, T - 0.4))) k.pane(M.floor, f, 0, f.long, BATH - 0.5, FLOOR, 0);
  for (const f of within(box(-2.5, 27.5, -11.3, 6.5))) {
    const n = Math.round(f.long / 4.2), hs = bays(0, f.long, n).map((c, i) => d.hole(f, c, 2.6, FLOOR + 0.05, 22.9, { arch: true, deep: 0.45, fill: d.plain(i % 3 === 1 ? M.door : M.dark) }));
    k.wall(M.dark, f, 0, f.long, FLOOR - 1, 24.4, 0, hs);
  }
  const court = within(box(L, R, B, T)); // seen from inside the court
  for (const f of court) {
    const long = f.long > 20, n = long ? 6 : 3, step = f.long / n, north = f.out[1] < -0.5, mid = Array.from({ length: n - 1 }, (_, i) => (i + 1) * step);
    for (const u of mid) { k.block(M.dark, f, u - 0.6, u + 0.6, FLOOR - 0.1, FLOOR + 1, -1.1, 0.25); d.column(f, u, -0.42, FLOOR + 1, 23.9, 0.36, { cap: "plain" }); }
    k.block(M.stone, f, -0.8, 0, FLOOR - 0.1, 23.9, -0.8, 0); // a pier in each corner
    k.block(M.stone, f, -0.8, f.long + 0.8, 23.9, 24.75, -0.8, 0); d.cornice(f, 0, f.long, DECK + 0.02, { out: 0.35, h: 0.35, ends: [-1, -1] });
    // The balustrade is a lattice of stone, with a pedestal over each column. Governors and emperors stand on them, except below the big windows on the north side.
    d.balustrade(f, 0, f.long, DECK, RAIL, { every: step, gap: 0.26 });
    if (!north) for (const u of mid) { k.block(M.trim, f, u - 0.36, u + 0.36, DECK, RAIL + 0.25, -0.5, 0.08); const [x, y] = f.plan(u, -0.2); d.figure(x, y, RAIL + 0.25, 1.9); }
  }

  // ---------- The terrace around it, and the walls to York Street and the Abbey Churchyard ----------
  d.deck(M.pave, box(-3.9, 32.2, -14.4, T + 0.4), [box(L, R, B, T)], DECK);
  { const f = side([-3.9, -14.6], [32.4, -14.6]), g = side([32.4, -14.6], [32.4, 4.4]), h = side([32.4, 4.4], [29.6, 4.4]);
    for (const [w, n] of [[f, 9], [g, 5]]) { const hs = bays(0, w.long, n).map((c) => d.hole(w, c, 1.5, 23.4, 24.7, { cols: 3, rows: 2, deep: 0.35, fill: d.plain(M.dark) })); k.wall(M.block, w, 0, w.long, 22, DECK, 0, hs); d.cornice(w, 0, w.long, DECK + 0.05, { out: 0.3, h: 0.35, ends: [1, 1] }); d.balustrade(w, 0, w.long, DECK, 26.05, { every: w.long / n }); }
    k.pane(M.block, h, 0, h.long, 22, DECK, 0); d.parapet(h, 0, h.long, DECK, 26); }
  // The small pavilion at the corner of the terrace.
  { const p = box(24.9, 30.2, -12.3, -7.8); for (const f of around(p)) { const h = d.hole(f, f.long / 2, 1.2, DECK, 27.7, { arch: true, cols: 2, rows: 4 }); k.wall(M.stone, f, 0, f.long, DECK - 0.5, 28.2, 0, [h]); d.dress(f, h, 0, { frame: 0.2, sill: false, key: 0.3 }); d.cornice(f, 0, f.long, 28.6, { out: 0.45, h: 0.5, ends: [1, 1], teeth: 0.25 }); d.parapet(f, 0, f.long, 28.6, 29.3); } k.lid(M.lead, p, 28.62); }

  // ---------- The north side of the court: wide round windows under a tiled roof ----------
  {
    const w = side([L, T + 0.5], [R, T + 0.5]), n = 6, step = w.long / n;
    const hs = bays(0, w.long, n).map((c) => d.hole(w, c, 3.1, DECK + 0.6, 27.7, { arch: true, rise: 1.35, cols: 4, rows: 2, deep: 0.35 }));
    k.wall(M.stone, w, 0, w.long, DECK - 0.4, 28.3, 0, hs); for (const h of hs) d.dress(w, h, 0, { frame: 0.32, key: 0.35 }); for (let i = 0; i <= n; i++) d.pilaster(w, Math.min(w.long - 0.3, Math.max(0.3, i * step)), 0.5, DECK, 27.95, { out: 0.14 });
    d.cornice(w, 0, w.long, 28.5, { out: 0.4, h: 0.4 }); d.roof(M.tile, [L, T + 0.2, 28.5], [R, T + 0.2, 28.5], [R, 8.8, 31.1], [L, 8.8, 31.1]);
    for (const [a, b] of [[-4.6, L], [R, 29.7]]) { const p = box(a, b, T + 0.4, 9.4); for (const [i, e] of around(p).entries()) { const h = i === 0 || (i === 1 && b > 0) ? [d.hole(e, e.long / 2, 1.2, DECK, 27.6, { cols: 2, rows: 4, fill: d.plain(M.door) })] : []; k.wall(M.stone, e, 0, e.long, 23, 30.2, 0, h); for (const o of h) { d.dress(e, o, 0, { sill: false, hood: "tri" }); k.hoop(M.trim, e, [e.long / 2, 29.1], [[0.62, 0], [0.62, 0.12], [0.46, 0.12], [0.46, 0]], 20); } d.cornice(e, 0, e.long, 30.6, { out: 0.45, h: 0.5, ends: [1, 1], teeth: 0.25 }); d.parapet(e, 0, e.long, 30.6, 31.2); } k.lid(M.lead, p, 30.65); }
    k.lid(M.lead, box(L, R, 8.7, 9.6), 31.1);
  }

  // ---------- The concert hall: a tall room with low aisles, a pitched roof and a flat dome in the middle ----------
  {
    const hall = box(5, 19.2, 9.4, 34.9), walls = around(hall);
    for (const [i, f] of walls.entries()) { const n = i % 2 ? 7 : 3, hs = bays(0, f.long, n).map((c) => d.hole(f, c, 1.7, 32.4, 35.6, { arch: true, cols: 3, rows: 4 })); k.wall(M.stone, f, 0, f.long, i === 2 ? 23 : 28.5, 37.2, 0, hs); for (const h of hs) d.dress(f, h, 0, { frame: 0.2, key: 0.3 }); for (let j = 0; j <= n; j++) d.pilaster(f, Math.min(f.long - 0.4, Math.max(0.4, (j * f.long) / n)), 0.6, 31.5, 36.4); d.cornice(f, 0, f.long, 37.2, { out: 0.55, h: 0.7, ends: [1, 1], teeth: 0.3 }); d.parapet(f, 0, f.long, 37.2, 37.9); }
    d.ridged(M.slate, 5.6, 18.6, 10, 34.3, 37.3, 39.5, { along: "v", hip: 4 });
    const round = Array.from({ length: 32 }, (_, i) => [12.1 + 6.1 * Math.cos((i * Math.PI) / 16), 21.9 + 6.1 * Math.sin((i * Math.PI) / 16)]); d.prism(M.lead, null, round, 37.4, 39.4); d.dome(M.lead, 12.1, 21.9, 6.3, 39.4, 2.6, { ribs: 16, n: 32, steps: 6 }); d.ball(12.1, 21.9, 41.9, 0.3);
    // The aisles, with the curved front toward the Abbey.
    const front = [[29.7, 9.4], [28.4, 20.2], [27.3, 27.7], [26.2, 31.5], [23.7, 34.3], [19.2, 34.9]], aisle = [[19.2, 9.4], ...front];
    d.deck(M.lead, aisle, [], 30.2); for (let i = 0; i + 1 < front.length; i++) { const f = side(front[i], front[i + 1]), n = Math.max(1, Math.round(f.long / 3.3)), hs = bays(0, f.long, n).map((c) => d.hole(f, c, 1.5, 25.7, 28.6, { arch: true, cols: 3, rows: 5 })); k.wall(M.stone, f, 0, f.long, 23, 30, 0, hs); for (const h of hs) d.dress(f, h, 0, { key: 0.3 }); for (let j = 0; j < n; j++) d.pilaster(f, 0.3 + (j * f.long) / n, 0.5, 25, 29.3); d.band(f, 0, f.long, 23.9, 24.9, 0.15); d.cornice(f, 0, f.long, 30.2, { out: 0.5, h: 0.6, teeth: 0.28, ends: [0.2, 0.2] }); d.balustrade(f, 0, f.long, 30.2, 31, { every: f.long / n }); }
    k.lid(M.lead, box(-4.6, 5, 9.4, 33.8), 29.7); { const f = side([5, 33.8], [-4.6, 33.8]), h = d.hole(f, 5, 1.8, 24.5, 27.6, { arch: true, fill: d.plain(M.door) }); k.wall(M.stone, f, 0, f.long, 23, 29.7, 0, [h]); d.dress(f, h, 0, { frame: 0.3, sill: false, hood: "tri" }); d.cornice(f, 0, f.long, 29.8, { out: 0.4, h: 0.5 }); d.parapet(f, 0, f.long, 29.8, 30.5); }
  }

  // ---------- The King's Bath, under the windows of the Pump Room ----------
  { const p = Array.from({ length: 28 }, (_, i) => { const a = (i * Math.PI) / 14, c = Math.cos(a), s = Math.sin(a); return [-9.4 + 7.4 * Math.sign(c) * Math.abs(c) ** 0.6, 13.2 + 3.7 * Math.sign(s) * Math.abs(s) ** 0.6]; });
    k.lid(M.water, p, 19.95); for (const f of within(p)) { k.pane(M.dark, f, 0, f.long, 19, DECK, 0); } d.deck(M.pave, box(-22.7, -4.6, 9.4, 19.6), [p], 24.3); for (const f of within(p)) d.curb(M.trim, f, 0, f.long, 24.3, 25.2, -0.25, 0); }

  // ---------- Stall Street: Baldwin's colonnade with its pediment, and the tall house at the corner ----------
  {
    const W = -30.6, f = side([W, 17], [W, -2.9]), g = moved(f, -2.2), N = f.long, us = [0.35, 2.3, 5.2, 7.35, 9.0, 10.9, 12.55, 14.7, 17.6, N - 0.35], doors = [1.3, N / 2, N - 1.3];
    const hs = [...doors.map((c) => d.hole(g, c, 1.5, 24.1, 27.2, { arch: true, fill: d.plain(M.door) })), ...[3.75, N - 3.75].map((c) => d.hole(g, c, 1.3, 25, 27.2, { arch: true, deep: 0.6, fill: d.plain(M.dark) }))];
    k.wall(M.stone, g, 0, N, 22.5, 28, 0, hs); for (const h of hs.slice(0, 3)) d.dress(g, h, 0, { frame: 0.2, sill: false }); k.block(M.pave, f, 0, N, 22.5, 24.05, -2.3, 0.35);
    d.columns(f, us, -0.35, 24.05, 27.2, 0.23, { cap: "ionic" }); k.block(M.stone, f, 0, N, 27.2, 27.7, -0.7, -0.02); d.cornice(f, 0, N, 28.05, { out: 0.4, h: 0.35 });
    k.s.quad(M.dark, g.at(0, 27.2, 0), g.at(N, 27.2, 0), f.at(N, 27.2, -0.6), f.at(0, 27.2, -0.6));
    d.pediment(f, N / 2, 3.6, 28.05, 1.35, -0.4, 0, { thick: 0.25, out: 0.4 }); k.hoop(M.trim, f, [N / 2, 28.6], [[0.32, 0], [0.32, 0.1], [0.05, 0.1]], 16);
    for (const [a, b] of [[0, N / 2 - 3.6], [N / 2 + 3.6, N]]) { const c = (a + b) / 2; d.parapet(f, a, c - 1.3, 28.05, 28.95); d.balustrade(f, c - 1.3, c + 1.3, 28.05, 28.95, { every: 2.6 }); d.parapet(f, c + 1.3, b, 28.05, 28.95); }
    k.lid(M.lead, box(W, -22.7, -3.6, 17.2), 28.82); k.lid(M.lead, box(-22.7, -4.6, -8.9, 9.4), 28.85);
    for (const e of [side([-22.7, 9.4], [-22.7, 17.2]), side([-4.6, 9.4], [-22.7, 9.4]), side([-4.6, 19.6], [-4.6, 9.4])]) { k.pane(M.stone, e, 0, e.long, 20, 28.8, 0); d.parapet(e, 0, e.long, 28.8, 29.4); }
    for (const [u, v] of [[-24, 7], [-20, -1.5], [-16, 1.2]]) d.box(M.stone, u - 0.8, u + 0.8, v - 0.6, v + 0.6, 28.8, 31.4);
  }
  // The wing along the west side of the court: two floors over the terrace, with vases on its parapet.
  { const f = side([-4.4, -8.9], [-4.4, 4]), us = bays(0, f.long, 4), hs = us.map((c) => d.hole(f, c, 1.05, 27.6, 28.9, { cols: 3, rows: 4 }));
    k.wall(M.stone, f, 0, f.long, 24.5, 29.5, 0, hs); for (const h of hs) d.dress(f, h); d.band(f, 0, f.long, 27, 27.3, 0.15); d.cornice(f, 0, f.long, 29.6, { out: 0.35, h: 0.4 }); d.parapet(f, 0, f.long, 29.6, 30.3); for (let i = 0; i <= 4; i++) { const [x, y] = f.plan(Math.min(f.long - 0.3, 0.3 + (i * f.long) / 4), -0.15); d.urn(x, y, 30.3, 1.1); }
    for (const c of us) d.pilaster(f, c - 1.45, 0.4, DECK, 27, { out: 0.12 }); k.lid(M.lead, box(-6, -4.4, -8.9, 4), 29.55); }
  { const p = box(-17, -4.4, -14.2, -8.9); for (const [i, f] of around(p).entries()) { const n = i % 2 ? 1 : 4, hs = i === 0 || i === 1 ? [25, 28.3].flatMap((y) => bays(0, f.long, n).map((c) => d.hole(f, c, 1.1, y, y + 2, { cols: 3, rows: 4 }))) : []; k.wall(M.stone, f, 0, f.long, 22, 31.2, 0, hs); for (const h of hs) d.dress(f, h); d.cornice(f, 0, f.long, 31.3, { out: 0.4, h: 0.45, ends: [1, 1] }); d.parapet(f, 0, f.long, 31.3, 31.9); } k.lid(M.lead, p, 31.4); }
  { const p = box(-31, -17, -12.7, -3.2); for (const [i, f] of around(p).entries()) { const n = i % 2 ? 3 : 5, hs = i === 1 ? [] : [27.9, 31.6, 34.7].flatMap((y, j) => bays(0, f.long, n).map((c) => d.hole(f, c, 1.15, y, y + [2.4, 2, 1.6][j], { cols: 3, rows: 4 }))), shops = i === 0 || i === 3 ? bays(0, f.long, n).map((c) => d.hole(f, c, 1.9, 24.1, 26.6, { arch: true, cols: 3, rows: 3 })) : [];
      k.wall(M.stone, f, 0, f.long, 22, 37.4, 0, [...hs, ...shops]); for (const h of [...hs, ...shops]) d.dress(f, h, 0, { hood: h.y0 === 27.9 ? "flat" : undefined, key: h.arch ? 0.3 : 0 }); d.band(f, 0, f.long, 27, 27.35, 0.2, M.trim, [1, 1]); d.cornice(f, 0, f.long, 37.5, { out: 0.6, h: 0.7, ends: [1, 1], teeth: 0.3 }); d.parapet(f, 0, f.long, 37.5, 38.4); } k.lid(M.lead, p, 37.6); d.ridged(M.slate, -30, -18, -11.7, -4.2, 37.6, 38.9, { hip: 3 }); d.chimney(-24, -4, 2.4, 0.9, 37.6, 40, { m: M.stone }); }
}, {
  id: "roman-baths", name: "The Roman Baths", at: [51.38095, -2.35965], turn: 16.3, building: "r2617911",
  notes: "Plan and heights are from the Environment Agency's laser scan, and the court follows openly licensed photos. The colonnade on Stall Street follows Baldwin's own design. The windows of the corner house, the wing on York Street and the concert hall are estimated.",
});
