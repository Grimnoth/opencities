// The former Hotel Forum in Kraków: a bent slab of raw concrete that stands over the river bank on six pairs of piers, with stair towers behind it, a glass restaurant on its roof and a low dark glass building at its feet.
// The slab, its leaning river side, the towers, the restaurant and the low building were measured in GUGiK's open surface model (0.5 m), and the teeth of its back and the low building's plan come from OpenStreetMap. Floors, windows, piers, brackets and colors are read by eye from openly licensed photos. Adverts, lettering and graffiti are left out.
// In meters, in a frame turned 11.2 degrees clockwise: x along the slab, y towards the river, and heights above the sea less ZERO.
//   node site/scripts/art/hotel-forum.mjs hotel-forum.glb
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { parts } from "./krakow-parts.mjs";
import { along } from "./tools.mjs";

const { round, min, max, floor, hypot } = Math, [file = "hotel-forum.glb"] = process.argv.slice(2), SPOT = [567011, 242396], TURN = -11.2;
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s } = g, ZERO = groundAt("pl/krakow")(...SPOT), P = (x, y, z) => [x, z - ZERO, -y];
const RAW = "concrete #a69c8c", LIGHT = "concrete #b8ae9c", GROOVE = "paint #8d5b4a", UNDER = "concrete #7d7368", RED = "paint #8f3b30", SILL = "paint #93533f", FRAME = "paint #3a302a", GLASS = ["glass #2f3a40", "glass #38444a", "glass #2a3338"], CURTAIN = "glass #a89e8e", ROOF = "concrete #6c6a67", ROOF2 = "concrete #77756f", COPPER = "copper #5f7f76", GREEN = "glass #55696a", BLACK = "paint #2b2725", DARK = "glass #2c2826", PLANT = ["paint #5f7038", "paint #6d7d42", "paint #54632f"], GRASS = "paint #56702c";
let seed = 5; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const box = (m, x0, x1, y0, y1, z0, z1) => s.box(m, (x0 + x1) / 2, -(y0 + y1) / 2, x1 - x0, y1 - y0, z0 - ZERO, z1 - ZERO);
/** A flat piece seen from above, with holes. */
const plate = (m, ring, z, holes = [], down = false) => { const v = (r) => r.map((p) => new Vector2(...p)), all = [ring, ...holes].flat(); for (const t of ShapeUtils.triangulateShape(v(ring), holes.map(v))) { let q = t.map((i) => all[i]); const d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (d < 0 !== down) q.reverse(); s.tri(m, ...q.map(([x, y]) => P(x, y, z))); } };

// ————— The slab. Five floors of 2.9 m, and the river side leans out by 3.7 m on its way down.
const X0 = -75.3, X1 = 51.1, FLOOR = 217.2, UP = 2.9, TOP = 232.65, LEAN = 3.7;
const EDGE = [[-75.3, 26.4], [-70, 23.7], [-64, 20.1], [-57, 16], [-50, 11.8], [-46, 9.1], [-42, 7], [-38, 5.9], [-34, 5.6], [51.1, 5.6]], river = (x, d = 0) => along(EDGE, x) + d, out = (z) => LEAN * max(0, (TOP - 1.4 - z) / (TOP - 1.4 - FLOOR));
const TEETH = [[-75.3, 5], [-71.5, 2.9], [-68.1, 0.3], [-64.1, -2.1], [-60.4, -4.3], [-56.6, -6.7], [-53.1, -8.9], [-49.1, -10.9], [-43.8, -12.9]], back = (x) => { let y = 5; for (const [a, b] of TEETH) if (x >= a - 1e-6) y = b; return y; };
const xs = Array.from({ length: 102 }, (_, i) => X0 + ((X1 - X0) * i) / 101), D = xs[1] - xs[0];
/** A band along the river side: [out, height] steps from the bottom up. */
const run = (m, a, b, steps) => { for (let k = 0; k + 1 < steps.length; k++) { const [d, z] = steps[k], [e, h] = steps[k + 1]; s.quad(m, P(b, river(b, d), z), P(a, river(a, d), z), P(a, river(a, e), h), P(b, river(b, e), h)); } };
for (let f = 0; f < 5; f++) {
  const z = FLOOR + f * UP, d = out(z), e = d - 0.55;
  for (let i = 0; i < 101; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    // The ledge with its trough, and the windows behind it.
    run(RAW, a, b, [[e - 0.4, z - 0.12], [d + 0.35, z - 0.12], [d + 0.45, z + 0.75], [d + 0.2, z + 0.75], [d + 0.15, z + 0.6], [e, z + 0.6]]);
    const m = chance() < 0.3 ? CURTAIN : GLASS[floor(chance() * 3)]; run(m, a, b, [[e, z + 0.6], [e, z + UP - 0.12]]);
    s.bar(FRAME, P(a, river(a, e + 0.05), z + 0.6), P(a, river(a, e + 0.05), z + UP - (f > 3 ? 0.55 : 0)), i % 3 ? 0.1 : 0.34, 0.14);
    if (chance() < 0.4) { const w = 0.4 + chance() * D, x = a + chance() * 0.5, h = 0.15 + chance() * 0.35; s.bar(PLANT[floor(chance() * 3)], P(x, river(x, d + 0.32), z + 0.72 + h / 2), P(min(X1, x + w), river(min(X1, x + w), d + 0.32), z + 0.72 + h / 2), 0.35, h); }
  }
}
for (let i = 0; i < 101; i++) run(LIGHT, xs[i], xs[i + 1], [[-0.4, TOP - 1.5], [0.2, TOP - 1.5], [0.15, TOP + 0.25], [-0.3, TOP + 0.25], [-0.3, TOP]]);

