// The National Museum Cardiff in Cathays Park, drawn in code: the front with its paired columns under the dome, the long wings, the halls between them and the round lecture theatre.
// The plan and the heights are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020). The dome was under scaffolding that day, so its size comes from an openly licensed photo on Wikimedia Commons, as do the fronts and colors. Parts smaller than about a meter are estimated.
// Run with: node site/scripts/art/cardiff-museum.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-museum.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, around, bays, box, landmark, M, side } from "./london-kit.mjs";

const { PI, sin } = Math;
/** Heights are above the sea, and the street is 14 m up. The plan runs along the front, from its left end to its right. */
const ZERO = 14, FLOOR = 16, TOP = 26.6, STONE = "stone #d8d3c7", TRIM = M.trim, LEAD = "lead #a3a8a9", FLAT = "lead #868b8d";

function museum(d) {
  const { k } = d;
  /** A wall of the main floor: rows of stone with deep joints, a heavy cornice and a low parapet. */
  const wall = (f, a, b, n, { ends = [0, 0], base = 13, low = true } = {}) => {
    const at = n ? bays(a + 0.6, b - 0.6, n) : [];
    const holes = d.front(f, a, b, base, TOP, n ? [{ y: [19.6, 23.6], w: 1.9, at, cols: 4, rows: 6, frame: 0.3, sill: true }, ...(low ? [{ y: [15, 17.2], w: 1.9, at, cols: 4, rows: 3, frame: 0.2 }] : [])] : [], { m: STONE });
    d.courses(STONE, f, a, b, 17.9, 24, { pitch: 0.68, out: 0.08, holes }); d.band(f, a, b, base, 14.6, 0.3, TRIM, ends); d.band(f, a, b, 17.4, 17.85, 0.25, TRIM, ends); d.band(f, a, b, 24.3, 24.7, 0.18, TRIM, ends);
    d.cornice(f, a, b, TOP, { out: 0.95, h: 1.25, teeth: 0.8, ends, m: TRIM }); k.block(STONE, f, a, b, TOP, 28, -0.7, -0.25); d.band(f, a, b, 27.7, 28, 0, TRIM, ends);
  };
  /** A plain set-back storey over the main floor. */
  const attic = (plan, top, roof = FLAT) => { for (const f of around(plan)) { k.pane(STONE, f, 0, f.long, TOP - 0.2, top, 0); d.band(f, 0, f.long, top - 0.55, top, 0.28, TRIM, [1, 1]); } k.lid(roof, plan, top - 0.05); };
  const glazed = (u0, u1, v0, v1, z, top, along) => { d.ridged("paint #6d7a80", u0, u1, v0, v1, z, top, { along, hip: 2, cap: LEAD }); };

  // ---------- The two wings ----------
  const L = [-40, -20.6], R = [16.6, 38.6], back = 57.5, front = -57.6;
  { const w = side([L[0], back], [L[0], front]); wall(w, 0, 18, 4, { ends: [1, 0] }); wall(w, 18, 97, 17); wall(w, 97, w.long, 4, { ends: [0, 1] }); }
  { const e = side([R[1], front], [R[1], back]); wall(e, 0, 18.5, 4, { ends: [1, 0] }); wall(e, 18.5, 58, 8); wall(e, 93, e.long, 5, { ends: [0, 1] }); }
  wall(side([L[1], back], [L[0], back]), 0, 19.4, 4, { ends: [1, 1] }); wall(side([R[1], back], [R[0], back]), 0, 22, 4, { ends: [1, 1] });
  { const a = side([L[1], 34], [L[1], back]), b = side([R[0], back], [R[0], 34]); wall(a, 0, a.long, 5); wall(b, 0, b.long, 5); }
  // Two small courts behind the dome, and the flat roof around the halls.
  for (const [a, b] of [[-20.6, -13], [12, 17.4]]) for (const f of around(box(a, b, -30, -22))) { const [p, q] = [f.plan(0), f.plan(f.long)], g = side(q, p); k.pane(STONE, g, 0, g.long, 13, 27.15, 0); }
  for (const p of [box(-20.6, 17.4, -22, 34), box(-13, 12, -30, -22), box(-20.6, 17.4, -48, -30)]) k.lid(FLAT, p, 27.15);
  for (const p of [box(...L, front, back), box(...R, front, back)]) k.lid(FLAT, p, 27.2);
  attic(box(-35, -21.4, -42, 55), 31); attic(box(17.4, 34.6, -42, 55), 31.6);
  // Higher rooms where the wings cross the halls and end, with lights in their roofs.
  attic(box(-37.4, -20.8, -19.5, -6), 33.2); attic(box(17, 35.4, -19.5, -6), 33); attic(box(-36, -21.2, 37, 52), 33.6); attic(box(17.2, 35, 38, 50), 32.4);
  glazed(-32.6, -24.4, -40, -21, 31, 32.2, "v"); glazed(-32.6, -24.4, -4, 35, 31, 32.2, "v"); glazed(20.8, 31, -40, -21, 31.6, 32.8, "v"); glazed(20.8, 31, -4, 36, 31.6, 32.8, "v"); glazed(-33, -24.4, 39, 50, 33.6, 35.6, "v");

  // ---------- The halls between them ----------
  { const p = box(-18, 16, -4, 34); attic(p, 33.1); const n = side([16, 34], [-18, 34]); wall(n, 0, 34, 9); for (const u of [-14.4, 6.4]) attic(box(u, u + 8.6, 17, 25), 37); glazed(-15, 13, -3, 14, 33.1, 36.6, "v"); }
  attic(box(-13, 12, -26, -4), 32.4); glazed(-10, 9, -24.5, -5, 32.4, 35.2, "v");
  // The round lecture theatre on the east side.
  { const c = [38.4, 18.4], r = 17.2, ring = [...arc(c, r, -90, 90, 28)]; for (let i = 0; i < 28; i++) { const f = side(ring[i], ring[i + 1]); k.pane(STONE, f, 0, f.long, 13, 26.4, 0); k.pane(TRIM, f, 0, f.long, 25.7, 26.4, 0.4); k.pane(TRIM, f, 0, f.long, 24.2, 24.6, 0.15); if (i % 3 === 1) d.sash(f, d.hole(f, f.long / 2, 1.3, 20, 23.4, { cols: 3, rows: 5, deep: 0.02 }), 0.05); } k.lid(FLAT, ring, 26.4);
    const inner = arc(c, 13.6, -90, 90, 28); for (let i = 0; i < 28; i++) { const f = side(inner[i], inner[i + 1]); k.pane(STONE, f, 0, f.long, 26.3, 28.2, 0); } for (let i = 0; i < 28; i++) d.roof(LEAD, [...inner[i], 28.2], [...inner[i + 1], 28.2], [c[0], c[1], 30]); }

  // ---------- The front ----------
  for (const [a, b] of [[L[0], -17], [14.4, R[1]]]) {
    // A pavilion with two columns standing in a tall recess.
    const f = side([a, front], [b, front]), w = f.long, m = w / 2, r = 3.4;
    k.wall(STONE, f, 0, w, 13, TOP, 0, [{ u0: m - r, u1: m + r, y0: 17.85, y1: 24.3, deep: 1.7, open: true, side: STONE }]);
    { const g = side([a, front + 1.7], [b, front + 1.7]); k.wall(STONE, g, m - r, m + r, 17.8, 24.4, 0, [d.hole(g, m, 2, 18.8, 23, { cols: 4, rows: 7 })]); }
    k.lid(TRIM, box(a + m - r, a + m + r, front, front + 1.8), 17.9);
    d.courses(STONE, f, 0, m - r - 0.3, 17.9, 24, { pitch: 0.68, out: 0.08 }); d.courses(STONE, f, m + r + 0.3, w, 17.9, 24, { pitch: 0.68, out: 0.08 });
    for (const u of [m - 1.75, m + 1.75]) d.column(f, u, -0.65, 17.85, 24.3, 0.5, { cap: "doric", m: STONE, trim: TRIM });
    d.band(f, 0, w, 13, 14.6, 0.3, TRIM, [1, 1]); d.band(f, 0, w, 17.4, 17.85, 0.25, TRIM, [1, 1]); d.band(f, 0, w, 24.3, 24.7, 0.18, TRIM, [1, 1]); d.cornice(f, 0, w, TOP, { out: 0.95, h: 1.25, teeth: 0.8, ends: [1, 1], m: TRIM });
    { const g = side([a < 0 ? b : a, a < 0 ? front : front + 8], [a < 0 ? b : a, a < 0 ? front + 8 : front]); wall(g, 0, 8, 0, { ends: a < 0 ? [1, 0] : [0, 1] }); }
    k.lid(FLAT, box(a, b, front, -44), 27.1);
    // Its attic, with groups of figures at the corners.
    const p = box(a + 1.8, b - 1.8, front + 1.8, -43); attic(p, 31.4); for (const g of around(p)) { if (g.long > 13) k.block(TRIM, g, g.long / 2 - 3.4, g.long / 2 + 3.4, 28.3, 30.2, 0, 0.14); for (const t of [2.2, g.long - 2.2]) { const [x, y] = g.plan(t, 0.75); d.box(TRIM, x - 1.1, x + 1.1, y - 0.7, y + 0.7, TOP, 27.6); for (const o of [-0.55, 0.6]) { const [i, j] = g.plan(t + o, 0.7); d.figure(i, j, 27.6, 2.5, STONE); } } }
    d.roof(LEAD, [a + 3, -56, 31.4], [b - 3, -56, 31.4], [b - 5, -50, 32.4], [a + 5, -50, 32.4]);
  }
  { // The portico: pairs of columns along a deep porch, at the top of the steps.
    const a = -17, b = 14.4, w = b - a, f = side([a, front + 0.8], [b, front + 0.8]), inner = side([a, -50.6], [b, -50.6]), n = 5, step = w / n;
    for (let i = 0; i <= n; i++) for (const o of i === 0 ? [0.75] : i === n ? [-0.75] : [-0.75, 0.75]) d.column(f, i * step + o, -0.8, FLOOR, 24.3, 0.58, { cap: "doric", m: STONE, trim: TRIM });
    k.block(STONE, f, 0, w, 24.3, TOP, -1.5, -0.1); d.cornice(f, 0, w, TOP, { out: 0.95, h: 1.25, teeth: 0.8, from: -0.1, m: TRIM }); k.wall(STONE, f, 0, w, TOP, 27.9, -0.1, bays(1, w - 1, 9).map((u) => ({ u0: u - 1.1, u1: u + 1.1, y0: 26.9, y1: 27.6, deep: 0.12, fill: d.plain(TRIM)(f) })));
    { const g = side([b, front + 1.6], [a, front + 1.6]); k.pane(STONE, g, 0, w, TOP, 27.9, 0); k.lid(TRIM, box(a, b, front + 0.9, front + 1.6), 27.9); }
    k.wall(STONE, inner, 0, w, FLOOR, 24.4, 0, bays(0, w, n).map((u, i) => (i === 2 ? d.hole(inner, u, 2.6, FLOOR, 21.6, { cols: 2, rows: 5, glass: "wood #4a3a2c" }) : d.hole(inner, u, 2, 17, 21.4, { arch: true, cols: 3, rows: 5 })))); d.face(TRIM, [0, -1, 0], [a, 24.32, 56], [b, 24.32, 56], [b, 24.32, 50.6], [a, 24.32, 50.6]);
    k.lid(FLAT, box(a, b, front + 1.2, -48), 27.2); attic(box(a + 0.6, b - 0.6, -54, -44), 30.8);
    d.prism(TRIM, TRIM, box(a, b, front, -50.6), 12.5, FLOOR);
    for (let i = 0; i < 10; i++) d.prism(TRIM, TRIM, box(a + 1 - i * 0.02, b - 1 + i * 0.02, front - 0.35 * (i + 1), front + 0.2), 12.5, FLOOR - 0.2 * (i + 1));
    for (const u of [a + 0.2, b - 1.8]) d.box(TRIM, u, u + 1.6, front - 3.6, front, 12.5, 15.8);
  }

  // ---------- The dome ----------
  { const c = [-0.6, -36.6], r = 12.6, q = box(c[0] - r, c[0] + r, c[1] - r, c[1] + r), base = 35.6;
    for (const f of around(q)) {
      const m = f.long / 2, big = d.hole(f, m, 6.4, 29.4, 34.2, { arch: true, cols: 7, rows: 5, deep: 0.7, side: TRIM });
      k.wall(STONE, f, 0, f.long, TOP, base, 0, [big]); d.dress(f, big, 0, { frame: 0.4, key: 0.6, sill: false }); d.cornice(f, 0, f.long, base, { out: 0.7, h: 0.9, teeth: 0.7, ends: [1, 1], m: TRIM }); d.band(f, 0, f.long, 29, 29.4, 0.2, TRIM, [1, 1]);
      for (const u of [m - 6.2, m + 6.2]) { k.block(STONE, f, u - 1, u + 1, 29.4, 30.6, 0, 1); const [x, y] = f.plan(u, 0.55); d.figure(x, y, 30.6, 3.4, STONE); }
    }
    k.lid(FLAT, q, base); const s = box(c[0] - 11.4, c[0] + 11.4, c[1] - 11.4, c[1] + 11.4); d.prism(STONE, FLAT, s, base, 36.5);
    const ring = (m) => arc(c, m, 0, 352.5, 47); d.drum(STONE, ring(10.7), 36.5, 37.5); d.ledge(TRIM, ring(10.7), [[0, 37.2], [0.35, 37.35], [0.35, 37.6], [-0.4, 37.7]]);
    d.dome(LEAD, ...c, 10.3, 37.6, 8.3, { ribs: 24, stop: 0.93, wide: 0.3 }); const t = 37.6 + 8.3 * sin(0.93 * PI / 2); k.turned(LEAD, ...c, [[2.1, t - 0.5], [2.1, t + 0.25], [2.4, t + 0.3], [2.4, t + 0.6], [0.02, t + 1]], 24); }
}

await landmark(museum, {
  id: "national-museum", name: "National Museum Cardiff", building: "r11230494", replaces: ["w1452854467"], at: [51.48597, -3.1776], zero: ZERO, turn: 36.5, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  notes: "Drawn in code by site/scripts/art/cardiff-museum.mjs. The plan and the heights are measured from the laser scan of November 2020. The dome was under scaffolding then, so its height is estimated from a photo, like the windows, columns, sculptures and colors.",
});
