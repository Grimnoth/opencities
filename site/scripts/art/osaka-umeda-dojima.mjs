// One Dojima: Four Seasons Hotel Osaka and Brillia Tower Dojima, by Nikken Sekkei. Long side runs north to south; the real one is turned about 6 degrees.
// Two round "sails" wrap opposite corners. Their white balconies climb across the long sides, and thin glass balconies fill the rest.
import { along, mix, plus, rect, shape } from "./tools.mjs";
import { PI, chance, cos, edges, fin, flat, floor, max, min, near, pane, sin, smooth, tree, up } from "./osaka-umeda-parts.mjs";
const WHITE = "paint #f2f1ed", THIN = "paint #dcdedd", UNDER = "paint #b9bdc0", RAIL = "glass #a8c6c8", DARK = "metal #252a33", BLUE = "glass #3f678f", PALE = "glass #7ea0b8", DEEP = "glass #2a3f58";
const CANOPY = "paint #ddd6ca", BACK = "metal #96897a", LAMP = "lamp #ffc680", BRASS = "metal #b98f55", STONE = "stone #c4b094", PAVE = "stone #b9b8b2", COBBLE = "stone #8b8c8a", GREEN = "leaf #4c6b3a", LIGHT = "leaf #7f9d55";
const X = 19.5, Z = 31.8, R = 8.2, CX = -X + R, CZ = -26.4 + R, ARC = 8;
/** Floor heights, 2F to the lower roof, read off the east elevation on the posted building notice. */
export const FLOORS = [1771, 1710, 1672, 1641, 1610, 1580, 1548, 1518, 1487, 1457, 1426, 1395, 1364, 1333, 1303, 1272, 1241, 1210, 1180, 1149, 1117, 1085, 1053, 1021, 990, 958, 925, 893, 860, 828, 795, 763, 730, 697, 658, 618, 541, 507, 473, 440, 407, 373, 340, 305, 269, 234, 193, 148, 103].map((v) => (1825 - v) / 9.154);
const HOTEL = 35, TOP = FLOORS.length - 1; // the tall dark floor between the homes and the hotel
/** How far a sail reaches along a long side, and where the short side folds. */
const reach = (y) => 0.2 + 0.74 * (y / 188) ** 3, fold = (y) => along([[0, 0.33], [131, 0.33], [160, 0.42], [188, 0.6]], y);
/** Half an outline, `d` meters inside the balcony edge. The other half is the same, turned around. */
function half(y, d) {
  const f = X - 2 * X * fold(y), r = R - d, p = [[X - d, -Z + 0.92 * d], [f, -25.3 + d], [mix(f, CX, 0.5), -26.05 + d]];
  for (let i = 0; i <= ARC; i++) { const a = PI / 2 + (i / ARC) * (PI / 2); p.push([CX + r * cos(a), CZ - r * sin(a)]); }
  return [...p, [-X + d, -26.4 + 58.2 * reach(y)], [-X + d, Z - 5]];
}
const N = ARC + 6;
export const ring = (y, d) => { const h = half(y, d); return [...h, ...h.map(([x, z]) => [-x, -z])]; };
const kind = (k) => (k % N === 0 ? "wing" : k % N < N - 2 ? "sail" : k % N === N - 2 ? "rail" : "end");

