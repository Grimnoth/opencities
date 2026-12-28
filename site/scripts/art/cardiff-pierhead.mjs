// The Pierhead in Cardiff Bay, drawn in code: the clock tower, the two long roofs, the corner turret and the clustered chimneys, all in red brick and terracotta.
// The plan and the heights are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020). Fronts and colors are read from openly licensed photos on Wikimedia Commons, so parts smaller than about a meter are estimated.
// Run with: node site/scripts/art/cardiff-pierhead.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-pierhead.mjs --save out.glb
import { WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, around, box, landmark, side } from "./london-kit.mjs";

const { cos, PI, sin } = Math;
/** Heights are above the sea, and the quay is 9.1 m up. The plan runs from west to east, and the clock tower faces the water to the south. */
const ZERO = 9.1, EAVE = 20, BRICK = "brick #a5402c", TERRA = "paint #ab4731", SLATE = "slate #5d646b", LEAD = "lead #8b9296", IRON = "metal #5f7f75";

function pierhead(d) {
  const { k } = d;
  /** Three floors: tall windows below, a band, and arched windows above in twos and threes. */
  const wall = (f, a, b, groups, { ends = [0, 0], top = EAVE } = {}) => {
    const holes = groups.flatMap(([u, n, kind = "arch"]) => { const at = Array.from({ length: n }, (_, i) => a + u + (i - (n - 1) / 2) * 1.35); return at.flatMap((c) => [d.hole(f, c, 0.95, 10.5, 13.3, { cols: 2, rows: 4, deep: 0.25 }), kind === "arch" ? d.hole(f, c, 0.95, 15.3, 18.3, { arch: true, cols: 2, rows: 4, deep: 0.25 }) : d.hole(f, c, 0.95, 15.3, 18, { cols: 2, rows: 4, deep: 0.25 })]); });
    k.wall(BRICK, f, a, b, 8, top, 0, holes); for (const h of holes) if (h.arch) d.dress(f, h, 0, { frame: 0.14, m: TERRA, sill: false });
    for (const [y0, y1, o] of [[8, 9.9, 0.18], [13.7, 14.1, 0.14], [14.7, 15.05, 0.18], [18.7, 18.95, 0.12]]) d.band(f, a, b, y0, y1, o, TERRA, ends);
    d.cornice(f, a, b, top, { out: 0.45, h: 0.7, teeth: 0.4, ends, m: TERRA }); k.block(BRICK, f, a, b, top, top + 0.5, -0.3, 0); k.block(TERRA, f, a, b, top + 0.5, top + 0.65, -0.35, 0.08);
  };
  const cross = (u, v, z, h = 1.6) => { k.turned(LEAD, u, v, [[0.28, z - 0.5], [0.16, z], [0.05, z + h * 0.45]], 8); d.box(IRON, u - 0.05, u + 0.05, v - 0.05, v + 0.05, z, z + h); d.box(IRON, u - 0.32, u + 0.32, v - 0.05, v + 0.05, z + h * 0.6, z + h * 0.68); d.box(IRON, u - 0.05, u + 0.05, v - 0.32, v + 0.32, z + h * 0.6, z + h * 0.68); };
  /** Round chimneys that stand close together on one foot. */
  const stack = (u, v, z, top, nu, nv, r = 0.42) => { d.box(BRICK, u - nu * r - 0.12, u + nu * r + 0.12, v - nv * r - 0.12, v + nv * r + 0.12, z, z + (top - z) * 0.35); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const x = u + (i - (nu - 1) / 2) * r * 2, y = v + (j - (nv - 1) / 2) * r * 2; k.turned(TERRA, x, y, [[r * 0.8, z + (top - z) * 0.33], [r * 0.8, top - 0.9], [r * 1.12, top - 0.65], [r * 1.12, top - 0.35], [r * 0.85, top - 0.2], [r * 0.85, top]], 10); } };

  // ---------- The two ranges side by side ----------
  const W = [-10.4, -0.4], E = [-0.4, 9.2], V = [-17.4, 18.8];
  wall(side([W[0], V[1]], [W[0], V[0]]), 0, 36.2, [[2.2, 2], [6.6, 1], [12, 2], [15, 2], [18.4, 2], [21.4, 2], [24.8, 2], [28, 1], [30.4, 1]], { ends: [1, 1] });
  wall(side([E[1], V[0]], [E[1], V[1]]), 0, 36.2, [[3.4, 3], [8.8, 3, "square"], [14, 3], [19.4, 3], [24.8, 3], [30, 1, "square"], [33.6, 2, "square"]], { ends: [1, 1] });
  wall(side([E[1], V[1]], [W[0], V[1]]), 0, 19.6, [[2.6, 2], [6.6, 2], [10.6, 2], [16.4, 2]], { ends: [1, 1] });
  wall(side([W[0], V[0]], [-4.6, V[0]]), 0, 5.8, [[4, 1]], { ends: [1, 0] }); wall(side([2.8, V[0]], [E[1], V[0]]), 0, 6.4, [[3.2, 2]], { ends: [0, 1] });
  // Buttresses between the large windows on the east side.
  { const f = side([E[1], V[0]], [E[1], V[1]]); for (const u of [11.4, 16.7, 22.1, 27.5]) { k.block(TERRA, f, u - 0.35, u + 0.35, 8, 17.6, 0, 0.45); k.slab(TERRA, f, [[u - 0.35, 17.6], [u + 0.35, 17.6], [u, 18.5]], 0, 0.35); } }
  for (const [a, b] of [W, E]) k.lid(LEAD, box(a, b, ...V), EAVE + 0.1);
  d.ridged(SLATE, W[0] + 0.4, W[1], V[0] + 0.4, V[1] - 0.4, EAVE + 0.2, 24.6, { along: "v", hip: 4, cap: TERRA }); d.ridged(SLATE, E[0], E[1] - 0.4, V[0] + 0.4, V[1] - 0.4, EAVE + 0.2, 24.7, { along: "v", hip: 4, cap: TERRA });
  // Steeper roofs with a point, over the ends of the ranges.
  const cap = (u0, u1, v0, v1, z, top) => { const p = box(u0, u1, v0, v1), c = [(u0 + u1) / 2, (v0 + v1) / 2]; p.forEach((a, i) => d.roof(SLATE, [...a, z], [...p[(i + 1) % 4], z], [...c, top])); cross(...c, top); };
  cap(0.4, 8.8, -17, -8.6, EAVE + 0.2, 26.4); cap(0.6, 8.8, 9.6, 18.4, EAVE + 0.2, 26.2); cap(-9.6, -1.2, -12, -4.6, EAVE + 0.4, 26);
  // A gable with carved panels at the north end of the west side.
  { const f = side([W[0], 17.9], [W[0], 13.9]); k.block(BRICK, f, 0, 4, EAVE, 21.4, -0.4, 0.1); k.slab(TERRA, f, [[-0.2, 21.4], [4.2, 21.4], [2, 24.6]], -0.4, 0.16); d.ridged(SLATE, W[0] + 0.3, -5, 13.9, 17.9, 21.2, 24.2, { wall: BRICK }); cross(W[0] + 0.1, 15.9, 24.5, 1.2); }

  // ---------- The staircase tower on the west side ----------
  { const p = [-11, -5, 7.8, 12.2]; for (const f of around(box(...p))) { const m = f.long / 2; k.wall(BRICK, f, 0, f.long, 8, 26.6, 0, [10.6, 14.6, 18.2, 21.6].map((y) => d.hole(f, m, 1.5, y, y + 1.9, { cols: 3, rows: 3 }))); for (const y of [13.7, 17.4, 20.8]) d.band(f, 0, f.long, y, y + 0.3, 0.15, TERRA, [1, 1]); d.cornice(f, 0, f.long, 26.6, { out: 0.5, h: 0.8, teeth: 0.4, ends: [1, 1], m: TERRA }); for (let u = 0.5; u < f.long - 0.3; u += 0.7) k.block(TERRA, f, u, u + 0.32, 24.2, 25.7, 0, 0.12); }
    const q = box(p[0] - 0.3, p[1] + 0.3, p[2] - 0.3, p[3] + 0.3), a = [-8.9, 10], b = [-7.1, 10]; d.ridged(SLATE, q[0][0], q[1][0], q[0][1], q[2][1], 26.6, 32.6, { hip: 2.4, cap: LEAD }); for (const c of [a, b]) cross(...c, 32.6, 1.5); stack(-6, 13.6, 22, 28.6, 2, 3); stack(-4.4, 9, 22, 30.6, 1, 1, 0.6); }
  for (const [u, v, top, nu, nv, r] of [[-9.3, -10.4, 28.2, 3, 2, 0.4], [4.4, -7.4, 28.9, 1, 1, 0.62], [4.6, 8.6, 28.4, 1, 1, 0.6], [0.2, 11, 27.4, 2, 1, 0.45], [6.8, 17.2, 26.4, 1, 2, 0.5], [-1, 2, 25.8, 2, 1, 0.42]]) stack(u, v, 20, top, nu, nv, r);

  // ---------- The eight-sided corner turret ----------
  { const c = [-10.2, -15], ring = (r) => arc(c, r, 22.5, 337.5, 7); d.drum(BRICK, ring(2.5), 8, 21.6, (f, i) => (i === 7 || i === 0 ? null : d.hole(f, f.long / 2, 0.85, 15.3, 18.2, { arch: true, cols: 2, rows: 4 }))); for (const [y, h, o] of [[8, 1.9, 0.2], [13.7, 0.4, 0.15], [14.7, 0.35, 0.18], [18.8, 0.3, 0.14], [20.9, 0.7, 0.35]]) d.ledge(TERRA, ring(2.5), [[0, y], [o, y + 0.05], [o, y + h], [-0.05, y + h + 0.05]]); k.turned(SLATE, ...c, [[3, 21.6], [2.3, 23], [0.12, 28.8]], 8); cross(...c, 28.8, 2); }

  // ---------- The clock tower ----------
  { const p = [-4.6, 2.8, -20.6, -13.4], top = 33.6, c = [-0.9, -17];
    for (const f of around(box(...p))) {
      const m = f.long / 2, front = f.plan(m)[1] < -20, door = front ? [{ u0: m - 1.7, u1: m + 1.7, y0: 8, y1: 12.9, deep: 1.1, arch: true, side: TERRA, fill: d.plain("wood #4d2f24")(f) }] : [];
      const holes = [...door, ...[-1.2, 0, 1.2].map((o) => d.hole(f, m + o, 0.8, 15.4, 18.2, { arch: true, cols: 2, rows: 4 })), ...[-0.7, 0, 0.7].map((o) => d.hole(f, m + o, 0.42, 21.4, 23.6, { cols: 1, rows: 3 }))];
      k.wall(BRICK, f, 0, f.long, 8, 25, 0, holes); for (const [y0, y1, o] of [[8, 9.9, 0.2], [13.9, 14.4, 0.25], [18.8, 19.4, 0.3], [20.4, 20.7, 0.12], [24.4, 25, 0.25]]) d.band(f, 0, f.long, y0, y1, o, TERRA, [1, 1]);
      // The clock sits in a round arch between corner piers.
      k.wall(TERRA, f, 0, f.long, 25, top, 0, [{ u0: m - 2.2, u1: m + 2.2, y0: 25.6, y1: 31.5, deep: 0.55, arch: true, side: TERRA, fill: d.plain(TERRA)(f) }]);
      const y = 29.25; k.hoop("paint #3c4144", f, [m, y], [[1.72, -0.5], [1.72, -0.2], [1.5, -0.2], [1.5, -0.3]], 28); k.hoop("lamp #e9e6da", f, [m, y], [[1.5, -0.28], [0.01, -0.28]], 28); k.hoop("paint #3c4144", f, [m, y], [[1.12, -0.26], [1.02, -0.26]], 28);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, q = (r, o) => f.at(m + r * cos(a) - o * sin(a), y + r * sin(a) + o * cos(a), -0.24); d.s.quad("paint #33373a", q(1.15, -0.05), q(1.42, -0.05), q(1.42, 0.05), q(1.15, 0.05)); }
      for (const [a, l] of [[PI / 3, 0.75], [PI * 0.95, 1.15]]) { const q = (r, o) => f.at(m + r * cos(a) - o * sin(a), y + r * sin(a) + o * cos(a), -0.22); d.s.quad("paint #26292b", q(-0.2, -0.06), q(l, -0.05), q(l, 0.05), q(-0.2, 0.06)); }
      k.block(TERRA, f, m - 1.7, m + 1.7, 25.7, 26.8, -0.5, 0.35); for (let u = m - 1.5; u < m + 1.4; u += 0.42) k.block("paint #7d3325", f, u, u + 0.2, 25.95, 26.55, 0.35, 0.37);
      for (const u of [0.55, f.long - 0.55]) k.block(TERRA, f, u - 0.55, u + 0.55, 25, top - 0.8, 0, 0.22);
      for (let u = 0.7; u < f.long - 0.6; u += 0.62) k.block("paint #7d3325", f, u, u + 0.3, 32, 32.9, 0, 0.04); d.cornice(f, 0, f.long, top + 0.4, { out: 0.7, h: 1, teeth: 0.45, ends: [1, 1], m: TERRA });
      d.battlements(f, 0, f.long, top + 0.4, { low: 1.7, h: 0.9, w: 0.9, gap: 0.55, m: BRICK });
      const [gu, gv] = f.plan(0, 0), o = [Math.sign(gu - c[0]), Math.sign(gv - c[1])]; d.limb(TERRA, [gu, gv, top], [gu + o[0] * 1, gv + o[1] * 1, top + 0.15], 0.22, 0.12); d.box(BRICK, gu - o[0] * 0.55 - 0.65, gu - o[0] * 0.55 + 0.65, gv - o[1] * 0.55 - 0.65, gv - o[1] * 0.55 + 0.65, top + 0.4, 37.2);
    }
    k.lid(LEAD, box(...p), top + 0.42); const q = box(c[0] - 2.7, c[0] + 2.7, c[1] - 2.7, c[1] + 2.7), up = box(c[0] - 0.75, c[0] + 0.75, c[1] - 0.75, c[1] + 0.75); d.slopes(SLATE, q, top + 0.4, up, 41.2); k.lid(LEAD, up, 41.2); for (const f of around(up)) for (let u = 0; u < f.long; u += 0.3) k.block(LEAD, f, u, u + 0.12, 41.2, 42, 0, 0.08);
    k.turned(LEAD, ...c, [[0.6, 41.2], [0.32, 42.6], [0.2, 43.2], [0.3, 43.4], [0.12, 43.8], [0.07, 46.4]], 8); d.box(IRON, c[0] - 0.04, c[0] + 1, c[1] - 0.03, c[1] + 0.03, 45.4, 45.9); d.box(IRON, c[0] - 0.5, c[0] + 0.5, c[1] - 0.04, c[1] + 0.04, 44.5, 44.6); }
}

await landmark(pierhead, {
  id: "pierhead", name: "Pierhead", building: "w26579907", at: [51.46354, -3.16342], zero: ZERO, turn: 2.5, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  replaces: ["w1373996456", "w1373996457", "w1373996458", "w1373996459", "w1373996460"],
  notes: "Drawn in code by site/scripts/art/cardiff-pierhead.mjs. The plan and the heights are measured from the laser scan of November 2020. The windows, carving, chimneys and colors are estimated from photos.",
});
