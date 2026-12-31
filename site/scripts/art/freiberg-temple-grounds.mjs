// The grounds of the Freiberg Temple: the terrace before the doors, the paved court with two flat pools and white benches, the garden of clipped box behind the temple, flower beds, hedges, the long walk to the round seat, gravel paths, the fence and the parking lots.
// Outlines follow the aerial photo of Saxony's survey office (GeoSN, Datenlizenz Deutschland Attribution 2.0). The land and the heights of walls, hedges and pools come from its ground and surface scans. OpenStreetMap has the benches and the paths.
// Paving, steps, planting and the fence follow photos on Wikimedia Commons, listed in SOURCES.md. Which flower stands where in a bed and which parking spaces are taken is typical, not recorded.
//   node site/scripts/art/freiberg-temple-grounds.mjs OUT.glb
import { gon, rect, roll, smooth } from "./temple-kit.mjs";
import { beside, reachTo, site, walked, within } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, ceil, cos, floor, hypot, max, min, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/freiberg-temple-grounds.mjs OUT.glb");
const AT = [50.922326, 13.322556], TURN = (13.34 * PI) / 180, C = cos(TURN), S = sin(TURN);
// `u` runs from the back of the temple through the tower to the parking lot, `v` to its left. Everything below is given that way.
const at = (u, v) => [u * C - v * S, u * S + v * C], own = (x, y) => [x * C + y * S, -x * S + y * C], ring = (r) => ccw(r.map((q) => at(...q))), turned = (deg) => deg + 13.34;
const ccw = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r);
const PORCH = 0.3, COURT = -0.96, inCourt = (u, v) => u > 33.2 && u < 41.6 && v > -25.2 && v < 24.3;
const p = site({ place: "de/freiberg", at: AT, from: AT, land: (g, x, y) => { const [u, v] = own(x, y); return inCourt(u, v) ? max(COURT, g + 0.01) : g; } }), { k, ground } = p;
const PAVE = "dull #cfccc3", PAVE2 = "dull #c6c3ba", JOINT = "dull #aaa79e", GRANITE = "paint #cbc6bc", RISER = "paint #b9b0a5", TREAD = "paint #cfc7bb", COBBLE = "dull #b4b4b0", LINE = "dull #8f8f8b", GRAVEL = "dull #b9ab92", SOIL = "dull #5d4636", MULCH = "dull #7a5a44", WATER = "metal #6f929c", STEEL = "metal #83888b", RAIL = "metal #b4b9bc", WHITE = "paint #f0efeb", BOX = "planting #3f5c35", BOX2 = "planting #4b6a3d", YELLOWBOX = "planting #6f7f45", TONES = ["lawn #5f7a47", "lawn #647f4b", "lawn #617c49"];
const G = (u, v) => ground(...at(u, v)), T = (u, v, z) => [...at(u, v), z];
/** A block with straight sides at fixed heights. */
const block = (m, u0, u1, v0, v1, low, high, o = {}) => k.prism(m, ring([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), low, high, o);
const lawn = (r) => p.lawn(ring(r), { h: 0.02, tones: TONES, cell: 4 });

// ---- Lawns. Each stops where paving begins ----
lawn([[-26, -25.3], [33.25, -25.3], [33.25, -3.7], [30.3, -3.7], [30.3, -2.25], [22, -2.25], [20, -6], [20, -14.6], [-20.6, -14.6], [-20.6, 15], [-26, 15.3]]);
lawn([[-26.2, 25.65], [-26.2, 16.6], [-20.2, 16.6], [-19.8, 14.8], [-0.2, 14.8], [-0.2, 20.7], [9.7, 20.7], [9.7, 14.8], [20.1, 14.8], [20.1, 6.2], [22.4, 2.25], [28.25, 2.25], [28.25, 24.1], [22.4, 24.1], [18.5, 28.15], [-4.2, 28.15], [-6.8, 25.65]]);
lawn([[30.35, 3.8], [33.25, 3.8], [33.25, 24.1], [30.35, 24.1]]);
lawn([[-26.3, 27.95], [-14, 27.95], [-26.3, 40]]); lawn([[-10.9, 27.95], [-8, 27.95], [-1.2, 34.4], [3.6, 39], [-3.4, 45], [-4.9, 45], [-4.9, 36.8], [-19.3, 37.4]]);
lawn([[-0.8, 30.25], [15.2, 30.25], [15.3, 31.6], [9.1, 38.4], [5.7, 38.4], [-1, 31.9]]);
lawn([[9.6, 40.6], [23.3, 26.25], [42, 26.25], [38, 33], [33, 43], [29, 52], [25.6, 52], [25.4, 40.7]]);
lawn([[41.55, 4.35], [50, 4.35], [50, 4.75], [45, 4.75], [45, 19.2], [44.4, 19.4], [41.55, 23.4]]);
lawn([[41.55, -4.35], [41.55, -25.3], [50.3, -25.3], [50, -22.8], [45, -22.8], [45, -5], [50, -5], [50, -4.35]]);
lawn([[56.1, 1.68], [90, 1.55], [125.3, 1.4], [124.6, 4.5], [120, 4.5], [62, 2.6], [56.1, 2.2]]);
lawn([[56.1, -1.7], [78.4, -1.75], [78.4, -9.7], [77.5, -9.7], [77.5, -4.2], [70, -4.2], [69.9, -10], [61.1, -10], [61.1, -2.9], [56.1, -2.8]]);
lawn([[80, -1.75], [93, -1.8], [93, -5], [93.8, -9], [94.8, -13], [95, -15], [92.3, -15.2], [92.2, -9.4], [80, -9.5]]);
lawn([[61.2, -15.5], [69.9, -15.4], [69.8, -25], [56.2, -25.2], [56.2, -24.1], [61.1, -24]]);
lawn([[70, -24.9], [70, -23.1], [92.4, -23], [92.4, -17.4], [97, -17.4], [99.2, -19.2], [101.5, -20.1], [104.2, -19.9], [107.2, -18.1], [110.1, -14.5], [112.8, -12.2], [117.4, -10.5], [121.3, -9.1], [124.8, -8.3], [126.1, -8.7], [127.4, -12.1], [130.4, -17.5], [133.1, -20.4], [137, -21.4], [142.4, -20.8], [146.4, -18.4], [150, -15], [153.6, -13.6], [147, -24.9], [127, -23.6], [100, -23.2], [92, -23.6]]);
lawn([[94.6, -1.85], [125.3, -1.95], [126.2, -2.3], [126.2, -5.4], [123.9, -6], [120.6, -7], [116.5, -8.6], [111.4, -10.3], [108.2, -12.8], [105.2, -16.4], [102.6, -17.6], [100.3, -17], [98.7, -15.4], [96.6, -12.2], [95.4, -8.6], [94.7, -5]]);
lawn([[128.4, -8.2], [129.5, -12], [132.4, -16.6], [134.6, -18.6], [137.3, -19.4], [141.6, -18.8], [145.4, -16.4], [149.6, -13], [150.5, -6], [142, 2], [134.3, 4.6], [134.4, -0.6], [133.4, -3], [131, -4], [128.5, -3], [128.1, -5.6]]);

// ---- Paved walks: pale slabs with joints, and a darker row along each side ----
let level = 0;
const walk = (points, wide, { every = 1, line = true } = {}) => { const l = points.map((q) => at(...q)), h = 0.055 + (level++ % 5) * 0.006; p.walk(l, wide, { m: PAVE, h, joint: JOINT, every }); if (line) for (const s of [-1, 1]) p.band(PAVE2, beside(l, (s * wide) / 2 - s * 0.14), 0.24, h + 0.006); if (wide > 2) for (const t of wide > 3 ? [-1 / 6, 1 / 6] : [0]) p.band(JOINT, beside(l, wide * t), 0.03, h + 0.007); };
walk([[-26.9, 16.2], [-26.9, 26.6]], 1.5); walk([[-26.4, 16.1], [-20, 15.7]], 1.1); walk([[-27.8, 26.8], [-7.2, 26.8]], 2.4); walk([[-7.4, 26.6], [6.4, 40.2]], 2.8); walk([[-4.2, 29.2], [18.6, 29.2]], 2.2); walk([[8.1, 40.7], [22.9, 25.2]], 2.8); walk([[22.3, 25.2], [42.6, 25.2]], 2.3); walk([[41.8, 25], [45, 20.4], [50.2, 20.2]], 1.9); walk([[-12.3, 27.6], [-25.6, 41], [-25.6, 45]], 2); walk([[7.2, 39.3], [7.2, 47.6]], 3.3); walk([[29.3, 2.3], [29.3, 24.2]], 2.2);
walk([[43.7, 0], [60, 0], [80, -0.1], [100, -0.2], [125.6, -0.3]], 3.5, { every: 0.9 }); walk([[79.2, -1.8], [79.2, -9.8]], 1.7);
for (let i = 0; i < 6; i++) { const [u, v] = [4 - i * 1.15, 40.2 + i * 1.05]; k.slab(PAVE, ...at(u, v), 0.8, 0.8, 0, 0.1, turned(roll(i) * 14 - 7)); }
// Gravel paths through the park at the far end, with a flat edge of small stones.
for (const [l, w] of [[[[93.8, -1.8], [93.8, -5], [94.7, -9], [95.9, -12.8], [97.6, -16]], 1.6], [[[92.3, -16.3], [97.8, -16.3]], 1.6], [[[97.2, -16], [99.7, -18.1], [102.8, -18.9], [106.2, -17.3], [109.1, -13.6], [112.1, -11.2], [117, -9.5], [121, -8], [124.6, -7.1], [127, -7]], 1.6], [[[127, -2], [127, -6.8]], 1.7], [[[127.2, -7], [128.5, -12.1], [131.5, -17.1], [133.9, -19.5], [137.2, -20.4], [142, -19.8], [146, -17.4], [150, -14]], 1.6], [[[127.6, -7.2], [130.4, -7], [133.2, -5.9]], 1.2]]) { const q = smooth(l.map((v) => at(...v)), 1.2), h = 0.05 + (level++ % 5) * 0.005; p.band(GRAVEL, q, w, h); for (const s of [-1, 1]) p.band("dull #9c917e", beside(q, (s * w) / 2), 0.12, h + 0.008); }
k.disc(GRAVEL, ...at(127, -7), 0, 1.9, 0.15, 32);

// ---- The terrace before the doors, and the steps down to the court ----
const HP = PORCH + 0.03, HC = COURT + 0.13;
block(PAVE, 22.6, 30.5, -2.3, 2.3, -1.6, HP); for (let u = 23.4; u < 30.4; u += 0.8) block(JOINT, u, u + 0.02, -2.28, 2.28, HP - 0.05, HP + 0.005); for (const v of [-1.5, -0.75, 0, 0.75, 1.5]) block(JOINT, 22.7, 30.45, v - 0.01, v + 0.01, HP - 0.05, HP + 0.005);
block(PAVE, 28.2, 30.5, 2.2, 2.6, -1, 0.26);
/** A flight of granite steps that go down along `u`, with a dark line under each edge. */
const flight = (u0, u1, half, top, foot, n) => { const run = (u1 - u0) / n, rise = (top - foot) / (n + 1); for (let i = 0; i < n; i++) { const h = top - rise * (i + 1), a = u0 + i * run; block(RISER, a, a + run + 0.02, -half, half, foot - 0.7, h - 0.045); block(TREAD, a - 0.02, a + run + 0.03, -half, half, h - 0.045, h, { base: true }); } };
flight(30.5, 33.1, 2.05, HP, HC, 7);
block(TREAD, 30.2, 30.52, -2.05, 2.05, HP - 0.045, HP + 0.004); block(PAVE, 33.05, 33.5, -2.05, 2.05, HC - 0.5, HC);
// Two square troughs of granite beside the steps, planted, with a thin seam in each long side.
for (const s of [-1, 1]) { const [v0, v1] = s > 0 ? [2.1, 3.75] : [-3.75, -2.1], Z = 0.66, w = 0.2; for (const q of [[30.35, 33.75, v0, v0 + w], [30.35, 33.75, v1 - w, v1], [30.35, 30.35 + w, v0 + w, v1 - w], [33.75 - w, 33.75, v0 + w, v1 - w]]) block(GRANITE, ...q, -1.5, Z); block(SOIL, 30.5, 33.6, v0 + 0.1, v1 - 0.1, 0.4, Z - 0.1); for (const v of [v0 - 0.004, v1 + 0.004]) k.bar(JOINT, T(32.05, v, -0.9), T(32.05, v, Z - 0.02), 0.02);
  for (let i = 0; i < 74; i++) { const u = 30.65 + roll(i * 3.1 + s) * 2.8, v = v0 + 0.28 + roll(i * 7.7 + s * 2) * (v1 - v0 - 0.56), mid = 1 - abs(u - 32.05) / 1.6, h = 0.2 + 0.55 * mid * roll(i * 1.3), q = at(u, v), r = 0.13 + 0.12 * roll(i); k.skin(i % 3 ? "planting #4f7436" : "planting #3e6230", [[gon(...q, r * 0.6, 6, i * 20), Z - 0.1], [gon(...q, r * 1.25, 6, i * 20), Z - 0.1 + h * 0.6], [gon(...q, r * 0.5, 6, i * 20), Z - 0.06 + h]]); if (i % 2) k.skin(["planting #c4576d", "planting #e3b7be", "planting #f0ede4", "planting #d9a63a"][i % 4 === 1 ? floor(roll(i) * 2) : 2 + floor(roll(i) * 2)], [[gon(...q, r * 0.5, 5, i * 31), Z - 0.06 + h], [gon(...q, r * 0.35, 5, i * 31), Z + h * 1.02], [gon(...q, 0.02, 5), Z + 0.05 + h]]); } }
/** A steel handrail on posts: each spot is [u, v, foot, height]. */
const handrail = (list) => { const q = list.map(([u, v, z, h]) => T(u, v, z + h)); for (let i = 0; i + 1 < q.length; i++) { k.bar(RAIL, q[i], q[i + 1], 0.055); k.bar(RAIL, q[i].map((v, j) => v - (j === 2 ? 0.42 : 0)), q[i + 1].map((v, j) => v - (j === 2 ? 0.42 : 0)), 0.03); } for (const [u, v, z, h] of list) k.bar(RAIL, T(u, v, z), T(u, v, z + h), 0.05); };
for (const s of [-1, 1]) handrail([[30.1, 1.95 * s, HP, 0.92], [30.6, 1.95 * s, HP - 0.05, 0.92], [33, 1.95 * s, HC + 0.12, 0.92], [33.5, 1.95 * s, HC, 0.92]]);

// ---- The court ----
const court = [[33.2, -25.1], [41.6, -25.1], [41.6, -2.2], [41.75, -2.2], [41.75, 2.2], [41.6, 2.2], [41.6, 24.2], [33.2, 24.2]]; p.area(PAVE, ring(court), 0.05, 2);
{ const z = COURT + 0.135; for (let u = 34; u < 41.6; u += 0.8) { const [a, b, c, d] = [T(u - 0.012, -25, z), T(u + 0.012, -25, z), T(u + 0.012, 24.1, z), T(u - 0.012, 24.1, z)]; k.quad(JOINT, a, b, c, d); } for (let v = -24.8; v < 24.1; v += 0.8) { const [a, b, c, d] = [T(33.25, v - 0.012, z), T(41.55, v - 0.012, z), T(41.55, v + 0.012, z), T(33.25, v + 0.012, z)]; k.quad(JOINT, a, b, c, d); } }
// Two flat pools with a plain rim of granite.
for (const s of [-1, 1]) { const [v0, v1] = s > 0 ? [3.3, 9.5] : [-9.5, -3.3], Z = COURT + 0.42, w = 0.32; for (const q of [[36.3, 38.95, v0, v0 + w], [36.3, 38.95, v1 - w, v1], [36.3, 36.3 + w, v0 + w, v1 - w], [38.95 - w, 38.95, v0 + w, v1 - w]]) block(GRANITE, ...q, COURT - 0.4, Z); block(WATER, 36.55, 38.7, v0 + 0.25, v1 - 0.25, COURT, Z - 0.1); }
// The lower steps, between two sloping walls of granite, and the walk they lead to.
const LOWER = G(44.3, 0) + 0.13; flight(41.7, 43.6, 1.95, HC, LOWER, 5); block(PAVE, 43.55, 44.1, -1.95, 1.95, LOWER - 0.4, LOWER);
for (const s of [-1, 1]) { const [v0, v1] = s > 0 ? [1.98, 2.42] : [-2.42, -1.98], a = [[41.2, HC + 0.46], [42, HC + 0.46], [44.6, LOWER + 0.42], [45.2, LOWER + 0.42]]; for (let i = 0; i < 3; i++) { const [[u0, z0], [u1, z1]] = [a[i], a[i + 1]], L = -2.6, q = [T(u0, v0, z0), T(u1, v0, z1), T(u1, v1, z1), T(u0, v1, z0)]; k.quad(GRANITE, ...q); k.quad(GRANITE, T(u0, v0, L), T(u1, v0, L), q[1], q[0]); k.quad(GRANITE, T(u1, v1, L), T(u0, v1, L), q[3], q[2]); if (!i) k.quad(GRANITE, T(u0, v1, L), T(u0, v0, L), q[0], q[3]); if (i === 2) k.quad(GRANITE, T(u1, v0, L), T(u1, v1, L), q[2], q[1]); } handrail([[41.4, 2.2 * s, HC + 0.46, 0.55], [42.1, 2.2 * s, HC + 0.44, 0.55], [44.5, 2.2 * s, LOWER + 0.42, 0.55], [45, 2.2 * s, LOWER + 0.42, 0.55]]); }

// ---- White benches of slats ----
/** A white garden bench. People on it look toward `face`, in degrees from the way to the parking lot, counted to the left. */
function bench(u, v, face, long = 2.15) {
  const a = ((turned(face)) * PI) / 180, [x, y] = at(u, v), g = ground(x, y) + 0.12, F = (l, d, z) => [x - sin(a) * l + cos(a) * d, y + cos(a) * l + sin(a) * d, g + z];
  for (const l of [-long / 2 + 0.06, 0, long / 2 - 0.06]) { k.bar(WHITE, F(l, 0.26, 0), F(l, 0.26, l ? 0.64 : 0.4), 0.07); k.bar(WHITE, F(l, -0.24, 0), F(l, -0.32, 0.9), 0.07); k.bar(WHITE, F(l, 0.26, 0.38), F(l, -0.26, 0.36), 0.07); if (l) k.bar(WHITE, F(l, 0.3, 0.65), F(l, -0.28, 0.65), 0.08, 0.05); }
  for (const d of [0.25, 0.13, 0.01, -0.11, -0.22]) k.bar(WHITE, F(-long / 2, d, 0.43), F(long / 2, d, 0.43), 0.095, 0.035);
  for (const [d, z] of [[-0.265, 0.52], [-0.32, 0.9]]) k.bar(WHITE, F(-long / 2, d, z), F(long / 2, d, z), 0.05, 0.08); for (let l = -long / 2 + 0.16; l < long / 2 - 0.1; l += 0.115) k.bar(WHITE, F(l, -0.265, 0.53), F(l, -0.315, 0.88), 0.055, 0.022);
}
for (const v of [5.1, 7.9]) for (const s of [-1, 1]) { bench(33.75, v * s, 0); bench(41.15, v * s, 180); }
bench(7.2, 27.75, 90); bench(0, 36.2, -45); bench(14.4, 36.4, -135); bench(87.3, 2, -90); bench(112, 1.85, -90); bench(100.7, -20.2, 74); 
/** A slim bin beside a bench. */
const bin = (u, v) => k.post(WHITE, ...at(u, v), [[0.2, 0], [0.22, 0.1], [0.22, 0.7], [0.16, 0.76], [0.16, 0.7]], 14); bin(9.1, 27.8); bin(-1.3, 34.9); bin(12.8, 37.6);

// ---- Hedges ----
/** A clipped hedge with a slightly uneven face: boxes of leaves along a line. */
function hedge(points, { wide = 0.6, high = 0.5, m = BOX, m2 = BOX2 } = {}) {
  const l = walked(points.map((q) => at(...q)), 0.7), last = at(...points.at(-1)); if (l.length < 2) return; l.push({ ...l.at(-1), at: last });
  const sec = [[-1, -0.1], [-1.02, high * 0.55], [-0.88, high * 0.94], [-0.55, high], [0.55, high], [0.88, high * 0.94], [1.02, high * 0.55], [1, -0.1]], row = l.map((q, i) => sec.map(([o, z], j) => { const b = 1 + (roll(i * 3.7 + j * 9.1 + q.at[0]) - 0.5) * 0.09, X = q.at[0] - (q.n[0] * o * b * wide) / 2, Y = q.at[1] - (q.n[1] * o * b * wide) / 2; return [X, Y, ground(...q.at) + z * (z > 0 ? 1 + (roll(i * 1.9 + j) - 0.5) * 0.07 : 1)]; }));
  for (let i = 0; i + 1 < row.length; i++) for (let j = 0; j + 1 < sec.length; j++) k.quad(roll(i * 5.1 + j * 2.3 + l[0].at[1]) > 0.42 ? m : m2, row[i + 1][j], row[i][j], row[i][j + 1], row[i + 1][j + 1]);
  for (const [r, f] of [[row[0], 0], [row.at(-1), 1]]) for (let j = 1; j + 1 < sec.length; j++) { const t = [r[0], r[j], r[j + 1]]; k.tri(m, ...(f ? t : t.reverse())); }
}
hedge([[-25.5, 21.6], [26, 21.5]]); hedge([[26, 21.5], [26, 17]]); hedge([[-25.4, 21.6], [-25.4, 17.4]]); hedge([[-25.6, 14.8], [-25.6, -20.2], [10, -20.6], [24.5, -20.8]]);
for (const s of [-1, 1]) { hedge([[42.55, 3.4 * s], [42.55, 9.7 * s]], { wide: 0.75, high: 0.6 }); hedge([[32.55, 4.4 * s], [32.55, 9.6 * s]], { wide: 0.6, high: 0.5 }); }
hedge([[62, 19.4], [62, 3.3], [90, 4.1], [120, 5]], { wide: 1.2, high: 2.45, m: "planting #47632f", m2: "planting #52703a" });
for (const l of [[[70.2, -3.2], [78, -3.2]], [[77.9, -3.6], [77.9, -9.6]], [[70, -3.6], [70, -10]], [[61.5, -9.7], [69.7, -9.6]], [[80.6, -8.9], [92.6, -9]], [[92.8, -9.3], [94, -14.8]], [[92.7, -17.6], [92.7, -22.8]], [[70.3, -23.6], [92.4, -23.4]]]) hedge(l, { wide: 0.7, high: 0.85 });

// ---- Flowers ----
/** Low blossoms in an outline, in soil: `pick` gives each spot its color. */
function flowers(outline, pick, { step = 0.2, high = 0.2, clear = 0.12, leaf = "planting #4b6c36", soil = SOIL, edge } = {}) {
  const r = ring(outline); p.area(soil, r, 0.06, 2); if (edge) p.curb(r, { m: edge, h: 0.1, w: 0.1 }); const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]); let row = 0;
  for (let x = min(...xs); x < max(...xs); x += step, row++) for (let y = min(...ys) + (row % 2) * step * 0.5; y < max(...ys); y += step) {
    const q = [x + (roll(x * 7 + y) - 0.5) * 0.12, y + (roll(y * 5 + x) - 0.5) * 0.12]; if (!within(q, r) || reachTo(q, r) < clear) continue;
    const c = pick(...own(...q), roll(x * 11 + y * 3)); if (!c) continue; const g = ground(...q) + 0.12, h = high * (0.75 + 0.5 * roll(x + y * 3)), t = roll(x * 3 + y) * 70, R = step * 0.52;
    k.skin(leaf, [[gon(...q, R * 0.8, 4, t), g], [gon(...q, R, 4, t), g + h * 0.62]], { cap: false }); k.skin(c, [[gon(...q, R * 0.88, 5, t + 30), g + h * 0.6], [gon(...q, R * 0.7, 5, t + 30), g + h], [gon(...q, 0.03, 5, t + 30), g + h * 1.12]]);
  }
}
const YEL = ["planting #edb92e", "planting #f0c94a", "planting #e59a2b"], ORA = ["planting #dd6b2a", "planting #e58a34"], PUR = ["planting #55388c", "planting #6a4a9e", "planting #47307a"], WHI = ["planting #f3f1ea", "planting #ebe7df"], RED = ["planting #b4283a", "planting #c23b48"], of = (list, l) => list[floor(l * list.length)];
// Beside the lower steps: white, purple, orange and yellow in bands, as in the photo.
for (const s of [-1, 1]) flowers([[45.4, 2.05 * s], [49.7, 2.05 * s], [49.7, 4.4 * s], [43.2, 4.4 * s], [43.2, 2.6 * s], [45.4, 2.6 * s]], (u, v, l) => { const t = 50 - u + (abs(v) - 2) * 0.5; return t < 0.9 ? (l > 0.6 ? "planting #a9a838" : of(WHI, l)) : t < 1.9 ? of(YEL, l) : t < 2.9 ? of(l > 0.5 ? ORA : YEL, l) : t < 3.8 ? of(l > 0.72 ? RED : PUR, l) : t < 5.2 ? of(PUR, l) : of(WHI, l); }, { edge: "stone #c9c4ba" });
// Two larger plants in each, and a ball of box by the wall.
for (const s of [-1, 1]) { const q = at(47.6, 3.5 * s); p.bush(...q, 0.55, 0.95, { m: "planting #46692f" }); for (let i = 0; i < 7; i++) { const a = i * 0.9, b = [q[0] + 0.3 * cos(a), q[1] + 0.3 * sin(a)], g = ground(...q); k.bar("planting #5a7a3c", [...b, g + 0.7], [...b, g + 1.05], 0.03); k.skin("planting #8d7fc0", [[gon(...b, 0.055, 5), g + 1.0], [gon(...b, 0.07, 5), g + 1.12], [gon(...b, 0.015, 5), g + 1.5]]); } p.bush(...at(48.7, 3.2 * s), 0.4, 0.6, { m: "planting #6b8f3e", bloom: "planting #e4a7b2" }); k.post(BOX2, ...at(43.9, 3.4 * s), [[0.4, 0.05], [0.56, 0.32], [0.52, 0.62], [0.3, 0.84], [0.05, 0.9]], 14); }
// A narrow band of yellow and red at the foot of the front walls, and a square bed on each side of the terrace.
for (const s of [-1, 1]) { flowers([[20.9, 7.4 * s], [22, 7.2 * s], [22, 14.2 * s], [20.9, 14.4 * s]], (u, v, l) => (floor(abs(v) * 0.8) % 3 ? of(YEL, l) : of(RED, l)), { step: 0.22 }); flowers([[24.4, 3 * s], [28, 3 * s], [28, 7.6 * s], [24.4, 7.6 * s]], (u, v, l) => { const d = min(u - 24.4, 28 - u, abs(v) - 3, 7.6 - abs(v)); return d < 0.5 ? of(YEL, l) : d < 1 ? of(ORA, l) : of(l > 0.8 ? WHI : RED, l); }, { edge: "stone #c9c4ba" }); }
// The bank between the terrace and the court is covered with low plants.
for (const s of [-1, 1]) flowers([[31.2, 4.2 * s], [32.2, 4.2 * s], [32.2, 14 * s], [31.2, 14 * s]], (u, v, l) => (l > 0.86 ? of(PUR, l * 7 % 1) : ["planting #5c7a45", "planting #4e6c3b", "planting #6b8650"][floor(l * 3.4)]), { step: 0.24, high: 0.18 });
// The garden behind the temple: a round bed in a ring of pale box, and a three-cornered bed on each side of it.
{ const c = [7.15, 34.3], R = 2.25; p.area(SOIL, ring(Array.from({ length: 28 }, (_, i) => [c[0] + R * cos((i / 28) * 2 * PI), c[1] + R * sin((i / 28) * 2 * PI)])), 0.05, 2); const o = Array.from({ length: 29 }, (_, i) => [c[0] + (R + 0.12) * cos((i / 28) * 2 * PI), c[1] + (R + 0.12) * sin((i / 28) * 2 * PI)]); hedge(o, { wide: 0.38, high: 0.32, m: YELLOWBOX, m2: "planting #7b8b4d" });
  flowers(Array.from({ length: 24 }, (_, i) => [c[0] + 2 * cos((i / 24) * 2 * PI), c[1] + 2 * sin((i / 24) * 2 * PI)]), (u, v, l) => { const r = hypot(u - c[0], v - c[1]); return r < 0.45 ? null : r < 0.85 ? of(PUR, l) : r < 1.25 ? of(WHI, l) : r < 1.65 ? of(RED, l) : of(YEL, l); }); p.bush(...at(...c), 0.5, 1.05, { m: "planting #3f6431", bloom: "planting #e8c5cc" });
  for (const t of [[[0.2, 31], [4.6, 31], [3.1, 34.1]], [[9.7, 31], [14.2, 31], [11.2, 34.1]]]) { hedge([...t, t[0]], { wide: 0.36, high: 0.3, m: YELLOWBOX, m2: "planting #7b8b4d" }); const m = [0, 1].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3), q = t.map((v) => v.map((w, j) => m[j] + (w - m[j]) * 0.74)); flowers(q, (u, v, l) => (floor((v - 31) / 0.55) % 2 ? of(WHI, l) : of(l > 0.5 ? PUR : RED, l)), { clear: 0.05 }); } }
