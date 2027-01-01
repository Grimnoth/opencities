// The airport of Culiacán: the apron with its walkways, planes and control tower, and the car park.
// Outlines, stands, service roads and aisles are from OpenStreetMap (ODbL). Shapes and sizes are measured in, or estimated from, photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) and openly licensed ones on Wikimedia Commons.
// Lettering, logos, airline colors, flags and the statue are left out. Keep them so.
// Drawn by culiacan.mjs, which hands over its tools: node site/scripts/art/culiacan.mjs aeropuerto-plataforma aeropuerto-estacionamiento
import { readFileSync } from "node:fs";

const { PI, cos, sin, min, max, floor, ceil, round: whole, hypot, abs, sqrt } = Math;
const AIR = JSON.parse(readFileSync(new URL("culiacan-airport.json", import.meta.url), "utf8")), HALL = [24.766716, -107.469719], TURN = 56.8;
/** The hall ends, the porch between its side walls, its front and the line of its window. u runs northeast along the terminal, v from the car park to the runway. */
const WEST = -81, EAST = 70.6, END = 9, A = -29, B = 18.4, FRONT = -33.7, PANE = -25, MID = (A + B) / 2;
const PANEL = "metal #c3c8cb", PALE = "metal #d5d9db", DARK = "metal #85898e", DIM = "metal #5f6469", ROOF = "metal #b4babe", WHITE = "paint #eceeed", GLASS = "glass #6f9f9f", TEAL = "glass #5aa3a3", FRAME = "metal #dfe3e3", TILE = "stone #615c67", TIRE = "dull #26282a", YELLOW = "paint #e2b22e", LINE = "paint #eceae2", RED = "paint #b3392f", STEEL = "metal #aeb4b6", PAVING = "stone #c4c1ba", LAWN = "lawn #5f8b43", HEDGE = "planting #4c7336";

/** The airport's own directions. `P` measures heights from the terminal's floor and `on` from the ground right there. The map's ground rises in a mound under the hall that isn't there in the photos, so the floor lies between the road under the porch and the walk toward the planes, and posts, walls and doors reach down to the ground. */
function field(K) {
  const f = K.turned(HALL, TURN), [x0, y0] = K.xy(HALL), a = (TURN * PI) / 180;
  const uv = (q) => { const [x, y] = K.xy(q), e = x - x0, n = y - y0; return [e * cos(a) + n * sin(a), n * cos(a) - e * sin(a)]; };
  const on = (u, v, h) => { const [x, y] = f.flat([u, v]); return [x, K.ground(x, y) + h, -y]; }, floor0 = (on(MID, -21, 0)[1] + on(MID, 41, 0)[1]) / 2;
  /** A low bar along the ground, bent wherever the ground bends. */
  const edge = (s, m, a, b, h, w, high = w) => { const n = max(1, ceil(K.len(a, b) / 3)); for (let i = 0; i < n; i++) s.bar(m, on(...K.lerp(a, b, i / n), h), on(...K.lerp(a, b, (i + 1) / n), h), w, high); };
  return { ...f, uv, on, edge, P: (u, v, h) => { const [x, y] = f.flat([u, v]); return [x, floor0 + h, -y]; }, below: (u, v) => on(u, v, 0)[1] - floor0 };
}
/** A smooth step between two values, and a list of `n` + 1 values from one to the other. */
const mix = (a, b, t) => a + (b - a) * t, span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const middle = (list) => list[0].map((_, k) => list.reduce((n, p) => n + p[k], 0) / list.length);
/** Rings joined into a closed body. Every face looks away from the axis, so it doesn't matter which way around the rings run. */
function loft(K, t, m, rings, { ends = true } = {}) {
  const c = rings.map(middle);
  for (let i = 0; i + 1 < rings.length; i++) { const o = middle([c[i], c[i + 1]]); rings[i].forEach((p, k) => { const n = (k + 1) % rings[i].length; K.away(t, m, o, p, rings[i][n], rings[i + 1][n], rings[i + 1][k]); }); }
  if (ends) for (const [i, j] of [[0, 1], [rings.length - 1, rings.length - 2]]) rings[i].forEach((p, k) => K.away(t, m, c[j], c[i], p, rings[i][(k + 1) % rings[i].length], rings[i][(k + 1) % rings[i].length]));
}
/** A round bar between two points, for pipes and posts seen up close. */
function rod(K, t, m, a, b, r, n = 8, r1 = r) {
  const d = K.sub(b, a), l = hypot(...d) || 1, w = d.map((v) => v / l), side = abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = K.cross(w, side), lx = hypot(...x), e = x.map((v) => v / lx), f = K.cross(w, e);
  loft(K, t, m, [[a, r], [b, r1]].map(([p, q]) => Array.from({ length: n }, (_, i) => { const k = (i / n) * 2 * PI; return p.map((v, j) => v + (e[j] * cos(k) + f[j] * sin(k)) * q); })));
}
/** A wheel whose axle runs along `axis`, a flat direction in u and v. */
function wheel(K, t, P, [u, v, h], [a, b], r, wide, hub = "metal #d9dcdc", n = 12) {
  const l = hypot(a, b), d = [a / l, b / l], q = (o, w, k) => P(u + d[0] * o - d[1] * cos(k) * w, v + d[1] * o + d[0] * cos(k) * w, h + sin(k) * w), ring = (o, w, n) => Array.from({ length: n }, (_, i) => q(o, w, (i / n) * 2 * PI));
  loft(K, t, TIRE, n < 12 ? [ring(-wide / 2, r, n), ring(wide / 2, r, n)] : [ring(-wide / 2, r * 0.9, n), ring(-wide / 2 + wide * 0.15, r, n), ring(wide / 2 - wide * 0.15, r, n), ring(wide / 2, r * 0.9, n)]);
  loft(K, t, hub, [ring(-wide / 2 - 0.02, r * 0.5, n < 12 ? 6 : 8), ring(wide / 2 + 0.02, r * 0.5, n < 12 ? 6 : 8)]);
}
/** How far the arched roof has come down at a spot along the hall. Its middle is the highest. */
const sag = (u, h) => 2.2 * ((u + 5) / 76) ** 2 * max(0, min(1, (h - 6.6) / 5.4));

