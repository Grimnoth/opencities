// The grounds of the Ephraim Utah Temple: the west garden with its scalloped court, lawns, walks, beds, the drives, parking and the fence around the block.
// The outlines of the drives, parking, walks, the round court and the planted strips follow the public domain aerial photo of July 7, 2024 (USDA NAIP), taken before the planting was finished.
// Typical and not recorded: the beds along the walks and around the building, the pattern of the paving, the raised bed in the court, benches, lamps, plants, and which spaces have cars. Each is a plain, everyday shape.
//   https://planetarycomputer.microsoft.com/dataset/naip (ut_m_3911144_nw_12_060_20240707)
// The fence is of concrete posts and metal bars: https://churchofjesuschristtemples.org/ephraim-utah-temple/
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-ephraim-grounds.mjs OUT.glb
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out, place = "us/ephraim-and-manti"] = process.argv.slice(2), { PI, cos, floor, max, min, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it.");
// Spots count from 39.3631, -111.5760, as in the photo. The model's own middle is the temple's.
const E = 49, N = -5.2, k = grounds(place, [39.363053, -111.57543]), T = ([x, y, ...z]) => [x - E, y - N, ...z], R = (l) => l.map(T), box = (x0, x1, y0, y1) => R([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const area = k.area; k.area = (m, r, h, o = {}) => area(m, r, h, { cell: 2.5, ...o });
const LAWN = "lawn #5b6c3b", ASPHALT = "dull #55575a", WALK = "concrete #d5cfc2", PAVE = "concrete #cbbfa6", INLAY = "concrete #b7a684", EDGE = "stone #e6ddc9", CAP = "stone #efe7d5", CURB = "concrete #cfcac0", SOIL = "dull #4c3a2b", BARK = "dull #6b4a33", BLACK = "metal #2b2a28";
const GREEN = ["planting #4f6d38", "planting #3f5e33", "planting #6d7a3e", "planting #7f8a55"], BLOOMS = [["planting #c9344d", "planting #f4c534", "planting #f6f1ea"], ["planting #8c5cba", "planting #d8548c", "planting #f6f1ea"], ["planting #e8862f", "planting #f4c534", "planting #c9344d"]];
/** A box with rounded corners. */
const soft = (x0, x1, y0, y1, r = 3) => R([[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, a]) => Array.from({ length: 6 }, (_, i) => { const t = ((a + i * 18) * PI) / 180; return [x + r * cos(t), y + r * sin(t)]; })));
const ring = (r) => [...r, r[0]], kerb = (r) => k.curb(ring(r), { m: CURB, h: 0.24 });
/** A bed with low plants in drifts of one kind, and a stone edge. */
const drift = (r, { high = 0.45, step = 1.05, edge = CURB, soil = BARK, list = GREEN } = {}) => { k.area(soil, r, 0.13); if (edge) k.curb(ring(r), { m: edge, h: 0.2 }); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); let i = 0; for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 3 + y) - 0.5) * 0.4, y + (roll(y * 5 + x) - 0.5) * 0.4]; if (inside(q, r) && [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].every(([a, b]) => inside([q[0] + a, q[1] + b], r))) k.bush(...q, 0.38 + 0.2 * roll(x * y), high * (0.75 + 0.6 * roll(floor(x / 4) * 7 + floor(y / 4) * 3)), list[floor(roll(floor(x / 4) + floor(y / 4) * 9) * list.length)], { sides: 7, rings: 3 }); } };

