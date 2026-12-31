// The grounds of the Buenos Aires Argentina Temple in Ciudad Evita: the paved court with its round pool and four hedged beds, the walks around the temple, the garden rooms, planting along the walls, lawns, the half-round terrace at the front,
// the ring of benches at the south point, three parking lots, and a plain low wall with square posts along the street.
// Walks, pools, beds, parking and gates have their outlines from OpenStreetMap. The garden rooms and the paving follow the aerial photo of 2013 by the Instituto Geográfico Nacional.
// The low hedges, purple-leaved shrubs, the wall and its posts follow two photos on Wikimedia Commons: "Ciudad Evita desde Ricchieri" by Yaninaamira (CC BY-SA 3.0) and "Iglesia De Los Mormones (231790269)" by Rodrigo.Argenton (CC BY 3.0).
// Which plant stands where in a bed, the benches, the lights and which parking spaces are taken are typical, not recorded. Palms, trees and the purple-leaved shrubs are the map's own.
//   node --experimental-strip-types site/scripts/art/ciudad-evita-temple-grounds.mjs OUT.glb
import { gon, rect, roll, smooth } from "./temple-kit.mjs";
import { beside, reachTo, site, walked, within } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/ciudad-evita-temple-grounds.mjs OUT.glb");
const SPOT = [-34.72908, -58.5185];
const p = site({ place: "ar/ciudad-evita", at: SPOT, from: SPOT, land: (g) => g + 0.14 }), { k, ground } = p;
const PAVE = "concrete #d0ccc2", SEAM = "concrete #b5b0a5", SLAB = "concrete #c4bfb4", EDGE = "concrete #e2dfd7", LOT = "concrete #b9b5ab", WHITE = "paint #efeeea", CAP = "paint #f6f5f1", IRON = "metal #8b9094", DARK = "metal #3a3f42", WATER = "metal #7fa9b8", SOIL = "dull #5e4838", BARK = "dull #6d5342", WOOD = "paint #7a5b42";
const TURF = ["lawn #5b8041", "lawn #5f8545"], BOX = ["planting #37552f", "planting #3f5f34", "planting #456638", "planting #34502c"], COVER = ["planting #4d7040", "planting #567a45", "planting #476a3b"], PLUM = ["planting #5a2f38", "planting #67363f", "planting #4e2a33"], PALE = ["planting #7f9a5c", "planting #8aa264"];
const ccw = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r), pick = (list, v) => list[floor(v * 0.999 * list.length)], box = (r) => [min(...r.map((q) => q[0])), max(...r.map((q) => q[0])), min(...r.map((q) => q[1])), max(...r.map((q) => q[1]))];

