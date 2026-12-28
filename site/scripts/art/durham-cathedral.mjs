// Durham Cathedral with its cloister, drawn for the map of Durham. Usage, from the main folder:
//   node site/scripts/art/durham-cathedral.mjs places/gb/durham
// Every wall and roof stands where the Environment Agency's 1 m laser scans of December 2017 and November 2021 show it. Windows, arcades and pinnacles are read from open photos on
// Wikimedia Commons by Michael D Beckwith and others, so their sizes are good to about half a meter. The photos show the north and east sides and the towers well, and the south side less.
import { BACK, BLACK, DARK, DOOR, East, FRESH, GLASS, LEAD, North, SLATE, STONE, South, TRIM, West, box, put, sides, stonework } from "./durham-kit.mjs";
import { ngon, square } from "./gothic.mjs";

// The middle of the crossing. Plans run east along the church, which is turned 8 degrees clockwise from true east. Heights are above the churchyard, 64.5 m over the sea.
const AT = [54.773502, -1.576271], TURN = -8;
const { PI, cos, sin, abs } = Math, k = stonework(), { s } = k, FOOT = -3;
const each = (n, a, b, f) => Array.from({ length: n }, (_, i) => f(a + ((b - a) * (i + 0.5)) / n, i));
const flat = (m, x0, x1, y0, y1, h) => k.lid(m, box(x0, x1, y0, y1), h);

/** A Norman side wall in bays: arches at the foot, a window, and a small one lighting the gallery. */
function aisle(f, u0, u1, n, foot, top, { gothic = false, low = true, foots = true } = {}) {
  const step = (u1 - u0) / n;
  const list = each(n, u0, u1, (u) => [
    foots ? [-1, 1].map((e) => k.blind(f, u + e * step * 0.21, step * 0.34, foot + 0.7, foot + 4.2, { mould: 0.24 })) : [],
    gothic ? k.pointed(f, u, 3.7, 5.9, 12.9, { rise: 2.9, lights: 4 }) : k.norman(f, u, 2.1, 5.7, 10.4),
    low ? (gothic ? [-0.65, 0.65].map((e) => k.norman(f, u + e, 0.75, 13.9, 15.1, { mould: 0.14 })) : k.norman(f, u, 0.95, 12.7, 14.5, { mould: 0.2 })) : [],
  ]);
  k.wall(STONE, f, u0, u1, FOOT, top, 0, list);
  for (let i = 0; i <= n; i++) { const u = u0 + step * i, w = gothic ? 0.65 : 0.5; k.block(STONE, f, Math.max(u0, u - w), Math.min(u1, u + w), FOOT, top - 0.5, 0, 0.4); }
  if (foots) k.string(f, u0, u1, foot + 4.9); k.string(f, u0, u1, gothic ? 13.3 : 11.6); k.string(f, u0, u1, top - 0.1, 0.45, 0.35); k.row(TRIM, f, u0, u1, 0.9, 0.35, top - 0.65, top - 0.28, 0, 0.32);
}
/** The upper wall of the nave, choir and transepts: a window between two small arches in each bay. */
function upper(f, u0, u1, n, y0, top) {
  const step = (u1 - u0) / n;
  k.wall(STONE, f, u0, u1, y0, top, 0, each(n, u0, u1, (u) => [k.norman(f, u, 1.25, top - 4.2, top - 1.5, { mould: 0.24 }), ...[-1, 1].map((e) => k.blind(f, u + e * 1.45, 0.8, top - 4, top - 2))]));
  for (let i = 0; i <= n; i++) { const u = u0 + step * i; k.block(STONE, f, Math.max(u0, u - 0.45), Math.min(u1, u + 0.45), y0, top - 0.4, 0, 0.3); }
  k.string(f, u0, u1, top - 0.05, 0.42, 0.35); k.row(TRIM, f, u0, u1, 0.9, 0.35, top - 0.6, top - 0.22, 0, 0.3);
}
/** An openwork parapet: thin posts under blocks, as on the towers. */
function openwork(m, f, u0, u1, y, high) {
  k.solid(m, f, u0, u1, y, y + 0.35, -0.35, 0.05);
  const n = Math.max(3, Math.round((u1 - u0) / 0.62)), step = (u1 - u0) / n;
  for (let i = 0; i <= n; i++) { const u = u0 + i * step; k.solid(m, f, Math.max(u0, u - 0.09), Math.min(u1, u + 0.09), y + 0.35, y + high * 0.72, -0.25, -0.02); }
  k.solid(m, f, u0, u1, y + high * 0.62, y + high * 0.72, -0.35, 0.05);
  const b = Math.max(2, Math.round((u1 - u0) / 2.5)), w = (u1 - u0) / b;
  for (let i = 0; i < b; i++) k.solid(m, f, u0 + w * (i + 0.2), u0 + w * (i + 0.8), y + high * 0.72, y + high, -0.35, 0.05);
}
/** Eight sides with a blind arcade on each. */
function octagon(m, c, r, y0, y1, tiers) {
  for (const f of sides(ngon(c, r, 8))) k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, 0, tiers.map(([a, b, fill, w = 0.62]) => k.blind(f, 0, f.long * w, a, b, { back: fill ?? BACK, deep: fill ? 0.5 : 0.2, mould: 0.14 })));
}

