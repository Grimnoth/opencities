// The gardens of the Taylorsville Utah Temple: the terrace inside its curved wall, the round plaza at the west doors, the promenade with its strips of lawn, the northern garden with the stairs to 4700 South, the southern garden, and the lawns below the wall.
// Beds, lawns, walls and lamps follow OpenStreetMap (ODbL), paving and planting the public domain USDA NAIP aerial photo of 2024. Levels, the raised planters, the stairwell and the heights of all walls are measured in the public domain USGS 3DEP laser scan of 2023.
// The temple is from 2024, so what is built here is plain on purpose: straight walls, square posts, and a fence of upright bars. Typical, not recorded: which plant stands where, and the flowers' colors.
//   node site/scripts/art/taylorsville-temple-grounds.mjs OUT.glb   after taylorsville-ground.mjs
import { ASPHALT, BARK, CAP, CURB, HEDGE, IRON, LEAF, PANSY, PAVE, PAVER, PINK, PRECAST, parts, ROSE, SAGE, STONE, STRAW, WINE } from "./taylorsville-parts.mjs";
import { box, landAt, map, reach, stairAt, STAIRS, terraceAt, UNDER, YARD } from "./taylorsville.mjs";
import { gon, inside, rect, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, cos, floor, hypot, max, min, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/taylorsville-temple-grounds.mjs OUT.glb");
const k = parts(), up = (x, y) => (x > -26.2 ? terraceAt(x, y) : landAt(x, y)) + UNDER, low = (x, y) => landAt(x, y) + UNDER, Z = k.z, bed = (n) => map.beds[`w130374${n}`] ?? map.beds[`w13037438${n.slice(-2)}`] ?? Object.entries(map.beds).find(([id]) => id.endsWith(n))[1], lawn = (n) => Object.entries(map.lawns).find(([id]) => id.endsWith(n))[1];
const arc = (c, r, a, b, step = 5, q = r) => { const n = max(1, Math.ceil(abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [c[0] + r * cos(t), c[1] + q * sin(t)]; }); };
/** A low wall with a cap: `top` over the paving, or a height from a function of the spot. */
const wall = (points, top, o = {}) => k.hold(points, typeof top === "function" ? top : (x, y) => up(x, y) + top, { m: STONE, cap: CAP, joint: "stone #c9bea9", thick: 0.45, every: 2.6, deep: 0.6, ...o });

// ---- Paving ----

const { north, east } = map.walls, FLOOR = [...north, ...east, [22, -77.4], [1.4, -78], [1.4, -80.9], [-39, -80.9], [-43.6, -80.4], [-43.6, 49.2], [-39.5, 49.2], [-39.5, 5.2], [-34, 5.6], [-30.4, 9.4], [-26.9, 15.6]];
/** An outline with a hole in it, as one line that runs in and back along a slit. */
const cut = (ring, hole) => { const turn = (r) => r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0); let best = [1e9, 0, 0]; ring.forEach((p, i) => hole.forEach((q, j) => { const d = hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, i, j]; })); const [, i, j] = best, h = turn(ring) > 0 === turn(hole) > 0 ? [...hole].reverse() : hole, at = h.indexOf(hole[j]); return [...ring.slice(0, i + 1), ...h.slice(at), ...h.slice(0, at + 1), ...ring.slice(i)]; };
const PIT = box(-32.1, -25.3, -41.1, -34.6);
k.pave(cut(cut(FLOOR, YARD.edge), PIT), { level: up, h: 0.05, every: 1.8 });
// Darker pavers: the round plaza, the crossings of the promenade, the northern court and the southern one.
const C = [-41.8, -21.7];
k.area((x, y) => { const d = hypot(x - C[0], y - C[1]), a = floor(((atan2(y - C[1], x - C[0]) + PI) / (2 * PI)) * 36), n = floor(d / 1.6); return d > 9.6 ? PAVE[1] : PAVER[(n + a) % 2]; }, arc(C, 10.9, 0, 360, 6).slice(0, -1), 0.075, { cell: 1.25, level: up });
for (const r of [5.2, 7.4, 9.6]) k.along(arc(C, r, 0, 360, 5), 3, (a, b) => { const L = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / L) * 0.05, ((b[0] - a[0]) / L) * 0.05], P = (p, s) => [p[0] + n[0] * s, p[1] + n[1] * s, up(...p) + 0.09]; k.quad("stone #a59d8c", P(a, 1), P(a, -1), P(b, -1), P(b, 1)); });
for (const r of [[[-3.4, 27.4], [9.6, 27.4], [9.4, 32.2], [-3.4, 32.2]], [[31.2, -24.2], [40.6, -24.2], [40.6, -18.6], [31.2, -18.6]], arc([2.8, 19.4], 4.3, 0, 360, 12, 2.9).slice(0, -1), arc([2.8, -62.2], 5.1, 0, 360, 10, 5).slice(0, -1), box(1.1, 4.4, -72, -66.8), box(-14.4, -9.4, -65.4, -61.2)]) k.pave(r, { m: PAVER, level: up, h: 0.075, every: 1.2, cell: 1.25 });
// The way in to the west doors, and the one on the east side.
for (const r of [box(-32, -25.4, -25.4, -18), box(29.9, 31.4, -24.2, -18.6)]) k.pave(r, { m: ["concrete #dedad0", "concrete #d9d5ca"], level: up, h: 0.08, every: 1.5 });

