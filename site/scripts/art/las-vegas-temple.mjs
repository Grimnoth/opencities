// The Las Vegas Nevada Temple in Sunrise Manor: a long dark roof that comes to a point at both ends, tall windows between white fins, and six stepped spires on diamond-shaped piers.
// The plan, the roof, and the place and height of every pier, blade and spire were read from the public 2022 laser scan.
// Windows, fins, joints, carving, lettering and colors follow openly licensed photos on Wikimedia Commons. SOURCES.md in places/us/sunrise-manor lists them.
//   node site/scripts/art/las-vegas-temple.mjs OUT.glb
import { outward } from "./south-jordan-parts.mjs";
import { kit } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, hypot, max, min, round, sign, sin, sqrt } = Math, TAU = 2 * PI, R2 = Math.SQRT2;
if (!out) throw new Error("Say where to save it: node site/scripts/art/las-vegas-temple.mjs OUT.glb");
const k = outward(kit());
const WALL = "neon #aaa294", TRIM = "neon #b0aa9d", WHITE = "neon #bbb7b0", JOINT = "paint #c6bcad", CARVED = "paint #efe8dc", PINK = "stone #b48c7e", ROOF = "copper #3b444d", SEAM = "copper #4a545e", FASCIA = "paint #3d2a23", SOFFIT = "paint #5a3d30", GLASS = "glass #5b7888", GLOW = "lamp #5f7c8b", FRAME = "paint #dfe5e8", RING = "paint #e8e2d2", GOLD = "gold #dcae45", LETTER = "paint #8c6f3f", LOW = -7;
/** Everything is drawn around the middle of the long roof, which lies here from the spot on the map. */
const MIDDLE = [-0.4, 0.5];
/** Heights here count from the middle height of the land around the temple in the scan. The map's land at the spot lies this much higher. */
const LAND = 2.15;

// ---- The roof: two straight slopes, a raised ridge, and eaves that run back at 45 degrees from both points ----

const EAVE = 41.3, SIDE = 17.6, NECK = 3.4, SLOPE = 0.77, roofAt = (u) => (abs(u) <= NECK ? 22.75 - 0.05 * abs(u) - 0.13 * u * u : 20.55 - (abs(u) - NECK) * SLOPE), FAR = 20.1;
/** How far north or south the roof reaches at a distance from its ridge, and where it starts beside the low corners. */
const reach = (u) => EAVE - abs(u) - (abs(u) < NECK ? NECK - abs(u) : 0);
const STEPS = [0, 1.2, 2.3, NECK - 0.001, NECK, 8, 12.6, SIDE];
for (const e of [-1, 1]) {
  for (let i = 0; i + 1 < STEPS.length; i++) {
    const [a, b] = [STEPS[i], STEPS[i + 1]], q = [[e * a, -reach(a), roofAt(a)], [e * b, -reach(b), roofAt(b)], [e * b, reach(b), roofAt(b)], [e * a, reach(a), roofAt(a)]];
    k.quad(ROOF, ...(e > 0 ? q : q.reverse()));
  }
  // The low corners, where the roof runs on behind the wing walls.
  for (const n of [-1, 1]) { const a = [e * SIDE, n * 18.7, roofAt(SIDE)], b = [e * FAR, n * 21.3, roofAt(FAR)], c = [e * SIDE, n * (EAVE - SIDE), roofAt(SIDE)]; k.tri(ROOF, ...(e * n > 0 ? [a, b, c] : [a, c, b])); }
  // Standing seams, straight down the slope.
  for (let v = -36.9; v <= 36.95; v += 0.82) { const far = min(SIDE, EAVE - abs(v)); if (far > NECK + 0.4) k.bar(SEAM, [e * NECK, v, roofAt(NECK + 0.001) + 0.03], [e * (far - 0.05), v, roofAt(far) + 0.03], 0.07, 0.11); if (abs(v) < reach(0)) k.bar(SEAM, [e * 0.2, v, roofAt(0.2) + 0.02], [e * NECK, v, roofAt(NECK - 0.01) + 0.02], 0.06, 0.09); }
  // The gutter along the long sides, with its brown underside.
  const g = (u, z) => [[e * u, -18.8, z], [e * u, 18.8, z]], strip = (m, u0, z0, u1, z1) => { const [a, b] = g(u0, z0), [c, d] = g(u1, z1); k.quad(m, ...(e > 0 ? [a, b, d, c] : [b, a, c, d])); };
  strip(FASCIA, SIDE, 9.0, SIDE + 0.16, 9.12); strip(FASCIA, SIDE + 0.16, 9.12, SIDE + 0.16, 9.98); strip(FASCIA, SIDE + 0.16, 9.98, SIDE - 0.1, 9.98); strip(SOFFIT, 16.2, 9.0, SIDE, 9.0);
}
k.bar(SEAM, [0, -reach(0) + 0.4, 22.72], [0, reach(0) - 0.4, 22.72], 0.42, 0.16);

/** One wall at 45 degrees in one of the four corners. `across` is where |u| + |v| lies on it, and it runs from |u| = `near` by the pier or outer end to |u| = `far`. */
function slant(m, e, n, across, near, far, low, high, o) { const a = [e * near, n * (across - near)], b = [e * far, n * (across - far)], flip = e * n < 0; return Object.assign(k.wall(m, flip ? b : a, flip ? a : b, low, high, o), { flip }); }

