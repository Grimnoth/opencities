// Draws the Circus: three curved blocks of houses around a round garden, with pairs of columns in three orders, one above the other.
//   node site/scripts/art/bath-circus.mjs places/gb/bath
// Plan, roofs and chimneys: the Environment Agency's laser scan. Fronts: the plans and photos in Mowbray Green's The Eighteenth Century Architecture of Bath (1904).
import { M, bath, behind, moved, railings, rows, side } from "./bath-kit.mjs";

const PAVE = 48.2, ORDERS = [[PAVE + 0.2, 3.35, 0.95, "plain", 0.26], [PAVE + 4.5, 3.4, 0.85, "ionic", 0.24], [PAVE + 8.75, 2.95, 0.8, "leaf", 0.21]], CORNICE = PAVE + 12.5, TOP = CORNICE + 0.95, PAIR = 0.36;

/** One bay: a door or window, two more windows, and half of the paired columns on either side. */
function bay(d, f, door, first, last) {
  const { k } = d, m = f.long / 2, e = [-0.026, -0.026], ends = [first ? 1 : e[0], last ? 1 : e[1]], ground = PAVE + 0.35;
  const holes = [
    door ? d.hole(f, m, 1.12, PAVE + 0.2, PAVE + 2.95, { deep: 0.35, fill: (g) => (h, z) => { k.pane(M.door, g, h.u0, h.u1, h.y0, h.y1 - 0.45, z); k.pane(M.glass, g, h.u0, h.u1, h.y1 - 0.45, h.y1, z); k.pane(M.white, g, h.u0, h.u1, h.y1 - 0.5, h.y1 - 0.43, z + 0.03); } }) : d.hole(f, m, 1, ground + 0.55, ground + 2.6, { rows: 4 }),
    d.hole(f, m, 1.05, ORDERS[1][0] + 0.12, ORDERS[1][0] + 2.75, { rows: 5 }), d.hole(f, m, 1, ORDERS[2][0] + 0.75, ORDERS[2][0] + 2.45, { rows: 3 })];
  k.wall(M.block, f, 0, f.long, PAVE - 3, CORNICE, 0, holes);
  k.block(M.trim, f, m - 0.62, m + 0.62, ORDERS[2][0] + 0.6, ORDERS[2][0] + 0.75, 0, 0.12);
  for (const [z, high, beam, cap, r] of ORDERS) {
    const top = z + high, y = top + beam;
    k.s.quad(M.trim, f.at(0, top, 0), f.at(f.long, top, 0), f.at(f.long, top, 0.62), f.at(0, top, 0.62));
    k.pane(M.trim, f, 0, f.long, top, y - 0.3, 0.62); d.cornice(f, 0, f.long, y, { from: 0.62, out: 0.36, h: 0.34, ends, teeth: cap === "plain" ? 0 : 0.3 });
    // The carved panels of the lowest frieze, which show the arts and trades.
    if (cap === "plain") k.row(M.stone, f, 0.02, f.long - 0.02, 0.62, 0.3, top + 0.24, y - 0.36, 0.62, 0.68);
    k.s.quad(M.trim, f.at(0, y + 0.02, 0.62), f.at(f.long, y + 0.02, 0.62), f.at(f.long, y + 0.02, -0.1), f.at(0, y + 0.02, -0.1));
    if (z > PAVE + 1) k.block(M.trim, f, 0, f.long, y - beam - high - 0.02, z, 0, 0.66);
    for (const u of [first ? 0.32 : null, PAIR + (first ? 0.7 : 0), f.long - PAIR - (last ? 0.7 : 0), last ? f.long - 0.32 : null]) if (u !== null) d.column(f, u, 0.33, z, top, r, { cap, n: 9 });
  }
  // The parapet, with an oval in each bay and an acorn over each pair of columns.
  const g = moved(f, 0.62); d.parapet(g, 0, f.long, CORNICE, TOP, { d0: -0.4, d1: -0.04, cap: M.trim });
  k.slab(M.dark, g, Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [m + 0.42 * Math.cos(a), CORNICE + 0.42 + 0.2 * Math.sin(a)]; }), -0.05, -0.02);
  for (const u of [0, ...(last ? [f.long] : [])]) { d.curb(M.trim, g, u - 0.3, u + 0.3, CORNICE, TOP + 0.06, -0.5, 0.02); const [x, y] = g.plan(u, -0.24); k.turned(M.trim, x, y, [[0.14, 0], [0.1, 0.16], [0.3, 0.34], [0.32, 0.48], [0.27, 0.52], [0.24, 0.8], [0.1, 1.08], [0.02, 1.15]].map(([r, z]) => [r, TOP + 0.06 + z]), 8); }
  k.s.quad(M.lead, f.at(0, CORNICE + 0.05, 0.4), f.at(f.long, CORNICE + 0.05, 0.4), f.at(f.long, CORNICE + 0.05, -1), f.at(0, CORNICE + 0.05, -1));
}