// ---- What OpenStreetMap has ----
const TEMPLE = [[42.1, -36.2], [43.8, -22.7], [17.9, -0.2], [16.1, -2.3], [6.2, 6.3], [5.5, 15.7], [4.3, 32.7], [4.2, 34.8], [-4, 41.7], [-10.8, 33.7], [-9.3, 13.9], [-12.6, 10.5], [-16.6, 6.2], [-36.3, 4.6], [-43.2, -3.6], [-35.1, -10.3], [-33, -10.2], [-15.5, -8.7], [-6.2, -7.9], [3.9, -16.6], [2.1, -18.6], [28.1, -40.9]];
const LOOP = [[-74, 4.9], [-74.2, 10.3], [-74.3, 12.5], [-49.2, 41.5], [-23.3, 71.3], [-17.4, 71.2], [1, 55.5], [26.4, 33.8], [43.6, 19.1], [48.7, 15.5], [55, 13.1], [61.8, 12.8], [67.2, 12.9], [71, 12.4], [74.1, 10.5], [76, 8.3], [81.8, -8.6], [82.4, -12.2], [82.2, -16], [81.5, -18.9], [54.4, -98.3], [47.3, -100.4], [39.9, -94], [-55.6, -11.1]];
const COURT = [[-38.6, 32.5], [-36.8, 10.9], [-15.2, 12.7], [-17, 34.3]], POOL = [-26.9, 22.55];
const BEDS = [[[-18.3, 26.5], [-17.9, 20], [-19.6, 18.1], [-21.6, 19.8], [-20.5, 21.1], [-20.8, 25], [-22, 26], [-20.2, 28.1]], [[-35.4, 18.9], [-35.6, 25.4], [-34, 27.4], [-31.9, 25.6], [-33, 24.2], [-32.8, 20.3], [-31.7, 19.3], [-33.5, 17.2]], [[-22.9, 14.2], [-29.5, 13.7], [-31.4, 15.4], [-29.6, 17.5], [-28.3, 16.4], [-24.4, 16.6], [-23.4, 17.8], [-21.3, 16]], [[-31.1, 31], [-24.6, 31.6], [-22.6, 30], [-24.3, 27.9], [-25.6, 28.9], [-29.5, 28.5], [-30.5, 27.3], [-32.6, 29.1]]];
const SOUTHBED = [[1.1, -20], [2.2, -28], [6, -35.1], [12.2, -40.4], [19.8, -43.2], [27.9, -43.2]], NORTHBED = [[19.1, 1], [26.1, 0.6], [32.4, -0.9], [40.1, -6.7], [44, -13.5], [45.6, -22.1]];

// ---- Lawns, mown in stripes ----
const stripe = (i, j) => TURF[((i + j) % 2 + 2) % 2];
p.area(stripe, ccw(LOOP), 0.0, 2.4);
p.area(TURF[0], ccw([[33, -101.5], [30.6, -104.3], [45.4, -124.6], [27.6, -176.5], [21.1, -178], [-80.8, -88.1], [-72.3, -77.9], [-63.3, -85.7], [-33.5, -51.4], [15.8, -94.3], [21, -95.9]]), 0.0, 20);
p.area(TURF[0], ccw([[54, 26.9], [51.7, 28.9], [34.3, 43.4], [20.4, 55.1], [47.1, 91.5], [0.5, 130.4], [-28.4, 95.8], [-59.5, 121.7], [-32.2, 151.9], [-38.1, 158.2], [-25.2, 172.3], [58.3, 177.6], [89.9, 179.6], [102, 169.1], [53.1, 74.2], [63.1, 42.9], [62.8, 27.8], [58.9, 26.2]]), 0.0, 20);

// ---- Walks ----
/** A walk of concrete with a pale edge on both sides and joints across it. */
const WALKS = [], walk = (points, wide, { soft = false, every = 1.8 } = {}) => { const line = soft ? smooth(points, 1.6) : points; WALKS.push([line, wide]); p.walk(line, wide, { m: PAVE, h: 0.05, joint: SEAM, every }); for (const s of [-1, 1]) p.band(EDGE, beside(line, s * (wide / 2 - 0.07)), 0.14, 0.062); };
walk([...LOOP, LOOP[0]], 2);
walk([[-43.2, -10.7], [-38.2, -17.9], [-27.4, -30.4], [-13.6, -42.4], [0.5, -51.9], [15.6, -58.8], [26.4, -61.1], [40.1, -61.2]], 1.9, { soft: true });
walk([[-43.2, -10.7], [-48.1, -2.3], [-51.7, 8.8], [-53.1, 21], [-37.9, 21.5]], 1.9, { soft: true });
walk([[64.4, -31.9], [63, -23], [60.2, -14], [55.8, -4.5], [48.6, 6.3], [40, 16.1], [30.1, 25.4], [20.5, 32.7], [10.6, 39.2], [2.8, 42.8], [-6.9, 46.3], [-18.1, 48.6], [-29.4, 48.7], [-28.6, 33.6]], 1.9, { soft: true });
walk([[-38.2, -17.9], [-32.4, -17.5], [-14.8, -16.2], [-2.6, -15.4], [1.1, -20]], 1.6); walk([[-32.4, -17.5], [-33, -10.4]], 1.8); walk([[-14.8, -16.2], [-15.5, -8.9]], 1.8);
walk([[46.8, -34.5], [45.6, -22.1]], 1.6); walk([[17.6, 1.4], [13.6, 3.4], [8.6, 7.7], [8.1, 15.9], [7.4, 28.3], [6.2, 33]], 1.6); walk([[10.6, 39.2], [10.8, 33.1], [6.2, 32.8]], 1.5);
walk([[1, 55.5], [-6.9, 46.3], [-17, 34.3]], 3.4); walk([[-36.8, 10.9], [-48.1, -2.3], [-59.8, -16.1]], 3.4); walk([[-38.6, 32.5], [-49.2, 41.5]], 2.4);
walk([[40.8, -41.5], [40.4, -47.3], [42.9, -49.4], [39.7, -53.5], [40.1, -61.2], [41.1, -79.9]], 1.9); walk([[46.8, -34.5], [52.1, -33.4], [56.9, -32.6], [64.4, -31.9]], 2.2);
walk([[33, -101.5], [15.8, -94.3], [-33.5, -51.4], [-65.7, -23], [-89.9, -1.8]], 1.7); walk([[-15.2, 12.7], [-12.6, 10.5]], 2.6);

