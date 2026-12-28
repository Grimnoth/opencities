// Draws numbers 10, 11 and 12 Downing Street: black brick, white bands, sash windows and the famous door.
//   node site/scripts/art/london-downing-street.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, side } from "./london-kit.mjs";

const ZERO = 3.69, STREET = 3.6, SOUTH = -14.4; // The map's ground, the street, and the line of the fronts.
const B = { ...M, black: "brick #2d2e33", red: "brick #9a5a41", white: "paint #ece9e0", slate: "slate #5b6067" };
const low = STREET - 1.5;

/** A black house of three floors behind a parapet, with a steep roof and dormers. `f` is its street front. */
function house(d, u0, u1, at, { ground = B.black, doors, extra = [] }) {
  const { k } = d, f = side([u0, SOUTH], [u1, SOUTH]), skip = at.map((_, i) => i).filter((i) => doors.includes(i)), sash = { w: 1.25, at, m: B.white, frame: 0.05, out: 0.06 };
  const first = d.front(f, 0, f.long, 9.4, 18.5, [{ ...sash, y: [10.75, 13.55], cols: 3, rows: 6 }, { ...sash, y: [15, 17.3], cols: 3, rows: 4 }], { m: B.black });
  const holes = doors.map((i) => d.hole(f, at[i], 1.35, STREET + 0.35, 7, { arch: true, rise: 0.62, deep: 0.35, fill: d.plain(B.door) }));
  d.front(f, 0, f.long, low, 9.4, [{ ...sash, y: [5.1, 7.9], cols: 3, rows: 4, skip }], { m: ground, extra: holes });
  for (const [i, h] of holes.entries()) {
    const c = at[doors[i]], e = -0.3;
    // A white surround with a flat hood, the fanlight's rays, panels, and steps.
    d.dress(f, h, 0, { frame: 0.32, sill: false, m: B.white, out: 0.2 }); k.block(B.white, f, c - 1.25, c + 1.25, 7.45, 7.65, 0, 0.5); for (const g of [-1, 1]) k.block(B.white, f, c + g * 0.98 - 0.12, c + g * 0.98 + 0.12, 6.95, 7.45, 0, 0.38);
    k.hoop(B.white, f, [c, 6.38], [[0.6, e], [0.6, e + 0.04], [0.52, e + 0.04]], 10, 0, 0.5); k.block(B.white, f, c - 0.67, c + 0.67, 6.3, 6.4, e, e + 0.05);
    for (let j = 1; j < 6; j++) { const a = (j * Math.PI) / 6; k.slab(B.white, f, [[c + 0.03 * Math.sin(a), 6.38 - 0.03 * Math.cos(a)], [c + 0.55 * Math.cos(a) + 0.02 * Math.sin(a), 6.38 + 0.55 * Math.sin(a) - 0.02 * Math.cos(a)], [c + 0.55 * Math.cos(a) - 0.02 * Math.sin(a), 6.38 + 0.55 * Math.sin(a) + 0.02 * Math.cos(a)]], e, e + 0.03); }
    for (const [a, b, y0, y1] of [[-0.5, -0.08, 4.2, 4.9], [0.08, 0.5, 4.2, 4.9], [-0.5, -0.08, 5.1, 6.1], [0.08, 0.5, 5.1, 6.1]]) k.block(B.door, f, c + a, c + b, y0, y1, e - 0.05, e + 0.05);
    d.steps(f, c - 0.9, c + 0.9, STREET, STREET + 0.35, 0, 0.35, B.trim);
    for (const g of [-1, 1]) { k.block(B.iron, f, c + g * 1.05 - 0.03, c + g * 1.05 + 0.03, STREET, 7.6, 1.1, 1.16); k.block(B.lamp, f, c + g * 1.05 - 0.14, c + g * 1.05 + 0.14, 7.6, 8, 1, 1.28); }
  }
  for (const y of extra) d.band(f, 0, f.long, y[0], y[1], 0.1, B.white);
  d.parapet(f, 0, f.long, 18.5, 19.3, { m: B.black, cap: B.white });
  const roof = box(u0 + 0.2, u1 - 0.2, SOUTH + 1, 0.2);
  d.mansard(B.slate, B.lead, roof, 18.4, 23.1, 4.2);
  for (const c of at.filter((_, i) => i % 2 === 0)) d.dormer(f, c, 1.5, 19.2, 20.9, -1.4, -4, { m: B.white, trim: B.white, top: "flat", rows: 3 });
  // The railings along the pavement.
  const gaps = doors.map((i) => at[i]);
  for (let u = 0.1; u < f.long; u += 0.34) if (!gaps.some((c) => Math.abs(u - c) < 1.05)) k.block(B.iron, f, u - 0.02, u + 0.02, STREET, STREET + 1.35, 1.6, 1.64);
  let from = 0; for (const c of [...gaps, f.long + 1]) { if (c - 1 > from) k.block(B.iron, f, from, Math.min(c - 1, f.long), STREET + 1.18, STREET + 1.23, 1.59, 1.65); from = c + 1; }
  return first;
}

