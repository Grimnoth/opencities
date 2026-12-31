// Malmö's landmarks, drawn in code and put on the map as 3D models: St. Peter's Church, the City Hall, Malmöhus Castle and the Ribersborg Open-Air Bath.
// Plans are from OpenStreetMap. Heights, proportions and colors are estimated from openly licensed photos, listed in SOURCES.md in the place's folder.
// The church and the City Hall have detail, because their architects died more than 70 years ago. The top of the church's tower, the castle's museum wings of 1937 and the bath are plain volumes on purpose. See LESSONS.md there.
// Run with: node site/scripts/art/malmo.mjs [church|hall|castle|bath]. Run it after npm run new.
import { axes, chance, draw, floor, floorsOver, saveFloors, SEA } from "./malmo-kit.mjs";

const { PI, cos, sin, hypot } = Math, wanted = process.argv[2], SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/malmo.mjs";
const PANE = "glass #39444a", DARK = "paint #231f1c", GOLD = "gold #c79b45", COPPER = "copper #86b8a0";

// ---------------------------------------------------------------- St. Peter's Church
function church() {
  const o = [396.8, 125.3], d = draw(o), { L, rect } = axes(o, 2.3), BRICK = "brick #a5684e", DEEP = "brick #7d4a38", SLATE = "slate #55585c", LEAD = "lead #7f8783", SPIRE = "metal #8a6e62", face = (u0, v0, u1, v1) => [L(u0, v0), L(u1, v1)];
  // The tower, with a stepped gable and a clock on every side, and the eight-sided spire. Its top is plain, because nobody we could find says who designed it in 1890.
  d.block(BRICK, rect(-6.1, 6.1, -6.1, 6.1), -3, 36.2);
  const sides = [face(-6.1, -6.1, 6.1, -6.1), face(6.1, -6.1, 6.1, 6.1), face(6.1, 6.1, -6.1, 6.1), face(-6.1, 6.1, -6.1, -6.1)];
  sides.forEach(([p, q], i) => {
    for (const z of [9.4, 21.6, 28.8, 35.4]) d.slab(DEEP, p, q, 0, 12.2, z, z + 0.45, 0.14);
    d.steps(BRICK, p, q, 36.2, 47, 7);
    for (const t of [4.1, 8.1]) d.hole(DARK, p, q, t, 1.7, 30.2, 34.6, { arch: true, frame: DEEP });
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [(q[1] - p[1]) / 12.2, -(q[0] - p[0]) / 12.2], u = [(q[0] - p[0]) / 12.2, (q[1] - p[1]) / 12.2], spot = (a, z, e) => d.at([mid[0] + u[0] * a + n[0] * e, mid[1] + u[1] * a + n[1] * e], z);
    const disc = (m, r, e) => { const ring = Array.from({ length: 20 }, (_, k) => spot(r * cos((k / 10) * PI), 39.4 + r * sin((k / 10) * PI), e)); ring.forEach((g, k) => d.s.tri(m, spot(0, 39.4, e), g, ring[(k + 1) % 20])); };
    disc(DEEP, 1.55, 0.3); disc("paint #e9e4d6", 1.3, 0.35); d.s.bar(DARK, spot(0, 39.4, 0.42), spot(-0.45, 40.1, 0.42), 0.13); d.s.bar(DARK, spot(0, 39.4, 0.42), spot(0.75, 39.9, 0.42), 0.1);
    if (i === 1) return;
    d.hole(PANE, p, q, 6.1, i === 3 ? 3.2 : 2, i === 3 ? 11.2 : 14, i === 3 ? 20.4 : 19, { arch: true, frame: DEEP });
    for (const t of [4.3, 6.1, 7.9]) d.hole(DARK, p, q, t, 1, 23, 27.4, { arch: true, frame: DEEP });
    if (i === 3) d.hole(DARK, p, q, 6.1, 4, -0.5, 7.6, { arch: true, frame: DEEP });
  });
  d.lathe(SPIRE, o, [[36, 6.4], [47, 4.35], [74.6, 0.16]], 8, 0.5); d.lathe(GOLD, o, [[74.4, 0.2], [75, 0.42], [75.6, 0.14], [78, 0.05]], 6); d.bar(GOLD, L(0, -0.8), 76.8, L(0, 0.8), 76.8, 0.14);
  // Nave, transept and choir under lead, with lower aisles under slate.
  d.block(BRICK, rect(6, 58, -6.2, 6.2), 0, 20); d.ridge(LEAD, BRICK, rect(6, 60, -6.7, 6.7), 19.9, 28);
  d.block(BRICK, rect(6, 57, -12.5, 12.5), -3, 8.5);
  for (const k of [-1, 1]) { const q = [d.at(L(6, k * 12.9), 8.3), d.at(L(57, k * 12.9), 8.3), d.at(L(57, k * 6.1), 13.6), d.at(L(6, k * 6.1), 13.6)]; d.s.quad(SLATE, ...(k < 0 ? q : [q[1], q[0], q[3], q[2]])); d.s.tri(BRICK, ...(k < 0 ? [q[3], d.at(L(6, -12.5), 8.3), d.at(L(6, -6.1), 8.3)] : [q[3], d.at(L(6, 6.1), 8.3), d.at(L(6, 12.5), 8.3)])); }
  for (const [p, q] of [face(6, -6.2, 42, -6.2), face(42, 6.2, 6, 6.2)]) d.row(PANE, p, q, 8, 1.7, 14.6, 18.9, { arch: true, frame: DEEP });
  for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const u = 9.5 + i * 4.7; if ((k > 0 && u < 27) || (k < 0 && u > 29)) continue; d.block(BRICK, k < 0 ? rect(u - 0.45, u + 0.45, -14, -12.4) : rect(u - 0.45, u + 0.45, 12.4, 14), -3, 9.6); d.bar(BRICK, L(u, k * 13), 9.4, L(u, k * 6.1), 16.6, 0.7); }
  d.row(PANE, L(9.5, -12.5), L(28.3, -12.5), 4, 2, 2.4, 7.3, { arch: true, frame: DEEP }); d.row(PANE, L(42.4, 12.5), L(28.3, 12.5), 3, 2, 2.4, 7.3, { arch: true, frame: DEEP });
  // The transept, with a stepped gable at each end.
  d.block(BRICK, rect(42.4, 53.6, -12.7, 12.7), -3, 20); d.ridge(LEAD, BRICK, [L(54, -12.4), L(54, 12.4), L(42, 12.4), L(42, -12.4)], 19.9, 28);
  for (const [p, q] of [face(42.4, -12.7, 53.6, -12.7), face(53.6, 12.7, 42.4, 12.7)]) { d.steps(BRICK, p, q, 20, 29.6, 8, { niche: DEEP, count: 7 }); for (const t of [3, 8.2]) d.hole(PANE, p, q, t, 2.7, 4, 17.6, { arch: true, frame: DEEP }); for (const t of [0.5, 5.6, 10.7]) { d.slab(BRICK, p, q, t - 0.55, t + 0.55, -3, 12, 1.5); d.slab(BRICK, p, q, t - 0.5, t + 0.5, 12, 18.4, 0.9); } d.slab(DEEP, p, q, 0, 11.2, 19.4, 19.9, 0.16); }
  // The choir, and the ring of low chapels around it.
  const c = [456.7, 127.5]; d.lathe(BRICK, c, [[-3, 6.7], [20, 6.7]], 8, 0.5); d.lathe(LEAD, c, [[19.9, 7.2], [28, 0.1]], 8, 0.5);
  const chapels = [[465, 131.5], [467, 129.5], [467, 126], [465.5, 124.5], [466.5, 123.5], [466.5, 120], [464.5, 117.5], [460.5, 117.5], [461, 116], [458.5, 113.5], [455, 113.5], [453, 115.5], [452, 139], [454, 141.5], [457.5, 141.5], [460, 139.5], [460, 138], [463.5, 138], [466, 135.5], [466, 132]];
  d.solid(BRICK, chapels, -3, 8.6); const lap = (k, z) => [...chapels].reverse().map((p) => d.at([c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k], z)); d.s.skin(SLATE, [lap(1.04, 8.4), lap(0.5, 14)], { cap: false });
  chapels.forEach((q, i) => { const p = chapels[(i + 1) % chapels.length], long = hypot(q[0] - p[0], q[1] - p[1]); if (long > 2.7 && long < 6) d.row(PANE, p, q, 1, 1.5, 2.6, 7.2, { arch: true, frame: DEEP }); });
  for (let i = 0; i < 8; i++) { const w = (k) => [c[0] + 6.7 * cos(((i + k) / 8) * 2 * PI), c[1] + 6.7 * sin(((i + k) / 8) * 2 * PI)]; if (i < 2 || i > 5) d.row(PANE, w(0.5), w(1.5), 1, 1.7, 14.6, 18.9, { arch: true, frame: DEEP }); }
  // Chapels with stepped gables: two on the south side and two on the north, and a room beside the tower.
  for (const [u0, u1, k] of [[31, 38, -1], [38, 45, -1], [12.6, 19.6, 1], [19.6, 26.6, 1]]) {
    const v = k * 19.4, r = k < 0 ? rect(u0, u1, v + 1.2, -12) : rect(u0, u1, 12, v); d.block(BRICK, r, -3, 8); const e = k < 0 ? v + 1.2 : v, near = k * 9.5;
    d.ridge(SLATE, BRICK, k < 0 ? [L(u1, e + 0.5), L(u1, near), L(u0, near), L(u0, e + 0.5)] : [L(u1, near), L(u1, e - 0.5), L(u0, e - 0.5), L(u0, near)], 7.9, 13.4);
    const [p, q] = k < 0 ? face(u0, e, u1, e) : face(u1, e, u0, e); d.steps(BRICK, p, q, 8, 15.2, 6, { niche: DEEP, count: 5 }); d.hole(PANE, p, q, 3.5, 2.4, 2, 7, { arch: true, frame: DEEP });
  }
  d.block(BRICK, rect(-6, 6, 6, 12.6), -3, 9.5); d.steps(BRICK, ...face(-6, 12.6, -6, 6.1), 9.5, 15, 5, { niche: DEEP, count: 4 }); { const a = [L(6, 13), L(-5.6, 13), L(-5.6, 6.1), L(6, 6.1)]; d.s.quad(SLATE, d.at(a[0], 9.4), d.at(a[1], 9.4), d.at(a[2], 14), d.at(a[3], 14)); d.s.tri(BRICK, d.at(a[0], 9.4), d.at(a[3], 14), d.at(a[3], 9.4)); } d.hole(PANE, ...face(-6, 12.6, -6, 6.1), 3.2, 2.2, 2.4, 7.4, { arch: true, frame: DEEP });
  // The small spire over the crossing.
  const m = L(48, 0); d.lathe(DARK, m, [[27, 1.5], [31.5, 1.5]], 8); d.lathe("slate #4a4644", m, [[31.4, 1.9], [33, 1.2], [44.5, 0.07]], 8); d.lathe(GOLD, m, [[44.3, 0.2], [44.8, 0.3], [46.6, 0.04]], 6);
  return d;
}