// ---- The four window walls at the pointed ends ----

const DEEP = 0.42, BASE = { N: 2.95, S: 0.3 }, PROW = { N: 2.95, S: -0.5 };
/** One tall window: glass set back in a hole with a sloping head, white bars, and near its head a ring with a star. */
function light(w, u, wide, z0, h0, h1, { ring = false, rows = 3 } = {}) {
  const [a, b] = [u - wide / 2, u + wide / 2], p = w.p, o = -DEEP + 0.05, top = (x) => h0 + ((h1 - h0) * (x - a)) / wide, jamb = [[a, z0], [b, z0], [b, h1], [a, h0]];
  jamb.forEach((q, i) => { const r = jamb[(i + 1) % 4]; k.quad(TRIM, p(...q, 0), p(...q, -DEEP), p(...r, -DEEP), p(...r, 0)); });
  k.quad(GLASS, p(a, z0, -DEEP), p(b, z0, -DEEP), p(b, h1, -DEEP), p(a, h0, -DEEP));
  const line = (q, r, th = 0.055) => k.bar(FRAME, p(...q, o), p(...r, o), th, 0.06); jamb.forEach((q, i) => line(q, jamb[(i + 1) % 4], 0.09));
  const r = wide * 0.4, c = top(u) - wide * 0.72, end = ring ? c - r : top(u);
  line([u, z0], [u, end]); if (ring) line([u, c + r], [u, top(u)]);
  const step = (end - z0) / rows; for (let i = 1; i <= rows - (ring ? 0 : 1); i++) line([a, z0 + i * step], [b, z0 + i * step]);
  // After dark the middle of each pane glows. By day it has the color of the glass.
  for (let i = 0; i < rows; i++) for (const s of [-1, 1]) { const x = u + s * wide * 0.25, d = wide * 0.15, z = z0 + (i + 0.5) * step, h = step * 0.36; k.quad(GLOW, p(x - d, z - h, -DEEP + 0.012), p(x + d, z - h, -DEEP + 0.012), p(x + d, z + h, -DEEP + 0.012), p(x - d, z + h, -DEEP + 0.012)); }
  if (!ring) return;
  const at = (q, t) => [u + q * cos(t * TAU), c + q * sin(t * TAU)], N = 20;
  for (let i = 0; i < N; i++) { k.bar(RING, p(...at(r, i / N), o + 0.03), p(...at(r, (i + 1) / N), o + 0.03), 0.09, 0.08); k.tri("glass #c9cdb0", p(u, c, o - 0.02), p(...at(r, i / N), o - 0.02), p(...at(r, (i + 1) / N), o - 0.02)); }
  for (let i = 0; i < 8; i++) k.bar(RING, p(u, c, o), p(...at(r * (i % 2 ? 0.5 : 0.92), i / 8), o), 0.03, 0.03);
}
/** A round molding on a panel, as between the rows of windows. */
function medal(w, u, z, r) { const N = 18, at = (q, i) => [u + q * cos((i / N) * TAU), z + q * sin((i / N) * TAU)]; for (let i = 0; i < N; i++) { const s = (q0, o0, q1, o1) => k.quad(CARVED, w.p(...at(q0, i), o0), w.p(...at(q0, i + 1), o0), w.p(...at(q1, i + 1), o1), w.p(...at(q1, i), o1)); s(r, 0.0, r * 0.88, 0.07); s(r * 0.88, 0.07, r * 0.74, 0.0); } }
const PLANE = 38.9, ENDS = [11.2, 3.75], BAYS = 6;
for (const e of [-1, 1]) for (const n of [-1, 1]) {
  const base = n > 0 ? BASE.N : BASE.S, head = (u) => roofAt(u) - 3.75, w = slant(WALL, e, n, PLANE, 12.6, 2.9, LOW, 0), { p, flip } = w;
  // `t` runs from the pier (0) to the point (1), whichever way the wall is drawn.
  const L = w.long, T = (u) => { const t = (12.6 - u) * R2; return flip ? L - t : t; }, wideBay = ((ENDS[0] - ENDS[1]) / BAYS), W = 0.92, wall = (a, b, z0, z1, z2 = z1) => { const [x, y] = a < b ? [a, b] : [b, a], [zx, zy] = a < b ? [z1, z2] : [z2, z1]; k.quad(WALL, p(x, z0), p(y, z0), p(y, zy), p(x, zx)); };
  const lintel = (u) => roofAt(u) - 2.7;
  // Behind the pier and the prow the wall is plain.
  wall(T(12.6), T(ENDS[0]), LOW, lintel(12.6), lintel(ENDS[0])); wall(T(ENDS[1]), T(2.9), LOW, lintel(ENDS[1]), lintel(2.9));
  for (let i = 0; i < BAYS; i++) {
    const u0 = ENDS[0] - i * wideBay, u1 = u0 - wideBay, mid = (u0 + u1) / 2, c = T(mid), half = W / 2, lo = min(T(u0), T(u1)), hi = max(T(u0), T(u1)), zAt = (t) => { const u = 12.6 - (flip ? L - t : t) / R2; return u; };
    const H = (t) => head(zAt(t)), G = (t) => lintel(zAt(t)), a = c - half, b = c + half, rows = [[e > 0 ? 1.2 : 0.55, 2.25], [3.75, 6.05], [7.6, null]].filter(([z]) => z > base);
    k.quad(WALL, p(lo, LOW), p(a, LOW), p(a, G(a)), p(lo, G(lo))); k.quad(WALL, p(b, LOW), p(hi, LOW), p(hi, G(hi)), p(b, G(b)));
    let from = LOW; for (const [z0, z1] of rows) { k.quad(WALL, p(a, from), p(b, from), p(b, z0), p(a, z0)); if (z1 !== null) { light(w, c, W, z0, z1, z1, { rows: z1 - z0 > 2.4 ? 3 : 2 }); w.block(TRIM, a - 0.12, b + 0.12, z0 - 0.16, z0, 0.1); from = z1; } else { light(w, c, W, z0, H(a), H(b), { ring: true, rows: max(3, round((H(c) - z0 - 1.1) / 0.98)) }); w.block(TRIM, a - 0.12, b + 0.12, z0 - 0.18, z0, 0.12); k.quad(WALL, p(a, H(a)), p(b, H(b)), p(b, G(b)), p(a, G(a))); } }
    medal(w, c, 6.82, 0.33); if (base < 1) medal(w, c, 2.95, 0.33);
    // A shallow frame around the column of windows.
    for (const s of [-1, 1]) w.block(TRIM, c + s * (half + 0.13) - 0.07, c + s * (half + 0.13) + 0.07, max(LOW, base - 1.5), H(c + s * half) + 0.05, 0.09);
    // The sloping band under the eaves.
    const B = (t, dz, o) => p(t, G(t) + dz, o); for (const [d0, d1, o] of [[-0.98, -0.88, 0.3], [-0.88, -0.02, 0.42]]) { k.quad(TRIM, B(lo, d0, o), B(hi, d0, o), B(hi, d1, o), B(lo, d1, o)); k.quad(TRIM, B(lo, d0, 0), B(hi, d0, 0), B(hi, d0, o), B(lo, d0, o)); k.quad(TRIM, B(lo, d1, o), B(hi, d1, o), B(hi, d1, 0), B(lo, d1, 0)); }
  }
  // The fins between the windows. Their tops are highest at the outer edge and curve down toward the wall.
  for (let i = 0; i <= BAYS; i++) {
    const u = ENDS[0] - i * wideBay, c = T(u), foot = min(base - 1.5, 0), out = 1.28, high = roofAt(u) - 1.72, low = lintel(u) - 0.05, line = [[out, high], [out - 0.14, high - 0.02], [out - 0.3, high - 0.14], [out - 0.5, high - 0.38], [out - 0.68, high - 0.68], [0.42, low + 0.05], [0, low - 0.05]], h = 0.115; if (i === 0 || i === BAYS) continue;
    for (const s of [-1, 1]) for (let j = 0; j + 1 < line.length; j++) { const [o0, z0] = line[j], [o1, z1] = line[j + 1], q = [p(c + s * h, foot, o1), p(c + s * h, foot, o0), p(c + s * h, z0, o0), p(c + s * h, z1, o1)]; k.quad(TRIM, ...(s < 0 ? q : q.reverse())); }
    for (let j = 0; j + 1 < line.length; j++) { const [o0, z0] = line[j], [o1, z1] = line[j + 1]; k.quad(TRIM, p(c - h, z0, o0), p(c + h, z0, o0), p(c + h, z1, o1), p(c - h, z1, o1)); }
    k.quad(TRIM, p(c - h, foot, out), p(c + h, foot, out), p(c + h, high, out), p(c - h, high, out));
    w.block(TRIM, c - 0.2, c + 0.2, foot, low - 0.2, 0.62);
  }
  // Rose-colored stone along the foot.
  w.block(PINK, 0.1, L - 0.1, LOW, base - 0.05, 0.22);

  // The eaves over them: a deep stepped edge, and a brown ceiling that curves down to the wall.
  const E = (u, s, z) => [e * u, n * (s - u), z], us = [12.5, 10.4, 8.3, 6.2, 4.7, 3.95], face = (m, s0, d0, s1, d1, o = 0) => { for (let i = 0; i + 1 < us.length; i++) { const [a, b] = [us[i], us[i + 1]], shift = (u, s) => u + (s - EAVE) / 2, q = [E(shift(a, s0), s0, roofAt(a) + d0), E(shift(b, s0), s0, roofAt(b) + d0), E(shift(b, s1), s1, roofAt(b) + d1), E(shift(a, s1), s1, roofAt(a) + d1)]; k.quad(m, ...(e * n > 0 ? q : q.reverse())); } };
  face(FASCIA, EAVE, 0.02, EAVE - 0.6, 0.06); for (const [s0, d0, s1, d1] of [[EAVE + 0.12, -0.34, EAVE + 0.12, 0.02], [EAVE - 0.04, -0.62, EAVE - 0.04, -0.34], [EAVE - 0.2, -1.05, EAVE - 0.2, -0.62]]) face(FASCIA, s0, d0, s1, d1);
  face(FASCIA, EAVE - 0.04, -0.34, EAVE + 0.12, -0.34); face(FASCIA, EAVE - 0.2, -0.62, EAVE - 0.04, -0.62); face(FASCIA, EAVE + 0.12, 0.02, EAVE, 0.02);
  for (const [s0, d0, s1, d1] of [[EAVE - 0.7, -1.12, EAVE - 0.2, -1.05], [EAVE - 1.15, -1.4, EAVE - 0.7, -1.12], [EAVE - 1.6, -1.8, EAVE - 1.15, -1.4], [EAVE - 1.95, -2.2, EAVE - 1.6, -1.8], [PLANE - 0.1, -2.7, EAVE - 1.95, -2.2]]) face(SOFFIT, s0, d0, s1, d1);
  // The cut end of the eaves beside the prow.
  { const u = us.at(-1), z = roofAt(u), q = [E(u + 0.06, EAVE + 0.12, z + 0.02), E(u + 0.06, EAVE + 0.12, z - 0.34), E(u - 0.1, EAVE - 0.2, z - 1.05), E(u - 0.3, EAVE - 0.9, z - 1.06), E(u - 0.3, EAVE - 0.9, z + 0.04)]; for (let i = 1; i < 4; i++) { k.tri(FASCIA, q[0], q[i], q[i + 1]); k.tri(FASCIA, q[0], q[i + 1], q[i]); } }
}

