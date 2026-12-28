// The grounds of the Red Cliffs Utah Temple: the north court with its two pools, beds and fan palms, two open pavilions, the terrace, the walks and lawns, the south stairs with two dark shade roofs, walls of red ledge rock, the fence, the name stone, the palm drive and the parking.
// Roads and parking aisles follow OpenStreetMap. The court, beds, pools, lawns, walks, walls, pavilions, shade roofs and parking spaces were measured in the public domain aerial photo of June 25, 2024 (USDA NAIP, tile ut_m_3711360_ne_12_060_20240625).
// The fence, the name stone, the ledge rock and the kinds of plants follow openly licensed photos by Robert Boyd on Wikimedia Commons (CC BY-SA 4.0): Red_Cliffs_DSC6409_1280px.jpg, Red_Cliffs_DXY9491.jpg and Red_Cliffs_DXY0316_1280px.jpg.
// The laser scan is from before the temple, so the terraces are kept low over the map's own land. Typical, not recorded: the heights of walls and pools, which plants grow where, benches, lamps, and which parking spaces are taken.
//   node site/scripts/art/red-cliffs-temple-grounds.mjs OUT.glb   It reads the land from places/us/st-george.
import { text } from "./temple-letters.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { box4, back, F, L, land, mix, NORTH, P, R, S, SIDE, smoothly, SOUTH, TURN } from "./red-cliffs.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/red-cliffs-temple-grounds.mjs OUT.glb");
const k = grounds("us/st-george", [37.08233, -113.51956], { land }), G = (x, y) => k.ground(...L(x, y));
const PAVER = ["stone #b5aba0", "stone #aca297", "stone #bcb3a8", "stone #b1a69a"], JOINT = "stone #978c81", WALK = "stone #d6cfc4", GRAVEL = "dull #c79a89", GRAVEL2 = "dull #bf9080", LAWN = "dull #4d7a34", LAWN2 = "dull #568540", MULCH = "dull #5d4335", ASPHALT = "dull #56585b", CURB = "stone #cfc8bd", RED = ["stone #9d5f4b", "stone #8b4f3f", "stone #a96b55", "stone #94584a", "stone #b0785f"], CAP = "stone #b98170", CAST = "paint #e9c9b1", CASTED = "paint #eed0b9", IRON = "metal #2c2a27", WATER = "glass #41616b", GRANITE = "stone #6e5a50";
const LEAF = ["paint #4c6d3a", "paint #5a7d45", "paint #3f5f37", "paint #6c8a55", "paint #7b9067"], STRAW = ["paint #c9b274", "paint #bda665", "paint #d3bf86", "paint #a99a5e"], SAGE = ["paint #8a9a86", "paint #77897a"], BLOOM = ["paint #c93f5a", "paint #e2574c", "paint #f0c23c", "paint #f3ede4", "paint #8c5cba"];
const palms = [];

// ---- Small parts ----