// ---- Lawns ----

for (const n of ["0503", "0504", "0505", "0506", "0507", "0508", "0509", "0510"]) k.lawn(lawn(n), { level: up, edge: CURB, wide: 1.25 });
k.lawn(lawn("3851"), { level: up, edge: CURB, turn: 90 }); k.lawn(lawn("3849"), { level: low, edge: CURB, turn: 90 }); k.lawn(lawn("3848"), { level: low, edge: CURB, turn: 8 });
// A drain stands in each of the two western lawns.
for (const [x, y] of [[-33.8, 45.3], [-32.6, -74.6]]) { const z = low(x, y); k.prism(PRECAST, rect(x, y, 3.2, 3.2), z - 0.3, z + 0.17); k.quad(IRON, ...rect(x, y, 1.7, 1.7).map((p) => [...p, z + 0.18])); }

// ---- Beds ----

const DRY = [...LEAF, ...LEAF, SAGE, SAGE, STRAW, WINE], WET = [...LEAF, ...LEAF, WINE, HEDGE], well = (x, y) => inside([x, y], box(-32.9, -24.6, -42, -33.9));
k.bed(bed("0590"), { level: low, mix: DRY, every: 1.9, r: 0.56, high: 0.55, seed: 1, clear: 0.7 }); k.bed(bed("0587"), { level: low, mix: DRY, every: 1.9, r: 0.56, high: 0.55, seed: 2, clear: 0.7 });
// The map's own benches stand at the edge of these two beds.
const seats = (x, y) => map.benches.some(([a, b]) => hypot(a - x, b - y) < 1.35);
k.bed(bed("0589"), { level: up, mix: WET, every: 0.95, r: 0.46, high: 0.6, seed: 3, clear: 0.35, skip: seats }); k.bed(bed("0588"), { level: up, mix: WET, every: 0.95, r: 0.46, high: 0.6, seed: 4, clear: 0.35, skip: seats });
k.bed(bed("0518"), { level: up, mix: [...LEAF, ...LEAF, SAGE, STRAW], every: 1.3, seed: 5 }); k.bed(bed("0520"), { level: up, mix: [...LEAF, ...LEAF, SAGE, STRAW], every: 1.3, seed: 6 }); k.bed(bed("3850"), { level: up, mix: DRY, every: 1.25, seed: 7 });
k.bed(bed("0519").filter(([x, y]) => y > -34 || x > 22), { level: up, mix: [...LEAF, STRAW], every: 1.2, seed: 8, skip: (x, y) => reach([x, y], YARD.edge, true) < 1 || inside([x, y], YARD.edge) });
k.bed(bed("0547"), { level: up, mix: DRY, every: 1.25, seed: 9, soil: null, skip: well }); k.area(BARK, inside([-29, -38], bed("0547")) ? cut(bed("0547"), PIT) : bed("0547"), 0.1, { cell: 2.5, level: up });
k.bed(bed("0521"), { level: up, mix: [...WET, STRAW], every: 1.2, r: 0.5, high: 0.62, seed: 10 }); k.bed(bed("0511"), { level: up, mix: WET, every: 1, high: 0.55, seed: 11 });
for (const [n, s] of [["0513", 12], ["0514", 13]]) k.bed(bed(n), { level: up, mix: [...LEAF, WINE], every: 0.95, r: 0.42, high: 0.45, seed: s });
// The northern garden: purple and yellow flowers in the half circle, low plants with a flower border behind it.
k.blooms(bed("0516"), { level: up, colors: PANSY, seed: 21 }); k.curb([...bed("0516"), bed("0516")[0]], { m: CURB, h: 0.2, thick: 0.2, level: up });
{ const r = bed("0517"), mid = (x, y) => k.edge([x, y], r); k.bed(r, { level: up, mix: [...LEAF, HEDGE, WINE], every: 0.9, r: 0.42, high: 0.45, seed: 22, clear: 1 }); k.blooms(r, { level: up, colors: PINK, seed: 23, soil: null, only: (x, y) => mid(x, y) < 0.85 }); }
// Clipped hedges in rows on both sides of the temple, where the scan has them.
for (const [x0, y0, y1, n] of [[-24.6, 3, -8, 3], [25.4, 6.6, -8.4, 4]]) for (let i = 0; i < n; i++) { const x = x0 + i * 1.35, cut = max(0, i - 1) * 2.6; k.leafy([[x, y0 - cut], [x, y1]], { wide: 0.75, high: 0.42, m: HEDGE, level: (a, b) => up(a, b) + 0.08 }); }
for (const [a, b] of [[31.2, -25.6], [33.6, -25.8]]) k.leafy([[a, b], [a - 0.2, b - 5]], { wide: 0.7, high: 0.42, m: HEDGE, level: (x, y) => up(x, y) + 0.08 });