/** A wall along a line, as thick as `thick` to its left, whose top may rise and fall: `line` is a list of [east, north, up]. */
function ribbon(m, line, thick, low = LOW) {
  const side = line.map((_, i) => { const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), inn = line.map(([x, y, z], i) => [x + side[i][0] * thick, y + side[i][1] * thick, z]);
  for (let i = 0; i + 1 < line.length; i++) { const [a, b, c, d] = [line[i], line[i + 1], inn[i + 1], inn[i]], f = ([x, y]) => [x, y, low]; k.quad(m, f(a), f(b), b, a); k.quad(m, f(c), f(d), d, c); k.quad(m, a, b, c, d); }
  for (const [a, b] of [[inn[0], line[0]], [line.at(-1), inn.at(-1)]]) k.quad(m, [a[0], a[1], low], [b[0], b[1], low], b, a);
}
/** Mirrors a line into one of the four corners and keeps its outside on the outside. */
const turned = (line, e, n) => { const l = line.map(([x, y, z]) => [e * x, n * y, z]); return e * n > 0 ? l : l.reverse(); };
/** A thin groove between slabs, along a list of spots. */
const groove = (pts) => { for (let i = 0; i + 1 < pts.length; i++) k.bar(JOINT, pts[i], pts[i + 1], 0.035, 0.03); };
/** The carved strip on an edge: small lotus buds, one above the other. `n` is the way it faces. */
function lotus(x, y, n, low, high) {
  const d = [-n[1], n[0]], p = (u, z, o) => [x + d[0] * u + n[0] * o, y + d[1] * u + n[1] * o, z], S = 0.4, count = Math.floor((high - low) / S), step = (high - low) / count;
  for (const s of [-1, 1]) k.bar(CARVED, p(s * 0.19, low, 0.02), p(s * 0.19, high, 0.02), 0.05, 0.06);
  for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((v) => (v / 8) * PI); k.bar(CARVED, p(0.19 * cos(a), high + 0.19 * sin(a), 0.02), p(0.19 * cos(b), high + 0.19 * sin(b), 0.02), 0.05, 0.06); }
  for (let i = 0; i < count; i++) {
    const z = low + i * step, petal = (u0, z0, u1, z1, u2, z2) => { const m = p((u0 + u1 + u2) / 3, (z0 + z1 + z2) / 3, 0.085), t = [p(u0, z0, 0.012), p(u1, z1, 0.012), p(u2, z2, 0.012)]; for (let j = 0; j < 3; j++) k.tri(CARVED, m, t[j], t[(j + 1) % 3]); };
    petal(0, z + 0.03, 0.15, z + step * 0.62, 0.05, z + step * 0.5); petal(0, z + 0.03, -0.05, z + step * 0.5, -0.15, z + step * 0.62); petal(-0.045, z + step * 0.42, 0.045, z + step * 0.42, 0, z + step * 0.95);
  }
}

