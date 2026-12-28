// Draws four landmarks of Milan.
//   node site/scripts/art/milan.mjs duomo .cache/milan/duomo.glb     (or galleria, castello, sansiro)
// milan.json holds the volumes of the Duomo and the Castello from the Lombardy region's survey (CC BY 4.0), each as its height and its rings, and San Siro's outline from OpenStreetMap. All are in meters east and north of the spots below.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { along, glb, mix, shape } from "./tools.mjs";

const SPOTS = { duomo: "45.4642, 9.1917", galleria: "45.4656, 9.19", castello: "45.4705, 9.1795", sansiro: "45.4781, 9.124" };
const { PI, cos, sin, abs, max, min, hypot, round, asin } = Math, MAP = JSON.parse(readFileSync(new URL("milan.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv, s = shape(), at = (e, n, y) => [e, y, -n];
const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]), middle = (p) => p.reduce(([a, b], [x, y]) => [a + x / p.length, b + y / p.length], [0, 0]);
const lid = (m, out, holes, y) => { const v = (p) => p.map(([a, b]) => new Vector2(a, b)), o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) { const p = f.map((i) => all[i]); s.tri(m, ...(area(p) < 0 ? p.reverse() : p).map(([a, b]) => at(a, b, y))); } };
const walls = (m, line, y0, y1) => { for (const [p, q] of pairs(line)) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); };
const prism = (m, out, y0, y1, { holes = [], roof = m } = {}) => { walls(m, ccw(out), y0, y1); for (const h of holes) walls(m, [...ccw(h)].reverse(), y0, y1); lid(roof, out, holes, y1); };
/** Stacked rings around one spot, from [height, radius] pairs. */
const turned = (m, e, n, list, sides = 8, turn = PI / sides) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn, q = max(r, 0.03); return at(e + q * cos(a), n + q * sin(a), y); })), { base: false });
/** A wall seen from outside: from its left foot, how far to the right, up and out. Inside corners of a counterclockwise ring lie on its left. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y) }; };
/** A pointed or round opening on a wall, with bars of stone in front of the glass. */
const opening = (f, x, w, y0, y1, m, { bars = 0, stone, round: soft = false, z = 0.1, frame = 0 } = {}) => {
  const h = w / 2, spring = y1 - h * (soft ? 1 : 1.5), n = 6, top = Array.from({ length: n + 1 }, (_, i) => { const t = -1 + (2 * i) / n; return [x + t * h, soft ? spring + h * Math.sqrt(1 - t * t) : spring + (y1 - spring) * (1 - abs(t) ** 1.7)]; });
  s.quad(m, f.p(x - h, y0, z), f.p(x + h, y0, z), f.p(x + h, spring, z), f.p(x - h, spring, z));
  for (let i = 0; i < n; i++) if (top[i][1] > spring || top[i + 1][1] > spring) s.tri(m, f.p(x, spring, z), f.p(...top[i + 1], z), f.p(...top[i], z));
  for (let i = 1; i <= bars; i++) { const t = -h + (w * i) / (bars + 1); s.bar(stone, f.p(x + t, y0, z + 0.05), f.p(x + t, along(top.map(([a, b]) => [a, b]), x + t), z + 0.05), 0.22, 0.2); }
  if (frame) { s.bar(stone, f.p(x - h, y0, z), f.p(x - h, spring, z), frame, 0.5); s.bar(stone, f.p(x + h, y0, z), f.p(x + h, spring, z), frame, 0.5); for (let i = 0; i < n; i++) s.bar(stone, f.p(...top[i], z), f.p(...top[i + 1], z), frame, 0.5); }
};