// ---------------------------------------------------------------- the terminal
const W0 = WEST + 1, E0 = EAST - 1;
/** Stands that a walkway reaches, by how far along the terminal they are. The photos show three. */
const GATES = [-64.8, 7.2, 44.3];
/** A white sail pulled between four posts, with two high corners and two low ones. */
function sail(K, both, P, u0, v0, u1, v1, h) {
  const n = 6, at = (i, j) => { const a = i / n, b = j / n; return P(mix(u0, u1, a) + 0.5 * sin(PI * b) * (0.5 - a) * 2, mix(v0, v1, b) + 0.5 * sin(PI * a) * (0.5 - b) * 2, h + 1.5 * (a * b + (1 - a) * (1 - b))); }, mid = P((u0 + u1) / 2, (v0 + v1) / 2, -30), sky = P((u0 + u1) / 2, (v0 + v1) / 2, 40);
  const [s, light] = both; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; K.away(s, "cloth #f1f0ea", mid, ...q); K.away(s, "cloth #dcdbd3", sky, ...q); }
  { const q = [at(0, 0), at(n, 0), at(n, n), at(0, n)]; K.away(light, "cloth #f1f0ea", mid, ...q); }
  for (const [i, j, u, v] of [[0, 0, u0, v0], [n, 0, u1, v0], [n, n, u1, v1], [0, n, u0, v1]]) { const c = at(i, j); rod(K, s, WHITE, [P(u, v, 0)[0], P(u, v, 0)[1], P(u, v, 0)[2]], P(u, v, i / n === j / n ? h + 1.75 : h + 0.25), 0.09, 8); s.bar(STEEL, P(u, v, i / n === j / n ? h + 1.65 : h + 0.15), c, 0.05); }
}
/** The outline of the two joined glass drums, `out` meters beyond the glass. */
function drums(out, n = 9) {
  const d = 2.63, r = 2.75 + out, q = 1.6 - out, y = sqrt((2.75 + 1.6) ** 2 - d * d), a = Math.atan2(y, -d), list = []; // From the first drum's circle to the hollow between them, and around.
  const arc = (cx, cy, rad, from, to, k) => { for (let i = 0; i < k; i++) { const w = mix(from, to, i / k); list.push([cx + rad * cos(w), cy + rad * sin(w)]); } };
  arc(d, 0, r, -a, a, n * 2); arc(0, y, q, a - PI, -a, n / 3 | 0 || 1); arc(-d, 0, r, PI - a, PI + a, n * 2); arc(0, -y, q, a, PI - a, n / 3 | 0 || 1);
  return list;
}
function porch(K, t, { P, below }, fine) {
  const { away, block, pipe } = K, HI = 10.3, LOW = 3, WL = A + 6.6, WR = B - 6.6, H0 = 3.55, H1 = 6.7, SKIN = 0.4;
  // The shell has round upper corners. Its front edge is thin at the sides and 60 cm deep at the top.
  const shell = (r, o, low, top) => { const k = fine ? 6 : 2, L = []; L.push([A + o, low]); for (let i = 0; i <= k; i++) { const w = PI - (i / k) * (PI / 2); L.push([A + o + r + r * cos(w), top - r + r * sin(w)]); } for (let i = 0; i <= k; i++) { const w = PI / 2 - (i / k) * (PI / 2); L.push([B - o - r + r * cos(w), top - r + r * sin(w)]); } L.push([B - o, low]); return L; };
  const outer = shell(1.9, 0, LOW, HI), inner = shell(1.5, SKIN, LOW, HI - 0.6), axis = P(MID, -20, 5), front = P(MID, -20, 6);
  for (let i = 0; i + 1 < outer.length; i++) {
    const [a, b, c, d] = [outer[i], outer[i + 1], inner[i], inner[i + 1]], V = fine ? [FRONT, -25.2, -16.7, -8] : [FRONT, -8];
    for (let k = 0; k + 1 < V.length; k++) away(t, PANEL, axis, P(a[0], V[k], a[1]), P(b[0], V[k], b[1]), P(b[0], V[k + 1], b[1]), P(a[0], V[k + 1], a[1]));
    away(t, PALE, front, P(a[0], FRONT, a[1]), P(b[0], FRONT, b[1]), P(d[0], FRONT, d[1]), P(c[0], FRONT, c[1]));
  }
  // The funnel: a sloping ceiling and side walls that narrow to the window. Their outer halves are white, the inner ones gray.
  const IN = -29.2, ku = 3.15, at = (e, v, h) => P(e < 0 ? A + v : B - v, h[0], h[1]), eye = P(MID, FRONT - 30, 6), ceil0 = HI - 0.6, ceil1 = mix(ceil0, H1, (IN - FRONT) / (PANE - FRONT));
  for (const e of [-1, 1]) {
    const face = (m, ...q) => { const c = middle(q), n = [2 * c[0] - eye[0], 2 * c[1] - eye[1], 2 * c[2] - eye[2]]; away(t, m, n, ...q); };
    face(PALE, at(e, SKIN, [FRONT, LOW]), at(e, ku, [IN, LOW]), at(e, ku, [IN, ceil1]), at(e, SKIN, [FRONT, ceil0 - 1.2])); face(DARK, at(e, ku, [IN, LOW]), at(e, 6.6, [PANE, LOW]), at(e, 6.6, [PANE, H1]), at(e, ku, [IN, ceil1]));
    face(PALE, at(e, SKIN, [FRONT, ceil0 - 1.2]), at(e, ku, [IN, ceil1]), at(e, 1.9, [FRONT, ceil0]), at(e, 1.9, [FRONT, ceil0]));
    // The underside of the side walls.
    away(t, DARK, P(MID, -20, 40), at(e, 0, [FRONT, LOW]), at(e, SKIN, [FRONT, LOW]), at(e, ku, [IN, LOW]), at(e, 0, [IN, LOW])); away(t, DARK, P(MID, -20, 40), at(e, 0, [IN, LOW]), at(e, ku, [IN, LOW]), at(e, 6.6, [PANE, LOW]), at(e, 0, [PANE, LOW]));
  }
  away(t, DARK, P(MID, -30, 40), P(A + 1.9, FRONT, ceil0), P(B - 1.9, FRONT, ceil0), P(B - ku, IN, ceil1), P(A + ku, IN, ceil1)); away(t, DARK, P(MID, -30, 40), P(A + ku, IN, ceil1), P(B - ku, IN, ceil1), P(WR, PANE, H1), P(WL, PANE, H1));
  // The floor over the road, the window and the columns under it.
  block(t, "metal #54585c", P, WL, PANE, WR, -7.9, LOW, H0); block(t, "metal #6e7377", P, A, PANE + 0.05, WL, -7.9, LOW, H0); block(t, "metal #6e7377", P, WR, PANE + 0.05, B, -7.9, LOW, H0); block(t, TEAL, P, WL, PANE + 0.02, WR, PANE + 0.5, H0, H1);
  for (const u of [-20.9, -10.5, 0.2, 10.2]) for (const v of [-22.2, -10.6]) { pipe(t, "paint #e9e8e3", P, u, v, 0.66, below(u, v) - 0.4, LOW, fine ? 20 : 6); if (fine) pipe(t, "paint #dcdad4", P, u, v, 0.8, 2.72, LOW, 20); }
  // The glass drums under one white cap. The stairs show through the lowest glass of the first one, and people go in under the second.
  const X = MID - 2.15, Z = FRONT + 3.15, ring = (o, h, n) => drums(o, n).map(([a, b]) => P(X + a, Z + b, h)), N = fine ? 9 : 3, both = [2.45, 4.57, 6.65, 8.8];
  t.skin("glass #7fbcbd", [ring(0, both[0], N), ring(0, both[3], N)], { cap: false }); t.skin(WHITE, fine ? [ring(0.05, 8.78, N), ring(0.34, 8.95, N), ring(0.34, 9.45, N), ring(0.2, 9.66, N), ring(-0.2, 9.76, N)] : [ring(0.3, 8.8, N), ring(0.3, 9.7, N)], { base: true });
  t.skin("concrete #cfd2d1", [ring(-0.05, 2.25, N), ring(-0.05, 2.45, N)], { base: true }); block(t, "glass #6bb0b1", P, X - 1.6, Z + 2, X + 1.6, PANE, H0, H1);
  if (!fine) return;
  const s = t, list = drums(0.03, 9), Q = ([a, b], h) => P(X + a, Z + b, h), G = below(X, Z), post = (i) => i % 3 === 0 || i > 17 && i < 21 && i === 19;
  list.forEach((p, i) => { const q = list[(i + 1) % list.length]; for (const h of both) s.bar(FRAME, Q(p, h), Q(q, h), 0.11, 0.1); if (p[0] < 0.1) s.bar(FRAME, Q(p, G + 0.12), Q(q, G + 0.12), 0.11, 0.2), s.bar(FRAME, Q(p, G / 2 + 1.2), Q(q, G / 2 + 1.2), 0.08); if (post(i)) s.bar(FRAME, Q(p, p[0] < 0.1 || i % 6 === 0 ? G - 0.3 : 2.45), Q(p, 8.8), 0.1); });
  // The first drum stands on the ground. Its glass is drawn behind the stairs, since glass here isn't clear.
  list.forEach((p, i) => { const q = list[(i + 1) % list.length]; if (max(p[0], q[0]) < 0.4 && (p[1] + q[1]) / 2 > -0.35) away(s, "glass #7fbcbd", P(X - 2.63, Z - 9, 1), Q(p, G - 0.4), Q(q, G - 0.4), Q(q, 2.3), Q(p, 2.3)); });
  // Stairs along the front of the first drum, with a railing.
  { const a = [X - 4.9, Z - 0.9], b = [X - 0.6, Z - 1.3], k = whole((2.35 - G) / 0.18); for (let i = 0; i < k; i++) { const c = [mix(b[0], a[0], (i + 0.5) / k), mix(b[1], a[1], (i + 0.5) / k)], h = mix(G, 2.35, (i + 1) / k); s.bar("concrete #c5c7c5", P(c[0], c[1] - 0.65, h), P(c[0], c[1] + 0.65, h), 0.34, 0.07); } for (const o of [-0.7, 0.7]) { s.bar(PALE, P(b[0], b[1] + o, G + 0.05), P(a[0], a[1] + o, 2.4), 0.07, 0.3); for (const h of [0.55, 0.8, 1.05]) s.bar(FRAME, P(b[0], b[1] + o, G + h), P(a[0], a[1] + o, 2.35 + h), 0.04); for (let i = 0; i <= 4; i++) s.bar(FRAME, P(mix(b[0], a[0], i / 4), mix(b[1], a[1], i / 4) + o, mix(G, 2.35, i / 4)), P(mix(b[0], a[0], i / 4), mix(b[1], a[1], i / 4) + o, mix(G, 2.35, i / 4) + 1.05), 0.05); } }
  // Mullions, the rail behind the glass and a line of light over it.
  const k = 25; for (let i = 0; i <= k; i++) s.bar(i % 5 ? "metal #8fb5b4" : FRAME, P(mix(WL, WR, i / k), PANE - 0.02, H0), P(mix(WL, WR, i / k), PANE - 0.02, H1), i % 5 ? 0.04 : 0.09); for (const [h, w] of [[H0 + 0.05, 0.12], [H0 + 1, 0.06], [H1 - 0.04, 0.12]]) s.bar(FRAME, P(WL, PANE - 0.03, h), P(WR, PANE - 0.03, h), w); s.bar("lamp #ffd9a0", P(WL + 0.3, PANE - 0.1, H1 - 0.13), P(WR - 0.3, PANE - 0.1, H1 - 0.13), 0.06);
  // Joints between the panels: a grid on the ceiling and the side walls, and across the outside.
  const JOINT = "metal #70757a", slope = (v) => mix(ceil0, H1, (v - FRONT) / (PANE - FRONT)), side = (v) => 6.6 * ((v - FRONT) / (PANE - FRONT)) + SKIN * ((PANE - v) / (PANE - FRONT));
  for (let i = 1; i < 6; i++) { const v = mix(FRONT, PANE, i / 6), o = max(side(v), 0.5); s.bar(JOINT, P(A + o + (i < 2 ? 1 : 0), v, slope(v) - 0.03), P(B - o - (i < 2 ? 1 : 0), v, slope(v) - 0.03), 0.05, 0.03); } for (let i = 1; i < 16; i++) s.bar(JOINT, P(mix(A + 1.9, B - 1.9, i / 16), FRONT + 0.05, ceil0 - 0.03), P(mix(WL, WR, i / 16), PANE - 0.1, H1 - 0.02), 0.05, 0.03);
  for (const e of [-1, 1]) for (const f of [0.25, 0.5, 0.75]) { const h = (z) => mix(LOW, z, f); s.bar(JOINT, at(e, SKIN + 0.03, [FRONT, h(ceil0 - 1.2)]), at(e, ku + 0.03, [IN - 0.03, h(ceil1)]), 0.04); s.bar("metal #6c7176", at(e, ku + 0.03, [IN - 0.03, h(ceil1)]), at(e, 6.6, [PANE - 0.05, h(H1)]), 0.04); }
  for (const e of [-1, 1]) for (const [o, v, h] of [[1.78, mix(FRONT, IN, 0.5), mix(ceil0 - 1.2, ceil1, 0.5)], [ku, IN, ceil1], [mix(ku, 6.6, 0.33), mix(IN, PANE, 0.33), mix(ceil1, H1, 0.33)], [mix(ku, 6.6, 0.67), mix(IN, PANE, 0.67), mix(ceil1, H1, 0.67)]]) s.bar(JOINT, at(e, o + 0.03, [v - 0.02, LOW]), at(e, o + 0.03, [v - 0.02, h]), 0.045);
  for (const u of [A - 0.02, B + 0.02]) { for (const h of [4.8, 6.6, 8.35]) s.bar("metal #9ea4a8", P(u, FRONT, h), P(u, -8, h), 0.04); for (let v = FRONT + 2.86; v < -8.5; v += 2.86) s.bar("metal #9ea4a8", P(u, v, LOW), P(u, v, 8.4), 0.04); } for (let i = 1; i < 12; i++) s.bar("metal #aab0b3", P(mix(A + 1.9, B - 1.9, i / 12), FRONT - 0.02, HI - 0.58), P(mix(A + 1.9, B - 1.9, i / 12), FRONT - 0.02, HI - 0.02), 0.04);
  // The roof of the porch: a low edge, seams and machines.
  for (let i = 1; i < 20; i++) s.bar("metal #a9afb2", P(mix(A + 2, B - 2, i / 20), FRONT + 0.4, HI + 0.03), P(mix(A + 2, B - 2, i / 20), -9.4, HI + 0.03), 0.07, 0.07); for (const [u, v] of [[-20, -16], [-9, -13], [4, -17], [12, -14]]) machine(K, s, (a, b, h) => P(u + a, v + b, HI + h));
  for (const u of [-24.5, -16, -5, 5, 14]) for (const v of [-20, -15]) s.bar("lamp #fff0d2", P(u - 0.6, v, LOW - 0.02), P(u + 0.6, v, LOW - 0.02), 0.3, 0.05);
}
/** A cooling unit on a roof, with a round fan on top. */
function machine(K, s, P) { K.block(s, "metal #b9bec0", P, -1.4, -0.9, 1.4, 0.9, 0.12, 1.25); K.block(s, "metal #7f868a", P, -1.42, -0.7, 1.42, 0.7, 0.4, 1); for (const a of [-0.65, 0.65]) { K.pipe(s, "metal #8c9397", P, a, 0, 0.5, 1.25, 1.42, 12); K.pipe(s, "dull #3a3e41", P, a, 0, 0.4, 1.42, 1.45, 10); } for (const a of [-1.2, 1.2]) for (const b of [-0.7, 0.7]) s.bar("metal #7f868a", P(a, b, 0), P(a, b, 0.14), 0.12); }
/** Raised seams down the roof, joints in its lip, gutters, machines and thin rods against lightning. */
function roofDetails(K, s, R, P) {
  const line = [[-9.4, 8.7], [6, 10.35], [16, 11.2], [26, 11.95], [36, 12.5], [43.6, 12.75]];
  for (let u = WEST + 1.4; u < EAST; u += 2.1) for (let k = 0; k + 1 < line.length; k++) s.bar("metal #a3aaae", R(u, line[k][0], line[k][1] + 0.03), R(u, line[k + 1][0], line[k + 1][1] + 0.03), 0.07, 0.09);
  for (let u = WEST + 3; u < EAST; u += 3.15) for (const [a, b] of [[90, 45], [45, 0], [0, -45], [-45, -90]]) { const q = (d) => R(u, 44.4 + 0.73 * cos((d * PI) / 180), 12.03 + 0.73 * sin((d * PI) / 180)); s.bar("metal #8b9296", q(a), q(b), 0.05, 0.03); }
  // Under the lip: a row of panels, and an open grille beside the glass.
  for (let u = WEST + 3; u < EAST; u += 3.15) s.bar("metal #6c7277", R(u, 44, 11.24), R(u, 41.5, 10.68), 0.05, 0.03); for (const [v, h] of [[43.1, 11.03], [42.2, 10.83], [41.4, 10.66]]) for (let i = 0; i < 24; i++) s.bar("metal #6c7277", R(mix(WEST, EAST, i / 24), v, h), R(mix(WEST, EAST, (i + 1) / 24), v, h), 0.05, 0.03);
  for (let u = WEST + 1; u < EAST; u += 1.05) s.bar("metal #9aa1a5", R(u, 41.2, 10.6), R(u, 39, 10.06), 0.12, 0.05);
  for (let k = 0; k < 11; k++) { const u = -70 + k * 12.9; for (const v of k % 2 ? [3] : [2.4, 9.5]) { const h = v < 6 ? mix(9.35, 10.35, (v + 4) / 10) : mix(10.35, 11.2, (v - 6) / 10); machine(K, s, (a, b, z) => R(u + a, v + b, h + 0.05 + z)); } }
  for (const [u, v] of [[-76, 40], [-52, 41], [-20, 42], [12, 42], [40, 41], [66, 40], [-60, -3], [48, -3]]) { const h = v > 0 ? 12.65 : 9.45; s.bar("metal #8c9296", R(u, v, h), P(u, v, 14.6), 0.05); s.bar(RED, P(u - 0.15, v, 14.5), P(u + 0.15, v, 14.5), 0.12); }
}
/** The side toward the road: glass doors, high windows, joints between the tiles and a canopy over the walk. */
function streetFront(K, s, { P, below }) {
  /** Heights over the walk at the foot of the wall. */
  const L = (u, v, h) => P(u, v, below(u, -10) + h), { away } = K, V = -7.93, [W, E] = [WEST + END, EAST - END];
  for (const h of [-1.65, -0.85, -0.05, 0.75, 1.55, 2.35, 3.15, 4.75, 5.55, 6.35]) for (const [q, r] of [[W, A], [B, E]]) s.bar("stone #4d4953", P(q, V, h), P(r, V, h), 0.03); for (let u = W + 1.6; u < E; u += 1.6) if (u < A || u > B) s.bar("stone #4d4953", P(u, V, -3), P(u, V, 7.1), 0.03);
  for (let u = W; u <= E; u += 1.6) s.bar(FRAME, P(u, -7.74, 7.1), P(u, -7.74, 8.05 - 0.3 * abs((u + 5) / 76)), 0.06);
  // Doors in groups of four leaves under a white frame, and dark windows between them.
  const doors = (u, n = 4) => { const w = n * 1.05; K.block(s, "glass #7fb0b2", L, u - w, V - 0.05, u + w, V + 0.1, 0.05, 2.9); for (let i = 0; i <= n; i++) s.bar(FRAME, L(u - w + i * 2.1, V - 0.08, 0), L(u - w + i * 2.1, V - 0.08, 2.95), 0.1); for (const h of [2.25, 2.93]) s.bar(FRAME, L(u - w, V - 0.08, h), L(u + w, V - 0.08, h), 0.1); for (let i = 0; i < n; i++) s.bar("metal #7d8488", L(u - w + i * 2.1 + 1.05, V - 0.08, 0.1), L(u - w + i * 2.1 + 1.05, V - 0.08, 2.25), 0.05); };
  for (const u of [-62, -43, 32, 51]) doors(u); for (const u of [-14, 3.5]) doors(u, 6);
  for (const [q, r] of [[-71, -67.5], [-56.5, -48.5], [-37.5, -31], [20.5, 26.5], [37.5, 45.5], [56.5, 60.5]]) { K.block(s, "glass #4b646b", L, q, V - 0.04, r, V + 0.1, 1.1, 2.9); for (const h of [1.1, 2.9]) s.bar(FRAME, L(q, V - 0.06, h), L(r, V - 0.06, h), 0.07); for (const u of span(q, r, max(2, whole((r - q) / 1.6)))) s.bar(FRAME, L(u, V - 0.06, 1.1), L(u, V - 0.06, 2.9), 0.06); }
  for (const [q, r] of [[-70, -32], [21.5, 59]]) { K.block(s, "glass #56737a", P, q, V - 0.04, r, V + 0.1, 5, 6.5); for (const u of span(q, r, whole((r - q) / 1.6))) s.bar(FRAME, P(u, V - 0.06, 5), P(u, V - 0.06, 6.5), 0.05); for (const h of [5, 6.5]) s.bar(FRAME, P(q, V - 0.06, h), P(r, V - 0.06, h), 0.07); }
  // The canopy: thin white panels on slanted arms.
  for (const [q, r] of [[-71, A - 0.6], [B + 0.6, 60.5]]) { const n = whole((r - q) / 3.7), U = span(q, r, n); for (let i = 0; i < n; i++) for (const [m, dh, sky] of [["paint #e6e8e6", 0.1, -40], ["paint #cfd3d2", 0, 40]]) away(s, m, L((q + r) / 2, -10, sky), L(U[i] + 0.04, V, 3.95 + dh), L(U[i + 1] - 0.04, V, 3.95 + dh), L(U[i + 1] - 0.04, -12.7, 3.45 + dh), L(U[i] + 0.04, -12.7, 3.45 + dh)); s.bar(WHITE, L(q, -12.72, 3.5), L(r, -12.72, 3.5), 0.12, 0.2); for (const u of U) { rod(K, s, WHITE, L(u, -11.9, 0), L(u, -11.9, 3.5), 0.09, 8); s.bar(WHITE, L(u, -11.9, 2.4), L(u, -9.4, 3.72), 0.08); s.bar(WHITE, L(u, V, 3.9), L(u, -12.7, 3.4), 0.09, 0.14); } for (let i = 0; i < n; i += 1) s.bar("lamp #fff0d2", L(U[i] + 1.4, -10.2, 3.62), L(U[i] + 2.3, -10.2, 3.62), 0.16, 0.04); }
  // Bins and benches beside the doors.
  for (const u of [-68, -52.5, -36, 24, 41.5, 57]) { s.bar("metal #8c9296", L(u - 1.2, -8.7, 0.55), L(u + 1.2, -8.7, 0.55), 0.5, 0.06); s.bar("metal #8c9296", L(u - 1.2, -8.45, 0.9), L(u + 1.2, -8.45, 0.9), 0.05, 0.45); for (const a of [-1, 1]) s.bar("metal #6c7276", L(u + a, -8.7, 0.1), L(u + a, -8.7, 0.55), 0.07, 0.4); K.pipe(s, "metal #5d6367", L, u + 2.2, -8.8, 0.28, 0.1, 0.95, 10); }
}
/** The side toward the planes: thin joints between tall panes, pale columns behind them, doors below, and gates in the glass. */
function planeFront(K, s, P, R) {
  const [W, E] = [WEST + END, EAST - END], V = 38.74, top = (u) => 10.1;
  for (let u = W; u <= E + 0.1; u += 1.55) s.bar("metal #4f7476", P(u, V, 5.02), R(u, V, top(u)), 0.05, 0.03); for (const h of [6.7, 8.4]) s.bar("metal #4f7476", P(W, V, h), P(E, V, h), 0.03);
  for (let u = W + 6; u < E; u += 12.6) s.bar("glass #a9c8c4", P(u, V - 0.01, 5.05), R(u, V - 0.01, 9.95), 0.95, 0.03);
  // Low rail and lamps of the hall behind the glass.
  s.bar("glass #94b8b5", P(W + 0.3, V, 5.95), P(E - 0.3, V, 5.95), 0.03, 0.07); for (let u = W + 3; u < E; u += 4.2) s.bar("lamp #fff3d6", P(u, V + 0.01, 8.95 - sag(u, 9)), P(u + 0.22, V + 0.01, 8.95 - sag(u, 9)), 0.04, 0.14);
  for (let u = W; u <= E; u += 1.9) s.bar(FRAME, P(u, 33.8, -2.6), P(u, 33.8, 3.9), 0.08); for (const h of [2.5, 3.85]) s.bar(FRAME, P(W, 33.8, h), P(E, 33.8, h), 0.08); s.bar("paint #b9463c", P(W + 1, 33.82, 1.15), P(E - 1, 33.82, 1.15), 0.02, 0.09);
  for (let u = W - 5; u < E + 5; u += 3) s.bar("metal #9ea5a8", P(u, 34, 4.06), P(u, 41.4, 4.06), 0.05, 0.03); for (let u = W; u < E; u += 6) K.pipe(s, "lamp #fff0d2", P, u, 37.5, 0.22, 4, 4.09, 10);
  for (let u = WEST + 4; u < EAST - 1; u += 3) s.bar("metal #aab1b4", P(u, 41.62, 4.1), P(u, 41.9, 4.36), 0.04);
  // Glass at both ends of the hall.
  for (const u of [W - 0.05, E + 0.05]) { for (let v = 6; v < 38.5; v += 1.9) s.bar(FRAME, P(u, v, 4.1), R(u, v, v < 16 ? mix(9.35, 9.85, (v - 6) / 10) : 9.95), 0.07); for (const h of [5.8, 7.5]) s.bar(FRAME, P(u, 6, h), P(u, 38.6, h), 0.06); }
}