/** The nearest spot beside the walks for something that would stand on one. */
const aside = (x, y) => { for (let n = 0; n < 6; n++) for (const [line, wide] of WALKS) for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l / l)), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = hypot(x - q[0], y - q[1]), far = wide / 2 + 0.35; if (d < far) { const u = d > 0.05 ? [(x - q[0]) / d, (y - q[1]) / d] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; [x, y] = [q[0] + u[0] * far, q[1] + u[1] * far]; } } return [x, y]; };

// ---- The court: large slabs in a frame, turned with it ----
{
  const [a, b, , d] = COURT, U = [(d[0] - a[0]) / 21.7, (d[1] - a[1]) / 21.7], V = [(b[0] - a[0]) / 21.7, (b[1] - a[1]) / 21.7], at = (u, v) => [a[0] + U[0] * u + V[0] * v, a[1] + U[1] * u + V[1] * v];
  p.area(PAVE, ccw(COURT), 0.06, 4); const c = [10.85, 10.85], far = (u, v) => hypot(u - c[0], v - c[1]);
  const piece = (m, u0, u1, v0, v1, h) => p.up(m, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], h), N = 14, s = 21.7 / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = (i + 0.5) * s, v = (j + 0.5) * s; if (far(u, v) < 4.9) continue; const rim = i === 0 || j === 0 || i === N - 1 || j === N - 1, m = rim ? SLAB : (i + j) % 2 ? "concrete #d6d2c8" : "concrete #cbc7bc"; piece(m, i * s + 0.025, (i + 1) * s - 0.025, j * s + 0.025, (j + 1) * s - 0.025, 0.078); }
  for (let r = 4.15; r < 5.3; r += 0.38) for (let i = 0; i < 48; i++) { const [f, g] = [i + 0.04, i + 0.96].map((t) => (t / 48) * TAU), P = (q, t) => [POOL[0] + q * cos(t), POOL[1] + q * sin(t)]; p.up(i % 2 ? "concrete #bcb7ac" : "concrete #c7c3b8", [P(r, f), P(r + 0.35, f), P(r + 0.35, g), P(r, g)], 0.09); }
}
// The pools are simple shapes: still water inside a plain rim.
{
  const [x, y] = POOL; k.post(EDGE, x, y, [[4.1, -0.3], [4.1, 0.46], [3.55, 0.46], [3.55, 0.2]], 48, { cap: false }); k.disc(WATER, x, y, 0, 3.6, 0.36, 48);
  const half = [[50.9, -47.7], [51.7, -48.2], [52.5, -48.4], [53.4, -48.3], [54.3, -48], [54.9, -47.4], [55.4, -46.6], [55.6, -45.7], [55.5, -44.8], [55.1, -44], [54.5, -43.4]], lens = [[45.8, -53.6], [49.6, -56.6], [54.6, -54.7], [58.5, -51], [60.9, -46.6], [62.2, -42.3], [62.6, -36.6], [57.6, -36.9], [52.4, -39.8]];
  p.area(PAVE, ccw(lens), 0.055, 4); p.curb(ccw(lens), { m: EDGE, h: 0.1, w: 0.22 }); for (const q of [5.4, 7.2, 9]) p.band(SEAM, Array.from({ length: 17 }, (_, i) => { const a = -PI * 0.78 + (i / 16) * PI * 1.0; return [52.7 + q * cos(a), -45.55 + q * sin(a)]; }).filter((w) => within(w, lens) && reachTo(w, lens) > 0.4), 0.05, 0.075);
  const z = ground(53, -46), ring = ccw(half), mid = [53.2, -45.9], wider = ring.map(([a, b]) => { const l = hypot(a - mid[0], b - mid[1]) || 1; return [a + ((a - mid[0]) / l) * 0.42, b + ((b - mid[1]) / l) * 0.42]; });
  k.skin(EDGE, [[wider, z - 0.3], [wider, z + 0.46], [ring, z + 0.46], [ring, z + 0.2]], { cap: false }); k.flat(WATER, ring, z + 0.34);
}