// ---------------------------------------------------------------- the City Hall
function hall() {
  const A = [302.5, 99], B = [304, 47.5], long = hypot(B[0] - A[0], B[1] - A[1]), o = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], d = draw(o), U = [(B[0] - A[0]) / long, (B[1] - A[1]) / long], F = (t, e) => [A[0] + U[0] * t + U[1] * e, A[1] + U[1] * t - U[0] * e];
  const BRICK = "brick #a8523c", STONE = "ashlar #6f675f", PALE = "ashlar #b5aa98", TRIM = "stone #5c5550", WALL = "plaster #d9c8a6", ROOF = "copper #7fb29b", DEPTH = 14.4, rect = (t0, t1, e0, e1) => [F(t0, e0), F(t0, e1), F(t1, e1), F(t1, e0)];
  // The wings behind are plain.
  const wings = [[334.5, 100.5], [305.5, 99.5], [306, 47.6], [339, 48.5], [338.5, 50], [343.5, 50], [343, 63], [329, 62.5], [318, 62], [317, 86.5], [328, 87], [334.5, 87]];
  d.solid(WALL, wings, -2, 12.6, "copper #86a99a"); d.row(PANE, [306, 47.6], [339, 48.5], 8, 1.2, 8, 10.8, { inset: 13 }); d.row(PANE, [306, 47.6], [339, 48.5], 8, 1.2, 4, 6, { inset: 13 }); d.row(PANE, [334.5, 100.5], [305.5, 99.5], 6, 1.2, 8, 10.8, { inset: 12 });
  d.block(BRICK, rect(0, long, -DEPTH, 0), -2, 13.7); d.block(PALE, rect(-0.15, long + 0.15, -DEPTH, 0.25), -2, 3.6);
  d.ridge(ROOF, ROOF, [F(-0.5, 0.6), F(long + 0.5, 0.6), F(long + 0.5, -DEPTH), F(-0.5, -DEPTH)], 13.6, 18, [0.24, 0.24]);
  const fronts = [[A, B, long, 11], [F(0, -DEPTH), A, DEPTH, 3], [B, F(long, -DEPTH), DEPTH, 3]];
  for (const [p, q, l, n] of fronts) {
    const bay = l / n; for (const [z0, z1, e] of [[3.6, 4, 0.45], [7, 7.6, 0.32], [12.2, 12.7, 0.35], [12.7, 13.3, 0.55], [13.3, 13.75, 0.85]]) d.slab(z0 > 12 ? TRIM : STONE, p, q, -e * 0.6, l + e * 0.6, z0, z1, e);
    for (let i = 0; i <= n; i++) { const t = i * bay, w = i % n ? 0.62 : 0.8; for (const [z0, z1] of [[4, 7], [7.6, 12.2]]) d.slab(TRIM, p, q, Math.max(0, t - w), Math.min(l, t + w), z0, z1, 0.3); }
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * bay; if (l > 20 && i === 5) continue; d.hole(PANE, p, q, t, 0.95, 1.2, 2.3, {});
      for (const [w, z0, z1] of [[1.35, 4.5, 6.4], [1.5, 8.2, 11.3]]) { d.slab(TRIM, p, q, t - w / 2 - 0.32, t + w / 2 + 0.32, z0 - 0.25, z1 + 0.25, 0.1); d.slab(PANE, p, q, t - w / 2, t + w / 2, z0, z1, 0.16); d.slab("paint #c9c3b6", p, q, t - 0.05, t + 0.05, z0, z1, 0.21); d.slab("paint #c9c3b6", p, q, t - w / 2, t + w / 2, z0 + (z1 - z0) * 0.62, z0 + (z1 - z0) * 0.62 + 0.09, 0.21); d.slab(TRIM, p, q, t - w / 2 - 0.45, t + w / 2 + 0.45, z1 + 0.25, z1 + 0.5, 0.32); }
    }
  }
  const spot = (t, z, e) => d.at(F(t, e), z), disc = (m, t, z, r, e) => { const ring = Array.from({ length: 18 }, (_, k) => spot(t + r * cos((k / 9) * PI), z + r * sin((k / 9) * PI), e)); ring.forEach((g, k) => d.s.tri(m, spot(t, z, e), ring[(k + 1) % 18], g)); ring.forEach((g, k) => d.s.tri(m, spot(t, z, e), g, ring[(k + 1) % 18])); };
  const figure = (t, z, tall, e) => d.lathe("gold #b98a45", F(t, e), [[z, 0.2 * tall], [z + 0.55 * tall, 0.15 * tall], [z + 0.78 * tall, 0.17 * tall], [z + 0.84 * tall, 0.06 * tall], [z + 0.92 * tall, 0.09 * tall], [z + tall, 0.02]], 8);
  /** A gable in two tiers with scrolls, a niche with a figure and a small dome. */
  const gable = (t, w, z, k) => {
    d.block(BRICK, rect(t - w / 2, t + w / 2, -1.6, 0.25), 13.6, z + 2.9 * k); d.slab(TRIM, A, B, t - w / 2 - 0.2, t + w / 2 + 0.2, z + 2.8 * k, z + 3.15 * k, 0.6, 1.8); disc(TRIM, t, z + 1.5 * k, 0.95 * k, 0.32); disc(GOLD, t, z + 1.5 * k, 0.5 * k, 0.38);
    const up = z + 3.15 * k, h = w * 0.27; for (const e of [-1, 1]) { const l = [[e * w / 2, z], [e * (w / 2 + 1.1 * k), z], [e * (w / 2 + 0.35 * k), z + 1.2 * k], [e * w / 2, z + 2.6 * k]].map(([x, y]) => [t + x, y]); for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) { const g = [a, b, c].map((i) => spot(...l[i], 0.2)); d.s.tri(TRIM, ...g); d.s.tri(TRIM, g[0], g[2], g[1]); } d.lathe(TRIM, F(t + e * (w / 2 - 0.15), -0.5), [[up, 0.24 * k], [up + 0.7 * k, 0.28 * k], [up + 1.5 * k, 0.03]], 6); }
    d.block(TRIM, rect(t - h, t + h, -1.3, 0.1), up, up + 2.6 * k); d.slab(DARK, A, B, t - h * 0.55, t + h * 0.55, up + 0.2, up + 2.2 * k, 0.14); figure(t, up + 0.2, 1.9 * k, 0.42); d.slab(TRIM, A, B, t - h - 0.2, t + h + 0.2, up + 2.6 * k, up + 2.85 * k, 0.4, 1.6);
    d.lathe(TRIM, F(t, -0.6), [[up + 2.8 * k, h], [up + 3.3 * k, h * 0.95], [up + 3.9 * k, h * 0.6], [up + 4.2 * k, 0.22], [up + 4.8 * k, 0.26], [up + 5.9 * k, 0.03]], 12); return up + 2.85 * k;
  };
  const mid = long / 2; gable(long / 22, 4.6, 13.7, 0.95); gable(long - long / 22, 4.6, 13.7, 0.95); for (const e of [-1, 1]) gable(mid + e * 4.6, 2.9, 13.7, 0.86);
  // The middle: a portal, an oriel over it, and the gable with the clock.
  d.hole(TRIM, A, B, mid, 4, -0.5, 5.4, { arch: true }); { const [p, q] = [F(0, 0.12), F(long, 0.12)]; d.hole(DARK, p, q, mid, 2.6, -0.5, 4.4, { arch: true }); }
  d.lathe(STONE, F(mid, 0.3), [[5.6, 0.4], [7.2, 1.9], [7.8, 1.95], [7.9, 1.75], [12.4, 1.75], [12.5, 2.05], [13, 2.05], [14.6, 0.9]], 8, 0.5); for (let i = 0; i < 8; i++) { const c = F(mid, 0.3), g = (k) => [c[0] + 1.75 * cos(((i + k) / 8) * 2 * PI), c[1] + 1.75 * sin(((i + k) / 8) * 2 * PI)]; if (i > 1 && i < 6) d.row(PANE, g(0.5 - 0), g(1.5), 1, 0.85, 8.9, 11.8, { arch: true }); }
  d.block(BRICK, rect(mid - 2.3, mid + 2.3, -2.4, 0.2), 13.6, 17.2); d.slab(TRIM, A, B, mid - 2.6, mid + 2.6, 17.2, 17.6, 0.6, 2.6); d.block(TRIM, rect(mid - 1.9, mid + 1.9, -2.2, 0.1), 17.6, 21); d.slab(DARK, A, B, mid - 0.8, mid + 0.8, 17.9, 20.4, 0.14); figure(mid, 17.8, 2.5, 0.5); d.slab(TRIM, A, B, mid - 2.3, mid + 2.3, 21, 21.4, 0.5, 2.5);
  d.block(TRIM, rect(mid - 1.35, mid + 1.35, -2, 0), 21.4, 25.3); disc(GOLD, mid, 23.6, 1.12, 0.1); disc("paint #ece8dc", mid, 23.6, 0.95, 0.16); d.s.bar(DARK, spot(mid, 23.6, 0.24), spot(mid + 0.25, 24.2, 0.24), 0.1); d.s.bar(DARK, spot(mid, 23.6, 0.24), spot(mid - 0.6, 23.9, 0.24), 0.08);
  d.lathe(TRIM, F(mid, -1), [[25.2, 1.75], [25.5, 1.75], [26.2, 1.2], [26.6, 0.4], [27.2, 0.42], [28.8, 0.05]], 12);
  // Small round dormers.
  for (const t of [0.17, 0.235, 0.3, 0.7, 0.765, 0.83]) { const x = t * long; d.block(TRIM, rect(x - 0.75, x + 0.75, -2.2, 0.35), 13.7, 14.9); disc(DARK, x, 14.4, 0.42, 0.42); d.lathe(TRIM, F(x, -0.3), [[14.9, 0.7], [15.4, 0.45], [16.3, 0.04]], 8); }
  return d;
}

