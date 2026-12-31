// Draws Custom House on the river by the Tower: the long stone front with its three rows of columns, and the brick back on Lower Thames Street.
//   node site/scripts/art/london-custom-house.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, box, landmark, moved, side, within } from "./london-kit.mjs";

const ZERO = 5.24, LOW = 3.2, QUAY = 4.7, FLOOR = 11.4, SILL = 17.6, BEAM = 20.8, LEDGE = 22.8, RAIL = 25.9, ATTIC = 27.3; // The map's ground, the foot of the walls, the quay, and the ledges above it.
const B = { ...M, stone: "stone #cfc6b2", trim: "stone #d9d1bf", block: "ashlar #c6bca6", brick: "brick #6f5a47", slate: "slate #6b7178", copper: "copper #9fae97", door: "paint #26415c" };
const both = (...list) => list.flatMap((u) => [-u, u]);

await landmark((d) => {
  const { k } = d;
  const ground = (at, w, o = {}) => ({ y: [7.4, 10.1], w, at, arch: true, rise: 0.4, cols: 3, rows: 4, frame: 0, m: B.trim, ...o }), first = (at, o = {}) => ({ y: [13.4, 16.7], w: 1.6, at, cols: 3, rows: 5, m: B.trim, frame: 0, ...o }), second = (at) => ({ y: [18.5, 20.1], w: 1.3, at, cols: 3, rows: 3, m: B.trim, frame: 0 });
  /** The bands and the great ledge that run around the building. */
  const ledges = (f, e = [0, 0], from = 0) => { d.band(f, 0, f.long, FLOOR - 0.4, FLOOR, 0.22, B.trim, e, from); d.band(f, 0, f.long, BEAM, BEAM + 0.25, 0.1, B.trim, e, from); d.cornice(f, 0, f.long, LEDGE, { out: 0.75, h: 1, m: B.trim, ends: e, from }); };
  /** The low wall over the great ledge, with panels of balusters between its piers. */
  const rail = (f, e = [0, 0]) => { d.balustrade(f, 0, f.long, LEDGE, RAIL - 0.9, { every: 5.2, m: B.trim }); d.parapet(moved(f, -0.4), 0, f.long, LEDGE, RAIL, { m: B.stone, cap: B.trim }); };
  /** Columns in front of a wall that stands back from the front. */
  const porch = (f, a, b, out, deep, columns, r, windows) => {
    const g = moved(f, out), w = moved(f, -deep); // The front of the columns, and the wall behind them.
    d.front(w, a, b, FLOOR, BEAM, windows, { m: B.stone }); k.s.quad(B.trim, g.at(a, FLOOR, 0), g.at(b, FLOOR, 0), g.at(b, FLOOR, -out - deep), g.at(a, FLOOR, -out - deep)); k.s.quad(B.trim, g.at(a, BEAM, -out - deep), g.at(b, BEAM, -out - deep), g.at(b, BEAM, 0), g.at(a, BEAM, 0));
    for (const s of [side(w.plan(a), f.plan(a)), side(f.plan(b), w.plan(b))]) k.pane(B.stone, s, 0, s.long, FLOOR, BEAM, 0);
    d.columns(g, columns, -r * 1.4, FLOOR, BEAM, r, { cap: "ionic", m: B.stone, trim: B.trim, n: 18 });
    k.pane(B.stone, g, a, b, BEAM, LEDGE - 0.9, 0); d.band(g, a, b, BEAM + 0.75, BEAM + 0.95, 0.08, B.trim); d.cornice(g, a, b, LEDGE, { out: 0.75, h: 1, m: B.trim });
    for (const s of [side(f.plan(a), g.plan(a)), side(g.plan(b), f.plan(b))]) { k.pane(B.stone, s, 0, s.long, BEAM, LEDGE, 0); d.cornice(s, 0, s.long, LEDGE, { out: 0.75, h: 1, m: B.trim, ends: [0, 0] }); }
    k.s.quad(B.lead, g.at(a, LEDGE + 0.02, 0), g.at(b, LEDGE + 0.02, 0), g.at(b, LEDGE + 0.02, -out - 0.4), g.at(a, LEDGE + 0.02, -out - 0.4));
    return g;
  };

  // ---------- The river front: a tall middle, and a wing on each side ----------
  const mid = side([-29.4, -16.8], [29.2, -16.8]), c = 29.4, m = (list) => list.map((u) => u + c);
  { const at = m(both(13.4, 17.8, 22.3, 26.7)), low = m([...both(4.4, 8.9, 13.4, 17.8, 22.3, 26.7)]);
    // The ground floor comes forward under the six columns.
    const a = c - 12, b = c + 12, g = moved(mid, 4.9), outer = low.filter((u) => u < a || u > b), inner = low.filter((u) => u > a && u < b);
    for (const [p, q] of [[0, a], [b, mid.long]]) { const o = d.front(mid, p, q, LOW, FLOOR, [ground(outer.filter((u) => u > p && u < q), 2.1)], { m: B.stone }); d.courses(B.block, mid, p, q, 6, FLOOR - 0.45, { pitch: 0.62, holes: o, out: 0.05 }); d.front(mid, p, q, FLOOR, LEDGE, [first(at.filter((u) => u > p && u < q))], { m: B.stone }); d.band(mid, p, q, FLOOR - 0.4, FLOOR, 0.22, B.trim); d.band(mid, p, q, 12.3, 12.55, 0.1, B.trim); d.cornice(mid, p, q, LEDGE, { out: 0.75, h: 1, m: B.trim }); const e = p === 0 ? [0.3, 6.2] : [q - 6.2, q - 0.3]; k.block(B.trim, mid, ...e, BEAM - 0.1, BEAM + 0.75, 0, 0.12); d.band(mid, ...e, BEAM + 0.75, BEAM + 0.95, 0.3, B.trim); }
    const gate = d.hole(g, c, 2.4, LOW + 1.4, 10.1, { arch: true, rise: 0.4, fill: d.plain(B.door), deep: 0.5 }), o = d.front(g, a, b, LOW, FLOOR, [ground(inner, 2.1)], { m: B.stone, extra: [gate] }); d.courses(B.block, g, a, b, 6, FLOOR - 0.45, { pitch: 0.62, holes: o, out: 0.05 }); d.band(g, a, b, FLOOR - 0.4, FLOOR, 0.22, B.trim);
    for (const s of [side(mid.plan(a), g.plan(a)), side(g.plan(b), mid.plan(b))]) { k.pane(B.stone, s, 0, s.long, LOW, FLOOR, 0); d.band(s, 0, s.long, FLOOR - 0.4, FLOOR, 0.22, B.trim); }
    porch(mid, a, b, 4.9, 0.6, m(both(2.2, 6.7, 11.1)), 0.62, [first(m([0, ...both(4.4, 8.9)]), { w: 1.8 })]);
    d.steps(g, c - 6.7, c + 6.7, QUAY, 6, 0, 0.36);
    // Over the columns: a wall with the clock between long carved panels.
    const h = moved(mid, 4.3), p = d.front(moved(mid, 0), 0, mid.long, LEDGE, ATTIC, [{ y: [24, 26.2], w: 1.45, at, cols: 3, rows: 3, m: B.trim, frame: 0.18 }, { y: [24.7, 26.2], w: 1.35, at: m([0, ...both(4.4, 8.9)]), rows: 2, m: B.trim, frame: 0 }], { m: B.stone }); d.cornice(mid, 0, mid.long, ATTIC + 0.25, { out: 0.4, h: 0.5, m: B.trim });
    d.curb(B.stone, h, a, b, LEDGE, 25, -0.5, 0); d.curb(B.trim, h, a - 0.1, b + 0.1, 25, 25.25, -0.6, 0.12); for (const e of [-1, 1]) { k.block(B.trim, h, c + Math.min(e * 2.6, e * 10.9), c + Math.max(e * 2.6, e * 10.9), 23.3, 24.7, 0, 0.1); for (let u = 3.2; u < 10.6; u += 0.85) { const [x, , z] = h.at(c + e * u, 0, 0.16); k.turned(B.stone, x, -z, [[0.2, 23.35], [0.24, 23.9], [0.13, 24.3], [0.14, 24.5], [0.02, 24.62]], 7); } }
    d.curb(B.stone, h, c - 2, c + 2, 25, 26, -0.5, 0.1); k.hoop(B.trim, h, [c, 24.4], [[1.75, 0], [1.75, 0.3], [1.35, 0.3]], 28); k.hoop(B.door, h, [c, 24.4], [[1.36, 0.24], [0.01, 0.24]], 28); k.hoop(B.gold, h, [c, 24.4], [[1.3, 0.26], [1.18, 0.26]], 28); for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6; k.s.bar(B.gold, h.at(c + 0.92 * Math.sin(t), 24.4 + 0.92 * Math.cos(t), 0.27), h.at(c + 1.14 * Math.sin(t), 24.4 + 1.14 * Math.cos(t), 0.27), -0.05, 0.05); } k.s.bar(B.gold, h.at(c, 24.4, 0.3), h.at(c + 0.5, 25.1, 0.3), -0.05, 0.05); k.s.bar(B.gold, h.at(c, 24.4, 0.3), h.at(c - 0.35, 23.6, 0.3), -0.05, 0.05);
    for (const e of [-1, 1]) { const [x, , z] = h.at(c + e * 2, 0, 0.2); d.figure(x, -z, 23, 2.3, B.trim); }
    d.pole(0, -14, ATTIC, 38);
  }
  for (const e of [-1, 1]) {
    const f = e < 0 ? side([-74.8, -16.2], [-29.4, -16.2]) : side([29.2, -16.2], [74.3, -16.2]), at = (u) => (e < 0 ? 74.8 - u : u - 29.2), list = (...us) => us.map(at), [a, b] = [at(e < 0 ? 61.2 : 41.6), at(e < 0 ? 41.6 : 61.2)];
    const far = [32, 36.3, 40.6, 63.6, 67.9, 72.2], inside = [44.9, 48.3, 55.9, 59.1], door = d.hole(moved(f, 1.6), at(52.1), 2.7, LOW + 1.4, 10.2, { arch: true, rise: 0.5, fill: d.plain(B.door), deep: 0.4 });
    for (const [p, q] of [[0, a], [b, f.long]]) { const mine = list(...far).filter((u) => u > p && u < q), o = d.front(f, p, q, LOW, LEDGE, [ground(mine, 1.45), first(mine), second(mine)], { m: B.stone }); d.courses(B.block, f, p, q, 6, FLOOR - 0.45, { pitch: 0.62, holes: o, out: 0.05 }); d.band(f, p, q, FLOOR - 0.4, FLOOR, 0.22, B.trim); d.band(f, p, q, SILL, SILL + 0.22, 0.12, B.trim); d.cornice(f, p, q, LEDGE, { out: 0.75, h: 1, m: B.trim }); }
    const g = moved(f, 1.6), o = d.front(g, a, b, LOW, FLOOR, [ground(list(...inside), 1.45)], { m: B.stone, extra: [door] }); d.courses(B.block, g, a, b, 6, FLOOR - 0.45, { pitch: 0.62, holes: o, out: 0.05 }); d.band(g, a, b, FLOOR - 0.4, FLOOR, 0.22, B.trim); for (const s of [side(f.plan(a), g.plan(a)), side(g.plan(b), f.plan(b))]) k.pane(B.stone, s, 0, s.long, LOW, FLOOR, 0);
    porch(f, a, b, 1.6, 0.1, list(43.3, 46.6, 50, 54.4, 57.6, 60.6), 0.52, [first(list(44.9, 48.3, 52.1, 55.9, 59.1)), second(list(44.9, 48.3, 52.1, 55.9, 59.1))]);
    d.steps(g, at(52.1) - 3, at(52.1) + 3, QUAY, 6, 0, 0.36);
    // The low wall on the roof edge: balusters, and small windows over the columns.
    for (const [p, q] of [[0, a], [b, f.long]]) { k.pane(B.stone, moved(f, -0.5), p, q, LEDGE, RAIL - 0.1, 0); d.balustrade(f, p, q, LEDGE + 0.5, RAIL - 0.7, { every: 5, m: B.trim }); d.curb(B.trim, f, p, q, RAIL - 0.7, RAIL, -0.45, 0.06); k.block(B.stone, f, p, q, LEDGE, LEDGE + 0.5, -0.4, 0); }
    const t = moved(f, 1), w = d.front(t, a, b, LEDGE, RAIL, [{ y: [23.7, 25], w: 0.95, at: list(44.9, 48.3, 52.1, 55.9, 59.1), cols: 2, rows: 2, frame: 0, m: B.trim }], { m: B.stone }); d.curb(B.trim, t, a, b, RAIL - 0.25, RAIL, -0.5, 0.1); for (const s of [side(f.plan(a, -0.5), t.plan(a)), side(t.plan(b), f.plan(b, -0.5))]) k.pane(B.stone, s, 0, s.long, LEDGE, RAIL, 0);
  }

  // ---------- The two ends, in stone ----------
  for (const f of [side([74.3, -16.2], [74.3, 16]), side([-74.8, 16.2], [-74.8, -16.2])]) {
    const at = [3.6, 7.6, 11.6, 16.1, 20.6, 24.6, 28.6]; const o = d.front(f, 0, f.long, LOW, LEDGE, [ground(at, 1.45), first(at), second(at)], { m: B.stone }); d.courses(B.block, f, 0, f.long, 6, FLOOR - 0.45, { pitch: 0.62, holes: o, out: 0.05 }); ledges(f, [1, 1]); d.band(f, 0, f.long, SILL, SILL + 0.22, 0.12, B.trim, [1, 1]);
    d.front(f, 0, f.long, LEDGE, RAIL, [{ y: [23.7, 25], w: 0.95, at, cols: 2, rows: 2, frame: 0, m: B.trim }], { m: B.stone }); d.curb(B.trim, f, 0, f.long, RAIL - 0.25, RAIL, -0.5, 0.1);
  }

  // ---------- The brick back on Lower Thames Street ----------
  const wall = (a, b, v, bays, hoods, m, attic = B.brick) => {
    const f = side([a, v], [b, v]), at = bays, dress = (r, i) => ({ ...r, m: B.trim });
    d.front(f, 0, f.long, LOW, LEDGE, [ground(at, 1.4), first(at, { w: 1.45 }), second(at)].map(dress), { m }); d.band(f, 0, f.long, FLOOR - 0.35, FLOOR, 0.2, B.trim); d.band(f, 0, f.long, SILL, SILL + 0.3, 0.14, B.trim); d.band(f, 0, f.long, BEAM + 0.1, LEDGE - 0.9, 0.06, B.trim); d.cornice(f, 0, f.long, LEDGE, { out: 0.75, h: 1, m: B.trim });
    for (const u of hoods) for (const [y, w] of [[10.7, 1.9], [17, 2.1], [20.4, 1.8]]) { k.block(B.trim, f, u - w / 2, u + w / 2, y, y + 0.22, 0, 0.35); for (const g of [-1, 1]) k.block(B.trim, f, u + g * (w / 2 - 0.12) - 0.1, u + g * (w / 2 - 0.12) + 0.1, y - 0.55, y, 0, 0.22); }
    d.front(f, 0, f.long, LEDGE, 26, [{ y: [23.7, 25.2], w: 0.95, at, cols: 2, rows: 2, frame: 0, m: B.trim }], { m: attic }); d.curb(B.trim, f, 0, f.long, 25.8, 26, -0.4, 0.08); return f;
  };
  const three = (l) => [l * 0.2, l * 0.5, l * 0.8];
  for (const e of [-1, 1]) for (const [p, q, v, n] of [[74.5, 62.4, 16.2, 3], [62.4, 40.3, 15.8, 7], [40.3, 28.8, 16.2, 3]]) { const l = p - q, at = n === 3 ? three(l) : Array.from({ length: 7 }, (_, i) => (l * (i + 0.5)) / 7); const f = wall(e > 0 ? p : -q, e > 0 ? q : -p, v, at, [l / 2], B.brick); if (n === 7) { k.block(B.trim, f, l / 2 - 2.1, l / 2 - 1, QUAY, 10.4, 0, 0.4); k.block(B.trim, f, l / 2 + 1, l / 2 + 2.1, QUAY, 10.4, 0, 0.4); k.block(B.trim, f, l / 2 - 2.3, l / 2 + 2.3, 10.4, 11, 0, 0.6); k.pane(B.door, f, l / 2 - 1, l / 2 + 1, QUAY, 10.4, 0.05); } }
  { const l = 57.6, at = Array.from({ length: 13 }, (_, i) => (l * (i + 0.5)) / 13), f = wall(28.8, -28.8, 14, at, [], B.brick, B.stone); // Pairs of flat stone piers in the middle.
    for (let i = 3; i <= 10; i++) for (const g of [-0.65, 0.65]) d.pilaster(f, (l * i) / 13 + g, 0.75, FLOOR, BEAM + 0.1, { m: B.stone, trim: B.trim, out: 0.2 }); const [a, b] = [(l * 3) / 13 - 1.2, (l * 10) / 13 + 1.2]; for (let i = 3; i < 10; i++) { k.block(B.stone, f, (l * i) / 13 - 1.1, (l * i) / 13 + 1.1, QUAY, FLOOR - 0.4, 0, 0.18); } k.block(B.stone, f, b - 2.3, b, QUAY, FLOOR - 0.4, 0, 0.18); }
  for (const e of [-1, 1]) { for (const s of e > 0 ? [side([28.8, 16.2], [28.8, 14])] : [side([-28.8, 14], [-28.8, 16.2])]) k.pane(B.brick, s, 0, s.long, LOW, 26, 0); const s = e > 0 ? side([62.4, 16.2], [62.4, 15.8]) : side([-62.4, 15.8], [-62.4, 16.2]); k.pane(B.brick, s, 0, s.long, LOW, 26, 0); const t = e > 0 ? side([40.3, 15.8], [40.3, 16.2]) : side([-40.3, 16.2], [-40.3, 15.8]); k.pane(B.brick, t, 0, t.long, LOW, 26, 0); }

  // ---------- Roofs ----------
  for (const [u0, u1] of [[-74.5, -29.4], [29.2, 74]]) {
    const court = u0 > 0 ? box(38, 63.6, -10.4, 4) : box(-58.4, -50, -4, 5); d.deck(B.lead, box(u0, u1, -16.4, 16), [[...court].reverse()], 25.6);
    d.ridged(B.slate, u0 + 1, u1 - (u0 < 0 ? 0 : 1), -15.4, -10.5, 25.9, 27.3, { hip: 0.8, over: 0.2 }); d.ridged(B.slate, u0 + 1, u1 - (u0 < 0 ? 0 : 1), 8.2, 15.2, 25.8, 27.4, { hip: 0.8, over: 0.2 });
    for (const f of within(court)) { const n = Math.max(1, Math.round(f.long / 4)), at = Array.from({ length: n }, (_, i) => (f.long * (i + 0.5)) / n); d.front(f, 0, f.long, LOW, 25.6, [ground(at, 1.2), first(at, { w: 1.3 }), second(at)], { m: B.brick }); } k.lid(B.lead, court, u0 > 0 ? 11.6 : 5);
  }
  d.box(B.brick, 47, 55.4, -11, -4, 11, 28.4); d.box(B.lead, 45, 58.6, 7.2, 12.2, 25.6, 28.3); d.box(B.lead, -49.5, -43.8, 0, 8.4, 25.5, 29.4); d.box(B.lead, -45.6, -39.4, -4.8, 6, 25.5, 30.2);
  d.ridged(B.copper, -29.4, 29.2, -17.1, 5.2, ATTIC + 0.2, 30.4, { hip: 7 }); for (const f of [side([29.2, -16.8], [29.2, 5.2]), side([-29.4, 5.2], [-29.4, -16.8]), side([29.2, 5.2], [-29.4, 5.2])]) { k.pane(B.stone, f, 0, f.long, 22, ATTIC + 0.25, 0); d.cornice(f, 0, f.long, ATTIC + 0.25, { out: 0.4, h: 0.5, m: B.trim }); }
  d.deck(B.lead, box(-29.4, 29.2, 5, 14), [], 24.9); d.ridged(B.slate, -29, 29, 8, 13.6, 26, 27.1, { hip: 0.8 }); for (const v of [8]) k.pane(B.stone, side([-29, v], [29, v]), 0, 58, 24.8, 26, 0);
  for (const [u, v, w, l] of [[-70.6, 5, 2.4, 1.2], [-60, 12, 1.2, 3], [-33, 12, 1.2, 3], [-19, 11, 3, 1.2], [20, 11, 3, 1.2], [31, 9, 2.6, 1.4], [66.6, -5, 1.2, 3], [66.6, 6, 1.2, 3], [-70.6, -6, 1.2, 3], [-64, -12.8, 3, 1.2], [-34, -12.8, 3, 1.2], [34, -12.8, 3, 1.2], [64, -12.8, 3, 1.2]]) d.chimney(u, v, w, l, 25.5, 28.8, { m: B.brick, cap: B.trim, pots: 4 });
}, {
  zero: ZERO, turn: -10.93, building: "r1924304", id: "custom-house", name: "Custom House", at: [51.508819, -0.08237], notes: "Plan and heights are from the Environment Agency's laser scan. The river front and the brick back are estimated from photos. The two ends and the courts repeat their windows, and the carved figures are simple shapes.",
});
