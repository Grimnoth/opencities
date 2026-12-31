// Freiberg Cathedral, St. Mary's: a late Gothic hall church under one steep roof, with a choir ringed by buttresses, two unequal west towers and the chapel of the Golden Gate on its south side.
// Plan, roofs, towers and buttresses come from the surface scan and the aerial photo of Saxony's survey office (GeoSN, Datenlizenz Deutschland Attribution 2.0) and from OpenStreetMap.
// Windows, gable, clock, corner stones and colors follow photos on Wikimedia Commons, listed in SOURCES.md. The south windows are drawn like the north ones, and the chapel's walls are simplified.
//   node site/scripts/art/freiberg-cathedral.mjs OUT.glb
import { gon, kit, rect } from "./temple-kit.mjs";
import { outward } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, ceil, cos, hypot, max, min, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/freiberg-cathedral.mjs OUT.glb");
const k = outward(kit()), WALL = "paint #efebe2", SAND = "ashlar #c9b78f", TRIM = "stone #c8b892", GRAY = "ashlar #a9adb1", DARK = "slate #454b51", GREEN = "copper #86b09f", GREEN2 = "copper #6f9a8a", GLASS = "glass #3f4a52", BROWN = "ashlar #a08c6a", IRON = "metal #3a3c3e", GOLD = "gold #e0b445", LOW = -4;
// `u` runs along the nave to the choir in the east, `v` across it to the north.
const TURN = 7.6, T = (TURN * PI) / 180, C = cos(T), S = sin(T), at = (u, v) => [u * C - v * S, u * S + v * C], P = (u, v, z) => [...at(u, v), z];
const up = (m, ...q) => { const n = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]), r = n >= 0 ? q : [...q].reverse(); for (let i = 1; i + 1 < r.length; i++) k.tri(m, r[0], r[i], r[i + 1]); };
const wall = (m, a, b, high, o) => k.wall(m, at(...a), at(...b), LOW, high, o), box = (m, u, v, w, d, z0, z1, turn = 0) => k.prism(m, rect(...at(u, v), w, d, TURN + turn), z0, z1, { base: z0 > 0 });
/** Corner stones of two lengths, one above the other. */
const quoins = (w, left, z0, z1) => { for (let i = 0, z = z0; z < z1 - 0.3; i++, z += 0.62) { const l = i % 2 ? 0.95 : 0.55; w.block(SAND, left ? 0 : w.long - l, left ? l : w.long, z, min(z1, z + 0.6), 0.05, { back: 0 }); } };
const gothic = (w, u, z0, spring, wide, o = {}) => w.window(u, z0, spring, wide, { arch: "pointed", deep: 0.5, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 3, rows: ceil((spring - z0) / 1.5), bar: 0.09, hood: 0.07, hoodWide: 0.22, sill: 0.16, parts: 12, ...o });

