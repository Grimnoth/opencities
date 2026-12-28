// Draws Selfridges: a row of giant columns around three sides, with dark iron windows between them.
//   node site/scripts/art/london-selfridges.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, box, landmark, side } from "./london-kit.mjs";

const ZERO = 23.99, STREET = 27.4, LOW = 25, FOOT = 33.6, CAP = 43.6, ATTIC = 45, CORNICE = 48.6, TOP = 50; // The map's ground, the street, the columns' foot and top, the small windows above them, the main cornice, and the parapet.
const B = { ...M, stone: "stone #cdc6b6", trim: "stone #d9d2c3", iron: "metal #34332f", bronze: "metal #8a6f3c", plain: "stone #b3ab9c", brick: "brick #a08a72" };

await landmark((d) => {
  const { k } = d;
  /** One front with giant columns. `door` is the bay with the main entrance. */
  const front = (f, { door = -1, e = [1, 1], pier = 4.4 } = {}) => {
    const n = Math.round((f.long - pier * 2) / 7.1), step = (f.long - pier * 2) / n, at = (i) => pier + i * step;
    // Shop windows along the street, between plain stone piers.
    const shops = Array.from({ length: n }, (_, i) => d.hole(f, at(i + 0.5), step - 2, STREET + 0.7, 32, { cols: 3, rows: 1, deep: 0.35 })); k.wall(B.stone, f, 0, f.long, LOW, FOOT - 0.5, 0, shops); d.band(f, 0, f.long, FOOT - 0.9, FOOT, 0.55, B.trim, e);
    for (let i = 0; i <= n; i++) k.block(B.trim, f, at(i) - 0.85, at(i) + 0.85, LOW, FOOT - 0.9, 0, 0.35);
    for (let i = 0; i < n; i++) if (i !== door) { k.block(B.iron, f, at(i) + 1, at(i + 1) - 1, 32.1, 32.45, 0, 1.1); }
    // Three floors of glass in dark iron, set back behind the columns.
    for (const [a, b] of [[0, pier - 1], [f.long - pier + 1, f.long]]) { const c = (a + b) / 2; const holes = [[35, 37.4], [38.4, 40.6], [41.4, 43]].map(([y0, y1]) => d.hole(f, c, 1.5, y0, y1, { rows: 3, cols: 2 })); k.wall(B.stone, f, a, b, FOOT, CAP, 0, holes); d.courses(B.trim, f, a, b, FOOT, CAP, { pitch: 1, joint: 0.12, out: 0.06, holes }); }
    k.pane(B.glass, f, pier - 1, f.long - pier + 1, FOOT, CAP, -1.1); k.s.quad(B.trim, f.at(pier - 1, FOOT, -1.1), f.at(pier - 1, FOOT, 0), f.at(f.long - pier + 1, FOOT, 0), f.at(f.long - pier + 1, FOOT, -1.1));
    for (const [u, s] of [[pier - 1, 1], [f.long - pier + 1, -1]]) { const q = [f.at(u, FOOT, 0), f.at(u, FOOT, -1.1), f.at(u, CAP, -1.1), f.at(u, CAP, 0)]; k.s.quad(B.stone, ...(s > 0 ? q : q.reverse())); }
    for (let i = 0; i < n; i++) {
      const a = at(i) + 0.75, b = at(i + 1) - 0.75; for (const y of [37.2, 40.6]) { k.block(B.iron, f, a, b, y, y + 0.95, -1.1, -0.75); k.block(B.bronze, f, a + 0.3, b - 0.3, y + 0.42, y + 0.52, -0.75, -0.72); }
      for (const t of [0, 0.22, 0.78, 1]) k.block(B.iron, f, a + (b - a) * t - 0.1, a + (b - a) * t + 0.1, FOOT, CAP, -1.1, -0.8); for (const y of [36.2, 39.7, 43]) k.block(B.iron, f, a, b, y, y + 0.1, -1.1, -0.95); k.block(B.iron, f, a, b, 43.2, CAP, -1.1, -0.7);
    }
    for (let i = 0; i <= n; i++) { k.block(B.stone, f, at(i) - 0.75, at(i) + 0.75, FOOT, CAP, -1.1, -0.35); d.column(f, at(i), -0.15, FOOT, CAP, 0.68, { cap: "ionic", m: B.stone, trim: B.trim, n: 18 }); }
    // The beam over the columns, a floor of small windows with round shields, and the cornice.
    k.block(B.stone, f, pier - 1, f.long - pier + 1, CAP, CAP + 0.05, -1.1, 0); d.band(f, 0, f.long, CAP + 0.7, ATTIC, 0.45, B.trim, e);
    const small = Array.from({ length: n }, (_, i) => [[-2.15, 0.8], [0, 1.9], [2.15, 0.8]].map(([g, w]) => d.hole(f, at(i + 0.5) + g, w, ATTIC + 0.5, 47.3, { cols: w > 1 ? 2 : 1, rows: 1 }))).flat(); k.wall(B.stone, f, 0, f.long, CAP, CORNICE - 0.9, 0, small);
    for (const h of small) if (h.u1 - h.u0 > 1) d.dress(f, h, 0, { m: B.trim }); for (let i = 0; i <= n; i++) { k.hoop(B.trim, f, [at(i), 46.5], [[0.72, 0], [0.72, 0.42], [0.5, 0.45], [0.42, 0.36], [0.01, 0.42]], 12); k.block(B.trim, f, at(i) - 0.5, at(i) + 0.5, CORNICE - 1.5, CORNICE - 0.6, 0, 0.9); }
    d.cornice(f, 0, f.long, CORNICE, { out: 1.25, h: 1, m: B.trim, teeth: 0.75, ends: e }); d.balustrade(f, 0, f.long, CORNICE, TOP, { every: step, m: B.trim });
    if (door < 0) return;
    // The main entrance: a tall opening with a canopy, a statue under a clock, and bronze doors.
    const c = at(door + 0.5), w = step / 2 - 0.9; k.block(B.iron, f, c - w - 3, c + w + 3, 32.2, 32.9, 0, 3.4); k.block(B.bronze, f, c - w - 3, c + w + 3, 32.9, 33.05, 3.1, 3.5); k.block(B.lamp, f, c - w - 2.6, c + w + 2.6, 32.12, 32.2, 0.6, 3);
    k.block(B.trim, f, c - 1.1, c + 1.1, FOOT, 35.2, -1, 0.9); const [x, , z] = f.at(c, 0, 0.1); d.figure(x, -z, 35.2, 3.3, B.bronze); k.block(B.bronze, f, c - 0.3, c + 0.3, 38.8, 39.7, -1, 0.2); k.hoop(B.bronze, f, [c, 41.1], [[1.6, -0.6], [1.6, 0.35], [1.3, 0.4], [1.3, 0.3]], 24); k.hoop(B.lamp, f, [c, 41.1], [[1.32, 0.3], [0.01, 0.3]], 24); k.block(B.iron, f, c - 0.06, c + 0.06, 41.1, 42.1, 0.3, 0.36); k.block(B.iron, f, c, c + 0.75, 41.04, 41.16, 0.3, 0.36);
  };

  // ---------- The old store, on Oxford Street and the two side streets ----------
  const sw = [-77.1, -48], se = [77, -63], ne = [75.8, -8], nw = [-76.4, 0], old = [sw, se, ne, nw], south = side(sw, se), bays = Math.round((south.long - 8.8) / 7.1);
  front(south, { door: Math.floor(bays / 2) }); front(side(se, ne)); front(side(nw, sw));
  { const f = side(ne, nw); k.pane(B.brick, f, 0, f.long, 26, TOP, 0); } k.lid(B.lead, old, CORNICE + 0.05);
  /** A plain floor or machine room on the roof. */
  const room = (u0, u1, v0, v1, top, m = B.lead, from = CORNICE) => d.box(m, u0, u1, v0, v1, from, top);
  const inner = [[-70.6, -43.4], [70.4, -57], [69.4, -13], [-70, -3]]; for (const f of around(inner)) { const holes = Array.from({ length: Math.floor(f.long / 5) }, (_, i) => d.hole(f, (i + 0.5) * (f.long / Math.floor(f.long / 5)), 2.6, 49.4, 51.2, { cols: 3, rows: 1 })); k.wall(B.plain, f, 0, f.long, CORNICE, 51.9, 0, holes); d.band(f, 0, f.long, 51.7, 52.1, 0.2, B.trim, [1, 1]); } k.lid(B.lead, inner, 52);
  for (const [a, b, c, e, h] of [[-60, -40, -11, -3.6, 57], [-37.5, -31, -28, -10, 57], [-59, -50, -38, -20, 55.2], [-11.5, -3, -22, -8, 56.2], [10, 18.6, -23, -9, 57], [25, 45.6, -35.6, -20, 54], [-13.6, -7.6, -44, -34, 55], [11.4, 17.6, -43.6, -36.4, 55], [59, 64, -29, -23, 56]]) room(a, b, c, e, h, h > 56 ? B.plain : B.lead, 52);

  // ---------- The later store and hotel behind it, kept plain ----------
  const plain = (plan, top, { rows = [], gap = 4.2 } = {}) => { for (const f of around(plan)) { const n = Math.max(1, Math.round(f.long / gap)), holes = f.long < 7 ? [] : rows.flatMap((y) => Array.from({ length: n }, (_, i) => d.hole(f, ((i + 0.5) * f.long) / n, gap * 0.55, y, y + 1.9, { cols: 2, rows: 1 }))); k.wall(B.plain, f, 0, f.long, LOW, top, 0, holes); d.band(f, 0, f.long, top - 0.4, top, 0.15, B.trim, [1, 1]); } k.lid(B.lead, plan, top); }, floors = [32, 36, 40, 44];
  plain([[-75.6, 14.6], [-39.4, 14.6], [-39.4, 27], [-60, 21.6], [-60, 56], [-75.6, 56.4]], 50.4, { rows: floors }); plain(box(-60, -39.6, 40.6, 55.4), 50.4, { rows: floors }); room(-65, -39.6, 41, 54, 57, B.lead, 50.4); plain(box(-39.4, 12.6, -1, 56), 55, { rows: [...floors, 48] }); room(-28, -17, 5, 14, 59.4, B.lead, 55); room(11.6, 16.6, 14.4, 22, 60, B.lead, 49);
  plain(box(-68, -53, 1, 14.6), 46.6); plain(box(20, 74.6, 9, 62.6), 48.4, { rows: floors }); room(23, 66, 10, 41, 51.4, B.lead, 48.4); room(58, 72, 41, 57, 51, B.lead, 48.4); plain(box(12.6, 20, 42, 62.6), 48, { rows: floors }); plain(box(18, 75.2, -9, 9), 44, { rows: [36, 40] }); plain(box(9, 18, -9, 13), 48.6);
}, {
  zero: ZERO, turn: 16.43, building: "w39814415", id: "selfridges", name: "Selfridges", at: [51.514629, -0.15283], notes: "Plan and heights are from the Environment Agency's laser scans. The three old fronts are estimated from photos. The statue and clock over the entrance are simplified, and the later buildings behind are plain shapes. Names and flags are left out.",
});
