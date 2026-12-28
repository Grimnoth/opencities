// Draws the Royal Crescent: thirty houses behind one curved front, with a row of tall Ionic columns above a plain ground floor.
//   node site/scripts/art/bath-royal-crescent.mjs places/gb/bath
// Plan, roofs and chimneys: the Environment Agency's laser scan. Front: Mowbray Green's measured drawing of 1904, "A House in the Crescent", in The Eighteenth Century Architecture of Bath.
import { M, bath, behind, moved, railings, rows, side } from "./bath-kit.mjs";

const PAVE = 51.65, FT = 0.3048, BASE = PAVE + 13.5 * FT, ORDER = BASE + 16 / 12 * FT, BEAM = ORDER + 22.5 * FT, CORNICE = BEAM + 5 * FT, TOP = CORNICE + 4.08 * FT;
const row = rows["royal-crescent"], { points, houses } = row;

/** One stretch of the front between two columns. */
function bay(d, f, { door = null, arch = false, ends = [-0.015, -0.015], columns = [0], blank = false }) {
  const { k } = d, m = f.long / 2, w = 1.02;
  const holes = blank || f.long < 1.6 ? [] : [
    door ? d.hole(f, m, 1.28, PAVE + 0.15, PAVE + 3.15, { deep: 0.35, fill: (g) => (h, e) => { k.pane(M.door, g, h.u0, h.u1, h.y0, h.y1 - 0.5, e); k.pane(M.glass, g, h.u0, h.u1, h.y1 - 0.5, h.y1, e); k.pane(M.white, g, h.u0, h.u1, h.y1 - 0.56, h.y1 - 0.48, e + 0.03); } }) : d.hole(f, m, w, PAVE + 1.03, PAVE + 3.12, { rows: 4 }),
    d.hole(f, m, arch ? 1.35 : w, ORDER + 0.03, ORDER + (arch ? 3.1 : 2.68), { rows: 5, arch }), d.hole(f, m, w, ORDER + 4.75, ORDER + 6.3, { rows: 3 })];
  k.wall(M.block, f, 0, f.long, PAVE - 3, BEAM, 0, holes);
  for (const h of holes) if (!h.arch && h.y0 > ORDER) k.block(M.trim, f, h.u0 - 0.12, h.u1 + 0.12, h.y0 - 0.12, h.y0, 0, 0.1);
  // The ledge that the columns stand on, and what they carry.
  d.band(f, 0, f.long, BASE - 0.05, ORDER, 0.5, M.trim, ends);
  k.pane(M.trim, f, 0, f.long, BEAM, CORNICE - 0.75, 0.36);
  k.s.quad(M.trim, f.at(0, BEAM, 0), f.at(f.long, BEAM, 0), f.at(f.long, BEAM, 0.36), f.at(0, BEAM, 0.36));
  d.run(M.trim, f, 0, f.long, [[0.36, BEAM + 0.5], [0.44, BEAM + 0.52], [0.44, BEAM + 0.6], [0.36, BEAM + 0.62]], ends);
  d.cornice(f, 0, f.long, CORNICE, { from: 0.36, out: 0.6, h: 0.78, teeth: 0.42, ends });
  const g = moved(f, 0.36); d.balustrade(g, 0, f.long, CORNICE, TOP, { every: 9, d0: -0.32, gap: 0.33 });
  k.s.quad(M.lead, f.at(0, CORNICE + 0.03, 0.36), f.at(f.long, CORNICE + 0.03, 0.36), f.at(f.long, CORNICE + 0.03, -1), f.at(0, CORNICE + 0.03, -1));
  for (const u of columns) d.column(f, u, 0.12, ORDER, BEAM, 0.381, { cap: "ionic", n: 12, m: M.stone });
}

