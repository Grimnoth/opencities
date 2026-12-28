// The gardens of the St. George Utah Temple: the east plaza with its fountain, rose beds and name sign, the plaza before the new north entrance, walks with brick edges, rows of clipped trees, lawns, and the bronze fence with arched tops.
// Where the plazas, walks and buildings lie follows the public domain aerial photo of June 25, 2024 (USDA NAIP, tile ut_m_3711360_nw_12_060_20240625). The fountain, sign, urns, fence, beds and clipped trees follow openly licensed photos of 2023 on Wikimedia Commons: SOURCES.md in places/us/st-george names each photo and its author. The land is the map's own.
//   node site/scripts/art/st-george-temple-grounds.mjs OUT.glb
import { text } from "./temple-letters.mjs";
import { TEMPLE } from "./st-george.mjs";
import { gon, inside, rect, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, atan2, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/st-george-temple-grounds.mjs OUT.glb");
const k = grounds(...TEMPLE), LAWN = "dull #64903f", LAWN2 = "dull #688f42", PAVE = "stone #cfcac0", PAVER = "stone #b89f90", BRICK = "stone #8a5b4d", WHITE = "paint #efede6", CAP = "stone #a5664f", BRONZE = "metal #39322c", LIME = "stone #d3cdb9", GRAVEL = "dull #b8a78c", SOIL = "dull #57412f", WATER = "glass #5d9db4";
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], round = (x, y, r, n = 32) => gon(x, y, r, n), g = k.ground;

// ---- Plants ----

/** A clipped tree: a bare trunk and a round head. */
const ball = (x, y, high = 3, r = 0.85, m = "paint #3f6233") => { const z = g(x, y); k.bar("dull #7c6650", [x, y, z - 0.1], [x, y, z + high - r], 0.1); k.bush(x, y, r, r * 1.9, m, { z: z + high - r * 1.7, sides: 14, rings: 7 }); };
/** A tuft of tall grass: blades that lean out, with pale tips. */
const tuft = (x, y, r = 0.6, high = 0.95, m = "paint #a3a35d", tip = "paint #cdb58c") => { const z = g(x, y) + 0.08, n = 11; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + roll(x + i) * 0.5, h = high * (0.8 + 0.4 * roll(y * 3 + i)), e = r * (0.55 + 0.5 * roll(i * 7 + x)), p = [x + cos(a) * 0.08, y + sin(a) * 0.08, z], q = [x + cos(a) * e * 0.5, y + sin(a) * e * 0.5, z + h * 0.8], t = [x + cos(a) * e, y + sin(a) * e, z + h * 0.92], s = [-sin(a) * 0.07, cos(a) * 0.07]; for (const f of [0, 1]) { const v = [[p[0] - s[0], p[1] - s[1], p[2]], [p[0] + s[0], p[1] + s[1], p[2]], [q[0] + s[0], q[1] + s[1], q[2]], [q[0] - s[0], q[1] - s[1], q[2]]], w = [v[3], v[2], t]; k.quad(m, ...(f ? v.reverse() : v)); k.tri(tip, ...(f ? w.reverse() : w)); } } };
const GOLDEN = ["paint #f0b322", "paint #f29a2e", "paint #f5c842", "paint #e8852b"], ROSES = ["paint #d3466a", "paint #e88aa2", "paint #c92f45", "paint #f3e3e0"], MIXED = ["paint #f08a24", "paint #7b2440", "paint #f4efe6", "paint #6d56a8", "paint #d8437a"], PURPLE = ["paint #6a55a5", "paint #8f7cc0", "paint #f1ece2"];
const flowers = (ring, colors = MIXED, o = {}) => k.flowers(ring, { colors, edge: PAVE, soil: SOIL, step: 0.55, ...o });
/** A bed of gravel with grasses, low gray plants and small shrubs, as along the south side. */
function desert(ring, { step = 1.5, seed = 1, edge = PAVE } = {}) { k.area(GRAVEL, ring, 0.1); if (edge) k.curb([...ring, ring[0]], { m: edge, h: 0.2 }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + step / 2; y < max(...ys); y += step) { const v = roll(x * 3.1 + y * 7.7 + seed), q = [x + (roll(x + y * 2) - 0.5) * step * 0.6, y + (roll(y + x * 2) - 0.5) * step * 0.6]; if (!inside(q, ring) || v < 0.12) continue; if (v < 0.42) tuft(...q, 0.5 + v * 0.4, 0.75 + v * 0.5); else k.bush(...q, 0.32 + 0.28 * roll(v * 90), 0.4 + 0.35 * roll(v * 50), v < 0.62 ? "paint #8d9b7a" : v < 0.8 ? "paint #55713e" : v < 0.9 ? "paint #8a6fae" : "paint #6d3240", { sides: 7, rings: 3 }); } }