const ten = (d) => {
  const { k } = d, u0 = 11.3, u1 = 32.7, at = [1.6, 4.35, 7.1, 9.85, 12.6, 16.2, 19.4];
  house(d, u0, u1, at, { doors: [1, 3], extra: [[9.35, 9.8], [10.4, 10.55]] });
  // A cornice over the three bays in the middle.
  d.cornice(side([u0, SOUTH], [u1, SOUTH]), 5.6, 14.3, 18.55, { out: 0.4, h: 0.5, m: B.white });
  const door = side([u0, SOUTH], [u1, SOUTH]), gold = (a, b, y0, y1) => k.block(B.gold, door, 9.85 + a, 9.85 + b, y0, y1, -0.26, -0.23);
  gold(-0.13, -0.08, 5.88, 6.08); gold(0, 0.04, 5.88, 6.08); gold(0.1, 0.14, 5.88, 6.08); gold(0, 0.14, 5.88, 5.92); gold(0, 0.14, 6.04, 6.08); gold(-0.2, 0.2, 5.02, 5.08);
  // The house's sides, and the larger wing toward the garden, around a small court.
  const east = side([u1, SOUTH], [u1, 0]); d.front(east, 0, east.long, low, 19.3, [{ y: [10.75, 13.4], w: 1.2, at: [3.4], m: B.white, frame: 0.05 }], { m: B.black });
  const rows = (n, long) => [{ y: [5, 8], w: 1.3, at: bays(0, long, n), rows: 5, m: B.white, frame: 0.05 }, { y: [10.2, 13.1], w: 1.3, at: bays(0, long, n), rows: 5, m: B.white, frame: 0.05 }, { y: [14.6, 16.4], w: 1.3, at: bays(0, long, n), rows: 3, m: B.white, frame: 0.05 }];
  const wing = [[41, -8], [41, 24.6], [9, 23.6], [9, 5.4], [u0, 5.4], [u0, 0]];
  wing.slice(0, -1).forEach((p, i) => { const f = side(p, wing[i + 1]), n = Math.round(f.long / 3.6), top = i === 0 ? 18.9 : 17.6; d.front(f, 0, f.long, low, top - 0.2, n ? rows(n, f.long) : [], { m: B.black }); d.parapet(f, 0, f.long, top - 0.2, top + 0.4, { m: B.black, cap: B.white }); d.band(f, 0, f.long, 9.2, 9.5, 0.08, B.white); });
  const back = side([32.7, -8], [41, -8]); d.front(back, 0, back.long, low, 18.7, rows(2, back.long), { m: B.black }); d.parapet(back, 0, back.long, 18.7, 19.3, { m: B.black, cap: B.white });
  const edge = [[32.4, 0], [32.4, 9.2], [22.6, 9.2], [22.6, 0]]; // The court, seen from inside.
  for (const f of around([...edge].reverse())) d.front(f, 0, f.long, 5, 18.5, rows(2, f.long), { m: B.black });
  k.lid(B.lead, box(22.6, 32.4, 0, 9.2), 6);
  k.lid(B.lead, box(32.4, 40.9, -7.9, 24.4), 18.6); k.lid(B.lead, box(22.4, 32.6, 9, 14), 18.3); k.lid(B.lead, box(9.1, 22.8, -0.2, 14), 16.8);
  d.ridged(B.slate, 9.4, 34, 13.4, 23.4, 17.8, 22.9, { hip: 4.6, cap: B.lead }); d.ridged(B.slate, 11.6, 21.4, 4.6, 19, 17.8, 22.8, { along: "v", hip: 3, cap: B.lead });
  // Chimneys.
  d.chimney(18.6, -6.2, 3.4, 1.6, 21, 26.6, { m: B.black, pots: 7 }); d.chimney(25.2, -11, 1.8, 0.9, 20, 24.2, { m: B.black }); d.chimney(32.1, -6, 0.9, 5, 18, 24.6, { m: B.black, pots: 6 }); d.chimney(11.5, -6, 0.9, 5, 18, 24.4, { m: B.black, pots: 6 });
  d.chimney(17, 16.5, 1.6, 0.9, 20, 24.6, { m: B.black }); d.chimney(25.6, 17, 1.8, 0.9, 20, 24.2, { m: B.black }); d.chimney(29.6, 19, 1.5, 0.9, 20, 24, { m: B.black, pots: 3 });
  d.pole(14.4, -8.5, 23, 29.5);
};

