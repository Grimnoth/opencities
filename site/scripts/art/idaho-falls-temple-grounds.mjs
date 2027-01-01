// The grounds of the Idaho Falls Idaho Temple: the entrance plaza with its water wall, name wall and two stairs, the terraces, lawns and flower beds on every side, the four corner gardens, the pergola, the walks, the fence, benches, lamps and parking.
// Every bed, lawn, wall, stair, fence, bench, lamp and parking space has its place from OpenStreetMap, saved in idaho-falls-temple-grounds.json, and the land is the bare ground of the public 2023 laser scan (US Geological Survey 3DEP).
// The water wall, name wall, planters, rails, lamps and fence follow the openly licensed photos that places/us/idaho-falls/SOURCES.md lists.
// Which flower stands where and which spaces are taken are typical, not recorded.
//   node site/scripts/art/idaho-falls-temple-grounds.mjs OUT.glb          the gardens
//   node site/scripts/art/idaho-falls-temple-grounds.mjs OUT.glb north    the parking lot and its islands
import { readFileSync } from "node:fs";
import { strokes } from "./deco-letters.mjs";
import { IDAHO_FALLS, TURN, lift, out as W, terraces } from "./idaho-falls.mjs";
import { inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [file, part = "garden"] = process.argv.slice(2), { PI, abs, atan2, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
if (!file) throw new Error("Say where to save it: node site/scripts/art/idaho-falls-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("idaho-falls-temple-grounds.json", import.meta.url), "utf8"));
const k = grounds(...IDAHO_FALLS, { land: terraces() }), UP = lift(), Z = (v) => v + UP;
const LAWN = "lawn #55823a", UNDER = "dull #55823a", PAVE = "concrete #d5d0c5", BRICK = "dull #8d8580", ASPHALT = "dull #56575b", SOIL = "dull #4a382b", KERB = "concrete #cdc8bd", WHITE = "concrete #dedad1", CAP = "concrete #e8e4dc", GRANITE = "stone #a5a7a6", ROUGH = "stone #979b98", STEPS = "concrete #c4c1b8", STEEL = "metal #c3c7c9", IRON = "metal #202427", WATER = "metal #5f7f8c";
const GOLD = ["planting #f0a51f", "planting #e8752a", "planting #f6c93a"], PANSY = ["planting #6a4fa3", "planting #f3efe6", "planting #f0c43c", "planting #8b64bd"], ROSE = ["planting #d3476f", "planting #f4e9ea", "planting #c62f45"], MEADOW = ["planting #b8527f", "planting #7a5db0", "planting #f2d04a", "planting #f3efe6"];
const GREENS = ["planting #3e6334", "planting #4c7439", "planting #5b7f43", "planting #6b8a4a", "planting #45684a"], BOX = "planting #38592f";
const ring = (r) => r.map(W), mid = (r) => r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]), area = (r) => abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], at = (u, v, z) => [...W([u, v]), z];
const solid = (m, u0, u1, v0, v1, z0, z1) => k.prism(m, ring(box(u0, u1, v0, v1)), z0, z1, { base: true });
/** How far a spot lies inside an outline. */
const depth = (q, r) => min(...r.map((a, j) => { const b = r[(j + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l)); return hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); }));
/** Calls `f` for spots spread evenly inside an outline, at least `edge` from its rim. */
function spread(r, step, edge, f) { const us = r.map((p) => p[0]), vs = r.map((p) => p[1]); let i = 0; for (let u = min(...us) + step / 2; u < max(...us); u += step) for (let v = min(...vs) + (i++ % 2 ? step : step / 2); v < max(...vs); v += step) { const q = [u + (roll(u * 7.3 + v) - 0.5) * step * 0.5, v + (roll(v * 5.1 + u) - 0.5) * step * 0.5]; if (inside(q, r) && depth(q, r) > edge) f(q, roll(u * 3.7 + v * 9.1), roll(u * 1.9 + v * 4.3)); } }
/** One low plant with a cap of color. */
function tuft(q, color, r, h) { const p = W(q), g = k.ground(...p), n = 5, t = roll(q[0] * 3 + q[1]) * TAU, R = (s, z) => [Array.from({ length: n }, (_, i) => { const a = t + (i / n) * TAU; return [p[0] + r * s * cos(a), p[1] + r * s * sin(a)]; }), g + z]; k.skin("planting #4a7038", [R(0.75, 0.1), R(0.95, h * 0.62)], { cap: false }); k.skin(color, [R(1, h * 0.58), R(0.8, h), R(0.15, h * 1.12)]); }
/** Tall feathery grass. */
function grass(q, h) { const p = W(q), g = k.ground(...p); for (let i = 0; i < 9; i++) { const a = roll(q[0] + i * 3.3) * TAU, l = h * (0.7 + 0.4 * roll(q[1] + i)), s = 0.3 + 0.35 * roll(i * 7 + q[0]), b = [p[0] + 0.1 * cos(a), p[1] + 0.1 * sin(a), g + 0.05], e = [p[0] + s * l * cos(a), p[1] + s * l * sin(a), g + l], w = [-0.05 * sin(a), 0.05 * cos(a)]; for (const f of [1, -1]) k.tri(i % 3 ? "planting #8f9a55" : "planting #c9b27a", [b[0] - w[0] * f, b[1] - w[1] * f, b[2]], [b[0] + w[0] * f, b[1] + w[1] * f, b[2]], e); } }
const soil = (r, h = 0.1) => k.area(SOIL, ring(r), h, { cell: 2 });
const kerb = (r) => { const g = ring(r); k.curb([...g, g[0]], { m: KERB, h: 0.17, thick: 0.14 }); };
/** Beds full of flowers. */
function flowers(r, colors, { step = 0.5, high = 0.36, rim = true } = {}) { soil(r, 0.12); if (rim) kerb(r); spread(r, step, 0.2, (q, a) => tuft(q, colors[floor(max(0, depth(q, r) - 0.2) / 0.6 + a * 0.5) % colors.length], step * 0.5, high * (0.8 + 0.5 * a))); }
/** Beds of shrubs with grasses, and flowers along their edge. */
function shrubs(r, colors = MEADOW, { step = 1.9, tall = 1.1, edge = 0.78 } = {}) {
  soil(r); const big = area(r) > 60; spread(r, step, 0.6, (q, a, b) => { if (b < 0.2) grass(q, 1.1 + 0.5 * a); else k.bush(...W(q), 0.5 + 0.42 * a, tall * (0.6 + 0.7 * b), GREENS[floor(a * 5)], { sides: 7, rings: 3 }); });
  if (big) spread(r, 1.15, 0.5, (q, a) => { const p = W(q), g = k.ground(...p), n = 6, R = (s, z) => [Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU + a * 5; return [p[0] + s * cos(t), p[1] + s * sin(t)]; }), g + z]; k.skin(GREENS[floor(a * 5)], [R(0.62, 0.08), R(0.5, 0.26), R(0.12, 0.36)]); });
  if (colors) spread(r, edge, 0.22, (q, a) => { if (depth(q, r) < 0.85 && a < (big ? 0.62 : 0.85)) tuft(q, colors[floor(a * 97) % colors.length], 0.3, 0.42); });
}