// ---------------------------------------------------------------- walkways and planes
/** A closed walkway with glass sides, white posts and slanted braces, between two spots with the height of its floor. `P` places a spot by u, v and height. */
function tunnel(K, t, P, a, b, fine, { wide = 2.5, high = 2.7, glass = "glass #4fa39f", gap = 1.75 } = {}) {
  const l = K.len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (k, o, h) => { const q = K.lerp(a, b, k); return P(q[0] - d[1] * o, q[1] + d[0] * o, q[2] + h); }, w = wide / 2, mid = at(0.5, 0, high / 2);
  for (const e of [-w, w]) for (const [m, h0, h1] of [["metal #ccd1d2", 0, 0.42], [glass, 0.42, high - 0.32], ["metal #ccd1d2", high - 0.32, high]]) K.away(t, m, mid, at(0, e, h0), at(1, e, h0), at(1, e, h1), at(0, e, h1));
  for (const [h, m] of [[0, "metal #7e8589"], [high, "metal #c9cecf"]]) K.away(t, m, mid, at(0, -w, h), at(1, -w, h), at(1, w, h), at(0, w, h)); for (const k of [0, 1]) K.away(t, "metal #b4babc", mid, at(k, -w, 0), at(k, w, 0), at(k, w, high), at(k, -w, high));
  if (!fine) return; const n = max(2, whole(l / gap));
  for (const e of [-w - 0.03, w + 0.03]) {
    for (let k = 0; k <= n; k++) t.bar(FRAME, at(k / n, e, 0.4), at(k / n, e, high - 0.3), 0.1, 0.07); for (let k = 0; k < n; k++) t.bar("metal #8fc0bd", at((k + 0.06) / n, e - Math.sign(e) * 0.01, 0.46), at((k + 0.94) / n, e - Math.sign(e) * 0.01, high - 0.36), 0.09, 0.04);
    for (const [h, q] of [[0.03, 0.16], [0.42, 0.09], [high - 0.32, 0.09], [high - 0.02, 0.13]]) t.bar("metal #bfc5c7", at(0, e, h), at(1, e, h), q, q);
  }
  // Ribs under the floor and across the roof, and pipes along it.
  for (let k = 0; k <= n; k++) { t.bar("metal #6f767a", at(k / n, -w, -0.07), at(k / n, w, -0.07), 0.09, 0.12); if (k % 2 === 0) t.bar("metal #aeb4b6", at(k / n, -w, high + 0.02), at(k / n, w, high + 0.02), 0.07, 0.05); } for (const o of [-0.5, 0.2]) t.bar("metal #6f767a", at(0, o, -0.2), at(1, o, -0.2), 0.09);
}
/** Steps between two spots, with side plates, treads and a rail on both sides. */
function flight(K, s, P, a, b, wide = 0.95, m = "metal #b5bbbd") {
  const l = K.len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = max(3, whole(abs(b[2] - a[2]) / 0.21)), at = (k, o, h) => { const q = K.lerp(a, b, k); return P(q[0] - d[1] * o, q[1] + d[0] * o, q[2] + h); };
  for (let i = 0; i < n; i++) s.bar(m, at((i + 0.5) / n, -wide / 2, 0), at((i + 0.5) / n, wide / 2, 0), 0.27, 0.05); for (const o of [-wide / 2 - 0.04, wide / 2 + 0.04]) { s.bar(m, at(0, o, -0.02), at(1, o, -0.02), 0.06, 0.28); for (const h of [0.55, 1.05]) s.bar(FRAME, at(0, o, h), at(1, o, h), 0.05); for (let i = 0; i <= 5; i++) s.bar(FRAME, at(i / 5, o, 0), at(i / 5, o, 1.05), 0.05); }
}
/** A loading bridge from the end of the fixed walkway to the door of a plane: a round hinge on a post, two tunnels that slide into each other, a lift on wheels, and a cab with a pleated hood. */
function bridge(K, t, P, R, D, fine) {
  const { pipe, block } = K, k = 0.5, l = K.len(R, D), d = [(D[0] - R[0]) / l, (D[1] - R[1]) / l], n = [-d[1], d[0]], on = (a, o = 0) => [R[0] + d[0] * a + n[0] * o, R[1] + d[1] * a + n[1] * o], floorAt = (a) => mix(4.72, 3.35, a / l);
  pipe(t, "concrete #c9c6bd", P, ...R, 1.5, -0.2, 0.35, fine ? 20 : 6); pipe(t, PALE, P, ...R, 0.55, 0.35, 3.4, fine ? 16 : 6); pipe(t, PALE, P, ...R, 0.55, 3.4, 4.5, fine ? 16 : 6, 1.7); pipe(t, "metal #c4cacc", P, ...R, 2.35, 4.5, 7.75, fine ? 28 : 8); pipe(t, "metal #aab1b3", P, ...R, 2.5, 7.75, 7.95, fine ? 28 : 8);
  tunnel(K, t, P, [...on(2.1), floorAt(2.1)], [...on(l * k + 1), floorAt(l * k + 1)], fine, { wide: 2.3, high: 2.6 }); tunnel(K, t, P, [...on(l * k - 0.4), floorAt(l * k - 0.4) - 0.14], [...on(l - 3.4), floorAt(l - 3.4) - 0.14], fine, { wide: 2.75, high: 2.95, gap: 1.35 });
  // The cab turns toward the plane. Its hood is pleated.
  const C = on(l - 1.9), G = (a, b, h) => P(C[0] + a, C[1] + b, h); pipe(t, "metal #cfd4d5", G, 0, 0, 1.75, 3.05, 6.1, fine ? 22 : 8); pipe(t, "metal #aab1b3", G, 0, 0, 1.85, 6.1, 6.25, fine ? 22 : 8);
  const side = D[0] < C[0] ? -1 : 1; for (let i = 0; i < (fine ? 7 : 1); i++) { const [a, b] = fine ? [1.35 + i * 0.27, 1.6 + i * 0.27] : [1.35, 3.2], g = (i % 2) * 0.07; block(t, i % 2 ? "cloth #6d7275" : "cloth #8b9193", (u, v, h) => G(side * u, v, h), a, -1.5 - g, b, 1.5 + g, 3.15, 5.95 + g); }
  // The lift: two posts under a dark head, on a pair of wheels.
  const F = l - 7.2, m = (o, a = 0) => on(F + a, o); for (const o of [-1.75, 1.75]) t.bar(PALE, P(...m(o), 0.9), P(...m(o), 7.7), 0.36, 0.36); t.bar("metal #565b5e", P(...m(-2), 7.85), P(...m(2), 7.85), 0.5, 0.75);
  if (!fine) return; const s = t;
  for (let i = 0; i < 28; i++) { const w = (i / 28) * 2 * PI; s.bar("metal #a2a9ac", P(R[0] + 2.38 * cos(w), R[1] + 2.38 * sin(w), 4.55), P(R[0] + 2.38 * cos(w), R[1] + 2.38 * sin(w), 7.7), 0.07); } for (let i = 0; i < 20; i++) { const w = (i / 20) * 2 * PI; s.bar("metal #aab1b3", G(1.78 * cos(w), 1.78 * sin(w), 3.1), G(1.78 * cos(w), 1.78 * sin(w), 6.05), 0.06); }
  s.bar("metal #9aa1a4", P(...m(-1.75), 1.1), P(...m(1.75), 1.1), 0.5, 0.45); s.bar("metal #9aa1a4", P(...m(-1.75), 2.7), P(...m(1.75), 2.7), 0.3, 0.3); for (const o of [-1.05, 1.05]) wheel(K, s, P, [...m(o), 0.6], n, 0.6, 0.42); s.bar(YELLOW, P(...m(-0.4), 0.85), P(...m(0.4), 0.85), 0.55, 0.35); for (const o of [-1.98, 1.98]) for (let i = 0; i < 12; i++) s.bar("metal #8c9396", P(...m(o), 1.4 + i * 0.5), P(...m(o, 0.18), 1.4 + i * 0.5), 0.04);
  { const o = side > 0 ? -2.05 : -2.05, a = on(l - 4.6, o * 1), b = on(l - 10.6, o * 1.12); flight(K, s, P, [...b, 0.1], [...a, floorAt(l - 4) - 0.1]); block(s, "metal #aab1b3", (u, v, h) => { const q = on(l - 4 + u, o * 0.95 + v); return P(...q, h); }, -0.7, -0.55, 0.7, 0.55, 3.2, 3.3); }
  // Machines on the roof, a lamp under the hood, a floor light and the pads under the post.
  for (const a of [l * k - 1.2, l - 4.2]) { const q = on(a), h = floorAt(a) + 2.86; block(s, "metal #7b8286", P, q[0] - 0.6, q[1] - 0.5, q[0] + 0.6, q[1] + 0.5, h, h + 0.75); } s.bar("lamp #ff9e3d", G(0, 0, 6.25), G(0, 0, 6.5), 0.18); block(s, "glass #48616a", (u, v, h) => G(side * u, v, h), 0.6, -1.74, 1.3, -1.6, 4.3, 5.4);
  // Steps from the hinge down to the ground, and a yellow and black rail that keeps cars away.
  flight(K, s, P, [R[0] + 1.6, R[1] - 9.4, 0.08], [R[0] + 1.6, R[1] - 2.1, 4.45], 1.1); const rail = [[R[0] - 2, R[1] + 2.9], [R[0] + 2.8, R[1] + 2.9], [R[0] + 3.4, R[1] - 2.4]];
  for (let i = 0; i < 2; i++) { const [a, b] = [rail[i], rail[i + 1]], q = max(2, whole(K.len(a, b) / 0.55)); for (let j = 0; j < q; j++) s.bar(j % 2 ? "dull #2a2c2e" : YELLOW, P(...K.lerp(a, b, j / q), 1), P(...K.lerp(a, b, (j + 1) / q), 1), 0.09); s.bar(YELLOW, P(...a, 0.5), P(...b, 0.5), 0.06); for (const j of [0, 0.5, 1]) s.bar(YELLOW, P(...K.lerp(a, b, j), 0), P(...K.lerp(a, b, j), 1), 0.09); }
}
/** A plain narrow-body airliner with two engines, 37.6 m long and 35.8 m wide, white with gray engines and a gray tail that has one muted band. That is nobody's livery: keep it so. Its nose is at (0, 0) and it looks toward -v. */
function airliner(K, t, P, tail, fine) {
  const { away } = K, BODY = "paint #f0f2f2", GREY = "paint #c5cbce", EDGE = "metal #dadedf", n = fine ? 24 : 8;
  // Rings of the body as [v, height of the middle, half height, half width, across].
  const tube = (m, rings, k = n, o) => loft(K, t, m, rings.map(([v, h, r, w = r, u = 0]) => Array.from({ length: k }, (_, i) => { const a = (i / k) * 2 * PI; return P(u + w * sin(a), v, h + r * cos(a)); })), o);
  tube(BODY, fine ? [[0, 3.02, 0.06], [0.12, 3.03, 0.38], [0.45, 3.08, 0.78], [1, 3.17, 1.13, 1.17], [1.8, 3.3, 1.46, 1.5], [2.8, 3.46, 1.75, 1.74], [4, 3.6, 1.95, 1.9], [5.6, 3.68, 2.05, 1.97], [12, 3.7, 2.07, 1.975], [24.5, 3.7, 2.07, 1.975], [27, 3.8, 1.97, 1.9], [30, 4.08, 1.62, 1.55], [33, 4.42, 1.15, 1.08], [35.6, 4.72, 0.68, 0.62], [37.2, 4.88, 0.34, 0.3], [37.57, 4.9, 0.2]] : [[0.1, 3.05, 0.3], [2, 3.35, 1.55], [5, 3.68, 2], [25, 3.7, 2], [31, 4.2, 1.45], [37.4, 4.9, 0.25]]);
  if (fine) tube("paint #dfe3e4", [[10.8, 2.45, 0.35, 1.3], [12.4, 2.28, 0.92, 1.9], [19.4, 2.28, 0.92, 1.9], [21.8, 2.5, 0.35, 1.2]]);
  const slabs = (m, pts) => { for (const e of [-1, 1]) { const c = middle(pts), o = P(e * c[0], c[1], c[2]), hi = pts.map(([u, v, h, k]) => P(e * u, v, h + k / 2)), lo = pts.map(([u, v, h, k]) => P(e * u, v, h - k / 2)); away(t, m, o, ...hi); away(t, m, o, ...lo); hi.forEach((p, i) => away(t, m, o, p, hi[(i + 1) % hi.length], lo[(i + 1) % hi.length], lo[i])); } };
  // Wings with a kink behind the engines, the bright front edge, fins at the tips, and the tail.
  slabs(GREY, [[1.6, 11.8, 2.75, 0.62], [6.4, 14.7, 3.1, 0.5], [6.4, 19, 3.1, 0.3], [1.6, 19.1, 2.75, 0.5]]); slabs(GREY, [[6.4, 14.7, 3.1, 0.5], [16.4, 20.9, 3.95, 0.2], [16.4, 22.6, 3.95, 0.14], [6.4, 19, 3.1, 0.3]]); slabs(BODY, [[16.4, 20.9, 3.95, 0.16], [17.3, 21.9, 4.35, 0.12], [17.3, 23, 4.35, 0.1], [16.4, 22.6, 3.95, 0.12]]);
  for (const e of [-1, 1]) { const q = [[17.25, 21.9, 4.3], [17.9, 23.2, 6.3], [17.9, 23.75, 6.3], [17.25, 23, 4.3]]; for (const o of [-0.05, 0.05]) away(t, GREY, P(e * (17.5 - o * 40), 22.8, 5.3), ...q.map(([u, v, h]) => P(e * (u + o), v, h))); }
  slabs(GREY, [[0.7, 31.9, 5.05, 0.34], [6.2, 35.3, 5.5, 0.14], [6.2, 36.7, 5.5, 0.1], [0.7, 35.4, 5.05, 0.24]]);
  { const q = [[27.6, 5.55], [30.2, 6.2], [34.3, 11.75], [36.6, 11.75], [35.7, 5.2]]; for (const e of [-1, 1]) for (let i = 1; i < 4; i++) away(t, tail, P(-e, 33, 7.5), P(e * 0.15, ...q[0]), P(e * 0.15, ...q[i]), P(e * 0.1, ...q[i + 1]), P(e * 0.1, ...q[i + 1])); q.forEach((a, i) => { const b = q[(i + 1) % 5]; away(t, tail, P(0, 33.4, 7.6), P(-0.15, ...a), P(0.15, ...a), P(0.15, ...b), P(-0.15, ...b)); });
    const band = [[31.97, 8.6], [32.64, 9.5], [36.29, 9.5], [36.17, 8.6]]; for (const e of [-1, 1]) away(t, "paint #a39c8f", P(0, 34, 9), ...band.map(([v, h]) => P(e * 0.17, v, h))); }
  for (const e of [-1, 1]) {
    const u = e * 5.75, k = fine ? 24 : 8; if (!fine) { tube(tail, [[11, 1.75, 1], [15.2, 1.9, 0.7]].map(([v, h, r]) => [v, h, r, r, u]), k); continue; }
    tube("metal #d7dbdc", [[10.72, 1.78, 0.98], [10.62, 1.78, 1.06], [10.95, 1.78, 1.17]].map(([v, h, r]) => [v, h, r, r, u]), k, { ends: false }); tube(tail, [[10.95, 1.78, 1.17], [12.4, 1.78, 1.24], [13.8, 1.8, 1.14], [14.7, 1.86, 0.94]].map(([v, h, r]) => [v, h, r, r, u]), k); tube("metal #8d9194", [[14.6, 1.88, 0.62], [15.5, 1.92, 0.5], [16.3, 1.94, 0.12]].map(([v, h, r]) => [v, h, r, r, u]), 14);
    // The fan: a dark disc set in, blades and a pale hub.
    { const c = P(u, 11.1, 1.78), disc = (r, v) => Array.from({ length: k }, (_, i) => P(u + r * sin((i / k) * 2 * PI), v, 1.78 + r * cos((i / k) * 2 * PI))), D = disc(0.98, 11.05); D.forEach((p, i) => away(t, "dull #2a2d30", P(u, 14, 1.78), c, p, D[(i + 1) % k], D[(i + 1) % k])); const I = disc(0.985, 10.72); D.forEach((p, i) => { const o = middle([p, I[i]]), q = [p, D[(i + 1) % k], I[(i + 1) % k], I[i]], m = middle(q); away(t, "metal #9aa0a3", m.map((v, j) => 2 * v - P(u, 10.9, 1.78)[j]), ...q); void o; }); for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI; t.bar("metal #6d7276", P(u + 0.25 * sin(a), 11, 1.78 + 0.25 * cos(a)), P(u + 0.94 * sin(a + 0.22), 11, 1.78 + 0.94 * cos(a + 0.22)), 0.11, 0.03); } tube("metal #c9cdcf", [[10.78, 1.78, 0.02], [10.92, 1.78, 0.17], [11.06, 1.78, 0.27]].map(([v, h, r]) => [v, h, r, r, u]), 10); }
    away(t, GREY, P(u - 1, 14.4, 2.6), ...[[12, 2.98], [13.4, 3.02], [17.4, 3], [15.6, 2.55]].map(([v, h]) => P(u + 0.16, v, h))); away(t, GREY, P(u + 1, 14.4, 2.6), ...[[12, 2.98], [13.4, 3.02], [17.4, 3], [15.6, 2.55]].map(([v, h]) => P(u - 0.16, v, h)));
    // Doors, a line of windows, the glass of the cockpit and the pods under the wing.
    const skin = (h, o = 0.012) => 1.975 * sqrt(max(0, 1 - ((h - 3.7) / 2.07) ** 2)) + o, pane = (m, v0, v1, h0, h1, o) => away(t, m, P(0, (v0 + v1) / 2, (h0 + h1) / 2), P(e * skin(h0, o), v0, h0), P(e * skin(h0, o), v1, h0), P(e * skin(h1, o), v1, h1), P(e * skin(h1, o), v0, h1));
    for (let i = 0; i < 38; i++) { const v = 7.1 + i * 0.533; if (i === 15 || i === 17) continue; pane("glass #30383d", v, v + 0.23, 4.05, 4.38); }
    const door = (v, w, h0, h1, across = 1) => { const q = (h) => e * (skin(h) * across + 0.01); for (const x of [v, v + w]) t.bar("paint #8f979b", P(q(h0), x, h0), P(q((h0 + h1) / 2), x, (h0 + h1) / 2), 0.04), t.bar("paint #8f979b", P(q((h0 + h1) / 2), x, (h0 + h1) / 2), P(q(h1), x, h1), 0.04); for (const h of [h0, h1]) t.bar("paint #8f979b", P(q(h), v, h), P(q(h), v + w, h), 0.04); };
    door(5.15, 0.82, 3.1, 5); door(28.1, 0.76, 3.3, 5, 0.9); for (const v of [15.05, 16.1]) door(v, 0.5, 3.85, 4.85); if (e > 0) { door(8.4, 1.8, 2, 3.2); door(22.6, 1.8, 2, 3.2); }
    away(t, "glass #23292d", P(0, 3.4, 3.4), P(e * 0.04, 1.72, 4.42), P(e * 0.82, 1.86, 4.34), P(e * 0.78, 2.5, 4.83), P(e * 0.04, 2.42, 4.95)); away(t, "glass #23292d", P(0, 3.6, 3.4), P(e * 0.92, 1.93, 4.34), P(e * 1.32, 2.52, 4.36), P(e * 1.1, 2.85, 4.84), P(e * 0.88, 2.55, 4.86)); away(t, "glass #23292d", P(0, 3.8, 3.4), P(e * 1.41, 2.68, 4.38), P(e * 1.64, 3.45, 4.42), P(e * 1.4, 3.4, 4.8), P(e * 1.2, 2.95, 4.84));
    for (const [a, v] of [[3.6, 18.4], [8.6, 19.3], [12.4, 21.1]]) { const h = 2.62 + a * 0.083; tube("paint #d3d8da", [[v - 2.1, h, 0.05, 0.05, e * a], [v - 1.1, h - 0.06, 0.24, 0.18, e * a], [v + 0.7, h - 0.02, 0.17, 0.14, e * a], [v + 1.7, h + 0.06, 0.03, 0.03, e * a]], 8); }
    // The main wheels, their legs and flaps.
    rod(K, t, "metal #d3d8da", P(e * 3.8, 17.5, 0.55), P(e * 3.65, 17.5, 2.7), 0.13, 8); t.bar("metal #aab1b3", P(e * 3.8, 17.5, 1.2), P(e * 2.1, 17.5, 2.3), 0.1); away(t, BODY, P(0, 17.5, 1.8), ...[[17, 0.95], [18, 0.95], [18.2, 2.6], [16.8, 2.6]].map(([v, h]) => P(e * 4.05, v, h))); for (const o of [-0.46, 0.46]) wheel(K, t, P, [e * 3.8 + o, 17.5, 0.58], [1, 0], 0.58, 0.4);
    t.bar(EDGE, P(e * 1.9, 11.86, 2.8), P(e * 6.4, 14.62, 3.12), 0.16, 0.2); t.bar(EDGE, P(e * 6.4, 14.62, 3.12), P(e * 16.4, 20.84, 3.97), 0.12, 0.14); t.bar("paint #a9b0b4", P(e * 2.2, 17.9, 3.02), P(e * 6.4, 17.9, 3.3), 0.05, 0.03); t.bar("paint #a9b0b4", P(e * 6.4, 17.9, 3.3), P(e * 15.8, 21.9, 4.05), 0.05, 0.03);
  }
  if (!fine) return;
  rod(K, t, "metal #d3d8da", P(0, 5.05, 0.4), P(0, 5.05, 2.1), 0.1, 8); t.bar("metal #aab1b3", P(0, 5.05, 1), P(0, 6.6, 2), 0.08); for (const e of [-1, 1]) { wheel(K, t, P, [e * 0.26, 5.05, 0.38], [1, 0], 0.38, 0.22); t.bar(BODY, P(e * 0.42, 4.3, 1.5), P(e * 0.42, 5.9, 1.5), 0.04, 0.5); } for (const v of [9, 20]) t.bar(BODY, P(0, v, 5.75), P(0, v + 0.3, 6.08), 0.05, 0.3); t.bar("lamp #ff5a46", P(0, 15.4, 5.76), P(0, 15.4, 5.92), 0.2);
}