// ---- Planting ----
/** A clipped mass of low evergreens that fills an outline, with a soft top. */
function mass(r, high = 0.62, tones = BOX, { step = 0.5, clear = 0.22, soil = true } = {}) {
  const ring = ccw(r), [x0, x1, y0, y1] = box(ring); if (soil) p.area(BARK, ring, 0.03, 3); let row = 0;
  for (let x = x0; x < x1; x += step, row++) for (let y = y0 + (row % 2) * step * 0.5; y < y1; y += step) { const v = roll(x * 7.1 + y * 3.3), q = [x + (v - 0.5) * 0.16, y + (roll(y * 5 + x) - 0.5) * 0.16]; if (!within(q, ring) || reachTo(q, ring) < clear) continue; const r1 = step * 0.72, h = high * (0.86 + 0.22 * v), g = ground(...q); k.skin(pick(tones, roll(v * 91)), [[gon(...q, r1 * 0.9, 6, v * 60), g], [gon(...q, r1, 6, v * 60), g + h * 0.62], [gon(...q, r1 * 0.62, 6, v * 60), g + h * 0.93], [gon(...q, 0.03, 6), g + h]], { cap: false }); }
}
/** Ground cover: low tufts, close together. */
const cover = (r, tones = COVER, high = 0.3) => mass(r, high, tones, { step: 0.62, clear: 0.18 });
/** A strap-leaved clump with arching blades. */
function clump(x, y, r = 0.55, tones = PALE) { const g = ground(x, y) + 0.06; for (let i = 0; i < 13; i++) { const a = i * 2.4 + x, c = [cos(a), sin(a)], d = [-c[1] * 0.035, c[0] * 0.035], up = r * (1.15 - 0.03 * i), m = pick(tones, roll(i + y)), A = [x, y, g], M = [x + c[0] * r * 0.45, y + c[1] * r * 0.45, g + up], T = [x + c[0] * r, y + c[1] * r, g + up * 0.7]; for (const [q, s] of [[A, M], [M, T]]) { const f = [[q[0] - d[0], q[1] - d[1], q[2]], [q[0] + d[0], q[1] + d[1], q[2]], [s[0] + d[0], s[1] + d[1], s[2]], [s[0] - d[0], s[1] - d[1], s[2]]]; k.quad(m, ...f); k.quad(m, ...f.reverse()); } } }
const ball = (x, y, r = 0.55) => k.post(pick(BOX, roll(x + y * 3)), x, y, [[r * 0.6, 0.02], [r * 0.95, r * 0.45], [r, r * 0.9], [r * 0.84, r * 1.4], [r * 0.42, r * 1.72], [0.04, r * 1.8]], 11);

