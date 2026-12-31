// La Lomita in Culiacán: the walled terrace with the great concrete cross, and the stairs up the hill.
// Plan from OpenStreetMap (ODbL). Heights and details are measured in photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/la-lomita/: six of them were matched to the map's outline at once, to within a few pixels.
// The pictures in the stained glass, banners and lettering are left out: the panes are a plain mosaic. Keep them so.
// culiacan.mjs draws these, with: node site/scripts/art/culiacan.mjs la-lomita-terraza la-lomita-ladera
import { readFileSync } from "node:fs";
const { PI, cos, sin, min, max, abs, floor, round: near, hypot } = Math;

/** How high the terrace is, above the map's zero. It is level, as the real one: the map's hill drops 8 m below its far corner, just as the stone wall does. */
const T = 85.35;
/** The church's own directions: u goes from the middle of the front to the south, v to the east. */
const O = [3133, -1033.6], D = [0.055, -0.9985], flat = (u, v) => [O[0] + D[0] * u - D[1] * v, O[1] + D[1] * u + D[0] * v], P = (u, v, h) => { const [x, y] = flat(u, v); return [x, T + h, -y]; };
/** Measured: the feet stand 19.5 m apart in three pairs, 23 m across. Peaks, the tips of the side windows, and the dips of the ridge, as [u, height]. */
const L = 19.5, HALF = 11.5, PEAKS = [[-1.1, 18.5], [19.2, 18.1], [38.1, 18], [39.7, 19.9]], TIP = 10.5, OUT = 11.85, DIP = 14.4, BACK = [50, 8.3, 11.6];
const SHELL = "paint #ece7dc", UNDER = "paint #b9b3a6", EDGE = "paint #d9d2c3", WALL = "paint #cbbfa5", BASE = "concrete #81705f", IRON = "metal #24262a", LAMP = "lamp #ffd48a";
const PANES = ["glass #232c3a", "glass #232c3a", "glass #28344a", "glass #28344a", "glass #2d3b52", "glass #2d3b52", "glass #2f4a6b", "glass #34607c", "glass #5b3038", "glass #6d4530", "glass #2f5348", "glass #7d6a3c"];
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** One curved quarter of a bay, from a peak down to a foot, up to the tip of a window and back over the dip. */
const quarter = (p, f, w, c) => (a, b) => [0, 1, 2].map((i) => p[i] * (1 - a) * (1 - b) + f[i] * a * (1 - b) + w[i] * a * b + c[i] * (1 - a) * b);
function shell(K, t, at, inside, n, thick) {
  const { away, sub, cross } = K, unit = (v) => v.map((k) => k / (hypot(...v) || 1)), low = (a, b) => { const e = 0.02, c = at(a, b), m = unit(cross(sub(at(min(1, a + e), b), at(max(0, a - e), b)), sub(at(a, min(1, b + e)), at(a, max(0, b - e))))), d = sub(c, inside), k = m[0] * d[0] + m[1] * d[1] + m[2] * d[2] >= 0 ? -0.24 : 0.24; return add(c, m, k); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / n, b / n]); away(t, SHELL, inside, ...q.map((o) => at(...o))); }
  if (!thick) return;
  const m = 8, out = (o) => { const c = at(...o); return add(c, sub(c, inside), 1); };
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / m, b / m]); away(t, UNDER, out(q[0]), ...q.map((o) => low(...o))); }
  // The two free edges: from the peak to the foot, and from the foot to the tip of the window.
  for (const e of [(k) => [k, 0], (k) => [1, k]]) { const mid = at(0.5, 0.5); for (let k = 0; k < n; k++) { const [a, b] = [e(k / n), e((k + 1) / n)]; away(t, EDGE, mid, at(...a), at(...b), low(...b), low(...a)); } }
}
/** A flat triangle or band of a wall, cut into panes. `to` turns [along, up] into a spot. `ring` runs counterclockwise. */
function panes(K, t, ring, to, from, size, paint, salt = 0) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = min(...xs), y0 = min(...ys);
  for (let i = 0; x0 + i * size < max(...xs); i++) for (let j = 0; y0 + j * size < max(...ys); j++) {
    let r = ring; for (const f of [(p) => p[0] - x0 - i * size, (p) => x0 + (i + 1) * size - p[0], (p) => p[1] - y0 - j * size, (p) => y0 + (j + 1) * size - p[1]]) if (r.length) r = K.cut(r, f);
    if (r.length < 3) continue; const q = r.map((p) => to(...p)), m = typeof paint === "string" ? paint : paint[floor(hash(i + salt, j) * paint.length)];
    for (let k = 2; k < q.length; k++) K.away(t, m, from, q[0], q[k - 1], q[k], q[k]);
  }
}
/** Bars across a triangle whose sides lean in evenly: `half` gives how wide it is at a height, around the middle `c`. */
function lattice(s, to, c, half, h0, h1, step, thick) {
  const wide = half(h0);
  for (let h = h0 + step; h < h1 - 0.3; h += step) s.bar(IRON, to(c - half(h), h), to(c + half(h), h), 0.05);
  for (let k = -floor(wide / step); k <= wide / step; k++) { const a = k * step, heavy = k % 3 === 0, top = h0 + (h1 - h0) * (1 - abs(a) / wide); if (top - h0 > 0.4) s.bar(IRON, to(c + a, h0), to(c + a, top - 0.05), heavy ? thick : 0.05, heavy ? 0.3 : 0.05); }
}
/** A black handrail with posts along spots that are already in place. */
function rail(s, line, high = 0.95, gap = 2, bars = [1]) {
  const up = (p, h) => [p[0], p[1] + h, p[2]];
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = max(1, near(hypot(b[0] - a[0], b[2] - a[2]) / gap)); for (const k of bars) s.bar(IRON, up(a, high * k), up(b, high * k), 0.055); for (let k = 0; k <= n; k++) { const p = mix(a, b, k / n); s.bar(IRON, p, up(p, high), 0.06); } }
}
/** A round tub with a small palm. */
function tub(K, s, u, v, big = 1) {
  const [x, , z] = P(u, v, 0), y = T; s.skin("dull #26272a", [K.round(0.3 * big, y, 10, x, z), K.round(0.42 * big, y + 0.8 * big, 10, x, z)]);
  s.bar("dull #8c8a5c", [x, y + 0.8 * big, z], [x, y + 1.7 * big, z], 0.09); const c = [x, y + 1.7 * big, z];
  for (let k = 0; k < 9; k++) { const w = (k / 9) * 2 * PI + u, r = 0.95 * big, m = [c[0] + cos(w) * r * 0.5, c[1] + 0.42 * big, c[2] + sin(w) * r * 0.5], e = [c[0] + cos(w) * r, c[1] + 0.05, c[2] + sin(w) * r], n = [-sin(w) * 0.13, 0, cos(w) * 0.13]; for (const f of [1, -1]) { const a = add(m, n, f), b = add(m, n, -f); s.tri("dull #6f9a4c", c, a, b); s.tri("dull #668f45", a, e, b); } }
}


