// The gardens of the Laie Hawaii Temple, from its doors to the gate: the half-circle terrace with its fountain, the four pools that step down the hill, the court with the large fountain, pergolas and lanterns, the name stone and the fence.
// Every level, wall, pool, hedge, flight of steps and pergola is where the public 2020 laser scan has it, with the pools' outlines from OpenStreetMap. How they look follows openly licensed photos on Wikimedia Commons from 1921 to 2023.
// Typical, not recorded: which flowers grow where, the figures in the relief above the pools, and the exact number of benches and path lights.
//   node site/scripts/art/laie-temple-grounds.mjs OUT.glb   Run laie-ground.mjs before it, and laie-ground.mjs --floors after `npm run landmark`.
import { strokes } from "./deco-letters.mjs";
import { COURT, en, GARDEN, LAIE, land, onTerrace, POOLS, ROUND, TERRACE, TURN, uv, zero } from "./laie.mjs";
import { rect, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/laie-temple-grounds.mjs OUT.glb");
const ZERO = zero(), k = grounds(...LAIE, { land: (z, x, y) => { const [u, v] = uv([x, y]); return land(max(-34, min(222, u)), max(-49, min(55, v))) - ZERO; } }), Z = (h) => h - ZERO;
const E = (list) => list.map(en), at = (u, v) => en([u, v]), G = (u, v) => land(u, v) - ZERO, flat = (h) => () => Z(h);
/** A box along the temple's axes, between two heights. */
const box = (m, u, v, w, d, low, high) => k.prism(m, rect(...at(u, v), w, d, TURN), low, high, { base: true });
const arc = (r, from, to, step = 1.2) => { const n = max(2, Math.ceil((abs(to - from) * r) / step)); return Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [ROUND.u + r * cos(a), r * sin(a)]; }); };
const LAWN = "dull #5b7f3a", WALK = "stone #d3cbbb", JOINT = "stone #b9b0a0", PINK = "stone #cdbfae", WHITE = "paint #efece4", TRIM = "paint #f6f4ee", TILE = "paint #d9ebe6", WATER = "metal #6fd3d8", DEEP = "paint #59c3c9", FOAM = "paint #f4fafb", GREEN = "metal #1f4a3c", IRON = "metal #24282a", TAN = "paint #c49a5c";
const HEDGE = "paint #3c6330", DARK = "paint #2f5230", LIME = "paint #8fa03c", GOLD = "paint #bfa63c", TI = "paint #6b2630", CROTON = ["paint #b9862f", "paint #a8542c", "paint #7f9a35", "paint #c9a83a"], RED = ["paint #cf3a2e", "paint #d8542f", "paint #b92f33"], MIX = ["paint #e2b52f", "paint #cf3a2e", "paint #f3efe6", "paint #d97aa0"];

// ---- Lawns ----

const temple = (u, v) => u < 22.4 && u > -22.4 && v > -42 && v < 44.2 && (u > -13 || v > 1), corridor = (u, v) => (u > 51.4 && u < 140 && abs(v) < 12) || (u > 139 && u < 209 && abs(v) < 31), wet = (u, v) => (abs(v) < 3.6 && u > 51 && u < 130.5) || (abs(u - 176.2) < 8.5 && abs(v) < 16.6);
k.area((x, y) => { const [u, v] = uv([x, y]); return temple(u, v) || corridor(u, v) || onTerrace(u, v, 0.4) ? null : LAWN; }, E(GARDEN), 0.05, { cell: 1.3 });
// Between the hedges and the walks the grass lies a little lower, so that it fills every gap and covers nothing.
k.area((x, y) => { const [u, v] = uv([x, y]); const near = corridor(u, v) || corridor(u, v - 2) || corridor(u, v + 2) || corridor(u - 2, v) || corridor(u + 2, v) || (u > -27 && u < 25); return near && !wet(u, v) && !onTerrace(u, v, -1.4) ? LAWN : null; }, E(GARDEN), -0.05, { cell: 1.3 });

// ---- Before the doors ----

