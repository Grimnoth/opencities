// The Frankfurt Temple in Friedrichsdorf, as a simple shape: a long six-sided hall under one green roof, and a tower that stands by itself before the doors.
// Plan, roof, eaves and tower come from the ground and surface scans and the building outlines of Hesse's survey office (HVBG), and from its aerial photo. Colors follow photos by Matthias Süßen on Wikimedia Commons (CC BY-SA 4.0), listed in SOURCES.md.
// Heights are above the ground in the middle of the temple. The plaza around the tower lies 1 m lower.
//   node site/scripts/art/frankfurt-temple.mjs OUT.glb
import { kit } from "./temple-kit.mjs";
import { outward } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, hypot, max, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/frankfurt-temple.mjs OUT.glb");
const k = outward(kit()), WALL = "flood #dcdad4", TRIM = "paint #e6e4de", ROOF = "copper #56786a", RIDGE = "metal #4a3f38", GLASS = "glass #3a5560";
// `u` runs along the ridge to the north, `v` across it to the east.
const TURN = (8.45 * PI) / 180, S = sin(TURN), C = cos(TURN), at = (u, v) => [-0.12 + u * S + v * C, u * C - v * S], P = (u, v, z) => [...at(u, v), z];
const TOP = 12.72, FALL = 0.745, roof = (v) => TOP - FALL * abs(v), LOW = -4, quarter = [[36, 1.3], [21.7, 14.85], [19.2, 12.25], [2.6, 12.25], [0, 14.85]];
const ccw = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r);
const up = (m, a, b, c, d) => { const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (n >= 0) k.quad(m, a, b, c, d); else k.quad(m, d, c, b, a); };

const edge = (u) => { const a = abs(u); for (let i = 0; i + 1 < quarter.length; i++) { const [[u0, v0], [u1, v1]] = [quarter[i], quarter[i + 1]]; if (a <= u0 && a >= u1) return v0 + ((v1 - v0) * (u0 - a)) / (u0 - u1); } return 1.3; };
const cuts = [36, 21.7, 19.2, 2.6, 0, -2.6, -19.2, -21.7, -36];
for (const s of [1, -1]) for (let i = 0; i + 1 < cuts.length; i++) { const [a, b] = [cuts[i], cuts[i + 1]], [va, vb] = [edge(a) * s, edge(b) * s]; up(ROOF, P(a, 0, TOP), P(b, 0, TOP), P(b, vb, roof(vb)), P(a, va, roof(va))); }
k.bar(RIDGE, P(-35.6, 0, TOP + 0.05), P(35.6, 0, TOP + 0.05), 0.6, 0.3);

// Plain walls up to the roof, with a light edge along it.
const ring = ccw([[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([su, sv]) => { const q = quarter.map(([u, v]) => [u * su, v * sv]); return su * sv > 0 ? q : q.reverse(); }).map(([u, v]) => [...at(u, v), roof(v)]));
ring.forEach((a, i) => {
  const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) return;
  k.quad(WALL, [a[0], a[1], LOW], [b[0], b[1], LOW], b, a);
  const n = [((b[1] - a[1]) / l) * 0.28, (-(b[0] - a[0]) / l) * 0.28], o = (p, z, t = 1) => [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + z];
  k.quad(TRIM, o(a, -0.6), o(b, -0.6), o(b, 0.22), o(a, 0.22)); k.quad(TRIM, o(a, 0.22), o(b, 0.22), o(b, 0.22, -1.2), o(a, 0.22, -1.2)); k.quad(TRIM, o(a, -0.6, 0), o(b, -0.6, 0), o(b, -0.6), o(a, -0.6)); for (const q of [a, b]) { const t = [o(q, -0.6, 0), o(q, -0.6), o(q, 0.22), o(q, 0.22, 0)]; k.quad(TRIM, ...t); k.quad(TRIM, ...t.reverse()); }
});
for (const s of [1, -1]) { const t = [P(36.02 * s, 1.35, roof(1.3) + 0.1), P(36.02 * s, -1.35, roof(1.3) + 0.1), P(36.02 * s, 0, TOP + 0.15)]; k.tri(TRIM, ...t); k.tri(TRIM, ...t.reverse()); }
// One plain strip of glass at each end, and a plain porch with a glass door.
for (const s of [1, -1]) { const w = k.wall(WALL, at(36.05 * s, s > 0 ? 0.7 : -0.7), at(36.05 * s, s > 0 ? -0.7 : 0.7), LOW, 11.6); w.block(GLASS, 0, w.long, s > 0 ? 5.6 : 0, 11.2, 0.06); }
{ const plan = [[40.15, 1.15], [34.4, 5.75], [31, 5.75], [31, -5.75], [34.4, -5.75], [40.15, -1.15]], top = ([, v]) => 5.2 - FALL * max(0, abs(v) - 1.15), r = ccw(plan.map((q) => [...at(...q), top(q)])); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; k.quad(WALL, [a[0], a[1], LOW], [b[0], b[1], LOW], b, a); }); for (const s of [1, -1]) up(ROOF, P(40.15, 0, 5.2), P(31, 0, 5.2), P(31, 5.75 * s, top([0, 5.75])), P(34.4, 5.75 * s, top([0, 5.75]))), up(ROOF, P(40.15, 0, 5.2), P(40.15, 1.15 * s, 5.2), P(34.4, 5.75 * s, top([0, 5.75])), P(34.4, 5.74 * s, top([0, 5.75])));
  const w = k.wall(WALL, at(40.18, 0.8), at(40.18, -0.8), LOW, 3); w.block(GLASS, 0, w.long, 0, 2.6, 0.05); }

// The tower: a foot, two square shafts and a slender spire with a plain tip.
{ const q = (h) => ccw([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(51.95 + a * h, 0.45 + b * h))), STONE = "flood #d3d2cd"; k.prism("stone #c9c8c3", q(2.2), LOW, -0.14); k.skin(STONE, [[q(1.45), -0.14], [q(1.45), 8.25], [q(0.8), 8.77]]); k.skin(STONE, [[q(0.8), 8.7], [q(0.8), 14.5], [q(0.5), 14.9]]); k.skin("copper #35433c", [[q(0.43), 14.85], [q(0.15), 21.35], [q(0.02), 21.9]]); }
k.save(out);