// Low shrubs along the long walls and at the corners.
for (let u = -19; u < 19.5; u += 1.5) for (const s of [-1, 1]) { if (s > 0 && u > -1.4 && u < 11) continue; const l = roll(u * 3.1 + s); if (l < 0.3) continue; p.bush(...at(u + l * 0.5, (15.65 + l * 0.4) * s), 0.42 + l * 0.25, 0.5 + l * 0.35, { m: ["planting #46653a", "planting #557545", "planting #3c5a36"][floor(l * 3)], bloom: l > 0.82 ? "planting #e9d9ec" : undefined }); }
for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.bush(...at(21.6 + roll(i) * 1.2, (15.1 + i * 0.35) * s), 0.5, 0.75, { m: "planting #3c5a36" });
// Bark around the foot of each clipped maple, as on the photo.
for (const [u, v] of [[27.7, 20.5], [32.7, 20.6], [42.6, 20.2], [27.7, 15.5], [32.7, 15.6], [43, 16.2], [27.5, 28.8], [32.5, 28.9], [27.8, -17], [32.2, -16.9], [42.8, -16.8], [32.2, -21.9], [42.8, -22.2], [62.8, -16.9], [68.3, -16.8], [62.9, -22.1], [68.4, -22.1]]) k.disc(MULCH, ...at(u, v), 0, 0.75, 0.14, 18);
for (const [u, v] of [[37.7, 20.7], [37.7, 15.7], [37.8, -16.3], [37.4, -21.7]]) { const q = at(u, v); k.disc("stone #b9b4aa", ...q, 0.62, 0.8, 0.17, 24); k.disc(MULCH, ...q, 0, 0.63, 0.155, 20); }
// Round shrubs on the lawns.
for (const [u, v, r, h, m] of [[64, -6, 0.9, 1.1, "planting #58783e"], [91.3, -5.6, 0.5, 0.7, "planting #a87a5a"], [107.8, -8.6, 0.6, 0.9, "planting #8fa08a"], [102.4, -14.8, 1.1, 1.5, "planting #a5a83c"], [135.6, -15.8, 1, 1.4, "planting #a5a83c"], [16.3, 39.2, 0.8, 1.1, "planting #3c5a36"], [30, -13.6, 0.8, 1.2, "planting #36522f"], [65.6, -20.3, 0.9, 1.3, "planting #36522f"]]) { p.bush(...at(u, v), r, h, { m }); p.bush(...at(u + r * 0.4, v + r * 0.3), r * 0.7, h * 0.85, { m }); }
for (let i = 0; i < 46; i++) { const u = 101 + roll(i * 2.7) * 34, v = -22.3 + roll(i * 5.3) * 2.3 + (u > 108 && u < 124 ? roll(i) * 1.6 : 0); if (v > -20.8 && (u < 108 || u > 126)) continue; const l = roll(i * 9.1); p.bush(...at(u, v), 0.6 + l * 0.5, 0.7 + l * 0.8, { m: ["planting #56743f", "planting #6b8450", "planting #3f5f36", "planting #7f8f55"][floor(l * 4)], bloom: l > 0.75 ? "planting #efe6ea" : undefined }); }