// The four beds around the pool: a pale rim, a clipped hedge at the edge, lower cover inside.
for (const r of BEDS) { const ring = ccw(r); p.area(SOIL, ring, 0.1, 3); p.curb(ring, { m: EDGE, h: 0.24, w: 0.2 }); mass(ring, 0.72, BOX, { step: 0.44, clear: 0.3, soil: false }); }
// The two crescents along the hall.
for (const [ring, side] of [[SOUTHBED, -1], [NORTHBED, 1]]) {
  const r = ccw(ring), line = side < 0 ? SOUTHBED : NORTHBED; p.area(BARK, r, 0.03, 3); p.curb(line, { m: EDGE, closed: false, h: 0.1, w: 0.14 });
  const [x0, x1, y0, y1] = box(r); let i = 0; const wall = [line[0], line.at(-1)];
  for (let x = x0; x < x1; x += 0.78) for (let y = y0 + (i % 2) * 0.39; y < y1; y += 0.78, i++) { const v = roll(i * 3.1 + x), q = [x + (v - 0.5) * 0.3, y + (roll(i * 5.7) - 0.5) * 0.3]; if (!within(q, r)) continue; const e = reachTo(q, line, false), w = reachTo(q, wall, false); if (e < 0.4 || w < 0.5) continue; if (w < 1.7) ball(...q, 0.5 + 0.12 * v); else if (e < 1.5) p.bush(...q, 0.42, 0.36, { m: pick(COVER, v) }); else if (v > 0.86) clump(...q, 0.62); else p.bush(...q, 0.52 + 0.14 * v, 0.55 + 0.3 * roll(i * 9.1), { m: pick(v < 0.24 ? PLUM : BOX, roll(i * 2.3)) }); }
}
// Hedges at the foot of the two wings, and before the front.
const foot = (a, b, wide, high, tones) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * wide, ((b[0] - a[0]) / l) * wide]; mass([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], high, tones); };
foot([-17, 7.2], [-35.6, 5.7], -2.6, 0.7); foot([-34.4, -11.2], [-32.6, -11.1], -1.4, 0.6); foot([-31, -11], [-17, -9.8], -3.2, 0.7); foot([-14, -9.5], [-6.6, -8.9], -3, 0.65); foot([-11.4, 33], [-10.1, 15], -1.9, 0.7); foot([-12, 34.8], [-5, 43], 1.8, 0.6); foot([5, 34], [-2.6, 42], -1.6, 0.6); foot([-44.4, -3.2], [-37.6, 4.9], 1.8, 0.6);
foot([46, -31.6], [45.2, -23.4], -1.2, 0.5, COVER); foot([33, -43.6], [39, -43.4], -3.4, 0.6);
// Garden rooms: plain pale kerbs around low hedges, in rows.
const room = (x0, y0, x1, y1, tones = BOX, high = 0.6, middle) => { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; p.area(EDGE, [[x0 - 0.35, y0 - 0.35], [x1 + 0.35, y0 - 0.35], [x1 + 0.35, y1 + 0.35], [x0 - 0.35, y1 + 0.35]], 0.05, 4); p.area(SOIL, r, 0.075, 4); mass(r, high, tones, { clear: 0.16, soil: false }); if (middle) middle((x0 + x1) / 2, (y0 + y1) / 2); };
walk([[10.6, 38], [10.6, 23.4], [19.6, 23.4], [19.6, 32]], 1.1, { every: 1.1 }); room(12, 25, 14.2, 35.6); room(15.6, 25, 18.2, 32.8, COVER, 0.36); for (const y of [27, 30]) ball(16.9, y, 0.62);
walk([[-28.4, 48.4], [-28.6, 34]], 1.4, { every: 1.4 }); room(-26.6, 36.6, -19.4, 38.6); room(-26.6, 44.4, -14, 46.2); room(-26.6, 40.2, -20.4, 42.6, COVER, 0.34); for (const x of [-25.2, -23.4, -21.6]) ball(x, 41.4, 0.66);
walk([[19.6, -60.4], [19.6, -53.6], [34.6, -53.6], [34.6, -60.6]], 1.2, { every: 1.2 }); for (const [x, m] of [[21, BOX], [25.8, COVER], [30.6, BOX]]) { room(x, -59.2, x + 2.8, -55, m, m === BOX ? 0.6 : 0.34); ball(x + 1.4, -57.1, 0.7); }
walk([[63.4, -12.6], [67.6, -14], [67.6, -31.6], [64.6, -31.9]], 1.2, { every: 1.2 }); room(64.6, -20.4, 66.4, -15.6); room(64.9, -28.6, 66.5, -22.4, COVER, 0.34);
// Cover along the outer walk on the street side and beside the drive.
for (const [line, by, w, tones, h] of [[[[75.6, 5.6], [80, -8.6], [80.4, -15.8], [54.2, -92]], 3.4, 1.7, BOX, 0.55], [[[-15, 67.4], [1.6, 53], [44, 16.6]], 2.4, 1.6, BOX, 0.7], [[[-55, -13.4], [36.6, -93]], -4, 1.5, BOX, 0.55]]) for (const [i, { at, d, n }] of walked(line, 6.4, { from: 1.5 }).entries()) { if (reachTo(at, [[40.1, -61.2], [41.1, -79.9]], false) < 4 || hypot(at[0] + 7, at[1] - 46) < 4) continue; const q = (u, v) => [at[0] - n[0] * (by + v) * (by > 0 ? 1 : 1) + d[0] * u, at[1] - n[1] * (by + v) + d[1] * u], r = [q(0, 0), q(4.9, 0), q(4.9, w), q(0, w)]; if (r.some((c) => !within(c, LOOP) || within(c, TEMPLE))) continue; mass(r, h, i % 3 === 1 ? COVER : tones); }

