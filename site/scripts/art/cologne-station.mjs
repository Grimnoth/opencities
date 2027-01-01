// Cologne Central Station: the great platform hall of 1894, the roofs around it and the viaduct to the bridge, drawn by cologne.mjs.
// Points are [east, north] in meters from the middle of the hall, and y is above the platforms' ballast.
// The outlines of every roof come from OpenStreetMap, and the hall's length of 255 m and its span of 64 m are published. The heights are estimated from openly licensed photos.
import { ShapeUtils, Vector2 } from "three";
import { masonry } from "./masonry.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, floor, hypot, max, min, sin } = Math;
const GREEN = "paint #93a594", RIB = "metal #5a625e", SLAT = "paint #6b6a66", PALE = "paint #b3b4ae", PANE = "glass #8fa4a8", ROOF = "paint #9caaa3", TAN = "metal #ab9371", NET = "paint #c6c6bb", SHADE = "paint #8d918a", BALLAST = "stone #7b746a", WALL = "ashlar #a39783", CAP = "stone #b7ad9b", DARK = "paint #35332f";
/** The middle of the hall on the map, from which everything is drawn. */
export const HALL = [50.943406, 6.958257];
const MID = [-52.15, 23];
const from = (list) => list.map(([e, n]) => [e - MID[0], n - MID[1]]);
/** The hall runs from the northwest to the southeast. */
const AXIS = [141.5 / 255.4, -212.65 / 255.4], L = 127.7, W = 32, SPRING = 9, TOP = 24;
const A = (x, v) => [x * AXIS[0] - v * AXIS[1], x * AXIS[1] + v * AXIS[0]], back = ([e, n]) => [e * AXIS[0] + n * AXIS[1], -e * AXIS[1] + n * AXIS[0]];

const WEST = from([[-149.5, 112.1], [-153.4, 109.5], [-118.9, 56.8], [-126.4, 51.8], [-18.7, -111.5], [-15, -109.2], [-7.9, -100.6]]);
const EAST = from([[-96.2, 146.6], [45.2, -66], [59.3, -57.7], [46.2, -38.4], [28.6, -11.2], [0, 32], [-19.1, 60.3], [-82.3, 155.7]]);
const FIELD = from([[-7.9, -100.6], [5.9, -133], [10.8, -134.6], [40.1, -157.6], [56.5, -170.5], [78.6, -171.4], [105.7, -136.7], [108.1, -121.8], [97.8, -109.6], [86.8, -96.6], [77, -84], [67.5, -70.3], [59.3, -57.7], [45.2, -66]]);
const SMALL = [[ROOF, [[-19.1, 60.3], [7.8, 78.5], [26.9, 50.4], [0, 32]]], [ROOF, [[28.6, -11.2], [56.4, 6.9], [73.9, -20.6], [46.2, -38.4]]], [TAN, [[-35.1, 91.5], [-53.1, 118.6], [-73.3, 148.2], [-68.6, 151.8], [-58.2, 138.5], [-39.3, 111.6], [-23.8, 90], [-8.3, 67.6], [-16, 62.4]]], [TAN, [[56.4, -46.3], [49.8, -36.5], [57.3, -31.4], [85.2, -73.2], [93.5, -84.5], [102.1, -95.8], [122.1, -119.2], [138, -137.3], [135.5, -139.9], [116.8, -124.3], [102.7, -109.8], [92.6, -98], [79.8, -81.5]]], [TAN, [[3, 33.9], [10.5, 39], [39.1, -3.9], [31.5, -9.1]]]].map(([m, r]) => [m, from(r)]);
/** The viaduct between the hall and the bridge, without the stairs on its south side. */
const VIADUCT = from([[-7.9, -100.6], [5.9, -133], [10.8, -134.6], [40.1, -157.6], [56.5, -170.5], [62, -174.2], [114, -203.4], [133.9, -206.2], [152.6, -208.3], [152.7, -222.8], [168, -224], [197.2, -225.3], [231.9, -226.6], [266.5, -227.6], [266.5, -174.7], [237.9, -168.3], [219.2, -169], [205.9, -167.3], [193.1, -163.9], [177.2, -155.1], [170.1, -150.5], [150.4, -134], [140.5, -130.5], [130.6, -120.2], [114.4, -103.3], [99.8, -85.7], [91.4, -74.9], [77.9, -55.2], [68.6, -42.5], [59.5, -29.9], [46.2, -38.4], [45.2, -66]]);
/** The tracks fall a little on their way to the bridge. */
const track = ([e]) => 0.15 - max(0, e - 98) * (1.4 / 221);
const area = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0), left = (r) => (area(r) < 0 ? [...r].reverse() : r);
const inside = ([x, y], r) => { let odd = false; r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; }); return odd; };