const FRONT = (v0, v1) => [[22.6, v0], [29, v0], [29, v1], [22.6, v1]];
for (const s of [-1, 1]) {
  // White walls hold a bed of flowering shrubs on both sides of the steps.
  const r = FRONT(...(s > 0 ? [7.6, 21] : [-21, -7.6])); k.cover(E(r), { m: ["paint #4f7a39", "paint #64883d", "paint #7f8c3a"], step: 1.1, high: 0.45, level: (x, y) => Z(10.95) }); k.hold(E([[29.3, s * 2.4], [29.3, s * 21.3], [22.6, s * 21.3]]), Z(11.05), { m: WHITE, cap: TRIM, thick: 0.34, every: 6, deep: 0.8 });
  for (const [u, v, a, h] of [[27, 4.2, 0.9, 1.3], [26.6, 8.6, 1.2, 1.9], [27.2, 11.6, 1.35, 2.1], [26.4, 15, 1.2, 1.8], [27.4, 18.4, 1.3, 1.7], [24.6, 12.8, 1.1, 1.6], [24.8, 19.6, 1.1, 1.8]]) if (u > 29 || v > 7.6) for (let i = 0; i < 3; i++) k.bush(...at(u + 0.5 * cos(i * 2.1 + v), s * v + 0.5 * sin(i * 2.1 + v)), a * 0.8, h * (0.8 + 0.1 * i), CROTON[floor(roll(u * 3 + v * s + i) * 4)], { z: Z(10.9), sides: 9 });
  for (const v of [3.9, 6.2]) k.bush(...at(30.2, s * v), 0.75, 1.1, CROTON[(v * 2) % 4 | 0], { z: Z(TERRACE), sides: 9 });
  k.area(WALK, E(s > 0 ? [[22.6, 21.6], [24.6, 21.6], [24.6, 30], [22.6, 30]] : [[22.6, -30], [24.6, -30], [24.6, -21.6], [22.6, -21.6]]), 0.1, { cell: 2 });
}
k.stairs(at(31.3, 0), at(29, 0), 4.2, { from: Z(TERRACE) + 0.08, to: Z(11.3), m: "stone #d9d5ca" }); for (const s of [-1, 1]) { const p = (u, h) => [...at(u, s * 1.95), h]; k.bar(GREEN, p(31.2, Z(11.3)), p(29.1, Z(12.2)), 0.05); for (const u of [31.2, 29.1]) k.bar(GREEN, p(u, u > 30 ? Z(10.4) : Z(11.3)), p(u, u > 30 ? Z(11.3) : Z(12.2)), 0.05); }

// ---- The half-circle terrace ----

const T = flat(TERRACE), half = [[24, -ROUND.r], ...arc(ROUND.r, -PI / 2, PI / 2), [24, ROUND.r]];
k.area(LAWN, E([[29.4, -ROUND.r + 0.2], ...arc(ROUND.r - 0.2, -PI / 2, PI / 2), [29.4, ROUND.r - 0.2]]), 0.05, { level: T, cell: 2.5 });
k.walk(E([[32.3, -20], [32.3, 20]]), 1.9, { m: "stone #dcc7ab", h: 0.09, joint: JOINT, level: T });
k.hold(E(half.slice(1, -1)), Z(10.62), { m: WHITE, cap: TRIM, thick: 0.4, every: 4, deep: 0.6, foot: (x, y) => { const [u, v] = uv([x, y]), l = hypot(u - ROUND.u, v) || 1; return G(ROUND.u + ((u - ROUND.u) / l) * 21.6, (v / l) * 21.6); } });
for (const s of [-1, 1]) k.hold(E([[24, s * ROUND.r], [ROUND.u, s * ROUND.r]]), Z(10.62), { m: WHITE, cap: TRIM, thick: 0.4, every: 4, deep: 1.6 });
// A clipped hedge hides the wall from below, and dark red ti plants stand along its top.
for (const s of [-1, 1]) { const line = arc(ROUND.r + 0.75, s * 0.125, s * 1.5, 1), low = (x, y) => { const [u, v] = uv([x, y]); return G(u, v); }; k.leafy(E(line), { wide: 1.1, high: 3.35, m: HEDGE, level: low }); k.leafy(E(arc(ROUND.r - 0.85, s * 0.02, s * 1.55, 0.9)), { wide: 1, high: 1.15, m: DARK, level: T }); for (const [u, v] of arc(ROUND.r - 0.25, s * 0.13, s * 1.5, 0.62)) k.bush(...at(u, v), 0.42, 0.65, TI, { z: Z(TERRACE + 0.75), sides: 6, rings: 3 }); }
// The upper fountain: a pool with notched corners, and a tiled pedestal with a jet.
const UP = [[34.2, -7.6], [38.6, -7.4], [40.8, -5.6], [42.1, -3], [42.4, 0], [42.1, 3], [40.8, 5.6], [38.6, 7.4], [34.2, 7.6], [34.2, 4.4], [35.2, 4.4], [35.2, -4.4], [34.2, -4.4]];
k.area(WATER, E(UP), 0.13, { level: T, cell: 5 }); k.curb(E([...UP, UP[0]]), { m: TRIM, h: 0.24, thick: 0.42, level: T }); for (const s of [-1, 1]) k.flowers(E(s > 0 ? [[34, 8.2], [39, 8], [41.6, 6], [42.6, 6.6], [39.6, 9], [34, 9.2]] : [[34, -9.2], [39.6, -9], [42.6, -6.6], [41.6, -6], [39, -8], [34, -8.2]]), { colors: RED, level: T, step: 0.6, edge: null });
box(TRIM, 38.6, 0, 1.7, 1.7, Z(10.4), Z(10.75)); box(TILE, 38.6, 0, 1.25, 1.25, Z(10.75), Z(11.75)); box("paint #2f6f6a", 38.6, 0, 1.45, 1.45, Z(11.75), Z(12.3)); for (const a of [0, 1, 2, 3]) for (const q of [-0.36, 0, 0.36]) { const n = [[1, 0], [0, 1], [-1, 0], [0, -1]][a]; box(q ? GOLD : "paint #e9e4d2", 38.6 + n[0] * 0.725 + n[1] * q, n[1] * 0.725 - n[0] * q, 0.22, 0.22, Z(11.92), Z(12.14)); }
/** Water that shoots up and falls back in white. */
function jet(u, v, base, high, r = 0.16, seed = 1) { const p = at(u, v); k.lathe(FOAM, ...p, [[r, Z(base)], [r * 1.25, Z(base + high * 0.3)], [r * 0.8, Z(base + high * 0.7)], [r * 0.35, Z(base + high * 0.92)], [0.01, Z(base + high)]], 6); for (let i = 0; i < 3; i++) { const a = roll(seed + i) * TAU, q = r * (1.6 + roll(seed * 3 + i)), f = (t) => { const [x, y] = [p[0] + q * t * cos(a), p[1] + q * t * sin(a)]; return [x, y, Z(base) + high * 0.8 * (1 - (2 * t - 1) ** 2) * (1 - 0.3 * roll(i + seed)) + 0.02]; }; for (let j = 0; j < 5; j++) k.bar(FOAM, f(0.3 + j * 0.14), f(0.3 + (j + 1) * 0.14), 0.05); } }
box("metal #3a4c49", 38.6, 0, 0.9, 0.9, Z(12.3), Z(12.42)); jet(38.6, 0, 12.4, 1.8, 0.11, 4); for (let i = 0; i < 5; i++) jet(38.6 + 0.3 * cos(i * 1.26), 0.3 * sin(i * 1.26), 12.4, 1.1, 0.05, i);