// ---- The ring of benches at the south point ----
{
  const [x, y] = [41, -83]; k.disc(PAVE, x, y, 1.9, 4.3, 0.17, 44); for (const q of [1.95, 4.2]) k.disc(EDGE, x, y, q - 0.1, q + 0.1, 0.19, 44); for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; p.band(SEAM, [[x + 2.1 * cos(a), y + 2.1 * sin(a)], [x + 4.05 * cos(a), y + 4.05 * sin(a)]], 0.035, 0.09); }
  p.area(BARK, ccw(gon(x, y, 1.84, 24)), 0.06, 3); mass(gon(x, y, 1.8, 20), 0.55, BOX, { soil: false }); clump(x, y, 1.1); for (const a of [20, 100, 180, 260]) { const b = (a * PI) / 180; seat(x + 3.6 * cos(b), y + 3.6 * sin(b), a - 90); }
  for (let i = 0; i < 15; i++) { const a = (-50 + i * 20) * (PI / 180); if (abs(((a / PI) * 180) - 90) < 24) continue; ball(x + 5.2 * cos(a), y + 5.2 * sin(a), 0.56); }
}
/** A plain bench: slats on two feet, and a back. */
function seat(x, y, turn = 0) { const a = (turn * PI) / 180, f = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; for (const u of [-0.7, 0.7]) k.slab(DARK, ...f(u, 0), 0.08, 0.46, 0.08, 0.5, turn); for (const v of [-0.19, -0.06, 0.07, 0.2]) k.slab(WOOD, ...f(0, v), 1.8, 0.1, 0.5, 0.55, turn); for (const z of [0.68, 0.84]) k.slab(WOOD, ...f(0, -0.25), 1.8, 0.05, z, z + 0.12, turn); for (const u of [-0.7, 0.7]) k.slab(DARK, ...f(u, -0.28), 0.06, 0.05, 0.5, 0.98, turn); }
for (const [x0, y0, t] of [[-39.9, 26.8, -90], [-39.5, 16.6, -90], [-13.9, 26.4, 86], [-13.5, 18.6, 86], [-31.6, 35.1, 185], [-22.4, 35.9, 185], [-50.2, 14, 98], [-21.6, -36.9, 41], [5.8, -56, 24], [57.6, -4.9, -62], [36, 21.6, -47], [16.8, 36.8, -34], [62.4, -40.6, 98], [-3.8, 47.4, 158]]) seat(...aside(x0, y0), t);