// ---- The prow at each end: two white walls that meet in an edge higher than the roof ----

for (const n of [-1, 1]) {
  const base = n > 0 ? PROW.N : PROW.S, TIP = 40.5;
  for (const e of [-1, 1]) {
    // From the edge back along the wall, then around a soft corner toward the roof.
    const arc = Array.from({ length: 7 }, (_, i) => { const a = PI / 4 - (i / 6) * PI * 0.72; return [2.95 + 0.95 * cos(a), TIP - 3.9 - 0.42 + 0.95 * sin(a)]; }), top = (x) => 23.55 - x * 0.5, line = [[0.17, TIP - 0.17, 23.5], ...arc.map(([x, y]) => [x, y, top(x)])].reverse();
    ribbon(WALL, turned(line, e, n).map((q) => q), 0.75);
    // Where the walls stand on the ground, and the joints between their slabs.
    const f = (t, z, o = 0.012) => [e * (0.17 + t / R2 + o / R2), n * (TIP - 0.17 - t / R2 + o / R2), z], far = 4.55;
    for (const z of [20.0, 15.9, 12.2, 8.5, 4.8, 1.1].filter((v) => v > base + 1)) groove([f(0.12, z), f(far, z), ...arc.slice(1, 5).map(([x, y]) => [e * (x + 0.012), n * y, z])]);
    groove([f(2.3, base), f(2.3, 21.6)]);
    ribbon(PINK, turned([[0.1, TIP + 0.08, base], [3.65, TIP - 3.55, base], [4.05, TIP - 4.3, base], [3.9, TIP - 5.2, base]].reverse(), e, n), 0.6);
  }
  // The edge itself is cut flat, for the carved strip.
  { const q = [[-0.17, n * (TIP - 0.17)], [0.17, n * (TIP - 0.17)]], [a, b] = n < 0 ? q : q.reverse(); k.quad(WALL, [...a, LOW], [...b, LOW], [...b, 23.5], [...a, 23.5]); }
  lotus(0, n * (TIP - 0.17), [0, n], base + 0.9, 20.6);
  // The white top between the two walls, down to the roof.
  const y = (v) => n * (TIP - v), t = [[0, y(1), 23.35], [-2.9, y(3.6), 22.05], [-2.3, y(5.1), 22.1], [0, y(5.1), 22.95], [2.3, y(5.1), 22.1], [2.9, y(3.6), 22.05]]; for (let i = 1; i < 5; i++) k.tri(TRIM, ...(n > 0 ? [t[0], t[i], t[i + 1]] : [t[0], t[i + 1], t[i]]));
}