// ---------------------------------------------------------------- the apron
/** The stands with their planes and bridges, the lawns before the hall, carts, floodlights, the old office building and the control tower on it. */
export function apron(K) {
  const F = field(K), { on, uv, flat } = F, { away, block, pipe } = K, s = K.shape(), light = K.shape(), lay = (t, r, m, h) => K.pave(t, K.ccw(r.map(flat)), m, h), line = (a, b, w, m = LINE, h = 0.1) => lay(s, K.strip(a, b, w), m, h);
  const ring = AIR.apron.slice(0, -1).map(uv), stands = AIR.stands.map((q) => q.map(uv)), stand = (g) => stands.find((r) => abs(r[0][0] - g) < 0.6);
  /** Heights from one spot of the ground, so that nothing bends. */
  const from = (u, v) => { const base = on(u, v, 0)[1]; return (a, b, h) => { const e = on(a, b, 0); return [e[0], base + h, e[2]]; }; };
  for (const [t, fine] of [[s, true], [light, false]]) {
    lay(t, ring, "concrete #7a7674", 0.05);
    // One plane at every other stand, so their wings stay apart. Three are at a bridge.
    [44.3, 7.2, -64.8, 164.5, 108.6, -128.8].forEach((g) => { const [u, v] = stand(g).at(-1), Q = from(u, v + 18); airliner(K, t, (a, b, h) => Q(u + a, v + b, h + 0.06), "paint #c3c7c9", fine); });
    for (const g of GATES) { const [u, v] = stand(g).at(-1), Q = from(u, v); bridge(K, t, Q, [g + 14, 66.2], [u + 3.7, v + 5.6], fine); }
    tower(K, t, from(-93.4, 30), fine);
    // A gray steel mast with rungs and dishes beside the hall, and yellow ones with a basket of floodlights along the lawns.
    { const Q = from(-78.5, 43); for (let k = 0; k < 7; k++) pipe(t, "metal #8f979b", Q, -78.5, 46.4, 0.52 - k * 0.055, k * 3.7, (k + 1) * 3.7, fine ? 12 : 5); if (fine) { for (let h = 3; h < 25; h += 0.45) s.bar("metal #7c8488", Q(-78.5 + 0.2, 46.95 - h * 0.012, h), Q(-78.5 + 0.62, 46.95 - h * 0.012, h), 0.035); for (let k = 1; k < 7; k++) pipe(s, "metal #767e82", Q, -78.5, 46.4, 0.62 - k * 0.055, k * 3.7 - 0.08, k * 3.7 + 0.08, 12); for (const [a, h] of [[-0.9, 23.2], [0.8, 24.3]]) { s.bar(STEEL, Q(-78.5, 46.4, h), Q(-78.5 + a, 46.4, h), 0.07); pipe(s, "metal #c9cecf", (x, y, z) => Q(-78.5 + a + (z - h) * Math.sign(a), 46.4 + y, h + x), 0, 0, 0.42, h, h + 0.3, 12, 0.2); } for (const [a, b] of [[-0.5, 0], [0.5, 0], [0, 0.5], [0, -0.5]]) { s.bar(STEEL, Q(-78.5, 46.4, 25.8), Q(-78.5 + a, 46.4 + b, 25.8), 0.05); s.bar(RED, Q(-78.5 + a, 46.4 + b, 25.8), Q(-78.5 + a, 46.4 + b, 26.3), 0.12); } } }
    for (const u of [-136, -52, -6, 29, 92, 140, 186]) { const v = 57.2; t.bar("paint #d9a93a", on(u, v, 0), on(u, v, 17), 0.3); if (fine) { pipe(s, "concrete #c9c4b8", on, u, v, 0.55, -0.1, 0.6, 10); block(s, "metal #a08b52", on, u - 0.9, v - 0.6, u + 0.9, v + 0.6, 16.6, 16.72); for (const h of [17.2, 17.7]) for (const [a, b, c, d] of [[-0.9, -0.6, 0.9, -0.6], [0.9, -0.6, 0.9, 0.6], [0.9, 0.6, -0.9, 0.6], [-0.9, 0.6, -0.9, -0.6]]) s.bar("paint #d9a93a", on(u + a, v + b, h), on(u + c, v + d, h), 0.05); for (let h = 1; h < 16.5; h += 0.5) s.bar("paint #b98f30", on(u - 0.2, v - 0.18, h), on(u + 0.2, v - 0.18, h), 0.035); } for (const e of [-0.75, 0, 0.75]) t.bar("lamp #fff1cf", on(u + e, v + 0.65, 17.3), on(u + e, v + 1, 17.15), 0.52, 0.42); }
  }
  markings(K, s, { lay: (r, m, h) => lay(s, r, m, h), line, stands }); gardens(K, s, light, F, lay); gear(K, s, F, stand);
  return { s, light, at: K.xy([24.767, -107.4714]) };
}
/** The offices beside the hall: two low white storeys with a dark band of windows, a panel wall, and the square tower with its deck and glass cab. Heights are read from a photo with a person on the deck. */
function tower(K, t, P, fine) {
  const { away, block } = K, PAINT = "paint #e9e9e5", SHADE = "paint #d3d5d3", TINT = "glass #2f3d43";
  block(t, PAINT, P, -128.8, 33.2, -83.4, 44.8, -0.4, 4.4); block(t, SHADE, P, -128.4, 27.2, -83.8, 42.6, 4.4, 5.6); block(t, PAINT, P, -128.8, 26, -83.4, 43.2, 5.6, 6.9); block(t, PAINT, P, -116.5, 9.6, -85.6, 27, -0.4, 5.8); block(t, TINT, P, -127.6, 44.7, -87, 44.86, 2, 3.35);
  // The long white wall between the offices and the hall, and the tall panel wall beside the tower.
  block(t, PAINT, P, -83.4, 44.4, -72.5, 44.8, -0.4, 3.9); block(t, "metal #d2d6d6", P, -84.2, 27, -83.4, 42.8, 4.4, 9.2);
  const [u0, u1, v0, v1] = [-96, -90.8, 27.2, 33], c = [(u0 + u1) / 2, (v0 + v1) / 2]; block(t, PAINT, P, u0, v0, u1, v1, 6.5, 12.2);
  // The deck and the cab have cut corners.
  const cutBox = (a, b, k) => [[-a + k, -b], [a - k, -b], [a, -b + k], [a, b - k], [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k]].map(([x, y]) => [c[0] + x, c[1] + y]), ring = (a, b, k, h) => cutBox(a, b, k).map((q) => P(...q, h)), body = (m, ...r) => loft(K, t, m, r.map((q) => ring(...q)));
  body(PAINT, [3.4, 3.7, 0.8, 11.9], [4.6, 4.9, 1.1, 12.5]); body(PAINT, [4.6, 4.9, 1.1, 12.5], [4.6, 4.9, 1.1, 12.85]); body(PAINT, [3.05, 3.3, 1, 12.85], [3.1, 3.35, 1, 14]); body(TINT, [3.1, 3.35, 1, 14], [3.6, 3.85, 1.15, 16]); body(PAINT, [3.75, 4, 1.2, 16], [3.75, 4, 1.2, 16.65]);
  if (!fine) { t.bar(STEEL, P(c[0], c[1], 16.6), P(c[0], c[1], 23), 0.12); return; } const s = t;
  // Posts between the slanted panes, the railing around the deck and the beams under it.
  const [low, high, deck] = [cutBox(3.13, 3.38, 1), cutBox(3.63, 3.88, 1.15), cutBox(4.52, 4.82, 1.1)];
  low.forEach((p, i) => { const j = (i + 1) % 8, n = i % 2 ? 1 : 4; for (let k = 0; k < n; k++) s.bar(PAINT, P(...K.lerp(p, low[j], k / n), 14), P(...K.lerp(high[i], high[j], k / n), 16), 0.12); for (const h of [13.35, 13.8]) s.bar("metal #a9b8bd", P(...deck[i], h), P(...deck[j], h), 0.06); s.bar("glass #8fa9b2", P(...deck[i], 13.35), P(...deck[j], 13.35), 0.03, 0.75); const q = max(1, whole(K.len(deck[i], deck[j]) / 1.6)); for (let k = 0; k < q; k++) s.bar("metal #a9b8bd", P(...K.lerp(deck[i], deck[j], k / q), 12.85), P(...K.lerp(deck[i], deck[j], k / q), 13.85), 0.06); });
  for (let k = 0; k < 5; k++) for (const e of [-1, 1]) s.bar("paint #c9cac6", P(c[0] - 2.2 + k * 1.1, c[1] + e * 2.9, 11.75), P(c[0] - 2.2 + k * 1.1, c[1] + e * 4.6, 12.35), 0.22, 0.35);
  for (const [h0, h1] of [[7, 8.4], [9.3, 11.8]]) { block(s, TINT, P, u0 + 0.7, v1 - 0.05, u1 - 0.5, v1 + 0.05, h0, h1); for (const u of span(u0 + 0.7, u1 - 0.5, 3)) s.bar(PAINT, P(u, v1 + 0.06, h0), P(u, v1 + 0.06, h1), 0.08); for (const h of [h0, h1]) s.bar(PAINT, P(u0 + 0.7, v1 + 0.06, h), P(u1 - 0.5, v1 + 0.06, h), 0.08); } for (const u of [u0 - 0.03, u1 + 0.03]) { block(s, TINT, P, u - 0.03, v0 + 1.2, u + 0.03, v1 - 1.2, 10.8, 11.5); s.bar(PAINT, P(u, (v0 + v1) / 2, 10.8), P(u, (v0 + v1) / 2, 11.5), 0.1); }
  // Aerials, a round beacon, two dishes and a cooling unit on the cab.
  for (const [a, b, h, r] of [[-2.9, 2.4, 20.4, 0.05], [-2.5, 0.5, 18.4, 0.04], [-1.9, 2.8, 21.2, 0.06], [-1.4, -1.5, 23.2, 0.05], [-0.4, 1.4, 23.6, 0.08], [0.6, 2.2, 24, 0.06], [1.9, -1.8, 20.2, 0.05], [2.6, 0.6, 20, 0.05], [2.9, 2.6, 18.6, 0.04], [-2.8, -2.4, 19.2, 0.04]]) { s.bar(STEEL, P(c[0] + a, c[1] + b, 16.6), P(c[0] + a, c[1] + b, h), r); if (r > 0.055) for (const k of [0.4, 0.7]) s.bar(STEEL, P(c[0] + a - 0.5, c[1] + b, mix(16.6, h, k)), P(c[0] + a + 0.5, c[1] + b, mix(16.6, h, k)), 0.04); } s.bar(RED, P(c[0] - 0.4, c[1] + 1.4, 22), P(c[0] - 0.4, c[1] + 1.4, 22.5), 0.24);
  rod(K, s, "paint #c79a4a", P(c[0] - 0.6, c[1] + 0.2, 17.75), P(c[0] + 0.9, c[1] + 0.2, 17.75), 0.6, 14); block(s, PAINT, P, c[0] - 0.1, c[1] - 1.4, c[0] + 1.3, c[1] - 0.6, 16.65, 17.5); rod(K, s, "metal #9aa1a4", P(c[0] + 1.5, c[1] + 1, 19.4), P(c[0] + 1.5, c[1] + 1.35, 19.4), 0.72, 14); s.bar(STEEL, P(c[0] + 1.5, c[1] + 0.95, 16.6), P(c[0] + 1.5, c[1] + 0.95, 20.4), 0.12); s.bar("metal #b7a98a", P(c[0] + 2.3, c[1] + 1.4, 18.6), P(c[0] + 3.7, c[1] + 1.4, 18.25), 0.8, 0.14);
  // The windows of the offices lean out at the top. Doors, ledges and machines on their roofs.
  for (let u = -127.6; u < -87; u += 2.9) s.bar(PAINT, P(u, 44.9, 2), P(u + 0.35, 44.9, 3.35), 0.2, 0.05); for (const u of [-118, -101]) block(s, SHADE, P, u - 0.9, 44.7, u + 0.9, 44.92, 0, 3.35); s.bar(SHADE, P(-128.8, 44.86, 1.85), P(-83.4, 44.86, 1.85), 0.12, 0.12); s.bar("paint #a84a3c", P(-128.8, 44.86, 0.1), P(-83.4, 44.86, 0.1), 0.06, 0.2); for (let u = -126; u < -84; u += 5.2) s.bar(PAINT, P(u, 42.7, 4.4), P(u, 42.7, 5.6), 0.4);
  for (const [a, b] of [[-124, 38], [-117, 34], [-108, 39], [-101, 30], [-87, 38], [-110, 30]]) machine(K, s, (x, y, h) => P(a + x, b + y, 6.9 + h)); for (const [a, b] of [[-112, 14], [-104, 20], [-96, 13], [-89, 22]]) machine(K, s, (x, y, h) => P(a + x, b + y, 5.8 + h)); for (const [a, b] of [[-83.38, 44.86]]) for (let k = 1; k < 4; k++) s.bar("metal #b9bebe", P(-83.36, 27 + k * 4, 4.4), P(-83.36, 27 + k * 4, 9.2), 0.06), void a, void b;
  for (let u = -115; u < -87; u += 3.4) { block(s, TINT, P, u, 9.5, u + 1.9, 9.66, 1.2, 2.6); block(s, TINT, P, u, 9.5, u + 1.9, 9.66, 3.7, 4.9); }
  // Three thin lattice masts on the roof, held by wires.
  for (const [a, b, h, m] of [[-103.5, 37, 20, "paint #d9dbd8"], [-111, 31, 26, STEEL], [-122, 36, 15.5, STEEL]]) { const q = (i, z) => P(a + 0.22 * cos((i / 3) * 2 * PI), b + 0.22 * sin((i / 3) * 2 * PI), z); for (let z = 6.9; z < h; z += 0.95) for (let i = 0; i < 3; i++) { s.bar(m, q(i, z), q(i, min(h, z + 0.95)), 0.045); s.bar(m, q(i, z), q(i + 1, min(h, z + 0.95)), 0.03); } s.bar(RED, P(a, b, h), P(a, b, h + 0.6), 0.09); for (let i = 0; i < 3; i++) s.bar("metal #8c9296", P(a, b, h * 0.75), P(a + 4.5 * cos((i / 3) * 2 * PI + 0.5), b + 4.5 * sin((i / 3) * 2 * PI + 0.5) * 0.7, 6.9), 0.02); }
}
/** Lines painted on the apron, in the places where the photos show them: a long crossing beside the lawns, a lane for carts, a red line between two white ones, and a yellow line into every stand. */
function markings(K, s, { lay, line, stands }) {
  const PINK = "paint #a8433a", CRACK = "dull #4f4d4c", inside = (u) => u > -168 && u < 192;
  for (const v of [58.1, 62.7]) line([-166, v], [190, v], 0.16); for (let u = -164; u < 190; u += 1.75) lay([[u, 58.7], [u + 0.85, 58.7], [u + 0.85, 62.1], [u, 62.1]], LINE, 0.1);
  for (let u = -164; u < 188; u += 9) line([u, 68.9], [u + 4.2, 68.9], 0.16); for (const v of [73.6, 74.35]) line([-166, v], [190, v], 0.15); line([-166, 73.98], [190, 73.98], 0.4, PINK, 0.095); line([-166, 122], [192, 122], 0.22);
  // Arrows, one way on each side of the lane.
  for (const [u, v, k] of [[-120, 65.8, 1], [-34, 65.8, 1], [33, 65.8, 1], [120, 65.8, 1], [-96, 71.4, -1], [-14, 71.4, -1], [70, 71.4, -1], [150, 71.4, -1]]) { line([u - 1.9 * k, v], [u + 0.6 * k, v], 0.28); lay([[u + 0.5 * k, v - 0.62], [u + 2.2 * k, v], [u + 0.5 * k, v + 0.62]], LINE, 0.1); }
  for (const q of stands) {
    const [u, v] = q.at(-1); lay([[u - 5.2, v - 1.5], [u + 5.2, v - 1.5], [u + 5.2, v + 24], [u - 5.2, v + 24]], "concrete #a09c96", 0.065); for (let k = 1; k < 5; k++) line([u - 5.2, v - 1.5 + k * 5.1], [u + 5.2, v - 1.5 + k * 5.1], 0.06, "concrete #85817c", 0.08); for (const o of [-1.75, 1.75]) line([u + o, v - 1.5], [u + o, v + 24], 0.06, "concrete #85817c", 0.08);
    for (let k = 0; k + 1 < q.length; k++) line(q[k], q[k + 1], 0.2, YELLOW, 0.1); line([u - 1.6, v + 5], [u + 1.6, v + 5], 0.28, YELLOW, 0.105); line([u - 0.9, v + 6.6], [u + 0.9, v + 6.6], 0.2, YELLOW, 0.105);
    // Red lines keep carts out from under the wings.
    const w = [[u - 4.6, v - 3], [u + 4.6, v - 3], [u + 12.5, v + 12], [u + 12.5, v + 27]], m = w.map(([a, b]) => [2 * u - a, b]); for (let k = 0; k < 3; k++) { if (inside(w[k][0])) line(w[k], w[k + 1], 0.16, PINK, 0.098); if (k) line(m[k], m[k + 1], 0.16, PINK, 0.098); }
  }
  // Joints and mended cracks in the paving.
  for (let u = -468; u < 199; u += 14) line([u, 66], [u, 148], 0.06, "concrete #6b6866", 0.07); for (let v = 80; v < 148; v += 13.3) line([-470, v], [196, v], 0.06, "concrete #6b6866", 0.07);
  let a = 7; const chance = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { let p = [-160 + chance() * 340, 64 + chance() * 16], w = chance() * 2 * PI; for (let k = 0; k < 6; k++) { w += (chance() - 0.5) * 1.5; const q = [p[0] + cos(w) * 1.7, max(63.2, p[1] + sin(w) * 1.7)]; line(p, q, 0.09, CRACK, 0.078); p = q; } }
}
/** Lawns between the hall and the apron, with clipped hedges, round shrubs, cycads, palms and the paths that cross them. */
function gardens(K, s, light, { on, flat, edge }, lay) {
  const { block } = K, both = [s, light], hedge = (u0, v0, u1, v1, h = 0.85) => { const n = max(1, whole(max(abs(u1 - u0), abs(v1 - v0)) / 2.2)), along = abs(u1 - u0) > abs(v1 - v0); for (let k = 0; k < n; k++) { const a = along ? [mix(u0, u1, k / n), v0, mix(u0, u1, (k + 1) / n), v1] : [u0, mix(v0, v1, k / n), u1, mix(v0, v1, (k + 1) / n)], j = ((k * 7) % 5) * 0.03; loft(K, s, HEDGE, [[-0.02, 0.02], [0.05, h * 0.55], [0.04, h * 0.88 + j], [-0.18, h + j]].map(([g, z]) => [[a[0] - g, a[1] - g], [a[2] + g, a[1] - g], [a[2] + g, a[3] + g], [a[0] - g, a[3] + g]].map((q) => on(...q, z)))); } };
  const ball = (u, v, r, h, m = HEDGE) => { s.bar("dull #6b5640", on(u, v, 0), on(u, v, h), 0.12); loft(K, s, m, [[0.45, -0.95], [0.85, -0.5], [1, 0], [0.85, 0.5], [0.45, 0.85]].map(([w, z]) => Array.from({ length: 10 }, (_, i) => on(u + r * w * cos((i / 10) * 2 * PI), v + r * w * sin((i / 10) * 2 * PI), h + r * z)))); };
  lay(s, [[WEST, 41.8], [EAST, 41.8], [EAST, 47.3], [WEST, 47.3]], "concrete #a9a59d", 0.07); for (const v of [47.3]) K.pave(s, K.strip(flat([WEST, v]), flat([EAST, v]), 0.2), YELLOW, 0.1);
  for (const [q, r] of [[-81, -54.5], [-49.5, -12], [-7.5, 17], [24.5, 54], [61.5, 70]]) {
    for (const t of both) lay(t, [[q, 48.2], [r, 48.2], [r, 57.4], [q, 57.4]], LAWN, 0.08); const e = [[q, 48.2], [r, 48.2], [r, 57.4], [q, 57.4]]; e.forEach((p, i) => { edge(s, i === 2 ? YELLOW : "concrete #b9b5ab", p, e[(i + 1) % 4], 0.07, 0.2, 0.18); });
    if (r - q < 12) continue; hedge(q + 1, 49, q + 2.2, 56.6); hedge(r - 2.2, 49, r - 1, 56.6); for (let u = q + 6; u < r - 9; u += 11.5) hedge(u, 55.2, u + 5.5, 56.6, 0.95);
    for (let u = q + 4.4, k = 0; u < r - 3; u += 4.7, k++) { if (k % 3 === 0) cycad(K, s, on, u, 51.4); else if (k % 3 === 1) ball(u, 53.2, 0.75, 0.95 + (k % 2) * 0.4); else for (const [a, b] of [[0, 0], [0.9, 0.5], [-0.7, 0.7]]) ball(u + a, 50.6 + b, 0.42, 0.42, "planting #7a6a35"); }
  }
  for (const [u, v, h] of [[-79, 49.6, 5.2], [-66.5, 54.2, 4.4], [-35, 52.5, 4.8], [2, 53.6, 4.6], [38, 52, 5], [66, 53, 4.6], [-88, 48.6, 4.8]]) K.fanPalm(s, light, flat([u, v]), h);
  // Paths to the planes, with arrows, and the beds before the offices.
  for (const u of [-52, -9.75, 20.75, 57.75]) { lay(s, [[u - 2.2, 47.4], [u + 2.2, 47.4], [u + 2.2, 57.9], [u - 2.2, 57.9]], "concrete #b3afa6", 0.075); for (let v = 49.5; v < 57.5; v += 2.1) lay(s, [[u - 2.2, v], [u + 2.2, v], [u + 2.2, v + 0.05], [u - 2.2, v + 0.05]], "concrete #97938b", 0.085); lay(s, [[u - 0.18, 49.4], [u + 0.18, 49.4], [u + 0.18, 53.6], [u - 0.18, 53.6]], LINE, 0.095); lay(s, [[u - 0.75, 53.4], [u + 0.75, 53.4], [u, 55.6]], LINE, 0.095); for (const o of [-0.7, 0.7]) block(s, YELLOW, on, u + o * 3.4 - 0.05, 57.3, u + o * 3.4 + 0.05, 57.4, 0, 0.9); }
  for (const t of both) lay(t, [[-128, 46], [-84, 46], [-84, 57.4], [-128, 57.4]], LAWN, 0.08); hedge(-127, 46.6, -120, 48, 1); hedge(-116, 46.6, -104, 48, 1); for (const u of [-99, -96.4, -93.6, -91]) ball(u, 47.8, 0.95, 1); for (const u of [-124, -110, -98]) K.clipped(s, light, flat([u, 52.5]), 1.5);
}
/** A low cycad: a thick stem under a crown of stiff leaves that bend down. */
function cycad(K, s, P, u, v) { s.bar("dull #6b5640", P(u, v, 0), P(u, v, 0.8), 0.42); for (let k = 0; k < 16; k++) { const w = (k / 16) * 2 * PI + u, high = k % 3 === 0, r = high ? 1 : 1.5, q = (a, o, h) => P(u + r * a * cos(w) - o * sin(w), v + r * a * sin(w) + o * cos(w), h), h1 = high ? 1.75 : 1.25, h2 = high ? 1.5 : 0.7; for (const f of [1, -1]) { s.tri("planting #3f6c33", q(0, 0, 0.8), q(0.6, 0.17 * f, h1), q(0.6, -0.17 * f, h1)); s.tri("planting #4b7a3c", q(0.6, -0.17 * f, h1), q(0.6, 0.17 * f, h1), q(1, 0, h2)); } } }
/** Carts, tractors, loaders, steps and cones between the planes. The photos show such ones. Where they stand is made up. */
function gear(K, s, F, stand) {
  const { block, pipe } = K, WHITEY = "paint #e9eae6", put = (u, v, deg, draw) => { const a = (deg * PI) / 180, c = cos(a), d = sin(a), base = F.on(u, v, 0)[1], P = (x, y, h) => { const e = F.on(u + x * c - y * d, v + x * d + y * c, 0); return [e[0], base + h, e[2]]; }; draw(P); };
  const wheels = (P, xs, w, r, wide = 0.26) => { for (const x of xs) for (const y of [-w, w]) wheel(K, s, P, [x, y, r], [0, 1], r, wide, "metal #d9dcdc", 9); };
  /** A heavy white tractor with its cab in the middle. It pushes the planes back. */
  const pusher = (P) => { block(s, "dull #33373a", P, -2.5, -0.85, 2.6, 0.85, 0.5, 0.85); block(s, WHITEY, P, 0.75, -0.95, 2.7, 0.95, 0.85, 1.5); K.away(s, WHITEY, P(1.6, 0, 0.9), P(0.75, -0.95, 1.66), P(0.75, 0.95, 1.66), P(2.7, 0.95, 1.52), P(2.7, -0.95, 1.52)); block(s, WHITEY, P, -0.75, -0.8, 0.75, 0.8, 0.85, 1.7); block(s, "glass #6f8d93", P, -0.7, -0.76, 0.7, 0.76, 1.7, 2.45); block(s, WHITEY, P, -0.8, -0.85, 0.8, 0.85, 2.45, 2.58); for (const x of [-0.72, 0.72]) for (const y of [-0.78, 0.78]) s.bar(WHITEY, P(x, y, 1.7), P(x, y, 2.45), 0.09); block(s, WHITEY, P, -2.6, -0.95, -0.75, 0.95, 0.85, 1.2); s.bar("lamp #ffa23a", P(0, 0, 2.58), P(0, 0, 2.85), 0.2); wheels(P, [-1.75, 1.75], 0.88, 0.58, 0.36); for (const y of [-0.6, 0.6]) s.bar("lamp #fff1cf", P(2.72, y, 1.15), P(2.76, y, 1.15), 0.2); };
  /** A small open tractor with a seat and a canopy post. */
  const tug = (P) => { block(s, WHITEY, P, -0.1, -0.6, 1.5, 0.6, 0.45, 1.2); block(s, WHITEY, P, -1.5, -0.62, -0.1, 0.62, 0.45, 0.75); s.bar("dull #2d3033", P(-0.85, 0, 0.95), P(-0.45, 0, 0.95), 0.9, 0.2); s.bar("dull #2d3033", P(-0.95, -0.45, 1.25), P(-0.95, 0.45, 1.25), 0.1, 0.55); s.bar("dull #2d3033", P(-0.05, 0, 1.15), P(-0.3, 0, 1.42), 0.42, 0.04); s.bar("lamp #ffa23a", P(-1.4, 0.45, 1.75), P(-1.4, 0.45, 1.98), 0.17); s.bar(STEEL, P(-1.4, 0.45, 0.7), P(-1.4, 0.45, 1.75), 0.05); wheels(P, [-1], 0.66, 0.42, 0.28); wheels(P, [1.05], 0.62, 0.32, 0.22); };
  const cart = (P, x, full) => { block(s, STEEL, P, x - 1.35, -0.75, x + 1.35, 0.75, 0.55, 0.68); for (const e of [-1.33, 1.33]) block(s, WHITEY, P, x + e - 0.03, -0.75, x + e + 0.03, 0.75, 0.68, 1.95); if (full !== 1) block(s, WHITEY, P, x - 1.36, -0.76, x + 1.36, 0.76, 1.95, 2); for (const y of [-0.74, 0.74]) s.bar(STEEL, P(x - 1.33, y, 0.95), P(x + 1.33, y, 0.95), 0.04); wheels(P, [x - 0.9, x + 0.9], 0.62, 0.25, 0.14); s.bar("metal #6d7377", P(x - 1.35, 0, 0.5), P(x - 2.1, 0, 0.42), 0.07); if (full) ["paint #5a4334", "paint #33435c", "paint #7c3238", "paint #3c4d42"].forEach((m, i) => s.bar(m, P(x - 1.05 + i * 0.55, -0.3, 0.92 + (i % 2) * 0.05), P(x - 1.05 + i * 0.55, 0.35, 0.92 + (i % 2) * 0.05), 0.42, 0.5)); };
  /** A belt on a small truck, raised to the hold of a plane. */
  const loader = (P) => { block(s, "paint #d2532b", P, -1.9, -0.72, 1.9, 0.72, 0.45, 0.8); block(s, "paint #d2532b", P, 0.9, -0.72, 1.9, -0.1, 0.8, 1.2); wheels(P, [-1.3, 1.3], 0.7, 0.36, 0.26); s.bar("dull #2d3033", P(-3.6, 0, 0.75), P(3.7, 0, 2.55), 0.7, 0.1); for (const y of [-0.42, 0.42]) { s.bar("paint #2f5f9a", P(-3.6, y, 0.72), P(0, y, 1.6), 0.09, 0.26); s.bar("paint #d2532b", P(0, y, 1.6), P(3.7, y, 2.52), 0.09, 0.26); } s.bar("paint #d2532b", P(-3, 0.48, 1.75), P(3.6, 0.48, 3.4), 0.05); for (let i = 0; i <= 4; i++) s.bar("paint #d2532b", P(-3 + i * 1.65, 0.48, 0.9 + i * 0.41), P(-3 + i * 1.65, 0.48, 1.75 + i * 0.41), 0.05); for (const x of [-1, 1.4]) s.bar(STEEL, P(x, 0, 0.7), P(x + 0.4, 0, 1.65 + x * 0.2), 0.12); };
  const steps = (P) => { flight(K, s, P, [-3, 0, 0.55], [2, 0, 3.35], 1.5, WHITEY); block(s, WHITEY, P, 2, -0.85, 3.4, 0.85, 3.3, 3.4); for (const y of [-0.85, 0.85]) { for (const h of [3.9, 4.4]) s.bar(FRAME, P(2, y, h), P(3.4, y, h), 0.05); s.bar(FRAME, P(3.4, y, 3.4), P(3.4, y, 4.4), 0.05); s.bar(WHITEY, P(2.9, y * 0.8, 0.5), P(2.9, y * 0.8, 3.3), 0.12); s.bar(WHITEY, P(-2.6, y * 0.8, 0.5), P(2.9, y * 0.8, 0.5), 0.12, 0.16); s.bar(WHITEY, P(0, y * 0.8, 0.5), P(2.9, y * 0.8, 2.9), 0.08); } wheels(P, [-2, 2.6], 0.75, 0.28, 0.18); };
  /** A steel tank with a hose on a trailer. */
  const tank = (P) => { block(s, STEEL, P, -1.6, -0.7, 1.6, 0.7, 0.5, 0.62); rod(K, s, "metal #c5cacb", P(-0.5, 0, 1.15), P(1.4, 0, 1.15), 0.5, 16); block(s, "paint #35557c", P, -1.4, -0.4, -0.8, 0.4, 0.62, 1.1); s.bar("paint #c9cf8a", P(-1.1, 0.2, 1.1), P(-0.4, 0.2, 1.95), 0.12); s.bar("paint #c9cf8a", P(-0.4, 0.2, 1.95), P(0.8, 0.2, 1.8), 0.12); wheels(P, [-1.1, 1.1], 0.68, 0.33, 0.2); s.bar("metal #6d7377", P(-1.6, 0, 0.5), P(-2.5, 0, 0.42), 0.07); };
  const bar = (P) => { s.bar("paint #d9562a", P(-2.6, 0, 0.55), P(2.6, 0, 0.6), 0.16); s.bar(YELLOW, P(0.3, -0.25, 0.45), P(0.3, 0.25, 0.45), 0.6, 0.2); wheels(P, [0.3], 0.34, 0.2, 0.12); };
  for (const g of GATES) { const [u, v] = stand(g).at(-1); put(u, v - 2.4, 90, bar); put(u, v - 7.3, 90, pusher); put(u + 6.2, v + 9.4, 180, loader); put(u + 11.4, v + 9.6, 4, (P) => { tug((x, y, h) => P(x + 0, y, h)); for (let k = 0; k < 3; k++) cart((x, y, h) => P(x - 3.6, y, h), -k * 3.35, 2); }); }
  for (const [u, v, k, deg] of [[108.2, 84, "bar", 90], [108.2, 79.2, "pusher", 90], [102.4, 94, "steps", 0], [157.8, 90.6, "steps", 0], [-135.7, 86, "steps", 0], [172, 95, "loader", 180], [-122, 90, "loader", 180], [-30, 66, "carts", 0], [-24, 71.3, "tank", 180], [84, 66.2, "carts", 2], [-106, 66, "carts", 0], [-90, 60.4, "tug", 0], [128, 71.4, "tank", 180], [-70, 67, "tug", 178], [58, 71.2, "tug", 180]]) put(u, v, deg, { bar, pusher, steps, loader, tank, tug, carts: (P) => { tug((x, y, h) => P(x + 3.4, y, h)); for (let i = 0; i < 4; i++) cart(P, -i * 3.35, (i % 3)); } }[k]);
  const cone = (u, v) => { s.bar("paint #dd6a2c", F.on(u - 0.2, v, 0.09), F.on(u + 0.2, v, 0.09), 0.4, 0.05); pipe(s, "paint #dd6a2c", F.on, u, v, 0.15, 0.1, 0.7, 8, 0.03); pipe(s, LINE, F.on, u, v, 0.115, 0.38, 0.5, 8, 0.08); };
  for (const g of [44.3, 7.2, -64.8, 164.5, 108.6, -128.8]) { const [u, v] = stand(g).at(-1); for (const [a, b] of [[-3.4, -1.2], [3.4, -1.2], [-18.6, 23.5], [18.6, 23.5], [-7.4, 10.4], [7.4, 9.6], [0, 39.4], [-1.6, 39]]) cone(u + a, v + b); }
  for (const g of [...GATES, 108.6]) { const [u, v] = stand(g).at(-1); put(u - 7, v + 2, 0, (P) => { rod(K, s, "paint #b3322a", P(0, 0, 0.35), P(0, 0, 1.25), 0.24, 10); s.bar("dull #2d3033", P(0, 0, 1.25), P(0.25, 0, 1.45), 0.06); for (const y of [-0.3, 0.3]) wheel(K, s, P, [0, y, 0.2], [0, 1], 0.2, 0.08, "metal #d9dcdc", 9); pipe(s, "dull #3c4043", P, 1.1, 0, 0.32, 0, 1, 10, 0.38); }); }
}