// The nave and its aisles
aisle(North(14.2), 7.7, 57.7, 7, 0, 16.1); aisle(South(-14.3), -57.7, -7.7, 7, 0, 16.3, { foots: false });
k.lean(LEAD, "x", -57.7, -7.6, [14.6, 16.05], [7.6, 18.7]); k.lean(LEAD, "x", -57.7, -7.6, [-14.7, 16.25], [-7.6, 18.6]);
upper(North(7.6), 7.6, 57.7, 7, 18, 23.9); upper(South(-7.6), -57.7, -7.6, 7, 18, 23.9);
k.roof(SLATE, STONE, "x", -70, -7, 0, 7.9, 23.9, 29.4, { ends: [0, 0] });
for (let i = 1; i < 14; i++) for (const [f, e] of [[North(14.4), -1], [South(-14.5), 1]]) { const x = -57.7 + i * 3.57, q = (d) => f.at(e * x, 0, d); k.bar(LEAD, [q(0)[0], 16.15, q(0)[2]], [q(0)[0], 18.72, q(-6.6)[2]], 0.1, 0.12); }

// The north doorway, with the sanctuary knocker, in its shallow porch
{ const f = North(17); k.wall(STONE, f, 43.6, 51.4, FOOT, 8, 0, [{ ...k.norman(f, 47.5, 3.1, 0.3, 5.4, { deep: 1.4, mould: 0.9, fill: DOOR }) }]);
  for (const [r, d] of [[1.75, 0.08], [2.15, 0.14]]) k.ring(f, 47.5, 3.85, r, r + 0.2, d);
  for (const [g, a, b] of [[East(-43.6), 14.2, 17], [West(-51.4), -17, -14.2]]) k.wall(STONE, g, a, b, FOOT, 8, 0, []);
  flat(LEAD, -51.4, -43.6, 14.2, 17, 7.9); k.battlement(STONE, f, 43.6, 51.4, 7.9, { low: 0.4, high: 0.5, pitch: 1.5, wide: 0.8 });
  for (const x of [-51.2, -43.8]) { k.square(STONE, x, 16.6, [[0.65, FOOT], [0.65, 10.4], [0.75, 10.4], [0.75, 10.7]]); k.square(STONE, x, 16.6, [[0.6, 10.7], [0.03, 12.6]]); } }

// The choir. Its south side has an old vestry against it, and a taller room beside that.
aisle(North(14.1), -44.6, -15, 4, 0, 15.9, { gothic: true }); k.lean(LEAD, "x", 15, 45.6, [14.5, 15.85], [7.6, 18.8]);
upper(North(7.6), -47, -7.6, 5, 18, 23.8); upper(South(-7.6), 7.6, 47, 5, 18, 23.8);
{ const f = South(-13.7); k.wall(STONE, f, 15, 25.3, 0, 20.9, 0, [18.2, 22.6].map((x) => [k.pointed(f, x, 2.9, 7, 13.4, { lights: 3 }), k.norman(f, x, 0.9, 15.6, 17.4)])); k.battlement(STONE, f, 15, 25.3, 20.9, { low: 0.35, high: 0.4 });
  k.string(f, 15, 25.3, 14.6); flat(LEAD, 15, 33.2, -13.7, -9.8, 20.95); flat(LEAD, 15, 33.2, -9.8, -7.6, 18.1); k.wall(STONE, North(-9.8), -33.2, -15, 18, 21, 0, []);
  const g = South(-22), e = East(33.2), w = West(25.3); k.wall(STONE, g, 25.3, 33.2, FOOT, 21, 0, [k.pointed(g, 29.2, 3.4, 11, 18, { lights: 4 }), [27.4, 31].map((x) => k.window(g, x, 1.2, 4.5, 7.5))]);
  k.wall(STONE, e, -22, -7.6, FOOT, 21, 0, [k.pointed(e, -18, 2.4, 11.5, 17.5, { lights: 3 })]); k.wall(STONE, w, 13.7, 22, FOOT, 21, 0, [k.pointed(w, 18, 2.4, 11.5, 17.5, { lights: 3 })]);
  flat(LEAD, 25.3, 33.2, -22, -13.7, 20.95); for (const [h, a, b] of [[g, 25.3, 33.2], [e, -22, -13.7], [w, 13.7, 22]]) { k.battlement(STONE, h, a, b, 20.95, { low: 0.35, high: 0.45 }); k.string(h, a, b, 9.5); }
  for (const x of [25.9, 32.6]) k.buttress(STONE, TRIM, g, x, 1.1, FOOT, [[9, 1.2], [18, 0.7]]);
  const v = South(-22.4); k.wall(STONE, v, 15, 25.3, FOOT, 5, 0, [17.6, 22.4].map((x) => k.window(v, x, 2, 1.4, 3.6, { lights: 3 }))); flat(LEAD, 15, 25.3, -22.4, -13.7, 5.05); k.battlement(STONE, v, 15, 25.3, 5, { low: 0.2, high: 0.4 }); k.wall(STONE, East(25.3), -22.4, -22, FOOT, 5, 0, []);
  aisle(South(-14.4), 33.2, 43.5, 1, 0, 15.5, { gothic: true, foots: false }); k.lean(LEAD, "x", 33.2, 46, [-14.8, 15.45], [-7.6, 18.4]); }
k.roof(SLATE, STONE, "x", 7, 53, 0, 7.9, 23.8, 29.4, { ends: [0, 0] });