// ---- Things ----

/** A white urn on a foot, full of flowers. */
const urn = (x, y) => { k.slab(WHITE, x, y, 0.72, 0.72, -0.1, 0.42); k.post(WHITE, x, y, [[0.2, 0.42], [0.13, 0.6], [0.16, 0.7], [0.42, 1.02], [0.46, 1.16], [0.54, 1.2], [0.54, 1.26], [0.42, 1.27]], 16); k.bush(x, y, 0.5, 0.55, "paint #b7b93c", { z: g(x, y) + 1.2, sides: 9, rings: 3 }); k.bush(x + 0.08, y, 0.28, 0.4, "paint #d8437a", { z: g(x, y) + 1.5, sides: 7, rings: 2 }); };
const bench = (x, y, turn) => k.bench(x, y, turn, { wood: BRONZE, iron: BRONZE });
/** A dark lamp post with one bell-shaped head. */
const lamp = (x, y) => k.lamp(x, y, { tall: 3.7, iron: BRONZE });
/** Two floodlights on a post, turned to the temple. */
const flood = (x, y, turn) => { const a = (turn * PI) / 180, z = g(x, y); k.post(BRONZE, x, y, [[0.26, -0.1], [0.26, 0.12], [0.12, 0.2], [0.1, 0.9], [0.06, 1], [0.055, 4.9]], 10); const p = (u, v, h) => [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v, z + h]; k.bar(BRONZE, p(0, -0.6, 4.9), p(0, 0.6, 4.9), 0.07); for (const s of [-0.45, 0.45]) { const f = (e, d, h) => p(e, s + d, 5.25 + h), A = [f(0.22, -0.32, -0.02), f(0.22, 0.32, -0.02), f(0.02, 0.32, 0.42), f(0.02, -0.32, 0.42)], B = [f(-0.16, -0.24, -0.12), f(-0.16, 0.24, -0.12), f(-0.3, 0.24, 0.24), f(-0.3, -0.24, 0.24)]; k.quad("lamp #fff4dc", ...A); k.quad(BRONZE, ...[...B].reverse()); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(BRONZE, A[j], A[i], B[i], B[j]); } } };
/** The fountain, as a plain shape because it is new: a round basin with two simple bowls on a round post. */
function fountain(x, y, size = 1) {
  const z = g(x, y), r = 3.3 * size, ring = (q, h) => [round(x, y, q, 48), z + h];
  k.skin(WHITE, [ring(r + 0.36, -0.2), ring(r + 0.36, 0.68), ring(r, 0.68), ring(r, 0.36)], { cap: false }); k.flat(WATER, round(x, y, r, 48), z + 0.46);
  k.post(BRONZE, x, y, [[0.3, 0.3], [0.3, 1.5], [1.12, 1.75], [1.12, 1.82], [0.2, 1.76], [0.2, 2.4], [0.68, 2.6], [0.68, 2.66], [0.02, 2.62]], 24);
}
/** The fence: thin bars that join in small arches, a row of rings, and a wide arch over every post. `fine` draws it all, for where people come close. */
function fence(points, { fine = true, skip = () => false } = {}) {
  const pitch = fine ? 0.4 : 0.8, H = 1.95, arc = (p, q, z, r, n) => { const P = (t) => { const a = PI * (1 - t), u = 0.5 + 0.5 * cos(a); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, g(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u) + z + r * sin(a)]; }; for (let i = 0; i < n; i++) k.bar(BRONZE, P(i / n), P((i + 1) / n), 0.032); };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]), many = max(1, Math.round(L / 4.8)), at = (t) => [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L];
    for (let q = 0; q <= many; q++) { const p = at((q * L) / many); if (!skip(...p)) { k.bar(BRONZE, [...p, g(...p) - 0.2], [...p, g(...p) + 2.05], 0.09); const u = at(max(0, (q * L) / many - 0.42)), v = at(min(L, (q * L) / many + 0.42)); if (q && q < many) arc(u, v, 2.05, 0.46, fine ? 6 : 3); } }
    const n = Math.round(L / pitch), st = L / n; for (let q = 0; q < n; q++) { const p = at(q * st), r = at((q + 1) * st), m = at((q + 0.5) * st); if (skip(...m)) continue; k.bar(BRONZE, [...p, g(...p) + 0.1], [...p, g(...p) + H], 0.026); if (fine) { k.bar(BRONZE, [...m, g(...m) + 0.1], [...m, g(...m) + 1.35], 0.022); arc(p, r, H, st / 2, 4); const c = (e) => { const w = [m[0] + ((b[0] - a[0]) / L) * 0.12 * cos(e), m[1] + ((b[1] - a[1]) / L) * 0.12 * cos(e)]; return [...w, g(...m) + 1.48 + 0.12 * sin(e)]; }; for (let j = 0; j < 6; j++) k.bar(BRONZE, c((j / 6) * TAU), c(((j + 1) / 6) * TAU), 0.02); } else arc(p, r, H, st / 2, 3); }
    for (const z of [0.16, 1.32]) for (let q = 0; q < many * 2; q++) { const p = at((q * L) / many / 2), r = at(((q + 1) * L) / many / 2); if (!skip((p[0] + r[0]) / 2, (p[1] + r[1]) / 2)) k.bar(BRONZE, [...p, g(...p) + z], [...r, g(...r) + z], 0.04); }
  }
}
/** A walk of pale concrete between two edges of brick. */
const walk = (points, wide = 3, o = {}) => { k.walk(points, wide, { m: PAVE, h: 0.13, every: 2.6, ...o }); const [l, r] = k.ribbon(points, wide - 0.42); for (const s of [l, r]) k.walk(s, 0.4, { m: BRICK, h: 0.16, every: 0 }); };