function balcony(s, y, wall) {
  const o = up(ring(y, 0), y), n = up(ring(y, 0.28), y), w = up(ring(y, wall), y), m = o.length, at = (p, h) => [p[0], p[1] + h, p[2]], roof = y === FLOORS[TOP];
  for (let k = 0; k < m; k++) {
    const q = (k + 1) % m, t = kind(k), lo = t === "sail" ? -0.42 : t === "wing" ? -0.5 : -0.38;
    if (t === "sail" && !roof) {
      s.quad(WHITE, at(o[k], lo), at(o[q], lo), at(o[q], 0.72), at(o[k], 0.72)); s.quad(WHITE, at(o[k], 0.72), at(o[q], 0.72), at(n[q], 0.72), at(n[k], 0.72));
      s.quad(UNDER, at(n[q], 0), at(n[k], 0), at(n[k], 0.72), at(n[q], 0.72)); s.quad(THIN, n[k], n[q], w[q], w[k]);
      if (k % N === 1) s.quad(WHITE, at(n[k], lo), at(o[k], lo), at(o[k], 0.72), at(n[k], 0.72)); if (k % N === N - 3) s.quad(WHITE, at(o[q], lo), at(n[q], lo), at(n[q], 0.72), at(o[q], 0.72));
    } else {
      const v = roof ? -1.05 : lo; s.quad(roof || t === "wing" ? WHITE : THIN, at(o[k], v), at(o[q], v), o[q], o[k]); if (!roof) s.quad(THIN, o[k], o[q], w[q], w[k]);
    }
    s.quad(UNDER, at(w[k], roof ? -1.05 : lo), at(w[q], roof ? -1.05 : lo), at(o[q], roof ? -1.05 : lo), at(o[k], roof ? -1.05 : lo));
    if (roof || y === FLOORS[HOTEL] || t === "sail") continue;
    const e = edges([[o[k][0], o[k][2]], [o[q][0], o[q][2]]])[0];
    if (t === "rail") { pane(s, RAIL, e, 0.1, e.l - 0.1, y + 0.04, y + 1.02, -0.12); s.quad(RAIL, e.at(e.l - 0.1, y + 0.04, -0.14), e.at(0.1, y + 0.04, -0.14), e.at(0.1, y + 1.02, -0.14), e.at(e.l - 0.1, y + 1.02, -0.14)); }
    else { for (const h of [0.36, 0.68, 1.02]) pane(s, DARK, e, 0, e.l, y + h, y + h + 0.08, -0.15); for (let i = 0; i <= near(e.l / 2.4); i++) { const a = min(e.l - 0.08, (i * e.l) / near(e.l / 2.4)); pane(s, DARK, e, a, a + 0.08, y, y + 1.1, -0.14); } }
  }
}
/** The wall behind the balconies: dark metal with blue windows. */
function wall(s, i, deep) {
  const y0 = FLOORS[i], y1 = FLOORS[i + 1], a = ring(y0, deep);
  s.skin(DARK, [up(a, y0), up(a, y1)], { cap: false });
  const tall = i === HOTEL, lowest = tall ? y0 + 0.4 : y0 + 0.12;
  edges(a).forEach((w, k) => {
    if (i === TOP - 1 && k % N >= N - 3) return; // the top floor is closed on the long sides
    const n = max(1, near(w.l / (tall ? 2.6 : 2.9))), p = w.l / n, joined = w.l < 2;
    for (let c = 0; c < n; c++) {
      if (tall && !joined && c % 2) continue; const pier = !joined && !tall && c % 3 === 2, v = chance(i, c, k), m = v < 0.16 ? PALE : v < 0.42 ? DEEP : BLUE;
      pane(s, tall ? DEEP : m, w, c * p + (joined ? 0.05 : 0.12), (c + 1) * p - (joined ? 0.05 : pier ? 1.05 : 0.12), lowest, y1 - 0.55, 0.06);
    }
  });
}