// ---- Lights: low bollards along the walks, and small floodlights in the beds ----
const bollard = (x0, y0) => { const [x, y] = aside(x0, y0); k.post(IRON, x, y, [[0.09, 0], [0.09, 0.7]], 10); k.post("lamp #ffe9bf", x, y, [[0.08, 0.7], [0.08, 0.86]], 10, { cap: false }); k.post(IRON, x, y, [[0.1, 0.86], [0.1, 0.96], [0.02, 0.98]], 10); };
for (const line of [[[-44.8, -9.6], [-26.2, -29.4], [0.9, -50.6], [15.8, -57.4]], [[-46.8, -1.6], [-51.6, 18.6]], [[61.4, -14], [47.6, 5.4], [19.8, 31.6], [11.2, 37.6]], [[-2.4, 53.6], [-17, 36.6]], [[-39.6, 9.2], [-56.8, -10.6]], [[38.6, -62.6], [39.6, -77]]]) for (const { at: [x, y] } of walked(line, 6.8, { from: 1 })) if (!within([x, y], TEMPLE) && !within([x, y], COURT)) bollard(x, y);
for (const [cx, cy] of COURT.map(([x, y]) => [x + (POOL[0] - x) * 0.1, y + (POOL[1] - y) * 0.1])) k.lamp(cx, cy, { tall: 3.2, iron: DARK });
const spot = (x, y, face) => { const g = ground(x, y) + 0.1, a = (face * PI) / 180, d = [cos(a) * 0.16, sin(a) * 0.16]; k.box(DARK, x, y, 0.06, 0.06, g, g + 0.3); k.bar(DARK, [x - d[0], y - d[1], g + 0.28], [x + d[0], y + d[1], g + 0.44], 0.24, 0.2); k.bar("lamp #f4f7ff", [x + d[0], y + d[1], g + 0.44], [x + d[0] * 1.1, y + d[1] * 1.1, g + 0.455], 0.2, 0.16); };
for (const [x, y, f] of [[26, 3, 230], [33, 1.2, 230], [40, -5, 230], [46.6, -15, 215], [1.2, -26, 50], [5, -34, 50], [13, -41, 50], [22, -44.4, 60], [-22, 9.6, 265], [-31, 8.8, 265], [-24, -14.2, 86], [-13.6, 24, -4], [12, 20, 184], [53.6, -36.4, 200], [42.6, -47.2, 60]]) spot(x, y, f);

// ---- Parking ----
const LOTS = [[[0.5, 130.4], [47.1, 91.5], [18.2, 56.9], [-28.4, 95.8]], [[-74.3, 12.5], [-78.5, 16.2], [-27.5, 75], [-23.3, 71.3], [-49.2, 41.5]], [[21, -95.9], [23.4, -93.1], [-50.4, -28.8], [-54.2, -33.1], [15.8, -94.3]]];
for (const r of LOTS) { p.area(LOT, ccw(r), 0.035, 5); p.curb(ccw(r), { m: EDGE, h: 0.13, w: 0.18 }); }
for (const line of [[[-3.6, 119.8], [37, 85.4]], [[-16.8, 104.3], [23.9, 69.8]]]) p.row(line, { sides: [1, -1], from: 3.3, deep: 5.1, wide: 2.6, full: 0.42 });
p.row([[-78.2, 16.4], [-27.6, 74.8]], { sides: [-1], from: 0.25, deep: 5, wide: 2.6, full: 0.4 }); p.row([[-50.2, -29], [22.8, -92.8]], { sides: [-1], from: 0.1, deep: 4.6, wide: 2.6, full: 0.42 });
for (const [x, y, t] of [[10, 101, 50], [22, 112.2, 50], [32, 73.6, 50], [-14, 83.6, 50]]) p.lot(x, y, t, { tall: 7, m: IRON });
// Low hedges around the large lot.
for (const [a, b] of [[[-1.6, 131], [-28.6, 98.6]], [[2.6, 130.8], [48, 93]], [[47.4, 89.6], [20.4, 57.4]]]) for (const { at, d, n } of walked([a, b], 5.2, { from: 0.6 })) { const s = hypot(at[0] + n[0] - 9.3, at[1] + n[1] - 93.6) > hypot(at[0] - n[0] - 9.3, at[1] - n[1] - 93.6) ? 1 : -1, q = (u, v) => [at[0] + d[0] * u + n[0] * s * v, at[1] + d[1] * u + n[1] * s * v]; mass([q(0, 0.5), q(4.3, 0.5), q(4.3, 1.5), q(0, 1.5)], 0.6); }