// ---- Lawn under everything green, and the drives. Bare earth lies under all of it, so no gap shows. ----
k.area("dull #6d6a4c", box(-88.5, 277, -54, 47.4), 0.04, { cell: 32 });
for (const r of [box(-88.5, 96, -40.8, 28.8), box(-46, 277, 36.4, 47), box(-88.5, 170, -53.4, -48), box(96, 171, -40.8, 6.8), box(176, 277, 23.4, 36.4)]) k.area(LAWN, r, 0.07);
const road = (r, h = 0.12) => k.area(ASPHALT, r, h);
road(R([[-90, 28.6], [-61, 28.6], [-52, 31.5], [-44, 31.5], [-40, 29.2], [165, 29.2], [165, 36.4], [-46, 36.4], [-58, 40.6], [-90, 41]])); road(box(-90, 165, -48, -40.8), 0.121);
road(R([[165, 29.2], [165, 36.4], [170, 34], [173, 29], [173, -44], [170, -48], [165, -48], [165, -40.8], [164.6, 5], [164.6, 28]]), 0.122);
// Around the four small lots beside the garden and the court.
road(R([[-39, 29.4], [-37.8, 22], [-33, 16], [-25.5, 13.4], [-25, 7.6], [-1, 7.6], [-1, 12.6], [8, 13], [13, 20], [20, 29.4]]), 0.123); road(R([[-41, -41], [-38, -33], [-33, -27], [-26, -23.6], [-1, -23.6], [-1, -19.4], [5, -22.6], [11, -29], [13, -36], [18, -41]]), 0.123);
road(R([[86, 29.4], [92, 22], [98, 14], [107, 11], [108, 6.9], [157.6, 6.9], [157.6, 12], [165, 12], [165, 29.4]]), 0.123);
road(box(173, 249, -34.6, 23.4), 0.124); road(R([[241.6, -60], [250, -60], [250, 19], [241.6, 19]]), 0.125);
for (const [x0, x1, y0, y1, r] of [[-32.8, 5.4, 26.6, 29.9, 1.6], [-32.8, -24.2, 20.4, 29.9, 3.5], [-0.8, 5.4, 20.6, 29.9, 3], [-32.8, 5.4, -40.4, -37.2, 1.6], [-32.8, -24.6, -40.4, -31, 3.5], [-1.2, 5.4, -40.4, -31.4, 3], [99.4, 164.6, 26, 29.2, 1.6], [99.4, 106, 19.2, 29.2, 3], [157.8, 164.6, 18.2, 29.2, 3], [173.4, 243, 1.4, 3.8, 1.1], [173.2, 178.6, -4.2, 10.8, 2.4], [236.8, 243, -4.4, 9.8, 2.4], [173.4, 243, -20.8, -18.4, 1.1], [173.2, 178.6, -26.4, -11.4, 2.4], [236.8, 243, -26.6, -12.6, 2.4]]) { const s = soft(x0, x1, y0, y1, r); k.area(BARK, s, 0.2); kerb(s); }
// Low shrubs along the islands.
for (const [x0, x1, y] of [[-21, -3, 28.2], [-21, -3, -38.8], [109, 156, 27.7], [181, 235, 2.6], [181, 235, -19.6]]) for (let x = x0; x <= x1; x += 1.35) k.bush(...T([x + 0.4 * roll(x), y + 0.5 * (roll(x * 3) - 0.5)]), 0.4 + 0.2 * roll(x * 5), 0.45 + 0.35 * roll(x * 7), GREEN[floor(roll(x * 2) * 4)], { sides: 6, rings: 2 });
const lot = (a, b, off, seed, full = 0.4) => k.bays(R([a, b]), off, { seed, full, h: 0.17, stops: false });
lot([-24, 26.4], [-1, 26.4], -0.05, 3); lot([-25, 7.8], [-1, 7.8], 0.05, 5); lot([-24.4, -37], [-1.4, -37], 0.05, 7); lot([-24, -18.6], [-1.6, -18.6], -0.05, 9, 0.3); lot([106.2, 25.8], [157.6, 25.8], -0.05, 11); lot([108, 7], [157.4, 7], 0.05, 13);
lot([178.8, 23.2], [240, 23.2], -0.05, 15, 0.3); lot([178.8, 4], [236.6, 4], 0.05, 17, 0.3); lot([178.8, 1.2], [236.6, 1.2], -0.05, 19, 0.25); lot([178.8, -18.2], [236.6, -18.2], 0.05, 21, 0.25); lot([178.8, -21], [236.6, -21], -0.05, 23, 0.2); lot([256, 9.8], [256, -9.8], -0.05, 25, 0.3);
road(box(249.8, 256, -10, 10), 0.124);