// ---------------------------------------------------------------- the car park
/** The car park and the roads around the terminal: bays, cars, islands with palms and slender trees, lamps with two arms, shades, barriers and the fence. */
export function parking(K) {
  const { uv, flat, on, edge } = field(K), { block, pipe } = K, s = K.shape(), light = K.shape(), both = [s, light], lay = (t, r, m, h) => K.pave(t, K.ccw(r.map(flat)), m, h), line = (a, b, w, m = LINE, h = 0.095) => lay(s, K.strip(a, b, w), m, h), ROAD = "concrete #66666a", LOT = "concrete #74747a";
  const lot = [[2.8, -112], [84.4, -112], [84.4, -56], [80, -50], [1.6, -50]], left = [[-56, -64], [-0.8, -64], [-0.8, -49.6], [-56, -49.6]], far = [[14, -121.5], [80, -121.5], [80, -157], [64, -157.5], [58, -154.5]], staff = AIR.staff.slice(0, -1).map(uv);
  // The roads: in front of the porch, under it, and around the car park.
  for (const t of both) { for (const r of [[[-80, -49.6], [89.6, -50], [89.6, -36.4], [-66, -36.4]], [[-80, -36.6], [-52, -36.6], [-52, -18.4], [-80, -18.4]], [[40, -36.6], [89.6, -36.6], [89.6, -18.4], [40, -18.4]], [[-80, -18.6], [96, -18.6], [96, -13.2], [-80, -13.2]], [[84.4, -193], [99.5, -198], [99.5, -18.6], [89.6, -18.6], [89.6, -50], [84.4, -50]], [[-84, -78], [-56, -78], [-56, -49.4], [-80, -49.4]], [[-1, -65], [-1, -49.8], [1.7, -49.8], [2.9, -113], [-3, -113], [-4, -80], [-3.4, -72]]]) lay(t, r, ROAD, 0.05); for (const r of [lot, left, far, staff]) lay(t, r, LOT, 0.06); }
  // Bays on both sides of the mapped aisles. A curb runs down the middle of each double row.
  let seed = 11; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, PAINTS = ["paint #eceae4", "paint #eceae4", "paint #d9dbdb", "paint #b9bdbf", "paint #8e9396", "paint #35393d", "paint #a5342d", "paint #35557c", "paint #5d6b52"], angle = (TURN * PI) / 180;
  const car = (u, v, deg, color) => { const a = angle + (deg * PI) / 180; K.car(s, flat([u, v]), [cos(a), sin(a)], color); const P = (x, y, h) => { const [e, n] = flat([u, v]), c = cos(a), d = sin(a); return [e + c * x - d * y, K.ground(e, n) + h, -(n + d * x + c * y)]; }; for (const x of [-1.35, 1.35]) for (const y of [-0.8, 0.8]) wheel(K, s, P, [x, y, 0.32], [0, 1], 0.32, 0.2, "metal #c9cccc", 9); for (const y of [-0.62, 0.62]) { s.bar("lamp #fff4dc", P(2.2, y, 0.68), P(2.23, y, 0.68), 0.26, 0.13); s.bar("paint #a02a24", P(-2.23, y, 0.72), P(-2.2, y, 0.72), 0.26, 0.13); } };
  const row = (u0, u1, v, { sides = [-1, 1], fill = 0.6, gap = 2.6, deep = 5 } = {}) => { const n = floor((u1 - u0) / gap); for (const e of sides) for (let k = 0; k <= n; k++) { const u = u0 + k * gap; line([u, v + e * 0.35], [u, v + e * deep], 0.11); if (k < n && chance() < fill && abs(u + gap / 2 - 42.4) > 3.2) car(u + gap / 2, v + e * 2.75, e * 90 * (chance() < 0.75 ? 1 : -1), PAINTS[floor(chance() * PAINTS.length)]); if (k < n) s.bar("concrete #c9c5ba", on(u + 0.5, v + e * 0.75, 0.12), on(u + gap - 0.5, v + e * 0.75, 0.12), 0.16, 0.12); } };
  const isle = (u0, v0, u1, v1, m = HEDGE) => { const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; lay(s, r, "plain #7a6a4e", 0.1); r.forEach((p, i) => edge(s, YELLOW, p, r[(i + 1) % 4], 0.08, 0.18, 0.2)); if (m) for (let k = 0, n = max(1, whole((u1 - u0) / 2.4)); k < n; k++) loft(K, s, m, [[0.25, 0.1], [0.2, 0.55], [0.35, 0.75]].map(([g, h]) => [[mix(u0, u1, k / n) + g * (k ? 0 : 1), v0 + g], [mix(u0, u1, (k + 1) / n) - g * (k + 1 < n ? 0 : 1), v0 + g], [mix(u0, u1, (k + 1) / n) - g * (k + 1 < n ? 0 : 1), v1 - g], [mix(u0, u1, k / n) + g * (k ? 0 : 1), v1 - g]].map((q) => on(...q, h)))); };
  for (const v of [-61, -79.7, -98.6]) { row(7, 74.8, v); for (const u of [[2.9, 6.2], [75.6, 78.4]]) isle(u[0], v - 4.6, u[1], v + 4.6); } row(20, 74.4, -132.8, { fill: 0.35 }); row(-53.6, -3, -58, { fill: 0.55 }); for (const v of [-7, -31, -55]) row(-127, -87, v, { fill: 0.4 });
  // Lamps with two arms, as in the photos, and one tall mast with a ring of floodlights.
  const lamp = (u, v) => { pipe(s, "concrete #cfc9bd", on, u, v, 0.34, 0, 0.75, 10); for (const t of both) t.bar("metal #d3d7d7", on(u, v, 0.4), on(u, v, 9), 0.17); for (const e of [-1, 1]) { const a = on(u, v, 9), b = on(u + e * 1.5, v, 9.65), c = on(u + e * 2.3, v, 9.7); s.bar("metal #d3d7d7", a, b, 0.09); s.bar("metal #b9bfc0", b, c, 0.3, 0.16); s.bar("lamp #ffe9b8", on(u + e * 1.65, v, 9.6), on(u + e * 2.25, v, 9.61), 0.22, 0.06); } };
  for (const v of [-61, -79.7, -98.6]) for (const u of [4.6, 29, 56, 77]) lamp(u, v); for (const [u, v] of [[34, -132.8], [62, -132.8], [-15, -58], [-42, -58], [-100, -7], [-116, -31], [-100, -55], [-30, -47.6], [20, -47.6], [60, -47.6], [92, -60], [92, -100], [92, -140]]) lamp(u, v);
  { const [u, v] = [88, -26]; for (const t of both) pipe(t, "metal #d9dddd", on, u, v, 0.3, 0, 22, t === s ? 10 : 5, 0.16); for (let h = 1; h < 21; h += 1.2) s.bar("metal #b9bfc0", on(u - 0.45, v, h), on(u + 0.45, v, h), 0.04); for (let k = 0; k < 4; k++) { const w = (k / 4) * 2 * PI; for (const t of both) t.bar("lamp #fff1cf", on(u + 0.6 * cos(w), v + 0.6 * sin(w), 21.6), on(u + 1.15 * cos(w), v + 1.15 * sin(w), 21.4), 0.6, 0.6); } }
  // A long planted strip across from the porch, with slender dark trees, palms and a hedge. The glass of the porch mirrors such trees.
  isle(-54, -49.4, -4, -46.4, null); isle(4, -49.8, 38.6, -46.6, null); isle(46.2, -49.8, 78, -46.6, null);
  const slender = (u, v, h) => { s.bar("dull #6b5640", on(u, v, 0), on(u, v, 1), 0.2); for (const t of both) loft(K, t, "planting #3a5a32", (t === s ? [[0.45, 0.6], [0.8, 1.6], [0.85, h * 0.45], [0.6, h * 0.72], [0.12, h]] : [[0.7, 0.6], [0.8, h * 0.5], [0.1, h]]).map(([r, z], j) => Array.from({ length: t === s ? 9 : 5 }, (_, i) => on(u + r * (1 + 0.12 * sin(i * 5 + j * 2)) * cos((i / (t === s ? 9 : 5)) * 2 * PI), v + r * (1 + 0.12 * cos(i * 3 + j)) * sin((i / (t === s ? 9 : 5)) * 2 * PI), z)))); };
  const hedgeRow = (q, r, v) => { const n = max(1, whole((r - q) / 2.4)); for (let k = 0; k < n; k++) loft(K, s, HEDGE, [[0, 0.1], [0.04, 0.5], [-0.14, 0.72 + (k % 3) * 0.03]].map(([g, h]) => [[mix(q, r, k / n), v - 0.45 - g], [mix(q, r, (k + 1) / n), v - 0.45 - g], [mix(q, r, (k + 1) / n), v + 0.45 + g], [mix(q, r, k / n), v + 0.45 + g]].map((p) => on(...p, h)))); };
  for (const [q, r] of [[-53, -5], [5, 37.6], [47, 77]]) { hedgeRow(q, r, -47.3); for (let u = q + 2, k = 0; u < r; u += 3.3, k++) if (u > -24 && u < 14) continue; else if (k % 5 === 4) K.fanPalm(s, light, flat([u, -48.4]), 4.6 + (k % 3) * 0.5); else slender(u, -48.4, 6.2 + ((k * 37) % 10) * 0.18); }
  // The green corner between the car park and the boulevard.
  for (const t of both) { lay(t, [[-55, -79], [-30, -79.6], [-5.8, -79.4], [-0.9, -66], [-56, -66]], LAWN, 0.07); lay(t, [[-18, -96], [-5.4, -96], [-4.8, -80.4], [-32, -80.4]], LAWN, 0.07); } line([-56, -65.4], [-0.8, -65.4], 0.25, YELLOW, 0.12); for (const [u, v, h] of [[-48, -72, 5.4], [-38, -70, 4.8], [-27, -74, 5.6], [-15, -71, 5], [-8, -76, 5.3], [-14, -89, 5.6]]) K.fanPalm(s, light, flat([u, v]), h); for (const [u, v] of [[-43, -75], [-33, -72.5], [-21, -70], [-10, -85]]) K.clipped(s, light, flat([u, v]), 1.6);
  // The way for people from the cars to the terminal, under white sails between the aisles.
  for (const [v0, v1] of [[-103.6, -93.4], [-84.6, -74.8], [-66, -56]]) { lay(s, [[40.6, v0], [44.2, v0], [44.2, v1], [40.6, v1]], PAVING, 0.12); for (const u of [40.6, 44.2]) edge(s, YELLOW, [u, v0], [u, v1], 0.08, 0.16, 0.2); sail(K, both, on, 40.4, v0 + 0.4, 44.4, (v0 + v1) / 2 - 0.1, 2.9); sail(K, both, on, 40.4, (v0 + v1) / 2 + 0.1, 44.4, v1 - 0.4, 2.9); }
  for (const [v, w] of [[-108.3, 6], [-88.9, 6], [-70.5, 6], [-51.2, 4.6], [-41.5, 8.6]]) for (let k = 0; k < 5; k++) lay(s, [[40.5 + k * 0.82, v - w / 2], [40.95 + k * 0.82, v - w / 2], [40.95 + k * 0.82, v + w / 2], [40.5 + k * 0.82, v + w / 2]], LINE, 0.1); for (const v of [-41.5, -52.6]) for (let k = 0; k < 5; k++) lay(s, [[-51.9 + k * 0.82, v - 3.4], [-51.45 + k * 0.82, v - 3.4], [-51.45 + k * 0.82, v + 3.4], [-51.9 + k * 0.82, v + 3.4]], LINE, 0.1);
  // Lane lines and arrows on the roads. Traffic runs southwest past the porch.
  for (let u = -62; u < 80; u += 6) if (abs(u - 42) > 5 && abs(u + 50) > 5) line([u, -43], [u + 2.6, -43], 0.13); for (const [u, v] of [[70, -41], [70, -45], [14, -41], [14, -45], [-36, -41], [-36, -45], [66, -15.9], [30, -15.9], [-40, -15.9]]) { line([u + 1.6, v], [u - 0.6, v], 0.2); lay(s, [[u - 0.5, v - 0.5], [u - 2, v], [u - 0.5, v + 0.5]], LINE, 0.1); } for (let v = -185; v < -30; v += 7) line([92.4, v], [92.4, v + 3], 0.13); for (const v of [-71, -88.9, -108.2]) for (const u of [20, 60]) { line([u - 1.3, v], [u + 0.6, v], 0.18); lay(s, [[u + 0.5, v - 0.45], [u + 1.9, v], [u + 0.5, v + 0.45]], LINE, 0.1); }
  for (const [a, b] of [[[84.4, -112], [84.4, -56]], [[2.8, -112], [84.4, -112]], [[2.8, -112], [1.6, -50]], [[99.5, -196], [99.5, -18.6]]]) edge(s, YELLOW, a, b, 0.08, 0.2);
  // Taxis and cars stop at the walk before the hall and in front of the porch.
  for (const [u, v] of [[60, -14.6], [54, -14.6], [48, -14.6], [27, -14.6], [-36, -14.6], [-42, -14.6], [-60, -14.6], [-66, -14.6]]) car(u, v, 180, u % 4 ? "paint #eceae4" : "paint #d9dbdb"); for (const [u, v, c] of [[62, -40.7, 5], [-30, -45, 0], [30, -45, 3]]) car(u, v, 180, PAINTS[c]);
  // Barriers with a machine under a small roof where cars come in and leave.
  for (const [u, v, deg] of [[82.2, -73, 0], [82.2, -90, 0], [1, -68, 90], [10, -115, 90]]) { const c = cos((deg * PI) / 180), d = sin((deg * PI) / 180), P = (x, y, h) => on(u + x * c - y * d, v + x * d + y * c, h); block(s, PAVING, P, -0.7, -3.4, 0.7, 1.2, 0, 0.16); block(s, YELLOW, P, -0.2, 0, 0.2, 0.45, 0.16, 1.15); for (let k = 0; k < 7; k++) s.bar(k % 2 ? LINE : "paint #c0392f", P(0.2 + k * 0.45, 0.2, 1), P(0.65 + k * 0.45, 0.2, 1), 0.08); block(s, "metal #4a5358", P, -0.25, -1.7, 0.25, -1.2, 0.16, 1.45); for (const y of [-3.1, 0.9]) s.bar(STEEL, P(0, y, 0.1), P(0, y, 2.9), 0.1); for (const t of both) block(t, WHITE, P, -1.6, -3.4, 1.6, 1.2, 2.9, 3.05); }
  // A wire fence behind the staff's cars.
  { const r = [[-84, 0.6], [-86, 8.8], [-130.6, 9], [-129.2, -62.8], [-84, -62], [-83.6, -40]]; for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]], n = max(1, whole(K.len(a, b) / 2.6)); for (let k = 0; k <= n; k++) s.bar(STEEL, on(...K.lerp(a, b, k / n), 0), on(...K.lerp(a, b, k / n), 2.3), 0.07); for (const h of [0.15, 1.2, 2.25]) for (let k = 0; k < n; k++) s.bar("metal #9aa1a4", on(...K.lerp(a, b, k / n), h), on(...K.lerp(a, b, (k + 1) / n), h), 0.03); for (let k = 0; k < n * 3; k++) for (const e of [0, 1]) s.bar("metal #a9b0b2", on(...K.lerp(a, b, k / n / 3), e ? 0.15 : 2.25), on(...K.lerp(a, b, (k + 1) / n / 3), e ? 2.25 : 0.15), 0.015); } }
  return { s, light, at: flat([20, -80]) };
}