// The two ends: bare concrete with grooves at every floor, and one tall row of windows.
for (const e of [-1, 1]) {
  const x = e < 0 ? X0 : X1, y0 = back(x), ends = (z) => [y0, river(x, out(z) + 0.1)], at = (y, z, d = 0) => P(x + e * d, y, z), q = (m, a, b, z0, z1, d = 0) => { const r = [at(a, z0, d), at(b, z0, d), at(b, z1, d), at(a, z1, d)]; s.quad(m, ...(e > 0 ? r : r.reverse())); }, W = y0 + (e < 0 ? 7.4 : 6.2);
  for (let k = 0; k < 6; k++) { const a = k ? FLOOR + k * UP - 0.12 : FLOOR - 0.6, b = k < 5 ? FLOOR + (k + 1) * UP - 0.12 : TOP + 0.25; if (k === 5) { const r = [at(y0, a), at(ends(a)[1], a), at(river(x, 0.15), b), at(y0, b)]; s.quad(LIGHT, ...(e > 0 ? r : r.reverse())); continue; }
    const [l, h] = [ends(a)[1], ends(b)[1]], left = [at(y0, a), at(W, a), at(W, b), at(y0, b)], right = [at(W + 1.7, a), at(l, a), at(h, b), at(W + 1.7, b)]; for (const r of [left, right]) s.quad(LIGHT, ...(e > 0 ? r : r.reverse()));
    q(LIGHT, W, W + 1.7, a, a + 0.5); q(LIGHT, W, W + 1.7, b - 0.35, b); q(GLASS[0], W, W + 1.7, a + 0.5, b - 0.35, -0.3); s.bar(FRAME, at(W, a + 1.2, 0), at(W + 1.7, a + 1.2, 0), 0.12); s.bar(LIGHT, at(W, (a + b) / 2, 0.1), at(W, (a + b) / 2, 0.45), b - a, 0.18); s.bar(GROOVE, at(y0, b, 0.01), at(h, b, 0.01), 0.14, 0.1); }
}