/** A block in the temple's square, between two heights. */
const block = (m, x, y, w, d, z0, z1, turn = 0) => k.prism(m, rect(...L(x, y), w, d, turn + TURN), z0, z1, { base: true });
/** Paving stones in a running bond, at one height. */
function paving(x0, y0, x1, y1, z, { long = 1.5, deep = 0.75, along = true, skip } = {}) {
  k.quad(JOINT, ...R(box4(x0, y0, x1, y1)).map((p) => [...p, z - 0.03])); const [w, d] = along ? [long, deep] : [deep, long]; let j = 0;
  for (let y = y0; y < y1 - 0.02; y += d, j++) for (let x = x0 - (along ? (j % 2) * w * 0.5 : 0), i = 0; x < x1 - 0.02; x += w, i++) { const b = [max(x0, x) + 0.02, y + 0.02, min(x1, x + w) - 0.02, min(y1, y + d) - 0.02]; if (b[2] - b[0] < 0.05 || skip?.((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)) continue; k.quad(PAVER[floor(roll(i * 7.7 + j * 3.1 + x0) * 4)], ...R(box4(...b)).map((p) => [...p, z])); }
}
/** Paving that follows the slope. */
const slope = (x0, y0, x1, y1, h = 0.05, m = PAVER[1]) => k.area(m, R(box4(x0, y0, x1, y1)), h, { cell: 1.6 });
/** A face of red ledge rock from `a` to `b`, with outside on the right: thin stones in five shades. */
let seeds = 1;
function rock(a, b, low, high) {
  const w = k.wall(RED[1], a, b, low, high), step = 0.2, seed = seeds++; w.done(); let r = 0;
  for (let z = high - ceil((high - low) / step) * step; z < high - 0.04; z += step, r++) { if (z < low - 0.02) continue; for (let u = 0, i = 0; u < w.long - 0.02; i++) { const v = roll(seed * 7.3 + r * 13.1 + i * 3.7), n = min(w.long, u + 0.7 + 1.5 * v), e = 0.012 + 0.03 * roll(v * 91 + r), m = RED[floor(roll(v * 57 + i) * 5)], p = w.p; k.quad(m, p(u + 0.01, z + 0.02, e), p(n - 0.01, z + 0.02, e), p(n - 0.01, z + step - 0.012, e), p(u + 0.01, z + step - 0.012, e)); k.quad(m, p(u + 0.01, z + step - 0.012, e), p(n - 0.01, z + step - 0.012, e), p(n - 0.01, z + step - 0.002, 0), p(u + 0.01, z + step - 0.002, 0)); u = n; } }
}
/** A planter or a basin with walls of ledge rock and a coping. `ring` runs counterclockwise in the temple's square. */
function planter(ring, top, fill, { m = MULCH, wide = 0.36, low, cap = CAP } = {}) {
  const r = R(ring), n = r.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; rock(r[i], r[j], low ?? min(k.ground(...r[i]), k.ground(...r[j])) - 0.12, top - 0.07); }
  k.skin(cap, [[k.inset(r, -0.045), top - 0.07], [k.inset(r, -0.045), top], [k.inset(r, wide), top], [k.inset(r, wide), fill - 0.02]], { cap: false }); if (m) k.area(m, k.inset(r, wide), 0, { level: () => fill, cell: 32 });
}
/** A free wall of ledge rock with a coping. `top` may be a function of the spot. */
function ledge(a, b, low, top, { thick = 0.42, cap = CAP } = {}) {
  const [p, q] = [L(...a), L(...b)], l = hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], o = (c, e) => [c[0] + n[0] * e, c[1] + n[1] * e], h = thick / 2; rock(o(p, h), o(q, h), low, top - 0.08); rock(o(q, -h), o(p, -h), low, top - 0.08); rock(o(p, -h), o(p, h), low, top - 0.08); rock(o(q, h), o(q, -h), low, top - 0.08);
  const e = h + 0.06, r = [o(p, e), o(q, e), o(q, -e), o(p, -e)]; k.prism(cap, r, top - 0.08, top, { base: true });
}
/** A low shrub with uneven leaves, wide at its foot. */
function shrub(wx, wy, r, high, m, { z = k.ground(wx, wy) + 0.03, n = 5 } = {}) { const s = wx * 13.7 + wy * 7.1, ring = (q, h, j) => [Array.from({ length: n }, (_, i) => { const a = ((i + j * 0.5) / n) * TAU + s, e = r * q * (0.8 + 0.4 * roll(s + i * 5.3 + j * 31)); return [wx + e * cos(a), wy + e * sin(a)]; }), z + high * h * (0.92 + 0.16 * roll(s + j))]; const [a, b] = [ring(0.86, -0.05, 0), ring(1, 0.5, 1)].map(([l, h]) => l.map((q) => [...q, h])), top = [wx + r * 0.2 * (roll(s) - 0.5), wy + r * 0.2 * (roll(s + 1) - 0.5), z + high]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.tri(m, a[i], a[j], b[i]); k.tri(m, b[i], a[j], b[j]); k.tri(m, b[i], b[j], top); } }
/** A tuft of grass, or an agave when `stiff`: narrow blades that bend outward. */
function tuft(wx, wy, r, high, m, { blades = 5, stiff = false, z = k.ground(wx, wy) + 0.05 } = {}) {
  for (let i = 0; i < blades; i++) { const a = (i / blades) * TAU + roll(wx * 3 + wy * 5 + i) * 0.7, q = r * (0.55 + 0.6 * roll(wx + wy * 7 + i * 3)), h = high * (0.7 + 0.45 * roll(wx * 5 + i * 11 + wy)), w = stiff ? 0.12 * r + 0.03 : 0.1 * r + 0.03, c = cos(a), s = sin(a), p = (e, v, y) => [wx + c * e - s * v, wy + s * e + c * v, z + y], f = [p(0.02, -w, 0), p(0.02, w, 0), p(q, 0, h)]; k.tri(m, ...f); }
}
/** Plants scattered over an outline of the map: tufts of grass, low shrubs, agaves and a few flowers. */
function desert(ring, { step = 1.7, seed = 1, mixOf = [0.42, 0.8, 0.92], big = 1, skip = () => false } = {}) {
  step *= 1.12; const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + step / 2; y < max(...ys); y += step) {
    const v = roll(x * 3.1 + y * 7.7 + seed), q = [x + (roll(x * 5 + y + seed) - 0.5) * step * 0.8, y + (roll(y * 9 + x + seed) - 0.5) * step * 0.8], t = roll(v * 97 + seed); if (!inside(q, ring) || skip(...q)) continue;
    if (t < mixOf[0]) tuft(...q, 0.42 * big, (0.5 + 0.3 * v) * big, [...STRAW, LEAF[4], LEAF[3]][floor(v * 6)]); else if (t < mixOf[1]) shrub(...q, (0.3 + 0.28 * v) * big, (0.35 + 0.35 * roll(v * 13)) * big, [...LEAF, ...SAGE][floor(roll(v * 31) * 7)]); else if (t < mixOf[2]) tuft(...q, 0.42 * big, 0.45 * big, SAGE[1], { blades: 7, stiff: true }); else shrub(...q, 0.34 * big, 0.42 * big, ["paint #a84a4c", "paint #8a4652"][floor(v * 2)]);
  }
}
/** Dense low plants in a planter, at one height. */
const fillUp = (ring, z, { step = 0.9, m = [LEAF[0], LEAF[1], LEAF[3]], high = 0.34, grass = 0.3, seed = 1 } = {}) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + step / 2; y < max(...ys); y += step) { if (!inside([x, y], ring)) continue; const v = roll(x * 4.3 + y * 8.9 + seed), q = L(x + (v - 0.5) * 0.3, y + (roll(v * 9) - 0.5) * 0.3); if (roll(v * 41) < grass) tuft(...q, 0.36, high * 1.5, STRAW[floor(v * 4)], { z, blades: 6 }); else shrub(...q, step * 0.44, high * (0.7 + 0.6 * v), m[floor(roll(v * 23) * m.length)], { z: z - 0.03 }); } };
/** A fan palm: a rough collar on a slender trunk, and a crown of folded fans that hang lower and lower. */
function palm(wx, wy, high = 7, z = k.ground(wx, wy)) {
  palms.push([round(wx * 10) / 10, round(wy * 10) / 10]); const s = wx * 3.7 + wy * 1.9, lean = [(roll(s) - 0.5) * 0.3, (roll(s + 1) - 0.5) * 0.3], ring = (r, t, n = 7) => [gon(wx + lean[0] * t, wy + lean[1] * t, r, n, t * 40), z + high * t];
  k.skin("paint #a5714c", [ring(0.33, -0.02), ring(0.24, 0.06), ring(0.2, 0.62)], { cap: false }); k.skin("paint #6f4a37", [ring(0.21, 0.6), ring(0.31, 0.64), ring(0.29, 0.86), ring(0.34, 0.97), ring(0.12, 1.02)]);
  const C = [wx + lean[0], wy + lean[1], z + high]; for (let i = 0; i < 20; i++) {
    const a = i * 2.39996 + s, v = (i + 0.5) / 20, e = 1.25 - v * 1.95 + (roll(s + i) - 0.5) * 0.2, c = cos(a), n = sin(a), dir = [c * cos(e), n * cos(e), sin(e)], side = [-n, c, 0], up = [-c * sin(e), -n * sin(e), cos(e)], stem = 0.85 + 0.25 * roll(i + s), O = C.map((q, j) => q + dir[j] * stem), m = v > 0.86 ? "paint #a08a52" : ["paint #4d7a3a", "paint #5b8a45", "paint #416a33"][i % 3], tips = 5, size = 1.02 + 0.2 * roll(i * 3 + s);
    const w = 0.035, B = [C.map((q, j) => q - side[j] * w), C.map((q, j) => q + side[j] * w)]; k.tri(LEAF[3], ...B, O); let last = null;
    for (let t = 0; t <= tips * 2; t++) { const g = -1.75 +  (3.5 * t) / (tips * 2), l = size * (t % 2 ? 1 : 0.5) * (1 - 0.12 * abs(g)), fold = t % 2 ? -0.18 : 0.02, q = O.map((o, j) => o + dir[j] * l * cos(g) + side[j] * l * sin(g) + up[j] * fold - (j === 2 ? l * l * (0.1 + 0.16 * max(0, cos(e))) : 0)); if (last) k.tri(m, O, last, q); last = q; }
  }
}
/** A young crape myrtle: thin stems and loose leaves, with a few blossoms. */
function myrtle(wx, wy, high = 3, z = k.ground(wx, wy), color = "paint #75604a") { const s = wx * 1.3 + wy * 2.7; for (let i = 0; i < 7; i++) { const a = i * 2.4 + s, q = i < 3 ? 0.62 : 0.75 - 0.09 * i + 0.25 * roll(s + i), t = 0.46 + 0.05 * i + 0.05 * roll(s * 3 + i), c = [wx + q * cos(a), wy + q * sin(a)]; if (i < 3) k.bar("paint #9a8370", [wx, wy, z - 0.05], [wx + 0.6 * q * cos(a), wy + 0.6 * q * sin(a), z + high * 0.6], 0.05); const big = 0.58 - 0.025 * i; shrub(...c, big, high * 0.19, [LEAF[1], color, LEAF[0]][i % 3], { z: z + high * t }); if (i > 5) shrub(...c, 0.17, 0.2, "paint #b8657a", { z: z + high * (t + 0.15), n: 4 }); } }
/** The black lamps along the walks: a slender pole and a glass funnel under a flat hat. */
function light(x, y, tall = 3.9) { const [a, b] = L(x, y); k.post(IRON, a, b, [[0.17, -0.1], [0.17, 0.25], [0.08, 0.35], [0.055, tall - 0.6]], 8); k.post("lamp #ffe9c4", a, b, [[0.07, tall - 0.6], [0.2, tall - 0.1]], 8, { cap: false }); k.post(IRON, a, b, [[0.31, tall - 0.12], [0.33, tall - 0.05], [0.2, tall + 0.06], [0.03, tall + 0.1]], 10); }
/** A precast pot with flowers. */
function pot(x, y, r = 0.55, high = 0.8, z = G(x, y) + 0.05) { const [a, b] = L(x, y); k.skin(CAST, [[0.66, 0], [0.86, 0.35], [1, 0.95], [1, 1], [0.88, 1], [0.86, 0.9]].map(([q, h]) => [gon(a, b, r * q, r > 1 ? 24 : 10), z + h * high]), { cap: false }); k.skin(MULCH, [[gon(a, b, r * 0.87, 10), z + high * 0.92]], {}); const many = r > 1 ? 26 : 9; for (let i = 0; i < many; i++) { const e = i * 2.4, q = r * 0.68 * Math.sqrt((i + 0.4) / many); shrub(a + q * cos(e), b + q * sin(e), r * (r > 1 ? 0.19 : 0.3), min(0.42, high * 0.4) * (1.25 - 0.5 * (i / many)), i % 3 ? LEAF[i % 3] : BLOOM[(i / 3) % 5 | 0], { z: z + high * 0.9 }); } }
const bench = (x, y, turn) => k.bench(...L(x, y), turn + TURN, { wood: "paint #3b3833", iron: IRON });