/** The end of a transept: a great window, two roundels, an arcade and a gable. `f` faces outward and `u` runs along it. */
function front(f, y0, wide, { sill = 7, foots = true } = {}) {
  k.wall(STONE, f, -7.6, 7.6, y0, 24.2, 0, [foots ? [-2.1, 0, 2.1].map((u) => k.blind(f, u + wide, 1.75, 1.2, 4.9, { mould: 0.2 })) : [], k.pointed(f, wide, 6, sill, 21.4, { rise: 5.2, lights: 6, thick: 0.2 })]);
  for (const e of [-1, 1]) { k.ring(f, wide + e * 3.1, 22.4, 0, 0.95, 0.06); k.hoop(TRIM, f, [wide + e * 3.1, 22.4], [[1.25, 0], [1.2, 0.16], [0.95, 0.16], [0.95, 0.02]], 20); }
  k.string(f, -7.6, 7.6, 24.2);
  k.gable(STONE, f, [[-7.6, 24.2], [7.6, 24.2], [0, 30.6]], -0.6, 0.02);
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const u = e * (0.55 + i * 1.1); k.face(BACK, f, k.arched(u, 0.8, 24.6, 27.3 - i * 0.55 + 0.4, 0.4, 8), 0.05); k.block(TRIM, f, u - 0.62, u - 0.48, 24.6, 27.2 - i * 0.55, 0.02, 0.16); k.block(TRIM, f, u + 0.48, u + 0.62, 24.6, 27.2 - i * 0.55, 0.02, 0.16); }
  k.string(f, -3.6, 3.6, 24.5, 0.2, 0.2); k.bar(TRIM, f.at(-7.7, 24.1, -0.25), f.at(0, 30.75, -0.25), 0.75, 0.25); k.bar(TRIM, f.at(7.7, 24.1, -0.25), f.at(0, 30.75, -0.25), 0.75, 0.25);
}
/** The side aisle of a transept, which leans against its east wall. */
function chapel(n0, n1, end, dir) {
  const f = East(15), [a, b] = [Math.min(n0, n1), Math.max(n0, n1)];
  aisle(f, a, b, 2, 0, 15.4, { gothic: true }); k.lean(LEAD, "y", dir > 0 ? 7.6 : a, dir > 0 ? b : -7.6, [15.4, 15.3], [7.6, 19.3]);
  k.wall(STONE, West(15), dir > 0 ? -14.2 : 7.6, dir > 0 ? -7.6 : 14.2, 15, dir > 0 ? 15.8 : 20.9, 0, []); if (dir > 0) k.gable(STONE, West(15), [[-14.2, 15.8], [-7.6, 15.8], [-7.6, 18.75]], -0.3, 0);
  const g = dir > 0 ? North(end) : South(end), q = (x) => -dir * x, u0 = Math.min(q(7.6), q(15)), u1 = Math.max(q(7.6), q(15));
  k.wall(STONE, g, u0, u1, FOOT, 15.4, 0, [k.pointed(g, q(11.2), 2.6, 5.7, 11.8, { lights: 3, rise: 2.4 }), [-0.7, 0.7].map((e) => [k.norman(g, q(11.2) + e, 0.7, 13.2, 14.6, { mould: 0.14 }), k.blind(g, q(11.2) + e * 1.7, 2, 0.7, 4.3, { mould: 0.2 })])]);
  k.gable(STONE, g, dir > 0 ? [[u0, 15.4], [u1, 15.4], [u1, 20.6], [u0, 16.4]] : [[u0, 15.4], [u1, 15.4], [u1, 16.4], [u0, 20.6]], -0.5, 0);
  k.bar(TRIM, g.at(q(15.1), 16.4, -0.2), g.at(q(7.6), 20.7, -0.2), 0.7, 0.25); k.string(g, u0, u1, 4.9); k.string(g, u0, u1, 12.6); k.block(STONE, g, Math.min(q(13.6), q(15.4)), Math.max(q(13.6), q(15.4)), FOOT, 16.2, 0, 0.4); k.pinnacle(STONE, [15, end - dir * 0.4], 0.42, 16.2, 2.4);
}

// The north transept, with a big stair turret at its west corner and a slim one at the other
front(North(28.3), FOOT, 0, {}); chapel(14.2, 28, 28.1, 1);
aisle(West(-7.6), -28.3, -14.2, 2, 0, 18.4, {}); upper(West(-7.6), -28.3, -8, 3, 18, 23.9); upper(East(7.6), 8, 28.3, 3, 18, 23.9);
k.roof(SLATE, STONE, "y", 7, 27.8, 0, 7.9, 23.9, 29, { ends: [0, 0] });
{ const c = [-6, 26.4]; for (const f of sides(square(c, 2.75))) { k.wall(STONE, f, -2.75, 2.75, FOOT, 24, 0, [k.blind(f, 0, 1.5, 20, 22.8, { mould: 0.16 }), k.norman(f, 0, 0.35, 13, 14.3, { mould: 0, bar: false }), k.norman(f, 0, 0.35, 8.6, 9.9, { mould: 0, bar: false })]); k.string(f, -2.85, 2.85, 4.9); k.string(f, -2.85, 2.85, 19.2); k.string(f, -2.85, 2.85, 24, 0.25); }
  octagon(STONE, c, 2.7, 24, 33, [[24.5, 27.2], [28, 30], [30.6, 32.6, BLACK, 0.42]]); for (const y of [24.1, 27.6, 30.3, 33]) k.lathe(TRIM, c, 8, [[2.7, y - 0.12], [2.85, y - 0.12], [2.85, y + 0.12], [2.7, y + 0.12]], 0, false);
  k.lathe(LEAD, c, 8, [[2.6, 33.05]]); for (const f of sides(ngon(c, 2.75, 8))) openwork(STONE, f, -f.long / 2, f.long / 2, 33, 1.15); for (const p of ngon(c, 2.7, 8)) k.pinnacle(STONE, p, 0.17, 33.4, 2.1);
  const d = [6.6, 26.9]; for (const f of sides(square(d, 1.45))) { k.wall(STONE, f, -1.45, 1.45, FOOT, 32.4, 0, [k.norman(f, 0, 0.62, 29.4, 31.6, { fill: BLACK }), k.blind(f, 0, 1.2, 25, 27.6, { mould: 0.14 })]); k.string(f, -1.55, 1.55, 28.3); k.string(f, -1.55, 1.55, 32.4, 0.25); openwork(STONE, f, -1.45, 1.45, 32.4, 1.1); } k.lathe(LEAD, d, 4, [[1.4, 32.45]]); for (const p of square(d, 1.35)) k.pinnacle(STONE, p, 0.17, 32.8, 2); }