/** `far` draws the version for people at a distance, without the frame inside and the bars of the windows. `free` says whether a post may stand at a spot, clear of the tracks. */
export function station(far = false, free = () => true) {
  const k = masonry(), { s } = k, P = ([e, n], y) => [e, y, -n];
  /** A flat piece over an outline, whose height may change from corner to corner. */
  const sheet = (m, ring, up, down = false) => { const r = left(ring), h = typeof up === "number" ? () => up : up; for (const t of ShapeUtils.triangulateShape(r.map(([x, y]) => new Vector2(x, y)), [])) { const c = t.map((i) => P(r[i], h(r[i]))); s.tri(m, ...(down ? c.reverse() : c)); } };
  const edge = (m, ring, low, high) => { const r = left(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length], h = (f, z) => (typeof f === "number" ? f : f(z)); s.quad(m, P(p, h(low, p)), P(q, h(low, q)), P(q, h(high, q)), P(p, h(high, p))); }); };
  const roof = (m, ring, y, thick = 0.5) => { sheet(m, ring, y); sheet(SHADE, ring, y - thick, true); edge(SHADE, ring, y - thick, y); };
  const arc = (t, r = 0) => { const a = PI * t; return [-(W + r) * cos(a), SPRING + (TOP - SPRING + r) * sin(a) ** 0.92]; };

  // The hall's roof: green metal at the sides and rows of raised windows along the top.
  const n = far ? 12 : 28, points = Array.from({ length: n + 1 }, (_, i) => arc(i / n));
  for (let i = 0; i < n; i++) { const [v, y] = points[i], [w, z] = points[i + 1]; s.quad(GREEN, P(A(L, v), y), P(A(L, w), z), P(A(-L, w), z), P(A(-L, v), y)); s.quad(SHADE, P(A(-L, v), y - 0.3), P(A(-L, w), z - 0.3), P(A(L, w), z - 0.3), P(A(L, v), y - 0.3)); }
  const over = (v) => { let i = 0; while (i < n - 1 && points[i + 1][0] < v) i++; const [a, b] = points[i], [c, d] = points[i + 1]; return mix(b, d, (v - a) / (c - a)); };
  const rows = far ? 31 : 62, from0 = -L + 11, step = (2 * L - 22) / rows, bands = far ? [-19, -10, -1.2] : [-19, -14.5, -10, -5.5, -1.2];
  for (const e of [-1, 1]) for (let i = 0; i < rows; i++) for (let j = 0; j + 1 < bands.length; j++) {
    const x0 = from0 + i * step, x1 = x0 + step * 0.45, x2 = x0 + step, [v0, v1] = [bands[j], bands[j + 1]].map((v) => v * e), h0 = over(v0) + 0.25, h1 = over(v1) + 0.25, up = 0.75, flip = (q) => (e < 0 ? q : q.reverse());
    // Each window is a low sawtooth across the roof, with glass on one side and metal on the other.
    s.quad(PALE, ...flip([P(A(x0, v0), h0), P(A(x0, v1), h1), P(A(x1, v1), h1 + up), P(A(x1, v0), h0 + up)])); s.quad(SLAT, ...flip([P(A(x1, v0), h0 + up), P(A(x1, v1), h1 + up), P(A(x2, v1), h1), P(A(x2, v0), h0)]));
  }
  for (const v of [-19.6, 0, 19.6]) { const h = over(v) + (v ? 0.35 : 0.8); s.bar(SLAT, P(A(-L + 9, v), h), P(A(L - 9, v), h), v ? 0.9 : 2, 0.8); }
  // The upright sides stand on the platforms.
  for (const e of [-1, 1]) { const side = [A(-L, e * W), A(L, e * W)]; if (e > 0) side.reverse(); s.quad(PANE, P(side[0], 5.6), P(side[1], 5.6), P(side[1], SPRING), P(side[0], SPRING)); s.bar(RIB, P(side[0], SPRING), P(side[1], SPRING), 0.7, 0.6); s.bar(RIB, P(side[0], 5.6), P(side[1], 5.6), 0.5, 0.5); }
  // A wall of glass closes each end above the trains.
  for (const e of [-1, 1]) {
    const x = e * (L - 0.6), low = 7, face = [[-W, low], ...points, [W, low]].map(([v, y]) => P(A(x, v), y)), mid = P(A(x, 0), low);
    face.slice(0, -1).forEach((p, i) => s.tri(PANE, ...(e > 0 ? [mid, face[i + 1], p] : [mid, p, face[i + 1]]))); s.bar(RIB, P(A(x, -W), low), P(A(x, W), low), 1, 1.2);
    points.slice(0, -1).forEach(([v, y], i) => { const [w, z] = points[i + 1]; s.bar(GREEN, P(A(e * L, v), y - 0.5), P(A(e * L, w), z - 0.5), 0.8, 1.3); });
    for (let v = -28; v <= 28; v += far ? 14 : 4) s.bar(RIB, P(A(x + e * 0.15, v), low), P(A(x + e * 0.15, v), over(v)), v % 14 ? 0.14 : 0.4);
    if (!far) for (let y = low + 2.4; y < TOP - 1; y += 2.4) { const a = y <= SPRING ? W : W * Math.sqrt(max(0, 1 - ((y - SPRING) / (TOP - SPRING)) ** 2.17)); s.bar(RIB, P(A(x + e * 0.15, -a), y), P(A(x + e * 0.15, a), y), 0.12); }
  }
  // Thirty iron arches hold the roof, two and two close together.
  if (!far) for (let i = 0; i < 15; i++) for (const d of [-1.4, 1.4]) {
    const x = mix(-L + 6, L - 6, i / 14) + d; for (const lower of [0.7, 2.1]) { let last; for (let j = 0; j <= 14; j++) { const [v, y] = arc(j / 14, -lower), p = P(A(x, v), y); if (last) s.bar(RIB, last, p, 0.34, 0.28); last = p; } }
    for (const e of [-1, 1]) s.bar(RIB, P(A(x, e * (W - 1.4)), 0), P(A(x, e * (W - 1.2)), SPRING + 1), 0.55, 0.8);
  }

  // The floor and the lower roofs on both sides. The map lays the tracks and the platforms on it (cologne-rails.mjs).
  const slab = [A(-L - 1, -48), A(L + 2, -48), A(L + 2, 66), A(-L - 1, 66)];
  sheet(BALLAST, slab, 0.12); edge(WALL, slab, -7, 0.02); edge(CAP, slab, -0.4, 0.12);
  roof(ROOF, WEST, 7.2); roof(ROOF, EAST, 7.2); for (const [m, r] of SMALL) roof(m, r, m === TAN ? 5 : 8.2);
  if (!far) for (const [m, r] of SMALL.slice(2)) { const c = r.map(back), xs = c.map(([x]) => x); for (let x = min(...xs) + 4; x < max(...xs) - 3; x += 12) { const hit = Array.from({ length: 80 }, (_, i) => A(x, -20 + i * 1.5)).filter((p) => inside(p, r)); if (hit.length) { const p = hit[hit.length >> 1]; if (free(p)) s.bar(RIB, P(p, track(p)), P(p, 5), 0.35); } } }
  // Between the hall and the tracks to the bridge stands a field of low glass pyramids on steel trees.
  const cell = 15.2, x0 = L + 0.5;
  for (let i = 0; i < 7; i++) for (let j = -5; j <= 5; j++) {
    const x = x0 + i * cell, v = (j - 0.5) * cell + 3, q = [[x, v], [x + cell, v], [x + cell, v + cell], [x, v + cell]]; if (!inside(A(x + cell / 2, v + cell / 2), FIELD)) continue;
    const top = P(A(x + cell / 2, v + cell / 2), 10.6), r = q.map(([a, b]) => P(A(a, b), 7)); r.forEach((p, m) => { s.tri(m % 2 ? NET : PALE, p, r[(m + 1) % 4], top); s.tri(SHADE, r[(m + 1) % 4], p, top); if (!far) s.bar(RIB, p, top, 0.22); });
    // A post stands under a corner, or as close to it as the tracks allow.
    if (!far) { const spot = [0, 1.5, -1.5, 3, -3, 4.5, -4.5].map((o) => A(x, v + o)).find(free); if (spot) s.bar(RIB, P(spot, track(spot)), P(spot, 7.1), 0.4); }
      }


  // The viaduct: stone walls with arches, and the tracks that draw together on the way to the bridge.
  sheet(BALLAST, VIADUCT, track); edge(WALL, VIADUCT, -13, (p) => track(p) - 0.1); edge(CAP, VIADUCT, (p) => track(p) - 0.5, (p) => track(p) + 0.9);
  const ring = left(VIADUCT); ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], long = hypot(q[0] - p[0], q[1] - p[1]), count = floor(long / 7), out = [(q[1] - p[1]) / long * 0.12, -(q[0] - p[0]) / long * 0.12]; if (!count || long > 60) return;
    for (let j = 0; j < count; j++) { const at = (t) => [mix(p[0], q[0], t) + out[0], mix(p[1], q[1], t) + out[1]], a = (j + 0.18) / count, b = (j + 0.82) / count, up = track(p) - 1.6, bow = far ? 2 : 6, r = Array.from({ length: bow + 1 }, (_, m) => { const f = PI * (1 - m / bow); return P(at(mix(a, b, (1 + cos(f)) / 2)), up - 2.4 + 2.4 * sin(f)); }); s.quad(DARK, P(at(a), -13), P(at(b), -13), r[bow], r[0]); const mid = P(at((a + b) / 2), up - 2.4); r.slice(0, -1).forEach((g, m) => s.tri(DARK, mid, r[m + 1], g)); }
  });
  return k;
}
