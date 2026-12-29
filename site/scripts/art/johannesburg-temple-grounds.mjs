// The grounds of the Johannesburg South Africa Temple: quartzite walls with iron railings, stone arches at the gates, walks, terraces, lawns, flower beds with aloes and agapanthus, hedges, the name sign, lamps and benches.
// The plot, gate and paved way in are OpenStreetMap's. The quartzite walls and entrance arches are described by MormonWiki, and the wrought iron, jacarandas and native plants by the Church News almanac. Where each bed, lamp and bench stands is typical, not recorded.
//   node --experimental-strip-types site/scripts/art/johannesburg-temple-grounds.mjs OUT.glb
import { AXIS, L, SPOT, terrace } from "./johannesburg.mjs";
import { gon, inside, roll, smooth } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { atan2, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/johannesburg-temple-grounds.mjs OUT.glb");
const k = grounds("za/johannesburg", SPOT, { land: terrace }), g = k.ground;
const LAWN = "lawn #5c7639", LAWN2 = "lawn #647e3f", WALK = "stone #c9b698", JOINT = "stone #ab987b", BRICKS = "brick #a9765a", CURB = "stone #b7a68c", ROCK = "ashlar #a58d70", CAP = "stone #cbb898", IRON = "metal #202426", SOIL = "dull #6b4030", LETTER = "paint #3d352c", BUFF = "brick #b89a78";
const uv = (list) => list.map(([u, v]) => L(u, v)), line = (a, b, step = 2) => { const n = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
const turnOf = (a, b) => (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, near = (p, q, r) => hypot(p[0] - q[0], p[1] - q[1]) < r;

// ---- The plot, with its wall set just inside the line on the map ----
const PLOT = [[39.2, -29], [9.5, 61.8], [-31.8, 22.6], [-32.9, 15.6], [-9, -46.8]], EDGE = k.inset(PLOT, 0.8), GATES = [[31.9, -31.4, 3.4]];
// The paved way in from the street, on the map's own line.
const DRIVE = smooth([[20.4, -26.4], [24.3, -26.1], [28.8, -27.4], [30.8, -29], [32.6, -33.6]], 1.2);
k.area((x, y) => (floor((x * 0.36 + y * 0.93) / 2.6) % 2 ? LAWN : LAWN2), EDGE, 0.05);
k.walk(DRIVE, 3.4, { m: BRICKS, h: 0.15, every: 0, edge: CURB });

// ---- Walks: a ring round the temple, a terrace before each end, and the ways to the gates ----
const ring = uv([[-19, -14.6], [25.5, -14.6], [29.6, -9], [29.4, 1.5], [24.8, 8.4], [20.4, 14], [-26.5, 14.2], [-29, 9], [-28.6, 1], [-26.4, -6]]);
k.walk(ring.flatMap((p, i) => line(p, ring[(i + 1) % ring.length], 3).slice(0, -1)), 2.2, { m: WALK, h: 0.16, joint: JOINT, closed: true });
const FRONT = gon(...L(27, -4), 5.4, 28), REAR = gon(...L(-26.6, 5), 3.6, 24);
for (const [r, m, h] of [[FRONT, BRICKS, 0.18], [REAR, BRICKS, 0.18]]) k.area(m, r, h);
k.area(WALK, uv([[-7, -20.5], [7, -20.5], [7, -13.4], [-7, -13.4]]), 0.18); // before the south doors
k.walk(smooth([L(3, -20.5), [9, -25.4], [14.5, -26.6], [20.4, -26.4]], 1.5), 3, { m: WALK, h: 0.17, joint: JOINT, edge: CURB });
k.walk(smooth([L(28.5, -8), L(30.5, -14), [29.6, -26.4]], 1.5), 2.6, { m: WALK, h: 0.17, joint: JOINT, edge: CURB });
// The garden to the north: a path that winds round an oval lawn to a round seat of stone.
const OVAL = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, q = [8.5 * cos(a), 12.5 * sin(a)], t = 0.33; return [4 + q[0] * cos(t) - q[1] * sin(t), 33.5 + q[0] * sin(t) + q[1] * cos(t)]; });
k.walk(OVAL, 2, { m: WALK, h: 0.16, joint: JOINT, edge: CURB, closed: true });
k.walk(line(L(-4, 14.4), OVAL[29], 2), 2.2, { m: WALK, h: 0.17, joint: JOINT, edge: CURB }); k.walk(line(OVAL[10], [7.6, 51.5], 2), 1.8, { m: WALK, h: 0.17, joint: JOINT, edge: CURB });
k.area(BRICKS, gon(7.6, 52.2, 2.6, 20), 0.19);

// ---- Walls, railings and the arches of rough stone ----
const skip = (x, y) => GATES.some(([a, b, r]) => near([x, y], [a, b], r));
k.fence(EDGE.flatMap((p, i) => line(p, EDGE[(i + 1) % EDGE.length], 1.6).slice(0, -1)), { high: 2.3, wall: 0.95, iron: IRON, stone: ROCK, every: 5.2, bars: 0.2, postWide: 0.62, postHigh: 2.5, skip, closed: true });
// Where the bank reaches the edge of the plot, the wall holds it.
for (let i = 1; i < 4; i++) k.hold(line(EDGE[i], EDGE[(i + 1) % 5], 2), (x, y) => g(x, y) + 0.12, { m: ROCK, cap: CAP, joint: "stone #8f7a62", thick: 0.5, every: 4, deep: 0.8, foot: (x, y) => k.bare(x, y) });
/** A gateway: two stout piers and a round arch of quartzite over them, with iron gates folded back. */
function arch(x, y, turn, half, spring, pier = 0.9) {
  const a = (turn * PI) / 180, d = [cos(a), sin(a)], n = [-d[1], d[0]], z0 = g(x, y), p = (u, o, z) => [x + d[0] * u + n[0] * o, y + d[1] * u + n[1] * o, z0 + z], T = pier / 2, N = 16;
  for (const s of [-1, 1]) { const c = s * (half + pier / 2), at = p(c, 0, 0); k.slab(ROCK, at[0], at[1], pier, pier, -1.2, spring, turn); k.slab(CAP, at[0], at[1], pier + 0.18, pier + 0.18, spring - 0.16, spring, turn); }
  const R0 = half, R1 = half + 0.72, q = (r, i, o) => { const t = PI - (i / N) * PI; return p(r * cos(t), o, spring + r * 0.62 * sin(t)); };
  for (let i = 0; i < N; i++) { k.quad(ROCK, q(R0, i, -T * 0.8), q(R0, i + 1, -T * 0.8), q(R1, i + 1, -T * 0.8), q(R1, i, -T * 0.8)); k.quad(ROCK, q(R0, i + 1, T * 0.8), q(R0, i, T * 0.8), q(R1, i, T * 0.8), q(R1, i + 1, T * 0.8)); k.quad(CAP, q(R1, i, -T), q(R1, i + 1, -T), q(R1, i + 1, T), q(R1, i, T)); k.quad(ROCK, q(R0, i, T * 0.8), q(R0, i + 1, T * 0.8), q(R0, i + 1, -T * 0.8), q(R0, i, -T * 0.8)); }
  for (const s of [-1, 1]) for (let i = 0; i <= 7; i++) { const o = (i / 7) * half * 0.9, b = p(s * half * 0.98, o, 0.1), e = p(s * half * 0.98, o, 1.9 + 0.25 * sin((i / 7) * PI)); k.bar(IRON, b, e, 0.035); if (i < 7) for (const z of [0.25, 1.75]) k.bar(IRON, p(s * half * 0.98, o, z), p(s * half * 0.98, o + half * 0.13, z), 0.05); }
}
arch(31.9, -31.4, turnOf([39.2, -29], [-9, -46.8]) + 180, 1.9, 2.5);

// ---- The name sign, in the front wall and facing the street ----
{
  const a = [39.2, -29], b = [-9, -46.8], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l], n = [d[1], -d[0]], m = [b[0] + d[0] * 26 - n[0] * 0.7, b[1] + d[1] * 26 - n[1] * 0.7], turn = turnOf(b, a), base = g(...m);
  k.slab(ROCK, ...m, 8.4, 0.9, -1, 2.35, turn); k.slab(CAP, ...m, 8.7, 1.1, 2.35, 2.55, turn); k.slab(CAP, m[0] + n[0] * 0.44, m[1] + n[1] * 0.44, 7.4, 0.12, 0.75, 2.15, turn);
  const rows = [["JOHANNESBURG SOUTH AFRICA TEMPLE", 0.24, 1.72], ["THE CHURCH OF", 0.12, 1.42], ["JESUS CHRIST", 0.24, 1.1], ["OF LATTER-DAY SAINTS", 0.12, 0.88]];
  // Each letter four times, 11 mm apart, so its thin strokes stay when the model is made smaller.
  for (const [t, h, z] of rows) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) text(k, LETTER, t, h, (u, w) => { const q = u + i * 0.011, o = 0.515 + 0.004 * (i + 2 * j); return [m[0] + d[0] * q + n[0] * o, m[1] + d[1] * q + n[1] * o, base + z + w + j * 0.011]; });
  k.sign = { m, n, d };
}