// The south transept
front(South(-29.3), FOOT, 0, { sill: 12.8, foots: false }); chapel(-14.2, -29, -29.1, -1);
aisle(West(-7.6), 14.2, 29.3, 2, 0, 18.4, { foots: false }); upper(West(-7.6), 8, 29.3, 3, 18, 23.9); upper(East(7.6), -29.3, -8, 3, 18, 23.9);
k.roof(SLATE, STONE, "y", -28.8, -7, 0, 7.9, 23.9, 29, { ends: [0, 0] });
{ const c = [-6.2, -26.9]; for (const f of sides(square(c, 2.6))) { k.wall(STONE, f, -2.6, 2.6, FOOT, 24, 0, []); k.string(f, -2.7, 2.7, 24, 0.25); } octagon(STONE, c, 2.55, 24, 29.9, [[25, 28.6]]); k.lathe(TRIM, c, 8, [[2.55, 29.6], [2.8, 29.7], [2.8, 30], [2.5, 30.2]], 0, false); k.lathe(LEAD, c, 8, [[2.6, 30.1], [0.1, 30.5]]);
  const d = [6.3, -27.7]; for (const f of sides(square(d, 1.6))) k.wall(STONE, f, -1.6, 1.6, FOOT, 27, 0, [k.blind(f, 0, 1.4, 24.2, 26.4, { mould: 0.14 })]); k.lathe(TRIM, d, 4, [[1.6, 26.9], [1.8, 27], [1.8, 27.2], [1.5, 27.4]]); }

// The central tower, in two stages. Its upper one is the darker stone.
{ const H = 7.75, c = [0, -0.4];
  for (const f of sides(square(c, H))) {
    k.wall(STONE, f, -H, H, 22, 51.8, 0, [-1.75, 1.75].map((u) => [k.pointed(f, u, 1.95, 33.5, 48.2, { rise: 1.9, lights: 2, cross: 0, deep: 0.7, thick: 0.18 }), k.blind(f, u, 1.95, 29.8, 33, { rise: 1.2 })]));
    k.wall(DARK, f, -H, H, 51.8, 66.6, -0.15, [-2.3, 2.3].map((u) => ({ ...k.arcade(f, u - 1.45, u + 1.45, 56.6, 63.2, 1, { pier: 0.3, open: { 0: BLACK }, pointed: true, column: false })[0] })));
    for (const u of [-2.3, 2.3]) { k.block(TRIM, f, u - 0.09, u + 0.09, 56.6, 62, -0.7, -0.3); ogee(f, u, 63.2, 1.6, 2.9, DARK); } for (const u of [-1.75, 1.75]) { ogee(f, u, 48.2, 1.25, 2.4, STONE); k.block(TRIM, f, u - 1, u + 1, 40.2, 40.6, -0.6, -0.3); }
    for (const u of [-4.2, 0, 4.2]) { k.block(STONE, f, u - 0.28, u + 0.28, 30, 51.6, 0, 0.32); k.block(DARK, f, u - 0.25, u + 0.25, 54, 66.4, -0.15, 0.25); k.pinnacle(STONE, u === 0 ? near(f, 0, 0.3) : near(f, u, 0.2), 0.22, 50.2, 2.6); }
    // The gallery between the stages
    k.string(f, -H, H, 51.7, 0.45, 0.4, DARK); k.battlement(DARK, f, -H, H, 51.9, { low: 1.5, high: 0.8, wide: 1, pitch: 1.75, thick: 0.3 }); for (let u = -7; u <= 7; u += 0.7) k.block(BLACK, f, u - 0.14, u + 0.14, 52.3, 53.2, 0.05, 0.09);
    k.string(f, -H, H, 31.4); k.string(f, -H, H, 66.6, 0.5, 0.45, DARK); k.solid(DARK, f, -H, H, 66.4, 67, -0.5, 0); openwork(DARK, f, -H + 1.2, H - 1.2, 66.9, 3.6);
    // Two buttresses at each corner, thinner as they rise, with small pinnacles where they step back
    for (const e of [-1, 1]) { const u = e * (H - 1.05); k.buttress(STONE, TRIM, f, u, 1.75, 22, [[38, 1.75], [51.5, 1.3]]); k.buttress(DARK, TRIM, f, u, 1.5, 50, [[58.6, 0.85], [66.2, 0.42]]); for (const [y, d] of [[37.4, 1.6], [50.6, 1.15], [58, 0.75]]) { const p = near(f, u, d); k.pinnacle(y > 45 ? DARK : STONE, p, 0.3, y - 1, 4.4); } for (const y of [28, 34, 43]) k.block(DARK, f, u - 0.5, u + 0.5, y, y + 2, 1.3, 1.95 - (y > 38 ? 0.4 : 0)); }
  }
  for (const p of square(c, H - 0.55)) { k.square(DARK, p[0], p[1], [[0.85, 64], [0.85, 70.1], [0.98, 70.2], [0.98, 70.5], [0.6, 70.8]]); }
  // The stair at the southeast corner stands out a little
  k.lathe(STONE, [6.9, -8.3], 8, [[1.35, 22], [1.35, 50]]); k.lathe(DARK, [6.9, -8.1], 8, [[1.3, 50], [1.3, 66.6]]);
  k.lathe(LEAD, c, 4, [[H - 0.3, 67.6], [0.1, 69]]); k.turned("metal #8d9092", 0, -0.4, [[0.11, 69], [0.06, 77.5]], 6); }