// ---- The six piers ----

const HALF = 2.7;
/** A square pier set cornerwise. Two of its corners, north and south, are carved edges that rise to a peak. The other two are soft and lower. */
function pier(x, y, edge, soft, grounds) {
  const c = 0.17, r = 0.5, ring = [], put = (u, v) => ring.push([x + u, y + v]);
  // Counterclockwise from the east: a soft corner, the north edge, a soft corner, the south edge.
  for (const [ax, ay] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const d = [-ay, ax]; if (ay) for (const s of [-1, 1]) put(ax * (HALF - c) + d[0] * c * s, ay * (HALF - c) + d[1] * c * s); else for (let i = -3; i <= 3; i++) { const t = (i / 3) * (PI / 4), q = HALF - r * R2; put(ax * (q + r * cos(t)) + d[0] * r * sin(t), ay * (q + r * cos(t)) + d[1] * r * sin(t)); } }
  const top = ([, b]) => soft + ((edge - soft) * abs(b - y)) / HALF, n = ring.length;
  ring.forEach((a, i) => { const b = ring[(i + 1) % n]; k.quad(WALL, [...a, LOW], [...b, LOW], [...b, top(b)], [...a, top(a)]); k.tri(TRIM, [...a, top(a)], [...b, top(b)], [x, y, soft]); });
  // Rose-colored stone at its foot, which follows the land.
  { const foot = ([, b]) => (grounds[0] + grounds[1]) / 2 + ((grounds[0] - grounds[1]) * (b - y)) / (2 * HALF) + 0.35, g = ring.map(([a, b]) => [x + (a - x) * 1.03, y + (b - y) * 1.03]); g.forEach((a, i) => { const j = (i + 1) % n, b = g[j]; k.quad(PINK, [...a, LOW], [...b, LOW], [...b, foot(b)], [...a, foot(a)]); k.quad(PINK, [...a, foot(a)], [...b, foot(b)], [...ring[j], foot(b)], [...ring[i], foot(a)]); }); }
  // A narrow lip along the top.
  const push = (g, dz) => ring.map(([a, b]) => [x + (a - x) * g, y + (b - y) * g, top([a, b]) + dz]), [i0, i1, i2] = [push(1.012, -0.16), push(1.012, 0.05), push(0.93, 0.05)]; ring.forEach((_, i) => { const j = (i + 1) % n; k.quad(TRIM, i0[i], i0[j], i1[j], i1[i]); k.quad(TRIM, i1[i], i1[j], i2[j], i2[i]); });
  for (const [e, g] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const f = (t, z) => [x + e * ((HALF - c) * t + c * 0 + 0.012), y + g * ((HALF - c) * (1 - t) + 0.012 + c * t * 0.35), z], low = g > 0 ? grounds[0] : grounds[1];
    for (let z = edge - 2.9; z > low + 0.8; z -= 3.65) groove([[x + e * (c + 0.012), y + g * (HALF - c + 0.012 - 0.012), z], [x + e * (HALF - r * 0.7 + 0.03), y + g * (r * 0.7 + 0.03 - 0.02), z]]);
    groove([[x + e * (HALF - r * 0.75 + 0.03), y + g * (r * 0.75 + 0.02), low], [x + e * (HALF - r * 0.75 + 0.03), y + g * (r * 0.75 + 0.02), soft + 0.3]]);
  }
  for (const g of [-1, 1]) lotus(x, y + g * (HALF - c), [0, g], (g > 0 ? grounds[0] : grounds[1]) + 0.7, edge - 1.7);
}

// ---- The spires: a fluted shaft among blades that end at four heights ----