// ---- The paving of the north court and the terrace ----

const Z = P + 0.06, T = F + 0.05, X2 = (s, list) => (s < 0 ? list.map(([x, y]) => [-x, y]).reverse() : list);
const inPool = (x, y) => abs(x) < 3.6 && ((y > 61.6 && y < 71.1) || (y > 47.4 && y < 52.9));
k.quad(JOINT, ...R(box4(-18.4, 41, 18.4, 76.6)).map((p) => [...p, Z - 0.05])); paving(-8, 44, 8, 76.6, Z, { skip: inPool });
for (const s of [-1, 1]) { const X = (a, b) => (s < 0 ? [-b, -a] : [a, b]), pave = (a, y0, b, y1, o) => { const [p, q] = X(a, b); paving(p, y0, q, y1, Z, o); }, gravel = (a, y0, b, y1) => { const [p, q] = X(a, b); k.area(GRAVEL, R(box4(p, y0, q, y1)), 0.05, { cell: 1.8 }); };
  // A band along the north, the way across between the beds, and two square places with the pavilion between them.
  pave(8, 72.6, 22.4, 76.6); pave(19, 76.6, 23, NORTH - 1.2); pave(8, 55.6, 18.2, 58.7); pave(18.2, 62, 28.5, 69, { along: false }); pave(18.2, 45, 28.5, 51.4, { along: false }); pave(18.2, 51.4, 22.4, 62, { along: false }); pave(22.4, 52.6, 30.2, 61.3, { along: false });
  gravel(0, 76.6, 19, NORTH - 0.2); { const [p, q] = X(0.5, 18.6); desert(R(box4(p, 76.9, q, NORTH - 0.5)), { step: 0.9, seed: 9 + s }); }
  gravel(18.2, 41.4, 30.2, 45); gravel(28.5, 45, 30.2, 51.4); gravel(28.5, 62, 30.2, 69); gravel(22.4, 51.4, 30.2, 52.6); gravel(22.4, 61.3, 30.2, 62); gravel(18.2, 69, 22.4, 72.6); gravel(22.4, 69, 30.2, 76.6); gravel(23, 76.6, 30.2, NORTH - 0.2); }
paving(-22.6, 31.6, 22.6, 41.3, T, { skip: (x, y) => abs(x) < 7 && y > 34 && y < 37.4 });
// Where the porches are left out, the terrace goes on to the walls.
paving(-22.6, 22.6, 22.6, 31.6, T); paving(-7.3, -30.5, 7.3, -22.5, T);
// Steps of red stone between the planters.
{ const n = 4; for (let i = 0; i < n; i++) { const z = P + 0.05 + ((T - P - 0.05) * (i + 1)) / n, y = 43.7 - i * 0.6; block(RED[3], 0, (y + 41.2) / 2, 35, y - 41.2, P - 0.3, z - 0.045); block("stone #c08d79", 0, (y + 0.04 + 41.2) / 2, 35, y + 0.04 - 41.2, z - 0.045, z); } for (const x of [-12, 12, -4, 4]) { const p = (y, z) => [...L(x, y), z]; k.bar("metal #a08b5a", p(43.9, P + 1), p(41.3, T + 0.95), 0.05); k.bar("metal #a08b5a", p(43.9, P), p(43.9, P + 1), 0.05); k.bar("metal #a08b5a", p(41.3, T), p(41.3, T + 0.95), 0.05); } }

// ---- The two pools, the round bed between them, and the bed before the temple ----

for (const [y0, y1, a, b] of [[61.3, 71.4, 62.9, 69.8], [47.1, 53.2, 49.2, 51.7]]) {
  // A low basin of ledge rock, and in it a block that is full to its rim.
  planter(box4(-3.8, y0, 3.8, y1), P + 0.45, P + 0.2, { m: WATER, wide: 0.45 }); const r = R(box4(-2.5, a, 2.5, b)); for (let i = 0; i < 4; i++) rock(r[i], r[(i + 1) % 4], P, P + 0.8); k.skin(GRANITE, [[k.inset(r, -0.03), P + 0.8], [k.inset(r, -0.03), P + 0.85], [k.inset(r, 0.12), P + 0.85]], { cap: false }); k.quad(WATER, ...k.inset(r, 0.12).map((p) => [...p, P + 0.855]));
}
planter(gon(0, 57, 2.3, 28), P + 0.5, P + 0.4, { wide: 0.45 }); fillUp(gon(0, 57, 1.75, 16), P + 0.4, { step: 0.62, m: [LEAF[0], LEAF[2], "paint #7d4a4a"], high: 0.5 });
{
  planter(box4(-7.3, 33.8, 7.3, 37.6), F + 0.4, F + 0.32, { wide: 0.32 }); fillUp(box4(-6.9, 34.2, 6.9, 36.2), F + 0.32, { step: 0.68, m: [LEAF[0], LEAF[1], LEAF[2]], high: 0.42, grass: 0.12 });
  for (let u = -6.6; u < 6.7; u += 0.42) for (const e of [36.5, 37]) shrub(...L(u + (e > 36.7 ? 0.2 : 0), e), 0.16, 0.26, BLOOM[floor(roll(u * 7 + e) * 5)], { z: F + 0.36 });
}

// ---- Planters, palms and pavilions, the same on both sides ----

