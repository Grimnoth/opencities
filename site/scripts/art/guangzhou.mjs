// Draws six landmarks of Guangzhou.
//   node site/scripts/art/guangzhou.mjs tower .cache/tower.glb     (or cathedral, hall, chen, zhenhai, pagoda)
// Plans and turns come from OpenStreetMap, in meters east and north of the spot in SPOTS. Sizes that no outline or source gives are estimates.
// Colors, windows and floors were compared with openly licensed photos on Wikimedia Commons. They are listed in SOURCES.md of places/cn/guangzhou.
// The Canton Tower is young, so it is only a plain shape: its two ovals, the straight lines between them and the mast.
import { writeFileSync } from "node:fs";
import { glb, mix, shape } from "./tools.mjs";

export const SPOTS = { tower: "23.10894, 113.31914", cathedral: "23.11737, 113.25473", hall: "23.1357, 113.2599", chen: "23.12995, 113.24006", zhenhai: "23.14059, 113.26025", pagoda: "23.1309, 113.2547" };
const { PI, cos, sin, abs, max, min, hypot } = Math, [, , which, file] = process.argv, s = shape(), at = (e, n, y) => [e, y, -n];
/** A frame of its own for each building: `u` to its right and `v` to its back, turned by `deg` from east. */
const frame = (e, n, deg) => { const a = (deg * PI) / 180, c = cos(a), d = sin(a); return (u, v, y) => at(e + u * c - v * d, n + u * d + v * c, y); };
const turned = (m, C, u, v, list, sides = 12, { flute = 0, turn = 0 } = {}) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn, q = max(r, 0.02) * (flute && i % 2 ? 1 - flute : 1); return C(u + q * cos(a), v + q * sin(a), y); })), { base: true });
const block = (m, C, u0, u1, v0, v1, y0, y1) => s.skin(m, [y0, y1].map((y) => [C(u0, v0, y), C(u1, v0, y), C(u1, v1, y), C(u0, v1, y)]), { base: true });
const both = (m, ...p) => { s.quad(m, ...p); s.quad(m, ...[...p].reverse()); };
const DARK = "paint #3a3532", GLASS = "glass #53656f";

/** A tiled roof with hips that curve and corners that lift. It covers `w` by `d` meters (halves), rises to `top` over a hole of `iw` by `id`, and has a pale soffit. */
function hips(m, C, u, v, w, d, iw, id, y0, top, { lift = 0.7, rib = "" } = {}) {
  const N = 10, K = 5, side = [], edge = (a, b) => Array.from({ length: N }, (_, i) => mix(a, b, i / N));
  const ringAt = (t) => { const W = mix(w, iw, t), D = mix(d, id, t), y = mix(y0, top, t ** 1.35), p = [...edge(-1, 1).map((k) => [k, -1]), ...edge(-1, 1).map((k) => [1, k]), ...edge(1, -1).map((k) => [k, 1]), ...edge(1, -1).map((k) => [-1, k])]; return p.map(([a, b]) => C(u + a * W, v + b * D, y + lift * (1 - t) ** 3 * min(abs(a), abs(b)) ** 7)); };
  for (let k = 0; k <= K; k++) side.push(ringAt(k / K));
  s.skin(m, side, { cap: iw > 0.2 && id > 0.2 });
  const e = side[0], low = e.map(([x, y, z]) => [x, y - 0.35, z]); for (let i = 0; i < e.length; i++) { const j = (i + 1) % e.length; s.quad("paint #8c4a34", low[i], low[j], e[j], e[i]); }
  s.quad("paint #7d6a55", C(u - w, v + d, y0 - 0.2), C(u + w, v + d, y0 - 0.2), C(u + w, v - d, y0 - 0.2), C(u - w, v - d, y0 - 0.2));
  if (rib) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0; k < K; k++) { const q = (t) => { const p = C(u + a * mix(w, iw, t), v + b * mix(d, id, t), mix(y0, top, t ** 1.35) + lift * (1 - t) ** 3 + 0.12); return p; }; s.bar(rib, q(k / K), q((k + 1) / K), 0.36); }
}
/** The gable roof above, with its ridge along `u` or along `v`. */
function gable(m, C, u, v, w, d, y0, top, { wall = "paint #a5402f", ridge = "", alongV = false, over = 0 } = {}) {
  const p = (a, b, y) => (alongV ? C(u - b, v + a, y) : C(u + a, v + b, y)), K = 4, h = (t) => mix(y0, top, t ** 1.25);
  for (const k of [-1, 1]) { for (let i = 0; i < K; i++) { const [t0, t1] = [i / K, (i + 1) / K], q = [p(-w - over, k * d * (1 - t0), h(t0)), p(w + over, k * d * (1 - t0), h(t0)), p(w + over, k * d * (1 - t1), h(t1)), p(-w - over, k * d * (1 - t1), h(t1))]; if (k > 0) q.reverse(); s.quad(m, ...q); if (over) s.quad(m, ...[...q].reverse().map(([x, y, z]) => [x, y - 0.25, z])); const e = [p(k * w, -d * (1 - t0), h(t0)), p(k * w, d * (1 - t0), h(t0)), p(k * w, d * (1 - t1), h(t1)), p(k * w, -d * (1 - t1), h(t1))]; if (k < 0) e.reverse(); s.quad(wall, ...e); } }
  if (ridge) { s.bar(ridge, p(-w - over, 0, top + 0.3), p(w + over, 0, top + 0.3), 0.7); for (const k of [-1, 1]) s.bar(ridge, p(k * (w + over - 0.3), 0, top + 0.3), p(k * (w + over + 0.2), 0, top + 1.5), 0.55); }
}
const columns = (m, C, list, y0, y1, r) => { for (const [u, v] of list) turned(m, C, u, v, [[y0, r * 1.25], [y0 + 0.5, r], [y1, r * 0.94]], 10); };