// ---- The walks beside the pools ----

for (const s of [-1, 1]) {
  k.walk(E([[24, s * 26.4], [ROUND.u, s * 26.2], ...arc(26.2, s * 1.45, s * 0.62, 2), [54.6, s * 11], [55.2, s * 7.95]]), 2.2, { m: WALK, h: 0.1, joint: JOINT });
  k.leafy(E([[26, s * 28.6], [ROUND.u, s * 28.5], ...arc(28.5, s * 1.45, s * 0.6, 1.5), [57, s * 13.2]]), { wide: 0.9, high: 0.6, m: LIME }); k.leafy(E([[26, s * 29.6], ...arc(29.4, s * 1.4, s * 0.62, 1.6)]), { wide: 0.7, high: 0.4, m: DARK });
  POOLS.forEach((p, i) => {
    const h = flat(p.up), a = i ? p.from + 0.2 : 53.4, b = i < 3 ? p.to - 0.1 : 130, v = s * 7.95, next = POOLS[i + 1];
    k.walk(E([[a, v], [b, v]]), 2.3, { m: WALK, h: 0.06, joint: JOINT, every: 1.9, level: h });
    // Steps down to the next level, with rails.
    if (next) k.stairs(at(p.to - 0.2, v), at(next.from + 0.3, v), 2.3, { from: Z(p.up) + 0.06, to: Z(next.up) + 0.06, m: "stone #cfc8b9", rail: GREEN }); else k.stairs(at(129.9, v), at(133.6, v), 3, { from: Z(p.up) + 0.06, to: Z(3.75) + 0.06, m: "stone #cfc8b9", rail: GREEN });
    // Red flowers on the outer side of the walk, and a golden hedge behind them.
    k.flowers(E([[a + 0.4, s * 9.2], [b - 0.4, s * 9.2], [b - 0.4, s * 9.95], [a + 0.4, s * 9.95]]), { colors: RED, step: 0.4, level: h, edge: null, high: 0.3 }); k.leafy(E([[a + 0.2, s * 10.75], [b, s * 10.75]]), { wide: 1.15, high: 0.66, m: i % 2 ? LIME : GOLD, level: h });
    // Grass, then round bushes that crowd where the water steps down.
    k.area(LAWN, E([[a - 0.2, s * 4.5], [b + 0.2, s * 4.5], [b + 0.2, s * 6.8], [a - 0.2, s * 6.8]]), 0.03, { level: h, cell: 5 });
    for (const [q, r, t] of [[b - 1.6, 1.25, 1.35], [b - 4.3, 1.2, 1.25], [b - 7, 1.05, 1.1], [a + 2.6, 1.05, 1.1], [(a + b) / 2, 0.95, 0.95]]) k.bush(...at(q, s * 5.75), r, t, roll(q) < 0.25 ? "paint #6f8f36" : roll(q + 1) < 0.5 ? DARK : HEDGE, { z: Z(p.up), sides: 16, rings: 7 });
    for (let u = a + 3; u < b - 1; u += 7.5) k.bollard(...at(u, s * 9.35), { m: GREEN, z: Z(p.up) }); k.bench(...at((a + b) / 2 + 1, s * 9.4), TURN + (s > 0 ? 180 : 0), { wood: WHITE, iron: TRIM });
    k.flowers(E([[a + 0.1, s * 3.35], [b - 0.1, s * 3.35], [b - 0.1, s * 4.4], [a + 0.1, s * 4.4]]), { colors: i % 2 ? RED : ["paint #cf3a2e", "paint #7a2a33"], step: 0.42, level: h, edge: TRIM, high: 0.32 });
  });
}