for (const s of [-1, 1]) {
  const X = (list) => (s < 0 ? list.map(([x, y]) => [-x, y]).reverse() : list), at = (x, y) => L(s * x, y);
  // Two long beds of gravel with a low wall: small trees along the middle of the court, a green strip, and fan palms on the outside.
  for (const [y0, y1, rows] of [[59.3, 72.2, [70.5, 65.9, 61.6]], [44.4, 55.2, [54, 49.1, 45.6]]]) {
    const top = P + 0.4, z = P + 0.33; planter(X(box4(8.3, y0, 17.9, y1)), top, z, { m: GRAVEL }); const strip = X(box4(11.4, y0 + 0.7, 12.9, y1 - 0.7)); k.area(MULCH, R(strip), 0, { level: () => z + 0.03, cell: 32 }); fillUp(strip, z + 0.03, { step: 0.6, high: 0.42, grass: 0.35, seed: y0 + s });
    for (const y of rows) { myrtle(...at(9.8, y), 3 + 0.5 * roll(y * s), z - 0.02); palm(...at(15.9, y), 7.2 + 1.1 * roll(y * 3 + s), z); } for (let y = y0 + 0.9; y < y1 - 0.6; y += 0.95) { tuft(...at(17.2, y), 0.4, 0.6, STRAW[floor(roll(y) * 4)], { z, blades: 6 }); if (roll(y * 7 + s) < 0.6) shrub(...at(14.1 + 0.5 * roll(y), y), 0.32, 0.4, LEAF[floor(roll(y * 3) * 5)], { z }); }
  }
  // A green strip in the way across, and one in each square place.
  for (const [x0, y0, x1, y1] of [[12, 56.7, 17, 57.6], [22, 65, 27, 66.5], [22, 48.1, 27, 49.6]]) { const b = X(box4(x0, y0, x1, y1)); planter(b, P + 0.36, P + 0.29, { wide: 0.2 }); fillUp(k.inset(b, 0.3), P + 0.29, { step: 0.55, high: 0.4, grass: 0.4, seed: x0 + y0 }); }
  // The pavilion: four plain posts and a flat roof, with benches in its shade.
  { const cx = s * 26.2, cy = 57, w = 7.2, d = 8.3, b = Z + 3.35, r = R(box4(cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2)); for (const i of [-1, 1]) for (const j of [-1, 1]) block(CAST, cx + i * (w / 2 - 0.65), cy + j * (d / 2 - 0.65), 1.15, 1.15, Z - 0.4, b + 0.02);
    k.skin(CAST, [[r, b], [r, b + 1.1]], { cap: false }); k.quad("stone #e4d3c2", ...r.map((p) => [...p, b + 1.1])); k.quad("paint #d8b59b", ...[...r].reverse().map((p) => [...p, b])); k.lathe("lamp #ffe2b4", ...L(cx, cy), [[0.18, b - 0.01], [0.18, b - 0.06], [0.02, b - 0.07]], 12); for (const y of [-2, 2]) { bench(cx - 1.2, cy + y, 0); bench(cx + 1.2, cy + y, 0); } }
  for (const [x, y] of [[27.9, 62.8], [27.9, 68.4], [27.9, 45.6], [27.9, 50.8]]) pot(s * x, y, 0.5, 0.75, Z); for (const y of [65.7, 48.8]) bench(s * 28, y, s < 0 ? 90 : -90);
  for (const [x, y] of [[8.8, 74.8], [19, 57.2], [20.4, 71.6], [21.8, 39.8], [11.4, 39.8]]) light(s * x, y);

  // ---- Outside the court: gravel with shrubs, the lawn, and grass along the fence ----

  k.area((x) => (floor(x * 3.7) % 2 ? GRAVEL : GRAVEL2), R(X([[22.6, 34], [40.62, 34], [40.62, NORTH - 0.2], [30.2, NORTH - 0.2], [30.2, 41.4], [22.6, 41.4]])), 0.05, { cell: 1.8 });
  k.area((x, y) => (floor((y + 300) / 1.8) % 2 ? LAWN : LAWN2), R(X([[22.8, 37.2], [37.8, 37.2], [37.8, 76.4], [22.8, 76.4], [22.8, 74], [33, 74], [33, 40.3], [22.8, 40.3]])), 0.09, { cell: 1.8 });
  desert(R(X(box4(30.4, 42, 32.8, 73.4))), { step: 1.25, seed: 3 + s }); desert(R(X(box4(38, 34.6, 40.2, 78.6))), { step: 1.2, seed: 5 + s, mixOf: [0.75, 0.95, 1] }); desert(R(X(box4(18.6, 41.6, 30, 44.6))), { step: 1.2, seed: 6 + s }); desert(R(X(box4(18.6, 69.4, 30.4, 72.2))), { step: 1.2, seed: 7 + s });
  for (const y of [47, 54, 61, 68]) myrtle(...at(31.6, y + roll(y) * 2), 3, undefined, LEAF[3]); for (const y of [40, 49, 58, 67, 75]) myrtle(...at(39.3, y), 3, undefined, LEAF[0]);
  // Two walks from the side to the terrace, with a bed between them, and a short way across.
  for (const [y0, y1] of [[31.7, 33.9], [24, 26.4]]) slope(...(s < 0 ? [-43, y0, -22.6, y1] : [22.6, y0, 43, y1]), 0.07); { const [a, b] = s < 0 ? [-34.4, -32.4] : [32.4, 34.4]; slope(a, 26.4, b, 31.7, 0.07); } k.area(GRAVEL, R(X(box4(22.8, 26.4, 32.4, 31.7))), 0.05, { cell: 1.8 }); k.area(GRAVEL, R(X(box4(34.4, 26.4, 42.7, 31.7))), 0.05, { cell: 1.8 }); desert(R(X(box4(23.2, 26.8, 32, 31.3))), { step: 0.95, seed: 13 + s, mixOf: [0.3, 0.9, 0.95] }); desert(R(X(box4(34.8, 26.8, 40.2, 31.3))), { step: 0.95, seed: 14 + s, mixOf: [0.3, 0.9, 0.95] });
  if (s < 0) {
    // West: gravel with shrubs, and the walk along the south side that turns the corner.
    k.area((x) => (floor(x * 3.7) % 2 ? GRAVEL : GRAVEL2), R([[-40.62, -39.4], [-22.8, -39.4], [-22.8, 24], [-40.62, 24]]), 0.05, { cell: 1.8 }); k.area(WALK, R([[-34.4, -25.3], [-7.4, -25.3], [-7.4, -23], [-32.2, -23], [-32.2, -17], [-34.4, -17]]), 0.1, { cell: 1.8 });
    const free = (x, y) => { const [a, b] = back(x, y); return (b < -22.6 && b > -25.7 && a > -34.8) || (abs(a + 33.3) < 1.5 && b < -16.6 && b > -25.7); }; desert(R(box4(-40, -36, -23.2, 23.6)), { step: 1.5, seed: 11, skip: free }); for (const y of [20, 13, 5, -3, -11, -20, -29, -34]) for (const x of [-38.8, -28.6]) if (!free(...L(x, y))) myrtle(...L(x, y + 2 * roll(x + y)), 3.2, undefined, LEAF[x < -30 ? 3 : 0]); for (const y of [20, -3]) light(-39.6, y);
  } else {
    // East: gravel with shrubs around the walled yard, and the way in for deliveries.
    k.area((x) => (floor(x * 3.7) % 2 ? GRAVEL : GRAVEL2), R([[22.8, 6], [40.62, 6], [40.62, 24], [22.8, 24]]), 0.05, { cell: 1.8 }); k.area(GRAVEL, R([[32.4, -8.4], [40.62, -8.4], [40.62, 6], [32.4, 6]]), 0.05, { cell: 1.8 }); k.area(WALK, R([[32, -16.4], [43, -16.4], [43, -8.4], [32, -8.4]]), 0.08, { cell: 1.8 }); k.area(GRAVEL, R([[22.8, -39.4], [40.62, -39.4], [40.62, -16.4], [22.8, -16.4]]), 0.05, { cell: 1.8 }); k.area(WALK, R(box4(7.4, -25.3, 17.7, -23)), 0.1, { cell: 1.8 });
    { const H = F + 1.9, w = (a, b) => ledge(a, b, -1, H); w([22, 5.6], [32.1, 5.6]); w([32, 5.6], [32, -10.9]); k.quad("stone #6f7a7a", ...R([[22, -10.9], [31.8, -10.9], [31.8, 5.4], [22, 5.4]]).map((p) => [...p, F + 0.05])); }
    desert(R(box4(23.4, 6.6, 40, 23.6)), { step: 1.5, seed: 21 }); desert(R(box4(33, -8, 40, 5.6)), { step: 1.5, seed: 22 }); desert(R(box4(23.4, -36, 40, -17)), { step: 1.5, seed: 23 }); for (const [x, y] of [[33, 21], [27, 15], [36, 12], [37, 2], [36, -5], [25.5, -20], [29, -25], [35, -29], [26, -33]]) myrtle(...L(x, y), 3.2, undefined, LEAF[floor(roll(x) * 4)]);
  }
  for (const b of [box4(12.2, 19.2, 22.78, 22.6), box4(12.2, -22.85, 22.78, -19.2)]) k.area(GRAVEL, R(X(b)), 0.045, { cell: 1.8 });
  // Two palms before the south front, on each side.
  palm(...at(11.6, -28.4), 6.6); palm(...at(18, -28), 6.8);

  // ---- The south side: beds along the wall, lawns, a sloping walk, and a dark shade roof ----

  { const near = X(box4(7.2, -30.6, 22.8, -22.7)); k.area((x) => (floor(x * 3.7) % 2 ? GRAVEL : GRAVEL2), R(near), 0.05, { cell: 1.8 }); desert(R(X(box4(7.6, -30.2, 22.6, -26.6))), { step: 0.95, seed: 31 + s, mixOf: [0.25, 0.92, 0.96] }); desert(R(X(box4(18.2, -25.6, 22.4, -22.9))), { step: 1, seed: 33 + s }); for (const x of [8.6, 12.6, 16.6, 20.4]) k.bollard(...at(x, -26.8), { m: IRON }); }
  k.area((x, y) => (floor((x + 300) / 1.8) % 2 ? LAWN : LAWN2), R(X(box4(7.4, -36.4, 22.8, -31))), 0.09, { cell: 1.8 }); slope(...(s < 0 ? [-42.7, -38.9, -5.5, -36.5] : [5.5, -38.9, 42.7, -36.5]), 0.09);
  { const [a, b] = s < 0 ? [-7.3, -3.35] : [3.35, 7.3]; paving(a, -36.5, b, -30.5, T); }
  k.area((x, y) => (floor((x + 300) / 1.8) % 2 ? LAWN : LAWN2), R(X(box4(8.6, -44, 20, -39.1))), 0.09, { cell: 1.2 }); k.area(GRAVEL, R(X(box4(5.4, -44, 8.6, -38.9))), 0.05, { cell: 1.2 }); desert(R(X(box4(6, -43.6, 8.4, -39.2))), { step: 0.9, seed: 37 + s }); k.area(GRAVEL, R(X(box4(20, -50.5, 40.62, -38.9))), 0.05, { cell: 1.8 }); desert(R(X(box4(20.4, -50, 40, -39.4))), { step: 1.5, seed: 35 + s }); { const [a, b] = s < 0 ? [-20, -5.6] : [5.6, 20]; paving(a, -50.2, b, -44, S + 0.05); }
  { // The shade roof: pairs of dark posts, long beams, and slats across them.
    const x0 = 8, x1 = 18.2, y0 = -49.2, y1 = -44.4, z = S + 0.05, D = "metal #35302b", D2 = "metal #423c35"; for (const x of [9, 11.7, 14.5, 17.2]) for (const y of [y0 + 0.8, y1 - 0.8]) { for (const e of [-0.2, 0.2]) block(D2, s * x + e, y, 0.2, 0.34, z - 0.3, z + 2.95); block(D, s * x, y, 0.75, 0.55, z - 0.2, z + 0.28); }
    for (const y of [y0 + 0.6, y0 + 1, y1 - 1, y1 - 0.6]) block(D, (s * (x0 + x1)) / 2, y, x1 - x0, 0.12, z + 2.75, z + 3.05); for (let x = x0 + 0.2; x < x1; x += 0.85) block(D2, s * x, (y0 + y1) / 2, 0.12, y1 - y0 + 0.5, z + 3.05, z + 3.27); for (let y = y0 - 0.1; y < y1 + 0.2; y += 0.26) block(D, (s * (x0 + x1)) / 2, y, x1 - x0 + 0.5, 0.13, z + 3.27, z + 3.36);
    for (const x of [10.4, 13.1, 15.8]) bench(s * x, -47.6, 180); pot(s * 6.5, -45, 0.5, 0.75, z); pot(s * 19, -45, 0.5, 0.75, z); }
  light(s * 7.2, -43.2); light(s * 6.9, -29.6); light(s * 21.6, -36);
}