/** A blade that stands out from the shaft. Its outer edge has three ribs. Its top is highest there and curves down to the shaft. */
function blade(x, y, a, r, low, high, thick = 0.15) {
  const c = [cos(a), sin(a)], d = [-c[1], c[0]], p = (o, u, z) => [x + c[0] * o + d[0] * u, y + c[1] * o + d[1] * u, z], inner = 0.18, wide = r - inner, D = min(2.5, 1.5 * wide + 0.75), line = [0, 0.13, 0.32, 0.52, 0.72, 0.88, 1].map((s) => [r - wide * s, high - D * max(0, (s - 0.08) / 0.92) ** 2.2]);
  for (const s of [-1, 1]) for (let i = 0; i + 1 < line.length; i++) { const [o0, z0] = line[i], [o1, z1] = line[i + 1], q = [p(o1, s * thick, low), p(o0, s * thick, low), p(o0, s * thick, z0), p(o1, s * thick, z1)]; k.quad(WHITE, ...(s < 0 ? q : q.reverse())); }
  for (let i = 0; i + 1 < line.length; i++) { const [o0, z0] = line[i], [o1, z1] = line[i + 1]; k.quad(WHITE, p(o0, -thick, z0), p(o0, thick, z0), p(o1, thick, z1), p(o1, -thick, z1)); }
  // The edge: a round rib between two flat ones.
  const rib = [[-thick - 0.05, -0.1], [-thick - 0.05, 0.02], [-0.085, 0.02], [-0.06, 0.09], [0, 0.12], [0.06, 0.09], [0.085, 0.02], [thick + 0.05, 0.02], [thick + 0.05, -0.1]];
  for (let i = 0; i + 1 < rib.length; i++) { const [[u0, o0], [u1, o1]] = [rib[i], rib[i + 1]], t = high - 0.02; k.quad(WHITE, p(r + o0, u0, low), p(r + o1, u1, low), p(r + o1, u1, t), p(r + o0, u0, t)); if (i) k.tri(WHITE, p(r + rib[0][1], rib[0][0], t), p(r + o0, u0, t), p(r + o1, u1, t)); }
}
/** Eight ribs around a shaft. */
const fluted = (x, y, r, up) => [Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * TAU, q = r * (i % 4 === 0 ? 1.1 : i % 4 === 2 ? 0.74 : 0.96); return [x + q * cos(a), y + q * sin(a)]; }), up];
function spire(x, y, lift, end) {
  const z = (v) => v + lift, foot = z(15.6);
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, b = a + PI / 4; blade(x, y, a, 1.95, foot, z(20.1), 0.17); blade(x, y, b, 1.56, foot, z(22.3), 0.16); blade(x, y, b, 1.08, z(19), z(27.1), 0.14); blade(x, y, a, 0.72, z(18), z(30.1), 0.12); }
  k.skin(WHITE, [fluted(x, y, 0.5, foot), fluted(x, y, 0.47, z(26)), fluted(x, y, 0.36, z(28.4)), fluted(x, y, 0.31, z(35.9))]);
  if (end === "cap") { k.lathe(WHITE, x, y, [[0.33, z(35.85)], [0.37, z(35.95)], [0.37, z(36.1)], [0.24, z(36.25)], [0.02, z(36.45)]], 16); return; }
  // A gold tip in two parts, among four small white points.
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; k.bar(WHITE, [x + 0.24 * cos(a), y + 0.24 * sin(a), z(35.8)], [x + 0.24 * cos(a), y + 0.24 * sin(a), z(36.25)], 0.1, 0.1); }
  k.lathe(GOLD, x, y, [[0.15, z(35.8)], [0.15, z(36.95)], [0.075, z(37.1)], [0.07, z(38.1)], [0.025, z(38.3)], [0.012, z(38.75)]], 8);
}
for (const [x, y, side] of [[-13, 27], [13, 27], [-13, -27], [13, -27], [-18.5, 0, 1], [18.5, 0, 1]]) {
  const ground = side ? (x > 0 ? [3.6, 3.6] : [2.4, 2.4]) : y > 0 ? [x > 0 ? 3 : 2.9, 3.2] : [0.6, x > 0 ? -0.2 : -0.4];
  pier(x, y, side ? 20.4 : 18.7, side ? 18.5 : 16.4, ground); spire(x, y, side ? 2.4 : 0, x > 0 && side ? "cap" : "gold");
}

// ---- The low wing walls beside the piers, and the long sides ----

for (const e of [-1, 1]) for (const n of [-1, 1]) {
  const S = 42, base = n > 0 ? 3.1 : e > 0 ? 3.2 : 0.2, r = 1, cx = 20.4 - r * 1.15, cy = S - 20.4 - 0.1, top = (u) => max(8.95, roofAt(u) + 0.75) + (u < SIDE ? 0 : 0);
  const arc = Array.from({ length: 9 }, (_, i) => { const a = PI / 4 - (i / 8) * (PI / 2); return [cx + r * cos(a), cy + r * sin(a)]; });
  const start = [16.15, arc[0][1] + (arc[0][0] - 16.15)], stop = [17.15, arc.at(-1)[1] - (arc.at(-1)[0] - 17.15)], line = [start, [17.6, start[1] - 1.45], ...arc, stop].map(([x, y]) => [x, y, top(x)]);
  ribbon(WALL, turned([...line].reverse(), e, n), 0.5);
  const o = 0.012 / R2, P = ([x, y], z) => [e * (x + o), n * (y + (x > 0 ? o : 0)), z]; for (const z of [8.3, 4.65].filter((v) => v > base + 0.8)) groove([start, ...arc].map((q) => P(q, z))); for (const x of [17.9]) groove([P([x, start[1] - (x - 16.15)], base), P([x, start[1] - (x - 16.15)], top(x) - 0.05)]);
  ribbon(PINK, turned([...[start, ...arc].map(([x, y]) => [x + 0.09, y + 0.09, base - 0.1])].reverse(), e, n), 0.4);
  // The narrow gap between pier and wing holds a strip of glass on each floor.
  const w = slant(WALL, e, n, 41, 17.0, 14.4, LOW, 11.2, { top: (t) => 11 }), mid = w.long * (w.flip ? 0.42 : 0.58); for (const [a, b] of [[base + 0.6, 6.3], [7.3, 10.3]]) if (b - a > 1) w.window(mid, a, b, 0.62, { bars: 1, rows: 2, glass: GLASS, frame: FRAME, jamb: TRIM, deep: 0.25, bar: 0.07 }); w.done();
}
for (const e of [-1, 1]) {
  // The long walls under the eaves are plain slabs with their joints.
  const X = 16.35, a = [e * X, e > 0 ? -19 : 19], b = [e * X, e > 0 ? 19 : -19], w = k.wall(WALL, a, b, LOW, 9.4), base = e > 0 ? 3.5 : 2;
  w.block(TRIM, 0, w.long, 7.7, 8.5, 0.28); w.block(PINK, 0, w.long, LOW, base, 0.14); w.done(); groove([w.p(0, 5.4, 0.012), w.p(w.long, 5.4, 0.012)]); for (let u = 3.4; u < w.long; u += 3.9) groove([w.p(u, base, 0.012), w.p(u, 7.7, 0.012)]);
}