if (part === "north") {
  // ---- The parking lot ----
  const lot = plan.beds.filter((b) => mid(b)[1] > 70 && mid(b)[1] < 190), cars = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#c9c4b8", "#dfe2e4", "#3c4a40"];
  for (const b of lot) { soil(b, 0.12); kerb(b); spread(b, 1.5, 0.5, (q, a) => k.bush(...W(q), 0.5 + 0.2 * a, 0.7 + 0.4 * a, GREENS[floor(a * 5)], { sides: 7, rings: 3 })); spread(b, 0.8, 0.3, (q, a) => { if (a < 0.4) tuft(q, GOLD[floor(a * 7) % 3], 0.3, 0.38); }); }
  [...plan.spaces.map((s) => [s, 0]), ...plan.disabled.map((s) => [s, 1])].forEach(([s, blue], i) => {
    const c = mid(s); if (c[1] < 57) return; const p = ring(s), e = p.map((a, j) => { const b = p[(j + 1) % p.length]; return [hypot(b[0] - a[0], b[1] - a[1]), a, b]; }), long = e.filter((x) => x[0] > 4);
    for (const [, a, b] of long) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * 0.05, ((b[0] - a[0]) / l) * 0.05], q = (x, f) => { const y = [x[0] + n[0] * f, x[1] + n[1] * f]; return [...y, k.ground(...y) + 0.05]; }; k.quad(blue ? "paint #3f6fae" : "paint #d8b64a", q(a, -1), q(b, -1), q(b, 1), q(a, 1)); }
    if (long.length && roll(i * 3.7 + 2) < (blue ? 0.4 : 0.42)) { const [, a, b] = long[0], t = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; k.car(...W(c), t + (roll(i * 5.3) < 0.5 ? 0 : 180), cars[floor(roll(i * 2.3 + 1) * cars.length)], roll(i * 9.1) < 0.5); }
  });
  for (const [u, v] of plan.lamps) if (v > 75) k.mast(...W([u, v]), TURN, { tall: 8, m: "paint #2f3336" });
  for (const f of plan.fences) if (f.some((p) => p[1] > 60)) fence(f);
} else garden();