// ---- Lights of the rooms under the lawn: a pane in a white frame ----
for (const [u, v] of [[-18.7, 22.2], [-7.8, 22.25], [3.2, 22.3], [14.1, 18.2], [-13.9, 18.4]]) { const g = G(u, v), q = (r) => rect(...at(u, v), r * 2, r * 2, turned(0)); k.skin(WHITE, [[q(0.86), g - 0.2], [q(0.86), g + 0.36], [q(0.78), g + 0.4]], { cap: false }); k.skin("glass #dfe9ec", [[q(0.78), g + 0.4], [q(0.04), g + 0.86]]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.bar(WHITE, T(u + a * 0.78, v + b * 0.78, g + 0.41), T(u, v, g + 0.88), 0.05); }
{ const g = G(4.7, 19.2) + 0.1; block("stone #a9adaf", -0.2, 9.7, 14.7, 20.7, g - 0.4, g); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) block("glass #8d9fa9", 0.35 + i * 1.55, 1.6 + i * 1.55, 18 + j * 1.3, 19.1 + j * 1.3, g - 0.1, g + 0.03); }

// ---- The round seat at the end of the long walk ----
{ const c = at(131, -0.6); p.area(PAVE, ring([[125.2, -2.3], [129.4, -2.4], [129.4, 1.7], [125.2, 1.8]]), 0.058, 2); k.disc(PAVE, ...c, 0, 2.95, 0.165, 40); for (const r of [0.9, 1.7, 2.45]) k.disc(JOINT, ...c, r, r + 0.025, 0.175, 40); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; p.band(JOINT, [[c[0] + 0.9 * cos(a), c[1] + 0.9 * sin(a)], [c[0] + 2.9 * cos(a), c[1] + 2.9 * sin(a)]], 0.03, 0.082); }
  const g = ground(...c), arcAt = (r, a) => [c[0] + r * cos((turned(a) * PI) / 180), c[1] + r * sin((turned(a) * PI) / 180)]; for (let i = 0; i < 16; i++) { const [a, b] = [200 + i * 8.5, 200 + (i + 1) * 8.5], q = [arcAt(2.72, a), arcAt(3.02, a), arcAt(3.02, b), arcAt(2.72, b)]; k.prism(GRANITE, ccw(q), g - 0.5, g + 0.5); }
  bench(131, 1.35, -90, 1.9); bench(133.1, 0.1, 190, 1.9); bench(131.3, -2.75, 88, 1.9); }