// ---- Planting ----
const AGA = ["planting #5f78c4", "planting #7f93d6", "planting #eef0f6"], WARM = ["planting #d9482f", "planting #f0a12c", "planting #f6d24a"], ROSE = ["planting #c5304c", "planting #f4ece2", "planting #e47a94"], GREENS = ["planting #47703a", "planting #56803f", "planting #3d6236"];
/** Agapanthus: a tuft of strap leaves with round heads of blue over it. */
function agapanthus(x, y, c) { const z = g(x, y); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + roll(x + i), r = 0.42, f = [cos(a), sin(a)], p = (t, w, h) => [x + f[0] * r * t - f[1] * w, y + f[1] * r * t + f[0] * w, z + h]; for (const t of [[p(0, -0.05, 0.1), p(0, 0.05, 0.1), p(0.65, 0, 0.42)], [p(0.65, -0.03, 0.4), p(0.65, 0.03, 0.4), p(1, 0, 0.24)]]) { k.tri(GREENS[1], ...t); k.tri(GREENS[1], t[1], t[0], t[2]); } } for (let j = 0; j < 2; j++) { const a = roll(x * 3 + j) * TAU, q = [x + 0.14 * cos(a), y + 0.14 * sin(a)], h = 0.72 + 0.2 * roll(y + j); k.bar(GREENS[0], [...q, z + 0.2], [...q, z + h], 0.025); k.skin(c, [[gon(...q, 0.03, 6), z + h - 0.03], [gon(...q, 0.12, 6), z + h + 0.05], [gon(...q, 0.09, 6), z + h + 0.14], [gon(...q, 0.01, 6), z + h + 0.17]]); } }
/** An aloe: thick gray leaves in a rosette, and orange torches in winter. */
function aloe(x, y, s = 1) { const z = g(x, y); for (let i = 0; i < 14; i++) { const a = i * 2.399, t = i / 14, r = (0.75 - 0.35 * t) * s, h = (0.25 + 0.6 * t) * s, f = [cos(a), sin(a)], p = (q, w, up) => [x + f[0] * r * q - f[1] * w, y + f[1] * r * q + f[0] * w, z + up]; const A = p(0.05, -0.09 * s, 0.12), B = p(0.05, 0.09 * s, 0.12), C = p(0.6, 0.06 * s, h * 0.7), D = p(0.6, -0.06 * s, h * 0.7), E = p(1, 0, h); for (const [q, r2, v] of [[A, B, C], [A, C, D], [D, C, E]]) { k.tri("planting #7f9a86", q, r2, v); k.tri("planting #6f8b78", r2, q, v); } } for (let j = 0; j < 3; j++) { const a = j * 2.1 + x, q = [x + 0.2 * s * cos(a), y + 0.2 * s * sin(a)], h = (1.15 + 0.2 * roll(x + j)) * s; k.bar("planting #8a6a4a", [...q, z + 0.4], [...q, z + h], 0.03); k.skin("planting #e2572b", [[gon(...q, 0.035, 6), z + h - 0.02], [gon(...q, 0.075, 6), z + h + 0.08], [gon(...q, 0.05, 6), z + h + 0.34], [gon(...q, 0.006, 6), z + h + 0.46]]); } }
const field = (r, step, f) => { const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); let i = 0; for (let x = min(...xs) + step / 2; x < max(...xs); x += step, i++) for (let y = min(...ys) + (i % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * step * 0.35, y + (roll(y * 5 + x) - 0.5) * step * 0.35]; if (inside(q, r)) f(...q); } };
const bedOf = (r, f, step) => { k.area(SOIL, r, 0.13); k.curb([...r, r[0]], { m: CURB, h: 0.24, thick: 0.16 }); field(k.inset(r, 0.3), step, f); };
// Along the long walls: agapanthus and roses between clipped domes.
for (const s of [-1, 1]) for (const [a, b] of s < 0 ? [[-17, -6.2], [6.2, 17]] : [[-17, -5.8], [-2.2, 17]]) {
  const r = uv(s < 0 ? [[a, -13.2], [b, -13.2], [b, -11.4], [a, -11.4]] : [[a, 11.4], [b, 11.4], [b, 13], [a, 13]]); bedOf(r, (x, y) => agapanthus(x, y, AGA[floor(roll(x * 3 + y) * 3)]), 0.7); for (let u = a + 1; u < b; u += 3.4) k.bush(...L(u, s * 12.2), 0.55, 0.9, GREENS[floor(roll(u) * 3)]);
}
// Round the front tower, flowers in rings, and beds in the south lawn beside the walk.
for (const [t0, t1] of [[-1.15, -0.28], [0.28, 1.15]]) { const C = L(27, -4), A = (AXIS * PI) / 180, r = [...Array.from({ length: 9 }, (_, i) => { const a = A + t0 + ((t1 - t0) * i) / 8; return [C[0] + 5.2 * cos(a), C[1] + 5.2 * sin(a)]; }), ...Array.from({ length: 9 }, (_, i) => { const a = A + t1 - ((t1 - t0) * i) / 8; return [C[0] + 3.6 * cos(a), C[1] + 3.6 * sin(a)]; })]; if (r.every((p) => inside(p, k.inset(EDGE, 0.4)))) k.flowers(r, { colors: WARM, leaves: GREENS[0], step: 0.42, band: 0.6, edge: CURB, soil: SOIL }); }
for (const [r, c] of [[uv([[-20, -23], [-8.5, -23], [-8.5, -20], [-20, -20]]), ROSE], [uv([[8.5, -23], [19, -23], [19, -20], [8.5, -20]]), ROSE], [uv([[-25, -19.8], [-21, -19.8], [-21, -17], [-25, -17]]), WARM], [uv([[20.5, -20.4], [25.5, -20.4], [25.5, -17.4], [20.5, -17.4]]), WARM]]) if (r.every((p) => inside(p, EDGE) && DRIVE.every((q) => !near(p, q, 2.8)))) k.flowers(r, { colors: c, leaves: GREENS[0], step: 0.45, band: 0.7, edge: CURB, soil: SOIL });
k.flowers(OVAL.map(([x, y]) => [4 + (x - 4) * 0.34, 33.5 + (y - 33.5) * 0.34]), { colors: [...ROSE, AGA[0]], leaves: GREENS[0], step: 0.45, band: 0.75, edge: CURB, soil: SOIL });
// Aloes and rocks on the dry side, along the west wall and in the northern point.
for (const r of [[[-30.6, 21.8], [-24, 28], [-20.5, 24.6], [-27.2, 17.2]], [[-14.8, 36.6], [-6.5, 44.6], [-4.6, 41.8], [-12.6, 34]], [[9.2, 57.6], [4, 53], [5.4, 51.4], [10.4, 54.2]]]) bedOf(r, (x, y) => (roll(x * 9 + y) < 0.2 ? k.bush(x, y, 0.55, 0.5, ["paint #a58d70", "paint #8f7a62"][floor(roll(x) * 2)], { sides: 6, rings: 2 }) : aloe(x, y, 0.75 + 0.5 * roll(x + y))), 1.7);
// Clipped hedges inside the wall, open at the gates and the sign.
const HEDGE = k.inset(EDGE, 1.35); for (let i = 0; i < HEDGE.length; i++) { let run = []; const done = () => { if (run.length > 2) k.leafy(run, { wide: 0.85, high: 1.05, m: GREENS[2] }); run = []; }; for (const p of line(HEDGE[i], HEDGE[(i + 1) % HEDGE.length], 1.2)) (GATES.some(([a, b, r]) => near(p, [a, b], r + 1.4)) || DRIVE.some((q) => near(p, q, 3.1)) ? done() : run.push(p)); done(); }