// ---- The low entrance building on the east, with its round front ----

{
  // Its outline, from the scan: two arms that run out at 45 degrees, a square turned cornerwise at each side, and a round front between them.
  const C = [31.3, -0.2], RAD = 9.6, half = [[17, 17.4], [17, 18.6], [20.3, 21.3], [24.3, 17.3], [25.9, 18.7], [28, 17.4], [32.4, 13]], court = [[23.8, 7.4], [22.6, 5], [25.2, 1.3]], arc = Array.from({ length: 23 }, (_, i) => { const a = -PI * 0.36 + (i / 22) * PI * 0.72; return [C[0] + RAD * cos(a), C[1] + RAD * sin(a)]; }), m = (l) => l.map(([x, y]) => [x, -y]);
  const ring = [...m(half), ...arc, ...[...half].reverse(), ...court, ...[...m(court)].reverse()], TOP = 7.75, BASE_E = 3.4;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; k.quad(WALL, [...a, LOW], [...b, LOW], [...b, TOP], [...a, TOP]); });
  // The flat roof, in pieces that are each easy to fill, and the parapet around it.
  const roof = "stone #e9e7e2", flat = (l, z = TOP - 0.25) => { for (let i = 1; i + 1 < l.length; i++) { const [p, q, r] = [l[0], l[i], l[i + 1]], t = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); k.tri(roof, ...(t > 0 ? [p, q, r] : [p, r, q]).map((v) => [...v, z])); } };
  for (const s of [-1, 1]) { const f = (l) => l.map(([x, y]) => [x, y * s]); flat(f([[23.8, 7.4], [17, 17.4], [17, 18.6], [20.3, 21.3], [24.3, 17.3]])); flat(f([[23.8, 7.4], [24.3, 17.3], [25.9, 18.7], [28, 17.4], [32.4, 13], [34.5, 8.6], [32, 0], [25.2, 0], [25.2, 1.3], [22.6, 5]])); }
  flat([[32, 0], ...arc]);
  k.molding(TRIM, ring, [[0, TOP - 0.12], [0.06, TOP - 0.05], [0.06, TOP + 0.4], [-0.4, TOP + 0.4], [-0.4, TOP - 0.25]]);
  const line = (a, b, z) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [((b[1] - a[1]) / l) * 0.012, (-(b[0] - a[0]) / l) * 0.012]; groove([[a[0] + n[0], a[1] + n[1], z], [b[0] + n[0], b[1] + n[1], z]]); }; ring.forEach((a, i) => line(a, ring[(i + 1) % ring.length], 6.35));
  // The two turned squares at the sides, a little higher.
  for (const s of [-1, 1]) { const x = 35.9, y = s * 12.9, r = 4.5, sq = [[x + r, y], [x, y + r], [x - r, y], [x, y - r]]; k.prism(WALL, sq, LOW, 7.95); k.molding(TRIM, sq, [[0, 7.5], [0.1, 7.6], [0.1, 8.15], [-0.35, 8.15], [-0.35, 7.96]]); k.molding(PINK, sq, [[0.1, LOW], [0.1, BASE_E + 0.4], [0, BASE_E + 0.45]]); sq.forEach((a, i) => line(a, sq[(i + 1) % 4], 6.35)); }
  // Tall windows in the outer walls of the arms, in pairs.
  for (const s of [-1, 1]) for (const [a, b, us] of [[[20.3, 21.3], [24.3, 17.3], [1.5, 3.1, 4.5]], [[28, 17.4], [32.4, 13], [1.2, 2.6]]]) {
    const [p, q] = (s > 0 ? [b, a] : [a, b]).map(([x, y]) => [x, y * s]), w = k.wall(WALL, p, q, 0, 0), gate = s > 0 ? 3.55 : 3.7;
    for (const u0 of us) { const u = s > 0 ? w.long - u0 : u0; w.block(FRAME, u - 0.52, u + 0.52, gate + 0.5, 6.9, 0.05); k.quad(GLASS, w.p(u - 0.43, gate + 0.6, 0.07), w.p(u + 0.43, gate + 0.6, 0.07), w.p(u + 0.43, 6.8, 0.07), w.p(u - 0.43, 6.8, 0.07)); for (const h of [1.7, 2.6]) k.bar(FRAME, w.p(u - 0.43, gate + h, 0.09), w.p(u + 0.43, gate + h, 0.09), 0.05, 0.05); k.bar(FRAME, w.p(u, gate + 0.6, 0.09), w.p(u, 6.8, 0.09), 0.05, 0.05); for (const d of [-0.21, 0.21]) k.quad(GLOW, w.p(u + d - 0.12, gate + 1.8, 0.08), w.p(u + d + 0.12, gate + 1.8, 0.08), w.p(u + d + 0.12, gate + 2.5, 0.08), w.p(u + d - 0.12, gate + 2.5, 0.08)); }
  }
  // The shallow dome.
  const disc = (r, z) => [Array.from({ length: 48 }, (_, i) => [32.3 + r * cos((i / 48) * TAU), -0.2 + r * sin((i / 48) * TAU)]), z]; k.skin("stone #f1efea", [disc(5.75, TOP - 0.2), disc(5.75, 8.35), disc(5.55, 8.45), disc(5.4, 8.5), disc(4.3, 8.86), disc(2.8, 9.18), disc(1.3, 9.34), disc(0.1, 9.38)]);
  // The front: a carved panel between flat pillars under a heavy curved cornice.
  const at = (r, y, z) => [C[0] + sqrt(max(0, r * r - y * y)), C[1] + y, z], N = 24, Y = (i, h) => -h + (2 * h * i) / N, band = (mm, r0, z0, r1, z1, h, h1 = h) => { for (let i = 0; i < N; i++) k.quad(mm, at(r0, Y(i, h), z0), at(r0, Y(i + 1, h), z0), at(r1, Y(i + 1, h1), z1), at(r1, Y(i, h1), z1)); }, ends = (mm, r0, r1, z0, z1, h) => { for (const s of [-1, 1]) { const q = [at(r0, s * h, z0), at(r1, s * h, z0), at(r1, s * h, z1), at(r0, s * h, z1)]; k.quad(mm, ...(s < 0 ? q : q.reverse())); } };
  const shelf = (mm, r, z0, z1, h) => { band(mm, r, z0, r, z1, h); band(mm, RAD - 0.4, z0, r, z0, h); band(mm, r, z1, RAD - 0.6, z1, h); ends(mm, RAD - 0.6, r, z0, z1, h); };
  shelf(TRIM, RAD + 0.42, 6.3, 6.62, 4.75); shelf(TRIM, RAD + 0.52, 6.62, 6.7, 4.85); shelf(TRIM, RAD + 0.8, 6.7, 7.78, 5.15); shelf(TRIM, RAD + 0.7, 7.78, 7.9, 5.05); shelf(TRIM, RAD + 0.5, 7.9, 8.02, 4.85);
  shelf(TRIM, RAD + 0.36, LOW, BASE_E + 0.42, 4.75); shelf(TRIM, RAD + 0.26, BASE_E + 0.42, BASE_E + 0.62, 4.65);
  for (const s of [-1, 1]) for (const [y0, y1, r] of [[3.9, 4.5, RAD + 0.2], [3.72, 3.9, RAD + 0.1]]) { const [a, b] = s > 0 ? [y0, y1] : [-y1, -y0], z0 = BASE_E + 0.6, z1 = 6.32; k.quad(TRIM, at(r, a, z0), at(r, b, z0), at(r, b, z1), at(r, a, z1)); k.quad(TRIM, at(RAD - 0.2, a, z0), at(r, a, z0), at(r, a, z1), at(RAD - 0.2, a, z1)); k.quad(TRIM, at(r, b, z0), at(RAD - 0.2, b, z0), at(RAD - 0.2, b, z1), at(r, b, z1)); }
  band(TRIM, RAD + 0.05, 4.22, RAD + 0.05, 6.12, 3.55); band(TRIM, RAD + 0.05, 6.12, RAD, 6.12, 3.55); for (const h of [-3.4, -1.7, 1.7, 3.4]) if (abs(h) < 2) for (const z of [[6.7, 7.78]]) groove([at(RAD + 0.812, h, z[0]), at(RAD + 0.812, h, z[1])]);
  const word = (s, high, z) => text(k, LETTER, s, high, (u, v) => at(RAD + 0.066, u, z + v)); word("Holiness to the Lord".toUpperCase(), 0.27, 5.55); word("The House of the Lord".toUpperCase(), 0.25, 5.06); word("The Church of Jesus Christ of Latter-day Saints".toUpperCase(), 0.17, 4.42);
  for (const s of [-1, 1]) { const y = s * 2.98, r = 0.33, z = 5.42, p = (a, b) => at(RAD + 0.07, y + a, z + b), l = [[-r, -r], [r, -r], [r, r], [-r, r]]; l.forEach((q, i) => k.bar(GOLD, p(...q), p(...l[(i + 1) % 4]), 0.03, 0.03)); for (let i = 0; i < 24; i++) { const [a, b] = [i, i + 1].map((v) => (v / 24) * TAU); k.bar(GOLD, p(r * cos(a), r * sin(a)), p(r * cos(b), r * sin(b)), 0.035, 0.03); } }
}

for (const list of k.s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] += MIDDLE[0]; list[i + 1] -= LAND; list[i + 2] -= MIDDLE[1]; }
k.save(out);