// ---- Raised planters, as high as the scan has them ----

/** A planter with a rim of stone. The scan has its height over the paving. */
function planter(ring, high, { rim = 0.34, fill } = {}) { const z = up(...ring.reduce((t, p) => [t[0] + p[0] / ring.length, t[1] + p[1] / ring.length], [0, 0])), inner = k.inset(ring, rim); k.skin(STONE, [[ring, z - 0.4], [ring, z + high - 0.1]], { cap: false }); const o = k.inset(ring, -0.05); k.skin(CAP, [[o, z + high - 0.1], [o, z + high], [inner, z + high], [inner, z + high - 0.2]], { cap: false, base: false }); fill(inner, () => z + high - 0.18); }
planter(gon(0, 0, 1, 28).map(([x, y]) => [-41.5 + 3.3 * x, -21.8 + 4.3 * y]), 0.56, { fill: (r, level) => { k.blooms(r, { level, colors: PANSY, seed: 31, high: 0.36, h: 0.04, only: (x, y) => k.edge([x, y], r) < 1.25 }); k.bed(r, { level, soil: null, edge: null, h: 0.04, mix: [...LEAF, WINE], every: 0.75, r: 0.42, high: 0.6, clear: 1.35, seed: 32 }); } });
const moon = (a, b, r0, r1) => [...arc(C, r1, a, b, 5), ...arc(C, r0, b, a, 5)], PLANTERS = [[moon(22, 79, 9.2, 11.7), 33], [moon(-79, -22, 9.2, 11.7), 34], [moon(148, 170, 8.2, 11), 35], [moon(190, 212, 8.2, 11), 36]];
for (const [r, s] of PLANTERS) planter(r, 0.6, { fill: (q, level) => { k.bed(q, { level, edge: null, h: 0.04, mix: [...LEAF, HEDGE], every: 0.7, r: 0.38, high: 0.42, clear: 0.62, seed: s }); k.blooms(q, { level, soil: null, h: 0.04, colors: ROSE, seed: s, step: 0.4, only: (x, y) => k.edge([x, y], q) < 0.6 }); } });
planter(arc([2.8, 19.4], 2.1, 0, 360, 15, 1.2).slice(0, -1), 0.32, { rim: 0.24, fill: (r, level) => k.blooms(r, { level, colors: ROSE, seed: 37, h: 0.04, step: 0.38 }) });
// Two planters flank the northern doors, and one long planter follows the southern wall around the court.
for (const s of [-1, 1]) planter([[2.4 + s * 3.6, 15.1], [2.4 + s * 8, 15.1], [2.4 + s * 8, 18.3], [2.4 + s * 5.4, 18.3]][s > 0 ? "slice" : "reverse"](), 0.3, { fill: (r, level) => k.bed(r, { level, edge: null, h: 0.04, mix: [...LEAF, WINE], every: 0.75, r: 0.4, high: 0.4, clear: 0.3, seed: 38 + s }) });
{ const r = bed("0512"); planter(r, 0.62, { rim: 0.3, fill: (q, level) => { k.bed(q, { level, edge: null, h: 0.04, mix: [...LEAF, HEDGE], every: 0.7, r: 0.38, high: 0.45, clear: 0.75, seed: 40 }); k.blooms(q, { level, soil: null, h: 0.04, colors: PINK, seed: 41, only: (x, y) => k.edge([x, y], q) < 0.7 }); } }); }
planter(bed("0515"), 0.5, { rim: 0.28, fill: (r, level) => k.blooms(r, { level, colors: ROSE, seed: 42, h: 0.04 }) });