// ---- The wall along the street: a plain low wall, square posts in pairs and a plain railing ----
function street(line) {
  const long = walked(line, 1).at(-1).t, BAY = 7.2; let u = 0; const spots = walked(line, 0.36), at = (t) => { const s = spots[min(spots.length - 1, max(0, Math.round(t / 0.36)))]; return s; };
  for (; u < long - 1; u += BAY) {
    const e = min(long, u + BAY), post = (t) => { const { at: q, d } = at(t), turn = (atan2(d[1], d[0]) * 180) / PI; k.slab(WHITE, ...q, 0.78, 0.62, -0.7, 2.25, turn); k.slab(CAP, ...q, 0.94, 0.78, 2.25, 2.37, turn); }; post(u + 0.45); post(u + 1.4);
    for (let t = u + 1.8; t < e - 0.05; t += 1.44) { const [a, b] = [at(t), at(min(e + 0.1, t + 1.5))], c = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2], l = hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]), turn = (atan2(b.at[1] - a.at[1], b.at[0] - a.at[0]) * 180) / PI; if (l < 0.2) continue; k.slab(WHITE, ...c, l + 0.05, 0.34, -0.7, 0.62, turn); k.slab(CAP, ...c, l + 0.05, 0.42, 0.62, 0.68, turn); for (const z of [0.86, 1.92]) k.bar(IRON, k.on(...a.at, z), k.on(...b.at, z), 0.05); }
    for (let t = u + 1.95; t < e - 0.05; t += 0.18) { const i = t / 0.36, a = spots[floor(i)], b = spots[min(spots.length - 1, floor(i) + 1)]; if (!a) break; const f = i % 1, q = [a.at[0] + (b.at[0] - a.at[0]) * f, a.at[1] + (b.at[1] - a.at[1]) * f]; p.rod(IRON, k.on(...q, 0.68), k.on(...q, 2), 0.026); }
  }
  const { at: q, d } = spots.at(-1), turn = (atan2(d[1], d[0]) * 180) / PI; k.slab(WHITE, ...q, 0.78, 0.62, -0.7, 2.25, turn); k.slab(CAP, ...q, 0.94, 0.78, 2.25, 2.37, turn);
}
street([[52.4, 11.9], [55, 11.1], [61.8, 10.7], [67, 10.8], [70.2, 10.3], [72.5, 9], [74, 7.4], [79.7, -9.2], [80.3, -12.4], [80.1, -15.7], [79.4, -18.4], [52.9, -96.6], [47.8, -98]]);
street([[34, -103.4], [30.6, -106.4], [20.6, -97.6], [15.2, -96.3], [-34, -53.4]]);
street([[51.7, 28.9], [63.1, 42.9], [53.1, 74.2], [102, 169.1], [89.9, 179.6], [58.3, 177.6], [-25.2, 172.3], [-38.1, 158.2], [-32.2, 151.9], [-59.5, 121.7]]);
p.save(out);
