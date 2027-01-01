// Small parts that the grounds and the parking of the Taylorsville Utah Temple share: beds, flowers, paving, plain fences, walls and lamps.
// The temple is from 2024, so what is built here is plain on purpose: straight walls, square posts, a fence of upright bars and simple lamps. Which plant stands where and the flowers' colors are typical, not recorded.
import { inside, rect, roll } from "./temple-kit.mjs";
import { park } from "./taylorsville.mjs";

const { PI, ceil, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
export const PAVE = ["concrete #d6d2c8", "concrete #d2cdc3"], PAVER = ["stone #c6bfb1", "stone #beb7a9"], CURB = "concrete #cdc8bc", JOINT = "stone #b7b1a4", BARK = "dull #6b4a39", SOIL = "dull #5b4132", STONE = "ashlar #ddd2bf", CAP = "stone #e6dccb", PRECAST = "concrete #a9a59c", IRON = "metal #26292b", ASPHALT = "dull #56585b", LINE = "paint #e9e8e2", GLOW = "lamp #ffe6bd";
export const LAWN = ["lawn #5f8442", "lawn #658947", "lawn #5b7f3f"], HEDGE = "planting #3c5c33", JUNIPER = ["planting #34533a", "planting #3d5d3c"], LEAF = ["planting #4b6f38", "planting #5b7f3e", "planting #3d6036", "planting #6f8544"], SAGE = "planting #8b9872", STRAW = "planting #a8975a", WINE = "planting #6e333a";
export const PANSY = ["planting #5b3a8c", "planting #f0c233", "planting #7a63c4", "planting #efa92e", "planting #4a2b63", "planting #f1ece4"], ROSE = ["planting #b8283f", "planting #d6455a", "planting #a11f38"], PINK = ["planting #c9507c", "planting #e08aa8", "planting #f2e9ec", "planting #a33a66"];

export function parts() {
  const k = park(), g = k.ground, box = (ring) => [min(...ring.map((p) => p[0])), max(...ring.map((p) => p[0])), min(...ring.map((p) => p[1])), max(...ring.map((p) => p[1]))];
  /** Lines between slabs, square to north. */
  k.joints = (ring, every, level = g, h = 0.07, m = JOINT) => { const [x0, x1, y0, y1] = box(ring), q = (a, b) => { const L = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / L) * 0.02, ((b[0] - a[0]) / L) * 0.02], many = ceil(L / 1.25); for (let i = 0; i < many; i++) { const c = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * i) / many), d = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * (i + 1)) / many); if (!inside([(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], ring)) continue; const P = (p, s) => [p[0] + n[0] * s, p[1] + n[1] * s, level(...p) + h]; k.quad(m, P(c, -1), P(d, -1), P(d, 1), P(c, 1)); } }; for (let x = ceil(x0 / every) * every; x < x1; x += every) q([x, y0], [x, y1]); for (let y = ceil(y0 / every) * every; y < y1; y += every) q([x0, y], [x1, y]); };
  /** Paving in large slabs. */
  k.pave = (ring, { m = PAVE, h = 0.06, every = 1.8, level = g, lines = true, cell = 2.5 } = {}) => { k.area((x, y) => m[(floor((x + 300) / (every * 2)) + floor((y + 300) / (every * 2))) % m.length], ring, h, { cell, level }); if (lines) k.joints(ring, every, level, h + 0.008); };
  /** A lawn mown in stripes, with a curb if it has one. */
  k.lawn = (ring, { h = 0.11, level = g, turn = 0, edge, wide = 2.5 } = {}) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180); k.area((x, y) => LAWN[(floor((x * c + y * s + 400) / wide) % 2) * 2], ring, h, { cell: 1.25, level }); if (edge) k.curb([...ring, ring[0]], { m: edge, h: h + 0.05, thick: 0.15, level }); };
  /** A round shrub with loose, uneven leaves. */
  k.shrub = (x, y, r, high, m, z) => { const n = 7, turn = roll(x * 3.1 + y) * TAU, ring = (q, t, s) => [Array.from({ length: n }, (_, j) => { const a = turn + ((j + (s % 2) * 0.5) / n) * TAU, e = r * q * (0.82 + 0.36 * roll(x * 13.7 + y * 7.1 + s * 31 + j * 5.3)); return [x + e * cos(a), y + e * sin(a)]; }), z + high * t]; k.skin(m, [ring(0.72, 0, 0), ring(1.02, 0.36, 1), ring(0.86, 0.72, 2), ring(0.42, 0.98, 3)]); };
  /** A tuft of ornamental grass: thin blades that lean outward. */
  k.tuft = (x, y, r, high, m, z) => { const n = 13; for (let j = 0; j < n; j++) { const a = (j / n) * TAU + roll(x + j) * 0.6, b = high * (1.15 + 0.7 * roll(x * 5 + y + j * 3)), o = r * (0.35 + 0.75 * roll(y * 3 + j * 7)), w = 0.045, c = cos(a), s = sin(a), p = [x + c * 0.05 - s * w, y + s * 0.05 + c * w, z], q = [x + c * 0.05 + s * w, y + s * 0.05 - c * w, z], t = [x + c * o, y + s * o, z + b]; k.tri(m, q, p, t); k.tri(m, p, q, t); } };
  /** Shrubs in a bed of bark. `mix` is a list of colors, `every` how far apart they stand. `skip` keeps a spot free. */
  k.bed = (ring, { level = g, mix = LEAF, every = 1.4, r = 0.5, high = 0.5, soil = BARK, h = 0.1, edge = CURB, seed = 1, clear = 0.55, full = 1, skip = () => false } = {}) => {
    if (soil) k.area(soil, ring, h, { level, cell: 2.5 }); if (edge) k.curb([...ring, ring[0]], { m: edge, h: h + 0.08, thick: 0.15, level }); const [x0, x1, y0, y1] = box(ring); let i = seed * 7;
    for (let x = x0 + every * 0.4; x < x1; x += every) for (let y = y0 + every * (0.3 + 0.5 * roll(i)); y < y1; y += every) { i++; if (roll(i * 8.3) > full) continue; const p = [x + (roll(i * 1.7) - 0.5) * every * 0.4, y + (roll(i * 2.9) - 0.5) * every * 0.4]; if (!inside(p, ring) || k.edge(p, ring) < clear || skip(...p)) continue; const drift = floor(p[0] / 4.2 + roll(floor(p[1] / 4.2)) * 2) * 3.7 + floor(p[1] / 4.2) * 9.1; const m = mix[floor(roll(drift + seed + 0.35 * roll(i * 5.7)) * mix.length)], q = [...p, r * (0.75 + 0.5 * roll(i * 3.1)), high * (0.7 + 0.6 * roll(i * 4.3)), m, level(...p) + h - 0.03]; (m === SAGE || m === STRAW ? k.tuft : k.shrub)(...q); }
  };
  /** Flowers in drifts of color, each a small tuft over its leaves. */
  k.blooms = (ring, { level = g, colors = PANSY, step = 0.44, high = 0.3, h = 0.1, drift = 1.4, seed = 3, soil = SOIL, clear = 0.16, only = () => true } = {}) => {
    if (soil) k.area(soil, ring, h, { level, cell: 2.5 }); const [x0, x1, y0, y1] = box(ring); let i = seed;
    for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + (floor((x - x0) / step) % 2 ? step : step / 2); y < y1; y += step) { i++; const p = [x + (roll(i * 1.3) - 0.5) * 0.22, y + (roll(i * 2.1) - 0.5) * 0.22]; if (!inside(p, ring) || k.edge(p, ring) < clear || !only(...p)) continue; const c = colors[floor(roll(floor(p[0] / drift + roll(floor(p[1] / drift)) * 2) * 3.7 + floor(p[1] / drift) * 9.1 + seed) * colors.length)], z = level(...p) + h, t = high * (0.7 + 0.6 * roll(i * 3.3)), r = step * 0.5, a = roll(i) * 90, f = (q, u, n = 5) => [Array.from({ length: n }, (_, j) => { const e = (j / n) * TAU + a; return [p[0] + q * cos(e), p[1] + q * sin(e)]; }), z + u]; k.skin(LEAF[i % 2], [f(r * 0.8, 0), f(r, t * 0.6)], { cap: false }); k.skin(c, [f(r * 1.02, t * 0.55), f(r * 0.8, t), f(r * 0.15, t * 1.12)]); }
  };
  /** A plain square post. */
  k.pier = (x, y, high, { wide = 0.7, turn = 0, level = g } = {}) => { const z = level(x, y); k.prism(STONE, rect(x, y, wide, wide, turn), z - 0.7, z + high); k.prism(CAP, rect(x, y, wide + 0.12, wide + 0.12, turn), z + high, z + high + 0.12, { base: true }); };
  /** A plain fence of upright bars between two rails. */
  k.bars = (points, { level = g, from = 0.08, high = 1.8, every = 0.17, far = 2.6, skip = () => false } = {}) => {
    const thin = (x, y, z0, z1, w) => { k.quad(IRON, [x - w, y, z0], [x + w, y, z0], [x + w, y, z1], [x - w, y, z1]); k.quad(IRON, [x, y - w, z0], [x, y + w, z0], [x, y + w, z1], [x, y - w, z1]); };
    for (const [x, y] of k.spots(points, every)) if (!skip(x, y)) { const z = level(x, y); thin(x, y, z + from, z + high - 0.02, 0.012); } for (const [x, y] of k.spots(points, far, 0.05)) if (!skip(x, y)) { const z = level(x, y); k.box(IRON, x, y, 0.07, 0.07, z + from - 0.15, z + high + 0.05); }
    k.along(points, 2.4, (a, b) => { if (skip((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) return; for (const h of [from + 0.12, high - 0.16]) k.bar(IRON, [...a, level(...a) + h], [...b, level(...b) + h], 0.045); });
  };
  k.rail = (points, level = g, high = 1) => { for (const h of [high, high * 0.55]) k.along(points, 1.5, (a, b) => k.bar(IRON, [...a, level(...a) + h], [...b, level(...b) + h], h === high ? 0.055 : 0.035)); for (const [x, y] of k.spots(points, 1.5, 0.05)) k.box(IRON, x, y, 0.05, 0.05, level(x, y) - 0.05, level(x, y) + high); };
  /** A plain lamp: a post, a square lantern and a flat cap. */
  k.lantern = (x, y, { tall = 4.4, level = g } = {}) => { const z = level(x, y); k.prism(IRON, rect(x, y, 0.34, 0.34), z - 0.2, z + 0.5); k.box(IRON, x, y, 0.12, 0.12, z + 0.5, z + tall); k.prism(GLOW, rect(x, y, 0.26, 0.26), z + tall, z + tall + 0.52); k.prism(IRON, rect(x, y, 0.42, 0.42), z + tall + 0.52, z + tall + 0.62, { base: true }); };
  k.stop = (x, y) => k.post("concrete #c9c4b8", x, y, [[0.16, -0.2], [0.16, 0.85], [0.1, 0.95]], 10);
  /** A slim evergreen, as in the rows beside the long garden. */
  k.juniper = (x, y, high, r = 0.36) => k.cone(x, y, r, high, JUNIPER[floor(roll(x * 3 + y) * 2)], { z: g(x, y) + 0.07, column: true });
  return k;
}