// ---- The nave: white walls, six bays with a tall and a low window each, and flat buttresses between them ----
const NV = 16.3, SV = -9.2, MID = 3.55, EAVE = 19.4, TOP = 42.6, E = 7.5, NW = -33.4, SW = -34.2, SLOPE = (TOP - EAVE) / (NV + 0.55 - MID), BAYS = [3.4, -3.9, -10.4, -17, -23.6, -30.2], PIERS = [-0.5, -7.1, -13.6, -20.2, -27];
{
  const w = wall(WALL, [E, NV], [NW, NV], EAVE), U = (u) => E - u; for (const u of BAYS) { gothic(w, U(u), 8.4, 14.4, 2.5, { tracery: false }); gothic(w, U(u), 2.2, 4.9, 1.9, { rows: 1, sill: 0.12 }); } w.done(); for (const u of PIERS) { w.block(SAND, U(u) - 0.55, U(u) + 0.55, LOW, 7.4, 0.75, { back: 0 }); w.block(SAND, U(u) - 0.5, U(u) + 0.5, 7.4, 17.4, 0.45, { back: 0 }); w.block(TRIM, U(u) - 0.55, U(u) + 0.55, 17.4, 17.7, 0.5, { back: 0 }); } w.block(SAND, 0, w.long, LOW, 1.1, 0.14, { back: 0 }); w.course(TRIM, 0, w.long, [[0.02, 18.6], [0.3, 19], [0.3, 19.3]]); quoins(w, true, 1.1, 18.4);
  const s = wall(WALL, [SW, SV], [E, SV], EAVE), X = (u) => u - SW; for (const u of BAYS.slice(1)) { gothic(s, X(u), 8.4, 14.4, 2.5); gothic(s, X(u), 2.2, 4.9, 1.9, { rows: 1, sill: 0.12 }); } s.done(); for (const u of PIERS.slice(1)) { s.block(SAND, X(u) - 0.55, X(u) + 0.55, LOW, 7.4, 0.75, { back: 0 }); s.block(SAND, X(u) - 0.5, X(u) + 0.5, 7.4, 17.4, 0.45, { back: 0 }); } s.block(SAND, 0, s.long, LOW, 1.1, 0.14, { back: 0 }); s.course(TRIM, 0, s.long, [[0.02, 18.6], [0.3, 19], [0.3, 19.3]]); quoins(s, false, 1.1, 18.4);
}
// The roof: slate in the middle, and green copper toward both ends.
const zN = (v) => TOP - abs(v - MID) * SLOPE, strip = (m, a, b, side) => up(m, P(a, MID, TOP), P(b, MID, TOP), P(b, MID + side * (NV + 0.55 - MID), EAVE), P(a, MID + side * (NV + 0.55 - MID), EAVE)), RIDGE = -25.4, WE = 22.3, WU = -44.9;
for (const s of [1, -1]) { strip(DARK, -19.2, 3.4, s); strip(GREEN, 3.4, E + 0.05, s); }
const wz = (u) => WE + ((u - WU) * (TOP - WE)) / (RIDGE - WU), hipV = (u, s) => MID + (s * (TOP - wz(u))) / SLOPE, SX = WU + ((zN(-5.4) - WE) * (RIDGE - WU)) / (TOP - WE);
up(GREEN, P(RIDGE, MID, TOP), P(-19.2, MID, TOP), P(-19.2, NV + 0.55, EAVE), P(NW, NV + 0.55, EAVE), P(NW, hipV(NW, 1), wz(NW))); up(GREEN, P(RIDGE, MID, TOP), P(-19.2, MID, TOP), P(-19.2, SV - 0.5, EAVE + 0.1), P(SW, SV - 0.5, EAVE + 0.1), P(SW, -5.4, zN(-5.4)), P(SX, -5.4, zN(-5.4)));
up(GREEN, P(NW, 7.2, wz(NW)), P(NW, hipV(NW, 1), wz(NW)), P(RIDGE, MID, TOP), P(SX, -5.4, zN(-5.4)), P(WU, -5.4, WE), P(WU, 7.2, WE));
k.bar(GREEN2, P(RIDGE, MID, TOP + 0.05), P(E, MID, TOP + 0.05), 0.3, 0.2); for (const [a, b] of [[P(RIDGE, MID, TOP), P(NW, hipV(NW, 1), wz(NW))], [P(RIDGE, MID, TOP), P(SX, -5.4, zN(-5.4))]]) k.bar(GREEN2, a, b, 0.24, 0.16);
for (const s of [1, -1]) k.bar(GREEN2, P(s > 0 ? NW : SW, s > 0 ? NV + 0.6 : SV - 0.6, EAVE), P(E, s > 0 ? NV + 0.6 : SV - 0.6, EAVE), 0.28, 0.24);
/** A low dormer whose roof swells out of the slope. `n` points down the slope, in own directions. */
const dormer = (m, u, v, z, n, fall, wide = 1.7, high = 0.75) => { const d = [-n[1], n[0]], f = (t, o, h) => P(u + d[0] * t + n[0] * o, v + d[1] * t + n[1] * o, z + h - 0), back = -high / fall - 0.6; k.quad("paint #4a4338", f(-wide / 2, 0, 0), f(wide / 2, 0, 0), f(wide / 4, 0, high), f(-wide / 4, 0, high)); k.quad("glass #59656c", f(-0.32, 0.03, 0.1), f(0.32, 0.03, 0.1), f(0.32, 0.03, high - 0.12), f(-0.32, 0.03, high - 0.12)); const r = [[-wide * 0.85, 0], [-wide / 2, 0.06], [-wide / 4, high], [wide / 4, high], [wide / 2, 0.06], [wide * 0.85, 0]]; for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]], q = [f(a[0], 0.18, a[1]), f(b[0], 0.18, b[1]), f(b[0], back, -back * fall + 0.05), f(a[0], back, -back * fall + 0.05)]; up(m, ...q); } };
for (const [v, z] of [[-1.6, 25.2], [4.2, 25.2], [1.2, 29.4]]) dormer(GREEN, WU + ((z - WE) * (RIDGE - WU)) / (TOP - WE), v, z, [-1, 0], (TOP - WE) / (RIDGE - WU));
for (const u of [-23, -13.4, -3.2]) for (const s of [1, -1]) for (const z of [25.5, 33]) dormer(u < -19 ? GREEN : DARK, u, MID + (s * (TOP - z)) / SLOPE, z, [0, s], SLOPE, 1.5, 0.7);