const eleven = (d) => {
  const at = [1.7, 4.9, 8.1, 11.5]; house(d, -2.3, 11.3, at, { ground: B.white, doors: [2], extra: [[9.3, 9.6], [14.1, 14.35]] });
  const back = side([11.3, 0.5], [-2.3, 0.5]); d.front(back, 0, back.long, low, 19.3, [5, 10.4, 15].map((y) => ({ y: [y, y + 2.4], w: 1.25, at: bays(0, back.long, 4), m: B.white, frame: 0.05 })), { m: B.black });
  for (const [a, b] of [[[-2.3, 0.5], [-2.3, SOUTH]], [[11.3, SOUTH], [11.3, 0.5]]]) d.k.pane(B.black, side(a, b), 0, 14.9, low, 19.3, 0);
  d.k.lid(B.lead, box(-2.3, 11.3, SOUTH, 0.5), 18.45); d.chimney(-1.9, -6, 0.9, 5, 18, 24.4, { m: B.black, pots: 6 });
};

const twelve = (d) => {
  const plan = [[-21.8, -17], [-5.8, -17], [-5.8, -11.2], [-2.3, -11.2], [-2.3, 1], [-21.8, 1.4]], walls = around(plan);
  for (const [i, f] of walls.entries()) {
    const at = bays(0.4, f.long - 0.4, Math.max(1, Math.round(f.long / 3.4)));
    d.front(f, 0, f.long, low, 19.2, [{ y: [5, 7.6], w: 1.3, at, skip: i === 2 ? [0] : [], m: B.white, frame: 0.05 }, { y: [10.2, 12.8], w: 1.3, at, m: B.white, frame: 0.05 }, { y: [14.7, 17], w: 1.3, at, m: B.white, frame: 0.05 }], { m: B.red });
    d.band(f, 0, f.long, 9.2, 9.45, 0.1, B.white, [1, i === 1 ? -1 : 1]); d.cornice(f, 0, f.long, 19.7, { out: 0.45, h: 0.5, m: B.white, ends: [i === 2 ? -1 : 1, i === 1 ? -1 : 1] });
  }
  d.k.lid(B.lead, plan, 19.72);
  d.ridged(B.slate, -21.5, -6, -16.8, 1, 19.7, 24.4, { along: "v", hip: 7, cap: B.lead }); d.ridged(B.slate, -14, -2.5, -11, 0.8, 19.7, 24, { hip: 5, cap: B.lead });
  // The low part beside number 11, with the door.
  const f = side([-5.8, SOUTH - 1.2], [-2.3, SOUTH - 1.2]), h = d.hole(f, 1.1, 1.15, STREET + 0.2, 6.4, { arch: true, fill: d.plain(B.door) }), w = d.hole(f, 2.7, 0.9, 5, 7.2, { rows: 4 });
  d.k.wall(B.red, f, 0, f.long, low, 8.7, 0, [h, w]); d.dress(f, h, 0, { frame: 0.15, m: B.white, sill: false }); d.cornice(f, 0, f.long, 9, { out: 0.35, h: 0.4, m: B.white }); d.k.lid(B.lead, box(-5.8, -2.3, SOUTH - 1.2, -11), 9.02);
  for (const [i, f1] of walls.entries()) if (i === 0 || i === 5) for (const c of bays(3, f1.long - 3, 2)) d.dormer(f1, c, 1.6, 19.7, 21.6, -1.2, -4.5, { m: B.white, trim: B.white, top: "flat" });
  d.chimney(-9, -7, 2.4, 1, 20, 26, { m: B.red }); d.chimney(-18, -4, 1, 2.4, 20, 26, { m: B.red });
};

const notes = "Plan and heights are from the Environment Agency's laser scans. The fronts are estimated from photos. The sides toward the garden and the courts are simplified.";
await landmark(ten, {
  zero: ZERO, turn: 0.56, building: "r1879842", id: "10-downing-street", name: "10 Downing Street", at: [51.503458, -0.127917], notes,
  parts: [{ draw: eleven, building: "w105957600", id: "11-downing-street", name: "11 Downing Street" }, { draw: twelve, building: "w37743391", id: "12-downing-street", name: "12 Downing Street" }],
});