// ---- The middle of the south side ----

{
  paving(-3.36, -36.5, 3.36, -30.5, T); planter(box4(-3, -35.7, 3, -30.9), F + 0.25, F + 0.2, { wide: 0.25 }); fillUp(box4(-2.6, -35.3, 2.6, -31.3), F + 0.2, { step: 0.7, high: 0.4, m: [LEAF[0], "paint #8a4a48", LEAF[3], "paint #c9b248"], grass: 0.15 }); paving(-5.5, -39.2, 5.5, -36.3, T);
  const n = 4; for (let i = 0; i < n; i++) { const z = S + 0.05 + ((T - S - 0.05) * (n - i)) / n, y = -39.2 - i * 0.85; block(RED[3], 0, y - 0.425, 11, 0.85, S - 0.4, z - 0.045); void 0; block("stone #c08d79", 0, y - 0.425, 11, 0.9, z - 0.045, z); } paving(-5.6, -50.2, 5.6, -42.6, S + 0.05);
  for (const x of [-5.6, 5.6]) { ledge([x, -39.4], [x, -42.7], S - 0.3, T + 0.12, { thick: 0.5 }); const p = (y, z) => [...L(x * 0.93, y), z]; k.bar(IRON, p(-39.2, T + 0.95), p(-42.6, S + 1), 0.05); for (const [y, z] of [[-39.2, T], [-40.9, (S + T) / 2], [-42.6, S]]) k.bar(IRON, p(y, z), p(y, z + 1), 0.05); }
}

// ---- The walls and the fence ----