// ---- The east gable: rows of blind arches, small openings and the clock ----
{
  const a = [E, SV], b = [E, NV], L = NV - SV, M = MID - SV, top = (x) => min(TOP + 0.35, TOP + 0.5 - abs(x - M) * SLOPE * 0.99), w = wall(WALL, a, b, EAVE, { top: (x) => max(EAVE, top(x)) });
  for (const [x, z] of [[-3.4, 24.6], [0, 24.6], [3.4, 24.6], [6, 23.4]]) w.window(M + x, z, z + 1.2, 0.75, { deep: 0.35, glass: IRON, frame: TRIM, jamb: TRIM, bars: 1, bar: 0.05 }); for (const [x, z] of [[-1.4, 35.9], [1.4, 35.9], [0, 29.6]]) w.window(M + x, z, z + 1.05, 0.55, { deep: 0.3, glass: IRON, frame: TRIM, jamb: TRIM, bars: 1, bar: 0.04 }); w.done();
  const arch = (x, z, wide, high) => { const q = []; for (let i = 0; i <= 10; i++) { const t = PI - (i / 10) * PI; q.push([M + x + (wide / 2) * cos(t), z + high - wide / 2 + (wide / 2) * sin(t)]); } const all = [[M + x - wide / 2, z], ...q, [M + x + wide / 2, z]]; const c = [M + x, z + high / 2]; for (let i = 0; i < all.length; i++) k.tri("paint #dcd7cb", w.p(...c, 0.012), w.p(...all[i], 0.012), w.p(...all[(i + 1) % all.length], 0.012)); for (let i = 0; i + 1 < all.length; i++) k.bar("paint #f6f3ec", w.p(...all[i], 0.06), w.p(...all[i + 1], 0.06), 0.13, 0.14); k.bar("paint #cfc9bb", w.p(M + x - wide / 2, z, 0.05), w.p(M + x + wide / 2, z, 0.05), 0.14, 0.12); };
  for (const x of [-5.1, -3.4, -1.7, 1.7, 3.4, 5.1]) arch(x, 28.6, 1.35, 2.3); for (const x of [-3.5, -1.8, 1.8, 3.5]) arch(x, 31.9, 1.35, 2.2); for (const x of [-1.9, 1.9]) arch(x, 36.6, 0.95, 1.7);
  for (const z of [27.4, 35.1, 40.2]) { const h = (TOP + 0.4 - z) / SLOPE; w.block(TRIM, M - h, M + h, z, z + 0.16, 0.16, { back: 0 }); } for (const s of [-1, 1]) { k.bar(GREEN2, w.p(M, TOP + 0.6, 0.1), w.p(M + s * (L / 2 + 0.2), EAVE + 0.4, 0.1), 0.42, 0.22); }
  const cz = 38.4, D = (r, t, o) => w.p(M + r * sin(t), cz + r * cos(t), o); for (let i = 0; i < 28; i++) { const [p, q] = [i, i + 1].map((j) => (j / 28) * 2 * PI); k.tri("paint #2b2a28", w.p(M, cz, 0.08), D(1.05, q, 0.08), D(1.05, p, 0.08)); k.quad(GOLD, D(1.05, q, 0.09), D(1.17, q, 0.09), D(1.17, p, 0.09), D(1.05, p, 0.09)); } for (let i = 0; i < 12; i++) k.bar(GOLD, D(0.78, (i / 12) * 2 * PI, 0.1), D(0.98, (i / 12) * 2 * PI, 0.1), 0.07, 0.03); k.bar(GOLD, w.p(M, cz, 0.12), D(0.55, 5.2, 0.12), 0.09, 0.03); k.bar(GOLD, w.p(M, cz, 0.13), D(0.85, 1.05, 0.13), 0.06, 0.03);
  quoins(w, true, 12, 19); quoins(w, false, 12, 19);
}
// The ridge turret with its open lantern.
{ const [x, y] = at(5.1, MID), g = (r) => gon(x, y, r, 8, TURN + 22.5); k.skin(GREEN2, [[g(1.25), 40.6], [g(1.25), 43.4], [g(1.4), 43.5], [g(1.4), 43.75], [g(1.05), 43.85]]); for (const [a, b] of g(0.98)) k.post("copper #5f8879", a, b, [[0.16, 43.8], [0.16, 46.4]], 6); k.skin("copper #4f7668", [[g(0.55), 43.8], [g(0.55), 46.4]]); k.skin(GREEN, [[g(1.1), 46.3], [g(1.65), 46.45], [g(1.55), 46.7], [g(0.78), 47.7], [g(0.5), 48.6], [g(0.1), 51.2]]); k.lathe(GOLD, x, y, [[0.03, 51.1], [0.2, 51.3], [0.2, 51.45], [0.03, 51.6], [0.02, 52.3]], 10); k.bar(GOLD, [x - 0.35, y - 0.1, 52.05], [x + 0.5, y + 0.1, 52.05], 0.2, 0.03); }