/** The leaf-shaped upper roof, 195 m, and the lower roof with its pad. */
function roofs(s) {
  const y = FLOORS[TOP], top = 195, o = ring(y, 0), n = ring(y, 1.35), lid = (m, p, h) => s.skin(m, [up(p, h)]);
  o.forEach((p, k) => { const q = (k + 1) % o.length; s.quad(WHITE, ...[p, o[q], n[q], n[k]].map(([x, z]) => [x, y, z])); s.quad(UNDER, [n[q][0], y - 1.2, n[q][1]], [n[k][0], y - 1.2, n[k][1]], [n[k][0], y, n[k][1]], [n[q][0], y, n[q][1]]); });
  lid(COBBLE, n, y - 1.2);
  // Beams and machines on the lower deck.
  for (let z = -23; z < 25; z += 4) { const e = along([[-23, 17], [25, 17.6]], z), w = z < -7 ? -16 : along([[-7, 4.5], [5, 6], [17, 3.5], [25, -3]], z); s.bar(WHITE, [w, y - 0.45, z], [e, y - 0.45, z], 0.4, 0.7); }
  for (const [x, z, w, d, h] of [[13.5, 0, 5, 7, 2.2], [12, 11, 6, 6, 1.8], [10, 19.5, 5, 4, 2], [-10, -14, 6, 5, 2], [-14, -20.5, 4, 4, 1.4]]) { s.box(THIN, x, z, w, d, y - 1.2, y + h - 1.6); for (let i = 0; i < 3; i++) s.box(DARK, x - w / 3 + (i * w) / 3, z, w / 5, d * 0.7, y + h - 1.6, y + h - 1.5); }
  s.box(PAVE, 7, -17.5, 14, 13, y - 1.2, y + 0.35); s.box(DARK, 7, -17.5, 15, 14, y - 0.5, y - 0.2);
  const pad = (r) => Array.from({ length: 28 }, (_, i) => [7 + r * cos((i / 28) * 2 * PI), -17.5 - r * sin((i / 28) * 2 * PI)]), c1 = pad(5), c2 = pad(4.6); c1.forEach((p, k) => { const q = (k + 1) % 28; s.quad(WHITE, ...[p, c1[q], c2[q], c2[k]].map(([x, z]) => [x, y + 0.38, z])); });
  // The leaf. Counterclockwise from its sharp southwest tip.
  const mid = [0, 12], leaf = [[-X, Z], ...smooth([[-X, Z], [-6, 26.6], [1.9, 17.5], [4.6, 5], [3.4, -7.2]], 3).slice(1), [-13, -7.2], [-16.8, -6], [-19, -3], [-X, 0.5], [-X, 16]];
  const inside = (d) => leaf.map((p, k) => { const a = leaf[(k + leaf.length - 1) % leaf.length], b = leaf[(k + 1) % leaf.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...u), h = Math.hypot(...v), n = [u[1] / l + v[1] / h, -u[0] / l - v[0] / h], g = Math.hypot(...n) || 1, c = (u[1] / l) * (n[0] / g) - (u[0] / l) * (n[1] / g); return [p[0] + (n[0] / g) * min(d / max(c, 0.3), 3 * d), p[1] + (n[1] / g) * min(d / max(c, 0.3), 3 * d)]; });
  const wallRing = inside(1.7), rim = inside(1.4), low = top - 1.35;
  s.skin(DARK, [up(wallRing, y - 1.2), up(wallRing, low)], { cap: false });
  edges(wallRing).forEach((w, k) => { const n = max(1, near(w.l / 2.6)), p = w.l / n; for (let i = 0; i < n; i++) { const [, , z] = w.at((i + 0.5) * p, 0); if (z > 8 || w.at(0, 0)[0] < -15) pane(s, chance(k, i) < 0.3 ? DEEP : BLUE, w, i * p + 0.1, (i + 1) * p - 0.1, y + 0.6, low - 0.4, 0.06); } });
  leaf.forEach((p, k) => { const q = (k + 1) % leaf.length, v = (r, i, h) => [r[i][0], h, r[i][1]]; s.quad(WHITE, v(leaf, k, low), v(leaf, q, low), v(leaf, q, top), v(leaf, k, top)); s.quad(WHITE, v(leaf, k, top), v(leaf, q, top), v(rim, q, top), v(rim, k, top)); s.quad(UNDER, v(wallRing, k, low), v(wallRing, q, low), v(leaf, q, low), v(leaf, k, low)); s.quad(UNDER, v(rim, q, 191.6), v(rim, k, 191.6), v(rim, k, top), v(rim, q, top)); });
  lid(COBBLE, rim, 191.6);
  for (const [z, a, b] of [[-3, -16.6, 2], [2, -18, 3], [7, -18, 2.7], [12, -18, 1.8], [17, -18, 0], [22, -18, -4]]) s.bar(WHITE, [a, top - 0.4, z], [b, top - 0.4, z], 0.35, 0.8);
  s.skin(DARK, [191.6, 194.6].map((h) => up(Array.from({ length: 16 }, (_, i) => [-8 + 4.4 * cos((i / 16) * 2 * PI), 4.5 - 2.7 * sin((i / 16) * 2 * PI)]), h))); s.box(RAIL, -10, 14.5, 6, 3.6, 191.6, 194);
  for (const [x, z, w] of [[-14.5, 20, 5], [-11, 22.5, 3], [-5, 13, 2.6]]) s.box(GREEN, x, z, w, 1.8, 191.6, 192.9);
}