// ---------------------------------------------------------------- Malmöhus Castle
function castle() {
  const O = [-606.5, -91], o = [-570, -98], d = draw(o), a = axes(O, 21.2), L = (u, v) => a.L(u, -v), rect = (u0, u1, v0, v1) => [L(u0, v1), L(u1, v1), L(u1, v0), L(u0, v0)], BRICK = "brick #a5674c", RED = "plaster #a63a30", PLAIN = "brick #a04f3c", TILE = "clay #9c4f3b", TOP = "copper #8fbda9", DEEP = "brick #6f4032";
  // The main building of the 1530s: high walls, a steep tiled roof with stepped gables, and small stepped gables along both sides.
  const [u0, u1, W, E, R] = [9.6, 57, 11, 13.4, 20.4]; d.block(BRICK, rect(u0, u1, 0, W), -4, E); d.ridge(TILE, BRICK, [L(u0 + 0.4, W + 0.3), L(u1 - 0.4, W + 0.3), L(u1 - 0.4, -0.3), L(u0 + 0.4, -0.3)], E - 0.1, R);
  d.steps(BRICK, L(u0, 0), L(u0, W), E, R + 1.6, 6, { niche: DEEP, count: 5 }); d.steps(BRICK, L(u1, W), L(u1, 0), E, R + 1.6, 6, { niche: DEEP, count: 5 });
  for (let i = 0; i < 9; i++) { const u = u0 + 3 + i * 5.2; for (const v of [0, W]) { const p = v ? L(u - 1.3, W) : L(u + 1.3, 0), q = v ? L(u + 1.3, W) : L(u - 1.3, 0); d.steps(BRICK, p, q, E - 0.1, E + 3.4, 3, { thick: 1.1 }); } }
  for (const [p, q] of [[L(u1, 0), L(u0, 0)], [L(u0, W), L(u1, W)]]) { d.row(PANE, p, q, 9, 1.1, 9.4, 11.4, { inset: 2, frame: DEEP }); d.row(PANE, p, q, 7, 1.3, 5, 7, { inset: 3, frame: DEEP }); d.row(DARK, p, q, 6, 0.7, 1.8, 2.7, { inset: 4 }); }
  // The gate tower with its arch, and the low ranges on both sides of it.
  d.block(BRICK, rect(-7.5, 0, -4.4, 5.5), -4, 12.6); d.ridge(TILE, BRICK, [L(0.1, 5), L(0.1, -4), L(-7.6, -4), L(-7.6, 5)], 12.5, 16.4); d.steps(BRICK, L(0, -4.4), L(-7.5, -4.4), 12.6, 17.8, 5, { niche: DEEP, count: 5 }); d.steps(BRICK, L(-7.5, 5.5), L(0, 5.5), 12.6, 17.8, 5, { niche: DEEP, count: 5 });
  d.hole(DARK, L(0, -4.4), L(-7.5, -4.4), 3.75, 3.4, -0.5, 5, { arch: true, frame: DEEP }); d.row(DARK, L(0, -4.4), L(-7.5, -4.4), 2, 0.9, 8, 10, { arch: true, inset: 1.2, frame: DEEP }); d.hole(DARK, L(-7.5, 5.5), L(0, 5.5), 3.75, 3.4, -0.5, 5, { arch: true, frame: DEEP });
  const range = (u, v, w, x, z) => { d.block(BRICK, rect(u, v, w, x), -4, z); d.ridge(TOP, BRICK, [L(u - 0.2, x + 0.3), L(v + 0.2, x + 0.3), L(v + 0.2, w - 0.3), L(u - 0.2, w - 0.3)], z - 0.1, z + 1.6); }; range(-27, -7.5, 0, 5.4, 7.6); range(0, 9.6, 0, 5.4, 7.6);
  d.row(PANE, L(-7.5, 0), L(-27, 0), 5, 0.9, 4.4, 5.8, { inset: 1, frame: DEEP });
  // The museum wings of 1937 are plain volumes in one color, without windows, because their architect may still be protected.
  for (const [r, z] of [[rect(57, 64.5, 0, 11), 8.6], [rect(64.5, 77.6, 10.4, 65.6), 10.6], [rect(9.6, 64.5, 46, 65.6), 12], [rect(-16.2, 9.6, 21.5, 65), 11.4], [rect(-35, -16.2, 23, 31), 6.6], [rect(-27, -15.5, 5.4, 23), 6.6]]) d.block(PLAIN, r, -4, z, TOP);
  // The courtyards
  d.top("stone #9a9184", rect(9.6, 64.5, 11, 46), 0.35); d.top("stone #9a9184", rect(-15.5, 9.6, 5.4, 21.5), 0.35);
  // The round gun towers, and the walls that lead to them.
  const tower = (c, r, roof) => { d.lathe(RED, c, [[-6, r + 0.5], [-1, r + 0.25], [9.2, r]], 32); for (let i = 0; i < 12; i++) { const g = (k) => [c[0] + r * cos(((i + k) / 12) * 2 * PI), c[1] + r * sin(((i + k) / 12) * 2 * PI)], e = 1.012, out = (p) => [c[0] + (p[0] - c[0]) * e, c[1] + (p[1] - c[1]) * e]; d.row(DARK, out(g(0.42)), out(g(0.58)), 1, 1, 6.6, 7.9, { arch: true }); if (i % 2) d.row(DARK, out(g(0.44)), out(g(0.56)), 1, 0.7, 1.4, 2.2); } d.lathe(TOP, c, roof, 32); };
  tower([-657.6, -94.6], 10.6, [[9.1, 11.2], [9.4, 11.2], [12, 0.6], [12.6, 0.1]]); tower([-501, -31], 11.8, [[9.1, 12.4], [9.4, 12.4], [10.6, 8.6]]); d.lathe("brick #a4563f", [-501, -31], [[10, 8.7], [11.9, 8.7]], 32); d.lathe("lead #8b908c", [-501, -31], [[11.9, 8.7], [12.3, 0.2]], 32);
  const wall = (p, q, w, z) => { const l = hypot(q[0] - p[0], q[1] - p[1]), n = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w]; d.block(BRICK, [p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], -4, z); }; wall([-647.6, -97.6], [-631, -104], 4, 5); wall([-546, -72], [-522.5, -63], 4, 5.4); wall([-523.4, -63.4], [-506.5, -41.5], 4, 5.4);
  // The bridge over the moat
  const [p, q] = [[-613.6, -86], [-625.6, -41.5]], l = hypot(q[0] - p[0], q[1] - p[1]), side = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], z = Math.max(0.5, d.high(q) + 0.25), at = (t, e) => [p[0] + (q[0] - p[0]) * t + side[0] * e, p[1] + (q[1] - p[1]) * t + side[1] * e], deck = [at(0, -2.6), at(0, 2.6), at(1, 2.6), at(1, -2.6)].reverse();
  d.block("wood #6d5a48", deck, z - 0.5, z, "wood #8d7a64"); for (const e of [-2.5, 2.5]) { d.bar("wood #5a4a3c", at(0, e), z + 1, at(1, e), z + 1, 0.14); for (let i = 0; i <= 12; i++) d.bar("wood #5a4a3c", at(i / 12, e), i % 2 ? z : -5, at(i / 12, e), z + 1, 0.16); }
  d.floors = [floor(2.6, [[...at(0, 0), d.zero + z], [...at(1, 0), d.zero + z]])];
  return d;
}