// ---- Walks: along the street, the two long ones to the doors, and the curved ones that meet them ----
const walk = (l, w, o = {}) => k.walk(R(l), w, { m: WALK, h: 0.16, every: 2.6, joint: "concrete #bdb6a7", ...o });
walk([[-87.4, 23], [-87.4, -33]], 2.2); walk([[-64.6, 6.2], [-1, 6.2]], 2.5); walk([[-64.6, -16.4], [-1, -16.4]], 2.5, { h: 0.161 });
for (const s of [1, -1]) { const y = (v) => -5 + (v + 5) * s; walk(smooth([[-86.4, y(22.6)], [-80, y(22.2)], [-74, y(19.6)], [-68, y(14.6)], [-65, y(9.6)], [-64, y(6.4)]], 1.4), 2, { h: 0.163, every: 0 }); walk([[-64, y(6.2)], [-64, y(2)]], 2, { h: 0.164, every: 0 }); walk([[-55.6, y(6.2)], [-55.6, y(1.8)]], 1.8, { h: 0.164, every: 0 }); walk([[-39.4, y(6.2)], [-39.4, y(3.4)]], 2, { h: 0.164, every: 0 }); walk([[-11.8, y(6.2)], [-11.8, y(2.4)]], 2, { h: 0.164, every: 0 }); }
walk([[107, 5.2], [164, 5.2]], 2.4); walk([[162.6, 4], [162.6, -39]], 2.6, { h: 0.162 }); walk([[107, -17.4], [161.4, -17.4]], 2.2, { h: 0.161 });

// ---- The scalloped court in the west garden ----
const C = [-59.4, -5], lobes = (r, e) => Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * TAU, q = max(Math.abs(cos(a)), Math.abs(sin(a))), v = r * (0.8 + 0.2 / q ** 1.5) + e * Math.abs(cos(a * 4)) ** 0.6; return T([C[0] + v * cos(a), C[1] + v * sin(a) * 0.98]); });
{ const o = lobes(8.6, 1.5), g = k.ground(...T(C)); k.area(PAVE, o, 0.17); k.curb(ring(o), { m: EDGE, h: 0.26, thick: 0.3 });
  k.area(INLAY, lobes(7.6, 1.3), 0.175); k.area(PAVE, lobes(7.1, 1.2), 0.18); k.area(WALK, box(C[0] - 5.2, C[0] + 5.2, C[1] - 4.6, C[1] + 4.6), 0.19);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, p = (r, d) => T([C[0] + r * cos(a) - d * sin(a), C[1] + r * sin(a) + d * cos(a)]); k.area(INLAY, [p(5.4, -0.09), p(7.5, -0.09), p(7.5, 0.09), p(5.4, 0.09)], 0.185); }
  // A round raised bed in the middle.
  const [x, y] = T(C); k.post(EDGE, x, y, [[3.55, -0.2], [3.55, 0.5], [3.75, 0.56], [3.75, 0.68], [3.2, 0.68]], 48, { cap: false }); k.disc(SOIL, x, y, 0, 3.2, 0.6, 40);
  for (const [r, n, m, h] of [[2.9, 34, BLOOMS[0][0], 0.34], [2.45, 30, BLOOMS[0][1], 0.38], [2, 24, BLOOMS[1][0], 0.45], [1.5, 17, BLOOMS[0][2], 0.5], [0.95, 9, GREEN[0], 0.75], [0.3, 3, GREEN[1], 1.1]]) for (let i = 0; i < n; i++) { const a = ((i + roll(r * 9)) / n) * TAU; k.bush(x + r * cos(a), y + r * sin(a), r > 1 ? 0.27 : 0.42, h, m, { z: g + 0.6, sides: 7, rings: 3 }); }
  for (const [a, t] of [[45, 225], [135, 315], [225, 45], [315, 135]]) { const c = (a * PI) / 180; k.bench(...T([C[0] + 8 * cos(c), C[1] + 7.8 * sin(c)]), t + 90, { wood: "paint #7a6149", iron: BLACK }); }
  // Curved beds follow the scallops on both sides.
  for (const s of [1, -1]) for (const [a0, a1, set] of [[22, 58, 0], [66, 88, 1], [98, 122, 2], [128, 160, 0]]) { const arc = (r) => Array.from({ length: 9 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 8) * PI * s) / 180; return [C[0] + r * cos(a), C[1] + r * sin(a) * 0.94]; }), r = R([...arc(11.4), ...arc(13.2).reverse()]); if (r.every(([p, q]) => { const y = q + N; return Math.abs(y + 5) < 9.4 || p + E < -66; })) k.flowers(r, { colors: BLOOMS[set], step: 0.5, band: 0.6, edge: EDGE }); } }