// ---- The fence along the street: gray steel panels between posts, stepping down with the land on a low footing ----
function fence(points, { high = 1.25, panel = 2.45 } = {}) {
  const l = walked(points.map((q) => at(...q)), panel); for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i].at, l[i + 1].at], g = max(ground(...a), ground(...b)), low = min(ground(...a), ground(...b)), z = g + 0.16, F = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h], n = [(l[i].n[0] * 0.11), (l[i].n[1] * 0.11)];
    k.prism("concrete #b9b7b0", ccw([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]), low - 0.5, z - 0.02); for (const h of [0.08, high]) k.bar(STEEL, F(0.02, z + h), F(0.98, z + h), 0.05, 0.05); for (let j = 1; j < 20; j++) p.rod(STEEL, F(j / 20, z + 0.08), F(j / 20, z + high), 0.03);
    for (const q of [a, b]) k.prism(STEEL, rect(...q, 0.12, 0.09, turned(0)), low, z + high + 0.09); }
}
fence([[-50, -20.8], [-26, -24.9], [0, -25.6], [37.6, -25.6]]); fence([[41.4, -25.6], [50.2, -25.6]]); fence([[56.2, -25.6], [73, -25.2], [92, -24], [102, -23.6], [128, -24], [146.6, -25.2]]);
// Gates: a double one for people and a wide one for cars, both standing open.
for (const [u, v, face, long] of [[37.7, -25.6, 78, 1.7], [41.3, -25.6, 102, 1.7], [50.4, -25.5, 80, 2.7], [56, -25.5, 100, 2.7]]) { const [x, y] = at(u, v), a = (turned(face) * PI) / 180, g = ground(x, y) + 0.12, F = (t, z) => [x + cos(a) * t, y + sin(a) * t, g + z]; k.prism(STEEL, rect(x, y, 0.16, 0.16, turned(0)), g - 0.5, g + 1.6); for (const z of [0.08, 1.4]) k.bar(STEEL, F(0.1, z), F(long, z), 0.05); for (let t = 0.1; t <= long + 0.01; t += 0.125) p.rod(STEEL, F(t, 0.08), F(t, 1.4), 0.03); }
// Two low walls of granite at the entrance, and white posts with a light.
for (const [u, l] of [[43.4, 2.9], [57.2, 1.8]]) { const g = G(u, -24.1); k.prism(GRANITE, rect(...at(u, -24.1), l, 0.35, turned(0)), g - 0.4, g + 1.0); k.prism("stone #dcd7cd", rect(...at(u, -24.1), l + 0.1, 0.45, turned(0)), g + 1.0, g + 1.08); }
const post = (u, v) => { k.post(WHITE, ...at(u, v), [[0.085, 0], [0.085, 0.72]], 12); k.post("lamp #fff0d2", ...at(u, v), [[0.075, 0.72], [0.075, 0.86]], 12, { cap: false }); k.post(WHITE, ...at(u, v), [[0.09, 0.86], [0.09, 0.95], [0.02, 0.97]], 12); };
for (const s of [-1, 1]) for (const [u, v] of [[43.4, 12.8], [30.9, 10.5], [44.3, 5.2], [26.6, 12.2]]) post(u, v * s); for (const [u, v] of [[48.8, -23.6], [71.4, -2.4], [81.2, -9.6], [66.4, -10.4], [-21.4, 25.2], [-3.2, 18.6], [16.2, 20.2], [12.6, 24.6], [23.9, 31], [34.6, 28.9], [-19, 30], [100, 1.9], [122, 1.8], [117.2, -12.6], [120.4, -13.1], [96, -10]]) post(u, v);