/** A sloped canopy: a top outline, a smaller one below, slats on its face. */
function canopy(s, top, low, y1, y0, faces, step = 0.55) {
  s.skin(faces.length ? BACK : WHITE, [low.map(([x, z], i) => [x, y0[i], z]), up(top, y1)], { cap: false }); s.skin(faces.length ? CANOPY : WHITE, [up(top, y1)]);
  for (let i = 1; i + 1 < low.length; i++) s.tri(CANOPY, ...[0, i + 1, i].map((k) => [low[k][0], y0[k], low[k][1]]));
  for (const k of faces) { const q = (k + 1) % top.length, a = [low[k][0], y0[k], low[k][1]], b = [low[q][0], y0[q], low[q][1]], c = [top[k][0], y1, top[k][1]], d = [top[q][0], y1, top[q][1]], l = Math.hypot(d[0] - c[0], d[2] - c[2]), n = near(l / step), g = (p, r, t) => p.map((v, i) => v + (r[i] - v) * t), o = [(d[2] - c[2]) / -l, 0, (d[0] - c[0]) / l].map((v) => v * 0.1);
    const face = (t0, t1, h0, h1) => { const e = (t, h) => plus(g(g(a, b, t), g(c, d, t), h), o); s.quad(CANOPY, e(t0, h0), e(t1, h0), e(t1, h1), e(t0, h1)); };
    for (let i = 0; i < n; i++) face((i + 0.18) / n, (i + 0.8) / n, 0.05, 0.93); face(0, 1, 0.92, 1); face(0, 1, 0, 0.06); }
}