await bath((d) => {
  const { k } = d, last = points.length - 2, middle = houses[14], first = houses[0], end = houses.at(-1);
  for (let i = 0; i <= last; i++) {
    const f = side(points[i], points[i + 1]), h = houses.find((q) => i >= q.a && i < q.b), nth = i - h.a, corner = i === 0 || i === last;
    // The middle house has pairs of columns around an arched window.
    const mid = h === middle, heart = (h.a + h.b - 1) / 2, near = mid && Math.abs(i - heart) < 0.6;
    if (corner) { bay(d, f, { blank: true, columns: i === 0 ? [0.5, f.long] : [0, f.long - 0.5], ends: i === 0 ? [1, -0.015] : [-0.015, 1] }); continue; }
    bay(d, f, { door: h !== first && h !== end && (mid ? near : nth === (h.b - h.a > 3 ? 1 : 0)), arch: near, columns: mid && (i === Math.floor(heart) || i === Math.floor(heart) + 1) ? [-0.02, i === Math.floor(heart) ? -0.95 : 0.95].slice(0, 2) : i === 1 ? [] : [0] });
    if (i < last - 1 && i > 1) railings(d, f, 0, f.long, PAVE, { out: 2.7 });
  }
  behind(d, row, { foot: PAVE, eave: CORNICE + 0.35, inset: 1.05, gable: false });
  // The two ends of the row: five bays, with pairs of columns at the corners, and a front door in the middle.
  const west = houses[0], east = houses.at(-1), inward = (a, b, s) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] - ((b[1] - a[1]) / l) * s, a[1] + ((b[0] - a[0]) / l) * s]; };
  const ends = [side(inward(points[0], points[1], west.deep), points[0]), side(points.at(-1), (() => { const [a, b] = points.slice(-2), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] - ((b[1] - a[1]) / l) * east.deep, b[1] + ((b[0] - a[0]) / l) * east.deep]; })())];
  for (const f of ends) {
    const c = 0.95, n = 5, w = (f.long - 2 * c) / n, piece = (a, b) => side(f.plan(a), f.plan(b));
    bay(d, piece(0, c), { blank: true, columns: [0.5], ends: [1, 0.0001] }); bay(d, piece(f.long - c, f.long), { blank: true, columns: [0, c - 0.5], ends: [0.0001, 1] });
    for (let i = 0; i < n; i++) bay(d, piece(c + i * w, c + (i + 1) * w), { door: i === 2, columns: [0], ends: [0.0001, 0.0001] });
    // The door's own small gable on two half columns.
    const m = f.long / 2; for (const g of [-1, 1]) d.column(f, m + g * 0.95, 0.22, PAVE + 0.15, PAVE + 3.1, 0.17, { n: 8 }); k.block(M.trim, f, m - 1.25, m + 1.25, PAVE + 3.1, PAVE + 3.45, 0, 0.5); d.pediment(f, m, 1.25, PAVE + 3.45, 0.6, 0, 0.42, { thick: 0.16, out: 0.12 });
    for (const [a, b] of [[0.3, m - 1.4], [m + 1.4, f.long - 0.3]]) railings(d, f, a, b, PAVE, { out: 2.2 });
    // The wall behind the balustrade carries the roof's slope.
    k.pane(M.slate, f, 0.5, f.long - 0.5, CORNICE, CORNICE + 0.4, -1);
  }
}, {
  id: "royal-crescent", name: "Royal Crescent", at: [51.38715, -2.36815], building: "w121115400",
  replaces: ["w678102938", "w678102937", "w678102936", "w678102935", "w678102934", "w678102933", "w678102932", "w678102931", "w678102930", "w678102929", "w678102928", "w678102927", "w678102926", "w1561075024", "w1561075025", "w678102941", "w678102942", "w678102943", "w678102944", "w678102945", "w678102946", "w678102947", "w678102948", "w678102939", "w678102940", "w678102949", "w678102950", "w121115396"],
  notes: "Plan, roofs and chimneys are from the Environment Agency's laser scan. The front follows Mowbray Green's measured drawing of 1904. Which bay holds each front door, the backs, the dormers and the pots are estimated.",
});