/** A dark fence of thin bars between two rails, with a stouter post now and then, on the land or on a wall. */
function fence(points, { foot = (x, y) => k.ground(x, y) + 0.05, high = 1.5, every = 2.6 } = {}) {
  k.along(R(points), every, (a, b, d) => { const l = hypot(b[0] - a[0], b[1] - a[1]), za = foot(...a), zb = foot(...b), n = max(2, round(l / 0.25)), turn = (Math.atan2(d[1], d[0]) * 180) / PI; k.prism(IRON, rect(...a, 0.09, 0.09, turn), za - 0.15, za + high + 0.12); for (const h of [0.14, high - 0.32, high - 0.06]) k.bar(IRON, [...a, za + h], [...b, zb + h], 0.045); for (let i = 1; i < n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z = za + (zb - za) * t, e = [d[0] * 0.012, d[1] * 0.012], q = [[p[0] - e[0], p[1] - e[1], z + 0.06], [p[0] + e[0], p[1] + e[1], z + 0.06], [p[0] + e[0], p[1] + e[1], z + high + 0.06], [p[0] - e[0], p[1] - e[1], z + high + 0.06]]; k.quad(IRON, ...q); } });
}
/** A plain precast fence post with a cap. */
const column = (x, y, high = 1.95, z = G(x, y)) => { block(CAST, x, y, 0.56, 0.56, z - 0.4, z + high); block(CASTED, x, y, 0.72, 0.72, z + high, z + high + 0.13); };
/** Two leaves of a gate that stand open. */
const gate = (x, y, wide, inward, z = G(x, y) + 0.05) => { for (const s of [-1, 1]) { const q = inward[0] ? [x, y + (s * wide) / 2] : [x + (s * wide) / 2, y], p = (u, h) => [...L(q[0] + inward[0] * u, q[1] + inward[1] * u), z + h]; const l = wide / 2 - 0.1; for (const h of [0.12, 1.1, 1.55]) k.bar(IRON, p(0, h), p(l, h), 0.05); for (let u = 0; u <= l + 0.01; u += l / 9) k.bar(IRON, p(u, 0.1), p(u, 1.7), 0.03); } };
{
  const top = P + 0.42, on = () => top + 0.02, N = NORTH; const low = -0.9; for (const [a, b] of [[-19.1, 19.1], [22.9, SIDE], [-SIDE, -22.9]]) { ledge([a, N], [b, N], low, top); fence([[a + 0.2, N], [b - 0.2, N]], { foot: on, high: 1.15 }); }
  // North stairs with gates, on both sides of the name stone.
  for (const s of [-1, 1]) { const x = s * 21, z1 = Z, z0 = G(x, N + 2) + 0.06, n = 3; for (let i = 0; i < n; i++) block(i % 2 ? WALK : CURB, x, (N - 1.4 + N + 0.7 - i * 0.6) / 2, 3.3, 2.1 - i * 0.6, z0 - 0.4, z0 + ((z1 - z0) * (i + 1)) / n); for (const e of [-1.95, 1.95]) { column(x + e, N, 2.0, P); ledge([x + e, N - 1.6], [x + e, N - 0.4], low, top - 0.1, { thick: 0.36 }); } gate(x, N - 0.4, 3.2, [0, -1], Z); }
  // Along the sides, with a gate where the walk comes in.
  for (const s of [-1, 1]) { const x = s * SIDE; fence([[x, N], [x, 34.4]]); fence([[x, 31.2], [x, 26.9]]); fence([[x, 23.5]].concat(s > 0 ? [[x, -8]] : [[x, -36.2]])); fence(s > 0 ? [[x, -16.8], [x, -36.2]] : [[x, -39.2], [x, -39.4]]); fence([[x, -39.4], [x, SOUTH]]); for (const y of [34.4, 31.2, 26.9, 23.5, -36.2, -39.2]) column(x, y); if (s > 0) for (const y of [-8, -16.8]) column(x, y); column(x, N, 2, P * 0.5); column(x, SOUTH); for (const y of [32.8, 25.2]) gate(x, y, 2.9, [-s, 0]); fence([[x, SOUTH], [s * 21.2, SOUTH]]); ledge([s * 21, SOUTH], [s * 4.1, SOUTH], -0.8, S + 0.95); }
  // The south gate and the last steps.
  for (const x of [-3.7, 3.7]) column(x, SOUTH, 1.95, S); gate(0, SOUTH + 0.3, 6.6, [0, 1], S + 0.05); { const z0 = G(0, SOUTH - 3) + 0.06, z1 = S + 0.05, n = 3; for (let i = 0; i < n; i++) block(i % 2 ? WALK : CURB, 0, (SOUTH + 0.2 + SOUTH - 1.5 + i * 0.5) / 2, 6.8, 1.7 - i * 0.5, z0 - 0.4, z0 + ((z1 - z0) * (i + 1)) / n); for (const x of [-3.7, 3.7]) ledge([x, SOUTH - 0.4], [x, SOUTH - 2], -0.8, S + 0.25, { thick: 0.45 }); }
}

// ---- The name stone and the walk before it ----