// ---- Walls, with the heights of the scan ----

const ramped = (pts, tops) => { const L = [0]; pts.slice(1).forEach((p, i) => L.push(L[i] + hypot(p[0] - pts[i][0], p[1] - pts[i][1]))); return (x, y) => { let best = 1e9, v = tops[0]; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)), d = hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y); if (d < best) { best = d; const s = ((L[i] + (L[i + 1] - L[i]) * t) / L.at(-1)) * (tops.length - 1), j = min(tops.length - 2, floor(s)); v = tops[j] + (tops[j + 1] - tops[j]) * (s - j); } } return Z(v); }; };
wall(north, ramped(north, [-0.2, -0.08, 0.18, 0.21, 0.22, 0.2, 0.25, 0.24, 0.24]), { deep: 0.5, foot: low }); wall(east, ramped(east, [0.27, 0.22, 0.23, 0.22, 0.24, 0.26, 0.28, 0.24, 0.05, -0.05, -0.55, -0.75, -0.98]), { deep: 0.5, foot: low });
// The two low walls around the southern garden.
wall(smooth([[-16, -66.6], [-10, -70.6], [-4, -73], [2, -73.8], [8, -73.2], [14, -71.2]], 3), -0.05 - terraceAt(2, -73.8) - 0.14, { thick: 0.35 }); wall(smooth([[30.6, -60], [26, -66], [20, -70.8], [12, -74.6], [4, -76.8], [-4.5, -77]], 3), (x, y) => up(x, y) + 0.5, { thick: 0.35 });
// The stairwell to the garage.
{ const [a, b, c, d] = [-32.1, -25.25, -41.15, -34.6]; wall([[a, d], [a, c]], () => Z(1.38), { foot: () => Z(-6), thick: 0.6 }); wall([[b, c], [b, d]], () => Z(1.38), { foot: () => Z(-3), thick: 0.6 }); wall([[a - 0.3, c], [b + 0.3, c]], () => Z(0.4), { foot: () => Z(-6), thick: 0.5 }); wall([[a - 0.3, d], [-28.1, d]], () => Z(0.4), { foot: () => Z(-5), thick: 0.5 }); wall([[-30.1, -38.9], [-30.1, -34.9]], () => Z(-1.6), { foot: () => Z(-6), thick: 0.25 });
  k.stairs([-26.75, -34.9], [-26.75, -38.9], 2.25, { m: "concrete #cfcabf", from: Z(0), to: Z(-2.75), rail: IRON }); k.stairs([-29, -38.9], [-29, -34.95], 2.25, { m: "concrete #cfcabf", from: Z(-2.75), to: Z(-4.75), rail: IRON }); k.area("concrete #cfcabf", box(-30.2, -25.6, -40.85, -38.9), 0.03, { level: () => Z(-2.75) }); }