function base(s) {
  const y2 = FLOORS[0], y3 = FLOORS[1], y4 = FLOORS[2], hall = [[14.6, -29.4], [-3, -26.6], ...half(0, 1.3).slice(3, 12), [-18.2, 28.5], [-14.6, 28.2], [3, 26.4], ...half(0, 1.3).slice(3, 12).map(([x, z]) => [-x, -z]), [18.2, -26]];
  // Ground floor: tall dark-framed glass, a warm hall behind the hotel door, stone at the homes' door.
  s.skin(DARK, [up(hall, 0.1), up(hall, y2)], { cap: false });
  edges(hall).forEach((w, k) => { const n = max(1, near(w.l / 1.5)), p = w.l / n, west = w.at(0, 0)[0] < -17.5 && w.at(w.l, 0)[0] < -17.5 && w.l > 5; for (let i = 0; i < n; i++) { const [x, , z] = w.at((i + 0.5) * p, 0); if (west && z > -4) { if (i % 2) pane(s, DEEP, w, i * p + 0.05, (i + 1) * p - 0.05, 0.3, y2 - 0.6, 0.05); continue; } const home = z > 25 && x < 2, warm = z < -25 && x > 1; pane(s, home ? STONE : warm && i % 3 !== 1 ? LAMP : chance(k, i) < 0.3 ? BLUE : DEEP, w, i * p + 0.07, (i + 1) * p - 0.07, 0.25, home ? 3.7 : y2 - 0.6, 0.06); if (warm && i % 3 === 1) for (const t of [i * p, (i + 0.5) * p, (i + 1) * p]) fin(s, BRASS, w, t, 0.12, 0.1, 3.6, 0, 0.25); } });
  { const w = edges([[-12.4, 28.05], [-9.2, 27.6]])[0]; pane(s, LAMP, w, -0.9, w.l + 0.9, 0.12, 3.3, 0.3); pane(s, BRASS, w, 0.35, w.l - 0.35, 0.12, 3.3, 0.34); pane(s, DARK, w, w.l / 2 - 0.03, w.l / 2 + 0.03, 0.12, 3.3, 0.38); }
  // The white band at 2F, the glass above it, and the white band at 3F.
  const band = (y, a, b, thick) => { const o = ring(0, a), w = ring(0, b); s.skin(UNDER, [up(w, y - thick * 0.6), up(o, y - thick * 0.6)], { cap: false }); s.skin(WHITE, [up(o, y - thick * 0.6), up(o, y + thick * 0.4), up(w, y + thick * 0.4)], { cap: false }); };
  band(y2, 0.3, 2.4, 1.5); band(y3, 0, 2.4, 1.35);
  { const g = ring(0, 2.2); s.skin(DARK, [up(g, y2 - 0.6), up(g, y4)], { cap: false }); edges(g).forEach((w, k) => { const n = max(1, near(w.l / 1.6)), p = w.l / n; for (let i = 0; i < n; i++) pane(s, chance(k, i, 3) < 0.1 ? PALE : chance(k, i, 4) < 0.75 ? DEEP : BLUE, w, i * p + 0.06, (i + 1) * p - 0.06, y2 + 0.6, y3 - 0.85, 0.05); if (w.l > 2) for (let t = 0.3; t < w.l - 0.2; t += 0.75) pane(s, DEEP, w, t, t + 0.2, y3 + 0.6, y4 - 0.6, 0.12); }); }
  // Hotel canopy: deepest and sharpest at the northeast, thin toward the west.
  const t = [[25.8, -40.2], [-6, -37.8], [-15.5, -34.2], [-20, -27], [-19.2, -14], [19.4, -14], [22.6, -24]];
  const l = [[23.6, -38], [-6, -36.6], [-14.6, -33.2], [-19, -26.6], [-18.6, -14], [18.7, -14], [21.2, -23.6]];
  canopy(s, t, l, 6.5, [3.9, 4.3, 4.9, 5.4, 5.6, 4.9, 4.2], [0, 1, 2, 6, 5]);
  for (let i = 0; i < 9; i++) s.box(i % 3 ? GREEN : LIGHT, 21 - i * 3.1, -37.6 + i * 0.12 + 0.3 * chance(i, 5), 2.6, 1.7, 6.5, 7.2 + 0.9 * chance(i, 6));
  for (let i = 0; i < 5; i++) s.box(i % 2 ? GREEN : LIGHT, 23.2 - i * 0.6, -35 + i * 2.8, 1.3, 2.3, 6.5, 7.1 + 0.8 * chance(i, 7));
  for (let i = 0; i < 5; i++) s.box(LAMP, 15 - i * 4.4, -33.6 + i * 0.1, 0.5, 0.5, 4.2 + i * 0.14, 4.3 + i * 0.14 + 0.12);
  // The homes' canopy at the southwest.
  const u = [[-21.6, 38.2], [-3, 33.4], [6, 31.6], [6, 26], [-18, 26], [-20.6, 28]], v = u.map(([x, z]) => [x * 0.94 - 0.2, z - (z > 31 ? 0.9 : 0)]); canopy(s, u, v, 5, [3.8, 4, 4.3, 4.3, 4.2, 4], []);
  // Ground: pale paving, dark cobbled drives, planters and trees.
  const site = [[-24.3, 42.6], [24.2, 42.6], [27.4, -42], [-24.3, -42]]; s.skin(PAVE, [up(site, 0), up(site, 0.1)]);
  for (const [x, z, w, d] of [[2, -35.5, 34, 5.5], [-9, 34, 24, 6], [-21.6, 4, 4, 62]]) s.box(COBBLE, x, z, w, d, 0.1, 0.14);
  const beds = [[23.4, -8.5, 3, 11], [22.6, 6, 3, 16], [22, 25, 3, 15], [-4, -40.2, 20, 2.4], [14, -40.9, 8, 1.6], [13.5, 37.5, 14, 3], [-18.8, 40, 8.6, 3.2], [-3.4, 39.2, 8, 3.2]];
  for (const [x, z, w, d] of beds) { s.box(DARK, x, z, w, d, 0.1, 0.65); s.box(GREEN, x, z, w - 0.5, d - 0.5, 0.65, 0.95); const long = max(w, d), n = near(long / 3.1); for (let i = 0; i < n; i++) { const g = -long / 2 + (i + 0.5) * (long / n), a = w > d ? x + g : x, b = w > d ? z : z + g, k = chance(a, b); tree(s, a + (k - 0.5) * 0.8, b, 0.65, 4.4 + 2.6 * k, k < 0.5 ? [GREEN, LIGHT, BACK] : [LIGHT, GREEN, BACK]); s.box(k < 0.4 ? LIGHT : GREEN, a + (w > d ? 1.4 : 0.5), b + (w > d ? 0.3 : 1.4), 1.1, 1, 0.9, 1.4 + 0.5 * k); } }
}

export function oneDojima() {
  const s = shape(); base(s);
  for (let i = 2; i <= TOP; i++) { balcony(s, FLOORS[i], 2); if (i < TOP) wall(s, i, i === HOTEL ? 2.5 : 2); }
  roofs(s); return s;
}