// ---- The two west towers and the front between them ----
function tower([u0, u1, v0, v1], eave, tip, louvers) {
  const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], mid = at((u0 + u1) / 2, (v0 + v1) / 2);
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], w = wall(WALL, a, b, eave), m = w.long / 2; if (louvers) for (const x of [-2.6, 0, 2.6]) w.window(m + x, eave - 6, eave - 2.6, 1.5, { deep: 0.4, glass: "paint #4d4438", frame: TRIM, jamb: TRIM, bars: 1, rows: 6, bar: 0.07 }); else w.window(m, eave - 6.4, eave - 4.4, 1.35, { deep: 0.4, glass: "paint #4d4438", frame: TRIM, jamb: TRIM, bars: 1, rows: 4, bar: 0.07 });
    w.window(m - 1, 7, 9.2, 1.1, { deep: 0.4, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 2, rows: 2, bar: 0.07, sill: 0.1 }); w.done(); w.block(SAND, 0, w.long, LOW, 1.5, 0.22, { back: 0 }); quoins(w, true, 1.5, eave - 1); quoins(w, false, 1.5, eave - 1); w.course(TRIM, 0, w.long, [[0.02, eave - 0.9], [0.4, eave - 0.3], [0.4, eave]]);
  });
  const o = [[u0 - 0.6, v0 - 0.6], [u1 + 0.6, v0 - 0.6], [u1 + 0.6, v1 + 0.6], [u0 - 0.6, v1 + 0.6]].map((q) => at(...q)), toward = (t) => o.map((q) => q.map((v, j) => v + (mid[j] - v) * t)); k.skin(GREEN, [[o, eave - 0.05], [o, eave + 0.12], [toward(0.3), eave + (tip - eave) * 0.2], [toward(0.66), eave + (tip - eave) * 0.55], [toward(0.99), tip]], { base: true }); for (let i = 0; i < 4; i++) k.bar(GREEN2, [...o[i], eave + 0.15], [...toward(0.3)[i], eave + (tip - eave) * 0.2 + 0.04], 0.16, 0.1);
}
tower([-45.2, -34.2, -16.4, -5.4], 34.6, 41, true); tower([-44.7, -33.4, 7.2, 16.8], 28.8, 34.2, false);
{ const [x, y] = at(-39.7, -10.9); k.bar(IRON, [x, y, 40.8], [x, y, 43.6], 0.09); k.bar(IRON, [...at(-39.7, -11.6), 42.8], [...at(-39.7, -10.2), 42.8], 0.09); }
{
  const w = wall(WALL, [-44.6, 7.2], [-44.6, -5.4], WE); gothic(w, 4.2, 9.6, 16.4, 3, { bars: 4 }); gothic(w, 9.8, 9.2, 16.2, 2.3); gothic(w, 9.8, 2.6, 5.6, 1.8, { rows: 1 });
  w.window(4.2, 0.2, 3.2, 2.3, { arch: "round", deep: 1.1, glass: "paint #4a3a2c", frame: TRIM, jamb: TRIM, steps: 4, bars: 2, rows: 0, hood: 0.18, hoodOf: SAND, hoodWide: 0.7 }); w.done(); w.block(SAND, 6.2, w.long, LOW, 1.2, 0.14, { back: 0 }); w.block(SAND, 0, 2.2, LOW, 1.2, 0.14, { back: 0 }); w.block(SAND, 1.9, 2.5, 0, 7.6, 0.3, { back: 0 }); w.block(SAND, 5.9, 6.5, 0, 7.6, 0.3, { back: 0 }); w.block(TRIM, 1.8, 6.6, 7.4, 7.8, 0.36, { back: 0 }); w.course(TRIM, 0, w.long, [[0.02, WE - 0.8], [0.35, WE - 0.3], [0.35, WE]]); k.bar(GREEN2, w.p(0, WE, 0.4), w.p(w.long, WE, 0.4), 0.28, 0.24); for (let i = 0; i < 3; i++) w.block("stone #b9b2a3", 2.4 - i * 0.2, 6 + i * 0.2, LOW, 0.15 - i * 0.16, 0.6 + i * 0.35, { back: 0 });
}