/** The spot `d` meters in front of a side, as [east, north]. */
function near(f, u, d) { const [x, , z] = f.at(u, 0, d); return [x, -z]; }
/** A curved hood over a window that ends in a tall finial. */
function ogee(f, u, y, half, high, m) {
  const pts = [[half, -half * 1.05], [half * 0.86, -half * 0.35], [half * 0.45, half * 0.3], [0.14, high * 0.55], [0.09, high]];
  for (const e of [-1, 1]) for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; k.bar(m === DARK ? DARK : TRIM, f.at(u + e * a, y + b, 0.06), f.at(u + e * c, y + d, 0.06), 0.2, 0.26); }
  k.block(TRIM, f, u - 0.3, u + 0.3, y + high * 0.72, y + high * 0.86, 0, 0.22);
}

// The Chapel of the Nine Altars at the east end, a newer and paler cross-building with four spires
{ const X0 = 46.4, X1 = 61.7, N = 22.6, f = East(X1), R = 21.7;
  const bays = [-13.4, 0, 13.4];
  k.wall(FRESH, f, -N, N, FOOT - 1, 25.2, 0, bays.flatMap((v) => [-2.85, 0, 2.85].flatMap((e) => [k.pointed(f, v + e, 1.75, 2.6, 11.4, { rise: 1.6, lights: 1, deep: 0.8 }), v ? k.pointed(f, v + e, 1.75, 13.8, 21.4 - abs(e) * 0.2, { rise: 1.6, lights: 1, deep: 0.8 }) : [], k.blind(f, v + e, 2.2, -1.6, 1.4, { rise: 1.4 })])));
  k.string(f, -N, N, 2, 0.3); k.string(f, -N, N, 12.6, 0.3); k.string(f, -N, N, 23.6, 0.3); k.battlement(FRESH, f, -N, N, 24.3, { low: 1, high: 0.3, wide: 1.4 });
  // The rose window
  k.face(GLASS, f, Array.from({ length: 40 }, (_, i) => [4.1 * cos((i / 40) * 2 * PI), 18.2 + 4.1 * sin((i / 40) * 2 * PI)]), 0.03); k.hoop(TRIM, f, [0, 18.2], [[4.9, 0], [4.8, 0.3], [4.2, 0.3], [4.1, 0.04]], 40); k.hoop(TRIM, f, [0, 18.2], [[1.35, 0.03], [1.3, 0.16], [1.05, 0.16], [1, 0.03]], 24);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, [c, e] = [cos(a), sin(a)], r = i % 2 ? 2.7 : 1.2; k.bar(TRIM, f.at(c * r, 18.2 + e * r, 0.1), f.at(c * 4.2, 18.2 + e * 4.2, 0.1), 0.13, 0.13); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; k.hoop(TRIM, f, [2.35 * cos(a), 18.2 + 2.35 * sin(a)], [[0.62, 0.14], [0.5, 0.14]], 10); }
  for (const v of [-6.7, 6.2]) { k.buttress(FRESH, TRIM, f, v, 2.4, FOOT - 1, [[13, 3], [25.2, 1.8]]); k.pinnacle(FRESH, near(f, v, 0.8), 0.7, 24.6, 4); }
  // The north end has one great window of six lights, and the south end two
  const n = North(N), o = South(-N);
  k.wall(FRESH, n, -X1, -X0, FOOT, 24, 0, [k.pointed(n, -53.4, 7.4, 3.8, 19.6, { rise: 6, lights: 6, thick: 0.22, deep: 0.8, mould: 0.4 })]);
  k.wall(FRESH, o, X0, X1, FOOT, 24, 0, [-2.6, 2.6].map((e) => k.pointed(o, 53.4 + e, 3.2, 5, 18.6, { rise: 2.8, lights: 3, deep: 0.8, mould: 0.35 })));
  for (const [h, q] of [[n, -1], [o, 1]]) { const m = q * 53.2; k.string(h, Math.min(q * X0, q * X1), Math.max(q * X0, q * X1), 20.6); k.gable(FRESH, h, [[m - 6.7, 24], [m + 6.7, 24], [m, 30.8]], -0.6, 0.02);
    for (let i = -3; i <= 3; i++) { const top = 24.6 - abs(i) * 0.15; k.face(BLACK, h, k.arched(m + i * 1.25, 0.8, 21.2, top - 0.3, 0.6, 8), 0.04); for (const e of [-0.56, 0.56]) k.block(TRIM, h, m + i * 1.25 + e - 0.08, m + i * 1.25 + e + 0.08, 21.2, top - 0.6, 0, 0.22); } k.string(h, m - 5, m + 5, 24.9, 0.25);
    k.face(BLACK, h, k.arched(m, 1.1, 25.6, 28.2, 0.9, 8), 0.05); for (const e of [-1.35, 1.35]) k.face(BACK, h, k.arched(m + e, 0.9, 25.6, 27.2, 0.7, 8), 0.05); k.bar(TRIM, h.at(m - 6.8, 23.9, -0.2), h.at(m, 30.9, -0.2), 0.8, 0.28); k.bar(TRIM, h.at(m + 6.8, 23.9, -0.2), h.at(m, 30.9, -0.2), 0.8, 0.28); }
  const w = West(X0); for (const [a, b] of [[-N, -14.1], [14.4, N]]) { const m = (a + b) / 2 + (a < 0 ? 0.6 : -0.6); k.wall(FRESH, w, a, b, FOOT, 24, 0, [k.pointed(w, m, 2.4, 5, 12.5, { lights: 3 }), k.pointed(w, m, 2, 15, 21, { lights: 2 })]); k.string(w, a, b, 24, 0.3); }
  for (const [a, b] of [[-14.1, -7], [7, 14.4]]) k.wall(FRESH, w, a, b, 15, 24, 0, []);
  k.roof(SLATE, FRESH, "y", -N + 0.5, N - 0.5, 53.2, 6.5, 24, 29.5, { ends: [0, 0], over: 0.1 }); flat(LEAD, 59.6, X1, -N, N, 24.4); k.wall(FRESH, West(59.6), -N, N, 23.2, 24.5, 0, []);
  for (const c of [[45.3, R], [60.9, R], [45.6, -R], [60.9, -R]]) {
    octagon(FRESH, c, 2.75, FOOT - 1, 27.3, [[20.8, 26.4, undefined, 0.5], [12.6, 18.6, undefined, 0.5]]); for (const y of [2, 11.6, 19.8]) k.lathe(TRIM, c, 8, [[2.75, y - 0.15], [2.92, y - 0.15], [2.92, y + 0.12], [2.75, y + 0.12]], 0, false);
    k.lathe(DARK, c, 8, [[2.75, 27.1], [3.05, 27.5], [3.05, 28], [2.8, 28.2], [0.42, 40.6], [0.4, 41]]); for (const p of ngon([0, 0], 1, 8)) k.bar(DARK, [c[0] + p[0] * 2.72, 28.3, -(c[1] + p[1] * 2.72)], [c[0] + p[0] * 0.4, 40.7, -(c[1] + p[1] * 0.4)], 0.22);
    k.turned(DARK, ...c, [[0.4, 40.9], [0.5, 41.2], [0.85, 41.5], [0.85, 41.8], [0.4, 42.1], [0.35, 42.3], [0.5, 42.6], [0.05, 43.2]], 8);
  } }