// The sunken yard behind the temple, with a plain wall around it.
wall([[23.2, -33.6], [31.4, -33.6], [31, -38], [29.9, -42.6], [27.9, -47.3], [25.2, -51.8], [21.7, -56], [19.8, -59.9], [13.3, -59.9], [13.3, -57.2]], () => Z(1.73), { foot: () => Z(-5), thick: 0.55 }); for (const f of YARD.floor) k.area("concrete #b5b0a6", f.map((p) => p.slice(0, 2)), 0.04, { level: () => Z(f[0][2]) });
// The plain pen beside the service road, and the wall along the freeway and the houses.
{ const wide = (pts, top, o) => k.hold(pts, top, { m: PRECAST, cap: PRECAST, joint: "concrete #8f8b83", thick: 0.3, every: 3.6, deep: 0.6, ...o }); wide([[43.4, -61.4], [49, -61], [50.4, -69.8]], () => Z(0.65)); wide([[43.4, -61.4], [44.6, -72.6]], () => Z(0.65)); wide([[44.2, -66.6], [38, -67.6], [38.6, -72.4]], () => Z(0.3)); k.area("concrete #bdb8ad", [[43.4, -61.4], [49, -61], [50.4, -72.6], [38.6, -72.4], [38, -67.6], [44.2, -66.6]], 0.08, { level: low });
  const e = map.walls.edge; wide([e[3], e[4], e[5]], (x, y) => low(x, y) + 2.45); wide([e[2], e[3]], (x, y) => low(x, y) + 2.3); }

// ---- The service road, the stairs to 4700 South and the plain fence ----

k.area(ASPHALT, [[-41.2, -80.9], [1.4, -80.9], [22, -78.4], [35, -76.4], [46.6, -74.2], [47.4, -80.4], [20, -84.6], [-1, -87.4], [-41.2, -88.2]], 0.07, { level: low, cell: 5 }); k.curb([[-41.2, -88.3], [-1, -87.5], [20, -84.7], [47.4, -80.5]], { m: CURB, h: 0.2, level: low });
k.bed([[-41.2, -88.6], [-1, -87.8], [20, -85], [47.6, -80.8], [47.2, -73.6], [51.4, -73.4], [51.6, -80.2], [73.4, -80], [56.6, -82.2], [-44.6, -97]], { level: low, edge: null, mix: DRY, every: 2, seed: 51, clear: 0.6, full: 0.8 });
{ const [a, b] = STAIRS.flights, x = STAIRS.x, s = { m: "concrete #d9d5cb", rail: IRON }; k.stairs([x, a.from], [x, a.to], STAIRS.wide, { ...s, from: Z(a.top), to: Z(a.low) }); k.stairs([x, b.from], [x, b.to], STAIRS.wide, { ...s, from: Z(b.top), to: Z(b.low) }); const at = (y) => () => Z(stairAt(y)); k.area("concrete #d6d2c8", box(x - 2, x + 2, 46, 48), 0.02, { level: () => Z(-1.9) }); k.pave(box(x - 2, x + 2, 52, 57.4), { level: () => Z(-4.14), h: 0.05 }); k.pave([[0.3, 41.6], [4.7, 41.6], [4.7, 43.3], [0.3, 43.3]], { level: at(43), h: 0.03 });
  for (const u of [0.2, 4.6]) wall([[u, 42.7], [u, 52.4]], (_, y) => Z(max(stairAt(y), landAt(u < 1 ? -1.5 : 6, y)) + 0.35), { thick: 0.4, foot: (_, y) => Z(stairAt(y) - 0.6) }); }
const GATES = [[2.1, 53.4]], gate = (x, y) => GATES.some(([a, b]) => hypot(x - a, y - b) < 2.35); { const f = map.fences[0].slice(9), g = map.fences[4]; k.bars(f, { level: low, high: 1.75, skip: gate }); k.bars([...g].reverse(), { level: low, high: 1.75, skip: gate }); }
for (const x of [-0.25, 4.45]) k.pier(x, 53.4, 2.2, { level: () => Z(-4.14), wide: 0.75 }); k.bars([[4.05, 53.4], [3.8, 51.9]], { level: () => Z(-4.1), high: 1.7, every: 0.15, far: 9 }); k.bars([[0.15, 53.4], [0.4, 51.9]], { level: () => Z(-4.1), high: 1.7, every: 0.15, far: 9 });

// ---- Lamps and posts. The map draws the benches and the litter bin ----

for (const [x, y] of map.lamps) if (x > -42) k.lantern(x, y, { level: x < -26 && y > 12 ? low : up, tall: hypot(x - 2, y + 20) > 58 ? 4.8 : 3.6 });
for (const l of map.bollards) for (const [x, y] of k.spots(l, 2.1, 0.3)) k.stop(x, y);
k.save(out, { crease: 66 });
