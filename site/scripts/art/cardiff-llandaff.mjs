// Llandaff Cathedral in Cardiff, drawn in code: the west front between its two unlike towers, the long nave and choir under one roof, the Lady Chapel, the chapter house and the round-ended David Chapel.
// The plan and the heights are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020) and OpenStreetMap's outline. The windows, pinnacles and colors are estimated, with the spire read from an openly licensed photo on Wikimedia Commons.
// Run with: node site/scripts/art/cardiff-llandaff.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-llandaff.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, around, bays, box, landmark, mix, side } from "./london-kit.mjs";

const { cos, PI, sin } = Math;
/** Heights are above the sea, and the cathedral stands in a hollow 18.6 m up. The plan runs from the west front to the Lady Chapel. */
const ZERO = 18.6, FOOT = 16, STONE = "stone #8f8676", OLD = "stone #857d70", TRIM = "stone #b1a68f", GOLD = "stone #a69577", SLATE = "slate #5b6068", LEAD = "lead #868c8e";

function cathedral(d) {
  const { k, s } = d;
  /** A pointed window with stone bars and a molded frame. */
  const lancet = (f, c, w, y0, y1, o = {}) => d.hole(f, c, w, y0, y1, { arch: true, rise: w * 0.95, cols: o.cols ?? 2, rows: o.rows ?? 4, deep: o.deep ?? 0.45, side: TRIM });
  const frame = (f, h, m = TRIM) => { const w = h.u1 - h.u0, c = (h.u0 + h.u1) / 2, top = h.y1 - h.rise; for (const [a, b] of [[h.u0 - 0.2, h.u0], [h.u1, h.u1 + 0.2]]) k.block(m, f, a, b, h.y0, top, 0, 0.12); for (const e of [-1, 1]) { const p = [[c + e * (w / 2 + 0.2), top], [c + e * (w * 0.42 + 0.2), top + h.rise * 0.5], [c + e * w * 0.2, top + h.rise * 0.92], [c, h.y1 + 0.3]]; for (let i = 0; i < 3; i++) k.slab(m, f, e > 0 ? [p[i], p[i + 1], [p[i + 1][0] - e * 0.02, p[i + 1][1] - 0.28], [p[i][0] - e * 0.2, p[i][1] - 0.02]] : [[p[i][0] - e * 0.2, p[i][1] - 0.02], [p[i + 1][0] - e * 0.02, p[i + 1][1] - 0.28], p[i + 1], p[i]], 0, 0.14); } k.block(m, f, h.u0 - 0.3, h.u1 + 0.3, h.y0 - 0.25, h.y0, 0, 0.2); };
  const wall = (m, f, a, b, y0, y1, holes) => { k.wall(m, f, a, b, y0, y1, 0, holes); for (const h of holes) if (h.rise) frame(f, h); };
  /** A buttress in two steps, each with a sloping top. */
  const prop = (f, u, top, { m = OLD, w = 0.9, out = 1.3, base = FOOT } = {}) => { const mid = mix(base, top, 0.58); k.block(m, f, u - w / 2, u + w / 2, base, mid, 0, out); k.block(m, f, u - w / 2, u + w / 2, mid, top - 0.6, 0, out * 0.6); for (const [y, a, b] of [[mid, out, out * 0.6], [top - 0.6, out * 0.6, 0]]) s.quad(TRIM, f.at(u - w / 2, y, a), f.at(u + w / 2, y, a), f.at(u + w / 2, y + 0.6, b), f.at(u - w / 2, y + 0.6, b)); };
  const pinnacle = (u, v, z, h, r = 0.55, m = TRIM) => { d.box(m, u - r, u + r, v - r, v + r, z, z + h * 0.42); k.turned(m, u, v, [[r * 1.35, z + h * 0.42], [r * 1.2, z + h * 0.48], [r * 0.7, z + h * 0.52], [0.04, z + h]], 8); };

  // ---------- The nave and the choir ----------
  const N = [2.4, -10.6], EAVE = 33, RIDGE = 40.4, W = -29.6, E = 24.4, mid = (N[0] + N[1]) / 2;
  for (const f of [side([W, N[1]], [E, N[1]]), side([E, N[0]], [W, N[0]])]) {
    wall(STONE, f, 0, f.long, 27, EAVE, bays(0.5, f.long - 0.5, 13).map((u) => lancet(f, u, 1.25, 29.2, 32.3, { rows: 3 }))); d.band(f, 0, f.long, EAVE - 0.35, EAVE + 0.35, 0.3, TRIM); for (const u of bays(-1.5, f.long + 1.5, 14)) k.block(TRIM, f, u - 0.25, u + 0.25, 28, EAVE - 0.3, 0, 0.25);
  }
  d.ridged(SLATE, W, E, N[1] + 0.3, N[0] - 0.3, EAVE + 0.2, RIDGE, { wall: STONE, cap: TRIM });
  { const f = side([E, N[1]], [E, N[0]]); wall(STONE, f, 0, f.long, 27, EAVE, []); d.box(TRIM, E - 0.15, E + 0.15, mid - 0.15, mid + 0.15, RIDGE, RIDGE + 1.7); d.box(TRIM, E - 0.12, E + 0.12, mid - 0.55, mid + 0.55, RIDGE + 0.95, RIDGE + 1.2); }
  // The aisles, with a buttress between every two windows.
  for (const [v0, v1, a, b] of [[N[0], 8.1, -29.6, 30.9], [-15.2, N[1], -29.4, 31.2]]) {
    const north = v0 > 0, f = north ? side([b, v1], [a, v1]) : side([a, v0], [b, v0]), n = 13, at = bays(0, f.long, n), hidden = (u) => { const x = north ? b - u : a + u; return north ? x < -11.5 : x > 6.5 && x < 18; };
    wall(OLD, f, 0, f.long, FOOT, 26.6, at.filter((u) => !hidden(u)).map((u) => lancet(f, u, 1.9, 21.4, 25.4, { cols: 3 }))); d.band(f, 0, f.long, FOOT, 19.7, 0.25, OLD); d.band(f, 0, f.long, 26.2, 27.1, 0.22, TRIM);
    for (let i = 0; i <= n; i++) { const u = (i / n) * f.long; if (!hidden(u)) prop(f, u, 25.8); }
    const e = side([b, v0], [b, v1]); wall(OLD, e, 0, e.long, FOOT, 26.6, [lancet(e, e.long / 2, 2, 21.4, 25.2, { cols: 3 })]); d.band(e, 0, e.long, 26.2, 27.1, 0.22, TRIM);
    const [hi, lo] = north ? [v0, v1] : [v1, v0]; d.roof(LEAD, [a, lo, 26.9], [b, lo, 26.9], [b, hi, 28.6], [a, hi, 28.6]); d.face(OLD, [1, 0, 0], [b, 26.6, -lo], [b, 26.6, -hi], [b, 28.6, -hi]);
  }
  // The Lady Chapel at the east end.
  { const p = [E, 42.3, -7.9, 2.6], c = (p[2] + p[3]) / 2; for (const f of around(box(...p))) { const n = f.long > 12 ? 5 : 0, holes = n ? bays(5.6, f.long, 4).map((u) => lancet(f, u, 1.7, 21.6, 26.4, { cols: 2, rows: 5 })) : f.plan(0)[0] > 40 ? [lancet(f, f.long / 2, 4.6, 21.4, 28.4, { cols: 5, rows: 6 })] : []; wall(STONE, f, 0, f.long, FOOT, 30, holes); d.band(f, 0, f.long, FOOT, 20, 0.25, OLD, [1, 1]); d.band(f, 0, f.long, 28.9, 29.4, 0.25, TRIM, [1, 1]); if (n) for (const u of [6.4, 9.4, 12.6, 15.6, f.long - 0.5]) prop(f, f.plan(0)[0] < 30 ? u : f.long - u, 28); }
    k.lid(LEAD, box(...p), 29.5);
    d.ridged(LEAD, E, 42, p[2] + 0.5, p[3] - 0.5, 29.6, 31.2, { wall: STONE }); for (const [u, v] of [[42, -7.6], [42, 2.3]]) pinnacle(u, v, 29.4, 3.6); d.box(TRIM, 42, 42.3, c - 0.15, c + 0.15, 31, 32.6); }
  // The chapter house, two floors high under a pointed roof.
  { const p = box(7.7, 17, -23.4, -14.9); for (const f of around(p)) { wall(OLD, f, 0, f.long, FOOT, 28.8, [lancet(f, f.long * 0.3, 1.1, 20.6, 23.2), lancet(f, f.long * 0.7, 1.1, 20.6, 23.2), lancet(f, f.long * 0.3, 1.1, 25, 27.6), lancet(f, f.long * 0.7, 1.1, 25, 27.6)]); d.band(f, 0, f.long, 28.4, 29.1, 0.3, TRIM, [1, 1]); for (const u of [0.45, f.long - 0.45]) prop(f, u, 28); }
    const q = box(7.6, 17.1, -23.5, -14.8), c = [12.35, -19.15]; q.forEach((a, i) => d.roof(SLATE, [...a, 29.1], [...q[(i + 1) % 4], 29.1], [...c, 35.2])); pinnacle(...c, 35, 1.4, 0.2); }
  // The David Chapel, a round-ended room of pebbles that a low passage joins to the nave. George Pace, who died in 1975, designed it, so it has plain walls.
  { const P = "concrete #a59a88", plan = [[-12.4, 8], [-12.6, 20.4], ...arc([-16.4, 20.4], 3.9, 8, 176, 10), [-20.4, 19.6], [-24.9, 19.6], [-24.6, 8]]; for (const f of around(plan)) { k.pane(P, f, 0, f.long, FOOT, 27.6, 0); k.pane(TRIM, f, 0, f.long, 27.3, 27.8, 0.1); } k.lid(LEAD, plan, 27.8); }

  // ---------- The west front ----------
  { const f = side([-37.8, 0.4], [-37.8, -8.6]), m = f.long / 2; const door = lancet(f, m, 2.6, FOOT, 23, { cols: 2, rows: 5, deep: 1 }); door.fill = d.plain("wood #54402f")(f);
    wall(STONE, f, 0, f.long, FOOT, 34.4, [door, ...[-3, 0, 3].map((o) => lancet(f, m + o, 1.75, 26.2, o ? 31 : 32, { cols: 2, rows: 5, deep: 0.7 }))]); d.band(f, 0, f.long, 24.6, 25, 0.2, TRIM);
    // The gable, with stepped small arches and a cross.
    const y = 34.4, top = 42; k.slab(STONE, f, [[0, y], [f.long, y], [m, top]], -0.8, 0); const g = (o) => mix(top, y, Math.abs(o) / m); for (const o of [-1.9, 0, 1.9]) k.pane("paint #4d4a45", f, m + o - 0.4, m + o + 0.4, y + 0.7, g(o) - 1.5, 0.03); for (const e of [-1, 1]) k.slab(TRIM, f, e < 0 ? [[-0.1, y], [0.35, y], [m, top], [m, top + 0.4]] : [[f.long - 0.35, y], [f.long + 0.1, y], [m, top + 0.4], [m, top]], -0.9, 0.2); const [u, v] = f.plan(m, -0.3); d.box(TRIM, u - 0.15, u + 0.15, v - 0.15, v + 0.15, top, top + 2); d.box(TRIM, u - 0.14, u + 0.14, v - 0.6, v + 0.6, top + 1.1, top + 1.4);
    d.ridged(SLATE, -37.4, W, N[1] + 0.3, N[0] - 0.3, EAVE + 0.2, RIDGE, { wall: STONE, cap: TRIM }); for (const v of [0.6, -8.8]) d.box(STONE, -38.6, -37.4, v - 0.7, v + 0.7, FOOT, 36); for (const v of [0.6, -8.8]) pinnacle(-38, v, 36, 4.6, 0.6); }

  // The older tower on the north side, with a crown of battlements and pierced corner turrets.
  { const p = [-38, -29.6, 0, 8.4], top = 47.4; for (const f of around(box(...p))) { const m = f.long / 2; wall(OLD, f, 0, f.long, FOOT, top, [lancet(f, m, 2, 23, 28.4, { cols: 2, rows: 5 }), lancet(f, m, 1.6, 32, 36, { cols: 2 }), lancet(f, m - 1.6, 1.8, 39.4, 45.4, { cols: 2, rows: 6 }), lancet(f, m + 1.6, 1.8, 39.4, 45.4, { cols: 2, rows: 6 })]); for (const y of [21, 30, 38]) d.band(f, 0, f.long, y, y + 0.35, 0.2, TRIM, [1, 1]); d.band(f, 0, f.long, top - 0.5, top + 0.1, 0.4, TRIM, [1, 1]); for (const u of [0.7, f.long - 0.7]) prop(f, u, 44.5, { w: 1.2, out: 1.1 }); d.battlements(f, 0, f.long, top, { low: 2.2, h: 1.1, w: 0.8, gap: 0.7, m: TRIM }); }
    k.lid(LEAD, box(...p), top); for (const u of [p[0] + 0.5, p[1] - 0.5]) for (const v of [p[2] + 0.5, p[3] - 0.5]) { for (const a of [-0.65, 0.65]) for (const b of [-0.65, 0.65]) d.box(TRIM, u + a - 0.16, u + a + 0.16, v + b - 0.16, v + b + 0.16, top, 51.6); d.box(TRIM, u - 0.9, u + 0.9, v - 0.9, v + 0.9, 51.6, 52); for (const a of [-0.65, 0.65]) for (const b of [-0.65, 0.65]) pinnacle(u + a, v + b, 52, 1.7, 0.18); pinnacle(u, v, 52, 3.2, 0.35); }
    for (const f of around(box(...p))) pinnacle(...f.plan(f.long / 2, -0.4), 50.4, 2.8, 0.3); }

  // The newer tower on the south side, with its eight-sided top and tall stone spire.
  { const p = [-38.2, -30.2, -17.2, -9.2], c = [-34.2, -13.2], top = 48.6; for (const f of around(box(...p))) { const m = f.long / 2; wall(GOLD, f, 0, f.long, FOOT, top, [lancet(f, m, 2.2, 21.4, 27, { cols: 2, rows: 5 }), lancet(f, m - 1.4, 1.3, 31, 35, { cols: 2 }), lancet(f, m + 1.4, 1.3, 31, 35, { cols: 2 }), lancet(f, m - 1.45, 1.7, 39, 46, { cols: 2, rows: 7 }), lancet(f, m + 1.45, 1.7, 39, 46, { cols: 2, rows: 7 })]); for (const y of [20.6, 29, 37]) d.band(f, 0, f.long, y, y + 0.4, 0.22, TRIM, [1, 1]); d.band(f, 0, f.long, top - 0.6, top + 0.2, 0.45, TRIM, [1, 1]); for (const u of [0.7, f.long - 0.7]) prop(f, u, 47, { w: 1.3, out: 1.2, m: GOLD }); for (let u = 1.6; u < f.long - 1.4; u += 0.8) k.block(TRIM, f, u, u + 0.35, top, top + 1, -0.4, -0.15); k.block(TRIM, f, 1, f.long - 1, top + 1, top + 1.25, -0.45, -0.1); }
    k.lid(LEAD, box(...p), top + 0.05); const ring = (r) => arc(c, r, 22.5, 337.5, 7);
    d.drum(GOLD, ring(3.4), top, 57, (f) => lancet(f, f.long / 2, 1.15, 50.6, 55.8, { cols: 2, rows: 6 })); for (const y of [49.8, 56.7]) d.ledge(TRIM, ring(3.4), [[0, y], [0.3, y + 0.15], [0.3, y + 0.5], [-0.1, y + 0.6]]);
    for (const u of [p[0] + 0.7, p[1] - 0.7]) for (const v of [p[2] + 0.7, p[3] - 0.7]) { d.box(GOLD, u - 0.75, u + 0.75, v - 0.75, v + 0.75, top, 54); pinnacle(u, v, 54, 6, 0.65, GOLD); d.bar(TRIM, [u, v, 53.6], [mix(u, c[0], 0.42), mix(v, c[1], 0.42), 55.6], 0.35, 0.5); }
    // The spire, with a pinnacle on each corner, three rings of small openings and a cross.
    const at = (y) => mix(3, 0.12, (y - 57) / 20.6), tip = 77.6, top8 = ring(1).map(([x, y]) => [x - c[0], y - c[1]]); for (let i = 0; i < 8; i++) { const [a, b] = [top8[i], top8[(i + 1) % 8]], q = ([x, y], z) => [c[0] + x * at(z), z, -(c[1] + y * at(z))]; s.quad(GOLD, q(a, 57), q(b, 57), q(b, tip), q(a, tip)); d.bar(TRIM, [c[0] + a[0] * at(57), c[1] + a[1] * at(57), 57], [c[0] + a[0] * at(tip), c[1] + a[1] * at(tip), tip], 0.22, 0.2); const t = (i * PI) / 4 + PI / 4; pinnacle(c[0] + 3.25 * cos((i * PI) / 4 + PI / 8), c[1] + 3.25 * sin((i * PI) / 4 + PI / 8), 57, 3.6, 0.3); for (const y of [59.4, 63.6, 67.6]) { const r = at(y) * cos(PI / 8) + 0.02; k.turned("paint #4d4538", c[0] + r * cos(t), c[1] + r * sin(t), [[0.05, y], [at(y) * 0.16, y + at(y) * 0.2], [0.05, y + at(y) * 0.4]], 6); } }
    for (const y of [62.6, 66.7, 70.6, 73.8]) k.turned(TRIM, ...c, [[at(y), y], [at(y) + 0.14, y + 0.1], [at(y) + 0.14, y + 0.3], [at(y), y + 0.42]], 8); d.box("metal #8d7a45", c[0] - 0.06, c[0] + 0.06, c[1] - 0.06, c[1] + 0.06, tip, 79); d.box("metal #8d7a45", c[0] - 0.06, c[0] + 0.06, c[1] - 0.4, c[1] + 0.4, 78.3, 78.45); }
}

await landmark(cathedral, {
  id: "llandaff-cathedral", name: "Llandaff Cathedral", building: "w38694157", at: [51.49575, -3.21779], zero: ZERO, turn: -13.5, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  notes: "Drawn in code by site/scripts/art/cardiff-llandaff.mjs. The plan and the heights are measured from the laser scan of November 2020. The windows, pinnacles, the tip of the spire and the colors are estimated.",
});