// ---- The planted strip along the street, and beds along the walks ----
drift(box(-85.6, -80.4, -31, 21), { high: 0.75, step: 1.25 }); for (let y = -29; y < 20; y += 6.2) k.flowers(box(-85.4, -84.4, y, y + 4.6), { colors: BLOOMS[floor(roll(y) * 3)], step: 0.45, band: 0.5, edge: null });
for (const s of [1, -1]) { const y = (v) => -5 + (v + 5) * s; for (const [x0, x1, set] of [[-52, -42, 0], [-36.6, -26, 1], [-25, -14, 2]]) k.flowers(box(x0, x1, ...[y(4.6), y(3.2)].sort((a, b) => a - b)), { colors: BLOOMS[set], step: 0.48, band: 0.45, edge: EDGE }); k.leafy(R([[-50, y(8.2)], [-27, y(8.2)]]), { wide: 0.8, high: 0.7, m: GREEN[1] }); }

// ---- The court before the west doors and the beds around the temple ----
k.area(PAVE, box(-1.4, 17.9, -15.1, 4.9), 0.17); for (let x = 0.6; x < 17; x += 3.2) k.area(INLAY, box(x, x + 0.22, -15, 4.8), 0.175); for (const y of [-11.8, -8.4, -5, -1.6, 1.8]) k.area(INLAY, box(-1.3, 17.8, y - 0.11, y + 0.11), 0.177);
walk([[-9.4, 6.2], [-1, 5]], 2.4, { h: 0.165, every: 0 }); walk([[-9.4, -16.4], [-1, -15.2]], 2.4, { h: 0.165, every: 0 });
for (const [x, y] of [[2.2, 2.4], [2.2, -12.4], [13.6, 3], [13.6, -13]]) { const [a, b] = T([x, y]), g = k.ground(a, b); k.prism(EDGE, rect(a, b, 2.4, 2.4), g - 0.2, g + 0.62); k.prism(CAP, rect(a, b, 2.6, 2.6), g + 0.62, g + 0.74, { base: true }); k.flat(SOIL, rect(a, b, 2.1, 2.1), g + 0.76); for (let u = -0.8; u <= 0.81; u += 0.4) for (let v = -0.8; v <= 0.81; v += 0.4) k.bush(a + u, b + v, 0.25, 0.32, BLOOMS[x < 5 ? 0 : 1][floor(roll(u * 7 + v * 3 + x) * 3)], { z: g + 0.74, sides: 6, rings: 2 }); k.cone(a, b, 0.42, 1.9, "planting #35563a", { z: g + 0.74 }); }
for (const s of [1, -1]) { const y = (v) => -5.2 + (v + 5.2) * s, b = (x0, x1, a, c) => box(x0, x1, ...[y(a), y(c)].sort((p, q) => p - q));
  drift(b(27, 71.6, 11.2, 14), { high: 0.8 }); k.flowers(b(27, 71.6, 14.1, 15.3), { colors: BLOOMS[s > 0 ? 0 : 2], step: 0.48, band: 0.42, edge: EDGE }); for (let x = 29; x < 71; x += 4.2) k.cone(...T([x, y(12.2)]), 0.55, 2.7, "planting #35563a");
  drift(b(22.8, 26.8, 7.6, 13), { high: 0.7 }); drift(b(72, 77, 7.6, 13), { high: 0.7 }); drift(b(18.6, 22.4, 1.6, 7), { high: 0.6 });
  walk([[18, y(5.6)], [19, y(9)], [21.4, y(14.6)], [26, y(17.2)], [73, y(17.2)], [79.6, y(14)], [82.6, y(8)], [83, y(-5.2)]], 1.9, { h: 0.166, every: 2.6 }); k.leafy(R([[30, y(19.6)], [70, y(19.6)]]), { wide: 0.7, high: 0.6, m: GREEN[1] }); }