// ---- The four pools ----

/** A sheet of water that falls over an edge, in thin white streaks. */
const fall = (u, v0, v1, top, low) => { const f = (v, z, o) => [...at(u + o, v), Z(z)]; k.quad("paint #a9dfe0", f(v0, low, 0.05), f(v1, low, 0.05), f(v1, top, 0.02), f(v0, top, 0.02)); for (let v = v0 + 0.06; v < v1; v += 0.13) { const w = 0.02 + 0.03 * roll(v * 9 + u); k.quad(FOAM, f(v, low, 0.08), f(v + w, low, 0.08), f(v + w, top, 0.05), f(v, top, 0.05)); } };
POOLS.forEach((p, i) => {
  const h = flat(p.up), r = [[p.from, -2.55], [p.to - 0.35, -2.55], [p.to - 0.35, 2.55], [p.from, 2.55]];
  k.area(DEEP, E(r), 0.0, { level: flat(p.up - 0.25), cell: 5 }); k.area(WATER, E(r), 0.05, { level: h, cell: 5 });
  for (const s of [-1, 1]) box(TRIM, (p.from + p.to) / 2, s * 2.88, p.to - p.from + 0.1, 0.62, Z(p.up - 1.3), Z(p.up + 0.2));
  // The wall at the lower end, tiled on its face, with a lip where the water runs over.
  const low = i < 3 ? POOLS[i + 1].up : 3.8; for (const s of [-1, 1]) box(TILE, p.to, s * 2.4, 0.7, 3.4, Z(low - 0.4), Z(p.up + 0.2)); box(TILE, p.to, 0, 0.62, 1.5, Z(low - 0.4), Z(p.up + 0.03)); fall(p.to + 0.33, -0.68, 0.68, p.up + 0.06, low + 0.05);
  for (let v = -3; v <= 3.01; v += 0.5) if (abs(v) > 0.8) { const f = (q, z) => [...at(p.to + 0.36, q), Z(z)]; k.quad("paint #b7d3cd", f(v - 0.012, low), f(v + 0.012, low), f(v + 0.012, p.up + 0.18), f(v - 0.012, p.up + 0.18)); } for (let z = low + 0.35; z < p.up; z += 0.35) for (const s of [-1, 1]) { const f = (q, y) => [...at(p.to + 0.36, q), Z(y)]; const [a, b] = s > 0 ? [0.75, 3.4] : [-3.4, -0.75]; k.quad("paint #b7d3cd", f(a, z - 0.012), f(b, z - 0.012), f(b, z + 0.012), f(a, z + 0.012)); }
  // Two round white columns rise out of the next pool.
  if (i < 3) for (const s of [-1, 1]) { const b = POOLS[i + 1].up, q = at(p.to + 3.4, s * 1.85); k.lathe(TRIM, ...q, [[0.34, Z(b - 0.3)], [0.34, Z(b + 0.3)], [0.27, Z(b + 0.36)], [0.25, Z(b + 3.1)], [0.3, Z(b + 3.14)], [0.3, Z(b + 3.26)]], 16); k.lathe(IRON, ...q, [[0.09, Z(b + 3.26)], [0.09, Z(b + 3.42)], [0.33, Z(b + 3.72)], [0.33, Z(b + 3.8)]], 12); k.lathe("lamp #ffe2b0", ...q, [[0.27, Z(b + 3.8)], [0.2, Z(b + 3.86)], [0.02, Z(b + 3.88)]], 12); }
});
// Under the terrace the water begins at a carved relief between two pillars.
{ const u = 52.2; for (const s of [-1, 1]) { box(TILE, u - 0.3, s * 2.55, 1.3, 1.9, Z(7), Z(8.9)); box(TILE, u - 0.45, s * 2.2, 1.1, 1.3, Z(7), Z(10.2)); } box(TILE, u - 0.6, 0, 1, 4.7, Z(7), Z(11.35)); box(TRIM, u - 0.6, 0, 1.15, 4.9, Z(11.35), Z(11.5)); for (const s of [-1, 1]) { box(TRIM, u + 0.08, s * 1.85, 0.5, 0.62, Z(7.6), Z(11.65)); box(TRIM, u + 0.08, s * 1.85, 0.62, 0.74, Z(11.65), Z(11.8)); }
  const w = k.wall(TILE, at(u - 0.08, -1.45), at(u - 0.08, 1.45), Z(8.4), Z(11.2)); w.block("paint #b9d3cd", 0.1, 2.8, Z(8.9), Z(11.1), 0.02); for (const [a, b, c, d] of [[0, 0.1, Z(8.8), Z(11.2)], [2.8, 2.9, Z(8.8), Z(11.2)], [0, 2.9, Z(11.1), Z(11.2)], [0, 2.9, Z(8.8), Z(8.9)]]) w.block(TRIM, a, b, c, d, 0.08);
  // A bearded man lays his hands on a boy who kneels before him.
  const body = (q, z, tall, deep, wide = 1) => { const s = tall / 1.75, rows = [[0, 0.3, 1], [0.5, 0.26, 0.8], [0.95, 0.24, 0.9], [1.3, 0.29, 1], [1.42, 0.2, 0.8], [1.47, 0.08, 0.6], [1.56, 0.12, 0.9], [1.68, 0.11, 0.8], [1.76, 0.03, 0.4]]; k.skin(TRIM, rows.map(([h2, r, d]) => { const c = w.p(q, 0, 0); return [Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, y = sin(a) * r * s * wide * (0.9 + 0.2 * roll(i * 7 + h2)), x = cos(a) * deep * d; return [c[0] + w.n[0] * x + w.d[0] * y, c[1] + w.n[1] * x + w.d[1] * y]; }), z + h2 * s]; })); };
  body(1.75, Z(8.95), 1.95, 0.2, 1.1); body(0.98, Z(8.95), 1.15, 0.22, 1.2); k.bar(TRIM, w.p(1.5, Z(10.45), 0.14), w.p(1.2, Z(10.32), 0.24), 0.14); k.bar(TRIM, w.p(1.2, Z(10.32), 0.24), w.p(1, Z(10.12), 0.2), 0.11); k.bar(TRIM, w.p(1.98, Z(10.45), 0.14), w.p(1.7, Z(10.05), 0.26), 0.13); k.bar(TRIM, w.p(1.7, Z(10.05), 0.26), w.p(1.08, Z(10.1), 0.24), 0.1);
  fall(u + 0.36, -1.2, 1.2, 8.5, 7.85); box(TILE, u + 0.12, 0, 0.45, 2.7, Z(7), Z(8.48)); }