// ---- The choir's aisles: one steep roof whose ends show as slanting white walls ----
{
  const R = 25, N0 = 16.1, S0 = -10.2, eN = 10.9, eS = 11.6, roof = (v) => (v > 3.4 ? R - ((v - 3.4) * (R - eN)) / (N0 + 0.3 - 3.4) : R - ((3.4 - v) * (R - eS)) / (3.4 - S0 + 0.3)), U1 = 19.1, SE = 15.1;
  up(DARK, P(E, 3.4, R), P(20, 3.4, R), P(U1 + 0.3, 9, roof(9)), P(U1 + 0.3, N0 + 0.35, eN), P(E, N0 + 0.35, eN)); up(DARK, P(E, 3.4, R), P(20, 3.4, R), P(18.7, -3, roof(-3)), P(SE + 0.2, S0 - 0.35, eS), P(E, S0 - 0.35, eS));
  const n = wall(WALL, [U1, N0], [E, N0], eN); gothic(n, 3.4, 3.4, 6.6, 1.9); gothic(n, 8.6, 3.4, 6.6, 1.9); n.done(); for (const x of [0.4, 6, 11.1]) { n.block(SAND, x - 0.5, x + 0.5, LOW, 6.4, 1.2, { back: 0 }); n.block(SAND, x - 0.45, x + 0.45, 6.4, 9.6, 0.6, { back: 0 }); }
  const e = wall(WALL, [U1, 8.8], [U1, N0], eN, { top: (x) => roof(8.8 + x) - 0.15 }); gothic(e, 3.6, 3, 7, 2.3); e.rose(3.4, 11.4, 0.45, { deep: 0.3, glass: GLASS, frame: TRIM, spokes: 4, hood: 0.06, n: 12, bar: 0.05 }); e.done(); quoins(e, false, 0.5, 9.8); e.block(SAND, 0, e.long, LOW, 0.8, 0.12, { back: 0 });
  const f = wall(WALL, [SE, S0], [18.6, -3], eS, { top: (x) => roof(S0 + (x / 8) * 7.2) - 0.15 }); gothic(f, f.long / 2, 3, 7.4, 2.3); f.done(); quoins(f, true, 0.5, 10.4); f.block(SAND, 0, f.long, LOW, 0.8, 0.12, { back: 0 }); const s = wall(WALL, [8.2, S0], [SE, S0], eS); gothic(s, 3.6, 3.2, 6.9, 2.1); s.done(); s.block(SAND, 0, s.long, LOW, 0.8, 0.12, { back: 0 });
  for (const [a, b] of [[P(20, 3.4, R + 0.05), P(E, 3.4, R + 0.05)]]) k.bar(GREEN2, a, b, 0.26, 0.16); k.bar(IRON, P(E, N0 + 0.4, eN), P(U1, N0 + 0.4, eN), 0.2, 0.18);
}