// ---- The lawns, in broad stripes of the mower ----

// The whole block, so no bare ground of the building years shows. Plazas, walks and beds lie on it.
k.area((x, y) => (floor((x + y * 0.4) / 5) % 2 ? LAWN : LAWN2), [[-78.4, -79.4], [82.6, -79.4], [82.6, 89.4], [-78.4, 89.4]], 0.05);
k.area(PAVE, box(23.4, -9.2, 32.7, 9.2), 0.09); k.area(SOIL, box(15.3, 16, 17.3, 76), 0.09);

// ---- The east plaza ----

const FX = 41.5;
k.area(PAVER, [[32.6, -9.2], [77.6, -9.2], [77.6, 9.2], [32.6, 9.2]], 0.1); k.area(PAVER, [[66.5, 9.2], [73, 9.2], [73, 16], [66.5, 16]], 0.1); k.area(PAVER, [[66.5, -16], [73, -16], [73, -9.2], [66.5, -9.2]], 0.1);
for (const s of [-1, 1]) { k.walk([[32.6, s * 9], [66.5, s * 9]], 0.4, { m: BRICK, h: 0.14, every: 0 }); k.walk([[49.4, s * 4.5], [66.6, s * 4.5]], 0.4, { m: BRICK, h: 0.14, every: 0 }); }
{ const ring = (r0, r1, m, h, n = 56) => k.disc(m, FX, 0, r0, r1, h, n); ring(6.6, 7, BRICK, 0.14); ring(4.4, 6.6, PAVE, 0.15); ring(4, 4.4, BRICK, 0.18); ring(0, 4, PAVE, 0.16); fountain(FX, 0); }
flowers(box(49.6, -4.1, 66.4, 4.1), ROSES, { band: 0.85 }); k.area(LAWN, box(51, -2.7, 65, 2.7), 0.16); k.leafy([[51, -2.7], [65, -2.7], [65, 2.7], [51, 2.7], [51, -2.7]], { wide: 0.5, high: 0.5 });
for (const s of [-1, 1]) {
  const y = (v) => s * v, b = (x0, y0, x1, y1) => box(x0, min(y(y0), y(y1)), x1, max(y(y0), y(y1)));
  // Roses beside the plaza, a hedge behind them, and tall grasses and clipped trees behind that.
  flowers(b(36.5, 9.6, 65.8, 11.4), ROSES); k.leafy([[36.8, y(12)], [65.6, y(12)]], { wide: 0.9, high: 0.95 }); desert(b(36.5, 12.7, 65.8, 17.4), { seed: s + 3 });
  for (let i = 0; i < 6; i++) ball(39.4 + i * 4.9, y(15.4), 3.2, 1);
  for (const x of [36, 52, 66]) urn(x, y(8)); for (const x of [51, 57, 62]) bench(x, y(8.2), s > 0 ? 0 : 180); for (const [x, v] of [[40, 8.3], [66.2, 4.4], [73.6, 10]]) lamp(x, y(v));
  // Beds at the feet of the walls, beside and between the stairs.
  flowers(b(24.6, 1, 29.6, 4.9), MIXED); k.cone(26, y(4), 0.75, 3, "paint #31502f"); k.cone(26, y(1.9), 0.6, 1.5, "paint #3a5a34"); flowers(b(25, 9.4, 31.4, 14.4), MIXED); k.cone(26.2, y(12.8), 0.7, 7.5, "paint #2e4a2d", { column: true }); for (const [x, v] of [[28.4, 11], [29.8, 13]]) ball(x, y(v), 1.6, 0.6, "paint #7a2f33");
  // Curved hedges before the sign.
  for (const [r, h] of [[4.4, 0.55], [5.4, 0.8]]) k.leafy(Array.from({ length: 9 }, (_, i) => { const a = (0.18 + (i / 8) * 0.95) * s; return [69.8 + r * cos(a) * 1.05, r * sin(a) * 1.25]; }), { wide: 0.65, high: h, m: r > 5 ? "paint #3f6034" : "paint #5d7f3c" });
  flowers(b(74.8, 0.4, 77, 3.4), PURPLE); flowers(b(74.6, 11, 77.6, 22), MIXED); desert(b(74.6, 23, 77.6, 38), { seed: 9 + s });
}
// The name sign faces the street, with flowers at its foot.
{
  const x = 80.2, z = g(x, 0), B = (m, x0, x1, y0, y1, a, b) => k.prism(m, box(x0, y0, x1, y1), z + a, z + b, { base: a > 0.05 });
  B(LIME, x - 0.35, x + 0.35, -3.1, 3.1, -0.4, 1.78); B(CAP, x - 0.45, x + 0.45, -3.1, 3.1, 1.78, 1.92); for (const s of [-1, 1]) { const c = s * 3.68; B(LIME, x - 0.62, x + 0.62, c - 0.62, c + 0.62, -0.4, 1.95); B(LIME, x - 0.7, x + 0.7, c - 0.7, c + 0.7, -0.4, 0.22); B(CAP, x - 0.72, x + 0.72, c - 0.72, c + 0.72, 1.95, 2.08); k.skin(CAP, [[box(x - 0.72, c - 0.72, x + 0.72, c + 0.72), z + 2.08], [box(x - 0.5, c - 0.5, x + 0.5, c + 0.5), z + 2.2]]); for (const e of [-1, 1]) { const f = [[0.4, 1.7], [0.4, 0.45], [-0.4, 0.45], [-0.4, 1.7]]; for (let i = 0; i < 4; i++) { const [p, q] = [f[i], f[(i + 1) % 4]]; k.bar(LIME, [x + e * 0.63, c + p[0], z + p[1]], [x + e * 0.63, c + q[0], z + q[1]], 0.07); } } }
  const w = k.wall(LIME, [x + 0.36, -3.05], [x + 0.36, 3.05], z, z + 1.7), c = w.long / 2; w.block("metal #7b4431", c - 2.5, c + 2.5, z + 0.5, z + 1.45, 0.03); for (const [a, b, e, f] of [[-2.6, 2.6, 1.45, 1.54], [-2.6, 2.6, 0.41, 0.5], [-2.6, -2.5, 0.41, 1.54], [2.5, 2.6, 0.41, 1.54]]) w.block(LIME, c + a, c + b, z + e, z + f, 0.08);
  for (const [s, h, y] of [["THE CHURCH OF JESUS CHRIST", 0.19, 1.16], ["OF LATTER-DAY SAINTS", 0.19, 0.91], ["ST. GEORGE UTAH TEMPLE", 0.14, 0.64]]) text(k, "paint #2b1a14", s, h, (u, v) => w.p(c + u, z + y + v, 0.045), { gap: 0.09 });
  flowers([[80.9, -9], [82.4, -9], [82.4, 9], [80.9, 9]], ["paint #f08a24", "paint #f2c12e", "paint #7b2440", "paint #f4efe6", "paint #d8437a"], { band: 0.5, step: 0.45, high: 0.45 }); for (const s of [-1, 1]) { flowers(box(79.2, min(s * 4.8, s * 9), 80.8, max(s * 4.8, s * 9)), PURPLE, { high: 0.7 }); k.bush(81.4, s * 6.6, 0.8, 1.1, "paint #5a2231", { sides: 11, rings: 5 }); k.bush(80.4, s * 5.6, 0.55, 0.9, "paint #49662f"); }
}