// The two west towers, alike, and the wall with the great west window between them
function tower(c) {
  const H = 6.55, at = [20.2, 26.2, 31, 36.4, 40.3];
  for (const [i, f] of sides(square(c, H)).entries()) {
    const list = [k.arcade(f, -4.6, 4.6, 20.8, 25.6, 5, { open: i % 2 ? { 0: BLACK, 2: BLACK, 4: BLACK } : { 1: BLACK, 3: BLACK }, pointed: true, slats: false }), k.arcade(f, -4.7, 4.7, 26.8, 30.4, 7, { mould: 0.12 }), k.arcade(f, -4.5, 4.5, 31.8, 35.9, 6, { open: { 0: BLACK, 1: BLACK, 2: BLACK, 3: BLACK, 4: BLACK, 5: BLACK }, pointed: true, pier: 0.44, slats: false, mould: 0.14 }), k.arcade(f, -4.7, 4.7, 37.4, 39.5, 11)];
    if (i !== 1) list.push(k.norman(f, 0, 1.7, 12.4, 16.6), k.norman(f, 0, 2.1, 5, 9.6), k.arcade(f, -4.4, 4.4, 17.3, 19.6, 8));
    k.wall(STONE, f, -H, H, i === 1 ? 15 : -8, 42.2, 0, list);
    for (const y of [11, ...at]) k.string(f, -H - 0.3, H + 0.3, y, 0.32); k.string(f, -H, H, 42.1, 0.45, 0.4); k.row(TRIM, f, -H, H, 0.8, 0.35, 41.1, 41.6, 0, 0.35);
    // Broad flat strips at the corners, and slim columns up them
    for (const e of [-1, 1]) { k.block(STONE, f, e > 0 ? H - 1.65 : -H - 0.28, e > 0 ? H + 0.28 : -H + 1.65, i === 1 ? 15 : -8, 41.8, 0, 0.28); for (const y of at) for (const o of [0.35, 1.15]) k.block(TRIM, f, e * (H - o) - 0.08, e * (H - o) + 0.08, y + 0.4, Math.min(41.6, y + 4.6), 0.28, 0.4); }
    openwork(STONE, f, -H + 0.9, H - 0.9, 42.3, 1.6); { const p = near(f, 0, -0.1); k.square(STONE, p[0], p[1], [[0.42, 42.3], [0.42, 43.9]]); k.pinnacle(STONE, p, 0.34, 43.8, 2.6); }
    for (const e of [-1, 1]) for (const [y, h] of [[21, 25.2], [26.8, 30.3], [31.8, 35.8], [37.4, 39.4]]) k.face(BACK, f, k.arched(e * (H - 0.72), 0.95, y, h, 0.6, 6), 0.3);
  }
  for (const p of square(c, H - 0.35)) { k.square(STONE, p[0], p[1], [[0.95, 41.8], [0.95, 44.3], [1.08, 44.4], [1.08, 44.6]]); for (const f of sides(square(p, 0.95))) k.face(BACK, f, k.arched(0, 0.9, 42.6, 44.1, 0.45, 6), 0.03); k.pinnacle(STONE, p, 0.66, 44.5, 5); }
  k.lathe(LEAD, c, 4, [[H - 0.3, 42.2], [0.1, 42.8]]);
}
tower([-64.4, 11.3]); tower([-64.4, -11.3]);
{ const f = West(-70.2); k.wall(STONE, f, -4.8, 4.8, 4, 29.4, 0, [k.pointed(f, 0, 6.6, 11.4, 25, { rise: 4.4, lights: 7, thick: 0.2, deep: 1, mould: 0.5 }), k.arcade(f, -4.4, 4.4, 26.4, 28.8, 8)]); k.string(f, -4.8, 4.8, 25.8); k.string(f, -4.8, 4.8, 29.3); k.gable(STONE, f, [[-4.8, 29.4], [4.8, 29.4], [0, 32]], -0.6, 0); }