// ---- Down to the court ----

const C = flat(COURT);
{ // A bed in bands of color between the two flights of steps.
  k.area("dull #56412f", E([[130, -6.2], [139.6, -6.2], [139.6, 6.2], [130, 6.2]]), 0.06, { cell: 1.3 }); for (const [u, m, h, w] of [[131, TI, 0.75, 1], [132.3, GOLD, 0.6, 1.1], [133.7, HEDGE, 0.5, 1]]) k.leafy(E([[u, -6], [u, 6]]), { wide: w, high: h, m }); k.flowers(E([[134.6, -6], [136.2, -6], [136.2, 6], [134.6, 6]]), { colors: MIX, step: 0.42, band: 0.4 });
  for (const [u, m, h] of [[137.4, GOLD, 0.5], [138.6, HEDGE, 0.6]]) for (const s of [-1, 0, 1]) k.leafy(E(s ? [[u, s * 11], [u, s * 23]] : [[u, -6], [u, 6]]), { wide: 0.9, high: h, m });
  for (const s of [-1, 1]) { k.area(WALK, E(s > 0 ? [[133.4, 6.4], [140, 6.4], [140, 10], [133.4, 10]] : [[133.4, -10], [140, -10], [140, -6.4], [133.4, -6.4]]), 0.1, { cell: 1.3 }); for (const v of [5.7, 10.2]) { box(TRIM, 131.8, s * v, 3.4, 0.9, Z(3.2), Z(4.7)); k.cover(E(rect(131.8, s * v, 3, 0.6)), { m: [LIME, GOLD], step: 0.6, high: 0.5, level: flat(4.66) }); } } }