{
  const y = NORTH + 1.2, z = G(0, y + 0.8), f = (w, d, h) => [R(box4(-w / 2, y - 0.62, w / 2, y - 0.62 + d)), z + h]; k.skin(CAST, [f(9.7, 1.7, -0.5), f(9.7, 1.7, 0.2), f(9.6, 1.64, 0.25), f(9.35, 1.5, 0.27), f(9.35, 1.5, 0.36), f(9.1, 1.36, 0.42), f(9.1, 1.36, 0.5), f(8.55, 1.05, 0.56), f(8.55, 1.05, 1.62)], { cap: false }); k.skin(CASTED, [f(8.55, 1.05, 1.62), f(8.6, 1.08, 1.64), f(8.6, 1.08, 1.74), f(8.4, 0.95, 1.78)]);
  const face = y + 0.43, line = (u0, u1, v0, v1) => k.quad("paint #cfa88f", ...[[u1, v0], [u0, v0], [u0, v1], [u1, v1]].map(([u, v]) => [...L(u, face + 0.008), z + v]).reverse().reverse()); for (const [a, b, c, d] of [[-4.05, 4.05, 0.68, 0.7], [-4.05, 4.05, 1.5, 1.52], [-4.05, -4.03, 0.68, 1.52], [4.03, 4.05, 0.68, 1.52]]) line(a, b, c, d);
  for (const [words, high, v, gap] of [["THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.15, 1.17, 0.06], ["RED CLIFFS UTAH TEMPLE", 0.13, 0.89, 0.22]]) text(k, "paint #5b4437", words, high, (u, e) => [...L(-u, face + 0.014), z + v + e], { gap });
  for (const s of [-1, 1]) pot(s * 5.9, y + 2.4, 1.15, 1.55, z + 0.05);
  // A row of flowers at its foot, and beds on both sides.
  k.area(MULCH, R(box4(-4.9, y + 1.1, 4.9, y + 1.95)), 0.08, { cell: 32 }); for (let u = -4.7; u < 4.8; u += 0.36) for (const e of [1.35, 1.7]) shrub(...L(u + (e > 1.5 ? 0.18 : 0), y + e), 0.17, 0.3, roll(u * 3 + e) < 0.45 ? LEAF[1] : BLOOM[floor(roll(u * 9 + e) * 5)]);
  for (const s of [-1, 1]) { const X = (a, b) => (s < 0 ? [-b, -a] : [a, b]), r = (a, y0, b, y1) => { const [p, q] = X(a, b); return R(box4(p, y0, q, y1)); }; k.area(GRAVEL, r(4.9, NORTH + 0.1, 19, 82.3), 0.05, { cell: 6 }); desert(r(7.4, NORTH + 0.6, 18.6, 82), { step: 1.05, seed: 41 + s, mixOf: [0.3, 0.86, 0.9] }); k.area(GRAVEL, r(23, NORTH + 0.1, 45.7, 82.3), 0.05, { cell: 6 }); desert(r(23.4, NORTH + 0.6, 42, 82), { step: 1.2, seed: 43 + s }); k.area(WALK, r(19, NORTH + 0.8, 23, 82.3), 0.06, { cell: 6 }); }
  k.area(WALK, R(box4(-4.9, y + 1.95, 4.9, 82.5)), 0.08, { cell: 6 });
  k.walk(R([[-45.7, 83.6], [45.7, 83.6]]), 2.6, { m: WALK, h: 0.1, every: 1.6 });
}
// The gravel bank between that walk and the ring road, which the map draws itself.
{
  const ring = [[-59.7, 81.8], [-33.1, 87.9], [-15.8, 90.9], [3.6, 91.7], [50.7, 84.8]], edge = k.ribbon(ring, 8.6)[1], walk = R([[42, 84.85], [-42, 84.85]]), bank = [...edge.map((p, i) => (i === 0 ? [-47, 81.6] : i === 4 ? [47, 83.5] : p)), ...walk]; const a = bank.reduce((t, p, i) => t + p[0] * bank[(i + 1) % bank.length][1] - bank[(i + 1) % bank.length][0] * p[1], 0), r = a > 0 ? bank : [...bank].reverse(); k.area(GRAVEL, r, 0.05, { cell: 6 }); k.curb(edge.slice(1, 4), { m: CURB, h: 0.2 }); desert(r, { step: 1.5, seed: 51 }); for (const [x, y] of [[-26, 85.4], [-19, 86.4], [-10.5, 87], [9, 87], [17.5, 86.4], [25, 85.4]]) myrtle(...L(x, y), 3, undefined, "paint #8a4f4a");
}

// ---- The strips along both sides: grass at the fence, a wide walk with posts, and gravel islands ----

for (const s of [-1, 1]) {
  const X = (a, b) => (s < 0 ? [-b, -a] : [a, b]), r = (a, y0, b, y1) => { const [p, q] = X(a, b); return R(box4(p, y0, q, y1)); }; k.area(GRAVEL, r(40.58, -52, 42.7, NORTH - 1), 0.05, { cell: 6 }); for (let y = -51; y < 78; y += 1) if (abs(y - 32.8) > 1.8 && abs(y - 25.2) > 1.8 && abs(y + 37.7) > 1.8 && (s < 0 || abs(y + 12.4) > 4.6)) tuft(...L(s * (41.8 + 0.5 * (roll(y * 3 + s) - 0.5)), y), 0.5, 0.75, STRAW[floor(roll(y * 7) * 4)], { blades: 6 });
  k.area(WALK, r(42.7, -52, 45.7, 81), 0.1, { cell: 6 }); k.area(WALK, r(45.7, 20, 49, 41), 0.1, { cell: 6 }); for (let y = -48; y < 80; y += 4) k.path("stone #b7afa3", R([[s * 42.8, y], [s * 45.6, y]]), 0.04, 0.115); for (const [a, b] of [[-52, -49], [-22.5, 48.8], [76.2, 79]]) k.curb(R([[s * 49, a], [s * 49, b]]), { m: CURB, h: 0.17 }); for (const [a, b] of [[-49, -22.5], [48.8, 76.2]]) { k.area(ASPHALT, r(45.7, a, 49.1, b), 0.05, { cell: 6 }); k.bays(R([[s * 49.6, a], [s * 49.6, b]]), s * 0.2, { full: 0.75, seed: a + 90 + s, h: 0.08, deep: 3.9, stops: false }); }
  for (const [a, b] of [[-52, -49], ...(s > 0 ? [[-22.5, -17]] : [[-22.5, -5.6]]), [-3.2, 4.4], [6.8, 20], [41, 48.8], [76.2, 79]]) { k.area(GRAVEL, r(45.7, a, 48.9, b), 0.05, { cell: 6 }); if (b - a > 1) desert(r(46, a + 0.4, 48.6, b - 0.4), { step: 1.55, seed: 61 + a + s }); if (b - a > 10) for (let y = a + 4; y < b - 3; y += 9) myrtle(...L(s * 47.3, y), 3.2, undefined, LEAF[1]); } for (const [a, b] of [...(s > 0 ? [[-17, -5.6]] : []), [-5.6, -3.2], [4.4, 6.8]]) k.area(WALK, r(45.7, a, 49, b), 0.1, { cell: 6 });
  for (let i = 0; i < 7; i++) for (const e of [0, 1]) if (i % 3 !== 2) { const [x, y] = L(s * (46.4 + e * 0.9), 23 + i * 2.6); k.post(IRON, x, y, [[0.1, 0], [0.1, 1], [0.05, 1.04]], 8); } for (const y of [-20.5, 12, 44.5, 77.5]) light(s * 46.4, y, 4.6);
}
// South of the wall: gravel with grass and two tall palms, a walk from side to side, and the way down to the road.
for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-49, -3.6] : [3.6, 49]; for (const [y0, y1] of [[-61, -54.9], [-52.9, SOUTH + 0.02]]) k.area(GRAVEL, R(box4(a, y0, b, y1)), 0.05, { cell: 6 }); k.area(GRAVEL, R(s < 0 ? box4(a, -54.9, -45.7, -52.9) : box4(45.7, -54.9, b, -52.9)), 0.05, { cell: 6 }); desert(R(box4(a + 0.5, -60.4, b - 0.5, SOUTH - 0.8)), { step: 1.75, seed: 71 + s, mixOf: [0.6, 0.85, 0.98], skip: (x, y) => abs(back(x, y)[1] + 53.9) < 1.5 }); k.area(WALK, R(s < 0 ? box4(-45.7, -54.9, -3.6, -52.9) : box4(3.6, -54.9, 45.7, -52.9)), 0.09, { cell: 6 }); palm(...L(s * 8.4, -51.9), 7.8); palm(...L(s * 17.5, -51.9), 7.4); for (const x of [26, 34, 42]) myrtle(...L(s * x, -57), 3.2, undefined, LEAF[0]); } k.area(WALK, R(box4(-3.6, -61, 3.6, SOUTH - 1.4)), 0.07, { cell: 6 });

// ---- The palm drive from the north ----

{
  // Its two lanes are the map's own roads. Between them lie a lawn with one bed, and farther north gravel with rows of agaves.
  const west = (y) => -15.8 - (y - 90.9) * 0.0136, east = (y) => 3.5 - (y - 91.7) * 0.004 - max(0, y - 157) * 0.018, half = (y) => (east(y) - west(y)) / 2 - 4.1, mid = (y) => (west(y) + east(y)) / 2;
  for (const [a, b] of [[99, 150.5], [164, 199]]) { const n = 14, r = []; for (const [y0, d] of [[a, -1], [b, 1]]) for (let i = 0; i <= n; i++) { const e = d < 0 ? PI + (i / n) * PI : (i / n) * PI, q = half(y0), y = y0 + (d < 0 ? q : -q) + q * sin(e); r.push([mid(y) + q * cos(e), y]); } k.area(GRAVEL, r, 0.06, { cell: 6 }); k.curb([...r, r[0]], { m: CURB, h: 0.2 }); if (a > 120) { desert(k.inset(r, 1), { step: 1.35, seed: 83, mixOf: [0, 0.12, 1] }); continue; } const lawn = k.inset(r, 1.25); k.area((x, y) => (floor((y + 300) / 2) % 2 ? LAWN : LAWN2), lawn, 0.1, { cell: 2.2 }); desert(r, { step: 1.15, seed: 81 + a, mixOf: [0.7, 0.94, 1], skip: (x, y) => inside([x, y], k.inset(r, 1)) });
    { const y = 125.6, bed = rect(mid(y), y, 5.2, 15.8); k.area(GRAVEL2, bed, 0.13, { cell: 6 }); desert(bed, { step: 0.85, seed: 85 + y, mixOf: [0.2, 0.7, 0.96] }); } }
  for (const s of [-1, 1]) { const line = (y) => (s < 0 ? west(y) : east(y)) + s * 6.1; for (const [a, b] of [[99, 151], [163, 199]]) { const q = (o) => [a, (a + b) / 2, b].map((y) => [line(y) + s * o, y]), ring = (o0, o1) => { const r = [...q(o0), ...q(o1).reverse()]; return s > 0 ? [r[0], r[5], r[4], r[3], r[2], r[1]] : r.slice().reverse().reverse(); }; const fix = (r) => (r.reduce((t, p, i) => t + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0 ? r : [...r].reverse()); k.area(GRAVEL, fix(ring(-1.9, 1.6)), 0.05, { cell: 6 }); k.area(WALK, fix(ring(1.6, 3.6)), 0.09, { cell: 6 }); k.area(LAWN, fix(ring(3.6, 8.4)), 0.07, { cell: 6 }); k.curb(q(-1.9), { m: CURB, h: 0.18 }); desert(fix(ring(-1.5, 1.4)), { step: 1.7, seed: 91 + a + s, mixOf: [0.6, 0.9, 0.98] }); for (let y = a + 3; y < b - 1; y += 6.2) palm(line(y), y, 7 + 1.2 * roll(y * 5 + s)); for (let y = a + 6.8; y < b; y += 22.8) { const [x2, y2] = back(line(y), y); light(x2, y2, 4.8); } } }
}

// ---- Parking on both sides ----

{
  const LOTS = [{ ring: [[-127, -57], [-122.4, -66], [-111, -71.5], [-98, -72.6], [-51.6, -72], L(-49, -52), L(-49, 79), [-55.4, 82.6], [-60.6, 85.2], [-127.4, 84]], aisles: [[-123.1, 80.1, -121.7, -55.4], [-101.9, 80.7, -99.3, -67.9], [-81.8, 81.2, -77.5, -69], [-59.7, 81.8, -57.8, -68.6]] }, { ring: [L(49, 79), L(49, -52), [47.2, -70], [108.6, -69.4], [116.8, -67], [121.8, -61.6], [120.8, -4.6], [120.4, 2.6], [119.2, 90], [51, 88.6], [45.5, 85.4]], aisles: [[50.7, 84.8, 53.1, -66.4], [70.5, 85.3, 74.4, -66.2], [93, 85.9, 95.5, -65.9], [114.5, 86.4, 117.2, -59.8]] }];
  LOTS.forEach(({ ring, aisles }, lot) => {
    k.area(ASPHALT, ring, 0.05, { cell: 32 }); const ax = (i, y) => { const [x0, y0, x1, y1] = aisles[i]; return x0 + ((x1 - x0) * (y0 - y)) / (y0 - y1); }, Y = lot ? [[16.5, 78], [-59, -20.5]] : [[14, 74], [-61, -23.5]]; let seed = 1 + lot * 40;
    for (const [y0, y1] of Y) {
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { if ((i === 0 && s < 0 && !lot) || (i === 3 && s > 0 && lot)) { /* the outer edge has its own row */ } if ((lot ? i === 0 && s < 0 : i === 3 && s > 0)) continue; k.bays([[ax(i, y0 + 3), y0 + 3], [ax(i, y1 - 3), y1 - 3]], -s * 3.5, { full: 0.2, seed: seed++, h: 0.08, deep: 5.2, stops: false, skip: (x, y) => !inside([x, y], ring) }); }
      // Islands of gravel between the rows, with a rounded cap at both ends.
      for (let i = 0; i < 3; i++) { const c = (y) => (ax(i, y) + ax(i + 1, y)) / 2, h = (y) => max(0.7, (ax(i + 1, y) - ax(i, y)) / 2 - 8.9), body = [[c(y0) - h(y0), y0], [c(y0) + h(y0), y0], [c(y1) + h(y1), y1], [c(y1) - h(y1), y1]]; k.area(GRAVEL, body, 0.1, { cell: 32 }); k.curb([...body, body[0]], { m: CURB, h: 0.2 }); for (let y = y0 + 2; y < y1; y += 2.3) { const q = [c(y) + (roll(y * 3 + i) - 0.5) * h(y), y]; if (roll(y * 9 + i) < 0.5) tuft(...q, 0.45, 0.65, STRAW[floor(roll(y) * 4)]); else shrub(...q, 0.42, 0.5, LEAF[floor(roll(y * 5) * 5)]); }
        for (const [y, d] of [[y0, -1], [y1, 1]]) { const w = 8.2, e = [[c(y) - w, y], [c(y) + w, y], [c(y) + w - 1, y + d * 2.6], [c(y) - w + 1, y + d * 2.6]], r = d > 0 ? e : [...e].reverse(); k.area(GRAVEL, r, 0.12, { cell: 32 }); k.curb([...r, r[0]], { m: CURB, h: 0.22 }); desert(r, { step: 1.8, seed: seed + i + y }); }
        k.mast(c((y0 + y1) / 2), (y0 + y1) / 2, 0, { tall: 7, m: IRON }); }
    }
    // The green strip in the middle.
    { const y0 = lot ? -10.6 : -14.4, y1 = lot ? 7 : 4.6, x0 = ax(0, 0) + (lot ? 7 : 8), x1 = ax(3, 0) - (lot ? 8 : 7), r = box4(x0, (y0 + y1) / 2 - 3, x1, (y0 + y1) / 2 + 3); k.area(LAWN, r, 0.12, { cell: 16 }); k.curb([...r, r[0]], { m: CURB, h: 0.22 }); desert(box4(x0 + 1, (y0 + y1) / 2 - 1.2, x1 - 1, (y0 + y1) / 2 + 1.2), { step: 1.9, seed: 200 + lot }); for (const s of [-1, 1]) k.bays([[x0, (y0 + y1) / 2 + s * 3], [x1, (y0 + y1) / 2 + s * 3]], s * 0.15, { full: 0.3, seed: seed++, h: 0.08, deep: 4.9, stops: false }); }
  });
  // Gravel with desert plants around the lots.
  for (const r of [[[-128, -52], [-123.4, -67], [-111.6, -72.9], [-98, -74], [118, -71.2], [124, -62], [146, -62], [146, -84], [-60, -84], [-104, -80], [-140, -66]], [[-138, 86], [-60, 87], [-33, 93.4], [-22.6, 95], [-22.8, 110], [-138, 110]], [[10, 97], [52, 90.6], [120, 92.6], [145, 92.6], [145, 112], [10, 111]]]) { k.area(GRAVEL, r, 0.05, { cell: 32 }); desert(r, { step: 5, seed: 300 + r.length, big: 1.35 }); }
}

k.save(out, { crease: 80 });
if (process.argv.includes("--palms")) console.log(JSON.stringify(palms));