/** The black iron fence with pointed bars and rings between two rails, in places on a low white wall. */
function fence(line, { wall = 0 } = {}) {
  const pts = line.map(W); if (wall) k.hold(pts, (x, y) => k.ground(x, y) + wall, { m: WHITE, cap: CAP, thick: 0.3, every: 3, deep: 0.6, joint: "concrete #a89d8e" });
  k.along(pts, 2.4, (a, b) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), g = (t, h) => { const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [...q, k.ground(...q) + wall + h]; }; k.bar(IRON, g(0, -0.1), g(0, 1.72), 0.09); k.bar(IRON, g(0, 1.72), g(0, 1.86), 0.05);
    for (const h of [0.16, 1.3, 1.52]) k.bar(IRON, g(0, h), g(1, h), 0.045); const n = max(1, Math.round(l / 0.24)); for (let i = 1; i < n; i++) { const t = i / n; k.bar(IRON, g(t, 0.1), g(t, 1.64), 0.022); const top = g(t, 1.64); k.bar(IRON, top, [top[0], top[1], top[2] + 0.12], 0.045); }
  });
}
function rail(a, b, za, zb) { const p = (t, h) => at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t + h); k.bar(STEEL, p(0, 0.92), p(1, 0.92), 0.055); k.bar(STEEL, p(0, 0.5), p(1, 0.5), 0.035); for (const t of [0, 0.5, 1]) k.bar(STEEL, p(t, -0.1), p(t, 0.92), 0.05); }
function stairs(u0, u1, v0, v1, z0, z1, n) { for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, z = Z(z0 + ((z1 - z0) * (i + (z1 > z0 ? 1 : 0))) / n); solid(STEPS, min(a, b), max(a, b), v0, v1, z - 1.2, z); } }
function lampAt(u, v, { tall = 4.2 } = {}) { const [x, y] = W([u, v]), g = k.ground(x, y); k.slab("concrete #b9b6ae", x, y, 0.5, 0.5, -0.1, 0.16, TURN); k.bar(IRON, [x, y, g + 0.1], [x, y, g + tall], 0.11); k.bar(IRON, [x, y, g + tall - 0.05], at(u + 0.5, v, g + tall - 0.05), 0.08); solid(IRON, u + 0.22, u + 0.82, v - 0.17, v + 0.17, g + tall - 0.12, g + tall + 0.03); { const z = g + tall - 0.13, q = [[u + 0.28, v + 0.12], [u + 0.76, v + 0.12], [u + 0.76, v - 0.12], [u + 0.28, v - 0.12]].map((p) => at(...p, z)); k.quad("lamp #ffe9c4", ...q); } k.lamps.push([x, y, tall]); }