// The Galilee Chapel, low and wide, on the edge of the cliff
{ const G = -14, W0 = -88, E1 = -70.8, wall = (f, u0, u1, y0, y1, l) => { k.wall(STONE, f, u0, u1, y0, y1, 0, l); k.battlement(STONE, f, u0, u1, y1, { low: 0.25, high: 0.45, wide: 1, pitch: 1.8, thick: 0.35 }); };
  const n = North(13.6), o = South(-12.4), w = West(W0), up = [North(8.2), South(-7.8)];
  wall(n, 71, 88, G, 6.2, [k.norman(n, 74, 2.2, 0.2, 3.6, { deep: 1, fill: DOOR, mould: 0.5 }), [79, 84].map((u) => k.pointed(n, u, 2.6, 1.6, 5.2, { lights: 3, rise: 1.4 }))]); wall(o, -88, -71, G, 6.2, [-84.5, -79.5, -74.5].map((u) => k.pointed(o, u, 2.6, 1.6, 5.2, { lights: 3, rise: 1.4 })));
  wall(w, -13.6, -8.2, G, 6.2, [k.pointed(w, -10.9, 2.8, 1, 5.2, { lights: 3, rise: 1.5 })]); wall(w, 7.8, 12.4, G, 6.2, [k.pointed(w, 10.1, 2.6, 1, 5.2, { lights: 3, rise: 1.5 })]); wall(w, -8.2, 7.8, G, 8.8, [-5.4, 0, 5].map((u) => k.pointed(w, u, 3, 1, 6.6, { lights: 3, rise: 1.8 })));
  for (const u of [-13, -8.2, -2.7, 2.5, 7.8, 11.9]) k.buttress(STONE, TRIM, w, u, 1.2, G, [[-3, 2.2], [6, 1]]);
  wall(up[0], 71, 88, 5.8, 8.8, [73, 76.5, 80, 83.5, 86.4].map((u) => k.window(up[0], u, 1.6, 6.9, 8.3, { lights: 3 }))); wall(up[1], -88, -71, 5.8, 8.8, [73, 76.5, 80, 83.5, 86.4].map((u) => k.window(up[1], -u, 1.6, 6.9, 8.3, { lights: 3 })));
  k.lean(LEAD, "x", W0, E1, [13.6, 6.1], [8.2, 6.7]); k.lean(LEAD, "x", W0, E1, [-12.4, 6.1], [-7.8, 6.7]); k.roof(LEAD, STONE, "x", W0, E1, 0.2, 8, 8.8, 10, { over: 0, ends: [1, 0] }); }

// The cloister: four covered walks around a lawn
{ const [X0, X1, N0, N1] = [-47, -13.4, -54, -20.7], sidesOf = [[North(N0), -X1, -X0], [South(N1), X0, X1], [East(X0), N0, N1], [West(X1), -N1, -N0]];
  for (const [f, a, b] of sidesOf) { const n = 11, step = (b - a) / n; k.wall(STONE, f, a, b, -1, 4.6, 0, each(n, a, b, (u) => k.pointed(f, u, step - 0.85, 0.9, 3.9, { rise: 0.9, lights: 3, deep: 0.35, mould: 0, thick: 0.12 }))); for (let i = 1; i < n; i++) k.buttress(STONE, TRIM, f, a + i * step, 0.5, -1, [[3.6, 0.55]]); k.battlement(STONE, f, a, b, 4.5, { low: 0.2, high: 0.3, wide: 0.9, pitch: 1.6, thick: 0.3 }); }
  const roof = [[-52, -8.4, N1, -14.3], [-52, -8.4, -59.2, N0], [-52, X0, N0, N1], [X1, -8.4, N0, N1]]; for (const [a, b, c, d] of roof) flat(LEAD, a, b, c, d, 4.75); }