/** One room's front on the back of the slab: a box window over a red-brown sill, between concrete fins. */
const room = (x0, x1, y, fins = true) => {
  const w = x1 - x0; if (fins) for (const x of [x0, x1]) box(RAW, x - 0.17, x + 0.17, y - 0.95, y, FLOOR - 0.6, TOP - 0.9);
  for (let f = 0; f < 5; f++) { const z = FLOOR + f * UP, b = y - 0.55; box(SILL, x0 + 0.17, x1 - 0.17, y - 1, y, z + 0.05, z + 0.85); box(FRAME, x0 + 0.17, x1 - 0.17, y - 0.72, y, z + 0.85, z + 0.95); s.quad(chance() < 0.25 ? CURTAIN : GLASS[floor(chance() * 3)], P(x0, b, z + 0.95), P(x1, b, z + 0.95), P(x1, b, z + 2.45), P(x0, b, z + 2.45)); for (const t of [0.34, 0.67]) s.bar(FRAME, P(x0 + w * t, b - 0.05, z + 0.95), P(x0 + w * t, b - 0.05, z + 2.45), 0.09); box(RAW, x0 + 0.17, x1 - 0.17, y - 0.8, y, z + 2.45, z + UP + 0.05); }
  box(LIGHT, x0 - 0.17, x1 + 0.17, y - 0.85, y, TOP - 0.95, TOP + 0.25);
};
// The teeth of the bent part: one room wide each, with a blank wall that looks west.
TEETH.slice(0, -1).forEach(([x, y], i) => { const [x1, y1] = TEETH[i + 1]; room(x + 0.17, x1 - 0.17, y); s.quad(LIGHT, P(x1, y, FLOOR - 0.6), P(x1, y1 - 0.95, FLOOR - 0.6), P(x1, y1 - 0.95, TOP + 0.25), P(x1, y, TOP + 0.25)); });
{ const n = 18, a = -32.2, b = 37.4, w = (b - a) / n, y = -12.9; for (let i = 0; i < n; i++) room(a + i * w, a + (i + 1) * w, y); for (let i = 0; i < 2; i++) room(42.4 + i * 4.2, 42.4 + (i + 1) * 4.2, y); s.quad(RAW, P(-43.8, y, FLOOR - 0.6), P(X1, y, FLOOR - 0.6), P(X1, y, TOP), P(-43.8, y, TOP)); }

// The roof, and the underside: a hull that narrows down to a flat spine, on slanted brackets.
const ring = (dn, ds) => { const r = []; for (let i = 0; i < TEETH.length; i++) { const [x, y] = TEETH[i], x1 = TEETH[i + 1]?.[0] ?? X1; r.push([x, y + ds], [x1, y + ds]); } return [...r, ...[...xs].reverse().map((x) => [x, river(x, dn)])]; };
plate(ROOF, ring(-0.2, 0), TOP);
const HULL = 214.4, center = (x) => (river(x, LEAN) + (x < -43.8 ? along(TEETH.map(([a, b]) => [a + 1.9, b]), x) : -12.9)) / 2, half = 5.2;
for (let i = 0; i < 101; i++) {
  const [a, b] = [xs[i], xs[i + 1]], n = (x) => river(x, LEAN - 0.2), t = (x) => back(x + 0.01) - 0.4, c = [a, b].map(center);
  s.quad(UNDER, P(b, c[1] + half, HULL), P(a, c[0] + half, HULL), P(a, n(a), FLOOR - 0.12), P(b, n(b), FLOOR - 0.12));
  const y = t((a + b) / 2); s.quad(UNDER, P(a, c[0] - half, HULL), P(b, c[1] - half, HULL), P(b, y, FLOOR - 0.6), P(a, y, FLOOR - 0.6)); s.quad(UNDER, P(a, c[0] + half, HULL), P(b, c[1] + half, HULL), P(b, c[1] - half, HULL), P(a, c[0] - half, HULL));
  if (i % 3 === 0) for (const e of [-1, 1]) { const o = e > 0 ? n(a) : t(a), k = c[0] + e * half, z = e > 0 ? FLOOR - 0.12 : FLOOR - 0.6, r = [[k, HULL - 0.05], [o - e * 0.2, z - 0.9], [o - e * 0.2, z], [k, HULL + 1.2]]; for (const v of [-0.16, 0.16]) { const q = r.map(([y1, h]) => P(a + v, y1, h)); s.quad(RAW, ...q); s.quad(RAW, ...[...q].reverse()); } s.quad(RAW, ...[[r[0], -1], [r[1], -1], [r[1], 1], [r[0], 1]].map(([[y1, h], v]) => P(a + v * 0.16, y1, h))); s.quad(RAW, ...[[r[0], 1], [r[1], 1], [r[1], -1], [r[0], -1]].map(([[y1, h], v]) => P(a + v * 0.16, y1, h))); }
}
for (const x of [X0, X1]) { const c = center(x), q = [P(x, c - half, HULL), P(x, c + half, HULL), P(x, river(x, LEAN - 0.2), FLOOR - 0.12), P(x, back(x) - 0.4, FLOOR - 0.6)]; s.quad(UNDER, ...(x > 0 ? q : [...q].reverse())); }
// Six pairs of piers, red on their narrow sides.
for (const x of [-69.5, -49, -26, -4, 18, 41]) for (const e of [-1, 1]) { const y = center(x) + e * 3.3; box(RAW, x - 1.1, x + 1.1, y - 2, y + 2, 200.5, HULL + 0.1); for (const f of [-1, 1]) { const r = [[-1, 200.5], [1, 200.5], [1, HULL], [-1, HULL]].map(([u, z]) => P(x + u * 0.95, y + f * 2.02, z)); s.quad(RED, ...(f < 0 ? r : r.reverse())); } }

