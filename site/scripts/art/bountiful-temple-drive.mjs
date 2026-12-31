// The round drive before the Bountiful Utah Temple: bands of pale paving, two crescent lawns with their beds, the round court that is open to the parking below, and the two ramps that curve down to it.
// The layout follows OpenStreetMap and the public domain USDA NAIP aerial photo of 2024, and the depths the public domain USGS 3DEP laser scan of 2013. The railing with circles and the white court with its short columns follow openly licensed photos listed in SOURCES.md. The two small buildings on the parking deck are plain blocks on purpose.
// Typical, not recorded: which plant stands where, and the lamps.
//   node site/scripts/art/bountiful-temple-drive.mjs OUT.glb   after bountiful-ground.mjs
import { arc, AT, at, C, COURT, RAMPS } from "./bountiful.mjs";
import { GREEN, LEAF, park, railing } from "./bountiful-parts.mjs";
import { gon, inside, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { abs, atan2, ceil, cos, floor, hypot, max, min, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-temple-drive.mjs OUT.glb");
const k = park(AT), g = k.ground, Z = k.level, PANEL = "paint #e6e3da", CAP = "stone #f1eee6", CURB = "stone #c9c3b6", SOIL = "dull #7a5a44", JOINT = "stone #b5b0a4", BERRY = "planting #6b3440", GOLD = "planting #9a8a3c", PINK = ["planting #b8486a", "planting #c9708a", "planting #a63a58"];
const onRamp = (r, a) => RAMPS.some(({ r0, r1, line }) => { const lo = min(line[0][0], line.at(-1)[0]), hi = max(line[0][0], line.at(-1)[0]), v = a > 270 ? a - 360 : a; return r > r0 - 0.05 && r < r1 + 0.05 && v > lo && v < hi; });
/** A piece of a ring, cut into short pieces, at the level of the drive. North of it the deck falls a little. */
const H = (x, y) => max(g(x, y) + 0.12, Z(-1.2)), ring = (m, r0, r1, a, b, h = 0, step = 5) => { const n = max(1, ceil(abs(b - a) / step)), parts = max(1, ceil((r1 - r0) / 4)); for (let i = 0; i < n; i++) for (let j = 0; j < parts; j++) { const [q, t] = [i, i + 1].map((v) => a + ((b - a) * v) / n), [e, f] = [j, j + 1].map((v) => r0 + ((r1 - r0) * v) / parts), p = (r, d) => { const s = at(r, d); return [...s, H(...s) + h]; }; const mm = typeof m === "function" ? m((e + f) / 2, (q + t) / 2) : m; if (mm) k.quad(mm, p(e, q), p(f, q), p(f, t), p(e, t)); } };

// ---- Paving, in bands around the court ----

const LIGHT = ["stone #d3d0c6", "stone #cfccc2", "stone #d6d3ca"], TAN = "stone #d9c8b0", tone = (r, a) => LIGHT[(floor(a / 10) + floor(r)) % 3];
ring(LIGHT[1], 8, 25.1, -18, 158, -0.05); ring(TAN, COURT.r + 0.55, 8.1, 0, 360); ring(tone, 8.1, 10.9, 0, 360);
ring(tone, 10.9, 17.7, 60, 90, -0.01); ring(tone, 10.9, 17.7, 242, 304, -0.01); ring(tone, 17.7, 21.5, 0, 360); ring(tone, 21.5, 25.1, 0, 360);
// Beyond the ramps: the outer band of the drive, and the tan walks beside them.
for (const [a, b] of [[159.2, 340.8]]) { ring(tone, 25.1, 28.3, a, b); ring((r, q) => (q > 236 && q < 304 ? tone(r, q) : TAN), 28.3, 31.4, a, b); }
ring(TAN, 29.9, 33, 94, 162); ring(TAN, 30.1, 31.6, -21, 43); ring("stone #d8d5cb", 31.3, 36.2, 230, 310, 0.02); ring("stone #a9aeb0", 25.1, 35.6, 46, 91.5, -0.01); ring("stone #d8d5cb", 31.4, 34.4, -44, -6, 0.01); ring("stone #a9aeb0", 21.5, 25.1, 50, 92, 0.012); ring("stone #a9aeb0", 17.7, 21.5, 58, 84, 0.012);
// Joints across the bands, and thin lines around them.
for (let a = 0; a < 360; a += 7.5) for (const [r0, r1] of [[8.1, 10.9], [17.7, 25.1], [25.1, 31.3]]) { if (r0 > 25 && (a < 160 || a > 340)) continue; const [p, q] = [at(r0, a), at(r1, a)], d = at(1, a + 90, [0, 0]), z = (s, v) => [s[0] + d[0] * v, s[1] + d[1] * v, H(...s) + 0.015]; if ((a > 50 && a < 92 && r0 > 17) || onRamp((r0 + r1) / 2, a)) continue; k.quad(JOINT, z(p, -0.02), z(q, -0.02), z(q, 0.02), z(p, 0.02)); }
for (const r of [8.1, 21.5]) ring(JOINT, r - 0.025, r + 0.025, r > 20 ? 92 : 0, r > 20 ? 410 : 360, 0.016); ring(JOINT, 25.07, 25.13, 162, 338, 0.016); ring(JOINT, 28.27, 28.33, 162, 338, 0.016);
// ---- The two crescents: lawn inside, a bed of shrubs along the outside, pink flowers at the inner edge ----

const flower = (deg, r, n, wide = 2.4) => { for (let i = 0; i < n; i++) { const p = at(r + roll(i * 3.1 + deg) * 0.9, deg + (roll(i * 1.7 + deg) - 0.5) * wide * 5.2); k.bush(...p, 0.34 + 0.16 * roll(i), 0.4 + 0.15 * roll(i * 5), PINK[i % 3], { z: H(...p) + 0.03, sides: 6, rings: 3 }); } };
for (const [a, b] of [[91, 242], [-56, 60]]) {
  const inner = [], outer = []; for (let q = a; q <= b + 0.01; q += (b - a) / 40) { const t = min(1, (q - a) / 9, (b - q) / 9), e = 1.6 * (1 - Math.sqrt(max(0, 1 - (1 - t) ** 2))); inner.push(at(10.95 + e, q)); outer.push(at(17.55 - e, q)); }
  const mid = Array.from({ length: 41 }, (_, i) => at(14.5, a + 2 + ((b - a - 4) * i) / 40));
  for (let i = 0; i < 40; i++) { const z = (p, h) => [...p, H(...p) + h]; k.quad(i % 4 < 2 ? "lawn #5f8442" : "lawn #587d3e", z(inner[i], 0.05), z(mid[i], 0.07), z(mid[i + 1], 0.07), z(inner[i + 1], 0.05)); k.quad(SOIL, z(mid[i], 0.06), z(outer[i], 0.08), z(outer[i + 1], 0.08), z(mid[i + 1], 0.06)); }
  k.curb([...inner, ...[...outer].reverse(), inner[0]], { m: CURB, h: 0.16, thick: 0.2, level: H });
  for (let i = 0; i < (b - a) * 1.25; i++) { const q = a + 4 + (b - a - 8) * roll(i * 1.31 + a), r = 15.1 + 1.9 * roll(i * 2.7 + a), p = at(r, q), m = [...LEAF, GOLD, BERRY, "planting #8c7a45", LEAF[2]][floor(roll(i * 4.9) * 8)]; k.bush(...p, 0.42 + 0.34 * roll(i * 3.7), 0.4 + 0.5 * roll(i * 5.3), m, { z: H(...p) + 0.05, sides: 7, rings: 3 }); }
  for (let q = a + 9; q < b - 7; q += 13) { const p = at(16.1, q); k.bush(...p, 0.75, 1.25 + 0.4 * roll(q), [BERRY, "planting #55713e", GOLD][Math.floor(roll(q * 3.3) * 3)], { z: H(...p) + 0.05, sides: 9, rings: 5 }); }
}
for (const [d, n] of [[98, 14], [132, 14], [180, 14], [226, 16], [-50, 16], [-6, 14], [43, 14], [57, 12]]) flower(d, 11.3, n);
// The long bed of pink flowers on the way out.
{ const c = [5.4, 89], t = -16, r = rect(...c, 3.1, 5.8, t), z = H(...c); k.prism(CURB, r, z - 0.2, z + 0.16); k.prism(SOIL, k.inset(r, 0.2), z, z + 0.2); for (let i = 0; i < 70; i++) { const u = (roll(i * 1.9) - 0.5) * 2.4, v = (roll(i * 2.7) - 0.5) * 5, w = (t * PI) / 180, p = [c[0] + u * cos(w) - v * sin(w), c[1] + u * sin(w) + v * cos(w)]; k.bush(...p, 0.34, abs(u) < 0.45 ? 0.75 : 0.42, abs(u) < 0.45 ? BERRY : PINK[i % 3], { z: z + 0.17, sides: 6, rings: 3 }); } }

// ---- The round court ----

{ const R = COURT.r, low = Z(COURT.low), top = Z(0.36), n = 48, p = (r, i, z) => [...at(r, (i / n) * 360), z]; // Its wall in panels, a rim with a stone cap, and short columns below, where the parking looks in.
  for (let i = 0; i < n; i++) { k.quad(PANEL, p(R - 0.05, i + 1, Z(-2)), p(R - 0.05, i, Z(-2)), p(R - 0.05, i, top), p(R - 0.05, i + 1, top)); k.quad(CAP, p(R - 0.18, i, top), p(R + 0.5, i, top), p(R + 0.5, i + 1, top), p(R - 0.18, i + 1, top)); k.quad(CAP, p(R - 0.18, i + 1, top - 0.14), p(R - 0.18, i, top - 0.14), p(R - 0.18, i, top), p(R - 0.18, i + 1, top)); k.quad(CAP, p(R - 0.05, i + 1, top - 0.14), p(R - 0.05, i, top - 0.14), p(R - 0.18, i, top - 0.14), p(R - 0.18, i + 1, top - 0.14)); k.quad(PANEL, p(R + 0.42, i, Z(-0.3)), p(R + 0.42, i + 1, Z(-0.3)), p(R + 0.42, i + 1, top), p(R + 0.42, i, top)); k.quad(CAP, p(R - 0.2, i + 1, Z(-2.12)), p(R - 0.2, i, Z(-2.12)), p(R - 0.2, i, Z(-1.86)), p(R - 0.2, i + 1, Z(-1.86))); k.quad(CAP, p(R - 0.2, i, Z(-1.86)), p(R, i, Z(-1.86)), p(R, i + 1, Z(-1.86)), p(R - 0.2, i + 1, Z(-1.86)));
    k.quad("dull #2b2c2b", p(R - 0.02, i + 1, low), p(R - 0.02, i, low), p(R - 0.02, i, Z(-2)), p(R - 0.02, i + 1, Z(-2))); if (i % 4 === 0) { for (const [z0, z1] of [[-1.5, 0.05]]) { const e = p(R - 0.065, i + 0.03, Z(z0)), f = p(R - 0.065, i - 0.03, Z(z0)); k.quad("stone #c3beb2", e, f, [f[0], f[1], Z(z1)], [e[0], e[1], Z(z1)]); } const [x, y] = at(R - 0.38, (i / n) * 360); k.lathe(CAP, x, y, [[0.26, low], [0.26, low + 0.14], [0.2, low + 0.2], [0.17, Z(-2.34)], [0.24, Z(-2.24)], [0.26, Z(-2.1)]], 12); k.box("lamp #ffdf9f", ...at(R - 0.1, ((i + 2) / n) * 360), 0.3, 0.3, Z(-2.32), Z(-2.18)); } }
  k.lathe("stone #cbc6ba", ...C, [[R - 0.1, low + 0.03], [4.9, low + 0.03]], 36, { cap: false }); k.lathe(CAP, ...C, [[4.9, low], [4.9, low + 0.42], [4.55, low + 0.42], [4.55, low + 0.3]], 36, { cap: false }); k.lathe(SOIL, ...C, [[4.6, low + 0.32], [0.02, low + 0.36]], 30);
  // Dark red trees fill it, up to the railing.
  for (const [r, a, h] of [[0, 0, 5.4], [3.1, 20, 4.8], [3.2, 92, 5], [3, 164, 4.7], [3.2, 236, 5], [3.1, 308, 4.8]]) k.small(...at(r, a), h, 2, "planting #5c2c36", { z: low + 0.34, clumps: 9 }); for (let i = 0; i < 44; i++) k.bush(...at(1 + 3.3 * roll(i * 1.3), roll(i * 2.9) * 360), 0.5, 0.5, [...LEAF, BERRY][i % 5], { z: low + 0.32, sides: 7, rings: 3 });
  railing(k, arc(R + 0.16, 0, 360, C, 6), { z: () => top, high: 0.95, wide: 0.95 }); }

// ---- The ramps ----

for (const { r0, r1, line } of RAMPS) {
  const s = Math.sign(line.at(-1)[0] - line[0][0]), depth = (a) => { for (let i = 0; i + 1 < line.length; i++) { const [[a0, z0], [a1, z1]] = [line[i], line[i + 1]]; if ((a - a0) * s >= -1e-6 && (a1 - a) * s >= -1e-6) return z0 + ((z1 - z0) * (a - a0)) / (a1 - a0); } return line.at(-1)[1]; }, [from, to] = [line[0][0], line.at(-1)[0]], n = 26, A = (i) => from + ((to - from) * i) / n, edge = (r, i) => { const [a, b] = [A(i), 0]; void b; return at(r, a); };
  for (let i = 0; i < n; i++) { const [a, b] = [A(i), A(i + 1)], q = (r, d, z) => [...at(r, d), Z(z)], pave = [q(r0 + 0.1, a, depth(a) + 0.04), q(r1 - 0.1, a, depth(a) + 0.04), q(r1 - 0.1, b, depth(b) + 0.04), q(r0 + 0.1, b, depth(b) + 0.04)]; k.quad(i % 2 ? "concrete #bdb8ad" : "concrete #b8b3a8", ...(s > 0 ? pave : pave.reverse())); // Walls on both sides stand a meter over the drive.
    for (const [r, o] of [[r0 + 0.02, -1], [r1 - 0.02, 1]]) { const up = Z(0.9 * min(1, (i + 0.5) / 3 + 0.25)); const wall = [q(r, a, depth(a)), q(r, b, depth(b)), [...at(r, b), up], [...at(r, a), up]], flip = (o > 0) === s > 0; k.quad(PANEL, ...(flip ? [...wall].reverse() : wall)); const w = r + o * 0.32, back = [[...at(w, a), Z(-0.4)], [...at(w, b), Z(-0.4)], [...at(w, b), up], [...at(w, a), up]]; k.quad(PANEL, ...(flip ? back : back.reverse())); const cap = [[...at(r - o * 0.05, a), up + 0.01], [...at(w + o * 0.05, a), up + 0.01], [...at(w + o * 0.05, b), up + 0.01], [...at(r - o * 0.05, b), up + 0.01]]; k.quad(CAP, ...((o > 0) === s > 0 ? cap : cap.reverse())); } }
  // The gate at the lower end: a dark opening under a beam, with a line of light.
  { const p = (r, z) => [...at(r, to), Z(z)], q = (r, z) => [...at(r, to + s * -0.6), Z(z)], face = (m, f, a, b, z0, z1) => { const v = [f(a, z0), f(b, z0), f(b, z1), f(a, z1)]; k.quad(m, ...(s > 0 ? v.reverse() : v).reverse()); }; face("dull #1d1f20", p, r0, r1, -4.1, -1); face(PANEL, q, r0, r1, -1.15, 0.9); face("lamp #ffe2b0", (r, z) => [...at(r, to - s * 0.7), Z(z)], r0 + 0.9, r1 - 0.9, -1.3, -1.18); const c = [p(r0 - 0.3, 0.9), p(r1 + 0.3, 0.9), q(r1 + 0.3, 0.9), q(r0 - 0.3, 0.9)]; k.quad(CAP, ...(s > 0 ? c.reverse() : c)); void edge; }
}
railing(k, arc(33.2, 162, 236), { z: (x, y) => H(x, y), high: 0.95 });

// ---- The beds beside the arcade, lamps, and two small plain buildings at the edge of the deck ----

for (const s of [-1, 1]) { const list = [[s * 6.6, 40.6], [s * 13.6, 40.2], [s * 19.6, 45.6], [s * 13, 43.2], [s * 7.4, 41.9]], r = s > 0 ? list : [...list].reverse(); k.area(SOIL, r, 0.1, { cell: 2.5, level: () => Z(0) }); for (let i = 0; i < 34; i++) { const p = [s * (7 + 12 * roll(i * 1.7)), 40.3 + 5 * roll(i * 2.3)]; if (inside(p, r) && k.edge(p, r) > 0.35) k.bush(...p, 0.5, 0.55, [...LEAF, BERRY, GOLD][i % 6], { z: Z(0.08), sides: 7, rings: 3 }); } }
for (const a of [100, 126, 152, 178, 204, 228, -44, -20, 6, 32, 54]) k.globe(...at(18.2, a), H(...at(18.2, a)), 3.5); for (const a of [170, 190, 210]) k.globe(...at(32.6, a), H(...at(32.6, a)), 3.5); for (const q of [237, 247, 257, 283, 293, 303]) { const [x, y] = at(29, q); k.lathe(GREEN, x, y, [[0.11, H(x, y) - 0.05], [0.11, H(x, y) + 0.72]], 10); k.lathe("lamp #ffe5b4", x, y, [[0.09, H(x, y) + 0.72], [0.09, H(x, y) + 0.84]], 10, { cap: false }); k.lathe(GREEN, x, y, [[0.115, H(x, y) + 0.84], [0.115, H(x, y) + 0.95], [0.02, H(x, y) + 0.98]], 10); }
for (const [x, y, w, d, t, high] of [[-1.6, 112.4, 6, 4.4, -18, 2.2], [27.2, 103, 6, 4.8, -15, 2.9]]) { k.prism("paint #dedbd2", rect(x, y, w, d, t), Z(-1.8), Z(high)); k.prism("dull #d9d8d3", rect(x, y, w - 0.6, d - 0.6, t), Z(high), Z(high + 0.02)); }
void gon; k.save(out, { crease: 58 });