// Pale pink paving around the large pool.
const Q = 176.2, HW = 7.8, HV = 16, pool = (g) => { const w = HW + g, l = HV + g, c = 1.3; return [[Q - w, -l + c], [Q - w + c, -l], [Q + w - c, -l], [Q + w, -l + c], [Q + w, l - c], [Q + w - c, l], [Q - w + c, l], [Q - w, l - c]]; };
for (const s of [-1, 1]) { k.area(PINK, E(s < 0 ? [[164, -23], [Q, -23], [Q, -HV - 0.2], ...pool(0.2).slice(1, 2), pool(0.2)[0], pool(0.2)[7], pool(0.2)[6], [Q, HV + 0.2], [Q, 23], [164, 23]] : [[Q, -23], [188.6, -23], [188.6, 23], [Q, 23], [Q, HV + 0.2], ...pool(0.2).slice(5, 6), pool(0.2)[4], pool(0.2)[3], pool(0.2)[2], [Q, -HV - 0.2]]), 0.1, { level: C, cell: 2.5 }); }
for (let v = -21; v <= 21; v += 3) for (const [a, b] of abs(v) > HV + 0.4 ? [[164.1, 188.5]] : [[164.1, Q - HW - 0.6], [Q + HW + 0.6, 188.5]]) k.path(JOINT, E([[a, v], [b, v]]), 0.05, COURT - ZERO + 0.115 - G(170, 0));
k.area(DEEP, E(pool(0)), 0, { level: flat(COURT - 0.2), cell: 10 }); k.area(WATER, E(pool(0)), 0.12, { level: C, cell: 10 }); k.curb(E([...pool(0.22), pool(0.22)[0]]), { m: "stone #dcd3c5", h: 0.3, thick: 0.55, level: C });
for (const [v, n, r, h] of [[0, 34, 2.2, 3.1], [-9.6, 12, 1.6, 1.1], [9.6, 12, 1.6, 1.1]]) for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.4) / n); jet(Q + q * cos(a), v + q * sin(a), COURT + 0.12, h * (1.02 - 0.5 * (q / r) ** 1.5) * (0.82 + 0.3 * roll(i * 3 + v)), 0.17 + 0.09 * roll(i), i + v * 3); }
for (const u of [165, 187.6]) for (const v of [-11, -4, 4, 11]) { box(TRIM, u, v, 0.55, 2.1, Z(COURT + 0.42), Z(COURT + 0.55)); for (const q of [-0.75, 0.75]) box(TRIM, u, v + q, 0.45, 0.35, Z(COURT), Z(COURT + 0.42)); }
// Long beds on both sides, in rows of gold and green around flowers, with a lantern on a stone at each end.
for (const c of [157.3, 193.3]) {
  k.area("dull #56412f", E([[c - 4.6, -17.6], [c + 4.6, -17.6], [c + 4.6, 17.6], [c - 4.6, 17.6]]), 0.08, { level: C, cell: 5 });
  for (const [o, m, h] of [[-4, GOLD, 0.45], [4, GOLD, 0.45], [-2.9, HEDGE, 0.55], [2.9, HEDGE, 0.55]]) k.leafy(E([[c + o, -17.3], [c + o, 17.3]]), { wide: 1, high: h, m, level: C }); for (const o of [-17.3, 17.3]) k.leafy(E([[c - 3.8, o], [c + 3.8, o]]), { wide: 0.9, high: 0.5, m: HEDGE, level: C });
  k.leafy(E([[c, -11.8], [c, 11.8]]), { wide: 1.3, high: 0.95, m: LIME, level: C }); for (const o of [-1.6, 1.6]) k.flowers(E([[c + o - 0.75, -12], [c + o + 0.75, -12], [c + o + 0.75, 12], [c + o - 0.75, 12]]), { colors: o > 0 ? MIX : ["paint #d97aa0", "paint #f3efe6", "paint #cf3a2e"], step: 0.5, band: 0.38, level: C, edge: null });
  for (const v of [-14.4, 14.4]) lantern(c, v);
}
/** A tall black lantern with a white glass tube, on a stone with a fret. */
function lantern(u, v) {
  const g = COURT; box(TRIM, u, v, 2.3, 2.3, Z(g - 0.3), Z(g + 0.35)); box(WHITE, u, v, 2, 2, Z(g + 0.35), Z(g + 1.95)); box(TRIM, u, v, 2.2, 2.2, Z(g + 1.95), Z(g + 2.1));
  for (const [a, b] of [[[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]]]) { const w = k.wall(WHITE, at(u + a[0], v + a[1]), at(u + b[0], v + b[1]), Z(g), Z(g + 1)), y = (t) => Z(g + 0.7 + t); for (const [p, q, c, d] of [[0.2, 0.9, 0.75, 0.88], [0.2, 0.32, 0.2, 0.88], [0.2, 0.7, 0.2, 0.32], [0.58, 0.7, 0.2, 0.6], [1.1, 1.8, 0.75, 0.88], [1.68, 1.8, 0.2, 0.88], [1.3, 1.8, 0.2, 0.32], [1.3, 1.42, 0.2, 0.6]]) w.block(TAN, p, q, y(c), y(d), 0.03); }
  for (const [a, b] of [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]]) { box(IRON, u + a, v + b, 0.12, 0.12, Z(g + 2.1), Z(g + 4)); box(IRON, u + a * 0.72, v + b * 0.72, 0.09, 0.09, Z(g + 2.1), Z(g + 5)); } box(IRON, u, v, 1.1, 1.1, Z(g + 2.1), Z(g + 2.3)); k.lathe("lamp #fff4dc", ...at(u, v), [[0.2, Z(g + 2.3)], [0.2, Z(g + 3.2)]], 12); k.lathe(IRON, ...at(u, v), [[0.24, Z(g + 3.2)], [0.24, Z(g + 3.38)]], 12); k.lathe("lamp #fff4dc", ...at(u, v), [[0.2, Z(g + 3.38)], [0.2, Z(g + 4.6)]], 12); k.lathe(IRON, ...at(u, v), [[0.42, Z(g + 4.6)], [0.42, Z(g + 4.75)], [0.2, Z(g + 4.8)], [0.1, Z(g + 5.3)], [0.01, Z(g + 5.6)]], 8);
}
/** A white pergola along a line: two rows of square posts, beams over them, and a taller gate at its end. */
function pergola(line, { wide = 3, high = 3.45, gate } = {}) {
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], turn = TURN + (atan2(d[1], d[0]) * 180) / PI, p = (t, o) => at(a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o), many = max(1, Math.round(L / 2.6)), top = Z(COURT + high);
    for (let j = 0; j <= many; j++) for (const o of [-1, 1]) k.prism(TRIM, rect(...p((L * j) / many, (o * (wide - 0.5)) / 2), 0.32, 0.32, turn), Z(COURT - 0.3), top - 0.3); for (const o of [-1, 1]) k.prism(TRIM, rect(...p(L / 2, (o * (wide - 0.5)) / 2), L + 0.7, 0.4, turn), top - 0.32, top, { base: true }); const bars = Math.round(L / 0.65); for (let j = 0; j <= bars; j++) k.prism(WHITE, rect(...p((L * j) / bars, 0), 0.14, wide + 0.5, turn), top, top + 0.16, { base: true }); }
  if (gate) { const [u, v] = gate, t = Z(COURT + 3.95); for (const [a, b] of [[-1.6, -1.4], [1.6, -1.4], [-1.6, 1.4], [1.6, 1.4]]) box(TRIM, u + a, v + b, 0.62, 0.62, Z(COURT - 0.3), t - 0.35); box(TRIM, u, v, 4.1, 3.7, t - 0.4, t); box(WHITE, u, v, 3.2, 2.8, t, t + 0.28); }
}
for (const s of [-1, 1]) {
  pergola([[144, s * 15.4], [144, s * 26.6], [157.4, s * 26.6]], { gate: [144, s * 13.4] }); pergola([[206.4, s * 16], [206.4, s * 24], [204, s * 29.4], [195.8, s * 29.4]], { wide: 3.6, gate: [206.4, s * 14] });
  // Paths under the pergolas and out to the gates.
  k.area(WALK, E(s > 0 ? [[139.8, 7], [164, 7], [164, 10.4], [146, 10.4], [146, 28.2], [142.2, 28.2], [142.2, 10], [139.8, 10]] : [[139.8, -7], [139.8, -10], [142.2, -10], [142.2, -28.2], [146, -28.2], [146, -10.4], [164, -10.4], [164, -7]]), 0.13, { cell: 2.5, level: (x, y) => { const [u] = uv([x, y]); return u < 146 ? max(C(), G(...uv([x, y]))) : C(); } });
  k.area(WALK, E(s > 0 ? [[188.6, 7.6], [217, 7.6], [217, 10.6], [208.4, 10.6], [208.4, 31.2], [194.8, 31.2], [194.8, 27.6], [204.4, 27.6], [204.4, 10.6], [188.6, 10.6]] : [[188.6, -7.6], [188.6, -10.6], [204.4, -10.6], [204.4, -27.6], [194.8, -27.6], [194.8, -31.2], [208.4, -31.2], [208.4, -10.6], [217, -10.6], [217, -7.6]]), 0.13, { cell: 2.5 });
  for (const [u, v] of [[150, 21.5], [153, 23.6], [200, 21.5], [198.6, 25.4], [201.8, 24.4]]) for (let i = 0; i < 3; i++) k.bush(...at(u + cos(i * 2.2), s * v + sin(i * 2.2)), 1, 1.2 + 0.3 * roll(u + i), [HEDGE, "paint #6d8e39", CROTON[1]][i], { sides: 9 });
  k.area(LAWN, E(s > 0 ? [[146.2, 18.4], [164, 18.4], [164, 23], [146.2, 23]] : [[146.2, -23], [164, -23], [164, -18.4], [146.2, -18.4]]), 0.06, { level: C, cell: 5 }); k.area(LAWN, E(s > 0 ? [[188.6, 10.6], [204.4, 10.6], [204.4, 23], [188.6, 23]] : [[188.6, -23], [204.4, -23], [204.4, -10.6], [188.6, -10.6]]), 0.055, { level: C, cell: 5 });
}
k.area(LAWN, E([[146, -7], [164, -7], [164, 7], [146, 7]]), 0.055, { level: C, cell: 5 }); k.area(LAWN, E([[188.6, -7.6], [205, -7.6], [205, 7.6], [188.6, 7.6]]), 0.055, { level: C, cell: 5 });
// A white flagpole.
k.post(TRIM, ...at(140.8, 12), [[0.45, -0.2], [0.45, 0.2], [0.14, 0.25], [0.12, 8], [0.06, 19]], 10); k.post("gold #d8b04a", ...at(140.8, 12), [[0.04, 19], [0.14, 19.12], [0.01, 19.27]], 8);