// ---- The walks ----

const S1 = -22.2; walk([[33.4, 88], [33.4, 60], [33.4, 20], [34, 9.6]], 3.2); walk([[34, -9.6], [33.4, -20], [33.2, -27], [33.2, -79]], 3.2); walk([[31.6, S1], [-72, S1]], 5);
// Long beds lie in the middle of that walk, and a square of brick before the south side.
for (const [a, b] of [[-53, -48.6], [-44.5, -34.4], [-30.6, -20], [-16.7, -6]]) { const bed = box(a, S1 - 0.75, b, S1 + 0.75); desert(bed, { step: 0.95, seed: 3 - a }); k.area(GRAVEL, bed, 0.17); } k.area(PAVER, box(6, S1 - 2, 17, S1 + 2), 0.17);
walk([[-34, -19.6], [-34.4, -6], [-36, 3], [-41.4, 14]], 2); walk([[-42, 16.2], [-58, 15.6], [-66, 18], [-70, 24], [-69, 32]], 2.8);
walk([[69.8, 16.2], [69.8, 23], [73.6, 34], [74, 60], [73, 82], [66, 87.4]], 2.4); walk([[69.8, -16.2], [69.6, -26], [70, -37]], 2.4); walk([[-35.6, 1], [-60, -2.6], [-78, -2]], 2.2); walk([[-20, S1 - 2.6], [-21, -38], [-19, -52], [-15, -66], [-11.6, -79]], 2.2);
// ---- South of the temple: a strip of gravel with clipped trees, and more beds over the walk ----