/** The level terrace: big concrete slabs, darker paving around the cross, the stone wall with its row of lamps, railings, clipped trees and lamp posts. */
const STAIR = { left: 3129.2, right: 3135.8, top: -1018.5 };
const RIM = [[STAIR.left, STAIR.top], [STAIR.left, -1013.2], [3097.6, -1015.2], [3093.4, -1032.7], [3091, -1078.4], [3123.6, -1074.6]], EAST = [[3150.8, -1066], [3151, -1031], [3170.6, -1029.1], [3170.4, -1021.6], [3143.6, -1023], [3143.4, -1018.5], [STAIR.right, STAIR.top]];
const own = ([x, y]) => { const a = x - O[0], b = y - O[1]; return [a * D[0] + b * D[1], -a * D[1] + b * D[0]]; }, X = ([x, y], h) => [x, h, -y];
export function terrace(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], { away, ground, cut, area } = K;
  const level = (p) => max(T, ground(...p) + 0.07);
  // The paving, slab by slab, in the church's directions. The two halves are convex enough to be cut piece by piece.
  const parts = [[[STAIR.left, -1013.2], [3097.6, -1015.2], [3093.4, -1032.7], [3091, -1078.4], [3123.6, -1074.6], [3122, -1034], [STAIR.left, STAIR.top]], [[STAIR.left, STAIR.top], [3122, -1034], [3123, -1052], [3144, -1052], [3143.6, STAIR.top]], [[3144, -1023], [3170.4, -1021.6], [3170.6, -1029.1], [3151, -1031], [3144, -1034]], [[3143.6, -1030], [3151, -1031], [3150.8, -1066], [3144, -1066]]];
  const triangles = (r) => { const c = area(r) > 0 ? r : [...r].reverse(), out = []; let q = [...c]; while (q.length > 3) { const i = q.findIndex((p, k) => { const a = q[(k + q.length - 1) % q.length], b = q[(k + 1) % q.length]; return (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]) > 0 && q.every((v) => v === p || v === a || v === b || !K.holds(v, [a, p, b])); }); if (i < 0) break; out.push([q[(i + q.length - 1) % q.length], q[i], q[(i + 1) % q.length]]); q.splice(i, 1); } return [...out, q]; };
  const TONES = ["concrete #918e88", "concrete #8a8781", "concrete #98958e", "concrete #84817b"], RED = ["stone #85706a", "stone #7d6862", "stone #8d7871"], SIZE = 3.6;
  parts.forEach((ring, w) => { for (const three of triangles(ring)) {
    const r = three.map(own), u0 = floor(min(...r.map((p) => p[0])) / SIZE), u1 = max(...r.map((p) => p[0])) / SIZE, v0 = floor(min(...r.map((p) => p[1])) / SIZE), v1 = max(...r.map((p) => p[1])) / SIZE;
    { const q = three.map((p) => X(p, level(p) - 0.05)); away(light, w ? TONES[0] : "concrete #8f8a83", [q[0][0], 0, q[0][2]], q[0], q[1], q[2], q[2]); }
    for (let i = u0; i < u1; i++) for (let j = v0; j < v1; j++) {
      const red = i * SIZE < -5 && i * SIZE > -17 && j * SIZE < -10 && j * SIZE > -37, small = red ? 3 : 1, step = SIZE / small;
      for (let a = 0; a < small; a++) for (let b = 0; b < small; b++) {
        const [p0, q0] = [i * SIZE + a * step, j * SIZE + b * step], g = red ? 0.012 : 0.04; let c = r; for (const f of [(p) => p[0] - p0 - g, (p) => p0 + step - g - p[0], (p) => p[1] - q0 - g, (p) => q0 + step - g - p[1]]) if (c.length) c = cut(c, f); if (c.length < 3) continue;
        const h = hash(i * 9 + a + 3, j * 7 + b), m = red ? RED[floor(h * 3)] : TONES[floor(h * 4)], q = c.map(([u, v]) => { const p = flat(u, v); return X(p, level(p)); }); for (let k = 2; k < q.length; k++) away(s, m, [q[0][0], 0, q[0][2]], q[0], q[k - 1], q[k], q[k]);
      }
    }
    { const q = three.map((p) => X(p, level(p) - 0.03)); away(s, "dull #6f6a62", [q[0][0], 0, q[0][2]], q[0], q[1], q[2], q[2]); }
  } });
  // The dark drain that follows the western edge, and the striped line across the front.
  { const a = [3099.8, -1017.5], b = [3095.8, -1034], c = [3093.4, -1076]; for (const [p, q] of [[a, b], [b, c]]) s.bar("dull #33322f", X(p, T + 0.01), X(q, T + 0.01), 0.28, 0.03); }
  for (let k = 0; k < 44; k++) { const u = -8.4 + 0.02 * k, v = 13 - k * 0.55; s.bar(k % 2 ? "paint #caa23a" : "dull #3a3936", P(u, v, 0.012), P(u + 0.02, v - 0.55, 0.012), 0.22, 0.02); }
  // The wall of rough brown stone, in blocks of uneven size and color, as high as the hill below it is low.
  const STONE = ["stone #6f5a4d", "stone #604d43", "stone #7b6556", "stone #75604f", "stone #675749", "stone #86705f"], line = [...RIM], outer = (a, b) => { const l = K.len(a, b), m = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], c = [(a[0] + b[0]) / 2 + m[0], (a[1] + b[1]) / 2 + m[1]]; return K.holds(c, [...RIM, [3123, -1035]]) ? [-m[0], -m[1]] : m; };
  const wall = (line, plain) => { for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = K.len(a, b), m = plain ?? outer(a, b), n = max(1, near(l / 0.72)), at = (k, d) => { const p = mix(a, b, k); return [p[0] + m[0] * d, p[1] + m[1] * d]; }, inner = [...at(0.5, -6)], from = [inner[0], T - 3, -inner[1]];
    const foot = (k) => ground(...at(k, 0.4)) - 0.5, N = max(1, near(l / 9));
    for (let k = 0; k < N; k++) { const [p, q] = [k / N, (k + 1) / N]; away(light, STONE[(k + i) % 3], from, X(at(p, 0.25), min(foot(p), T - 0.5)), X(at(q, 0.25), min(foot(q), T - 0.5)), X(at(q, 0), T), X(at(p, 0), T)); }
    for (let k = 0; k < n; k++) for (let j = 0; ; j++) { const top = T - 0.02 - j * 0.48, lows = [k / n, (k + 1) / n].map(foot); if (top < min(...lows)) break; const o = (q, h, z) => X(at(q, 0.03 + (T - h) * 0.035 + 0.12 * hash(k + z + i * 31, near(h * 9))), h), sh = (((j % 2) - 0.5) * 0.5 + (hash(j, i) - 0.5) * 0.3) / n, [p, q] = [k / n + (k ? sh : 0), (k + 1) / n + (k + 1 < n ? sh : 0)], bottom = max(min(...lows), top - 0.48); away(s, STONE[floor(hash(k * 3 + i, j * 5) * 6)], from, o(p, bottom, 0), o(q, bottom, 1), o(q, top, 1), o(p, top, 0)); }
    for (const t of both) t.bar("concrete #b9b0a0", X(at(0, 0.12), T + 0.04), X(at(1, 0.12), T + 0.04), 0.45, 0.22);
    // A row of lamps under the coping that light the stones, on the two long sides.
    if (l > 12 && !plain) { const c = near(l / 1.7); for (let k = 0; k < c; k++) { s.bar(LAMP, X(at((k + 0.2) / c, 0.36), T - 0.14), X(at((k + 0.75) / c, 0.36), T - 0.14), 0.1, 0.09); if (k % 3 === 0) light.bar(LAMP, X(at(k / c, 0.4), T - 0.2), X(at((k + 2) / c, 0.4), T - 0.2), 0.12); } }
    rail(s, [X(at(0, 0.02), T + 0.12), X(at(1, 0.02), T + 0.12)], 1, 2.2, [1, 0.52]);
  } };
  wall(line); wall([[3136, -1018.4], [3143.4, -1018.4]], [0, 1]);
  // A low kerb wall that runs down the hill a few meters below the big one.
  { const out = [[3126, -1008.6], [3095.4, -1009.6], [3088.6, -1031.8], [3086.6, -1072]]; for (let i = 0; i + 1 < out.length; i++) { const n = near(K.len(out[i], out[i + 1]) / 3); for (let k = 0; k < n; k++) { const [p, q] = [mix(out[i], out[i + 1], k / n), mix(out[i], out[i + 1], (k + 1) / n)]; s.bar(STONE[(k * 5 + i) % 6], K.up3(p, 0.2), K.up3(q, 0.2), 0.45, 1); s.bar("concrete #b9a888", K.up3(p, 0.74), K.up3(q, 0.74), 0.55, 0.1); } } }
  cross(K, both);
  // Clipped trees: the big ones by the cross stand in square planters with benches, those in the southern half in the paving.
  for (const [x, y, r, kind] of [[3105, -1019.8, 2.3, 1], [3123, -1018.8, 2.5, 1], [3109.2, -1022.4, 2, 1], [3101, -1033.4, 2, 1], [3115.4, -1020.9, 0.9, 1], [3107.5, -1047.4, 1.1], [3114, -1047.2, 1.8], [3101.5, -1051.4, 1.7], [3102, -1058, 1.7], [3102, -1064.4, 1.8], [3107.4, -1059.6, 1.8], [3114.8, -1054.4, 1.9], [3114, -1060.8, 1.8], [3107, -1066.4, 1.7], [3100.4, -1069.6, 1.6], [3118.4, -1066.6, 1.7], [3148.2, -1040, 1.8], [3148.2, -1047.5, 1.8], [3148, -1056, 1.8]]) clipped(K, both, [x, y], r, kind, level([x, y]));
  for (const [x, y] of [[3119.8, -1020.2], [3126.6, -1022.4]]) { const [u, v] = own([x, y]); planter(K, s, [x, y], 1.5, T); smallPalm(K, both, P(u, v, 0.4), 3.2); }
  for (const p of [[3102.6, -1025.6]]) { planter(K, s, p, 1.5, T); s.skin("planting #4c7434", [[0.45, 0.4], [0.62, 0.9], [0.6, 1.5], [0.3, 1.75]].map(([r, h]) => K.round(r, T + h, 9, p[0], -p[1]))); }
  for (const p of [[3101.3, -1016.9], [3107.6, -1043.7], [3117.2, -1032.4], [3113.4, -1015.6], [3128.2, -1016], [3100.6, -1067.7], [3141.6, -1021.4]]) lampPost(K, both, X(p, level(p)), 4.6);
  for (const p of [[3111.4, -1016.6], [3121, -1015.4], [3097, -1029.6], [3095, -1046], [3094.4, -1060]]) s.skin("dull #3b3a37", [K.round(0.26, T, 8, p[0], -p[1]), K.round(0.3, T + 0.85, 8, p[0], -p[1])]);
  const floors = []; for (let y = -1016.6; y > -1074; y -= 4) { const w = y > -1032.7 ? 3097.8 - ((-1015.2 - y) / 17.5) * 4.2 : 3093.4 - ((-1032.7 - y) / 45.7) * 2.4; floors.push({ width: 4, line: [[w + 2.6, y, T], [y > -1018.4 ? 3126.5 : y > -1031 ? 3141 : 3119.6 + (-1031 - y) * 0.03, y, T]] }); }
  return { s, light, at: [3096.6, -1012.6], floors };
}
/** Two concrete legs that lean together, five bells hung between them, two long tapering arms and a slender top. All of it was measured except how thick it is from front to back. */
function cross(K, both) {
  const [s] = both, U = -7.9, V = -18.6, CON = "concrete #bdb9ae", SHADE = "concrete #a9a59b", at = (u, v, h) => P(U + u, V + v, h);
  for (const t of both) {
    for (const [r, h0, h1] of [[4, -0.3, 0.18], [3.2, 0.18, 0.42]]) K.block(t, "concrete #c6c1b6", P, U - r * 0.85, V - r, U + r * 0.85, V + r, h0, h1);
    const post = (m, rows) => t.skin(m, rows.map(([v, h, a, b]) => [at(-b, v - a, h), at(b, v - a, h), at(b, v + a, h), at(-b, v + a, h)]), { base: true });
    for (const e of [-1, 1]) post(e > 0 ? CON : SHADE, [[e * 1.72, 0.4, 0.92, 0.8], [e * 0.5, 23.7, 0.47, 0.52]]);
    post(CON, [[0, 23, 1.0, 0.85], [0, 24.9, 0.86, 0.75], [0, 30.2, 0.32, 0.3]]); post("paint #e9e6de", [[0, 30.2, 0.16, 0.16], [0, 30.5, 0.14, 0.14]]);
    // Each arm is a long wedge: deep and wide in the middle, thin at its end, with a keel below.
    for (const e of [-1, 1]) { const R = (v, lo, hi, w) => [at(0, e * v, lo), at(-w, e * v, (lo + hi) / 2 + 0.1), at(-w * 0.45, e * v, hi), at(w * 0.45, e * v, hi), at(w, e * v, (lo + hi) / 2 + 0.1)], A = R(0.05, 23.1, 24.95, 1.25), B = R(6.55, 24.15, 24.6, 0.45), c = at(0, e * 3, 24.2); A.forEach((p, i) => { const j = (i + 1) % 5; K.away(t, i === 0 || i === 4 ? SHADE : CON, c, p, A[j], B[j], B[i]); }); for (let i = 2; i < 5; i++) K.away(t, CON, at(0, 0, 24.4), B[0], B[i - 1], B[i], B[i]); }
  }
  for (let k = 0; k < 5; k++) { const h = 17.6 - k * 1.25, c = at(0, 0, h), gap = 1.72 - (1.22 * h) / 23.7 - (0.92 - (0.45 * h) / 23.7); s.bar(SHADE, at(0, -gap - 0.3, h + 0.12), at(0, gap + 0.3, h + 0.12), 0.24, 0.2); s.skin("copper #4e5a4c", [[0.38 + k * 0.03, -0.85], [0.28, -0.62], [0.2, -0.25], [0.08, 0]].map(([r, d]) => K.round(r, c[1] + d, 10, c[0], c[2])), { base: true }); }
  for (const e of [-1, 1]) { for (const v of [-0.25, 0.25]) K.block(s, "dull #2d2c2a", P, U - 0.83, V + e * 1.7 + v - 0.12, U - 0.77, V + e * 1.7 + v + 0.12, 1.3, 1.75); for (const u of [-1.9, 1.9]) { s.bar(IRON, at(u, e * 2.4, 0.42), at(u, e * 2.4, 0.6), 0.3); s.bar(LAMP, at(u, e * 2.4 - 0.16, 0.72), at(u, e * 2.4 + 0.16, 0.72), 0.24, 0.18); } }
}
function planter(K, s, [x, y], w, base) { const r = w / 2, B = "concrete #c3bcaf"; for (const [dx, dz, a, b] of [[0, r, w + 0.36, 0.36], [0, -r, w + 0.36, 0.36], [r, 0, 0.36, w - 0.36], [-r, 0, 0.36, w - 0.36]]) s.box(B, x + dx, -y + dz, a, b, base - 0.05, base + 0.45); s.box("dull #6b5641", x, -y, w - 0.3, w - 0.3, base, base + 0.36); }
/** A tree kept in a flat-topped drum, with a painted white trunk that forks. */
function clipped(K, both, [x, y], r, raised, base) {
  const [s, light] = both, z = -y, h = base + (raised ? 0.4 : 0), lift = r > 1.5 ? 1.7 : 1.25, tall = r > 1.5 ? 1.75 : 1, G = ["dull #3f6330", "dull #385a2a", "dull #496f37"], pick = floor(hash(x, y) * 3);
  if (raised) planter(K, s, [x, y], r > 1.5 ? 2.5 : 1.5, base); else { s.box("dull #7a5b48", x, z, 1.9, 1.9, base - 0.06, base + 0.035); }
  s.bar("paint #ece9e1", [x, h, z], [x, h + lift * 0.55, z], 0.26); for (let k = 0; k < 3; k++) { const w = (k / 3) * 2 * PI + x; s.bar("paint #ddd8cc", [x, h + lift * 0.5, z], [x + cos(w) * r * 0.4, h + lift + 0.25, z + sin(w) * r * 0.4], 0.13); }
  const rows = [[0.5, 0.03], [0.86, 0], [0.97, 0.12], [1, 0.32], [1.01, 0.55], [0.98, 0.76], [0.88, 0.92], [0.66, 1], [0.3, 1.03]], ring = (n, bump) => rows.map(([k, up], j) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * PI, b = 1 + bump * (hash(i * 3 + x, j * 7 + y) - 0.5); return [x + r * k * b * cos(w), h + lift + up * tall + bump * 0.6 * (hash(i + y, j + 2) - 0.5), z - r * k * b * sin(w)]; }));
  s.skin(G[pick], ring(26, 0.12), { base: true }); light.skin(G[pick], [ring(6, 0)[1], ring(6, 0)[4], ring(6, 0)[7]], { base: true });
}
function smallPalm(K, [s, light], c, high) { const top = add(c, [0, high, 0]); for (const t of [s, light]) t.bar("dull #9a8b70", c, top, 0.17); for (let k = 0; k < 12; k++) { const w = (k / 12) * 2 * PI, r = 1.5, up = k % 2 ? 0.55 : 0.2, m = add(top, [cos(w) * r * 0.5, up, sin(w) * r * 0.5]), e = add(top, [cos(w) * r, up - 0.75, sin(w) * r]), n = [-sin(w) * 0.2, 0, cos(w) * 0.2]; for (const f of [1, -1]) { const a = add(m, n, f), b = add(m, n, -f); s.tri("dull #6d9a47", top, a, b); s.tri("dull #618c3f", a, e, b); } } }
function lampPost(K, [s, light], [x, y, z], high) { s.bar(IRON, [x, y, z], [x, y + 0.5, z], 0.2); for (const t of [s, light]) t.bar(IRON, [x, y, z], [x, y + high, z], 0.11); s.skin(IRON, [[0.07, 0], [0.2, 0.1]].map(([r, h]) => K.round(r, y + high + h, 8, x, z))); for (const t of [s, light]) t.skin("lamp #fff1d8", [[0.17, 0.1], [0.3, 0.5]].map(([r, h]) => K.round(r, y + high + h, t === s ? 8 : 4, x, z))); s.skin(IRON, [[0.33, 0.5], [0.12, 0.62]].map(([r, h]) => K.round(r, y + high + h, 8, x, z))); }

