// The Museum of the Second World War in Gdańsk, drawn by gdansk.mjs: a leaning tower with one glass front, and a long low wing.
// Points are meters east and north of the corner of the scan, and meters above the sea.
// The tower's planes, the wing's plan and its roof are measured. Panels, windows, glass bars, the porch and the railings are drawn by eye from openly licensed photos.
import { ShapeUtils, Vector2 } from "three";
import { mix, shape } from "./tools.mjs";

const { abs, hypot, max, min, round } = Math;
const SEAM = "concrete #6d2a1f", RED = ["concrete #96392a", "concrete #9b3d2d", "concrete #913526", "concrete #a04231", "concrete #8c3325"], DARK = "metal #2a2c2e", FRAME = "metal #34383a", GLASS = "glass #35605f", ROOF = "glass #4f6a7c", STEEL = "metal #a7b0b3", GRAY = "metal #6a6d6d", RIB = "metal #585b5b", RAIL = "metal #8b9896", PIT = "metal #1f2021", LOW = "metal #46494a", FOOT = 1.95, GROUND = 3.15;
export const MIDDLE = [96, -106];

/** The part of a flat shape inside a rectangle. */
const clip = (ring, x0, x1, y0, y1) => [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]].reduce((r, [k, v, g]) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length], a = (p[k] - v) * g >= 0, b = (q[k] - v) * g >= 0, t = (v - p[k]) / (q[k] - p[k] || 1), x = [mix(p[0], q[0], t), mix(p[1], q[1], t)]; return a ? (b ? [p] : [p, x]) : b ? [x] : []; }), ring);