// ————— The stair towers, with tall strips of glass on the side away from the river.
const strip = (x0, x1, y, z0, z1) => { s.quad(GREEN, P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)); const n = round((z1 - z0) / 1.45); for (let i = 0; i <= n; i++) s.bar(BLACK, P(x0, y - 0.04, z0 + ((z1 - z0) * i) / n), P(x1, y - 0.04, z0 + ((z1 - z0) * i) / n), 0.12); for (const t of [0, 0.5, 1]) s.bar(BLACK, P(x0 + (x1 - x0) * t, y - 0.04, z0), P(x0 + (x1 - x0) * t, y - 0.04, z1), 0.12); };
box(LIGHT, -68, -63.4, 0.2, 16.2, 201, 239.7); strip(-67.6, -63.8, 0.12, 202.5, 239.2); box(ROOF, -67.7, -63.7, 0.5, 15.9, 239.7, 239.72);
box(LIGHT, -43.4, -32, -16.4, 1.3, 205, 241); strip(-43, -40.2, -16.48, 212.2, 240.6); strip(-35, -32.4, -16.48, 212.2, 240.6); box(ROOF, -43.1, -32.3, -16.1, 1, 241, 241.02); box(LIGHT, -40.2, -35, -17.3, -16.4, 230.5, 232.2); s.quad(GREEN, ...[[-39.9, 230.8], [-35.3, 230.8], [-35.3, 231.9], [-39.9, 231.9]].map(([x, z]) => P(x, -17.33, z)));
box(LIGHT, 37.8, 42.1, -15.6, 1.4, 205, 235.9); strip(38.1, 41.8, -15.68, 212.2, 235.4); box(ROOF, 38, 41.9, -15.3, 1.1, 235.9, 235.92);
for (const [x, y, z, h] of [[-66, 10, 239.7, 4], [-65, 3, 239.7, 2.5], [-38, -3, 241, 5], [-34, -10, 241, 3], [40, -4, 235.9, 3.4], [41, 0, 235.9, 2.2]]) s.bar(BLACK, P(x, y, z), P(x, y, z + h), 0.09);

// ————— The restaurant on the roof: glass all around under a wide flat roof with a green rim.
{
  const list = [...xs.filter((x) => x > -62.8 && x < -10.4), -10.4], S = (x) => along([[-63, 0.9], [-59, -2.6], [-55, -4.8], [-49, -8.3], [-44, -10.6], [-32, -7], [-10.4, -7]], x), T = (x) => river(x, -0.7), top = 236.4;
  const edge = [...list.map((x) => [x, S(x)]), ...[...list].reverse().map((x) => [x, T(x)])]; plate(ROOF2, edge, top); plate(COPPER, edge, top - 1.05, [], true);
  edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; s.quad(COPPER, P(...a, top - 1.05), P(...b, top - 1.05), P(...b, top), P(...a, top)); const c = [a, b].map(([x, y]) => [max(-62, min(-11.6, x)), y + (i < list.length ? 1.2 : -1.2)]); if (hypot(c[0][0] - c[1][0], c[0][1] - c[1][1]) < 0.05) return; const long = hypot(c[0][0] - c[1][0], c[0][1] - c[1][1]), n = max(1, round(long / 1.6)), f = (t) => [0, 1].map((k) => c[0][k] + (c[1][k] - c[0][k]) * t); for (let k = 0; k < n; k++) { const [p, q] = [f(k / n), f((k + 1) / n)]; s.quad(GREEN, P(...p, TOP), P(...q, TOP), P(...q, top - 1), P(...p, top - 1)); s.bar(BLACK, P(...p, TOP), P(...p, top - 1), 0.12); } });
  for (let i = 0; i < 7; i++) { const x = -58 + i * 7; if (x < -44 || x > -31) box(ROOF, x, x + 1.2, 0.5 + max(0, -34 - x) * 0.35, 1.5 + max(0, -34 - x) * 0.35, top, top + 0.5); }
}
for (let i = 0; i < 26; i++) { const x = -6 + (i % 13) * 3.4, y = i < 13 ? 3.8 : -10.6; box(LIGHT, x, x + 0.35, y, y + 0.35, TOP, TOP + 0.5); }
for (let i = 0; i < 5; i++) box("glass #b9c2c4", 4 + i * 7.3, 5.2 + i * 7.3, -5.4, -4.2, TOP, TOP + 0.35);