walk([[83, -5.2], [107, -5.2]], 2.6, { h: 0.168 }); walk([[107, 5.2], [107, -17.4]], 2.4, { h: 0.169 });

// ---- The east garden: a lawn in a frame of walks and beds ----
for (const [x0, x1, y0, y1, set] of [[110, 158, 2, 3.4, 0], [110, 158, -15.4, -14, 1], [109.4, 110.8, -12.6, 0.4, 2], [157.4, 158.8, -12.6, 0.4, 2]]) k.flowers(box(x0, x1, y0, y1), { colors: BLOOMS[set], step: 0.52, band: 0.45, edge: EDGE });
{ const [x, y] = [134, -6]; k.area(PAVE, R(gon(x, y, 5.2, 32)), 0.15); k.area(INLAY, R(gon(x, y, 3.9, 32)), 0.155); k.area(PAVE, R(gon(x, y, 3.6, 32)), 0.16); walk([[108, y], [129, y]], 1.8, { h: 0.145 }); walk([[139, y], [161.4, y]], 1.8, { h: 0.145 }); k.flowers(R(gon(x, y, 1.9, 24)), { colors: BLOOMS[2], step: 0.45, band: 0.5, edge: EDGE }); for (const t of [45, 135, 225, 315]) k.bench(...T([x + 4.4 * cos((t * PI) / 180), y + 4.4 * sin((t * PI) / 180)]), t + 90, { wood: "paint #7a6149", iron: BLACK }); }
drift(box(110, 158, -38.6, -20.4), { high: 0.5, step: 1.9, list: ["planting #7f8a55", "planting #8d8a58", "planting #6d7a3e", "planting #a08f62"] });

// ---- Lamps and lights ----
for (const [x, y] of [[-70, 13], [-70, -23], [-47, 8], [-47, -18.2], [-30, 8.2], [-30, -18.2], [-13, 8.6], [-13, -18.8], [20, 17], [20, -27.4], [48, 15.6], [48, -26], [80, 12], [80, -22], [96, -3], [120, 3.7], [148, 3.7], [120, -19], [148, -19]]) k.lamp(...T([x, y]), { tall: 3.4, iron: BLACK });
for (const [x, y, t] of [[-29, 24, 0], [2.4, 25, 0], [-29, -35.6, 0], [2.4, -36, 0], [102.6, 24, 0], [161.4, 24, 0], [175.8, 3, 90], [240, 3, 90], [175.8, -19, 90], [240, -19, 90], [208, 2.6, 90], [208, -19.6, 90]]) k.mast(...T([x, y]), t, { tall: 6.2, heads: 2, m: BLACK });
for (let x = -60; x < -4; x += 7) for (const y of [4.7, -14.9]) k.bollard(...T([x, y]), { m: BLACK });

// ---- The fence around the block: plain posts and straight bars ----
for (const line of [[[-79.4, 20.4], [-79.4, -30.4]], [[-86, 47.4], [277, 47.4]], [[277, 47.4], [277, -46]], [[-86, -54], [160, -54]]]) k.along(R(line), 5, (a, b) => { const g = (p, h) => [...p, k.ground(...p) + h]; k.prism(EDGE, rect(...a, 0.42, 0.42), k.ground(...a) - 0.3, k.ground(...a) + 1.75); k.prism(CAP, rect(...a, 0.54, 0.54), k.ground(...a) + 1.75, k.ground(...a) + 1.86, { base: true }); for (const h of [0.25, 1.5]) k.bar(BLACK, g(a, h), g(b, h), 0.045); const n = 22; for (let i = 1; i < n; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; k.bar(BLACK, g(p, 0.25), g(p, 1.5), 0.02); } });
k.save(out);