function garden() {
  // ---- What is paved, and the lawns and beds that lie in it ----
  const DOCK = [[-7.7, 22], [15.4, 22], [15.2, 57], [-1, 57], [-1, 54], [-7.7, 41.5]];
  const STRIPS = [[-62.6, 70.6, -79.3, -60], [-62, 66.4, -60, -36.4], [-61.6, -36.2, -36.4, 24], [25.2, 66.5, -36.4, -25], [25.2, 31.3, -25, 0.8], [46.9, 66.5, -25, 0.8], [44.2, 47, -25, -20.3], [44.2, 47, -4.5, 0.8], [25.2, 66, 0.8, 24], [-60, -16.6, 24, 41.8], [-58.4, -6, 41.8, 57], [39.2, 70, 24, 57], [15, 41.6, 57, 66]];
  for (const [a, b, c, d] of STRIPS) k.area(PAVE, ring(box(a, b, c, d)), 0.03, { cell: 2 });
  k.area("concrete #bdb9b0", ring(DOCK), 0.04, { cell: 2 }); k.area(PAVE, ring(box(-24.4, 3.8, -36.4, -30.9)), 0.03, { cell: 2 });
  // Lawns, and the green corner between the dock and the walk to the parking lot.
  const lawns = [...plan.lawns, box(15.3, 39.2, 27.6, 56.4), box(66, 71.2, 0.8, 56)];
  for (const l of lawns) { k.area(LAWN, ring(l), 0.07, { cell: 2 }); k.area(UNDER, ring(l), 0.055, { cell: 3.1 }); }
  k.walk([[34.5, 7], [34.5, 27.2], [40, 27.2]].map(W), 2.2, { m: PAVE, h: 0.1, every: 0 });
  shrubs(box(16, 21.5, 28, 55), MEADOW, { step: 2, tall: 1.2 }); shrubs(box(24.5, 32.5, 30, 41), MEADOW, { step: 2, tall: 1.2 });

  const hedges = [], near = (b, u, v, r = 1.5) => { const c = mid(b); return hypot(c[0] - u, c[1] - v) < r; };
  for (const b of plan.beds) {
    const [u, v] = mid(b), a = area(b); if (v > 70 || v < -93) continue;
    if (near(b, 52.6, -12.5)) flowers(b, GOLD, { step: 0.46 });
    else if (u > 48.5 && u < 65 && v > -21 && v < -4 && a < 14) flowers(b, PANSY, { step: 0.46, high: 0.3 });
    else if (u < -49 && v > -22 && v < -3 && a < 12) flowers(b, GOLD, { step: 0.5 });
    else if (u < -51 && v > -22 && v < -3) flowers(b, ROSE, { step: 0.62, high: 0.42 });
    else if (a < 13) flowers(b, PANSY, { step: 0.55 });
    else if (u > 25 && u < 45 && v > -52 && v < 15) hedges.push(b);
    else if (abs(abs(u) - 50) < 7 && (v < -52 || v > 33)) { soil(b); kerb(b); spread(b, 0.55, 0.2, (q, r) => tuft(q, (v > 0 ? MEADOW : PANSY)[floor(r * 4)], 0.27, 0.36)); }
    else if (a > 400) shrubs(b, MEADOW, { step: 2.05, tall: 1.35, edge: 1.1 });
    else if (a > 70) shrubs(b, u > 60 ? ROSE : MEADOW, { step: 2.1, tall: 1.2, edge: 0.95 });
    else shrubs(b, v < -90 ? GOLD : MEADOW, { step: 1.7, tall: 0.9, edge: 0.9 });
  }
  // The clipped evergreens on the terraces beside the entrance hall.
  for (const b of hedges) { soil(b); const us = b.map((p) => p[0]), vs = b.map((p) => p[1]), [a0, a1, b0, b1] = [min(...us), max(...us), min(...vs), max(...vs)]; if (a1 - a0 < 4) { const u = (a0 + a1) / 2; for (let v = b0 + 1; v < b1 - 0.8; v += 2.15) k.leafy([W([u, v]), W([u, min(b1 - 0.4, v + 1.5)])], { wide: min(1.3, a1 - a0 - 0.5), high: 0.95, m: BOX }); } else shrubs(b, PANSY, { step: 1.9, tall: 0.9, edge: 0.8 }); spread(b, 0.6, 0.18, (q, r) => { if (depth(q, b) < 0.55 && r < 0.6) tuft(q, PANSY[floor(r * 60) % 4], 0.25, 0.3); }); }

  // ---- The entrance ----
  // Brick bands and pale slabs on the plaza.
  // Each paved floor is one level, just over the highest land under it, and its pale slabs lie flush in it.
  const level = (u0, u1, v0, v1) => { let z = -99; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) z = max(z, k.ground(...W([u0 + 0.3 + ((u1 - u0 - 0.6) * i) / 5, v0 + 0.3 + ((v1 - v0 - 0.6) * j) / 5]))); return z + 0.05; }, slab = (m, u0, u1, v0, v1, z) => solid(m, u0, u1, v0, v1, z - 0.45, z), A = level(47.6, 57.8, -21, -4), B = level(58.4, 65.4, -15.2, -9.7);
  slab(BRICK, 47.6, 58.2, -21, -4, A); slab(PAVE, 47.6, 48.9, -20.9, -4.1, A + 0.025); for (const v of [-18.6, -15.9, -9.1, -6.4]) for (const u of [55.9, 57.3]) slab(PAVE, u - 0.5, u + 0.5, v - 1.2, v + 1.2, A + 0.025);
  flowers([[49.9, -14.6], [55.3, -14.5], [55.3, -10.5], [49.9, -10.5]], GOLD, { step: 0.44 });
  slab(BRICK, 58.2, 65.7, -15.4, -9.5, B); for (const v of [-14.1, -10.8]) for (const u of [59.8, 62, 64.2]) slab(PAVE, u - 0.95, u + 0.95, v - 0.65, v + 0.65, B + 0.025); for (const v of [-15.55, -9.35]) solid(CAP, 58.4, 65.6, v - 0.15, v + 0.15, B - 0.5, B + 0.16);
  // Both stairs, in two flights with a landing.
  for (const [v0, v1] of [[-4.4, 0.7], [-24.5, -20.5]]) {
    stairs(44.3, 41.7, v0, v1, 1.12, 2.16, 6); solid(STEPS, 38.4, 41.7, v0, v1, Z(0.4), Z(2.2)); stairs(38.4, 35.2, v0, v1, 2.16, 3.42, 7); solid(STEPS, 31.2, 35.25, v0 - 0.4, v1 + 0.4, Z(1.5), Z(3.45));
    for (const v of [v0 + 0.12, (v0 + v1) / 2, v1 - 0.12]) { rail([44.4, v], [41.7, v], Z(1.15), Z(2.2)); rail([38.5, v], [35.2, v], Z(2.2), Z(3.45)); }
    for (const v of [v0 - 0.18, v1 + 0.18]) { solid(WHITE, 38.3, 41.9, v - 0.17, v + 0.17, Z(1), Z(2.75)); solid(WHITE, 35, 38.3, v - 0.17, v + 0.17, Z(1.5), Z(3.75)); }
  }
  // The name wall, with clipped hedges behind it, before the front of the hall.
  const FACE = 41.72, C = -13.45; solid(WHITE, FACE - 0.4, FACE, -20.3, -4.6, Z(1.6), Z(3.52)); solid(CAP, FACE - 0.44, FACE + 0.04, -20.34, -4.56, Z(3.52), Z(3.6));
  for (let v = -19.6; v < -5; v += 2.24) k.quad("concrete #a89d8e", at(FACE + 0.006, v, Z(2.6)), at(FACE + 0.006, v + 0.025, Z(2.6)), at(FACE + 0.006, v + 0.025, Z(3.52)), at(FACE + 0.006, v, Z(3.52)));
  soil(box(39.95, 41.3, -20.2, -4.7), 0.08); for (const [a, b] of [[-19.8, -17.6], [-16.9, -14.9], [-14.1, -12.7], [-12, -10], [-9.3, -7.1], [-6.6, -4.9]]) k.leafy([at(40.65, a).slice(0, 2), at(40.65, b).slice(0, 2)], { wide: 0.95, high: 1.0, m: BOX });
  strokes(k, "metal #5d564f", "IDAHO FALLS TEMPLE", 0.3, (u, h) => at(FACE + 0.03, C + u, Z(3.14) + h), { deep: 0.03, thick: 0.13 }); strokes(k, "metal #5d564f", "THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.135, (u, h) => at(FACE + 0.03, C + u, Z(2.92) + h), { deep: 0.025, thick: 0.15 });
  // The water wall: split granite in courses, bowed a little, under a rounded cap, with a sheet of water and a trough of small jets at its foot.
  const bow = (v) => 45.05 + 0.75 * (1 - ((v - C) / 6.9) ** 2), V0 = C - 6.85, V1 = C + 6.85, N = 44, dv = (V1 - V0) / N, lo = 1.12, hi = 2.52, rows = 8, dz = (hi - lo) / rows;
  for (let i = 0; i < N; i++) { const a = V0 + i * dv, b = a + dv; for (let j = 0; j < rows; j++) { const s = j % 2 ? dv / 2 : 0, o = 0.05 * roll(i * 7.1 + j * 13.7), z0 = Z(lo + j * dz), z1 = z0 + dz - 0.012, a1 = min(V1, a + s), b1 = min(V1, b + s - 0.012); if (b1 - a1 < 0.03) continue; const f = (v, z, e) => at(bow(v) + e, v, z), m = roll(i * 3 + j * 5) < 0.4 ? "stone #a3a7a3" : roll(i + j * 9) < 0.5 ? ROUGH : "stone #8b908e"; k.quad(m, f(a1, z0, 0.02 + o), f(b1, z0, 0.02 + o * 0.6), f(b1, z1, 0.02 + o * 0.7), f(a1, z1, 0.03 + o)); k.quad(m, f(a1, z1, 0.03 + o), f(b1, z1, 0.02 + o * 0.7), f(b1, z1, -0.06), f(a1, z1, -0.06)); }
    const c = [[0.02, hi], [0.13, hi + 0.03], [0.17, hi + 0.12], [0.1, hi + 0.21], [-0.12, hi + 0.24], [-3.0, hi + 0.24]]; for (let j = 0; j + 1 < c.length; j++) { const p = (v, [e, z]) => at(max(FACE, bow(v) + e), v, Z(z)); k.quad(GRANITE, p(a, c[j]), p(b, c[j]), p(b, c[j + 1]), p(a, c[j + 1])); }
    k.quad(ROUGH, at(bow(a) - 0.02, a, Z(0.8)), at(bow(b) - 0.02, b, Z(0.8)), at(bow(b) - 0.02, b, Z(hi)), at(bow(a) - 0.02, a, Z(hi)));
    // Water: thin bright lines that run down the stone.
    if (i % 2 === 0) for (let j = 0; j < 3; j++) { const v = a + dv * (0.2 + 0.7 * roll(i * 5 + j)), w = 0.02 + 0.03 * roll(i + j * 3), e = 0.1; k.quad("lamp #dbe8ee", at(bow(v) + e, v - w, Z(lo + 0.05)), at(bow(v) + e, v + w, Z(lo + 0.05)), at(bow(v) + e, v + w * 0.5, Z(hi - 0.05 - 0.5 * roll(i * 9 + j))), at(bow(v) + e, v - w * 0.5, Z(hi - 0.05 - 0.5 * roll(i * 9 + j)))); }
    k.quad(WATER, at(bow(a), a, Z(1.34)), at(46.75, a, Z(1.34)), at(46.75, b, Z(1.34)), at(bow(b), b, Z(1.34)));
    if (i % 2) { const v = a + dv / 2, h = 0.22 + 0.14 * roll(i * 11), g = (r, z) => [Array.from({ length: 5 }, (_, q) => W([46.3 + r * cos((q / 5) * TAU), v + r * sin((q / 5) * TAU)])), Z(1.34 + z)]; k.skin("lamp #eef6fa", [g(0.09, 0), g(0.05, h * 0.5), g(0.05, h * 0.8), g(0.01, h)]); }
  }
  solid(STEPS, 46.75, 47.15, V0 - 0.2, V1 + 0.2, Z(0.7), Z(1.44)); solid(STEPS, 47.15, 47.5, V0 - 0.2, V1 + 0.2, Z(0.7), Z(1.27)); for (const v of [V0 - 0.35, V1 + 0.05]) solid(STEPS, 44.9, 47.15, v, v + 0.3, Z(0.7), Z(1.44));
  for (const q of [-1, 1]) {
    // Granite blocks at both ends, and a round planter before each.
    const c = C + q * 8.05; solid(GRANITE, 41.72, 45.4, c - 0.95, c + 0.95, Z(0.7), Z(2.5)); solid("stone #b4b6b5", 41.72, 45.46, c - 1, c + 1, Z(2.5), Z(2.62));
    const [x, y] = W([46.6, C + q * 8.2]); k.lathe("concrete #d8d2c3", x, y, [[0.5, Z(1.12)], [0.56, Z(1.3)], [0.78, Z(1.9)], [0.86, Z(2.02)], [0.86, Z(2.1)], [0.76, Z(2.1)], [0.74, Z(1.98)]], 22, { cap: false }); k.lathe(SOIL, x, y, [[0.75, Z(1.99)], [0.01, Z(2.02)]], 14); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.62 * Math.sqrt((i + 0.5) / 16), p = [x + r * cos(a), y + r * sin(a)]; k.bush(...p, 0.15, 0.32 + 0.2 * roll(i), i % 3 ? PANSY[i % 4] : GREENS[i % 5], { z: Z(1.98), sides: 5, rings: 2 }); }
    // The raised white planters along the plaza's sides, with slim trees.
    const p = q > 0 ? [49.1, 55.9, -5.7, -4.6] : [49.3, 56.1, -20.3, -19.2]; k.curb([...ring(box(...p)), W([p[0], p[2]])], { m: WHITE, h: 0.62, thick: 0.22 }); for (const u of [p[0], p[1]]) for (const v of [p[2], p[3]]) { const g = k.ground(...W([u, v])); solid(WHITE, u - 0.115, u + 0.115, v - 0.115, v + 0.115, g - 0.1, g + 0.625); } k.area(SOIL, ring(box(p[0] + 0.1, p[1] - 0.1, p[2] + 0.1, p[3] - 0.1)), 0.52); for (let u = p[0] + 0.45; u < p[1] - 0.2; u += 0.42) for (const d of [0.32, 0.74]) { const s = W([u, p[2] + d]); k.bush(...s, 0.2, 0.32, PANSY[floor(u * 7 + d * 3) % 4], { z: k.ground(...s) + 0.5, sides: 5, rings: 2 }); }
  }
  // The steps from the street, with rails.
  solid(STEPS, 65.6, 66.0, -15.2, -9.4, Z(0.2), Z(1.0)); stairs(67.4, 65.9, -15.2, -9.4, 0.2, 1.0, 5); for (const v of [-14, -10.6]) rail([67.5, v], [65.8, v], Z(0.25), Z(1.05));
  for (const v of [-15.5, -9.1]) solid(WHITE, 65.4, 67.4, v - 0.2, v + 0.2, Z(0), Z(1.45));

  // ---- Walls, stairs, the pergola ----
  for (const w of plan.walls) { const [u] = mid(w), low = u < -45 ? 0.4 : 0.34, top = (x, y) => { let h = -9; for (const [a, b] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) h = max(h, k.ground(x + a, y + b)); return h + low; }; k.hold(w.map(W), top, { m: WHITE, cap: CAP, thick: 0.34, every: 3, deep: 1.6, joint: "concrete #a89d8e" }); }
  for (const v of [-16.4, -9.45]) { const a = W([-52.2, v]), b = W([-49.4, v]); k.stairs(a, b, 2.6, { m: STEPS, rail: STEEL, from: k.ground(...W([-53, v])) + 0.05, to: k.ground(...W([-48.6, v])) + 0.05 }); }
  { const a = W([4.8, -50.4]), b = W([4.9, -47.6]); k.stairs(a, b, 2.6, { m: STEPS, rail: STEEL, from: k.ground(...W([4.8, -51])) + 0.05, to: k.ground(...W([4.9, -46.9])) + 0.05 }); }
  { const g = k.ground(...W([-11.2, -46])) + 0.05, [u0, u1, v0, v1] = [-14.7, -7.7, -47.8, -44.7]; for (const u of [u0, (u0 + u1) / 2, u1]) for (const v of [v0, v1]) { solid(CAP, u - 0.17, u + 0.17, v - 0.17, v + 0.17, g - 0.2, g + 0.35); solid(CAP, u - 0.11, u + 0.11, v - 0.11, v + 0.11, g + 0.35, g + 2.55); } for (const v of [v0, v1]) solid(CAP, u0 - 0.5, u1 + 0.5, v - 0.09, v + 0.09, g + 2.55, g + 2.8); for (let u = u0 - 0.3; u < u1 + 0.35; u += 0.42) solid(CAP, u - 0.04, u + 0.04, v0 - 0.5, v1 + 0.5, g + 2.8, g + 2.98); for (let v = v0 - 0.3; v < v1 + 0.4; v += 0.38) solid(CAP, u0 - 0.5, u1 + 0.5, v - 0.025, v + 0.025, g + 2.98, g + 3.03); }

  // ---- Fence, benches, lamps, bins ----
  for (const f of plan.fences) if (!f.some((p) => p[1] > 60 && p[0] > 0)) fence(f, { wall: f[0][0] < 60 ? 0.42 : 0.2 });
  for (const [u, v] of plan.benches) {
    // A bench looks across its square, or away from the closest wall.
    const c = [[50.5, -59.5], [-48, -59.5], [50.5, 38], [-41, -12.5], [-30, -43.5], [9.5, -43.8], [-11, -46]].find(([a, b]) => hypot(a - u, b - v) < 6 && hypot(a - u, b - v) > 0.8), t = c ? atan2(c[1] - v, c[0] - u) : v < -34 && v > -37 ? -PI / 2 : u > 40 ? PI : 0, [x, y] = W([u, v]), turn = TURN + (t * 180) / PI + 90;
    const a = (turn * PI) / 180, f = (p, q, z) => [x + p * cos(a) - q * sin(a), y + p * sin(a) + q * cos(a), k.ground(x, y) + 0.05 + z], IR = "metal #3a3d3e";
    for (const p of [-0.78, 0.78]) { k.bar(IR, f(p, -0.24, 0), f(p, -0.2, 0.44), 0.045); k.bar(IR, f(p, 0.3, 0), f(p, 0.2, 0.44), 0.045); k.bar(IR, f(p, 0.2, 0.42), f(p, 0.36, 0.9), 0.045); k.bar(IR, f(p, -0.26, 0.64), f(p, 0.27, 0.66), 0.04); k.bar(IR, f(p, -0.24, 0.42), f(p, -0.26, 0.64), 0.04); }
    for (let i = 0; i < 7; i++) k.bar("metal #5b5a57", f(-0.8, -0.22 + i * 0.07, 0.45), f(0.8, -0.22 + i * 0.07, 0.45), 0.05, 0.02); for (let i = 0; i < 6; i++) k.bar("metal #5b5a57", f(-0.8, 0.22 + i * 0.024, 0.52 + i * 0.075), f(0.8, 0.22 + i * 0.024, 0.52 + i * 0.075), 0.02, 0.05);
  }
  for (const [u, v] of plan.lamps) if (v < 75 && v > -79) lampAt(u, v);
  for (const [u, v] of plan.bins) if (v > -79 && v < 60) { const [x, y] = W([u, v]); k.post("metal #35393b", x, y, [[0.26, 0.02], [0.28, 0.8], [0.3, 0.84], [0.24, 0.96], [0.1, 1]], 12); }
  // Black bollards with small lights around the round of the plaza.
  for (const [u, v] of [[56.6, -15.6], [56.6, -9.4], [58.6, -5.4], [58.6, -19.6]]) { const [x, y] = W([u, v]); k.post(IRON, x, y, [[0.14, 0], [0.14, 0.6]], 4); k.post("lamp #ffe9c4", x, y, [[0.1, 0.6], [0.1, 0.72]], 4); k.post(IRON, x, y, [[0.16, 0.72], [0.15, 0.78], [0.02, 0.92]], 4); }
}
k.save(file, { crease: 50 });