const draw = {
  tower() {
    const oval = (a, b, deg, c) => (t) => { const k = (deg * PI) / 180, x = a * cos(t - k), y = b * sin(t - k); return [c[0] + x * cos(k) - y * sin(k), c[1] + x * sin(k) + y * cos(k)]; }, foot = oval(39.5, 31, 122, [1.2, 8.4]), head = oval(25, 18.8, 90, [0.5, 8.2]), TURN = (118 * PI) / 180, TOP = 454, n = 24;
    const spot = (i, y, out = 0) => { const t = (i / n) * 2 * PI, a = foot(t), b = head(t + TURN), k = y / TOP, e = mix(a[0], b[0], k) - 0.8, m = mix(a[1], b[1], k) - 8.3, l = 1 + out / hypot(e, m); return at(0.8 + e * l, 8.3 + m * l, y); };
    const rows = Array.from({ length: 40 }, (_, k) => (k / 39) * TOP); s.skin("glass #8fa3ad", rows.map((y) => Array.from({ length: n * 2 }, (_, i) => spot(i / 2, y))));
    for (let i = 0; i < n; i++) for (let k = 0; k < 13; k++) s.bar("lamp #e9ecec", spot(i, (k / 13) * TOP, 0.35), spot(i, ((k + 1) / 13) * TOP, 0.35), k < 7 ? 1.5 : 1.1);
    const C = frame(0.5, 8.6, 0); turned("lamp #d5d9dc", C, 0, 0, [[454, 5.4], [484, 5], [484.2, 4], [514, 3.4]], 12); turned("lamp #e3e6e8", C, 0, 0, [[514, 2.2], [534, 1.6], [567, 1], [600, 0.35]], 8);
  },

  // Granite, with two towers over the south front.
  cathedral() {
    const STONE = "ashlar #9d8a70", TRIM = "stone #a8967b", SHUTTER = "wood #6e3428", TILE = "slate #6f665f", C = frame(-0.9, 11.5, 5.6), F = -44.6;
    const pane = (m, u, v, [nu, nv], wide, y0, y1) => { const w = wide / 2, p = (q, y) => C(u + nu * 0.12 - nv * q, v + nv * 0.12 + nu * q, y); s.quad(m, p(-w, y0), p(w, y0), p(w, y1 - w * 1.4), p(-w, y1 - w * 1.4)); s.tri(m, p(-w, y1 - w * 1.4), p(w, y1 - w * 1.4), p(0, y1)); };
    const spike = (u, v, y0, y1, r) => turned(TRIM, C, u, v, [[y0, r], [mix(y0, y1, 0.55), r * 0.9], [mix(y0, y1, 0.57), r * 1.2], [mix(y0, y1, 0.62), r * 0.7], [y1, 0.04]], 4, { turn: PI / 4 });
    const pitched = (u0, u1, v0, v1, y0, y1) => { if (abs(u1 - u0) < abs(v1 - v0)) { const m = (u0 + u1) / 2; s.quad(TILE, C(u1, v0, y0), C(u1, v1, y0), C(m, v1, y1), C(m, v0, y1)); s.quad(TILE, C(u0, v1, y0), C(u0, v0, y0), C(m, v0, y1), C(m, v1, y1)); s.tri(STONE, C(u0, v0, y0), C(u1, v0, y0), C(m, v0, y1)); s.tri(STONE, C(u1, v1, y0), C(u0, v1, y0), C(m, v1, y1)); } else { const m = (v0 + v1) / 2; s.quad(TILE, C(u0, v0, y0), C(u1, v0, y0), C(u1, m, y1), C(u0, m, y1)); s.quad(TILE, C(u1, v1, y0), C(u0, v1, y0), C(u0, m, y1), C(u1, m, y1)); s.tri(STONE, C(u1, v0, y0), C(u1, v1, y0), C(u1, m, y1)); s.tri(STONE, C(u0, v1, y0), C(u0, v0, y0), C(u0, m, y1)); } };
    // Low aisles, a high nave and a crossing.
    block(STONE, C, -14.4, 14.4, -34, 10, 0, 11); for (const k of [-1, 1]) { const q = [C(k * 14.4, -34, 11), C(k * 14.4, 10, 11), C(k * 5.7, 10, 15), C(k * 5.7, -34, 15)]; if (k < 0) q.reverse(); s.quad(TILE, ...q); }
    block(STONE, C, -5.7, 5.7, -36, 17, 0, 21.5); pitched(-5.9, 5.9, -36, 17, 21.5, 28.2);
    block(STONE, C, -17.3, 17.3, -4.7, 4.7, 0, 21.5); pitched(-17.3, 17.3, -4.9, 4.9, 21.5, 28.2);
    for (const k of [-1, 1]) {
      pane(GLASS, k * 17.3, 0, [k, 0], 5.6, 9, 19); pane(DARK, k * 17.3, 0, [k, 0], 2.6, 0, 5.5); for (const v of [-4.7, 4.7]) spike(k * 17.3, v, 0, 29, 0.95);
      for (let i = 0; i < 5; i++) { const v = -30.5 + i * 5.6; pane(GLASS, k * 14.4, v, [k, 0], 2.3, 3, 9.6); pane(GLASS, k * 5.7, v, [k, 0], 2.5, 15.6, 20.8); spike(k * 14.9, v + 2.8, 0, 17.5, 0.85); s.bar(TRIM, C(k * 14.7, v + 2.8, 13.6), C(k * 5.8, v + 2.8, 19.6), 0.55); }
    }
    // The rounded east end, which points north here, with its low ring of chapels.
    { const half = (r, y0, y1, tip) => { const ring = (q, y) => Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * PI; return C(q * cos(t), 13 + q * sin(t), y); }).concat([C(-q, 6, y), C(q, 6, y)]); s.skin(STONE, [ring(r, y0), ring(r, y1)]); s.skin(TILE, [ring(r + 0.2, y1), ring(tip[0], tip[1])]); }; half(14, 0, 9, [6, 13]); half(5.9, 9, 21.5, [0.3, 28]); for (let i = 0; i < 7; i++) { const t = ((i + 0.5) / 7) * PI; pane(GLASS, 13.86 * cos(t), 13 + 13.86 * sin(t), [cos(t), sin(t)], 2.2, 2.5, 8); if (i % 2) pane(GLASS, 5.85 * cos(t), 13 + 5.85 * sin(t), [cos(t), sin(t)], 1.6, 13, 20.5); spike(14.6 * cos((i / 7) * PI), 13 + 14.6 * sin((i / 7) * PI), 0, 13.5, 0.7); } }
    // The front: three doors under gables, a round window, and the towers with their stone spires.
    block(STONE, C, -5.4, 5.4, F, -34, 0, 27); for (const [u, w, h] of [[0, 4.6, 8.5], [-10.2, 3.2, 6.8], [10.2, 3.2, 6.8]]) { pane(TRIM, u, F - 0.05, [0, -1], w + 1.8, 0, h + 2.4); pane(SHUTTER, u, F - 0.2, [0, -1], w, 0, h); }
    const disc = (m, r, y, out) => { for (let i = 0; i < 20; i++) { const p = (k) => C(r * cos((k / 20) * 2 * PI), F - out, y + r * sin((k / 20) * 2 * PI)); s.tri(m, C(0, F - out, y), p(i), p(i + 1)); } }; disc(TRIM, 4.1, 17.2, 0.1); disc("glass #5b524b", 3.4, 17.2, 0.2); for (let i = 0; i < 8; i++) s.bar(TRIM, C(0, F - 0.25, 17.2), C(3.4 * cos((i / 4) * PI), F - 0.25, 17.2 + 3.4 * sin((i / 4) * PI)), 0.24);
    s.tri(STONE, C(-5.4, F, 27), C(5.4, F, 27), C(0, F, 33)); s.tri(STONE, C(5.4, F + 0.8, 27), C(-5.4, F + 0.8, 27), C(0, F + 0.8, 33)); s.bar(TRIM, C(0, F + 0.4, 32.5), C(0, F + 0.4, 36), 0.35); s.bar(TRIM, C(-0.9, F + 0.4, 34.9), C(0.9, F + 0.4, 34.9), 0.35);
    for (const k of [-1, 1]) { const u = k * 10.2, v = F + 5; block(STONE, C, u - 4.8, u + 4.8, F, F + 10, 0, 36);
      for (const y of [12, 23.5, 35.4]) block(TRIM, C, u - 5.1, u + 5.1, F - 0.3, F + 10.3, y, y + 0.6);
      for (const [nu, nv] of [[0, -1], [k, 0], [0, 1], [-k, 0]]) { const e = [u + nu * 4.8, v + nv * 5]; if (nv < 0 || nu === k) pane(SHUTTER, e[0], e[1], [nu, nv], 2.6, 13.6, 21.6); for (const q of [-1.6, 1.6]) pane(SHUTTER, e[0] - nv * q, e[1] + nu * q, [nu, nv], 1.7, 25.5, 34); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) spike(u + a * 4.7, v + b * 4.9, 0, 42.5, 1);
      turned(STONE, C, u, v, [[36, 4.4], [40, 3.9]], 8, { turn: PI / 8 }); turned(TRIM, C, u, v, [[40, 3.9], [57, 0.25]], 8, { turn: PI / 8 }); for (let i = 0; i < 4; i++) { const t = (i / 2) * PI; pane(DARK, u + 3.5 * cos(t), v + 3.5 * sin(t), [cos(t), sin(t)], 1.5, 37, 41); }
      s.bar(TRIM, C(u, v, 56.6), C(u, v, 58.5), 0.3); s.bar(TRIM, C(u - 0.6, v, 57.8), C(u + 0.6, v, 57.8), 0.3); }
  },

  // An eight-sided hall between four wings with double roofs of blue tiles.
  hall() {
    const C = frame(-54.6, 52.5, -3.17), BLUE = "slate #2f4a74", RIB = "paint #40608f", WALL = "paint #c6a878", BASE = "stone #cfc9bd", RED = "paint #a63a2c", GOLD = "gold #d3a03a";
    const oct = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI + PI / 8; return C(r * cos(a), r * sin(a), y); });
    block(BASE, C, -33, 33, -20.5, 20.5, 0, 1.4); block(BASE, C, -20.5, 20.5, -37.5, 37.5, 0, 1.4); s.skin(WALL, [oct(32, 1.4), oct(32, 13)]);
    // The wings: walls, windows, a low roof all around and a high one with its gables.
    const wing = (deg, wide, reach, front) => { const D = (u, v, y) => { const a = (deg * PI) / 180; return C(u * cos(a) - v * sin(a), u * sin(a) + v * cos(a), y); };
      block(WALL, D, -wide, wide, -reach + (front ? 5.5 : 2.4), -12, 1.4, 20.5); hips(BLUE, D, 0, -reach / 2 - 6, wide + 2, reach / 2 - 4, wide - 1.6, reach / 2 - 8, 12.4, 15.6, { lift: 1, rib: RIB });
      hips(BLUE, D, 0, -reach / 2 - 4, wide + 0.6, reach / 2 - 5, wide - 4.4, reach / 2 - 7.8, 19.2, 22, { lift: 1.1, rib: RIB }); gable(BLUE, D, 0, -reach / 2 - 4, reach / 2 - 7.8, wide - 4.4, 22, 27, { alongV: true, wall: WALL, ridge: RIB });
      const f = -reach + (front ? 5.4 : 2.3); for (let i = -2; i <= 2; i++) { const u = i * (wide / 2.9); s.quad(i % 2 || !front ? GLASS : DARK, D(u - 1.5, f, 2), D(u + 1.5, f, 2), D(u + 1.5, f, 10), D(u - 1.5, f, 10)); s.quad(RED, D(u - 1.9, f - 0.05, 10.2), D(u + 1.9, f - 0.05, 10.2), D(u + 1.9, f - 0.05, 11.6), D(u - 1.9, f - 0.05, 11.6)); }
      for (let i = -3; i <= 3; i++) s.quad(GLASS, D(i * 3.9 - 1.2, f, 16.4), D(i * 3.9 + 1.2, f, 16.4), D(i * 3.9 + 1.2, f, 18.6), D(i * 3.9 - 1.2, f, 18.6));
      if (front) { columns(RED, D, Array.from({ length: 8 }, (_, i) => [-wide + 1.6 + (i * (2 * wide - 3.2)) / 7, -reach + 1.6]), 1.4, 12.2, 0.62); for (let i = 0; i < 6; i++) block(BASE, D, -16, 16, -reach - 3.4 + i * 0.5, -reach + 1, i * 0.23, (i + 1) * 0.23); block("paint #20386e", D, -4.6, 4.6, -reach + 0.4, -reach + 0.9, 15.2, 18.6); }
    };
    wing(0, 20, 36.5, true); wing(180, 20, 36.5, false); wing(90, 20, 32, false); wing(-90, 20, 32, false);
    // The drum and the great roof with a gilded knob.
    s.skin(WALL, [oct(22.6, 13), oct(22.6, 24.6)]); s.skin(RED, [oct(22.6, 24.6), oct(22.6, 31)]); for (let i = 0; i < 8; i++) { const a = (i / 4) * PI, r = 22.6 * cos(PI / 8) + 0.1; for (const q of [-5.4, -1.8, 1.8, 5.4]) { const p = (d, y) => C(r * cos(a) - (q + d) * sin(a), r * sin(a) + (q + d) * cos(a), y); s.quad(GLASS, p(-1.2, 25.5), p(1.2, 25.5), p(1.2, 29.6), p(-1.2, 29.6)); } }
    const K = 7, lifted = (t) => { const r = mix(27, 0.9, t), y = mix(30.6, 46, t ** 1.4); return Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * 2 * PI + PI / 8, k = i % 4, q = (r * cos(PI / 8)) / cos((k / 4) * (PI / 4) - PI / 8); return C(q * cos(a), q * sin(a), y + (k ? 0 : 1.3 * (1 - t) ** 3)); }); }, rows = Array.from({ length: K + 1 }, (_, k) => lifted(k / K));
    s.skin(BLUE, rows); s.quad("paint #7d6a55", C(-19, 19, 30.5), C(19, 19, 30.5), C(19, -19, 30.5), C(-19, -19, 30.5)); for (let i = 0; i < 32; i++) { const j = (i + 1) % 32, d = ([x, y, z]) => [x, y - 0.6, z]; s.quad(RED, d(rows[0][i]), d(rows[0][j]), rows[0][j], rows[0][i]); s.quad("paint #7d6a55", ...[d(rows[0][j]), d(rows[0][i]), C(0, 0, 31), C(0, 0, 31)].slice(0, 3), C(0, 0, 31)); } for (let i = 0; i < 32; i += 4) for (let k = 0; k < K; k++) s.bar(RIB, rows[k][i], rows[k + 1][i], 0.6);
    turned(GOLD, C, 0, 0, [[45.8, 1.3], [46.6, 1.5], [47, 0.8], [47.6, 1.15], [48.1, 0.7], [48.63, 0.05]], 12);
  },

  // Nine halls in three rows with yards between them, under ridges full of colored pottery.
  chen() {
    const C = frame(7.4, -13.2, -9.1), BRICK = "brick #8f918c", TILE = "slate #6d665d", STONE = "stone #c9c4b8", WOOD = "wood #5a3827", POT = ["paint #3f7f63", "paint #c98a35", "paint #a8483a", "paint #3f6f9c", "paint #d8c48a"];
    block(STONE, C, -41, 41, -43, 43, 0, 0.6);
    /** A hall between two brick gables, open to the yards. */
    const hall = (u, v, w, d, eave, top, front) => { for (const k of [-1, 1]) { block(BRICK, C, u + k * w - 0.35, u + k * w + 0.35, v - d, v + d, 0.6, eave); const p = (a, b, y) => C(u + k * w + a, v + b, y), h = top + 0.5; for (const f of [-1, 1]) s.tri(BRICK, ...(f > 0 ? [p(0.35, -d, eave), p(0.35, d, eave), p(0.35, 0, h)] : [p(-0.35, d, eave), p(-0.35, -d, eave), p(-0.35, 0, h)])); for (const f of [-1, 1]) s.bar(POT[2], p(0, f * d, eave + 0.2), p(0, 0, h + 0.1), 0.5); }
      const q = front ? 0.45 : 0.9; block(front ? BRICK : WOOD, C, u - w, u + w, v - d * q, v - d * q + 0.3, 0.6, eave); block(BRICK, C, u - w, u + w, v + d * 0.75, v + d * 0.75 + 0.3, 0.6, eave); for (const [e, f] of [[v - d * q - 0.05, -1], [v + d * 0.75 + 0.35, 1]]) { const c = [C(u - 1.7, e, 0.6), C(u + 1.7, e, 0.6), C(u + 1.7, e, 5.2), C(u - 1.7, e, 5.2)]; if (f > 0) c.reverse(); s.quad(DARK, ...c); }
      if (front && w > 10) for (const k of [-1, 1]) s.quad("paint #b3271f", C(u + k * 2.5 - 0.6, v - d * q - 0.06, 0.6), C(u + k * 2.5 + 0.6, v - d * q - 0.06, 0.6), C(u + k * 2.5 + 0.6, v - d * q - 0.06, 5.6), C(u + k * 2.5 - 0.6, v - d * q - 0.06, 5.6));
      const n = max(2, Math.round(w / 2.6)); columns(STONE, C, Array.from({ length: n }, (_, i) => [u - w + ((i + 0.5) * 2 * w) / n, v - d + 0.7]), 0.6, eave, 0.24);
      gable(TILE, C, u, v, w - 0.3, d, eave, top, { wall: BRICK });
      // The ridge: a base of plaster reliefs and a wall of small pottery figures, here only bands of color.
      const len = w * 2, m = Math.round(len / 1.5); block(STONE, C, u - w, u + w, v - 0.35, v + 0.35, top - 0.2, top + 0.7); for (let i = 0; i < m; i++) { const a = u - w + (i * len) / m, h = top + 1.6 + 0.35 * sin(i * 2.3) ** 2; block(POT[(i * 7 + Math.round(v)) % 5 < 0 ? 0 : abs(i * 7 + Math.round(v)) % 5], C, a, a + len / m, v - 0.25, v + 0.25, top + 0.7, h); } for (const k of [-1, 1]) s.bar(POT[2], C(u + k * (w - 0.6), v, top + 1.4), C(u + k * (w - 0.1), v, top + 3), 0.4); };
    for (const [v, d, lift, front] of [[-34, 7.4, 0, true], [2.6, 8, 1.2, false], [32.6, 8, 0.6, false]]) { hall(0, v, 13.4, d, 6.6 + lift, 11.2 + lift, front); for (const k of [-1, 1]) hall(k * 22.4, v, 7, d * 0.92, 5.8 + lift, 9.6 + lift, front); }
    // The long side wings, and the thin roofed walks across the yards.
    for (const k of [-1, 1]) { block(BRICK, C, k * 36.4 - 4, k * 36.4 + 4, -42, 42, 0.6, 5.4); gable(TILE, C, k * 36.4, 0, 42, 4.3, 5.4, 8, { alongV: true, wall: BRICK, ridge: "paint #57524b" }); for (let i = 0; i < 10; i++) for (const f of [-1, 1]) { const e = k * 36.4 + f * 4.05, v = -36 + i * 8, c = [C(e, v - 1, 1.6), C(e, v + 1, 1.6), C(e, v + 1, 4), C(e, v - 1, 4)]; if (f < 0) c.reverse(); s.quad(DARK, ...c); }
      for (const [v0, v1] of [[-26.6, -5.4], [10.6, 24.6]]) { const u = k * 14.4; columns(DARK, C, Array.from({ length: 5 }, (_, i) => [u - 1.1, mix(v0, v1, i / 4)]).concat(Array.from({ length: 5 }, (_, i) => [u + 1.1, mix(v0, v1, i / 4)])), 0.6, 3.6, 0.09); gable(TILE, C, u, (v0 + v1) / 2, (v1 - v0) / 2, 1.7, 3.6, 4.9, { alongV: true, wall: TILE }); } }
  },

  // Five floors that step back, red under green roofs.
  zhenhai() {
    const C = frame(2.65, 1.45, 2.3), GREEN = "slate #4d7a5a", RIB = "paint #3c6a4c", RED = "paint #a8402f", SAND = "stone #a04a3a", w = 14.6, d = 8.6, foot = [0, 6, 11.2, 15.8, 20], n = 5;
    for (let f = 0; f < n; f++) { const k = f * 0.75, y1 = f < 4 ? foot[f + 1] : 23.6, W = w - k, D = d - k, m = f < 2 ? SAND : RED; block(m, C, -W, W, -D, D, foot[f], y1);
      for (const [face, long] of [[-1, true], [1, true], [-1, false], [1, false]]) { if (long && face < 0 && f) continue; const c = long ? 7 : 3, L = long ? W : D; for (let i = 0; i < c; i++) { if (f < 2 && i % 2 === (long ? 0 : 1) && !(long && i === 3)) continue; const q = -L + ((i + 0.5) * 2 * L) / c, h = long ? 1 : 0.9, p = (a, y) => (long ? C(-face * (q + a), face * (D + 0.06), y) : C(face * (W + 0.06), face * (q + a), y)), door = f === 0 && long && face < 0 && i === 3; s.quad(DARK, p(-h, foot[f] + (door ? 0 : 1.6)), p(h, foot[f] + (door ? 0 : 1.6)), p(h, y1 - 1.5), p(-h, y1 - 1.5)); } }
      // The upper floors open to the south, behind red columns and a railing.
      if (f) { const g = W * 0.78, z = -D - 0.06, q = (a, b, e, h, x) => [C(a, e, h), C(b, e, h), C(b, e, x), C(a, e, x)]; s.quad(DARK, ...q(-g, g, z, foot[f] + 0.3, y1 - 1.2)); s.quad(RED, ...q(-g, g, z - 0.12, foot[f] + 0.3, foot[f] + 1.3)); for (let i = 0; i < 6; i++) { const u = mix(-g, g, i / 5); s.quad(RED, ...q(u - 0.25, u + 0.25, z - 0.1, foot[f] + 0.3, y1 - 1.2)); } }
      if (f < 4) hips(GREEN, C, 0, 0, W + 1.3, D + 1.3, W - 0.6, D - 0.6, y1 - 0.7, y1 + 0.5, { lift: 0.55, rib: RIB }); }
    hips(GREEN, C, 0, 0, w - 1.4, d - 1.4, w - 5, d - 4.4, 23, 24.6, { lift: 0.8, rib: RIB }); gable(GREEN, C, 0, 0, w - 5, d - 4.4, 24.6, 26.4, { wall: RED, ridge: RIB });
  },

  // Nine floors of eight sides that narrow toward a bronze spire, in the Temple of the Six Banyan Trees.
  pagoda() {
    const C = frame(3.2, 4.9, 33), ring = (r, y, up = 0) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, q = i % 2 ? r * cos(PI / 8) : r; return C(q * cos(a), q * sin(a), y + (i % 2 ? 0 : up)); }), GREEN = "slate #56705a", WHITE = "paint #e2dccd", RED = "paint #853c30", n = 9; let y = 1.2; s.skin("stone #bdb5a4", [ring(9.6, 0), ring(9.6, 1.2)]);
    for (let f = 0; f < n; f++) { const r = 6.6 - f * 0.32, h = 6.2 - f * 0.2; s.skin(RED, [ring(r, y), ring(r, y + h)]); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, e = r * cos(PI / 8) + 0.07, p = (q, z) => C(e * cos(a) - q * sin(a), e * sin(a) + q * cos(a), z); s.quad(DARK, p(-0.6, y + 0.4), p(0.6, y + 0.4), p(0.6, y + 2.9), p(-0.6, y + 2.9)); for (const k of [-1, 1]) s.quad(WHITE, p(k * 1.35 - 0.5, y + 0.9), p(k * 1.35 + 0.5, y + 0.9), p(k * 1.35 + 0.5, y + 2.8), p(k * 1.35 - 0.5, y + 2.8)); const c = (i / 8) * 2 * PI; s.bar(RED, C((r + 0.05) * cos(c), (r + 0.05) * sin(c), y), C((r + 0.05) * cos(c), (r + 0.05) * sin(c), y + h), 0.36); }
      const e = r + 2.1; s.skin(GREEN, [ring(e, y + h - 1.3, 0.5), ring(mix(e, r, 0.5), y + h - 0.85, 0.15), ring(r - 0.1, y + h)], { cap: false }); s.skin(RED, [ring(r, y + h - 1.6), ring(e, y + h - 1.32, 0.5)], { cap: false }); if (f) { s.skin(WHITE, [ring(r + 1.1, y - 0.12), ring(r + 1.1, y + 0.05)]); for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((k) => (k / 8) * 2 * PI), g = r + 1.05; s.bar(RED, C(g * cos(a), g * sin(a), y + 1), C(g * cos(b), g * sin(b), y + 1), 0.14); } } y += h; }
    // The wide roof around the ground floor, on its columns.
    s.skin(GREEN, [ring(11.2, 4.9, 0.6), ring(8.8, 5.6, 0.2), ring(6.5, 6.9)], { cap: false }); s.skin(RED, [ring(6.5, 4.8), ring(11.2, 4.85, 0.6)], { cap: false }); columns(RED, C, Array.from({ length: 8 }, (_, i) => [9.2 * cos((i / 4) * PI), 9.2 * sin((i / 4) * PI)]), 1.2, 5, 0.3);
    s.skin(GREEN, [ring(5.4, y - 0.4, 0.6), ring(2.6, y + 1), ring(0.5, y + 2.6)]); const Y = y + 2.4; turned("copper #6f6a4c", C, 0, 0, [[Y, 0.7], [Y + 0.6, 0.9], [57 - 1.4, 0.25], [57 - 1, 0.42], [57, 0.03]], 10);
  },
};
draw[which]();
writeFileSync(file, glb(s));
let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
console.log(`${which}: ${n} triangles, ${high.toFixed(1)} m tall, at ${SPOTS[which]}`);