/** A long range of rooms with a low lead roof behind battlements. `rows` lists its windows: [side, from, to, how many, sill, head, width]. */
function range(x0, x1, y0, y1, eave, ridge, axis, rows, { foot = FOOT, m = STONE } = {}) {
  const f = { N: [North(y1), -x1, -x0], S: [South(y0), x0, x1], E: [East(x1), y0, y1], W: [West(x0), -y1, -y0] };
  for (const [side, [g, a, b]] of Object.entries(f)) {
    k.wall(m, g, a, b, foot, eave, 0, rows.filter((r) => r[0] === side).flatMap(([, u0, u1, n, sill, head, w, arch]) => each(n, u0, u1, (u) => (arch ? k.pointed(g, u, w, sill, head, { rise: w * 0.42, lights: 2, cross: 0, deep: 0.35, thick: 0.14 }) : k.window(g, u, w, sill, head, { lights: Math.max(2, Math.round(w / 0.7)), rows: head - sill > 2.4 ? 2 : 1 })))));
    k.string(g, a, b, eave - 0.1, 0.22); k.battlement(m, g, a, b, eave, { low: 0.45, high: 0.6, wide: 1.5, pitch: 2.6 });
  }
  const c = axis === "x" ? (y0 + y1) / 2 : (x0 + x1) / 2, h = axis === "x" ? (y1 - y0) / 2 : (x1 - x0) / 2;
  k.roof(LEAD, m, axis, axis === "x" ? x0 : y0, axis === "x" ? x1 : y1, c, h, eave + 0.05, ridge, { over: 0 });
}
range(-66.5, -51.8, -77.8, -18.2, 13.4, 14.8, "y", [["W", 20, 76, 10, 6.8, 11.4, 2.3], ["W", 20, 76, 10, 0.6, 3, 1.4], ["E", -58, -20, 8, 6.8, 11.2, 2.3], ["S", -64, -54, 2, 6.8, 11.2, 2.3]]); // the monks' dormitory
range(-51.8, -8.6, -71.4, -59.2, 11.8, 12.9, "x", [["N", 11, 50, 9, 6.6, 10.4, 2.1, 1], ["S", -50, -11, 9, 4.6, 10.2, 2.2, 1], ["S", -50, -11, 9, 0.6, 2.4, 1.1]]); // the refectory, now a library
range(-8.6, 1.9, -76, -51, 12.2, 13.1, "y", [["E", -58, -51, 2, 6.4, 9.8, 1.8], ["E", -76, -73, 1, 6.4, 9.8, 1.8], ["S", -7, 1, 2, 6.4, 9.8, 1.8], ["S", -7, 1, 2, 1, 3.6, 1.6]]);
range(1.9, 18, -73, -58, 9, 9.8, "x", [["N", -17, -3, 4, 5.4, 7.8, 1.5], ["N", -17, -3, 4, 1.2, 3.8, 1.5], ["S", 3, 17, 4, 5.4, 7.8, 1.5], ["S", 3, 17, 4, 1.2, 3.8, 1.5]]);
range(18, 27.4, -76, -57.6, 11, 12.1, "y", [["E", -75, -58.5, 4, 6.8, 9.6, 1.8], ["E", -75, -58.5, 4, 2, 4.8, 1.8], ["N", -26.5, -19, 2, 6.8, 9.6, 1.8], ["N", -26.5, -19, 2, 2, 4.8, 1.8]]);
range(15, 32, -82.6, -76, 9, 9.8, "x", [["S", 16, 31, 5, 5.4, 7.6, 1.5], ["S", 16, 31, 5, 1.2, 3.8, 1.5], ["E", -82, -77, 1, 5.4, 7.6, 1.5]]);
range(-8.6, 8.4, -34.6, -29.4, 11.4, 12.2, "x", [["E", -34, -30, 1, 6, 9, 1.8, 1]]);

// The chapter house, with a round end
{ const pts = [[-8.6, -50.6], [11, -50.6], [15.6, -48.6], [18.4, -44.9], [18.4, -39.9], [15.6, -36.2], [11, -34.4], [-8.6, -34.4]];
  for (const [i, f] of sides(pts).entries()) { const L = f.long / 2; const list = i === 7 ? [] : i > 0 && i < 6 ? k.norman(f, 0, 1.6, 5, 9.4) : [-6, 0, 6].map((u) => k.norman(f, u, 1.6, 5, 9.4)); k.wall(STONE, f, -L, L, FOOT, 13.6, 0, [list]); k.string(f, -L, L, 3.8); k.string(f, -L, L, 13.4); for (const e of [-1, 1]) k.block(STONE, f, e * (L - 0.5) - 0.5, e * (L - 0.5) + 0.5, FOOT, 13.2, 0, 0.4); k.battlement(STONE, f, -L, L, 13.6, { low: 0.35, high: 0.5 }); }
  k.lid(LEAD, pts, 13.7); k.roof(LEAD, STONE, "x", -8.6, 13, -42.5, 7.6, 13.7, 14.9, { over: 0 }); }

// The Great Kitchen, eight-sided with a lantern
{ const c = [-46.6, -82.4]; range(-52, -36.4, -77.8, -71.4, 8, 8.8, "x", [["E", -76.5, -72.5, 1, 3, 5.6, 1.6]]);
  for (const f of sides(ngon(c, 6.9, 8))) { const L = f.long / 2; k.wall(STONE, f, -L, L, FOOT, 12.4, 0, [k.pointed(f, 0, 1.9, 5.4, 9.8, { lights: 2 })]); for (const e of [-1, 1]) k.buttress(STONE, TRIM, f, e * (L - 0.45), 0.9, FOOT, [[6, 1.1], [11, 0.6]]); k.battlement(STONE, f, -L, L, 12.4, { low: 0.45, high: 0.55 }); }
  k.lathe(LEAD, c, 8, [[6.8, 12.6], [2, 13.8]]); k.lathe(STONE, c, 8, [[1.9, 13.4], [1.9, 15]]); k.lathe(LEAD, c, 8, [[2.2, 15], [0.1, 16.3]]); for (const f of sides(ngon(c, 1.92, 8))) k.pane(BLACK, f, -0.5, 0.5, 13.9, 14.8, 0.02); }

k.turn(TURN);
console.log(k.count());
await put(k.save(), process.argv[2] ?? "durham-cathedral.glb", {
  building: "r3584722", id: "durham-cathedral", name: "Durham Cathedral", at: AT,
  notes: "Drawn in site/scripts/art/durham-cathedral.mjs, with the cloister and the ranges around it. Walls, roofs and towers are placed and measured from the Environment Agency's 1 m laser scans of December 2017 and November 2021, which reach 70.8 m above the churchyard at the central tower's parapet. Windows, arcades, buttresses and pinnacles are read from open photos on Wikimedia Commons and are good to about half a meter. The south side, the ranges around the cloister and the windows that no photo shows are estimated.",
});