export function museum({ wing, yard, roof }) {
  const s = shape(), q = ([e, n, h]) => [e - MIDDLE[0], h - GROUND, MIDDLE[1] - n];
  let seed = 11; const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fill = (m, ring, on) => { for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t.map((i) => ring[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; s.tri(m, ...(left ? [a, b, c] : [a, c, b]).map(on)); } };
  /** A flat face from corners listed counterclockwise as seen from outside, starting with its foot. `at(x, h, d)` is x meters along the foot, at height h and d meters out. */
  const face = (...r) => {
    const [a, b] = r, long = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [u[1], -u[0]], over = ([e, n]) => (e - a[0]) * out[0] + (n - a[1]) * out[1], along = ([e, n]) => (e - a[0]) * u[0] + (n - a[1]) * u[1];
    const slope = r.slice(2).reduce((v, p) => v + over(p) / (p[2] - a[2]), 0) / (r.length - 2), l = hypot(1, slope);
    return { long, slope, off: r.slice(2).map((p) => over(p) - slope * (p[2] - a[2])), ring: r.map((p) => [along(p), p[2]]), at: (x, h, d = 0) => { const o = slope * (h - a[2]) + d / l; return q([a[0] + u[0] * x + out[0] * o, a[1] + u[1] * x + out[1] * o, h - (d * slope) / l]); } };
  };
  /** Level rows of red panels, high and low by turns, with thin seams. */
  const panels = (f, ring = f.ring, y0 = min(...ring.map((p) => p[1]))) => {
    fill(SEAM, ring, ([x, h]) => f.at(x, h)); const top = max(...ring.map((p) => p[1])), xs = ring.map((p) => p[0]), x0 = min(...xs), x1 = max(...xs), rows = [1.25, 0.8, 1.25, 0.45, 1.05, 1.25, 0.6];
    for (let y = y0, j = 0; y < top; y += rows[j++ % 7]) { const h = rows[j % 7]; for (let x = x0 - next() * 3; x < x1; ) { const w = 1.6 + next() * 3, part = clip(ring, x + 0.025, x + w - 0.025, y + 0.025, y + h - 0.025); if (part.length > 2) fill(RED[round(next() * 4)], part, ([a, b]) => f.at(a, b, 0.05)); x += w; } }
  };
  const T = [101.5, -72, FOOT], W0 = [82.5, -102.4, FOOT], S0 = [89.5, -126.7, FOOT], E0 = [114.8, -120.1, FOOT], A = [92.67, -110.1, 43.45], W1 = [80.2, -122.7, 32.2], S1 = [87.2, -142, 24], E1 = [109.45, -135.85, 24];
  const front = face(S0, E0, E1, S1), side = face(W0, S0, S1, W1), east = face(E0, T, A, E1), glass = face(T, W0, W1, A);
  for (const [n, f] of Object.entries({ front, side, east, glass })) if (max(...f.off.map(abs)) > 0.6) console.log(`${n} is not flat:`, f.off.map((v) => v.toFixed(2)).join(" "));
  for (const f of [front, side, east]) panels(f);

  // The south front: three rows of slanted windows and the door. Each is [from, to, foot, top] as parts of the front.
  const lean = (f, [t0, t1, k0, k1], d) => { const [a, b, c, e] = f.ring, on = (t, k) => { const l = [mix(a[0], e[0], k), mix(a[1], e[1], k)], r = [mix(b[0], c[0], k), mix(b[1], c[1], k)]; return f.at(mix(l[0], r[0], t), mix(l[1], r[1], t), d); }; return [on(t0, k0), on(t1, k0), on(t1, k1), on(t0, k1)]; };
  const hole = (f, [a, b, c, d], m = DARK) => { const g = 0.006; s.quad(FRAME, ...lean(f, [a - g, b + g, c - g * 0.8, d + g * 0.8], 0.08)); s.quad(m, ...lean(f, [a, b, c, d], 0.1)); };
  for (const r of [[0.44, 0.526, 0.615, 0.65], [0.583, 0.684, 0.594, 0.612], [0.783, 0.88, 0.615, 0.65], [0.233, 0.305, 0.407, 0.424], [0.45, 0.56, 0.407, 0.441], [0.337, 0.45, 0.22, 0.246], [0.697, 0.81, 0.245, 0.26]]) hole(front, r, "glass #2c3a3e");
  { const p = lean(front, [0.43, 0.585, 0.004, 0.11], 0.09), w = lean(front, [0.465, 0.575, 0.004, 0.1], 0.1); s.quad(DARK, p[0], p[1], [mix(p[2][0], p[3][0], 0.12), p[2][1], mix(p[2][2], p[3][2], 0.12)], p[3]); s.quad("glass #59666a", ...w); s.bar(FRAME, [mix(w[0][0], w[1][0], 0.5), w[0][1], mix(w[0][2], w[1][2], 0.5)], [mix(w[3][0], w[2][0], 0.5), w[2][1], mix(w[3][2], w[2][2], 0.5)], 0.09); }
  // The narrower red side beside the glass has a door and two windows, and the east side a few slanted slits.
  for (const r of [[0.62, 0.8, 0.004, 0.13], [0.6, 0.72, 0.52, 0.55], [0.72, 0.84, 0.42, 0.45]]) hole(side, r);
  for (let i = 0; i < 4; i++) hole(east, [0.66 + i * 0.02, 0.668 + i * 0.02, 0.62 - i * 0.02, 0.74 - i * 0.02]); for (const r of [[0.45, 0.5, 0.6, 0.63], [0.36, 0.4, 0.34, 0.37], [0.42, 0.46, 0.3, 0.33]]) hole(east, r, "glass #4d6d86");

  // The west front is glass from the ground to the tip, between two red bands. Its bars run up and across.
  const [g0, g1, g2, g3] = glass.ring, L = (h, o = 0) => mix(g0[0], g3[0], (h - g0[1]) / (g3[1] - g0[1])) + o, R = (h, o = 0) => mix(g1[0], g2[0], (h - g1[1]) / (g2[1] - g1[1])) + o, cap = (x) => mix(g3[1], g2[1], (x - g3[0]) / (g2[0] - g3[0])), on = (d) => ([x, h]) => glass.at(x, h, d), wide = 1.35;
  const strip = (m, o0, o1, d) => { fill(m, [[L(g0[1], o0), g0[1]], [L(g0[1], o1), g0[1]], [L(g3[1] - 1, o1), cap(L(g3[1] - 1, o1))], [L(g3[1], o0), cap(L(g3[1], o0))]], on(d)); fill(m, [[R(g1[1], -o1), g1[1]], [R(g1[1], -o0), g1[1]], [R(g2[1], -o0), cap(R(g2[1], -o0))], [R(g2[1], -o1), cap(R(g2[1], -o1))]], on(d)); };
  fill(GLASS, glass.ring, on(0)); strip(SEAM, 0, wide, 0.3); strip(FRAME, wide, wide + 0.42, 0.24);
  for (let h = g0[1]; h < 42; h += 1.15) { const b = h + 1.1; for (const [f, g, end] of [[L, 1, g3[1]], [R, -1, g2[1]]]) if (b < end - 0.2) { const r = [[f(h, g * 0.03), h], [f(h, g * (wide - 0.03)), h], [f(b, g * (wide - 0.03)), b], [f(b, g * 0.03), b]]; fill(RED[round(next() * 4)], r, on(0.35)); } }
  const inner = (h) => [L(h, wide + 0.4), R(h, -wide - 0.4)], reach = (x) => { let lo = g0[1], hi = 44; const inside = (h) => { const [a, b] = inner(h); return x > a && x < b && h < cap(x); }; let first; for (let h = lo; h < hi; h += 0.25) if (inside(h)) { first ??= h; lo = h; } return first === undefined ? null : [first, lo]; };
  for (let x = -20; x < 60; x += 1.36) { const r = reach(x); if (r && r[1] - r[0] > 0.8) s.bar(FRAME, glass.at(x, r[0], 0.08), glass.at(x, r[1], 0.08), 0.13, 0.2); }
  for (let h = g0[1] + 2.6, i = 0; h < 42; h += 2.05, i++) { const [a, b] = inner(h); let e = b; while (e > a && cap(e) < h) e -= 0.2; if (e - a > 0.8) s.bar(i % 2 ? FRAME : "metal #4a5557", glass.at(a, h, 0.06), glass.at(e, h, 0.06), i % 2 ? 0.17 : 0.08); }
  // Behind the glass, floors and stairs show as pale and dark bands.
  for (let h = 6.4, i = 0; h < 34; h += 4.1, i++) { const [a, b] = inner(h), t = mix(a, b, 0.25 + 0.3 * next()), w = (b - a) * (0.25 + 0.2 * next()); fill(i % 2 ? "glass #2a4746" : "glass #55736a", [[t, h], [t + w, h], [t + w, h + 1], [t, h + 1]], on(0.03)); }

  // The glass roof: two sloping triangles with a slanting grid of steel, and a rim along the edges.
  const tri = (a, b, c) => { s.tri(ROOF, q(a), q(b), q(c)); }, at3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), up = (p) => { const c = q(p); c[1] += 0.07; return c; };
  tri(A, W1, E1); tri(W1, S1, E1);
  for (const [a, b, c, n, m] of [[A, W1, E1, 13, 14], [S1, E1, W1, 11, 6]]) { for (let i = 1; i < n; i++) s.bar(STEEL, up(at3(b, a, i / n)), up(at3(b, c, i / n)), 0.09); for (let i = 1; i < m; i++) s.bar(STEEL, up(at3(c, a, i / m)), up(at3(c, b, i / m)), 0.09); }
  for (const [a, b] of [[A, W1], [A, E1], [W1, E1], [W1, S1], [S1, E1]]) s.bar(STEEL, up(a), up(b), 0.34);

  // The wing: its plan from the map, and its roof as one plane fitted to the scan.
  const turn = (r) => r.reduce((v, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return v + x * b - a * y; }, 0), high = ([e, n]) => roof[0] * e + roof[1] * n + roof[2], ring = turn(wing) > 0 ? wing : [...wing].reverse(), court = turn(yard) > 0 ? [...yard].reverse() : yard;
  const pts = [...ring, ...court]; for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [court.map((p) => new Vector2(...p))])) { const [a, b, c] = t.map((i) => pts[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; s.tri(RED[1], ...(left ? [a, b, c] : [a, c, b]).map((p) => q([...p, high(p)]))); }
  const near = (p, e, n) => hypot(p[0] - e, p[1] - n) < 1, wallOf = (a, b) => { const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; return { long, top: (x) => mix(high(a), high(b), x / long), at: (x, h, d = 0) => q([a[0] + t[0] * x + t[1] * d, a[1] + t[1] * x - t[0] * d, h]) }; };
  for (const r of [ring, court]) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], f = wallOf(a, b), rect = (m, x0, x1, y, d, z = (x) => f.top(x)) => s.quad(m, f.at(x0, y, d), f.at(x1, y, d), f.at(x1, z(x1), d), f.at(x0, z(x0), d)), band = (x) => f.top(x) - 1.25;
    const west = r === ring && (near(a, 124.08, -105.87) || near(b, 124.08, -105.87)) && (near(a, 150.55, -199.64) || near(b, 150.55, -199.64)), south = r === ring && near(a, 152.58, -206.93) && near(b, 173.38, -201.23), far = r === ring && near(a, 173.38, -201.23);
    const seams = (x0, x1, y0, step) => { const n = max(1, round((x1 - x0) / step)); for (let j = 0; j <= n; j++) { const x = mix(x0, x1, j / n); s.quad(SEAM, f.at(x - 0.03, y0, 0.05), f.at(x + 0.03, y0, 0.05), f.at(x + 0.03, f.top(x), 0.05), f.at(x - 0.03, f.top(x), 0.05)); } };
    if (west || !(south || far || f.long > 60)) {
      rect(RED[0], 0, f.long, FOOT, 0); seams(0, f.long, FOOT, 2.4); if (!west) return;
      // Tall dark windows that lean, as the tower does.
      for (let x = 3; x < f.long - 4; x += 2.4) { if (round(x / 2.4) % 9 === 0) continue; const w = 0.95, y0 = 3.1, y1 = f.top(x) - 1.5; s.quad(FRAME, f.at(x - 0.08, y0, 0.05), f.at(x + w + 0.08, y0, 0.05), f.at(x + w + 0.62, y1 + 0.08, 0.05), f.at(x + 0.46, y1 + 0.08, 0.05)); s.quad("glass #20282b", f.at(x, y0, 0.08), f.at(x + w, y0, 0.08), f.at(x + w + 0.54, y1, 0.08), f.at(x + 0.54, y1, 0.08)); }
      return;
    }
    // The other sides are gray ribbed metal under a red band.
    const from = south ? f.long * 0.22 : 0, porch = south ? f.long * 0.6 : f.long, start = far ? 7 : 0;
    if (south) { rect(RED[0], 0, from, FOOT, 0); seams(0, from, FOOT, 1.5); }
    if (porch - start > 0.1) { rect(GRAY, max(from, start), porch, FOOT, 0, band); for (let x = max(from, start) + 0.2; x < porch; x += 0.45) s.quad(RIB, f.at(x, FOOT, 0.06), f.at(x + 0.14, FOOT, 0.06), f.at(x + 0.14, band(x), 0.06), f.at(x, band(x), 0.06)); }
    // A porch is cut out of the south corner, deep and dark.
    if (south || far) { const [x0, x1] = south ? [porch, f.long] : [0, start], back = -5; rect(LOW, x0, x1, FOOT, back, band); for (let x = x0 + 0.3; x < x1; x += 0.6) s.bar(RIB, f.at(x, FOOT, back + 0.03), f.at(x, band(x), back + 0.03), 0.1); s.quad(DARK, f.at(x0, band(x0), 0), f.at(x0, band(x0), back), f.at(x1, band(x1), back), f.at(x1, band(x1), 0)); s.quad(RIB, ...(south ? [f.at(x0, FOOT, 0), f.at(x0, FOOT, back), f.at(x0, band(x0), back), f.at(x0, band(x0), 0)].reverse() : [f.at(x1, FOOT, back), f.at(x1, FOOT, 0), f.at(x1, band(x1), 0), f.at(x1, band(x1), back)].reverse())); }
    s.quad(RED[3], f.at(from, band(from), 0.08), f.at(f.long, band(f.long), 0.08), f.at(f.long, f.top(f.long), 0.08), f.at(from, f.top(from), 0.08)); s.quad(SEAM, f.at(from, band(from), 0), f.at(f.long, band(f.long), 0), f.at(f.long, band(f.long), 0.08), f.at(from, band(from), 0.08)); for (let x = from; x < f.long; x += 2.4) s.quad(SEAM, f.at(x, band(x), 0.1), f.at(x + 0.05, band(x), 0.1), f.at(x + 0.05, f.top(x), 0.1), f.at(x, f.top(x), 0.1));
  });
  // Seams over the roof of the wing, straight across it and stopping at the yard.
  { const a = [150.55, -199.64], t = [-0.2717, 0.9624], n = [t[1], -t[0]]; for (let x = -4; x < 156; x += 3.2) {
    const o = [a[0] + t[0] * x, a[1] + t[1] * x], cuts = []; for (const r of [ring, court]) r.forEach((p, i) => { const e = r[(i + 1) % r.length], f = (v) => (v[0] - o[0]) * t[0] + (v[1] - o[1]) * t[1], g = (v) => (v[0] - o[0]) * n[0] + (v[1] - o[1]) * n[1], k = f(p), l = f(e); if (k * l < 0) cuts.push(mix(g(p), g(e), k / (k - l))); });
    cuts.sort((u, v) => u - v); for (let i = 0; i + 1 < cuts.length; i += 2) { const [u, v] = [cuts[i], cuts[i + 1]].map((d) => [o[0] + n[0] * d, o[1] + n[1] * d]); s.bar("concrete #813022", q([...u, high(u) + 0.05]), q([...v, high(v) + 0.05]), 0.09); }
  } }

  // The open trench beside the tower goes down to the museum below the square. The ground here can't be cut, so a dark strip with beams stands for it, between low walls and gray railings.
  const line = [[107, -78], [112.5, -96], [116.6, -112], [120.6, -128], [124.6, -144], [129.4, -160], [133.6, -172], [138.4, -186]];
  for (let i = 0; i + 1 < line.length; i++) {
    const y = GROUND + 0.75 + i * 0.13, [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], p = (t, o, h) => q([mix(a[0], b[0], t) + n[0] * o, mix(a[1], b[1], t) + n[1] * o, h]), w = 1.9;
    s.quad(PIT, p(0, -w, y), p(1, -w, y), p(1, w, y), p(0, w, y)); s.quad(PIT, p(0, w, y), p(1, w, y), p(1, -w, y), p(0, -w, y)); for (let t = 0.1; t < 1; t += 0.2) s.bar(GRAY, p(t, -w, y + 0.04), p(t, w, y + 0.04), 0.3, 0.08);
    for (const o of [-w, w]) { for (const g of [-0.15, 0.15]) { const r = [p(0, o + g, FOOT), p(1, o + g, FOOT), p(1, o + g, y + 0.1), p(0, o + g, y + 0.1)]; s.quad(GRAY, ...(g < 0 ? r : r.reverse())); } s.bar(RAIL, p(0, o, y + 1.1), p(1, o, y + 1.1), 0.12); s.bar(RAIL, p(0, o, y + 0.12), p(1, o, y + 0.12), 0.24); for (let t = 0; t < 1; t += 0.35 / l) s.bar(RAIL, p(t, o, y), p(t, o, y + 1.1), 0.05); }
  }
  return s;
}