// ---- The choir: tall windows between gray buttresses, each with a pinnacle, under a rounded roof of copper ----
{
  const EV = 17.6, posts = [[18.9, -3.5, 0], [22.7, -3.5, 0], [27.1, -3, -33], [30.8, 0.1, -60], [31.6, 5.4, 25], [27.4, 8.8, 60], [23.1, 9.4, 4], [19.2, 9.4, 0]];
  const shape = [[18.8, -2.6], [22.7, -2.6], [26.6, -2.5], [30.1, 0.5], [30.6, 4.9], [26.9, 8.2], [23, 8.8], [19, 8.9]];
  shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; if (i === shape.length - 1) return; const w = wall(WALL, a, b, EV); gothic(w, w.long / 2, 4.6, 11.4, min(2.5, w.long - 1.6), { bars: 3, rows: 6 }); w.done(); w.block(GRAY, 0, w.long, LOW, 0.9, 0.16, { back: 0 }); w.block("ashlar #b3b6b9", 0, w.long, 3.5, 3.75, 0.14, { back: 0 }); w.block("paint #e4ddca", 0, w.long, 15.9, 16.7, 0.06, { back: 0 }); w.course(GRAY, 0, w.long, [[0.05, 16.8], [0.45, 17.2], [0.45, 17.6]]); });
  for (const [u, v, t] of posts) { box(GRAY, u, v, 1.75, 1.75, LOW, 3.6, t); box(GRAY, u, v, 1.5, 1.5, 3.6, 15.4, t); box("ashlar #b9bcbf", u, v, 1.72, 1.72, 15.4, 15.7, t); box(GRAY, u, v, 1.5, 1.5, 15.7, 16.9, t); box(IRON, u, v, 1.95, 1.95, 16.9, 17.25, t); const [x, y] = at(u, v), q = (r) => rect(x, y, r, r, TURN + t); k.skin(GRAY, [[q(1.1), 17.25], [q(1.1), 17.7], [q(0.72), 17.9], [q(0.1), 21.2]]); k.lathe(GOLD, x, y, [[0.03, 21.1], [0.16, 21.25], [0.16, 21.4], [0.03, 21.5], [0.02, 22.3]], 8); k.bar(GOLD, [x, y, 22.05], [x + 0.55, y + 0.12, 22.05], 0.22, 0.02); }
  // The roof swells from the eaves to a short ridge.
  const edge = shape.map((q) => q), near = ([u, v]) => [min(25.6, max(18.8, u)), 3.3], ringAt = (t, out) => edge.map((q) => { const n = near(q), d = [q[0] - n[0], q[1] - n[1]], l = hypot(...d) || 1; return at(n[0] + d[0] * (1 - t) + (d[0] / l) * out, n[1] + d[1] * (1 - t) + (d[1] / l) * out); });
  const steps = [[0, 0.5, 17.6], [0.06, 0.3, 18.3], [0.2, 0.1, 20.1], [0.4, 0, 22.1], [0.62, 0, 23.7], [0.82, 0, 24.6], [0.985, 0, 25]]; for (let i = 0; i + 1 < steps.length; i++) { const [a, b] = [steps[i], steps[i + 1]].map(([t, o, z]) => ringAt(t, o).map((q) => [...q, z])); for (let j = 0; j + 1 < a.length; j++) { const m = j === 0 || j === 6 ? DARK : GREEN; k.quad(m, a[j], a[j + 1], b[j + 1], b[j]); } } for (let j = 1; j < 7; j++) for (let i = 0; i + 1 < steps.length; i++) { const [a, b] = [steps[i], steps[i + 1]].map(([t, o, z]) => [...ringAt(t, o)[j], z + 0.05]); k.bar(GREEN2, a, b, 0.14, 0.1); }
  dormer(GREEN, 29, 2.7, 19.8, [1, 0], 0.8, 1.6, 1); { const [x, y] = at(25.4, 3.3); k.prism(IRON, rect(x, y, 1.15, 1.15, TURN + 45), 24.6, 26.6); k.prism(GREEN2, rect(x, y, 1.6, 1.6, TURN + 45), 26.6, 26.85, { base: true }); const q = (r) => gon(x, y, r, 8); k.skin("slate #40464b", [[q(0.62), 26.85], [q(0.42), 27.8], [q(0.06), 31.2]]); k.lathe(GOLD, x, y, [[0.03, 31.1], [0.18, 31.3], [0.18, 31.45], [0.03, 31.6], [0.02, 32.4]], 8); }
}