// ---------------------------------------------------------------- the stairs and the hill
/** The middle line of the stairs from the terrace down to the street, by meters from the top. */
const WAY = [[3132.5, STAIR.top], [3132.2, -1011.2], [3130.5, -977.8], [3127.9, -941.5]];
function along(t) { for (let i = 0; i + 1 < WAY.length; i++) { const [a, b] = [WAY[i], WAY[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); if (t <= l || i + 2 === WAY.length) { const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { p: [a[0] + d[0] * t, a[1] + d[1] * t], d, n: [d[1], -d[0]] }; } t -= l; } }
/** Nine flights with landings between them. Each landing is as low as the map's hill lets it be, and no step may go into the hill. */
function flights(K) {
  const long = WAY.slice(1).reduce((n, p, i) => n + K.len(WAY[i], p), 0), F = 9, REST = 2, run = (long - REST * (F - 1)) / F, high = (t) => max(...[-3.1, 0, 3.1].map((v) => { const { p, n } = along(t); return K.ground(p[0] + n[0] * v, p[1] + n[1] * v); })), H = [T];
  for (let i = 1; i <= F; i++) { const t = i * run + (i - 1) * REST; H.push(max(high(t), high(min(long, t + REST))) + 0.1); }
  for (let round = 0; round < 40; round++) for (let i = 0; i < F; i++) { const t0 = i * (run + REST); let poke = 0; for (let k = 1; k < 12; k++) poke = max(poke, high(t0 + (run * k) / 12) + 0.06 - (H[i] + ((H[i + 1] - H[i]) * k) / 12)); if (poke > 0.01) { H[i + 1] += poke * 0.7; if (i) H[i] += poke * 0.5; } }
  for (let i = 1; i <= F; i++) H[i] = min(H[i], H[i - 1] - 0.3);
  return { long, F, REST, run, H };
}
export function stairs(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], { away, ground } = K, W = 2.75, SLATE = "paint #56636f", CAP = "paint #6a7884", TREAD = ["concrete #b9b3a7", "concrete #b0aa9e"], RISE = "concrete #8c867b", { long, F, REST, run, H } = flights(K), Q = (t, v, h) => { const { p, n } = along(max(0, min(long, t))); return [p[0] + n[0] * v, h, -(p[1] + n[1] * v)]; }, line = [];
  let count = 0;
  for (let i = 0; i < F; i++) {
    const t0 = i * (run + REST), n = near((H[i] - H[i + 1]) / 0.17), up = (H[i] - H[i + 1]) / n, deep = run / n; count += n; line.push([t0, H[i]], [t0 + run, H[i + 1]]);
    for (let k = 0; k < n; k++) { const h = H[i] - up * (k + 1), a = t0 + k * deep, b = a + deep; away(s, TREAD[k % 2], Q(a, 0, h - 9), Q(a, -W, h), Q(b, -W, h), Q(b, W, h), Q(a, W, h)); away(s, RISE, Q(a - 9, 0, h), Q(a, -W, h), Q(a, W, h), Q(a, W, h + up), Q(a, -W, h + up)); s.bar("concrete #d0cabd", Q(a + 0.03 + deep, -W, h - 0.03), Q(a + 0.03 + deep, W, h - 0.03), 0.1, 0.07);
      // Small lamps low in the side walls, first on one side and then on the other.
      if (k % 2 === 0) { const e = (k / 2) % 2 ? 1 : -1; s.bar(LAMP, Q(a + 0.05, e * (W - 0.01), h + 0.32), Q(a + 0.21, e * (W - 0.01), h + 0.32), 0.05, 0.09); } }
    away(light, TREAD[0], Q(t0, 0, H[i] - 30), Q(t0, -W, H[i]), Q(t0 + run, -W, H[i + 1]), Q(t0 + run, W, H[i + 1]), Q(t0, W, H[i]));
    if (i + 1 < F) for (const t of both) for (let k = 0; k < (t === s ? 2 : 1); k++) { const m = t === s ? 2 : 1, a = t0 + run + (REST * k) / m, b = a + REST / m; away(t, "concrete #a9a398", Q(a, 0, 0), Q(a, -W, H[i + 1]), Q(b, -W, H[i + 1]), Q(b, W, H[i + 1]), Q(a, W, H[i + 1])); }
    // The side walls follow the flights: level along a landing, sloping along the steps.
    for (const e of [-1, 1]) for (const [a, b, p, q] of [[t0, t0 + run, H[i], H[i + 1]], ...(i + 1 < F ? [[t0 + run, t0 + run + REST, H[i + 1], H[i + 1]]] : [])]) for (const t of both) {
      const m = t === s ? 3 : 1; for (let k = 0; k < m; k++) { const [c, d] = [k / m, (k + 1) / m].map((v) => a + (b - a) * v), [g, h] = [k / m, (k + 1) / m].map((v) => p + (q - p) * v + 0.85), [lo, hi] = [c, d].map((v) => { const o = Q(v, e * (W + 0.4), 0); return ground(o[0], -o[2]) - 0.5; });
        away(t, SLATE, Q(c, 0, g), Q(c, e * (W + 0.36), lo), Q(d, e * (W + 0.36), hi), Q(d, e * (W + 0.36), h), Q(c, e * (W + 0.36), g)); if (t === s) away(s, SLATE, Q(c, e * 9, g), Q(c, e * W, g - 1.5), Q(d, e * W, h - 1.5), Q(d, e * W, h), Q(c, e * W, g)); t.bar(CAP, Q(c, e * (W + 0.18), g + 0.04), Q(d, e * (W + 0.18), h + 0.04), 0.48, 0.12); }
    }
  }
  for (let i = 1; i < F; i++) for (const e of [-1, 1]) if (i % 2 === (e > 0 ? 0 : 1)) { const o = Q(i * (run + REST) - 1, e * (W + 2.2), 0); lampPost(K, both, [o[0], ground(o[0], -o[2]) - 0.1, o[2]], 4.4); }
  // ---- the street end: a landing with an iron gate, planted corners and eight wide pale steps
  const low = H[F], a = WAY.at(-1), y1 = -932.6, base = ground(3127, y1) - 0.05, n = 8, up = (low - base) / n, box = (t, m, x0, y0, x1, y1, h0, h1) => t.box(m, (x0 + x1) / 2, -(y0 + y1) / 2, abs(x1 - x0), abs(y1 - y0), h0, h1), x0 = 3118.4, x1 = 3135.4, dy = 0.42, front = y1 - n * dy;
  for (const t of both) { box(t, "concrete #a59f94", x0, a[1] - 0.4, x1, front, base - 1.5, low - 0.01); if (t === s) for (let k = 0; k < n; k++) { box(s, k % 2 ? "stone #d9d4c8" : "stone #cfc9bc", x0, front, x1, y1 - k * dy, base - 0.8, base + up * (k + 1) - 0.005 * (n - k > 1)); box(s, "stone #efebe1", x0, y1 - k * dy - 0.07, x1, y1 - k * dy + 0.02, base + up * (k + 1) - 0.06, base + up * (k + 1) + 0.006); } else for (const k of [2, 5]) box(t, "stone #d9d4c8", x0, front, x1, y1 - k * dy, base - 0.8, base + up * (k + 1)); }
  for (let k = 0; k <= 8; k++) { const x = x0 + 0.4 + (k * (x1 - x0 - 0.8)) / 8; s.bar(IRON, [x, base, -y1 - 0.0 - 0.35 * -1], [x, base + 0.95, -y1 + 0.35], 0.07); } s.bar(IRON, [x0 + 0.4, base + 0.95, -y1 + 0.35], [x1 - 0.4, base + 0.95, -y1 + 0.35], 0.07);
  for (const t of both) for (const [p, q] of [[x0 - 3, x0], [x1, x1 + 3.2]]) { box(t, "paint #dcd8ce", p, front - 1.5, q, y1 + 0.4, base - 1, low + 0.35); box(t, "dull #6b5641", p + 0.3, front - 1.2, q - 0.3, y1 + 0.1, low, low + 0.4); }
  for (let k = 0; k < 9; k++) { const x = (k % 2 ? x0 - 1.5 : x1 + 1.6) + (hash(k, 2) - 0.5) * 1.4, y = y1 - 0.8 - hash(k, 4) * 3.6, r = 0.45 + hash(k, 5) * 0.3; bush(K, both, [x, low + 0.35, -y], r); }
  // The gate: tall black panels, with the middle pair standing open.
  { const g = front - 1.3, gate = (p, q) => { const m = near(K.len(p, q) / 0.16); for (const h of [0.15, 1.2, 2.5]) s.bar(IRON, X(p, low + h), X(q, low + h), 0.07); for (let k = 0; k <= m; k++) s.bar(IRON, X(mix(p, q, k / m), low + 0.1), X(mix(p, q, k / m), low + 2.6), 0.04); for (const o of [p, q]) s.bar(IRON, X(o, low), X(o, low + 2.8), 0.16); }; gate([x0, g], [3124.3, g]); gate([3130.8, g], [x1, g]); gate([3124.3, g], [3123.6, g - 3]); gate([3130.8, g], [3131.4, g - 3]); }
  if (process.env.SAY) console.log(`${count} steps in ${F} flights from ${H.map((h) => h.toFixed(1)).join(", ")}; ${n} at the street from ${base.toFixed(1)}`);
  hill(K, both);
  const floors = [{ width: 5, line: line.filter((_, i) => i === 0 || i % 2 || true).map(([t, h]) => { const [x, , z] = Q(t, 0, 0); return [x, -z, h]; }) }, { width: 6, line: [[3121.6, front - 2, low], [3132.4, front - 2, low]] }, { width: 6, line: [[3127, front + 0.2, low], [3127, y1 + 0.6, base + 0.1]] }];
  { const [x, y, h] = [a[0], a[1], low]; floors[0].line.push([x - 0.2, y + 2, h]); }
  return { s, light, at: [3121, -921], floors };
}
function bush(K, [s, light], [x, y, z], r, m = "planting #567c3a") { const rows = [[0.7, 0], [1, 0.25], [1.02, 0.6], [0.8, 0.95], [0.4, 1.15]], ring = (n, k) => rows.map(([a, h], j) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * PI, b = 1 + k * (hash(i + x, j + z) - 0.5); return [x + r * a * b * cos(w), y + r * h * b, z - r * a * b * sin(w)]; })); s.skin(m, ring(13, 0.3)); if (r > 0.9) light.skin(m, [ring(5, 0)[0], ring(5, 0)[1], ring(5, 0)[4]]); }
/** Where the map has trees of its own, as [x, y]. New ones keep away from them. */
function mapTrees() { const b = readFileSync(new URL("../../../places/mx/culiacan/trees.bin", import.meta.url)), a = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), out = []; for (let i = 0; i < a.length; i += 3) out.push([a[i] / 2, a[i + 1] / 2]); return out.filter(([x, y]) => x > 3040 && x < 3200 && y > -1130 && y < -900); }
/** An ordinary tree: a forked trunk and several clumps of leaves. */
function tree(K, both, p, r, high, green) {
  const [s, light] = both, [x, y, z] = K.up3(p, -0.1), c = [x, y + high, z]; s.bar("dull #6d5a47", [x, y, z], [x, y + high * 0.6, z], 0.22);
  for (let k = 0; k < 5; k++) { const w = (k / 5) * 2 * PI + x, d = k ? r * 0.55 : 0, e = [x + cos(w) * d, y + high + (k ? (hash(k, x) - 0.6) * r * 0.5 : r * 0.35), z + sin(w) * d], q = r * (k ? 0.58 : 0.7); s.bar("dull #6d5a47", [x, y + high * 0.55, z], e, 0.11); s.skin(green, [[0.42, -0.72], [0.85, -0.45], [1, -0.05], [0.9, 0.35], [0.62, 0.68], [0.22, 0.86]].map(([a, h], j) => Array.from({ length: 11 }, (_, i) => { const v = (i / 11) * 2 * PI, b = 1 + 0.3 * (hash(i + k * 9 + x, j + z) - 0.5); return [e[0] + q * a * b * cos(v), e[1] + q * h * b, e[2] - q * a * b * sin(v)]; })), { base: true }); }
  light.skin(green, [[0.5, -0.5], [1, 0], [0.45, 0.75]].map(([a, h]) => K.round(r * a, c[1] + r * h, 5, x, z)), { base: true });
}
/** The slopes: low dry walls that hold beds of earth, trees and palms as thick as in the photos, and the iron fence on its stone wall along the avenue. */
function hill(K, both) {
  const [s] = both, { ground, up3, lerp, len } = K, STONE = ["stone #6f6154", "stone #7f6f60", "stone #615449", "stone #8b7a69"], GREEN = ["dull #46632f", "dull #3d5a2a", "dull #566d35", "dull #66733c", "dull #4c6631"];
  for (const line of [[[3124.4, -996], [3118, -995], [3112, -990], [3112.4, -983], [3123, -982]], [[3123, -1006], [3112, -1002], [3104, -999]], [[3137, -999], [3143.5, -996]], [[3136, -981], [3141.5, -976]], [[3120, -968], [3108, -966]]]) for (let i = 0; i + 1 < line.length; i++) { const n = max(1, near(len(line[i], line[i + 1]) / 1.3)); for (let k = 0; k < n; k++) { const [a, b] = [lerp(line[i], line[i + 1], k / n), lerp(line[i], line[i + 1], (k + 1) / n)]; s.bar(STONE[floor(hash(k, i + line[0][0]) * 4)], up3(a, 0.3), up3(b, 0.3), 0.5, 1.5 + 0.3 * hash(k, 7)); } }
  // The fence along the avenue's bend and the road south of the hill.
  const curb = [[3113, -930.5], [3104, -947], [3096, -963], [3089, -977], [3081, -993], [3073, -1009], [3064, -1024], [3062, -1040], [3066.5, -1055], [3072.5, -1072], [3083, -1090], [3096, -1104], [3110, -1114]];
  for (let i = 0; i + 1 < curb.length; i++) {
    const [a, b] = [curb[i], curb[i + 1]], l = len(a, b), n = near(l / 1.4), tall = i > 6 ? 2.1 : 0.9; for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n), m = STONE[floor(hash(k, i) * 4)]; both[0].bar(m, up3(p, tall / 2 - 0.3), up3(q, tall / 2 - 0.3), 0.42, tall + 0.6); }
    both[1].bar(STONE[1], up3(a, tall / 2 - 0.3), up3(b, tall / 2 - 0.3), 0.45, tall + 0.6); s.bar("concrete #a79a88", up3(a, tall + 0.05), up3(b, tall + 0.05), 0.5, 0.1);
    const c = near(l / 0.24); for (let k = 0; k < c; k++) { const p = lerp(a, b, k / c); s.bar(IRON, up3(p, tall), up3(p, tall + 1.5), 0.035); } const e = near(l / 3); for (let k = 0; k < e; k++) { const p = lerp(a, b, k / e), q = lerp(a, b, (k + 1) / e); s.bar(IRON, up3(p, tall), up3(p, tall + 1.7), 0.13); for (const h of [0.15, 1.35]) s.bar(IRON, up3(p, tall + h), up3(q, tall + h), 0.05); }
  }
  // Trees keep clear of the stairs, the walls and the hotel.
  const clear = ([x, y]) => { for (let i = 0; i + 1 < WAY.length; i++) { const [a, b] = [WAY[i], WAY[i + 1]], t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / len(a, b) ** 2)); if (len([x, y], lerp(a, b, t)) < 6) return false; } return !K.holds([x, y], [[3092, -1009], [3150, -1005], [3155, -1098], [3118, -1100], [3118, -1080], [3084, -1082]]) && !(x > 3141 && y > -1003) && K.holds([x, y], [[3114, -936], [3142, -936], [3142, -1006], [3120, -1100], [3108, -1108], [3096, -1100], [3085, -1086], [3076, -1070], [3069, -1054], [3066, -1040], [3069, -1026], [3078, -1008], [3088, -990], [3101, -964]]); }; let k = 0, put = 0; const spots = [], grown = mapTrees();
  while (put < 46 && k++ < 3000) { const p = [3062 + hash(k, 1) * 84, -1108 + hash(k, 2) * 174]; if (!clear(p) || spots.some((q) => len(p, q) < 4.3) || grown.some((q) => len(p, q) < 5)) continue; spots.push(p); put++; const z = hash(k, 3); if (z < 0.2) K.fanPalm(both[0], both[1], p, 3.5 + hash(k, 4) * 4); else if (z < 0.36) bush(K, both, up3(p, -0.05), 0.7 + hash(k, 4) * 0.7, "planting #5d7d3c"); else tree(K, both, p, 1.5 + hash(k, 4) * 1.3, 2.4 + hash(k, 5) * 1.8, GREEN[floor(hash(k, 6) * 5)]); }
}