desert([[-29.6, -19.3], [23, -19.3], [23, -18.2], [15, -16.9], [-29.6, -15.6]], { seed: 5, step: 1.35 }); for (let i = 0; i < 13; i++) { const x = -27.6 + i * 3.8; if (i % 3 === 1) k.small(x, -17.6, 3.3, 1.2, "paint #7c4a45"); else ball(x, -17.6, 3.2, 0.95); }
desert(box(-52, -27.4, -21.8, -25), { seed: 7 }); desert(box(-18.4, -27.4, 28.6, -25), { seed: 8 }); flowers([[24.8, -19.2], [31, -19.2], [31, -15.6], [27.6, -15], [24.8, -16.8]], GOLDEN);
// A small round place with benches in the garden.
{ const [x, y] = [-20, -46]; k.disc(BRICK, x, y, 4.5, 4.9, 0.17); k.disc(PAVE, x, y, 0, 4.5, 0.18); const [l] = [round(x, y, 1.5, 20)]; flowers(l, PURPLE, { edge: WHITE }); for (const a of [0.2, 1.4, 3.3, 4.6]) bench(x + 3.7 * cos(a), y + 3.7 * sin(a), (a * 180) / PI - 90); lamp(x + 5.4, y + 1.5); }
for (const [x, y, t] of [[-14, -29.6, 90], [10, -29.6, 90]]) flood(x, y, t); flood(-44, 4, 0); for (const y of [-19, 19]) flood(37.6, y, 180); for (const x of [-26, -6, 6, 22]) k.bollard(x, S1 - 5.6, { m: BRONZE });