const draw = {
  // The volumes and their heights are the survey's. The points, the arches, the windows and the lace along the roofs are drawn on top.
  duomo() {
    const STONE = "ashlar #d8cec1", PALE = "stone #e4dcd1", ROOF = "stone #cfc7bb", GLASS = "glass #4d5562", DOOR = "metal #54493c", GOLD = "gold #d8a83a", MID = -2.3;
    const spike = (e, n, y0, y1, r) => { const h = y1 - y0; turned(PALE, e, n, [[y0, r], [y0 + h * 0.4, r * 0.86], [y0 + h * 0.43, r * 1.2], [y0 + h * 0.48, r * 0.62], [y1 - h * 0.13, r * 0.2], [y1 - h * 0.115, r * 0.42], [y1 - h * 0.09, r * 0.18], [y1, 0.05]], 4); };
    for (const [y, out, ...holes] of MAP.duomo) {
      if (y > 90) continue;
      prism(STONE, out, 0, y, { holes, roof: ROOF });
      // The small towers of the survey are the buttresses, and each one carries a point with a statue.
      const xs = out.map((p) => p[0]), ns = out.map((p) => p[1]), wide = min(max(...xs) - min(...xs), max(...ns) - min(...ns));
      if (abs(area(out)) < 22 && wide < 5 && y < 50) { const [e, n] = middle(out); if (e > -78) spike(e, n, y, y + (y > 38 ? 15 : 14), 0.8); }
    }
    // A row of small stone gables runs along every roof.
    const lace = (a, b, y, high = 1.7) => { const f = face(a, b), n = round(f.l / 1.7), w = f.l / n; for (let i = 0; i < n; i++) for (const k of [0, 1]) { const q = [f.p(i * w + 0.1, y), f.p((i + 1) * w - 0.1, y), f.p((i + 0.5) * w, y + high)]; s.tri(PALE, ...(k ? q.reverse() : q)); } };
    const N = [-71.3, -61.8, -52, -42.5, -32.8, -23.2, -13.7], ends = [-81, ...N, -5];
    lace([-6, 28.5], [-81, 28.9], 25.6); lace([-81, -32.7], [-7, -33.1], 25.2); lace([-5, 17.3], [-81, 17.9], 32.7); lace([-81, -21.6], [-5, -22.4], 32.4); lace([2.5, 7.9], [-82, 8.6], 46.8, 2); lace([-82, -12.2], [2.4, -12.9], 46.8, 2);
    lace([25.4, 16], [25.6, 38], 46.9, 2); lace([4.6, 38], [4.7, 10], 46.9, 2); lace([26, 38.2], [4.6, 38.3], 46.9, 2); lace([25.2, -43], [24.9, -15], 47.1, 2); lace([4.4, -15], [3.6, -43], 47.1, 2); lace([3.6, -43.6], [25.2, -43.8], 47.1, 2);
    const apse = [[33.8, -13.1], [51.6, -13.2], [58.1, -7.1], [58.1, 1.1], [51.6, 7.4], [33.8, 7.5]], ring = [[57.2, -23], [68, -12.8], [68.7, -10.6], [68.9, 4.6], [68.2, 6.8], [57.5, 17.3]];
    for (let i = 0; i < 5; i++) { lace(apse[i], apse[i + 1], 47.1, 2); lace(ring[i], ring[i + 1], 35.3); }
    // The roofs of marble slabs rise a little to the middle.
    const ridge = (a, b, half, y, rise) => { const f = face(a, b); for (const k of [-1, 1]) { const q = [f.p(0, y, k * half), f.p(f.l, y, k * half), f.p(f.l, y + rise, 0), f.p(0, y + rise, 0)]; s.quad(ROOF, ...(k < 0 ? [...q].reverse() : q)); } };
    ridge([-82, MID], [4, MID], 8.6, 46.9, 3.2); ridge([26, MID], [54, MID], 8.6, 47.1, 3.2); ridge([15, 9], [15, 37.6], 8.6, 46.9, 3.2); ridge([14.4, -43], [14.6, -14], 8.6, 47.1, 3.2);
    for (const [a, b, c] of [[[4.7, 38.4], [25.6, 38.3], 1], [[25.2, -43.8], [3.6, -43.7], 1]]) { const f = face(b, a), m = f.l / 2 * c; s.tri(STONE, f.p(m - 8.6, 46.9), f.p(m + 8.6, 46.9), f.p(m, 50.1)); }
    // Between the buttresses stand the windows of the aisles. Arches lean from the buttresses to the nave.
    const north = face([-5, 28.5], [-81, 28.85]), south = face([-81, -32.75], [-5, -33.1]), high = face([4, 7.9], [-82, 8.5]), low = face([-82, -12.2], [4, -12.9]), midN = face([-5, 17.2], [-81, 17.9]), midS = face([-81, -21.7], [-5, -22.3]);
    for (let i = 0; i < 8; i++) { const u = (ends[i] + ends[i + 1]) / 2, w = { bars: 2, stone: PALE, frame: 0.35 }; opening(north, -5 - u, 4.2, 4.5, 21.5, GLASS, w); opening(south, u + 81, 4.2, 4.5, 21.5, GLASS, w); opening(midN, -5 - u, 2.6, 27, 31.3, GLASS); opening(midS, u + 81, 2.6, 27, 31.3, GLASS); opening(high, 4 - u, 3, 36, 44, GLASS, { bars: 1, stone: PALE }); opening(low, u + 82, 3, 36, 44, GLASS, { bars: 1, stone: PALE }); }
    for (const u of N) for (const [a, b, c] of [[29.6, 17.4, 8.2], [-33.9, -21.9, -12.5]]) {
      const k = Math.sign(a); s.box(STONE, u, -a - k * 0.4, 1.8, 2.6, 0, 25.4); s.bar(PALE, at(u, a, 29.5), at(u, b, 36.5), 0.7, 0.9); s.bar(PALE, at(u, b, 36.5), at(u, c, 45.5), 0.7, 0.9);
      for (const t of [0.25, 0.5, 0.75]) { turned(PALE, u, mix(a, b, t), [[mix(29.5, 36.5, t), 0.35], [mix(29.5, 36.5, t) + 2.2, 0.04]], 4); turned(PALE, u, mix(b, c, t), [[mix(36.5, 45.5, t), 0.35], [mix(36.5, 45.5, t) + 2.2, 0.04]], 4); }
      spike(u, b, 32.4, 50, 0.9); spike(u, c, 46.5, 60, 0.95);
    }
    for (const n of [6.4, -11]) for (const e of [33, 44, 55]) spike(e, n, 47, 60, 0.95);
    for (const [e, n] of [[61.8, 3], [61.8, -7.3]]) spike(e, n, 35.3, 60, 1.1);
    for (const [e, n] of [[5, 38], [15, 38.4], [25.2, 38], [25.2, 27], [4.8, 27], [25.2, 18], [4.8, 18], [4, -43.3], [14.4, -43.6], [25, -43.4], [24.8, -33], [4.2, -33], [24.8, -23], [4.2, -23]]) spike(e, n, 46.8, 60, 0.95);
    // The three great windows around the choir.
    for (const i of [0, 2, 4]) { const f = face(ring[i], ring[i + 1]); opening(f, f.l / 2, 9.4, 8, 31.5, GLASS, { bars: 7, stone: PALE, frame: 0.6 }); }
    for (const p of ring) spike(...p, 35.2, 51, 1);
    for (let i = 0; i < 5; i++) { const f = face(apse[i], apse[i + 1]); for (const t of f.l > 12 ? [0.25, 0.55, 0.85] : [0.5]) opening(f, f.l * t, 3.2, 37.5, 45, GLASS, { bars: 1, stone: PALE }); }
    for (const [a, b] of [[[25.6, 38.4], [4.7, 38.5]], [[3.6, -43.8], [25.2, -43.9]]]) { const f = face(a, b); for (const t of [0.22, 0.78]) opening(f, f.l * t, 3, 31, 43.5, GLASS, { bars: 1, stone: PALE }); opening(f, f.l / 2, 4, 31, 45, GLASS, { bars: 2, stone: PALE }); }
    for (const [a, b, y] of [[[53.4, 26.45], [46.6, 26.55], 21], [[45.9, -32.25], [52.9, -32.15], 21], [[36.45, 28], [36.55, 35.2], 28], [[35.75, -40.5], [35.85, -33.5], 28], [[20.9, 41], [9.6, 41], 24], [[9.2, -46.6], [20, -46.6], 24]]) opening(face(a, b), hypot(b[0] - a[0], b[1] - a[1]) / 2, 3.2, 6, y, GLASS, { bars: 1, stone: PALE, frame: 0.3, z: abs(a[1]) > 40 ? 1.9 : 0.1 });
    // The front, where a pointed wall rises in steps between six buttresses.
    const W = -84.4, f = face([W, 31], [W, -35]), v = (n) => 31 - n, top = (n) => along([[-35, 22.5], [-29, 27], [-21.8, 33], [-21.6, 36], [-12.6, 43], [-12.2, 45], [MID, 53.5], [7.6, 45], [8, 43], [17, 36], [17.2, 33], [24.6, 27], [31, 22.5]], n), cuts = [-35, -29, -21.8, -21.6, -12.6, -12.2, MID, 7.6, 8, 17, 17.2, 24.6, 31];
    for (let i = 0; i + 1 < cuts.length; i++) { const [a, b] = [cuts[i], cuts[i + 1]], q = [f.p(v(b), 0), f.p(v(a), 0), f.p(v(a), top(a)), f.p(v(b), top(b))]; s.quad(PALE, ...q); s.quad(PALE, ...q.map(([x, y, z]) => [x + 1.9, y, z]).reverse()); s.quad(PALE, q[2], q[2].map((c, j) => c + (j ? 0 : 1.9)), q[3].map((c, j) => c + (j ? 0 : 1.9)), q[3]); }
    for (let n = -34.4; n < 31; n += 1.55) for (const k of [0, 1]) { const q = [f.p(v(n) - 1.4, top(n + 1.4) - 0.2, 0.2), f.p(v(n), top(n) - 0.2, 0.2), f.p(v(n) - 0.7, max(top(n), top(n + 1.4)) + 2.4, 0.2)]; s.tri(PALE, ...(k ? q.reverse() : q)); }
    for (const [n, w, y0, y1, r] of [[-10.6, 4.4, 49.5, 62, 1], [6, 4.4, 49.5, 62, 1], [-21.6, 2.6, 39.3, 51, 1], [17.2, 2.6, 39.3, 51, 1], [-32, 4.4, 29.7, 42, 0.9], [27.6, 4.4, 29.7, 42, 0.9]]) {
      s.box(PALE, W - 0.6, -n, 3, w, 0, 9); s.box(PALE, W - 0.3, -n, 2.5, w * 0.94, 9, 24); s.box(PALE, W, -n, 2, w * 0.88, 24, y0);
      for (const d of w > 3 ? [-1.15, 1.15] : [0]) { spike(W, n + d, y0, y1, r); for (const y of [9, 24]) spike(W - 1.3, n + d, y - 0.4, y + 5, 0.4); s.bar(STONE, at(W - 1.15, n + d + 0.55, 9.5), at(W - 1.15, n + d + 0.55, y0 - 1), 0.3); s.bar(STONE, at(W - 1.15, n + d - 0.55, 9.5), at(W - 1.15, n + d - 0.55, y0 - 1), 0.3); }
    }
    const pediment = (n, w, y, rise) => { for (const k of [-1, 1]) s.bar(PALE, f.p(v(n) + (k * w) / 2, y, 0.45), f.p(v(n), y + rise, 0.45), 0.55, 0.9); s.bar(PALE, f.p(v(n) - w / 2, y, 0.45), f.p(v(n) + w / 2, y, 0.45), 0.5, 0.9); };
    const box = (n, w, y0, y1, m) => { s.quad(m, f.p(v(n) - w / 2, y0, 0.1), f.p(v(n) + w / 2, y0, 0.1), f.p(v(n) + w / 2, y1, 0.1), f.p(v(n) - w / 2, y1, 0.1)); for (const k of [-1, 1]) s.bar(PALE, f.p(v(n) + k * (w / 2 + 0.3), y0, 0.25), f.p(v(n) + k * (w / 2 + 0.3), y1, 0.25), 0.6, 0.5); };
    box(MID, 5, 0.6, 9.6, DOOR); pediment(MID, 8, 10.4, 2.6); box(MID, 3.6, 16, 22, GLASS); pediment(MID, 6, 22.6, 1.8); opening(f, v(MID), 6, 27.5, 42, GLASS, { bars: 5, stone: STONE, frame: 0.6 });
    for (const n of [-16.4, 11.9]) { box(n, 3.6, 0.6, 7.4, DOOR); pediment(n, 5.8, 8, 2); box(n, 2.8, 13, 17.5, GLASS); pediment(n, 4.6, 18, 1.5); opening(f, v(n), 3.6, 23, 33, GLASS, { bars: 2, stone: STONE, frame: 0.45 }); }
    for (const n of [-26.8, 22.3]) { box(n, 3.3, 0.6, 6.8, DOOR); pediment(n, 5.4, 7.4, 1.8); box(n, 2.8, 13, 17.5, GLASS); pediment(n, 4.6, 18, 1.5); }
    // The lantern over the crossing, four stair towers beside it, and the great spire under the golden Madonnina.
    const C = [15, -2.6], O = (r, i, k = 0.5) => { const a = ((i + k) / 8) * 2 * PI; return [C[0] + r * cos(a), C[1] + r * sin(a)]; };
    for (let i = 0; i < 8; i++) { const g = face(O(10.9, i), O(10.9, i + 1)); opening(g, g.l / 2, 3.4, 53.5, 63.2, GLASS, { bars: 2, stone: PALE, frame: 0.4 }); lace(O(10.7, i), O(10.7, i + 1), 65.8, 2.4); spike(...O(11.2, i), 63, 75, 0.85); const y = (r) => along([[1.6, 82], [2.4, 76], [4.5, 71], [10.4, 67]], r); for (const [a, b] of [[10.4, 4.5], [4.5, 2.4], [2.4, 1.6]]) s.bar(PALE, at(...O(a, i), y(a)), at(...O(b, i), y(b)), 0.55, 0.8); turned(PALE, ...O(4.6, i), [[70, 0.4], [76, 0.05]], 4); }
    turned(ROOF, ...C, [[65.8, 10], [68.5, 4.2]], 8); turned(PALE, ...C, [[68.4, 2], [80, 1.7], [80.4, 2.7], [81.6, 2.7], [81.7, 1.5], [90, 1.25], [90.3, 2], [91.2, 2], [91.3, 1.1], [97, 0.75], [101.5, 0.35], [102, 0.7], [103, 0.7], [104.3, 0.4]], 8);
    for (let i = 0; i < 8; i++) { spike(...O(2.6, i), 81.5, 87, 0.3); spike(...O(1.9, i), 91, 95.5, 0.24); }
    for (const [e, n] of [[24.2, 5.6], [5.8, 5.6], [5.8, -10.8], [24.2, -10.8]]) { turned(PALE, e, n, [[51, 1.7], [66, 1.6], [66.4, 2], [67.2, 2], [67.3, 1.4], [72, 1.2], [72.3, 1.6], [73, 1], [79.5, 0.15], [80, 0.05]], 8); for (let i = 0; i < 4; i++) spike(e + 1.7 * cos((i + 0.5) * PI / 2), n + 1.7 * sin((i + 0.5) * PI / 2), 66.8, 71, 0.25); }
    turned(GOLD, ...C, [[104.3, 0.5], [104.6, 0.75], [105.8, 0.6], [106.8, 0.5], [107.4, 0.32], [107.7, 0.22], [108.1, 0.26], [108.5, 0.06]], 8); s.bar(GOLD, at(C[0], C[1] - 1, 107.7), at(C[0], C[1] + 1, 107.7), 0.18); s.bar(GOLD, at(C[0] - 0.5, C[1] + 0.9, 105.6), at(C[0] - 0.5, C[1] + 0.9, 108.5), 0.1);
  },

  // Four glass vaults meet under a dome, between fronts that people walk past. The big arch faces the square.
  galleria() {
    const STONE = "stone #d9c9ad", TRIM = "stone #e6dac3", DARK = "glass #3c4348", SHOP = "paint #2a2725", GOLD = "gold #c9a14a", IRON = "metal #59636a", GLASS = "glass #a9bcc0", FLOOR = "stone #cdbfa9", LAMP = "lamp #ffdf9e", M = [0.7, 1.1], HALF = 7.1, R = 18.4, SPRING = 24.5, CROWN = 31.6;
    // Along an arm, across it and up, for the arm that points in a direction.
    const arms = [[[0, -1], 84.6], [[0, 1], 90.5], [[-1, 0], 52.5], [[1, 0], 52]], place = ([a, b]) => (t, q, y) => at(M[0] + a * t - b * q, M[1] + b * t + a * q, y), both = (m, ...p) => { s.quad(m, ...p); s.quad(m, ...[...p].reverse()); }, vault = (a) => [HALF * cos(a), SPRING + (CROWN - SPRING) * sin(a)];
    /** The same front lines all the walks: shops, a low floor, two tall floors, and a deep cornice. */
    const front = (p, l) => {
      const n = max(1, round(l / 4.1)), w = l / n, q = (m, x0, x1, y0, y1, z) => s.quad(m, p(x0, y0, z), p(x1, y0, z), p(x1, y1, z), p(x0, y1, z)), band = (y0, y1, z) => { q(TRIM, 0, l, y0, y1, z); s.quad(TRIM, p(0, y1, z), p(l, y1, z), p(l, y1, 0), p(0, y1, 0)); s.quad(TRIM, p(0, y0, 0), p(l, y0, 0), p(l, y0, z), p(0, y0, z)); }, f = { p };
      q(STONE, 0, l, 0, 27, 0.05); band(6.3, 6.9, 0.45); band(9.6, 10.3, 0.7); band(16.4, 16.9, 0.45); band(22.6, 24.3, 0.9);
      for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; q(SHOP, x - w * 0.36, x + w * 0.36, 0.1, 5.9, 0.12); q(LAMP, x - w * 0.33, x + w * 0.33, 0.5, 4.3, 0.15); q(GOLD, x - w * 0.27, x + w * 0.27, 4.8, 5.3, 0.17); opening(f, x, w * 0.5, 7.2, 9.3, DARK, { round: true }); opening(f, x, w * 0.44, 11, 15.6, DARK, { round: true, stone: TRIM, frame: 0.3 }); q(DARK, x - w * 0.2, x + w * 0.2, 17.8, 21.4, 0.12); s.bar(GOLD, p(x - w * 0.32, 11.1, 0.75), p(x + w * 0.32, 11.1, 0.75), 0.12, 0.9); }
      for (let i = 0; i <= n; i++) { const x = min(l - 0.3, max(0.3, i * w)); s.bar(TRIM, p(x, 0, 0.2), p(x, 22.6, 0.2), 0.6, 0.6); }
    };
    for (const [d, end] of arms) {
      const p = place(d), l = end - R + 1.3, from = R - 1.3;
      front((x, y, z) => p(from + x, HALF - z, y), l); front((x, y, z) => p(end - x, z - HALF, y), l);
      s.quad(FLOOR, p(from, -HALF, 0.05), p(end, -HALF, 0.05), p(end, HALF, 0.05), p(from, HALF, 0.05));
      for (const k of [-1, 1]) s.quad("stone #8f6f5e", p(from, k * 5.2 - 0.25, 0.07), p(end, k * 5.2 - 0.25, 0.07), p(end, k * 5.2 + 0.25, 0.07), p(from, k * 5.2 + 0.25, 0.07));
      const n = round(l / 3.6), K = 10; for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { const [q0, y0] = vault((k / K) * PI), [q1, y1] = vault(((k + 1) / K) * PI), a = mix(from, end, i / n), b = mix(from, end, (i + 1) / n); both(GLASS, p(a, q0, y0), p(b, q0, y0), p(b, q1, y1), p(a, q1, y1)); }
      for (let i = 0; i <= n; i++) for (let k = 0; k < K; k++) { const [q0, y0] = vault((k / K) * PI), [q1, y1] = vault(((k + 1) / K) * PI), a = mix(from, end, i / n); s.bar(IRON, p(a, q0, y0 + 0.05), p(a, q1, y1 + 0.05), 0.22, 0.4); }
      for (let k = 1; k < K; k++) { const [q, y] = vault((k / K) * PI); s.bar(IRON, p(from, q, y + 0.05), p(end, q, y + 0.05), 0.12, 0.2); }
      s.bar(IRON, p(from, 0, CROWN + 0.5), p(end, 0, CROWN + 0.5), 1.4, 0.7);
      // Where an arm opens into the middle, an arch carries the dome.
      for (let k = 0; k < K; k++) { const [q0, y0] = vault((k / K) * PI), [q1, y1] = vault(((k + 1) / K) * PI); both(TRIM, p(from, q0, y0), p(from, q1, y1), p(from, q1, 33), p(from, q0, 33)); }
    }
    // The middle: four fronts between the arms, a floor of mosaics, and the dome.
    const O = (a, r, y) => at(M[0] + r * cos(a), M[1] + r * sin(a), y), step = asin(HALF / R);
    for (let i = 0; i < 4; i++) { const a0 = (i * PI) / 2 + step, a1 = ((i + 1) * PI) / 2 - step, n = 3; for (let k = 0; k < n; k++) { const a = mix(a0, a1, k / n), b = mix(a0, a1, (k + 1) / n), A = [M[0] + R * cos(b), M[1] + R * sin(b)], B = [M[0] + R * cos(a), M[1] + R * sin(a)], g = face(A, B); front((x, y, z) => g.p(x, y, z), g.l); both(TRIM, O(a, R, 27), O(b, R, 27), O(b, R, 33), O(a, R, 33)); s.bar(LAMP, O(a, R - 1.1, 24.6), O(b, R - 1.1, 24.6), 0.25); } }
    const disc = (m, r, y, n = 32) => { for (let i = 0; i < n; i++) s.tri(m, O(0, 0, y), O((i / n) * 2 * PI, r, y), O(((i + 1) / n) * 2 * PI, r, y)); }; disc(FLOOR, R, 0.05); disc("stone #8f6f5e", 9.6, 0.07); disc("stone #e2d6c2", 9, 0.09); disc("paint #3d5f8d", 4.6, 0.11, 24); disc("paint #b23a34", 3.6, 0.13, 24); disc("paint #ece5d8", 1.2, 0.15, 12);
    const N = 32, DOME = [[33, 18.8], [34.6, 18.6], [37.5, 17.4], [40.3, 15], [42.6, 11.7], [44.3, 7.7], [45.1, 3.4]]; turned(TRIM, ...M, [[31.5, 19.2], [33.1, 19.2]], N);
    for (let j = 0; j + 1 < DOME.length; j++) for (let i = 0; i < N; i++) { const [y0, r0] = DOME[j], [y1, r1] = DOME[j + 1], a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI; both(GLASS, O(a, r0, y0), O(b, r0, y0), O(b, r1, y1), O(a, r1, y1)); if (i % 2 === 0) s.bar(IRON, O(a, r0 + 0.05, y0), O(a, r1 + 0.05, y1), 0.24, 0.45); s.bar(IRON, O(a, r1 + 0.03, y1), O(b, r1 + 0.03, y1), 0.14, 0.24); }
    turned(IRON, ...M, [[45, 3.6], [45.6, 3.6], [45.7, 3], [46.4, 2.8], [47, 0.3]], 16);
    // The gates at the ends. `out` is the wall's distance from the middle, `deep` its depth.
    const gate = (d, out, deep, half, high, arch) => {
      const p = place(d), K = 12, bow = (k) => { const a = (k / K) * PI; return [arch.half * cos(a), arch.spring + arch.half * sin(a)]; };
      for (const [t, turn] of [[out, 1], [out - deep, 0]]) { const q = (m, x0, x1, y0, y1, z = 0) => { const c = [p(t + (turn ? z : -z), x0, y0), p(t + (turn ? z : -z), x1, y0), p(t + (turn ? z : -z), x1, y1), p(t + (turn ? z : -z), x0, y1)]; s.quad(m, ...(turn ? c : c.reverse())); };
        q(STONE, -half, -arch.half, 0, high); q(STONE, arch.half, half, 0, high); for (let k = 0; k < K; k++) { const [x1, y1] = bow(k), [x0, y0] = bow(k + 1), c = [p(t, x0, y0), p(t, x1, y1), p(t, x1, high), p(t, x0, high)]; s.quad(STONE, ...(turn ? c : c.reverse())); }
        if (turn) { const f = { p: (x, y, z = 0) => p(t + z, x, y) }; for (let k = 0; k < K; k++) s.bar(TRIM, f.p(...bow(k), 0.1), f.p(...bow(k + 1), 0.1), 0.9, 0.5);
          for (const k of [-1, 1]) { const mid = (k * (half + arch.half)) / 2, w = half - arch.half; if (w > 4) { opening(f, mid, w * 0.55, 0.3, 9, SHOP, { round: true, stone: TRIM, frame: 0.4 }); for (const j of [-1, 1]) { opening(f, mid + j * w * 0.17, w * 0.24, 14, 19.2, DARK, { round: true, stone: TRIM, frame: 0.25 }); opening(f, mid + j * w * 0.17, w * 0.24, high - 12, high - 7.6, DARK, { round: true, stone: TRIM, frame: 0.25 }); }
              for (const x of [half - 0.6, arch.half + 0.7]) for (const [y0, y1] of [[0, 11], [12.6, high - 5.6]]) { const [a, , c] = [f.p(k * x, 0, 0.75)[0], 0, f.p(k * x, 0, 0.75)[2]]; turned("stone #cbb497", a, -c, [[y0, 0.75], [y0 + 0.9, 0.75], [y0 + 1, 0.55], [y1 - 1, 0.48], [y1, 0.78]], 10); } } }
          for (const [y0, y1, z] of [[11, 12.4, 1.5], [high - 5.6, high - 3.6, 1.6], [high - 0.7, high, 0.8]]) for (const [x0, x1] of y0 < arch.spring + arch.half ? [[-half, -arch.half], [arch.half, half]] : [[-half, half]]) { q(TRIM, x0, x1, y0, y1, z); s.quad(TRIM, f.p(x0, y1, z), f.p(x1, y1, z), f.p(x1, y1, 0), f.p(x0, y1, 0)); s.quad(TRIM, f.p(x0, y0, 0), f.p(x1, y0, 0), f.p(x1, y0, z), f.p(x0, y0, z)); for (const [x, k] of [[x0, 1], [x1, 0]]) { const c = [f.p(x, y0, 0), f.p(x, y0, z), f.p(x, y1, z), f.p(x, y1, 0)]; s.quad(TRIM, ...(k ? c : c.reverse())); } } } }
      for (let k = 0; k < K; k++) { const [x0, y0] = bow(k), [x1, y1] = bow(k + 1); s.quad(TRIM, p(out, x0, y0), p(out, x1, y1), p(out - deep, x1, y1), p(out - deep, x0, y0)); }
      for (const k of [-1, 1]) { const inner = [p(out, k * arch.half, 0), p(out - deep, k * arch.half, 0), p(out - deep, k * arch.half, arch.spring), p(out, k * arch.half, arch.spring)], outer = [p(out, k * half, 0), p(out - deep, k * half, 0), p(out - deep, k * half, high), p(out, k * half, high)]; s.quad(STONE, ...(k > 0 ? inner : inner.reverse())); s.quad(STONE, ...(k > 0 ? outer.reverse() : outer)); }
      s.quad(TRIM, p(out, -half, high), p(out, half, high), p(out - deep, half, high), p(out - deep, -half, high));
    };
    gate([0, -1], 94.2, 10.6, 15.6, 32.7, { half: 7, spring: 18.4 }); gate([-1, 0], 53.2, 3, 8.6, 30.4, { half: 6.2, spring: 16 }); gate([1, 0], 52.6, 3, 8.6, 30.4, { half: 6.2, spring: 16 }); gate([0, 1], 92, 3.4, 8, 28.6, { half: 6, spring: 16 });
    s.box(TRIM, M[0], 88.4 - M[1] * 0, 30, 8.6, 32.6, 36.4); s.box("paint #6f675c", M[0], 92.75, 15, 0.12, 33.2, 35.6);
  },

  // Brick walls and round stone towers as the survey measured them. The tower over the gate is Luca Beltrami's, from 1905.
  castello() {
    const BRICK = "brick #a4664b", TILE = "brick #a9684a", STONE = "ashlar #a99e90", TRIM = "stone #c9bca6", DARK = "glass #3a3b3f", WOOD = "wood #4a372a", WHITE = "paint #ece6d6";
    const merlon = (e, n, a, y, w = 1.5, d = 0.6, h = 1.7) => { const c = cos(a), t = sin(a), p = (x, z, k) => at(e + x * c - z * t, n + x * t + z * c, k); s.skin(BRICK, [y, y + h].map((k) => [p(-w / 2, -d / 2, k), p(w / 2, -d / 2, k), p(w / 2, d / 2, k), p(-w / 2, d / 2, k)])); };
    const crown = (a, b, y, set = 0.4) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 2.9), t = Math.atan2(b[1] - a[1], b[0] - a[0]), o = [-sin(t) * set, cos(t) * set]; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; merlon(mix(a[0], b[0], k) + o[0], mix(a[1], b[1], k) + o[1], t, y); } };
    const windows = (out, y, high = y) => { for (const [a, b] of pairs(ccw(out))) { const f = face(a, b); if (f.l < 9) continue; const n = round(f.l / 6.4); for (let i = 0; i < n; i++) for (let k = high >= 18 ? 4 : 5; k + 5 < high; k += 6.2) opening(f, ((i + 0.5) * f.l) / n, 1.7, k, k + 3.4, DARK, { stone: TRIM, frame: 0.28 }); } };
    const WALLS = [23.5, 20.8, 19.9], TOWERS = [57, 55.5, 55.4, 52, 51.7, 44.3, 42.8, 39.3];
    for (const [y, out, ...holes] of MAP.castello) {
      if (TOWERS.includes(y)) continue;
      if (out.length > 60) { // The two round towers at the front, in stone cut to points, with a ring of merlons.
        const [e, n] = middle(out), r = max(...out.map((p) => hypot(p[0] - e, p[1] - n))); turned(STONE, e, n, [[0, r + 0.8], [6, r], [y - 7.5, r], [y - 5.6, r + 0.9], [y - 1.6, r + 0.9]], 40); turned(TILE, e, n, [[y - 1.7, r - 0.6], [y + 2.8, 0.3]], 40);
        for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * PI; merlon(e + (r + 0.45) * cos(a), n + (r + 0.45) * sin(a), a + PI / 2, y - 1.7, 1.7, 0.7, 1.9); } for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, g = face([e + r * cos(a) + 2 * sin(a), n + r * sin(a) - 2 * cos(a)], [e + r * cos(a) - 2 * sin(a), n + r * sin(a) + 2 * cos(a)]); opening(g, 2, 1.1, y - 12, y - 9.4, DARK, { z: 0.15 }); if (i % 2) opening(g, 2, 1.1, y - 21, y - 18.4, DARK, { z: 0.15 }); }
        continue;
      }
      const wall = WALLS.includes(y) || (y === 22.2 && out.length > 12); prism(BRICK, out, 0, y, { holes, roof: wall ? "stone #b9ab98" : TILE });
      if (wall) for (const [a, b] of pairs(ccw(out))) if (hypot(b[0] - a[0], b[1] - a[1]) > 8) { crown(a, b, y); if (hypot(b[0] - a[0], b[1] - a[1]) > 20) { const f = face(a, b), n = round(f.l / 9); for (let i = 0; i < n; i++) opening(f, ((i + 0.5) * f.l) / n, 2, 9, 13.5, DARK, { stone: TRIM, frame: 0.35 }); } }
      if (!wall && abs(area(out)) > 150) { windows(out, 5, y); for (const h of holes) if (abs(area(h)) > 400) windows([...ccw(h)].reverse(), 5, y); }
    }
    // Tiled roofs over the long wings, and points over the square towers.
    const gable = (a, b, wide, y, rise = 3.4) => { const f = face(a, b), w = wide / 2, q = [f.p(0, y, w), f.p(f.l, y, w), f.p(f.l, y, -w), f.p(0, y, -w)], r = [f.p(min(w, f.l / 3), y + rise, 0), f.p(f.l - min(w, f.l / 3), y + rise, 0)]; s.quad(TILE, q[0], q[1], r[1], r[0]); s.quad(TILE, q[2], q[3], r[0], r[1]); s.tri(TILE, q[1], q[2], r[1]); s.tri(TILE, q[3], q[0], r[0]); };
    { const O = [[-76.5, 27], [-33.2, -19.5], [-79, -67.8], [-116.5, -31.5]], I = [[-69.3, 6.6], [-44, -20.6], [-71.1, -45.7], [-96.2, -18.8]].map((p, i) => [p, i]).map(([p]) => p), R = O.map((p, i) => [mix(p[0], I[i][0], 0.5), mix(p[1], I[i][1], 0.5)]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(TILE, at(...O[j], 28.05), at(...O[i], 28.05), at(...R[i], 31.6), at(...R[j], 31.6)); s.quad(TILE, at(...I[i], 28.05), at(...I[j], 28.05), at(...R[j], 31.6), at(...R[i], 31.6)); } }
    gable([-15.5, 3.4], [34.5, 50.2], 14, 18.55); gable([-46.8, 46.8], [-0.8, 89.3], 12, 18.55); gable([-41, 38.5], [0.5, 77.2], 10, 18.55); gable([19, 84.5], [44.5, 57.2], 11, 18.55);
    const square = (out, y, rise) => { const c = middle(out), o = ccw(out); for (const [a, b] of pairs(o)) s.tri(TILE, at(...a, y), at(...b, y), at(...c, y + rise)); }, box4 = (c, a, half, y, deep = half) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at(c[0] + half * i * cos(a) - deep * j * sin(a), c[1] + half * i * sin(a) + deep * j * cos(a), y)), T = 0.752;
    square([[17.5, 102], [6.8, 113.7], [-9.4, 97.8], [5.8, 83.5]], 29.75, 6); square([[-118.6, -33.5], [-100, -18], [-115.1, -4.3], [-133.9, -17.1]], 28.05, 6);
    { const c = [-30.2, -21.7]; s.skin(BRICK, [[37, 5.4], [38.4, 6.4], [42.2, 6.4]].map(([y, h]) => box4(c, T, h, y))); s.skin(TILE, [[42.2, 5.2], [44.8, 0.2]].map(([y, h]) => box4(c, T, h, y))); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const a = T + (k * PI) / 2, x = -4.6 + i * 3.05; merlon(c[0] + x * cos(a) + 6 * sin(a), c[1] + x * sin(a) - 6 * cos(a), a, 42.1, 1.5, 0.6, 1.6); } }
    // The tower over the gate climbs in four steps to 70 m.
    const c = [60.25, -84.75], step = (list) => s.skin(BRICK, list.map(([y, h, deep = h]) => box4(c, T, h, y, deep))), side = (k, w, d = w) => { const a = T + (k * PI) / 2, [h, z] = k % 2 ? [d, w] : [w, d], p = (x) => [c[0] + x * cos(a) + z * sin(a), c[1] + x * sin(a) - z * cos(a)]; return { h, ...face(p(-h), p(h)) }; }, ring = (w, d, y, n, size) => { for (let k = 0; k < 4; k++) { const f = side(k, w - 0.35, d - 0.35), m = k % 2 ? round((n * d) / w) : n; for (let i = 0; i < m; i++) { const [e, , z] = f.p(mix(size / 2, f.l - size / 2, i / (m - 1)), 0); merlon(e, -z, T + (k * PI) / 2, y, size, 0.6, 1.6); } } };
    step([[0, 9.4, 7], [33.5, 9.4, 7], [36, 10.3, 7.9], [42.8, 10.3, 7.9]]); ring(10.3, 7.9, 42.7, 8, 1.6); step([[42.8, 5.6], [51.4, 5.6], [52.8, 6.4], [55.5, 6.4]]); ring(6.4, 6.4, 55.4, 5, 1.4);
    turned(BRICK, ...c, [[55.5, 3.6], [61, 3.5], [61.3, 4.1], [62, 4.1]], 8); turned("stone #a39684", ...c, [[62, 3.6], [63.6, 3.1], [65, 1.7], [65.4, 1.2]], 8); turned(BRICK, ...c, [[65.3, 1.1], [67.3, 1.1], [67.5, 1.4], [68.4, 0.2]], 8); s.bar("metal #5a5650", at(...c, 68.2), at(...c, 70), 0.2); s.bar("metal #5a5650", at(c[0] - 0.5, c[1] - 0.45, 69.3), at(c[0] + 0.5, c[1] + 0.45, 69.3), 0.16);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI + PI / 8, h = 3.5 * cos(PI / 8), m = [c[0] + h * cos(a - PI / 8), c[1] + h * sin(a - PI / 8)], d = a - PI / 8, g = face([m[0] + sin(d), m[1] - cos(d)], [m[0] - sin(d), m[1] + cos(d)]); opening(g, 1, 1.2, 56.6, 60.4, DARK, { z: 0.12 }); }
    for (let k = 0; k < 4; k++) { const f = side(k, 9.4, 7), g = side(k, 5.6), top = side(k, 10.3, 7.9); if (k % 2 === 0) { opening(f, f.h, 5, 0.1, 9.6, WOOD, { stone: TRIM, frame: 0.8 }); opening(f, f.h, 3.4, 14, 20.5, "stone #d9d0bf", { round: true, stone: TRIM, frame: 0.5 }); } for (const x of [f.h - 5.2, f.h + 5.2]) for (const y of [13, 24]) opening(f, x, 1.7, y, y + 4.2, DARK, { stone: TRIM, frame: 0.3 }); const n = k % 2 ? 5 : 7; for (let i = 0; i < n; i++) opening(top, ((i + 0.5) * top.l) / n, 1, 38, 40.6, DARK);
      // The clock faces the city and the courtyard.
      const N = 20, O = (r, i, z) => g.p(5.6 + r * cos((i / N) * 2 * PI), 47.6 + r * sin((i / N) * 2 * PI), z); for (let i = 0; i < N; i++) { s.tri(TRIM, g.p(5.6, 47.6, 0.1), O(2.4, i, 0.1), O(2.4, i + 1, 0.1)); s.tri(WHITE, g.p(5.6, 47.6, 0.14), O(2, i, 0.14), O(2, i + 1, 0.14)); } for (const [x, y] of [[0.2, 1.6], [-1, 0.5]]) s.bar("metal #2b2a2c", g.p(5.6, 47.6, 0.2), g.p(5.6 + x, 47.6 + y, 0.2), 0.16, 0.08); }
  },

  // A plain open bowl on purpose. The third tier, its round towers and the red beams of the roof are a design of 1990, so they are left out. Only the outline, the height and the grass are drawn.
  sansiro() {
    const N = 64, WALL = "concrete #cfccc4", STAND = "concrete #b3b0a8", ROOF = "concrete #dedbd3", GRASS = "paint #4d7a3c", { outer, pitch } = MAP.sansiro, hit = (line, a) => { const d = [cos(a), sin(a)]; let far = 0; for (const [p, q] of pairs(line)) { const v = [q[0] - p[0], q[1] - p[1]], k = d[0] * v[1] - d[1] * v[0]; if (abs(k) < 1e-9) continue; const t = (p[0] * v[1] - p[1] * v[0]) / k, u = (p[0] * d[1] - p[1] * d[0]) / k; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) far = max(far, t); } return far; };
    const turn = Array.from({ length: N }, (_, i) => (i / N) * 2 * PI), soft = (l, k) => { for (; k; k--) l = l.map((v, i) => (l[(i + N - 1) % N] + 2 * v + l[(i + 1) % N]) / 4); return l; }, C = middle(pitch), from = (line) => line.map(([e, n]) => [e - C[0], n - C[1]]), I = soft(turn.map((a) => hit(from(pitch), a) + 7), 2), O = soft(turn.map((a) => hit(from(outer), a) - 3), 2);
    const q = (i, t, y) => { const k = i % N, r = mix(I[k], O[k], t); return at(C[0] + r * cos(turn[k]), C[1] + r * sin(turn[k]), y); }, strip = (m, t0, y0, t1, y1) => { for (let i = 0; i < N; i++) s.quad(m, q(i, t0, y0), q(i, t1, y1), q(i + 1, t1, y1), q(i + 1, t0, y0)); };
    strip(STAND, 0, 1.5, 0.93, 46); strip(WALL, 1, 55, 1, 0); strip(ROOF, 0.22, 52, 1, 55); strip(ROOF, 1, 52.5, 0.22, 51.4); strip(ROOF, 0.22, 51.4, 0.22, 52); strip(WALL, 0.93, 46, 0.93, 53);
    for (let i = 0; i < N; i++) s.tri(GRASS, at(...C, 1.5), q(i, 0, 1.5), q(i + 1, 0, 1.5));
  },
};
draw[which]();
writeFileSync(file, glb(s));
let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
console.log(`${which}: ${n} triangles, ${high.toFixed(1)} m tall, at ${SPOTS[which]}`);