// ---- The chapel that shelters the Golden Gate, of brown sandstone ----
{
  const [a, b, f] = [-2.3, 8.3, -17.6], M = 3, R = 22.4, EV = 12.6, roof = (u) => R - (abs(u - M) * (R - EV)) / 5.3; for (const s of [-1, 1]) up(DARK, P(M, f - 0.3, R), P(M, SV, R), P(M + s * 5.7, SV, roof(M + 5.7)), P(M + s * 5.7, f - 0.3, roof(M + 5.7)));
  const w = wall(BROWN, [a, SV], [a, f], EV); gothic(w, w.long / 2, 4, 8.2, 2.4, { frame: BROWN, jamb: BROWN }); w.done(); const e = wall(BROWN, [b, f], [b, SV], EV); gothic(e, e.long / 2, 4, 8.2, 2.4, { frame: BROWN, jamb: BROWN }); e.done();
  const g = wall(BROWN, [a, f], [b, f], EV, { top: (x) => roof(a + x) + 0.4 }), c = g.long / 2; gothic(g, c, 7.4, 12.4, 4.2, { bars: 5, rows: 3, frame: BROWN, jamb: BROWN, steps: 2 }); g.window(c, 0.2, 3.4, 2.6, { arch: "round", deep: 1, glass: "paint #4a3a2c", frame: BROWN, jamb: BROWN, steps: 4, bars: 2, hood: 0.2, hoodOf: "ashlar #b19c78", hoodWide: 0.6 }); g.done(); for (const s of [-1, 1]) k.bar("ashlar #b19c78", g.p(c, R + 0.45, 0), g.p(c + s * 5.4, EV + 0.35, 0), 0.6, 0.35); for (const x of [0.4, g.long - 0.4]) { g.block(BROWN, x - 0.7, x + 0.7, LOW, 8, 1.3, { back: 0 }); g.block(BROWN, x - 0.6, x + 0.6, 8, 12.4, 0.7, { back: 0 }); }
}
k.save(out, { crease: 24 });