// ---- The visitors' center: a raised bed with a white wall around its northwest corner, and rows of clipped trees ----

{
  const O = [[37.4, -72], [37.4, -44.4], [46.8, -35.4], [70, -35.4], [70, -39.2], [49, -39.4], [42.2, -45.8], [42.2, -72]], top = (h) => (x, y) => g(x, y) + h, I = [[37.8, -71.6], [37.8, -44.6], [47, -35.8], [69.6, -35.8], [69.6, -38.8], [49.2, -39], [41.8, -45.6], [41.8, -71.6]]; k.hold(O, (x, y) => g(x, y) + 0.62, { m: WHITE, cap: CAP, thick: 0.4, joint: WHITE, every: 6, deep: 0.4, closed: true });
  k.flowers(I, { colors: GOLDEN, edge: null, soil: SOIL, step: 0.62, level: top(0.34), high: 0.55, band: 1 }); for (let i = 0; i < 6; i++) k.small(40, -70 + i * 4.8, 3.4, 1.2, "paint #51703a", { z: g(40, -60) + 0.5 }); for (let i = 0; i < 4; i++) ball(51 + i * 5, -37.4, 3.4, 0.95);
  desert(box(35.2, -74, 37.2, -30), { seed: 12, step: 1.1 }); for (let i = 0; i < 10; i++) ball(29.8, -31 - i * 4.7, 3.2, 1); for (let i = 0; i < 8; i++) ball(36.2, -36 - i * 4.7, 3.1, 0.9); for (const y of [-34, -48, -62]) { bench(36.9, y - 2, 90); lamp(31, y); }
}

// ---- The north entrance ----

{
  const X = -10.7, Y = 82.4; k.area(PAVER, [[-26, 74.9], [4.6, 74.9], [4.6, 89], [-26, 89]], 0.1); k.disc(BRICK, X, Y, 6, 6.4, 0.14, 56); k.disc(PAVE, X, Y, 0, 6, 0.15, 56); fountain(X, Y, 0.92);
  for (const s of [-1, 1]) { const b = (a, c, y0, y1) => box(min(X + s * a, X + s * c), y0, max(X + s * a, X + s * c), y1); flowers(b(9.2, 14.4, 76.2, 80.4), ROSES); flowers(b(9.2, 14.4, 84.4, 88), MIXED); for (const y of [81.4, 83.4]) bench(X + s * 13.6, y, s > 0 ? -90 : 90); for (const [a, y] of [[8, 76.6], [8, 87.4]]) urn(X + s * a, y); lamp(X + s * 7.6, 80); lamp(X + s * 7.6, 85); desert(b(16.4, 27, 70.8, 76), { seed: 20 + s }); for (let i = 0; i < 3; i++) ball(X + s * (18 + i * 3.6), 73.6, 3.2, 0.95); for (const a of [10.4, 13.2]) k.cone(X + s * a, 75.4, 0.55, 3.2, "paint #31502f", { column: true }); }
  // The brick plaza east of the annex, with beds in it, and lawns with rows of clipped trees north of it.
  k.area(PAVER, box(18.4, 19, 31.6, 39.4), 0.1); k.area(PAVER, box(35.2, 19, 42, 39.4), 0.1); k.disc(BRICK, 25, 29.4, 4.6, 5, 0.14); k.disc(PAVE, 25, 29.4, 0, 4.6, 0.15); flowers(round(25, 29.4, 2, 24), ROSES, { edge: WHITE }); for (const s of [-1, 1]) { flowers(box(19.4, 29.4 + s * 8 - 1.2, 30.4, 29.4 + s * 8 + 1.2), ["paint #f4efe6", "paint #e88aa2", "paint #f7f3ec"]); for (const x of [21, 29]) bench(x, 29.4 + s * 6.2, s > 0 ? 0 : 180); urn(19.4, 29.4 + s * 4.6); lamp(31, 29.4 + s * 5.4); flowers(box(37, 29.4 + s * 6 - 2, 40.6, 29.4 + s * 6 + 2), MIXED); bench(38.8, 29.4 + s * 2.6, s > 0 ? 0 : 180); }
  for (let i = 0; i < 7; i++) for (const x of [29.6, 37.2]) ball(x, 43 + i * 4.8, 3.3, 1);
}