// ---- Lamps, benches and small lights ----
for (const [u, v] of [[-17.5, -16.6], [-12, -16.6], [12, -16.6], [24, -16.6], [-24, 16.4], [-10, 16.4], [8, 16.4], [18.6, 16.2]]) k.lamp(...L(u, v), { tall: 3.2, iron: IRON });
for (const i of [3, 13, 23, 33]) { const [x, y] = OVAL[i]; k.lamp(4 + (x - 4) * 1.17, 33.5 + (y - 33.5) * 1.12, { tall: 3, iron: IRON }); }
for (const i of [0, 8, 18, 26, 36]) { const [x, y] = OVAL[i], p = [4 + (x - 4) * 1.19, 33.5 + (y - 33.5) * 1.13]; k.bench(...p, turnOf([4, 33.5], p) - 90, { wood: "paint #6d4c34", iron: IRON }); }
k.bench(7.9, 54.1, 0, { wood: "paint #6d4c34", iron: IRON }); k.bench(...L(31.4, -4), AXIS - 90, { wood: "paint #6d4c34", iron: IRON });
for (let i = 4; i < DRIVE.length - 4; i += 6) { const [a, b] = [DRIVE[i], DRIVE[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), p = [a[0] - ((b[1] - a[1]) / l) * 3, a[1] + ((b[0] - a[0]) / l) * 3]; if (inside(p, EDGE)) k.bollard(...p, { m: IRON }); }
// Pots of flowers at the doors and on the front terrace.
for (const [u, v] of [[-6, -19.6], [6, -19.6], [-6, -15.4], [6, -15.4], [22.8, -8.4]]) { const p = L(u, v); k.post(BUFF, ...p, [[0.42, 0.1], [0.55, 0.62], [0.62, 0.66], [0.62, 0.76], [0.5, 0.76], [0.5, 0.68]], 12); k.bush(...p, 0.52, 0.55, ROSE[floor(roll(u + v) * 3)], { z: g(...p) + 0.6, sides: 8, rings: 3 }); }
k.save(out);