// ---------------------------------------------------------------- the Ribersborg Open-Air Bath
// Plain volumes in one color. The harbor engineer who designed it has no known year of death, and storms had it built again in 1902 and after 1973 and 1988.
function bath() {
  const o = [-1945, -70], d = draw(o), sea = SEA - d.zero, GREEN = "wood #a9b89c", ROOF = "paint #4c5152", DECK = "wood #a08a6e", PILE = "wood #54483c", ROCK = "stone #857f76", WHITE = "paint #e8e6de", F = sea + 2.3, TOP = F + 3.1;
  const outer = [[-1937, -8.5], [-1934.5, -25.5], [-1955.5, -29], [-1956, -28], [-1957, -28], [-1961.5, -13], [-1964.5, -14], [-1959, -31.5], [-1960, -32], [-1962, -28], [-1977, -36.5], [-1984.5, -44], [-1983, -45.5], [-1986, -49.5], [-2000, -42], [-2001.5, -44.5], [-1986.5, -52], [-1995.5, -66], [-2000.5, -81.5], [-2015.5, -77.5], [-2016, -79.5], [-2001, -83.5], [-2004.5, -92.5], [-1982.5, -99.5], [-1972, -119.5], [-1954, -109.5], [-1950.5, -116], [-1943, -112], [-1932, -106], [-1924.5, -102], [-1915.5, -97], [-1919, -91], [-1900, -81], [-1929.5, -25], [-1931.5, -25], [-1934.5, -8]];
  const pools = [[[-1917.5, -83.5], [-1915, -84.5], [-1908.5, -81], [-1918, -63.5], [-1934.5, -32.5], [-1958.5, -36.5], [-1960.5, -37], [-1962, -40.5], [-1953.5, -54.5], [-1957.5, -56.5], [-1950, -68.5], [-1939, -62.5], [-1947, -47.5], [-1940, -43.5]], [[-1980.5, -92.5], [-1954.5, -79], [-1965, -61], [-1969, -61.5], [-1974, -53], [-1978.5, -52], [-1989, -68.5], [-1996, -88]], [[-1946.5, -89], [-1943.5, -94], [-1945.5, -98.5], [-1952.5, -102.5], [-1956.5, -94]], [[-1942.5, -79], [-1935.5, -90.5], [-1930, -90.5], [-1928.5, -89.5], [-1936, -76]]];
  d.top(DECK, outer, F, pools); d.sides(DECK, outer, F - 0.45, F); for (const r of pools) d.sides(DECK, r, F - 0.45, F, true);
  const piles = (ring, step) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / step)); for (let k = 0; k < n; k++) { const g = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]; d.bar(PILE, g, sea - 1.5, g, F - 0.4, 0.3); } }); piles(outer, 3); pools.forEach((r) => piles(r, 4));
  // The cabins and saunas, as they stand on OpenStreetMap: a long thin wall along each side, and rows of cabins between the pools.
  // The way in from the pier goes straight through the entrance building.
  const DOOR = [[-1931.6, -105.8], [-1929.2, -104.5], [-1935.5, -91.6], [-1938.1, -91.5]], LINTEL = F + 2.5;
  const cabins = [
    [[-1916.5, -87], [-1903, -80], [-1930.5, -27.5], [-1929, -26.5], [-1900, -81], [-1919, -91], [-1928, -95.5], [-1924.5, -102], DOOR[1], DOOR[2], [-1928.5, -92], [-1917, -86]],
    [DOOR[0], [-1932, -106], [-1943, -112], [-1946.5, -105.5], [-1954, -109.5], [-1972, -119.5], [-1973, -117.5], [-1972, -117], [-1982, -97.5], [-2001, -92.5], [-2000, -89], [-1979.5, -94.5], [-1969, -89.5], [-1968, -92], [-1977.5, -97], [-1968.5, -115], [-1957.5, -109.5], [-1958, -108.5], [-1943, -100.5], [-1944, -98.5], [-1942, -93], [-1949, -81], [-1950.5, -78.5], [-1964, -54.5], [-1968, -56.5], [-1974.5, -45.5], [-1978.5, -48.5], [-1984.5, -44], [-1977, -36.5], [-1962, -28], [-1960, -32], [-1961, -33], [-1959.5, -35], [-1964.5, -37.5], [-1957, -50.5], [-1961, -52.5], [-1947, -76.5], [-1945, -78.5], [-1945.5, -79], [-1938.5, -91.5], DOOR[3]],
    [[-1969.5, -95.5], [-1967.5, -94.5], [-1960.5, -107.5], [-1962.5, -108.5]], [[-1968.5, -89], [-1969.5, -87.5], [-1964.5, -84.5], [-1963.5, -86.5]], [[-1965.5, -90], [-1962, -88.5], [-1954, -104.5], [-1957, -106]], [[-1923, -87.5], [-1937.5, -61.5], [-1936.5, -61], [-1944, -47], [-1940.5, -45.5], [-1933, -59.5], [-1919, -85]],
  ];
  for (const r of cabins) d.solid(GREEN, r, F - 0.1, TOP, ROOF); d.solid(GREEN, DOOR, LINTEL, TOP, ROOF);
  for (const [x, y] of [[-1947.5, -109], [-1927, -98.5]]) { const { rect } = axes([x, y], 28); d.block(GREEN, rect(-2.2, 2.2, -2.2, 2.2), F, TOP + 1.8, ROOF); }
  // The breakwater of loose stones on the sea side.
  const heap = [[-1929.5, -23.5], [-1920, -22.5], [-1916, -20], [-1916, -15.5], [-1918.5, -10.5], [-1931.5, -10], [-1939, -11], [-1958, -15], [-1971.5, -19.5], [-1982.5, -27], [-1990, -33.5], [-1994.5, -39.5], [-2003.5, -56], [-2010.5, -73], [-2013.5, -85], [-2015, -91.5], [-2016, -100], [-2014, -103], [-2010, -104], [-2007, -103.5], [-2003, -101], [-2002.5, -93], [-2003, -88], [-2000.5, -77], [-1997, -68], [-1993, -60.5], [-1984.5, -45.5], [-1977, -38], [-1966, -31], [-1956, -27.5], [-1945, -25.5]];
  d.solid("stone #746f67", heap, sea - 2, sea + 0.35); const within = ([x, y]) => { let c = false; heap.forEach((p, i) => { const q = heap[(i + 1) % heap.length]; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c; }); return c; };
  for (let x = -2016; x < -1914; x += 2) for (let y = -104; y < -9; y += 2) { const p = [x + chance(x, y) * 1.4, y + chance(y, x) * 1.4]; if (!within(p)) continue; const r = 0.75 + chance(x + 3, y) * 0.65, h = 0.7 + chance(y, x + 5) * 0.8; d.lathe(chance(x, y + 9) < 0.5 ? ROCK : "stone #6d6861", p, [[sea - 0.2, r * 1.1], [sea + h * 0.6, r], [sea + h, r * 0.45]], 5, chance(x, y)); }
  // The long pier from the beach.
  const pier = [[-1930.4, -105.1], [-1896, -175.5], [-1856.5, -253.5]], HALF = 2, walk = [];
  pier.slice(1).forEach((q, i) => { const p = pier[i], l = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.round(l / 6), at = (t, e) => [p[0] + u[0] * t - u[1] * e, p[1] + u[1] * t + u[0] * e], z = (g) => Math.max(F, d.high(g) + 0.15);
    for (let k = i ? 1 : 0; k <= n; k++) { const g = at((l * k) / n, 0); walk.push(Object.assign([...g, d.zero + z(g)], { bend: k === n })); }
    for (let k = 0; k < n; k++) { const [t0, t1] = [(l * k) / n, (l * (k + 1)) / n], [y0, y1] = [z(at(t0, 0)), z(at(t1, 0))], ring = (h) => [d.at(at(t0, HALF), y0 - h), d.at(at(t0, -HALF), y0 - h), d.at(at(t1, -HALF), y1 - h), d.at(at(t1, HALF), y1 - h)]; d.s.skin(k % 2 ? DECK : "wood #97826a", [ring(0.4), ring(0)], { base: true });
      for (const e of [-1, 1]) { d.bar(WHITE, at(t0, e * (HALF - 0.1)), y0 + 1.05, at(t1, e * (HALF - 0.1)), y1 + 1.05, 0.09); d.bar(WHITE, at(t0, e * (HALF - 0.1)), y0 + 0.55, at(t1, e * (HALF - 0.1)), y1 + 0.55, 0.06); d.bar(WHITE, at(t0, e * (HALF - 0.1)), y0, at(t0, e * (HALF - 0.1)), y0 + 1.05, 0.1); if (k % 2 === 0) d.bar(PILE, at(t0, e * 1.5), sea - 1.5, at(t0, e * 1.5), y0 - 0.3, 0.4); } } });
  // People walk on the planks: strips over the decks, and one along the pier.
  d.floors = [...floorsOver(outer, pools, d.zero + F, 28), floor(HALF, walk)]; d.gates = [[2.6, LINTEL, [-1929.9, -106.1], [-1937.3, -90.6]]];
  return d;
}