// ---- Parking: small paving stones laid in rows, with darker lines between the spaces ----
const NORTH = [[45, 4.7], [50, 4.7], [50, 1.72], [56.1, 1.72], [56.1, 2.2], [61.2, 2.4], [61.3, 20.6], [50, 21.2], [50, 19.3], [45, 19.2]], SOUTH = [[50, -1.75], [56.1, -1.75], [56.1, -2.8], [61.1, -2.9], [61.1, -10], [69.9, -10], [70, -4.2], [77.5, -4.2], [77.5, -9.7], [92.2, -9.5], [92.3, -23], [70, -23], [69.9, -15.4], [61.2, -15.5], [61.1, -24], [56.2, -24], [56.2, -28], [50.3, -28], [50.2, -22.8], [45, -22.8], [45, -5], [50, -5]];
for (const r of [NORTH, SOUTH]) { p.area(COBBLE, ring(r), 0.04, 2); p.curb(ring(r), { m: "stone #c3c1ba", h: 0.05, w: 0.14 }); }
const strip = (u0, v0, u1, v1, w = 0.1, m = LINE, h = 0.052) => p.band(m, [at(u0, v0), at(u1, v1)], w, h);
for (const [r, step] of [[NORTH, 1.15], [SOUTH, 1.15]]) { const us = r.map((q) => q[0]), vs = r.map((q) => q[1]); for (let v = min(...vs) + 0.4; v < max(...vs); v += step) { let from = null; for (let u = min(...us); u <= max(...us) + 0.5; u += 0.5) { const on = within([u, v], r) && within([u - 0.3, v], r); if (on && from === null) from = u; if (!on && from !== null) { if (u - from > 1.5) strip(from, v, u - 0.6, v, 0.035, "dull #a2a29e", 0.047); from = null; } } } }
const SPACES = []; for (let v = 5; v < 19; v += 2.8) SPACES.push([45.1, 50, v, 180]); for (let v = 2.9; v < 19.5; v += 2.75) SPACES.push([56.1, 61.1, v, 0]); for (let v = -22.4; v < -5.5; v += 2.75) SPACES.push([45.1, 50, v, 180]); for (const v of [-9.9, -7.2, -4.5]) if (v < -4) SPACES.push([56.1, 61, v - 0.1, 0]); for (const v of [-23.8, -21, -18.3]) SPACES.push([56.1, 61, v, 0]);
SPACES.forEach(([u0, u1, v, face], i) => { strip(u0, v, u1, v); strip(u0, v + 2.7, u1, v + 2.7); const near = [[47.4, 6], [47.2, 10.9], [47.4, 16.6]].some(([, y]) => face === 180 && v > 0 && abs(v + 1.35 - y) < 1.4); if (near || (v < 0 && roll(i * 7.3 + 2) > 0.55) || (v > 0 && face === 0 && roll(i * 3.9) > 0.8)) p.car(...at((u0 + u1) / 2, v + 1.35), ((turned(face) + (roll(i) > 0.7 ? 180 : 0)) * PI) / 180, i + 3); });
for (let u = 70.6; u < 91.5; u += 2.7) { strip(u, -22.9, u, -18); const i = u * 3.7; if (roll(i) > 0.6 && u < 89) p.car(...at(u + 1.35, -20.4), (turned(roll(i + 1) > 0.5 ? 90 : -90) * PI) / 180, floor(u)); } for (const u of [70.5, 72.8, 75.1, 77.3]) strip(u, -9.7, u, -4.6);
p.save(out);
