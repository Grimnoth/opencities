// The three buildings with green copper roofs beside the Frankfurt Temple, as simple shapes: two square houses with a glass link between them, and the annex that folds around the plaza.
// Outlines follow OpenStreetMap, roofs the surface scan and the aerial photo of Hesse's survey office (HVBG). Cream walls and white windows follow a photo by Matthias Süßen on Wikimedia Commons (CC BY-SA 4.0). How many windows there are, and where, is typical.
//   node site/scripts/art/frankfurt-temple-annex.mjs OUT.glb
import { kit } from "./temple-kit.mjs";
import { outward } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { hypot, max, round } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/frankfurt-temple-annex.mjs OUT.glb");
const k = outward(kit()), WALL = "paint #ebe2cb", BASE = "stone #c9c4b8", TRIM = "paint #f2efe6", ROOF = "copper #5d7f71", SEAM = "copper #4b6b5f", GLASS = "glass #4a5b63", DARK = "metal #46504c", LOW = -5;
const ccw = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r), up = (m, a, b, c) => { const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); k.tri(m, ...(n >= 0 ? [a, b, c] : [a, c, b])); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A square house: three rows of windows, a roof that comes to a point, and a small gable in the middle of each side. */
function house(outline, floor, eave, peak) {
  const r = ccw(outline), mid = [0, 1].map((j) => r.reduce((t, p) => t + p[j] / r.length, 0)), over = k.inset(r, -0.55), tip = [...mid, peak];
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], w = k.wall(WALL, a, b, LOW, eave), n = max(3, round(w.long / 3.1));
    for (let j = 0; j < n; j++) for (const [z0, z1] of [[floor + 0.9, floor + 2.3], [floor + 3.6, floor + 5.0], [floor + 6.2, floor + 7.3]]) if (z1 < eave - 0.3) w.window(((j + 0.5) * w.long) / n, z0, z1, 1.25, { deep: 0.16, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 2, rows: 0, bar: 0.09, sill: 0.1 });
    w.done(); w.block(BASE, 0, w.long, LOW, floor + 0.45, 0.05); w.block(TRIM, 0, w.long, eave - 0.22, eave, 0.1);
    const A = [...over[i], eave - 0.25], B = [...over[(i + 1) % r.length], eave - 0.25]; up(ROOF, A, B, tip); k.bar(DARK, A, B, 0.16, 0.16); k.bar(SEAM, [A[0], A[1], A[2] + 0.05], [tip[0], tip[1], tip[2] + 0.04], 0.14, 0.1);
    for (let j = 1; j < 26; j++) { const t = j / 26, e = mix(A, B, t), s = 1 - Math.abs(2 * t - 1), q = mix(mix(A, B, 0.5), tip, 1), h = mix(e, [e[0] + (q[0] - (A[0] + B[0]) / 2), e[1] + (q[1] - (A[1] + B[1]) / 2), peak], s * 0.99); k.bar(SEAM, [e[0], e[1], e[2] + 0.05], [h[0], h[1], h[2] + 0.05], 0.045, 0.07); }
    // The little gable.
    const m = mix(A, B, 0.5), back = mix(m, tip, 0.62), front = mix(m, tip, 0.3), d = [(b[0] - a[0]) / w.long, (b[1] - a[1]) / w.long], L = [front[0] - d[0] * 1.3, front[1] - d[1] * 1.3, front[2] + 0.05], R = [front[0] + d[0] * 1.3, front[1] + d[1] * 1.3, front[2] + 0.05], T = [front[0], front[1], back[2]]; k.tri(GLASS, L, R, T); up(ROOF, L, T, back); up(ROOF, R, T, back); for (const q of [L, R]) k.bar(TRIM, q, T, 0.14, 0.14);
  });
}
house([[-27, 33.4], [-36.3, 45.8], [-23.6, 55.3], [-14.3, 43]], -0.2, 7.9, 12.75); house([[-11.1, 45.2], [-20.4, 57.9], [-7.6, 67.3], [1.8, 54.6]], -0.8, 8.2, 12.6);
// The glass link, under a white frame.
{ const q = ccw([[-20.4, 53], [-17.6, 55.2], [-11.6, 47], [-14.4, 44.8]]); k.prism("glass #7f98a3", q, LOW, 6.6, { cap: false }); k.flat("glass #93aab4", q, 6.6); for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) k.bar(TRIM, [...mix(q[0], q[1], t), 6.68], [...mix(q[3], q[2], t), 6.68], 0.12, 0.12); for (let t = 0; t <= 1.001; t += 0.125) k.bar(TRIM, [...mix(q[1], q[2], t), 6.68], [...mix(q[0], q[3], t), 6.68], 0.1, 0.12); for (const p of q) k.bar(TRIM, [...p, LOW], [...p, 6.7], 0.2, 0.2); }
// The annex: a high roof along the parking lot and the street, which falls to a low edge around the plaza.
{
  const R = 6.3, E = 2.5, P = 1.95, W0 = [-4.3, 72.3], N0 = [13.8, 85], E0 = [26.6, 66.4], W1 = [-1.2, 68.7], N1 = [12.4, 79.6], E1 = [22.8, 64.4], inner = [[-1.4, 64.4, 3.2], [1.9, 61, P], [5, 62.9, P], [9.9, 62.3, P], [11.5, 63.7, P], [16.8, 62.7, P], [18.2, 61.2, P], [22.2, 63.8, 3.2]], V = [10.9, 70.6, 3.5];
  for (const [a, b, c, d] of [[W0, N0, N1, W1], [N0, E0, E1, N1]]) { up(ROOF, [...a, E], [...b, E], [...c, R]); up(ROOF, [...a, E], [...c, R], [...d, R]); const w = k.wall(WALL, ...(((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) > 0 ? [a, b] : [b, a]), LOW, E), n = round(w.long / 2.6); for (let j = 0; j < n; j++) w.window(((j + 0.5) * w.long) / n, 0.2, 1.6, 1.3, { deep: 0.16, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 2, rows: 0, bar: 0.08 }); w.done(); k.bar(DARK, [...a, E], [...b, E], 0.2, 0.2); k.bar(SEAM, [...c, R + 0.05], [...d, R + 0.05], 0.25, 0.14); for (let j = 1; j < 24; j++) k.bar(SEAM, [...mix(a, b, j / 24), E + 0.05], [...mix(d, c, j / 24), R + 0.05], 0.05, 0.07); }
  const edge = [[...W1, R], ...inner, [...E1, R], [...N1, R]]; edge.forEach((a, i) => up(ROOF, a, edge[(i + 1) % edge.length], V)); for (let i = 0; i + 1 < inner.length; i++) { const [a, b] = [inner[i], inner[i + 1]]; k.bar(DARK, a, b, 0.24, 0.24); for (let t = 0.25; t < 1; t += 0.25) { const e = mix(a, b, t); k.bar(SEAM, [e[0], e[1], e[2] + 0.05], [...mix(e, V, 0.82).slice(0, 2), mix(e, V, 0.82)[2] + 0.05], 0.05, 0.07); } }
  k.bar(SEAM, [...N1, R + 0.04], [...V.slice(0, 2), V[2] + 0.04], 0.16, 0.1); { const t = [[9.4, 69.9, 3.75], [12.5, 69.6, 3.75], [11.2, 71.9, 4.35]]; up("glass #dfe7e6", ...t); }
  for (const [a, b, z] of [[W0, W1, 0], [W1, inner[0], 1], [E1, E0, 0], [inner.at(-1), E1, 1]]) { const za = z ? (a === W1 ? R : 3.2) : a === W0 ? E : R, zb = z ? (b === E1 ? R : 3.2) : b === E0 ? E : R, q = [[...a.slice(0, 2), LOW], [...b.slice(0, 2), LOW], [...b.slice(0, 2), zb], [...a.slice(0, 2), za]]; k.quad(WALL, ...q); k.quad(WALL, ...q.reverse()); }
  // A front of glass under the low edge, a little behind it.
  const front = inner.map(([x, y]) => mix([x, y], [11, 74], 0.13)); for (let i = 0; i + 1 < front.length; i++) { const q = [[...front[i], LOW], [...front[i + 1], LOW], [...front[i + 1], 2.4], [...front[i], 2.4]]; k.quad("glass #5a7078", ...q); k.quad("glass #5a7078", ...q.reverse()); for (let t = 0; t < 1; t += 0.25) { const p = mix(front[i], front[i + 1], t); k.bar(DARK, [...p, -1.2], [...p, 2.3], 0.09, 0.09); } } for (const [x, y] of inner.slice(1, -1)) { const p = mix([x, y], [11, 74], 0.02); k.bar(BASE, [...p, -1.3], [...p, P], 0.3, 0.3); }
}
k.save(out);