const MODELS = {
  church: [church, { id: "malmo-st-peter", name: "St. Peter's Church", building: "w28415187", far: 700, notes: "Drawn in code. The plan and the heights of the tower, nave and aisles are from OpenStreetMap, which gives 78 m to the top. The gables, windows, clocks and colors are estimated from openly licensed photos on Wikimedia Commons." }],
  hall: [hall, { id: "malmo-city-hall", name: "Malmö City Hall", building: "w52037561", far: 600, notes: "Drawn in code. The plan is from OpenStreetMap. All heights, the front by Helgo Zettervall and the colors are estimated from openly licensed photos on Wikimedia Commons. The wings behind are plain." }],
  castle: [castle, { id: "malmo-castle", name: "Malmöhus Castle", building: "r282978", replaces: ["w41181258", "w953051819", "w1189228621"], hollow: true, far: 700, notes: "Drawn in code. The plan is from OpenStreetMap. All heights and colors are estimated from openly licensed photos on Wikimedia Commons. The museum wings of 1937 are plain volumes on purpose." }],
  bath: [bath, { id: "malmo-ribersborg-bath", name: "Ribersborg Open-Air Bath", building: "r12689251", hollow: true, far: 500, notes: "Plain volumes in one color on purpose. The outlines of the cabins, decks, pools, pier and breakwater are from OpenStreetMap. Heights and colors are estimated from openly licensed photos on Wikimedia Commons." }],
};
for (const [key, [make, about]] of Object.entries(MODELS)) if (!wanted || wanted === key) { const d = make(); await d.save({ source: SELF, gates: d.gates, ...about }); if (d.floors) saveFloors(d.floors); }
