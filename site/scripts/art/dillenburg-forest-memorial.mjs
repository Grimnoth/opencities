// The forestry memorial in Dillenburg: a lying stag in dark metal on a stone pedestal with inscriptions, on a bed of rocks inside an iron fence.
// All of it is drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sizes and the way it faces are estimated.
// Run with: node site/scripts/art/dillenburg-forest-memorial.mjs dillenburg-forest-memorial.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3] ?? 0)), { PI, cos, sin, hypot } = Math;
const STAG = "metal #3c3a42", HORN = "metal #2e2a2c", STONE = "stone #a9a89f", DARK = "stone #77766b", INK = "paint #4a3b36", IRON = "metal #93a7b4", ROCK = ["stone #8e908c", "stone #a3a49d", "stone #7c7f79"];
// Across to the viewer's right, up, and toward the viewer. The front faces east.
const P = (x, y, d) => [d, x, y];

/** A block from its middle: `w` across, `deep` front to back, from `y0` to `y1`. `grow` widens its foot. */
function box(m, w, deep, y0, y1, grow = 0) {
  const ring = (y, g) => [[-w / 2 - g, -deep / 2 - g], [-w / 2 - g, deep / 2 + g], [w / 2 + g, deep / 2 + g], [w / 2 + g, -deep / 2 - g]].map(([x, d]) => P(x, y, d));
  const low = ring(y0, grow), top = ring(y1, 0), face = (a, b, c, e) => { t.tri(m, a, c, b); t.tri(m, a, e, c); };
  for (let i = 0; i < 4; i++) face(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]);
  face(top[0], top[1], top[2], top[3]);
}
/** A tapering tube through points [across, up, toward, radius]. */
function tube(m, pts, sides = 10) {
  // The stag sits a little lower than it was first drawn, to match the pedestal in the photo.
  if (m === STAG || m === HORN) pts = pts.map(([x, y, d, r]) => [x, 3.08 + (y - 3.08) * 0.82, d, r]);
  const rings = pts.map(([x, y, d, r], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = hypot(...v); v = v.map((q) => q / l);
    const up = Math.abs(v[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cross(up, v); const n = hypot(...u); u = u.map((q) => q / n); const w = cross(v, u);
    return Array.from({ length: sides }, (_, k) => { const g = (k / sides) * 2 * PI; return P(...[x, y, d].map((c, j) => c + r * (u[j] * cos(g) + w[j] * sin(g)))); });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) { const n = (k + 1) % sides; t.tri(m, rings[i][k], rings[i + 1][n], rings[i][n]); t.tri(m, rings[i][k], rings[i + 1][k], rings[i + 1][n]); }
}

// The rocks under the pedestal.
let seed = 5; const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 46; i++) { const g = (i / 46) * 2 * PI, k = i % 2 ? 1 : 0.8, x = cos(g) * 1.6 * k, d = sin(g) * 1.2 * k, r = 0.22 + any() * 0.16; tube(ROCK[i % 3], [[x, -0.3, d, r * 1.2], [x + any() * 0.1, 0.15 + any() * 0.15, d, r], [x, 0.3 + any() * 0.25, d + any() * 0.1, 0.03]], 5); }

// The pedestal: foot, molding, shaft, cornice and the metal plinth.
box(DARK, 2.5, 1.85, -0.3, 0.75); box(DARK, 2.25, 1.6, 0.75, 1.0, 0.12);
box(STONE, 2.0, 1.35, 1.0, 2.5); box(STONE, 2.04, 1.39, 2.5, 2.6); box(STONE, 2.34, 1.69, 2.6, 2.78); box(STONE, 2.34, 1.69, 2.78, 2.84, -0.1);
box(STAG, 2.0, 1.1, 2.84, 2.98); box(STAG, 1.86, 0.98, 2.98, 3.08);
// Lines of writing on the front and on the two short sides.
const text = (at, y, w, h) => { for (let x = -w / 2; x < w / 2 - 0.02; x += h * 0.75) { const s = h * (0.35 + any() * 0.25); t.beams(INK, at, [[x, y, x, y + h]], s * 0.45, 0.012); t.beams(INK, at, [[x, y + h * (0.4 + any() * 0.5), x + s, y + h * 0.5]], h * 0.12, 0.012); } };
const front = (x, y, o = 0) => P(x, y, 0.675 + o), right = (x, y, o = 0) => P(1 + o, y, -x), left = (x, y, o = 0) => P(-1 - o, y, x);
for (const [y, w, h] of [[2.24, 1.55, 0.08], [2.1, 0.12, 0.07], [1.83, 0.9, 0.18], [1.62, 1.6, 0.11], [1.34, 0.45, 0.08]]) text(front, y, w, h);
for (const at of [right, left]) for (const [y, w] of [[2.22, 0.9], [2.08, 0.7], [1.94, 0.85], [1.8, 0.35], [1.6, 0.85], [1.4, 0.4]]) text(at, y, w, 0.08);
for (const [at, w] of [[front, 1.76], [right, 1.1], [left, 1.1]]) t.beams(DARK, at, [[-w / 2, 1.18, w / 2, 1.18], [-w / 2, 2.4, w / 2, 2.4], [-w / 2, 1.18, -w / 2, 2.4], [w / 2, 1.18, w / 2, 2.4]], 0.025, 0.008);

// The stag lies with its head to the left, raised.
tube(STAG, [[0.93, 3.37, 0, 0.05], [0.85, 3.45, 0, 0.3], [0.55, 3.52, 0, 0.42], [0.15, 3.45, 0, 0.35], [-0.25, 3.5, 0, 0.37], [-0.5, 3.52, 0, 0.27], [-0.62, 3.5, 0, 0.05]], 14);
tube(STAG, [[-0.4, 3.5, 0, 0.31], [-0.55, 3.88, 0, 0.21], [-0.6, 4.2, 0, 0.14], [-0.66, 4.36, 0, 0.13]], 12);
tube(STAG, [[-0.56, 4.42, 0, 0.08], [-0.66, 4.42, 0, 0.16], [-0.85, 4.36, 0, 0.11], [-1.05, 4.29, 0, 0.065], [-1.09, 4.28, 0, 0.02]], 10);
for (const s of [-1, 1]) {
  tube(STAG, [[-0.6, 4.5, s * 0.1, 0.05], [-0.52, 4.62, s * 0.21, 0.05], [-0.47, 4.72, s * 0.27, 0.01]], 6); // ear
  tube(HORN, [[-0.79, 4.43, s * 0.1, 0.022], [-0.8, 4.43, s * 0.14, 0.012]], 6); // eye
  tube(STAG, [[-0.3, 3.32, s * 0.27, 0.13], [-0.65, 3.17, s * 0.3, 0.08], [-1.02, 3.15, s * 0.27, 0.06], [-1.08, 3.14, s * 0.27, 0.05]], 8); // foreleg
  tube(STAG, [[0.6, 3.45, s * 0.28, 0.22], [0.15, 3.2, s * 0.38, 0.1], [-0.15, 3.15, s * 0.36, 0.06]], 8); // hind leg
  // Antlers: the main beam sweeps up and back, with tines to the front and a crown.
  const beam = [[-0.66, 4.53, s * 0.07, 0.042], [-0.58, 4.76, s * 0.24, 0.036], [-0.4, 4.98, s * 0.36, 0.032], [-0.26, 5.24, s * 0.4, 0.027], [-0.2, 5.48, s * 0.38, 0.018], [-0.2, 5.62, s * 0.36, 0.004]];
  tube(HORN, beam, 7);
  for (const [i, x, y, d] of [[0, -1.02, 4.68, 0.22], [1, -0.82, 4.98, 0.34], [2, -0.6, 5.22, 0.46], [3, -0.42, 5.46, 0.46], [3, -0.06, 5.45, 0.46]]) { const [a, b, c] = beam[i]; tube(HORN, [[a, b, c, 0.026], [(a + x) / 2 - 0.02, (b + y) / 2 - 0.04, (c + s * d) / 2, 0.019], [x, y, s * d, 0.003]], 6); }
}
tube(STAG, [[0.9, 3.62, 0, 0.07], [1.0, 3.52, 0, 0.04], [1.02, 3.4, 0, 0.01]], 6); // tail

// The iron fence with a ball on each corner post.
const C = [[-2.2, -1.85], [2.2, -1.85], [2.2, 1.85], [-2.2, 1.85]];
C.forEach(([x, d], i) => {
  const [u, v] = C[(i + 1) % 4], L = hypot(u - x, v - d), n = Math.round(L / 0.16);
  for (const h of [0.28, 0.92]) tube(IRON, [[x, h, d, 0.022], [u, h, v, 0.022]], 4);
  for (let k = 1; k < n; k++) { const a = x + ((u - x) * k) / n, b = d + ((v - d) * k) / n; tube(IRON, [[a, -0.2, b, 0.014], [a, 1.1, b, 0.014], [a, 1.14, b, 0.035], [a, 1.24, b, 0.002]], 4); }
  tube(IRON, [[x, -0.3, d, 0.045], [x, 1.2, d, 0.045], [x, 1.24, d, 0.03], [x, 1.28, d, 0.08], [x, 1.34, d, 0.075], [x, 1.39, d, 0.01]], 8);
});
writeFileSync(process.argv[2] ?? "dillenburg-forest-memorial.glb", glb(t.s));
