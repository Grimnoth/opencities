// St John the Baptist, the old parish church in the middle of Cardiff: its tall west tower with an open stone crown, and three gabled roofs side by side.
// The plan and the heights are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020) and OpenStreetMap's outline. The tower's windows, clock and crown are read from openly licensed photos on Wikimedia Commons. The windows of the church itself and the small parts are estimated.
// Run with: node site/scripts/art/cardiff-st-john.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-st-john.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { around, bays, box, landmark, mix, side } from "./london-kit.mjs";

/** Heights are above the sea, and the street is 11.6 m up. The plan is turned so that the church runs along its first direction, from the tower to the altar. */
const ZERO = 11.6, FOOT = 10, STONE = "stone #8d8a80", TRIM = "stone #ada284", SLATE = "slate #5a5f67", LEAD = "lead #868c8e", WOOD = "wood #4d3a2b", GOLD = "gold #c9a24a";

function church(d) {
  const { k, s } = d;
  /** A pointed window with stone bars, and a frame of yellower stone around it. */
  const pointed = (f, c, w, y0, y1, o = {}) => d.hole(f, c, w, y0, y1, { arch: true, rise: w * 0.8, cols: o.cols ?? 3, rows: o.rows ?? 3, deep: o.deep ?? 0.45, side: TRIM, ...(o.fill ? { fill: d.plain(o.fill) } : {}) });
  const frame = (f, h) => { const w = h.u1 - h.u0, c = (h.u0 + h.u1) / 2, top = h.y1 - h.rise; for (const [a, b] of [[h.u0 - 0.25, h.u0], [h.u1, h.u1 + 0.25]]) k.block(TRIM, f, a, b, h.y0, top, 0, 0.1); const p = (e) => [[c + e * (w / 2 + 0.25), top], [c + e * (w * 0.42 + 0.25), top + h.rise * 0.5], [c + e * w * 0.2, top + h.rise * 0.92], [c, h.y1 + 0.3]]; for (const e of [-1, 1]) for (let i = 0, q = p(e); i < 3; i++) d.bar(TRIM, plan(f, q[i]), plan(f, q[i + 1]), 0.28, 0.22); };
  const plan = (f, [u, y]) => [...f.plan(u, 0.04), y];
  const wall = (f, y0, y1, holes = []) => { k.wall(STONE, f, 0, f.long, y0, y1, 0, holes); for (const h of holes) frame(f, h); };
  /** A buttress in steps that get thinner toward the top, each with a sloping head. */
  const prop = (f, u, w, steps, base = FOOT) => { let y = base; steps.forEach(([top, out], i) => { const next = steps[i + 1]?.[1] ?? 0; k.block(STONE, f, u - w / 2, u + w / 2, y, top, 0, out); s.quad(TRIM, f.at(u - w / 2, top, out), f.at(u + w / 2, top, out), f.at(u + w / 2, top + 0.6, next), f.at(u - w / 2, top + 0.6, next)); y = top; }); };
  const spike = (u, v, z, h, r) => { d.box(TRIM, u - r, u + r, v - r, v + r, z, z + h * 0.5); k.turned(TRIM, u, v, [[r * 1.4, z + h * 0.5], [r * 1.1, z + h * 0.56], [0.05, z + h]], 6); };

  // ---------- The church ----------
  const TW = -8.3, E = 28.2, EAVE = 17.6;
  // The nave and the choir under the highest roof.
  d.ridged(SLATE, TW, 16, -5, 9, 18.6, 25.2, { wall: STONE, cap: TRIM }); d.ridged(SLATE, 16, E, -3.2, 7.2, 20.6, 25.1, { wall: STONE, cap: TRIM });
  for (const f of [side([16, -2.9], [E, -2.9]), side([E, 6.9], [16, 6.9])]) wall(f, FOOT, 20.7);
  { const f = side([E, -2.9], [E, 6.9]); wall(f, FOOT, 20.7, [pointed(f, f.long / 2, 4.4, 14.4, 20.2, { cols: 5, rows: 4 })]); for (const u of [0.4, f.long - 0.4]) prop(f, u, 0.8, [[15, 1.1], [18, 0.6]]); d.box(TRIM, E - 0.12, E + 0.12, 1.88, 2.12, 25.2, 26.8); d.box(TRIM, E - 0.1, E + 0.1, 1.5, 2.5, 26, 26.25); }
  // The south aisle, as wide as the nave, with the churchyard in front of it.
  d.ridged(SLATE, TW, 16, -15, -5, 17.7, 22.4, { wall: STONE, cap: TRIM });
  { const f = side([TW, -14.7], [16, -14.7]), at = bays(0, f.long, 6); wall(f, FOOT, EAVE + 0.5, at.filter((_, i) => i !== 2).map((u) => pointed(f, u, 2.4, 13.3, 17.1))); d.band(f, 0, f.long, EAVE - 0.1, EAVE + 0.5, 0.2, TRIM); for (let i = 0; i <= 6; i++) prop(f, Math.min(f.long - 0.4, Math.max(0.4, (i / 6) * f.long)), 0.8, [[14, 1.2], [16.6, 0.7]]);
    for (const [a, b] of [[[TW, -5], [TW, -14.7]], [[16, -14.7], [16, -5]]]) { const g = side(a, b); wall(g, FOOT, 18.2, [pointed(g, g.long / 2, 3.4, 13, 18, { cols: 4, rows: 4 })]); } }
  // Its porch.
  { const g = side([1.4, -18.6], [5.8, -18.6]); wall(g, FOOT, 14, [pointed(g, g.long / 2, 2, FOOT, 14, { cols: 1, rows: 1, deep: 0.9, fill: WOOD })]); for (const [a, b] of [[[5.8, -18.6], [5.8, -14.6]], [[1.4, -14.6], [1.4, -18.6]]]) wall(side(a, b), FOOT, 14); d.roof(SLATE, [1.2, -18.7, 13.9], [3.6, -18.7, 16], [3.6, -14.6, 16], [1.2, -14.6, 13.9]); d.roof(SLATE, [6, -18.7, 13.9], [3.6, -18.7, 16], [3.6, -14.6, 16], [6, -14.6, 13.9]); k.slab(STONE, g, [[0, 14], [g.long, 14], [g.long / 2, 16]], -0.3, 0); }
  // The north aisle and the two lower rooms beside the choir.
  d.ridged(SLATE, -4, 16.2, 8.6, 15.3, 17.2, 20.4, { wall: STONE, cap: TRIM });
  { const f = side([16.2, 15.1], [-4, 15.1]), at = bays(0, f.long, 5); wall(f, FOOT, EAVE, at.map((u) => pointed(f, u, 2.3, 13.3, 16.9))); d.band(f, 0, f.long, EAVE - 0.5, EAVE, 0.2, TRIM); for (let i = 0; i <= 5; i++) prop(f, Math.min(f.long - 0.4, Math.max(0.4, (i / 5) * f.long)), 0.8, [[14, 1.1], [16.2, 0.6]]);
    for (const [a, b] of [[[-4, 15.1], [-4, 8.6]], [[16.2, 8.6], [16.2, 15.1]]]) { const g = side(a, b); wall(g, FOOT, EAVE, [pointed(g, g.long / 2, 2.6, 13.2, 17.4)]); } wall(side([-4, 11], [TW, 11]), FOOT, 18.4); wall(side([TW, 11], [TW, 8]), FOOT, 18.4); k.lid(LEAD, box(TW, -4, 8.4, 11), 18.4); }
  for (const [p, z, n] of [[box(16, 32.2, -7.2, -2.9), 17.8, 3], [box(16.2, 23.4, 6.4, 11), 17.3, 2]]) { for (const f of around(p)) { wall(f, FOOT, z, f.long > 5.5 ? bays(0, f.long, n).map((u) => pointed(f, u, 1.6, 13, 16.4, { cols: 2 })) : []); d.band(f, 0, f.long, z - 0.4, z + 0.3, 0.15, TRIM, [1, 1]); } k.lid(LEAD, p, z); }

  // ---------- The tower ----------
  const T = [-17, -8.2, -0.8, 8], TOP = 41;
  around(box(...T)).forEach((f) => {
    const m = f.long / 2, [u] = f.plan(m), west = u < T[0] + 0.1, east = u > T[1] - 0.1, holes = [pointed(f, m, 1.7, 34.4, 39, { cols: 2, rows: 7 })];
    if (!east) holes.push(pointed(f, m, 1.5, 25.4, 31.6, { cols: 2, rows: 6 }));
    if (west) holes.push(pointed(f, m, 4.2, 14.8, 22, { cols: 5, rows: 5, deep: 0.6 }), pointed(f, m, 2, FOOT, 14, { cols: 1, rows: 1, deep: 0.8, fill: WOOD }));
    wall(f, FOOT, TOP, holes);
    for (const y of [22.8, 33.2]) d.band(f, 0, f.long, y, y + 0.35, 0.2, TRIM, [1, 1]);
    for (const e of [0.75, f.long - 0.75]) prop(f, e, 1.1, [[22.6, 0.95], [33, 0.65], [38.2, 0.35]]);
    // The clock hangs over the west window.
    if (west) { const [x, y] = f.plan(m, 0.12); d.face("paint #5b564a", [-1, 0, 0], ...Array.from({ length: 24 }, (_, i) => [x, 24 + 1.05 * Math.sin((i * Math.PI) / 12), -(y + 1.05 * Math.cos((i * Math.PI) / 12))])); d.face("paint #f0ede2", [-1, 0, 0], ...Array.from({ length: 24 }, (_, i) => [x - 0.03, 24 + 0.85 * Math.sin((i * Math.PI) / 12), -(y + 0.85 * Math.cos((i * Math.PI) / 12))])); for (const [w, h] of [[0.07, 0.72], [0.09, -0.5]]) k.block("paint #26241f", f, m - w / 2, m + w / 2, Math.min(24, 24 + h), Math.max(24, 24 + h), 0.15, 0.18); }
    // The crown: a row of open arches between two bands, with battlements and a spike in the middle.
    d.band(f, 0, f.long, TOP - 0.4, TOP + 0.5, 0.4, TRIM, [1, 1]); d.band(f, 0, f.long, TOP + 2.4, TOP + 2.8, 0.3, TRIM, [1, 1]);
    for (let i = 0; i <= 18; i++) { const p = mix(0.2, f.long - 0.2, i / 18); k.block(TRIM, f, p - 0.1, p + 0.1, TOP + 0.5, TOP + 2.4, -0.05, 0.25); }
    { const g = side(...[f.long, 0].map((e) => f.plan(e, -0.3))); k.pane(TRIM, g, 0.3, g.long - 0.3, TOP + 2.4, TOP + 2.8, 0); d.face(TRIM, [0, 1, 0], ...[[0.3, 0.3], [f.long - 0.3, 0.3], [f.long - 0.3, -0.3], [0.3, -0.3]].map(([e, o]) => f.at(e, TOP + 2.8, o))); for (const a of [2.2, 3.35, f.long - 3.35, f.long - 2.2]) k.block(TRIM, g, f.long - a - 0.38, f.long - a + 0.38, TOP + 2.8, TOP + 3.9, -0.2, 0.05); for (let i = 1; i < 18; i++) { const p = mix(0.2, f.long - 0.2, i / 18); k.block(TRIM, g, p - 0.1, p + 0.1, TOP + 0.5, TOP + 2.4, -0.2, -0.1); } }
    for (const a of [2.2, 3.35, f.long - 3.35, f.long - 2.2]) k.block(TRIM, f, a - 0.38, a + 0.38, TOP + 2.8, TOP + 3.9, -0.05, 0.25);
    spike(...f.plan(m, 0.1), TOP + 2.8, 3.4, 0.24);
  });
  k.lid(LEAD, box(...T), TOP + 0.1);
  // An open turret on each corner, with a gilded vane.
  for (const u of [T[0] + 0.45, T[1] - 0.45]) for (const v of [T[2] + 0.45, T[3] - 0.45]) {
    for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) { d.box(TRIM, u + a - 0.17, u + a + 0.17, v + b - 0.17, v + b + 0.17, TOP, 46.4); spike(u + a, v + b, 46.4, 2.2, 0.17); }
    for (const z of [43.6, 46.1]) d.box(TRIM, u - 0.95, u + 0.95, v - 0.95, v + 0.95, z, z + 0.4); d.box(TRIM, u - 0.28, u + 0.28, v - 0.28, v + 0.28, TOP, 46.4);
    k.turned(TRIM, u, v, [[0.8, 46.5], [0.62, 47.4], [0.5, 48], [0.07, 51.2]], 8); d.box(GOLD, u - 0.04, u + 0.04, v - 0.04, v + 0.04, 51.2, 52.4); d.box(GOLD, u - 0.45, u + 0.35, v - 0.03, v + 0.03, 51.9, 52.2);
  }
}

await landmark(church, {
  id: "st-john-the-baptist", name: "St John the Baptist Church", building: "w90484757", at: [51.4807, -3.1784], zero: ZERO, turn: 30, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  notes: "Drawn in code by site/scripts/art/cardiff-st-john.mjs. The plan and the heights are measured from the laser scan of November 2020. The windows, clock, crown and colors are estimated from openly licensed photos.",
});