// ---- The name stone, the fence and the hedge along the street ----

{ const u = 207.6; box("stone #cfccc4", u, 0, 1, 9.8, Z(2.6), Z(4.95)); box("stone #dedbd3", u, 0, 1.2, 10.1, Z(4.95), Z(5.08)); const w = k.wall("stone #cfccc4", at(u + 0.5, -4.9), at(u + 0.5, 4.9), Z(2.6), Z(4.9)); const put = (z) => (a, b) => w.p(4.9 + a, Z(z) + b, 0.03); strokes(k, IRON, "THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.27, put(4.4), { gap: 0.2 }); strokes(k, IRON, "LAIE HAWAII TEMPLE", 0.27, put(3.92), { gap: 0.24 });
  k.flowers(E([[u + 0.9, -5.6], [u + 2.6, -5.6], [u + 2.6, 5.6], [u + 0.9, 5.6]]), { colors: ["paint #d97aa0", "paint #f3efe6", "paint #cf3a2e"], step: 0.42, band: 0.42 }); for (const [o, m, h] of [[3.4, GOLD, 0.45], [4.6, HEDGE, 0.55], [-1.2, HEDGE, 1]]) k.leafy(E([[u + o, -6.4], [u + o, 6.4]]), { wide: 0.95, high: h, m }); }
const gap = (x, y) => { const [u, v] = uv([x, y]); return u > 214 && abs(abs(v) - 9.1) < 1.9; };
for (const l of [[[199, -40.4], [217, -40.4]], [[217.6, -40.4], [217.6, 40.45]], [[217, 40.4], [199, 40.4]]]) k.fence(E(l), { high: 1.75, every: 5.05, bars: 0.24, stone: TRIM, iron: IRON, postHigh: 1.95, postWide: 0.62, skip: gap });
for (let v = -40.4; v <= 40.5; v += 5.05) if (!gap(...at(217.6, v))) { const p = at(217.6, v); k.post(IRON, ...p, [[0.04, 2.05], [0.04, 2.35], [0.34, 2.4], [0.3, 2.62], [0.16, 2.78], [0.02, 2.84]], 10); k.post("lamp #ffe2b0", ...p, [[0.12, 2.28], [0.2, 2.39]], 8); }
for (const s of [-1, 1]) for (const [a, b] of [[0.4, 7], [11.2, 40.2]]) { k.leafy(E([[218.55, s * a], [218.55, s * b]]), { wide: 0.8, high: 0.9, m: DARK }); k.leafy(E([[216.4, s * a], [216.4, s * b]]), { wide: 1, high: 0.55, m: LIME }); }

// ---- Around the temple ----

k.walk(E([[-25.4, -40], [-25.4, 49]]), 1.8, { m: WALK, h: 0.1, joint: JOINT }); k.walk(E([[-25.4, 49], [20.5, 49], [25, 44], [25, 27.4]]), 1.8, { m: WALK, h: 0.1, joint: JOINT }); k.walk(E([[25, -27.4], [25, -44.6], [-25.4, -44.6], [-25.4, -40]]), 1.8, { m: WALK, h: 0.1, joint: JOINT });
for (const s of [-1, 1]) for (let v = 23; v < 41; v += 2.3) for (let i = 0; i < 2; i++) k.bush(...at(19.6 + i * 1.5, s * v + i), 1, 1.3 + 0.5 * roll(v * s + i), [HEDGE, CROTON[0], "paint #6d8e39", CROTON[3], DARK][floor(roll(v * 7 + i + s) * 5)], { sides: 9 });
for (let u = -21; u < -14; u += 2.2) for (let v = -20; v < -4; v += 2.6) if (roll(u * 3 + v) < 0.6) k.bush(...at(u, v), 1, 1.4, [HEDGE, "paint #6d8e39", TI][floor(roll(u + v * 3) * 3)], { sides: 9 });
for (const s of [-1, 1]) for (const u of [33.6]) for (const v of [3, 9, 15]) k.bollard(...at(u, s * v), { m: GREEN, z: Z(TERRACE) });
k.save(out);