await bath((d) => {
  for (const name of ["north", "east", "west"]) {
    const row = rows[`circus-${name}`], { points, houses } = row, last = points.length - 2;
    for (let i = 0; i <= last; i++) {
      const f = side(points[i], points[i + 1]), h = houses.find((q) => i >= q.a && i < q.b);
      bay(d, f, i - h.a === (h.b - h.a > 3 ? 1 : 0) && i > 0 && i < last, i === 0, i === last); if (i > 0 && i < last) railings(d, f, 0, f.long, PAVE, { out: 2.9 });
    }
    behind(d, row, { foot: PAVE, eave: CORNICE + 0.3, gable: CORNICE });
    // The end walls face the three streets that lead in.
    for (const [i, h, turn] of [[0, houses[0], 1], [points.length - 1, houses.at(-1), 0]]) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = points[i], q = [p[0] - ((b[1] - a[1]) / l) * h.deep, p[1] + ((b[0] - a[0]) / l) * h.deep], f = turn ? side(q, p) : side(p, q);
      const at = [0.17, 0.39, 0.61, 0.83].map((t) => t * f.long);
      d.front(f, 0, f.long, PAVE - 2, CORNICE, [{ y: [PAVE + 0.9, PAVE + 2.95], w: 1, at, skip: [1], frame: 0 }, { y: [PAVE + 4.6, PAVE + 7.2], w: 1, at, rows: 5, frame: 0 }, { y: [PAVE + 9.5, PAVE + 11.2], w: 1, at, rows: 3, frame: 0 }, { y: [PAVE + 0.2, PAVE + 2.9], w: 1.15, at: [at[1]], frame: 0.18, hood: "tri", sill: false, fill: (g) => (o, z) => d.k.pane(M.door, g, o.u0, o.u1, o.y0, o.y1, z) }], { m: M.block, from: 0.05 });
      for (const y of [PAVE + 4.35, PAVE + 8.55]) d.band(f, 0, f.long, y - 0.2, y, 0.2, M.trim, [0, 0], 0.05);
      d.cornice(f, 0, f.long, CORNICE, { from: 0.05, out: 0.5, h: 0.4 }); d.parapet(f, 0, f.long, CORNICE, TOP);
    }
  }
}, {
  id: "the-circus", name: "The Circus", at: [51.386, -2.36412], building: "w676607666", hollow: true,
  replaces: ["w676607688", "w676607687", "w676607686", "w676607685", "w676607684", "w676607683", "w676607682", "w676607681", "w676607680", "w676607679", "w676607677", "w676607676", "w676607675", "w676607674", "w676607673", "w676607672", "w676607671", "w676607670", "w676607669", "w676607668", "w676607667", "w676607707", "w676607708", "w676607709", "w676607710", "w676607711", "w676607712", "w676607713", "w676607714", "w676607715", "w845760964", "w676607716"],
  notes: "Plan, roofs and chimneys are from the Environment Agency's laser scan. The height of each floor, the carved frieze and the end walls are estimated from Mowbray Green's photos and plans of 1904.",
});
