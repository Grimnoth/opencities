// Draws St Mary-le-Bow: Christopher Wren's steeple on Cheapside, with its ring of columns, its stone bows and its golden dragon, and the brick church behind.
//   node site/scripts/art/london-st-mary-le-bow.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos and a drawing of 1882 on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, arc, around, bays, box, landmark, mix, person, side } from "./london-parts.mjs";

const ZERO = 16.6, C = [-7.2, 14.55]; // The ground, and the middle of the tower.
const B = { ...M, stone: "stone #d3cdbf", trim: "stone #e0dbce", foot: "ashlar #c4bdad", brick: "brick #7d4a3a" };
const { cos, sin, PI } = Math;

await landmark((d) => {
  const { k } = d, [cu, cv] = C, sq = (h) => box(cu - h, cu + h, cv - h, cv + h), square = (h) => around(sq(h)), ring = (r, n) => arc(C, r, 0, 360, n).slice(0, -1);
  const pipe = (m, pts, r0, r1 = r0) => pts.slice(1).forEach((p, i) => d.limb(m, pts[i], p, mix(r0, r1, i / (pts.length - 1)), mix(r0, r1, (i + 1) / (pts.length - 1)), 6));
  const round = (f, c, y, r, m = B.trim, q = 1) => { k.hoop(m, f, [c, y], [[r + 0.32, 0], [r + 0.32, 0.18], [r, 0.18], [r, 0.02]], 20, 0, 1, q); k.hoop(B.glass, f, [c, y], [[r, 0.02], [0.01, 0.02]], 20, 0, 1, q); for (const a of [0, 1, 2]) { const x = cos((a * PI) / 3) * r, z = sin((a * PI) / 3) * r * q; k.s.bar(B.white, f.at(c - x, y - z, 0.04), f.at(c + x, y + z, 0.04), -0.04, 0.04); } };

  // ---------- The tower: a great arched doorway on the street and on the churchyard ----------
  for (const [i, f] of square(5.35).entries()) {
    const c = f.long / 2, door = i > 1, R = 2.75, S = 22.3, holes = door ? [{ u0: c - R, u1: c + R, y0: 16.4, y1: S + R, arch: true, deep: 0.9, side: B.trim, fill: d.plain(B.stone)(f) }] : [];
    k.wall(B.stone, f, 0, f.long, 13, 36.2, 0, holes);
    if (door) {
      for (let j = 0; j < 15; j++) { const a = (PI * (j + 0.5)) / 15, w = PI / 34, r = j % 2 ? 1.25 : 0.9, p = (q, t) => [c + q * cos(t), S + q * sin(t)]; k.slab(B.trim, f, [p(R, a - w), p(R + r, a - w * 0.8), p(R + r, a + w * 0.8), p(R, a + w)], 0, 0.14); } // The long stones around the arch.
      for (let y = 17.2; y < S; y += 1.02) for (const g of [-1, 1]) { const u = c + g * (R + 0.6); k.block(B.trim, f, u - 0.6, u + 0.6, y, y + 0.92, 0, 0.14); }
      const e = -0.9; k.block(B.door, f, c - 1.05, c + 1.05, 16.4, 20.4, e, e + 0.08); k.block(B.trim, f, c - 1.3, c + 1.3, 20.4, 20.7, e, e + 0.2); for (const g of [-1, 1]) { k.block(B.trim, f, c + g * 1.17 - 0.12, c + g * 1.17 + 0.12, 16.4, 20.4, e, e + 0.2); d.column(f, c + g * 2.0, e + 0.5, 16.4, 21.3, 0.34, { m: B.stone, trim: B.trim }); } // The door between two columns.
      k.block(B.stone, f, c - R + 0.05, c + R - 0.05, 21.3, 22, e, 0); d.cornice(f, c - R + 0.05, c + R - 0.05, 22.4, { out: 0.35, h: 0.45, m: B.trim }); const w = side(f.plan(0, e), f.plan(f.long, e)); round(w, c, 23.5, 0.75, B.trim, 0.72); for (const g of [-1, 1]) person(d, w, c + g * 1.5, 0.4, 22.4, 1.6, B.trim, { sit: true, turn: g * 40 });
    }
    k.block(B.trim, f, c - 1.45, c + 1.45, 27.9, 28.2, 0, 0.3); for (const g of [-1, 1]) k.block(B.trim, f, c + g * 1.2 - 0.2, c + g * 1.2 + 0.2, 28.2, 32.6, 0, 0.18); k.block(B.trim, f, c - 1.4, c + 1.4, 32.6, 32.9, 0, 0.18); d.cornice(f, c - 1.7, c + 1.7, 33.6, { out: 0.45, h: 0.5, m: B.trim }); // A blind window above.
    d.cornice(f, 0, f.long, 37, { out: 0.7, h: 1, m: B.trim, teeth: 0.8, ends: [1, 1] });
  }
  k.lid(B.stone, sq(5.4), 37); for (const f of square(5)) { k.pane(B.stone, f, 0, f.long, 37, 40.3, 0); for (const u of [1.3, f.long - 1.3]) k.block(B.trim, f, u - 1.3, u + 1.3, 37, 40.2, 0, 0.12); d.cornice(f, 0, f.long, 40.6, { out: 0.4, h: 0.45, m: B.trim, ends: [1, 1] }); } k.lid(B.stone, sq(5.05), 40.6);
  // The bell stage, with doubled flat piers.
  for (const f of square(4.7)) {
    const c = f.long / 2; k.wall(B.stone, f, 0, f.long, 40.5, 49.2, 0, [{ u0: c - 1.4, u1: c + 1.4, y0: 42, y1: 47.6, arch: true, deep: 0.5, side: B.trim, fill: (h, e) => { k.pane(B.door, f, h.u0, h.u1, h.y0, h.y1, e); for (let y = h.y0 + 0.3; y < h.y1; y += 0.42) k.block("metal #4a4d4c", f, h.u0, h.u1, y, y + 0.14, e, e + 0.25); } }]);
    k.hoop(B.trim, f, [c, 46.2], [[1.75, 0], [1.75, 0.16], [1.4, 0.16], [1.4, 0]], 16, 0, 0.5); for (const g of [-1, 1]) { k.block(B.trim, f, c + g * 1.58 - 0.18, c + g * 1.58 + 0.18, 42, 46.2, 0, 0.16); for (const u of [2.5, 4.1]) d.pilaster(f, c + g * u, 0.95, 40.6, 49.2, { cap: "ionic", out: 0.25, m: B.stone, trim: B.trim }); } k.block(B.trim, f, c - 1.9, c + 1.9, 41.7, 42, 0, 0.3); k.block(B.trim, f, c - 0.2, c + 0.2, 47.5, 48.6, 0, 0.35);
    k.block(B.stone, f, -0.25, f.long + 0.25, 49.2, 50.4, 0, 0.25); d.cornice(f, 0, f.long, 51.2, { from: 0.25, out: 0.7, h: 0.9, m: B.trim, teeth: 0.45, ends: [1, 1] }); d.balustrade(f, 1.7, f.long - 1.7, 51.2, 52.6, { every: 9, m: B.trim, gap: 0.42 });
  }
  k.lid(B.lead, sq(5), 51.2);
  // At each corner, four curled stone bows that meet under an urn.
  for (const [a, b] of sq(3.95)) { d.box(B.stone, a - 0.85, a + 0.85, b - 0.85, b + 0.85, 51.2, 52.9); d.box(B.trim, a - 0.98, a + 0.98, b - 0.98, b + 0.98, 52.9, 53.15); d.box(B.stone, a - 0.42, a + 0.42, b - 0.42, b + 0.42, 53.15, 54.3); for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pipe(B.trim, [[0.75, 53.2], [0.92, 53.7], [0.75, 54.2], [0.42, 54.8], [0.2, 55.5], [0.14, 56]].map(([r, z]) => [a + x * r, b + y * r, z]), 0.17, 0.11); d.box(B.trim, a - 0.28, a + 0.28, b - 0.28, b + 0.28, 56, 56.15); d.urn(a, b, 56.15, 1.3, B.trim); }

  // ---------- The round temple: twelve columns, a balustrade, and twelve bows that carry a smaller one ----------
  k.turned(B.trim, cu, cv, [[3.75, 51.2], [3.75, 53], [3.6, 53.2], [3.6, 53.5], [2, 53.55]], 40); k.turned(B.stone, cu, cv, [[2.15, 53.5], [2.15, 60.4]], 28);
  d.ring(cu, cv, 3.05, 53.5, 60.2, 12, 0.36, { cap: "leaf", m: B.stone, sides: 12 }); k.turned(B.trim, cu, cv, [[2.1, 60.2], [3.4, 60.2], [3.4, 60.7], [3.5, 60.75], [3.55, 61.1], [3.95, 61.35], [4, 61.6], [2, 61.65]], 44); for (const f of around(ring(3.5, 12))) d.balustrade(f, 0, f.long, 61.6, 62.7, { every: 9, m: B.trim, d0: -0.25, gap: 0.34 });
  k.turned(B.stone, cu, cv, [[2.35, 61.6], [2.35, 62.8], [2.2, 63.4], [1.75, 64.6], [1.35, 65.8], [1.2, 67.2]], 32);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; pipe(B.trim, [[3, 61.7], [3.05, 62.8], [2.85, 63.8], [2.4, 64.9], [1.95, 65.9], [1.75, 66.8], [1.8, 67.3]].map(([r, z]) => [cu + cos(a) * r, cv + sin(a) * r, z]), 0.2, 0.17); }
  k.turned(B.trim, cu, cv, [[1.2, 67.1], [2, 67.2], [2.05, 67.5], [1.6, 67.6], [1.55, 68.9], [1.7, 69], [1.7, 69.2], [0.8, 69.25]], 32); k.turned(B.stone, cu, cv, [[0.75, 69.2], [0.75, 72.6]], 12);
  d.ring(cu, cv, 1.25, 69.2, 72.5, 12, 0.15, { cap: "leaf", m: B.stone, sides: 7 }); k.turned(B.trim, cu, cv, [[0.7, 72.5], [1.45, 72.5], [1.45, 72.9], [1.7, 73.2], [1.7, 73.4], [0.95, 73.45], [0.95, 74.2], [1.05, 74.3], [1.05, 74.5], [0.4, 74.55]], 28); for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 2) * PI; d.urn(cu + cos(a) * 1.3, cv + sin(a) * 1.3, 73.4, 0.95, B.trim); }
  for (const f of square(0.8)) k.s.quad(B.stone, f.at(0, 74.5), f.at(f.long, 74.5), f.at(f.long / 2 + 0.12, 82, -0.68), f.at(f.long / 2 - 0.12, 82, -0.68)); d.ball(cu, cv, 81.9, 0.32, B.gold);
  // The dragon that turns with the wind.
  d.bar(B.gold, [cu, cv, 82.5], [cu, cv, 83.3], 0.05); d.limb(B.gold, [cu - 0.5, cv, 83.4], [cu + 0.5, cv, 83.5], 0.2, 0.24); d.limb(B.gold, [cu + 0.5, cv, 83.5], [cu + 0.9, cv, 84.2], 0.17, 0.1); d.limb(B.gold, [cu + 0.85, cv, 84.2], [cu + 1.35, cv, 84.1], 0.14, 0.05); d.limb(B.gold, [cu - 0.5, cv, 83.4], [cu - 1.1, cv, 83.8], 0.15, 0.08); d.limb(B.gold, [cu - 1.1, cv, 83.8], [cu - 1.5, cv, 83.4], 0.08, 0.03); for (const g of [-1, 1]) for (const p of [[[0.2, 0.1, 83.6], [-0.2, 0.5, 84.6], [-0.6, 0.15, 83.7]]]) for (const o of [p, [...p].reverse()]) k.s.tri(B.gold, ...o.map(([x, y, z]) => [cu + x, z, -(cv + g * y)]));

  // ---------- The church: brick with stone trim, and a gable at each end ----------
  const W = -11.9, E = 12.5, S = -20.2, N = 9, arched = (f, at, y0, y1, w, o = {}) => at.map((u) => { const h = d.hole(f, u, w, y0, y1, { arch: true, cols: w > 2 ? 5 : 3, rows: w > 2 ? 8 : 5, ...o }); d.dress(f, h, 0, { frame: 0.32, key: 0.3, m: B.trim }); return h; });
  const quoins = (f, u, y0, y1, g) => { for (let y = y0, i = 0; y < y1 - 0.4; y += 0.5, i++) { const w = i % 2 ? 0.75 : 0.45; k.block(B.trim, f, g > 0 ? u : u - w, g > 0 ? u + w : u, y, y + 0.44, 0, 0.09); } };
  for (const [f, west] of [[side([W, 0.2], [W, S]), 1], [side([E, S], [E, 0.2]), 0]]) {
    const L = f.long, c = L - 8.75, m = west ? 8.75 : c; k.wall(B.brick, f, 0, L, 13, 27.4, 0, [...arched(f, [m], 19, 26.4, 3), ...arched(f, [m - 5.2, m + 5.2], 19.4, 23.2, 1.7)]); for (const u of [m - 5.2, m + 5.2]) round(f, u, 25.4, 0.75);
    k.block(B.foot, f, 0, L, 13, 17.6, 0, 0.12); d.pediment(f, m, 8.7, 27.5, 4.5, -0.25, 0.02, { m: B.brick, trim: B.trim, thick: 0.4, out: 0.45 }); round(f, m, 29.3, 0.8); quoins(f, 0, 17.6, 27.2, 1); quoins(f, L, 17.6, 27.2, -1); const h = d.hole(f, m, 1.5, 16.6, 18.8, { fill: d.plain(B.door) }); k.pane(B.door, f, h.u0, h.u1, h.y0, h.y1, 0.14); d.dress(f, h, 0.05, { m: B.trim, hood: "seg", sill: false });
  }
  { const f = side([W, S], [E, S]), at = bays(0.8, f.long - 0.8, 3); k.wall(B.brick, f, 0, f.long, 13, 27, 0, arched(f, at, 19, 25.6, 3)); k.block(B.foot, f, 0, f.long, 13, 17.6, 0, 0.12); d.cornice(f, 0, f.long, 27.5, { out: 0.5, h: 0.6, m: B.trim, ends: [1, 1] }); quoins(f, 0, 17.6, 26.8, 1); quoins(f, f.long, 17.6, 26.8, -1); }
  d.ridged(B.lead, W, E, -17.4, 0.3, 27.5, 31.9, { wall: B.brick, cap: B.lead }); k.lid(B.lead, [[W, S], [E, S], [E, -17.3], [W, -17.3]], 27.5); for (const u of [-6.8, 0.5, 8.2]) for (const [f, y] of [[side([u - 1.5, -17], [u + 1.5, -17]), 1], [side([u + 1.5, -0.1], [u - 1.5, -0.1]), 1]]) d.dormer(f, 1.5, 2.6, 27.5, 29, 0, -3.4, { m: B.lead, wall: B.trim, top: "seg", rise: 0.6, cols: 3, rows: 2 });
  // The lower north side, and the brick rooms beside the tower.
  const flat = (r, z, rows, m = B.brick) => { const p = box(...r); for (const f of around(p)) { const at = bays(0.6, f.long - 0.6, Math.max(1, Math.round(f.long / 3.6))); d.front(f, 0, f.long, 13, z, rows.map(([y, h, w]) => ({ y: [y, y + h], w, at, cols: 3, rows: 4, frame: 0.18 })), { m }); d.cornice(f, 0, f.long, z, { out: 0.35, h: 0.5, m: B.trim, ends: [1, 1] }); d.band(f, 0, f.long, 13, 17.6, 0.1, B.foot, [1, 1]); quoins(f, 0, 17.6, z - 0.6, 1); quoins(f, f.long, 17.6, z - 0.6, -1); } k.lid(B.lead, p, z); };
  flat([W, -3.4, 0.2, 9.2], 27.2, [[20, 4, 1.4]]); flat([-3.4, 4.6, 0.2, 6.6], 28.8, []); flat([4.6, E, 0.2, 7], 26.7, [[20, 3.6, 1.3]]); flat([-1.85, E, 7, 19.4], 31.7, [[18.6, 2.2, 1.2], [22.6, 2.2, 1.2], [26.6, 2.2, 1.2]]);
}, {
  zero: ZERO, turn: -15.75, building: "w90244113", id: "st-mary-le-bow", name: "St Mary-le-Bow", at: [51.513748, -0.093529], notes: "Plan and heights are from the Environment Agency's laser scans. The steeple follows photos and a drawing in The Builder of 1882, with its thin top parts estimated. The church's south, east and north sides are estimated.",
});