// ————— The low building: dark glass under a deep black rim, around a green courtyard.
const LOW = [[-48.3, -45.7], [-29.4, -45.7], [-29.3, -41.9], [-10.6, -41.9], [-10.6, -45.3], [6.5, -45.3], [6.5, -41.5], [43.9, -41.5], [43.9, 16.8], [8, 16.7], [8, 22.3], [7, 22.3], [7, 25.5], [-10.1, 25.5], [-10.1, 29], [-48.3, 29]], COURT = [[-28.5, -25.7], [15.7, -25.8], [15.7, -14.6], [-28.5, -14.4]], TOP2 = 211.85;
plate(ROOF, LOW, TOP2, [COURT]); plate(GRASS, COURT, 205.4);
const glassWall = (a, b, pale) => {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.1)), f = (t, d = 0) => [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * d, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * d];
  const q = (m, t, u, d, z0, z1) => s.quad(m, P(...f(t, d), z0), P(...f(u, d), z0), P(...f(u, d), z1), P(...f(t, d), z1)); q(BLACK, 0, 1, 0, 200.8, 206.3); q(BLACK, 0, 1, 0.25, TOP2 - 1, TOP2 + 0.2); s.quad(BLACK, P(...f(1, 0.25), TOP2 - 1), P(...f(0, 0.25), TOP2 - 1), P(...f(0), TOP2 - 1), P(...f(1), TOP2 - 1)); s.quad(BLACK, P(...f(0, 0.25), TOP2 + 0.2), P(...f(1, 0.25), TOP2 + 0.2), P(...f(1, -0.2), TOP2 + 0.2), P(...f(0, -0.2), TOP2 + 0.2));
  for (let i = 0; i < n; i++) { q(chance() < (pale ? 0.75 : 0.12) ? "glass #857a69" : chance() < 0.3 ? "glass #3a3533" : DARK, i / n, (i + 1) / n, 0, 206.3, TOP2 - 1); s.bar(BLACK, P(...f(i / n, 0.08), 206), P(...f(i / n, 0.08), TOP2 - 0.9), 0.14, 0.2); }
  s.bar(BLACK, P(...f(0, 0.06), 208.6), P(...f(1, 0.06), 208.6), 0.12);
};
LOW.forEach((a, i) => { const b = LOW[(i + 1) % LOW.length]; glassWall(a, b, a[1] > 15 && b[1] > 15 && a[0] > 6); }); COURT.forEach((a, i) => glassWall(COURT[(i + 1) % 4], a, i === 2));
// Bushes that have taken over the courtyard, and vents on the roof.
for (let i = 0; i < 46; i++) { const x = -27 + chance() * 41, y = -24.4 + chance() * 8.6, r = 0.6 + chance() * 1.1; g.lathe(PLANT[i % 3], [x, y], 7, [[r * 0.6, 205.3 - ZERO], [r, 205.3 + r * 0.7 - ZERO], [r * 0.7, 205.3 + r * 1.4 - ZERO], [0.1, 205.3 + r * 1.8 - ZERO]]); }
for (let i = 0; i < 24; i++) { const x = -44 + chance() * 84, y = i % 3 ? -40 + chance() * 11 : 11 + chance() * 4; box(ROOF2, x, x + 0.7, y, y + 0.7, TOP2, TOP2 + 0.7); }
for (let i = 0; i < 12; i++) box("glass #5b6467", -32 + (i % 6) * 1.7, -30.9 + (i % 6) * 1.7, 18 + floor(i / 6) * 2.4, 19.1 + floor(i / 6) * 2.4, TOP2, TOP2 + 0.35);

// Poland's grid lies 0.64 degrees off true north here.
g.place(0, 0, TURN - 0.64);
writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers, zero at ${ZERO.toFixed(1)}`);