// ---- The service yard west of the annex ----

k.area("stone #bdb9b0", box(-66, 40, -46.6, 58), 0.09); k.area("stone #bdb9b0", box(-79, 52, -66, 57.5), 0.09); k.area("stone #bdb9b0", box(-56.5, 19.5, -48.5, 40), 0.09); k.area("stone #bdb9b0", box(-63.5, 31.5, -56.5, 40), 0.09); k.hold([[-48.5, 40], [-48.5, 19.5], [-56.5, 19.5], [-56.5, 31.5], [-63.5, 31.5], [-63.5, 40]], (x, y) => g(x, y) + 2.3, { m: WHITE, cap: WHITE, thick: 0.35, joint: WHITE, every: 6, deep: 0.4 }); for (let i = 0; i < 4; i++) k.slab("metal #9aa1a4", -52.5, 22.8 + i * 4.4, 4.2, 3, 0.05, 1.9); desert([[-41.4, 20.4], [-38.8, 20.4], [-38.8, 47.4], [-41.4, 47.4]], { seed: 40 }); k.area(PAVE, box(-46.6, 21, -41.6, 47.6), 0.09);
desert([[-32.6, -14], [-29.4, -14], [-29.4, 12.4], [-38.4, 12.4], [-34.4, 4], [-33, -5]], { seed: 41 }); for (const [x, y] of [[-31, -11], [-31, -4], [-31.4, 3], [-33, 10]]) ball(x, y, 3.3, 1.05);

// ---- The fence, with gates where the walks come in ----

const gate = (list) => (x, y) => list.some(([a, b, r]) => hypot(x - a, y - b) < r); fence([[79.3, 86.8], [79.3, 9.6]], { skip: gate([[79.3, 87, 1]]) }); fence([[79.3, -9.6], [79.3, -36]]); fence([[78.6, 4.4], [78.6, -4.4]]); for (const s of [-1, 1]) { k.bar(BRONZE, k.on(78.6, s * 4.4, 0), k.on(78.6, s * 4.4, 2.7), 0.16); k.bar(BRONZE, k.on(79.3, s * 9.6, 0), k.on(79.3, s * 9.6, 2.7), 0.16); fence([[79.3, s * 9.6], [80.9, s * 12]]); }
fence([[79.3, 88.6], [5, 88.6]], { fine: false, skip: gate([[33.4, 88.6, 2.2], [66, 88.6, 2]]) }); fence([[-26.4, 88.6], [-77.6, 88.6], [-77.6, -78.6]], { fine: false, skip: gate([[-77.6, 54.7, 3.4], [-77.6, -2, 1.8]]) }); fence([[-77.6, -78.6], [44, -78.6]], { fine: false, skip: gate([[-11.6, -78.6, 1.8], [33.2, -78.6, 2.2]]) });

// ---- Cars in the lot over the street ----

{ let seed = 60; for (const y of [121, 148, 175]) for (const s of [1, -1]) k.bays([[-62, y], [74, y]], s * 3.6, { full: 0.3, seed: seed++, h: 0.1, deep: 5.2, stops: false }); for (const [x, y] of [[-30, 134.5], [20, 134.5], [60, 134.5], [-30, 161.5], [20, 161.5], [60, 161.5]]) k.mast(x, y, 90, { tall: 7.5, m: BRONZE }); }
void [rect, atan2]; k.save(out);
