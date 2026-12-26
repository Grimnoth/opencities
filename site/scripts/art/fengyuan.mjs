// Ciji Temple in Fengyuan, Taichung, with its street gate and lantern canopy, and the food stalls of Miaodong Night Market in the lane beside it.
// The plans follow OpenStreetMap. Heights, roofs, stalls and colors are estimated by eye from openly licensed photos on Wikimedia Commons. No signs are copied.
//   node site/scripts/art/fengyuan.mjs temple ciji-temple.glb
//   node site/scripts/art/fengyuan.mjs market miaodong-night-market.glb
//   node site/scripts/art/fengyuan.mjs track fengyuan-stadium.glb
import { readFileSync, writeFileSync } from "node:fs";
import { along, cross, glb, plus, rect, round, shape, sub, unit } from "./tools.mjs";

const { PI, sin, cos, abs, sign, hypot, max, min, ceil } = Math;
const s = shape();
/** Seen from both sides. */
const sheet = (m, a, b, c, d, under = m) => { s.quad(m, a, b, c, d); s.quad(under, d, c, b, a); };
/** A round bar along a path, with a radius for each point. */
function tube(m, path, r, n = 6) {
  const at = path.map((p, i) => { const d = unit(sub(path[min(i + 1, path.length - 1)], path[max(i - 1, 0)])), a = unit(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(d, a), k = Array.isArray(r) ? r[i] : r; return Array.from({ length: n }, (_, j) => { const t = (j / n) * 2 * PI; return plus(plus(p, a, k * cos(t)), b, k * sin(t)); }); });
  s.skin(m, at, { base: true });
}
const turned = (m, x, z, list, n = 10) => s.skin(m, list.map(([r, y]) => round(r, y, n, x, z)), { base: true });

const TILE = "slate #a2543e", RIB = "slate #b4664d", RED = "paint #a5322b", TEAL = "paint #3f8a78", CREAM = "paint #d8ceb8", BLUE = "paint #35569a", GOLD = "paint #c79a3e", GREEN = "paint #4c8a55", ORANGE = "paint #cc6f35", STONE = "ashlar #55565a", PALE = "stone #a5a29a", DARK = "paint #2e2524", WOOD = "paint #6b2a24", LAMP = "lamp #d9402c";

/** A southern Fujian roof: steep at the ridge, flat at the eaves, and rising toward both ends. The ridge runs along x, or along z with `turn`. */
function roof(cx, cz, wide, deep, eave, ridge, { turn = false, lift = 0.45, tail = 1.5, crest = 0.8, gable = 0, wall = STONE, dragons = false } = {}) {
  const P = (u, y, v) => (turn ? [cx + v, y, cz - u] : [cx + u, y, cz + v]), half = wide / 2, h = deep / 2;
  const up = (u) => lift * abs(u / half) ** 2.6, Y = (u, t) => eave + (ridge - eave) * (1 - t) ** 1.4 + up(u) * (0.4 + 0.6 * t), N = max(6, ceil(wide / 1.6)), T = 6;
  for (const k of [-1, 1]) {
    const q = (u, t, dy = 0) => P(u, Y(u, t) + dy, k * h * t);
    for (let i = 0; i < N; i++) for (let j = 0; j < T; j++) {
      const u0 = -half + (wide * i) / N, u1 = -half + (wide * (i + 1)) / N, c = [q(u0, j / T), q(u1, j / T), q(u1, (j + 1) / T), q(u0, (j + 1) / T)];
      if (k > 0) c.reverse(); sheet(TILE, ...c);
      if (j === T - 1) { const f = (dy0, dy1, m, out) => { const e = (u, dy) => P(u, Y(u, 1) + dy, k * (h + out)); sheet(m, e(u0, dy0), e(u1, dy0), e(u1, dy1), e(u0, dy1)); }; f(-0.42, -0.1, RED, 0); f(-0.12, 0.02, TEAL, 0.03); }
    }
    // Rows of round tiles, each ending in a pale disc.
    const rows = ceil(wide / 0.55);
    for (let i = 0; i <= rows; i++) { const u = -half + 0.08 + ((wide - 0.16) * i) / rows; for (let j = 0; j < 3; j++) s.bar(RIB, q(u, j / 3, 0.05), q(u, (j + 1) / 3, 0.05), 0.17, 0.12); s.bar(CREAM, P(u, Y(u, 1) + 0.03, k * h), P(u, Y(u, 1) + 0.03, k * (h + 0.09)), 0.2, 0.2); }
  }
  // Gable walls, blue under the eaves as on the main hall.
  if (gable) for (const k of [-1, 1]) for (const [v0, v1] of [[-1, 0], [0, 1]]) for (let j = 0; j < 4; j++) {
    const u = k * (half - 0.5), a = v0 + (v1 - v0) * (j / 4), b = v0 + (v1 - v0) * ((j + 1) / 4), w = h - 0.7, top = (v) => Y(u, abs(v) * (w / h)) - 0.12;
    sheet(BLUE, P(u, gable, a * w), P(u, gable, b * w), P(u, top(b), b * w), P(u, top(a), a * w));
    s.bar(GOLD, P(u + k * 0.05, top(a) - 0.15, a * w), P(u + k * 0.05, top(b) - 0.15, b * w), 0.12, 0.22);
  }
  // The ridge, with bands of colored figures and forked tails that sweep up.
  const line = Array.from({ length: 17 }, (_, i) => { const t = -1 + i / 8, u = t * (half + 0.35); return [u, ridge + up(u) * 0.4 + tail * max(0, abs(t) - 0.35) ** 2.2 * 1.6]; });
  for (let i = 0; i < 16; i++) { const [a, b] = [line[i], line[i + 1]], band = (m, y0, y1, w) => s.bar(m, P(a[0], a[1] + (y0 + y1) / 2, 0), P(b[0], b[1] + (y0 + y1) / 2, 0), w, y1 - y0 + 0.03); band(CREAM, -0.1, 0.1, 0.5); band([BLUE, GREEN, RED, GREEN][i % 4], 0.1, crest - 0.15, 0.34); band(TEAL, crest - 0.15, crest, 0.5); }
  for (const k of [-1, 1]) { const [u, y] = line[k < 0 ? 0 : 16]; for (const v of [-0.22, 0.22]) tube(TEAL, [P(u - k * 0.3, y + crest * 0.6, v * 0.5), P(u + k * 0.4, y + crest * 0.9 + tail * 0.3, v), P(u + k * 0.95, y + crest + tail * 0.75, v * 1.5), P(u + k * 1.2, y + crest + tail * 1.15, v * 1.6)], [0.2, 0.15, 0.09, 0.03], 5); }
  if (dragons) {
    const y = ridge + crest;
    for (const k of [-1, 1]) dragon((u, h, v) => P(k * u, y + h + tail * max(0, u / (half + 0.35) - 0.35) ** 2.2 * 1.6, v), half * 0.2, half * 0.62);
    // Fortune, Prosperity and Longevity.
    for (const [u, m, t] of [[-0.55, BLUE, 1.25], [0, RED, 1.6], [0.55, GREEN, 1.25]]) { const [x, , z] = P(u, 0, 0); turned(m, x, z, [[0.3, y - 0.05], [0.27, y + t * 0.6], [0.14, y + t * 0.75]], 8); turned("paint #d9b896", x, z, [[0.1, y + t * 0.72], [0.15, y + t * 0.85], [0.05, y + t]], 6); turned(GOLD, x, z, [[0.12, y + t * 0.95], [0.03, y + t * 1.1]], 6); }
  }
}
/** A dragon walking along a ridge toward the middle, tail in the air. */
function dragon(P, from, to) {
  const n = 14, path = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return P(from + (to - from) * t, 0.62 + 0.28 * sin(t * 2.5 * PI) + 1.1 * max(0, t - 0.68) * 2.2, 0.12 * sin(t * 3 * PI)); });
  tube(GREEN, path, path.map((_, i) => 0.23 * (1 - (i / n) * 0.55)), 6);
  path.slice(1, -1).forEach((p) => s.tri(ORANGE, plus(p, [0.12, 0.1, 0]), plus(p, [-0.12, 0.1, 0]), plus(p, [0, 0.52, 0])) || s.tri(ORANGE, plus(p, [-0.12, 0.1, 0]), plus(p, [0.12, 0.1, 0]), plus(p, [0, 0.52, 0])));
  tube(ORANGE, [P(from + 0.05, 0.72, 0), P(from - 0.25, 0.85, 0), P(from - 0.6, 0.7, 0)], [0.2, 0.28, 0.14], 7);
  for (const v of [-0.14, 0.14]) tube(GOLD, [P(from - 0.1, 1, v), P(from + 0.25, 1.35, v * 1.6)], [0.05, 0.02], 4);
  for (const t of [0.15, 0.5]) for (const v of [-0.2, 0.2]) tube(GREEN, [P(from + (to - from) * t, 0.6, v * 0.5), P(from + (to - from) * t, 0, v)], [0.1, 0.06], 5);
}
const lantern = (x, y, z, r = 0.2) => { turned(LAMP, x, z, [[r * 0.5, y - r * 1.1], [r, y - r * 0.4], [r, y + r * 0.4], [r * 0.5, y + r * 1.1]], 7); s.bar(GOLD, [x, y - r * 1.1, z], [x, y - r * 2.2, z], r * 0.4); };
/** Walls around a hall, open at the front. */
function hall(cx, cz, wide, deep, top, wall = STONE) {
  s.box(PALE, cx, cz, wide + 0.8, deep + 0.8, -1, 0.45);
  for (const k of [-1, 1]) s.box(wall, cx + k * (wide / 2 - 0.2), cz, 0.4, deep, 0.45, top);
  s.box(wall, cx, cz + deep / 2 - 0.2, wide - 0.8, 0.4, 0.45, top);
}
/** A gray stone column with a dragon wound around it. */
function column(x, z, y0, y1, r = 0.27) {
  s.box(PALE, x, z, r * 3.2, r * 3.2, y0, y0 + 0.3); turned("stone #6d6e70", x, z, [[r, y0 + 0.3], [r * 0.92, y1]], 10);
  const n = 26; tube("stone #8b8c8c", Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 5 * PI; return [x + (r + 0.05) * cos(a), y0 + 0.5 + (y1 - y0 - 0.9) * (i / n), z + (r + 0.05) * sin(a)]; }), 0.1, 5);
}

function temple() {
  // North, toward the street, is -z. The outline is 30 by 43.5 m, turned by 4 degrees.
  const F = -21.4;
  // Front hall
  const fz = F + 5; hall(0, fz, 12.6, 9.4, 5); roof(0, fz, 14, 11.6, 4.9, 8.6, { gable: 4.9, dragons: true });
  s.box(WOOD, 0, F + 3.1, 11.8, 0.25, 0.45, 4.9);
  for (const [x, w] of [[-3.9, 1.7], [0, 2.4], [3.9, 1.7]]) { s.box(DARK, x, F + 2.94, w, 0.1, 0.45, 3.4); s.box(GOLD, x, F + 2.93, w + 0.3, 0.1, 3.4, 3.65); }
  for (const x of [-5.4, -2.3, 2.3, 5.4]) column(x, F + 0.9, 0.45, 4.6);
  for (const x of [-1.95, 1.95]) { s.box("stone #77787a", x, F + 2.7, 0.7, 0.5, 0.45, 1); turned("stone #77787a", x, F + 2.7, [[0.3, 1], [0.38, 1.4], [0.25, 1.8]], 8); }
  s.box(BLUE, 0, F + 0.9, 12.2, 0.3, 4.2, 4.6); s.box(GOLD, 0, F + 0.74, 11.4, 0.06, 4.3, 4.5); for (let i = -5; i <= 5; i++) lantern(i * 1.05, 3.85, F + 1.5, 0.22);
  s.box(PALE, 0, F - 1.1, 11, 1.6, -1, 0.22);
  for (const k of [-1, 1]) {
    // Side bays with blue doors, a low roof, and the bell and drum towers behind.
    const x = k * 10.6; s.box("ashlar #6a4a44", x, F + 2.2, 7.4, 0.4, 0, 3.4); s.box(PALE, x, F + 1.95, 7.4, 0.12, 0, 0.7); s.box(BLUE, x, F + 1.93, 1.5, 0.12, 0, 2.5); s.box(RED, x, F + 1.86, 0.5, 0.05, 1.2, 2); s.box(PALE, x, F + 1.9, 1.8, 0.12, 2.5, 2.7);
    roof(x, F + 2.3, 7.4, 2.4, 3.35, 4.2, { lift: 0.3, tail: 0.6, crest: 0.4 });
    const z = F + 6.4; s.box("ashlar #6a4a44", x, z, 5, 5, 0, 5.2); tier(x, z, 5.9, 5.3, 6.6); s.box(WOOD, x, z, 3.5, 3.5, 6, 7.9); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) turned(RED, x + a * 1.95, z + b * 1.95, [[0.14, 6], [0.14, 8]], 7);
    tier(x, z, 5.3, 8, 10.1, true); for (const a of [-1, 1]) lantern(x + a * 1.5, 7.4, z - 2.3, 0.22);
    // Long wings beside the halls
    s.box("paint #cbb79a", k * 12, 4.6, 4.6, 32, -1.2, 3.3); s.box("stone #7a5a50", k * 12, 4.6, 4.68, 32.08, -1.2, 1); roof(k * 12, 4.6, 32.6, 5.6, 3.3, 5, { turn: true, lift: 0.2, tail: 0.5, crest: 0.35 });
  }
  // Main hall and its porch, then the rear hall
  hall(0, 1.6, 14.6, 12, 5.8); s.box(WOOD, 0, -3, 13.6, 0.25, 0.45, 5.6); for (const x of [-4.4, 0, 4.4]) s.box(DARK, x, -3.15, 2.4, 0.1, 0.45, 3.9);
  for (const x of [-6.4, -2.3, 2.3, 6.4]) column(x, -4.1, 0.45, 5.4, 0.3); roof(0, 1.6, 16, 14, 5.7, 10.6, { gable: 5.7, dragons: true, tail: 1.8, crest: 0.95 });
  hall(0, 16, 14.6, 9.6, 5.2); s.box(WOOD, 0, 11.6, 13.6, 0.25, 0.45, 5); roof(0, 16, 16, 11, 5.1, 9.2, { gable: 5.1, tail: 1.5 });
  s.box(PALE, 0, -8, 15, 9, -1, 0.3); court();

  furnace(-11.6, F - 5.2); canopy(F); gate(-41.6);
  s.turn(4);
}
/** The yard between the front and main halls: a bronze incense burner, rows of lanterns along the wings, and the arched frame of a glass roof, left without its panes so the yard shows from above. */
function court() {
  const z0 = -11, z1 = -5, y = (x) => 7.2 + 1.3 * (1 - (x / 6.8) ** 2), N = 12, FRAME = "metal #c3c0b6", BRONZE = "metal #3d3a35";
  for (let j = 0; j <= 4; j++) for (let i = 0; i < N; i++) { const z = z0 + ((z1 - z0) * j) / 4, a = -6.8 + (13.6 * i) / N, b = a + 13.6 / N; s.bar(FRAME, [a, y(a), z], [b, y(b), z], 0.09, 0.14); }
  for (let i = 0; i <= N; i += 2) { const x = -6.8 + (13.6 * i) / N; s.bar(FRAME, [x, y(x), z0], [x, y(x), z1], 0.07, 0.1); }
  for (const x of [-6.8, 6.8]) for (const z of [z0, z1]) s.bar(FRAME, [x, 0.3, z], [x, 7.2, z], 0.14, 0.14);
  for (const k of [-1, 1]) { s.bar(RED, [k * 9, 3.25, z0 - 0.3], [k * 9, 3.25, z1 + 0.3], 0.1, 0.16); for (let i = 0; i < 15; i++) lantern(k * 9, 2.75, z0 + ((z1 - z0) * i) / 14, 0.18); }
  turned(PALE, 0, -7.2, [[1.5, 0.3], [1.5, 0.6]], 16); turned(ORANGE, 0, -7.2, [[1.15, 0.6], [1.15, 0.7]], 16);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + PI / 2, c = cos(a), d = sin(a); tube(BRONZE, [[0.75 * c, 0.7, -7.2 + 0.75 * d], [0.62 * c, 1, -7.2 + 0.62 * d], [0.5 * c, 1.3, -7.2 + 0.5 * d]], [0.12, 0.13, 0.2], 6); }
  turned(BRONZE, 0, -7.2, [[0.35, 1.05], [0.8, 1.3], [0.85, 1.6], [0.66, 1.8], [0.82, 1.92], [0.82, 2]], 14); turned("paint #b9b2a4", 0, -7.2, [[0.7, 2], [0.1, 2.05]], 12);
  for (const k of [-1, 1]) tube(BRONZE, [[k * 0.8, 1.6, -7.2], [k * 1.1, 1.85, -7.2], [k * 0.98, 2.2, -7.2], [k * 0.85, 2.55, -7.2]], [0.1, 0.11, 0.09, 0.04], 6);
}
/** A square roof with raised corners. With `top` it closes in a point, and otherwise a story stands in it. */
function tier(x, z, wide, eave, peak, top = false) {
  const ring = (w, y, lift) => { const r = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const t = -1 + i / 3, a = (k * PI) / 2, c = cos(a), d = sin(a), [u, v] = [t * w / 2, w / 2]; r.push([x + u * c + v * d, y + lift * abs(t) ** 3, z + v * c - u * d]); } return r; };
  const list = [ring(wide - 0.5, eave - 0.05, 0.4), ring(wide, eave, 0.55)], list2 = [ring(wide, eave, 0.55), ring(wide, eave + 0.16, 0.55)], rise = [0, 0.3, 0.6, top ? 0.97 : 0.8].map((t) => ring(wide * (1 - t), eave + 0.16 + (peak - eave) * t ** 1.5, 0.55 * (1 - t) ** 2));
  s.skin(RED, [ring(wide - 0.5, eave - 0.35, 0.4), ...list], { cap: false, base: true }); s.skin(CREAM, list2, { cap: false }); s.skin(TILE, rise);
  for (let k = 0; k < 4; k++) { const line = rise.map((r) => plus(r[k * 6], [0, 0.1, 0])), tip = plus(line[0], [sign(line[0][0] - x) * 0.45, 0.55, sign(line[0][2] - z) * 0.45]); tube(k % 2 ? GREEN : TEAL, [tip, ...line], [0.05, 0.16, 0.14, 0.12, 0.1], 5); }
  if (top) { turned(GOLD, x, z, [[0.3, peak - 0.1], [0.38, peak + 0.3], [0.15, peak + 0.6], [0.24, peak + 0.85], [0.03, peak + 1.4]], 8); for (const k of [-1, 1]) dragon((u, h, v) => [x + k * u, peak - 0.65 + h * 0.6, z + v], 0.6, 2); }
}
/** The blue pavilion where paper money is burned: eight sides, two roofs and a chimney. */
function furnace(x, z) {
  const NAVY = "paint #2f5f9e", eight = (m, list) => turned(m, x, z, list, 8);
  eight("stone #7d7c78", [[2.05, -1], [2.05, 0.3]]); eight(NAVY, [[1.75, 0.3], [1.75, 3]]); eight(NAVY, [[1.45, 3], [1.45, 5.1]]);
  for (const [y, r] of [[2.9, 2.35], [5, 2.1]]) { eight(CREAM, [[r - 0.3, y - 0.15], [r, y], [r, y + 0.12]]); eight("slate #6d5650", [[r, y + 0.12], [r * 0.75, y + 0.38], [r * 0.45, y + 0.95]]); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, o = [cos(a), 0, -sin(a)], t = [sin(a), 0, cos(a)]; for (const [r, y0, y1, w, m] of [[1.75, 1, 2.4, 0.42, i % 2 ? GOLD : RED], [1.45, 3.7, 4.7, 0.36, i % 2 ? GOLD : GREEN]]) { const d = r * cos(PI / 8) + 0.05, p = (u, y) => [x + o[0] * d + t[0] * u, y, z + o[2] * d + t[2] * u]; sheet(m, p(-w, y0), p(w, y0), p(w, y1), p(-w, y1)); } }
  eight("paint #3b78b0", [[0.8, 5.9], [0.55, 6.6]]); turned("metal #6b6864", x, z, [[0.42, 6.5], [0.42, 7.7], [0.62, 7.75], [0.62, 8.3], [0.3, 8.6]], 12);
}
/** The arched roof over the forecourt, hung with rows of red lanterns. */
function canopy(F) {
  const z0 = -39.4, z1 = F - 1.9, y = (x) => 5.5 - 0.9 * (x / 7) ** 2, N = 10;
  for (let i = 0; i < N; i++) { const a = -7 + (14 * i) / N, b = a + 14 / N; sheet("metal #bcbab2", [a, y(a), z1], [b, y(b), z1], [b, y(b), z0], [a, y(a), z0], "metal #a8a59d"); for (const z of [z0, z1]) s.bar(RED, [a, y(a) - 0.12, z], [b, y(b) - 0.12, z], 0.12, 0.3); }
  for (const x of [-6.7, 6.7]) for (let i = 0; i < 4; i++) turned(RED, x, z0 + 0.4 + ((z1 - z0 - 0.8) * i) / 3, [[0.17, 0], [0.17, y(x)]], 8);
  for (let i = 0; i < 13; i++) for (let j = 0; j < 14; j++) { const x = -6 + i; lantern(x, y(x) - 0.65, z0 + 0.7 + ((z1 - z0 - 1.4) * j) / 13, 0.2); }
}
/** The gate on Zhongzheng Road: a high middle with a stepped roof, and two lower sides. */
function gate(z) {
  const POST = "stone #8c4a40";
  for (const x of [-7, -3.8, 3.8, 7]) { s.box(PALE, x, z, 1, 1, -1, 0.8); s.box(POST, x, z, 0.62, 0.62, 0.8, abs(x) > 5 ? 3.9 : 6); s.box(GOLD, x, z - 0.33, 0.24, 0.04, 1.3, 3.2); }
  s.box(TEAL, 0, z, 7, 0.4, 4.1, 4.3); s.box(WOOD, 0, z, 7, 0.3, 4.3, 4.8); s.box(CREAM, 0, z, 7, 0.42, 4.8, 4.92); s.box(WOOD, 0, z, 7, 0.24, 4.92, 6);
  for (let i = -2; i <= 2; i++) for (const k of [-1, 1]) { s.box(DARK, i * 1.35, z + k * 0.14, 0.95, 0.06, 5.05, 5.85); s.box(GOLD, i * 1.35, z + k * 0.18, 0.5, 0.04, 5.2, 5.7); }
  for (const k of [-1, 1]) { s.box(WOOD, k * 5.4, z, 2.6, 0.3, 2.9, 3.9); s.box(GOLD, k * 5.4, z - 0.17, 1.8, 0.04, 3.4, 3.7); roof(k * 5.9, z, 4, 2.2, 3.9, 4.9, { lift: 0.35, tail: 0.7, crest: 0.4 }); roof(k * 3.6, z, 3, 2.4, 6, 7, { lift: 0.3, tail: 0.6, crest: 0.4 });
    // Bronze lions
    const x = k * 5.4, q = z + 2.2; s.box(PALE, x, q, 1.2, 1.6, -1, 0.9); turned("metal #5d4a35", x, q + 0.15, [[0.5, 0.9], [0.55, 1.4], [0.4, 2]], 9); turned("metal #6b563c", x, q - 0.25, [[0.25, 1.75], [0.45, 2.05], [0.42, 2.4], [0.15, 2.7]], 9); }
  roof(0, z, 5.6, 2.8, 6.7, 8, { lift: 0.4, tail: 0.9, crest: 0.5, dragons: true }); s.box(WOOD, 0, z, 4.8, 0.3, 6, 6.8);
}

/** Meters east and north of 24.2512, 120.7190, from OpenStreetMap. The market fills the lane beside the temple and spills into the alleys and streets around it. */
const LANE = [[20.7, 55.3], [21.9, 45.1], [23, 21.3], [37.3, -22.5], [38.5, -28.4], [43.9, -45.7], [45.3, -66.5]], ALLEY = [[37.3, -22.5], [127, -19]];
const FUXING = [[-152, -72], [-113, -74], [-14, -68], [35, -67], [45, -67], [130, -62], [191, -62]], XINYI = [[-17, 55], [-16, 41], [-15, -4], [-15, -45], [-14, -68], [-12, -119]], ZHONGZHENG = [[-141, 74], [-100, 71], [-60, 63], [-17, 55], [21, 55], [82, 59], [158, 61], [189, 65]];
/** `clear` is how far from the middle people or cars need, in meters, `full` how much of each side has stalls, and `sells` the share of food, umbrella carts and clothes. */
const WAYS = [
  { line: LANE, clear: 1.3, full: 0.97, sells: [1, 0, 0], lane: true }, { line: ALLEY, clear: 1.3, full: 0.9, sells: [0.35, 0.05, 0.6], lane: true },
  { line: [[125, 60], [125, 23], [127, -9], [127, -19], [130, -62]], clear: 1.5, full: 0.6, sells: [0.3, 0.3, 0.4], lane: true }, { line: [[125, 23], [81, 20]], clear: 1.3, full: 0.5, sells: [0.3, 0.2, 0.5], lane: true },
  { line: FUXING, clear: 3.3, full: 0.8, sells: [0.35, 0.3, 0.35] }, { line: XINYI, clear: 3.3, full: 0.75, sells: [0.35, 0.3, 0.35] }, { line: ZHONGZHENG, clear: 4.9, full: 0.55, sells: [0.2, 0.45, 0.35] },
  { line: [[-126, 64], [-140, -5], [-150, -62]], clear: 3.3, full: 0.6, sells: [0.1, 0.3, 0.6] }, { line: [[97, 59], [97, 75], [96, 111]], clear: 3.3, full: 0.5, sells: [0.4, 0.4, 0.2] },
];
/** Food stalls and snack shops along Fuxing Road and Xinyi Street, where OpenStreetMap has them. */
const SNACKS = [[-28.6,-74.1],[-25.5,-60.7],[-24.6,-58.7],[-23.7,-42.2],[-23.6,-46.6],[-23.5,-56.8],[-23.3,-79.4],[-23.1,-54.4],[-12.1,-47.5],[-12.0,-49.7],[-11.8,-51.9],[-10.4,-54.9],[-8.9,-79.2],[-8.3,-56.5],[-6.8,-52.8],[-5.7,-75.8],[-5.2,-56.7],[-3.5,-73.8],[-2.8,-56.8],[-1.8,-73.8],[-0.5,-56.9],[-0.2,-73.8],[1.3,-73.7],[11.1,-74.2],[32.8,-56.2],[35.6,-56.1],[38.3,-56.2],[39.6,-51.9],[46.0,-54.8],[48.0,-74.9],[48.0,-56.9],[50.5,-53.7],[51.0,-57.0],[75.7,-73.8],[78.4,-73.9],[82.3,-73.7],[91.7,-73.6],[108.2,-72.5],[110.8,-54.7],[113.8,-72.7]];
/** The temple and its yard, which the market keeps out of. */
const TEMPLE = [[-13, 46], [18, 46], [19, -24], [-13, -24]];
/** The map's ground in meters at a point east and north of 24.2512, 120.7190. The lane climbs 2.3 m, so one level floor would leave stalls in the air. */
const [X0, N0] = [-426.3, -144], scene = () => JSON.parse(readFileSync(new URL("../../../places/tw/fengyuan/scene.json", import.meta.url), "utf8"));
function groundOf({ half, across, steps }) {
  const cell = (2 * half) / (across - 1);
  let sum = 0; const up = steps.map((v) => (sum += v) / 10), [x0, z0] = [X0, -N0];
  return (e, n) => { const c = (x0 + e + half) / cell, r = (z0 - n + half) / cell, i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, f] = [up[k], up[k + 1], up[k + across], up[k + across + 1]]; return u + v <= 1 ? a + (b - a) * u + (d - a) * v : f + (d - f) * (1 - u) + (b - f) * (1 - v); };
}
/** Lifts whatever `draw` adds. */
function lifted(dy, draw) {
  const had = new Map([...s.sets].map(([m, p]) => [m, p.length])); draw();
  for (const [m, p] of s.sets) for (let i = (had.get(m) ?? 0) + 1; i < p.length; i += 3) p[i] += dy;
}
/** The height the map gives the market's floor: the ground under its outline, on average. */
const FLOOR = 69.6;
function market(spot) {
  const { hills, buildings, parts } = scene(), ground = groundOf(hills), over = ([e, n]) => ground(e, n) - FLOOR;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  /** Every wall near the market, as the map draws it. A shop under an arcade stands back, and its pillars and the floors above it reach the street. */
  const outline = (f) => { const ring = Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2 - X0, f[i * 2 + 1] / 2 - N0]), e = ring.map((p) => p[0]), n = ring.map((p) => p[1]); return { ring, box: [min(...e), min(...n), max(...e), max(...n)] }; };
  const near = ({ box }) => box[2] > -175 && box[0] < 215 && box[3] > -145 && box[1] < 130, plain = buildings.map(([, up, ...f]) => ({ up: up / 2, ...outline(f) })).filter(near), rows = parts.map(([top, base, roof, , , , , , , , ...f]) => ({ up: top / 2, base, roof, ...outline(f) })).filter(near);
  const solid = [outline(TEMPLE.flatMap(([e, n]) => [(e + X0) * 2, (n + N0) * 2])), ...plain, ...rows.filter((q) => !q.base)], fronts = [...plain, ...rows.filter((q) => q.up > 4 && (!q.base || q.roof === 6))];
  const hit = (p, list) => list.find(({ ring, box }) => p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3] && within(p, ring));
  /** How far it is from a point to the first wall, up to `most` meters. */
  const room = (c, o, list = solid, most = 14) => { for (let v = 0.6; v < most; v += 0.1) { const q = hit([c[0] + o[0] * v, c[1] + o[1] * v], list); if (q) return [v - 0.1, q]; } return [most, null]; };
  /** A line to walk along: its length, and the point at any distance. */
  const route = (line) => { const long = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const at = (d) => [0, 1].map((j) => along(line.map((p, i) => [long[i], p[j]]), d)); return { end: long.at(-1), at, side(d, k) { const a = at(d - 0.5), b = at(d + 0.5), l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { c: at(d), t, o: [t[1] * k, -t[0] * k] }; } }; };
  /** The map's line of a narrow lane can lie a meter beside its middle, so this finds the middle between the walls. */
  const middled = (line) => {
    const way = route(line), spots = []; for (let d = 1; d < way.end - 1; d += 2) { const { c, o } = way.side(d, 1), a = room(c, o)[0], b = room(c, o.map((v) => -v))[0]; spots.push({ c, o, by: a < 7 && b < 7 ? max(-1.5, min(1.5, (a - b) / 2)) : null }); }
    return route(spots.map(({ c, o }, i) => { const by = spots.slice(max(0, i - 4), i + 5).map((q) => q.by).filter((v) => v !== null), v = by.length ? by.reduce((x, y) => x + y, 0) / by.length : 0; return [c[0] + o[0] * v, c[1] + o[1] * v]; }));
  };
  const CLOTH = ["paint #d9b640", "paint #3f6fa8", "paint #b8552f", "paint #a9a79c", "paint #4d8568", "paint #b23a30"], SIGN = ["lamp #f2ead6", "lamp #e8c24a", "lamp #d8503a", "lamp #f0e2b8", "lamp #dd8a3c"], STEEL = "metal #a9adb0";
  let count = 0; const placed = [], ways = WAYS.map((w) => ({ ...w, ...(w.lane ? middled(w.line) : route(w.line)) })), [lane, alley] = ways;
  /** Where people walk and cars drive, so that no stall shuts the mouth of an alley. */
  const paths = ways.flatMap((way) => Array.from({ length: ceil(way.end) + 1 }, (_, i) => ({ way, at: way.at(min(i, way.end)) })));
  /** One stall beside a way, `m` meters along it on side `k`, with its back to the wall that is there. */
  const stall = (way, k, m, w, kind) => {
    const { c, t, o } = way.side(m, k), walls = [-w / 2, 0, w / 2].map((u) => room([c[0] + t[0] * u, c[1] + t[1] * u], o)[0]);
    let wall = min(...walls); if (wall > 13) { if (rnd() < 0.6) return; wall = way.clear + 1.8; }
    const depth = min(wall - way.clear, way.lane ? 2.8 : 1.9), off = wall - depth - 1.75, deep = 1.75 + depth;
    if (depth < (kind === "food" ? 1.35 : 1.15)) return;
    const g = (u, v) => [c[0] + t[0] * u + o[0] * (v + off), c[1] + t[1] * u + o[1] * (v + off)], P = (u, y, v) => { const [e, n] = g(u, v); return [e - spot[0], y, -(n - spot[1])]; }, here = g(0, 1.75 + depth / 2);
    if (placed.some((q) => hypot(q[0] - here[0], q[1] - here[1]) < w * 0.95) || [-0.5, 0, 0.5].some((u) => [1.75, deep].some((v) => { const [e, n] = g(u * w, v); return paths.some((p) => p.way !== way && hypot(p.at[0] - e, p.at[1] - n) < p.way.clear + 0.3); }))) return;
    placed.push(here); count++;
    lifted(over(g(0, 2.2)), () => {
    const h = w / 2 - 0.05, block = (mat, u0, u1, y0, y1, v0, v1) => { const r = (y) => [P(u0, y, v0), P(u1, y, v0), P(u1, y, v1), P(u0, y, v1)], rings = [r(y0), r(y1)]; if (k < 0) rings.forEach((x) => x.reverse()); s.skin(mat, rings, { base: true }); };
    const put = (u, v, mat, list, n = 10) => { const p = P(u, 0, v); turned(mat, p[0], p[2], list, n); };
    if (kind === "cart") {
      // A small cart under an umbrella, as on Fuxing Road
      block(STEEL, -0.7, 0.7, 0.25, 0.9, 1.95, 2.6); block(pick(["paint #a8382e", "paint #c9a640", "paint #3f6fa8"]), -0.7, 0.7, 0.3, 0.8, 1.9, 1.95);
      put(-0.3, 2.28, pick([STEEL, "paint #b98d56"]), [[0.24, 0.9], [0.25, 1.2]], 8); put(0.35, 2.28, "metal #c5c8c9", [[0.16, 0.9], [0.18, 1.08]], 8);
      const top = pick(["paint #b23a30", "paint #35569a", "paint #d9b640", "paint #4d8568", "paint #e2dccb"]), y = 2.15 + rnd() * 0.2; put(0, 2.3, STEEL, [[0.03, -0.3], [0.03, y + 0.4]], 5); put(0, 2.3, top, [[1.2, y], [0.6, y + 0.3], [0.03, y + 0.45]], 8); put(0.5, 2.1, "lamp #ffd98a", [[0.02, 1.95], [0.06, 1.88], [0.02, 1.8]], 6);
      return;
    }
    if (kind === "clothes") {
      // Racks of clothes under a dark awning, as in the alley
      const color = pick(["paint #2f6b5c", "paint #35569a", "paint #7a3030", "paint #4a4f55"]), wear = ["paint #2b3a55", "paint #8a2f3a", "paint #d8cfc0", "paint #4f6a8c", "paint #c98f9a", "paint #3b3b3f", "paint #b8a06a", "paint #6d8a72"];
      sheet(color, P(-h, 2.4, 1.2), P(h, 2.4, 1.2), P(h, 3, deep), P(-h, 3, deep)); sheet(color, P(-h, 2.15, 1.2), P(h, 2.15, 1.2), P(h, 2.4, 1.2), P(-h, 2.4, 1.2));
      for (const u of [-h + 0.05, h - 0.05]) s.bar(STEEL, P(u, -0.4, 1.8), P(u, 2.6, 1.8), 0.05);
      const v = 2.25; s.bar("metal #c5c8c9", P(-h * 0.85, 1.65, v), P(h * 0.85, 1.65, v), 0.04); for (const u of [-h * 0.85, h * 0.85]) s.bar("metal #c5c8c9", P(u, -0.3, v), P(u, 1.65, v), 0.04);
      for (let u = -h * 0.75; u < h * 0.75; u += 0.24) { const long = 0.7 + rnd() * 0.35; block(pick(wear), u, u + 0.1, 1.6 - long, 1.6, v - 0.22, v + 0.22); }
      if (depth > 1.4) for (let u = -h * 0.8; u < h * 0.7; u += 0.62) block(pick(wear), u, u + 0.45, 1.5, 2.2, deep - 0.12, deep - 0.05);
      s.bar("lamp #fff3d6", P(-h * 0.7, 2.45, 1.75), P(h * 0.7, 2.45, 1.75), 0.05, 0.05);
      return;
    }
    const back = pick(["lamp #b9a481", "lamp #ad9a7e", "paint #b5aca0", "lamp #a88a68"]);
    block("paint #8d8272", -h, h, -0.7, 3.1, deep - 0.15, deep); block(back, -h * 0.95, h * 0.95, 1.75, 2.6, deep - 0.2, deep - 0.15); for (const u of [-h, h - 0.08]) block(back, u, u + 0.08, -0.7, 3, 2.3, deep); block("lamp #f6dfae", -h * 0.8, h * 0.8, 2.72, 2.8, deep - 0.6, deep - 0.45);
    block(STEEL, -h * 0.92, h * 0.92, -0.7, 0.9, 1.9, 2.6); block(pick(["paint #a8382e", "paint #c9a640", "paint #dcd6c8"]), -h * 0.9, h * 0.9, 0.12, 0.78, 1.84, 1.9);
    // On the counter: bamboo steamers, a wide round tray of dumplings, or pots, with a row of small steel cups in front
    const sold = rnd();
    if (sold < 0.35) for (const u of [-h * 0.55, h * 0.1]) { const n = 2 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) { put(u, 2.28, "paint #b98d56", [[0.27, 0.9 + i * 0.15], [0.27, 1.02 + i * 0.15]], 12); put(u, 2.28, "paint #8d6638", [[0.285, 1.02 + i * 0.15], [0.285, 1.05 + i * 0.15]], 12); } }
    else if (sold < 0.65) { put(-h * 0.2, 2.25, STEEL, [[0.36, 0.9], [0.42, 0.96]], 14); put(-h * 0.2, 2.25, "paint #d9c48c", [[0.37, 0.96], [0.35, 0.99]], 14); for (let i = 0; i < 9; i++) { const a = (i / 8) * 2 * PI, r = i === 8 ? 0 : 0.23; put(-h * 0.2 + r * cos(a), 2.25 + r * sin(a), "paint #b59a78", [[0.07, 0.99], [0.075, 1.04], [0.03, 1.09]], 6); } }
    else for (const u of [-h * 0.6, 0]) { put(u, 2.28, pick([STEEL, "metal #c5c8c9", "paint #b4643c"]), [[0.22, 0.9], [0.23, 1.15 + rnd() * 0.12]], 10); put(u, 2.28, STEEL, [[0.24, 1.27], [0.05, 1.33]], 10); }
    for (let i = 0; i < 4; i++) put(h * 0.42 + i * 0.13, 2.02, "metal #c5c8c9", [[0.045, 0.9], [0.05, 1.02]], 7); put(h * 0.75, 2.35, "paint #f0ebe0", [[0.07, 0.9], [0.1, 1.12]], 8);
    // Tin roof, then a cloth awning over the lane, some of them striped
    const tin = pick(["metal #7f8c88", "metal #8d9190", "metal #8a5e4c", "metal #5f7f92"]); sheet(tin, P(-h, 3.1, 2.1), P(h, 3.1, 2.1), P(h, 3.5, deep + 0.1), P(-h, 3.5, deep + 0.1));
    const color = pick(CLOTH), striped = rnd() < 0.45, bands = striped ? 6 : 1, low = 2.5 + rnd() * 0.2, reach = 0.75 + rnd() * 0.35;
    for (let i = 0; i < bands; i++) { const u0 = -h + (2 * h * i) / bands, u1 = -h + (2 * h * (i + 1)) / bands, mat = i % 2 ? "paint #e2dccb" : color; sheet(mat, P(u0, low, reach), P(u1, low, reach), P(u1, 3.15, 2.3), P(u0, 3.15, 2.3)); sheet(mat, P(u0, low - 0.24, reach), P(u1, low - 0.24, reach), P(u1, low, reach), P(u0, low, reach)); }
    for (const u of [-h + 0.05, h - 0.05]) s.bar(STEEL, P(u, -0.5, 1.75), P(u, 2.85, 1.75), 0.06);
    // Lit signs without words: a board above the awning, or one that stands out over the lane
    if (rnd() < 0.55) block(pick(SIGN), -h * 0.85, h * 0.85, 3.35, 4.05 + rnd() * 0.3, 2, 2.15); else { const y = 3.3 + rnd() * 0.3; block(pick(SIGN), -0.09, 0.09, y, y + 1 + rnd() * 0.6, 1.15, 1.95); s.bar(STEEL, P(0, y + 0.5, 1.95), P(0, y + 0.5, 2.4), 0.05); }
    // A bright tube under the awning lights the counter
    s.bar("lamp #fff3d6", P(-h * 0.7, 2.62, 1.75), P(h * 0.7, 2.62, 1.75), 0.05, 0.05);
    for (const u of [-h * 0.5, h * 0.5]) { const p = P(u, 0, 1.5); turned("lamp #ffd98a", p[0], p[2], [[0.025, 2.3], [0.055, 2.24], [0.05, 2.2], [0.02, 2.17]], 8); }
    if (rnd() < 0.35) { for (const u of [-0.5, 0.5]) { const q = P(u, 0, 1.35); turned(pick(["paint #b23a30", "paint #3f6fa8"]), q[0], q[2], [[0.17, 0], [0.13, 0.45]], 7); } }
    });
  };
  // First the food stalls on the map, each on its own side of its street, then the rest of every street.
  const streets = ways.filter((w) => !w.lane), mapped = [];
  for (const [e, n] of SNACKS) {
    let best = [Infinity];
    for (const r of streets) for (let d = 2; d < r.end - 2; d += 0.5) { const [x, y] = r.at(d), q = hypot(x - e, y - n); if (q < best[0]) best = [q, r, d]; }
    const [, r, d] = best, { c, o } = r.side(d, 1); stall(r, sign((e - c[0]) * o[0] + (n - c[1]) * o[1]) || 1, d, 2.2 + rnd() * 0.5, "food");
  }
  mapped.push(count);
  for (const way of ways) for (const k of [-1, 1]) for (let d = 3; d < way.end - 3; ) {
    const [food, cart] = way.sells, sort = rnd(), kind = sort < food ? "food" : sort < food + cart ? "cart" : "clothes", w = kind === "cart" ? 2.4 : 2.3 + rnd() * 0.9;
    if (rnd() < way.full) stall(way, k, d + w / 2, w, kind);
    d += w + (way.lane ? 0.12 : 0.5 + rnd());
  }
  // Dark asphalt between the stalls. The streets have their own.
  const pave = ({ at }, from, to) => { for (let d = from; d < to; d += 2) { const f = min(d + 2, to), edge = (q) => { const a = at(q - 0.5), b = at(q + 0.5), l = hypot(b[0] - a[0], b[1] - a[1]), c = at(q); return [-1.8, 1.8].map((v) => { const e = c[0] + ((b[1] - a[1]) / l) * v, n = c[1] - ((b[0] - a[0]) / l) * v; return [e - spot[0], over([e, n]) + 0.07, -(n - spot[1])]; }); }, [a, b] = edge(d), [p, q] = edge(f); sheet("paint #55565a", a, b, q, p); } };
  for (const way of ways) if (way.lane) pave(way, way === lane ? 1 : 1.8, way.end - 2);
  // Wires across, on poles that stand between the stalls
  for (const [{ at }, end] of [[lane, lane.end - 2], [alley, alley.end - 6]]) for (let d = 8; d < end; d += 9) lifted(over(at(d)), () => { const a = at(d - 0.5), b = at(d + 0.5), n = [b[1] - a[1], a[0] - b[0]], c = at(d), p = (v, y) => [c[0] + n[0] * v - spot[0], y, -(c[1] + n[1] * v - spot[1])]; tube("paint #3a3835", [p(-2.2, 4.4), p(0, 4.05), p(2.2, 4.4)], 0.025, 4); for (const v of [-1, 0, 1]) { const q = p(v, 0); turned("lamp #ffd98a", q[0], q[2], [[0.025, 4.06], [0.06, 3.99], [0.055, 3.94], [0.02, 3.9]], 8); } });
  // Weathered wooden poles in the lane, with bundles of wires that sag from one to the next, as in the photo by lienyuan lee on Commons
  const poles = []; for (let d = 3; d < lane.end - 3; d += 17) { const a = lane.at(d - 0.5), b = lane.at(d + 0.5), c = lane.at(d), v = (poles.length % 2 ? 1.85 : -1.85) / hypot(b[0] - a[0], b[1] - a[1]), e = c[0] + (b[1] - a[1]) * v, n = c[1] - (b[0] - a[0]) * v; poles.push([e - spot[0], over([e, n]), -(n - spot[1])]); }
  for (const [x, y, z] of poles) { turned("paint #7b6f60", x, z, [[0.13, y - 0.4], [0.09, y + 8.4]], 7); s.bar("paint #6b6054", [x - 0.6, y + 7.6, z], [x + 0.6, y + 7.6, z], 0.1); }
  for (let i = 1; i < poles.length; i++) for (const [side, up, sag] of [[-0.5, 7.7, 0.5], [0, 8.2, 0.7], [0.5, 7.7, 0.9], [0.1, 6.6, 1.1], [-0.1, 6.2, 0.8]]) tube("paint #2f2e2c", [0, 0.25, 0.5, 0.75, 1].map((q) => { const a = poles[i - 1], b = poles[i]; return [a[0] + (b[0] - a[0]) * q + side, a[1] + (b[1] - a[1]) * q + up - sag * 4 * q * (1 - q), a[2] + (b[2] - a[2]) * q]; }), 0.022, 3);
  // Awnings and tall wordless signs on the shops of the main streets, as shopping streets here have them. A shop gets them where the map has its wall.
  for (const road of streets.slice(0, 3)) for (const k of [-1, 1]) for (let d = 5; d < road.end - 3; d += 3.8) {
    const { c, t, o } = road.side(d, k), beside = (u) => [c[0] + t[0] * u, c[1] + t[1] * u], [p, q] = [-1.8, 1.8].map((u) => room(beside(u), o, fronts));
    if (!p[1] || !q[1] || abs(p[0] - q[0]) > 0.8 || rnd() < 0.2) continue;
    const P = (u, y, out) => { const v = (u < 0 ? p[0] : q[0]) - out, m = beside(u); return [m[0] + o[0] * v - spot[0], y, -(m[1] + o[1] * v - spot[1])]; }, at = [c[0] + o[0] * p[0], c[1] + o[1] * p[0]];
    lifted(over(at), () => {
      const cloth = pick(CLOTH), out = 1.5 + rnd() * 0.5;
      sheet(cloth, P(-1.8, 2.75, out), P(1.8, 2.75, out), P(1.8, 3.5, 0), P(-1.8, 3.5, 0)); sheet(cloth, P(-1.8, 2.45, out), P(1.8, 2.45, out), P(1.8, 2.75, out), P(-1.8, 2.75, out));
      const high = min(p[1].up, q[1].up) - 0.5; if (high < 7 || rnd() < 0.35) return;
      const y0 = 4.3 + rnd(), y1 = min(high, y0 + 2.5 + rnd() * 3), u = -1.5, mat = pick(SIGN), thick = 0.1, ring = (y) => [P(u - thick, y, 1.5), P(u + thick, y, 1.5), P(u + thick, y, 0.3), P(u - thick, y, 0.3)], rings = [ring(y0), ring(y1)]; if (k < 0) rings.forEach((x) => x.reverse());
      s.skin(mat, rings, { base: true }); for (const y of [y0 + 0.3, y1 - 0.3]) s.bar(STEEL, P(u, y, 0.3), P(u, y, -0.1), 0.06);
    });
  }
  console.log(mapped[0], "stalls where the map has them");
  return count;
}
const within = ([x, y], r) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };

/** Fengyuan Stadium's running track around a grass field, laid on the ground: a standard 400 m oval, set in the middle of OpenStreetMap's outline and turned the same way. The city's survey already has the grandstand north of it. */
const OVAL = { at: [-125.5, 1004.2], turn: 0.4864, straight: 84.39, inner: 36.5, lane: 1.22, lanes: 8 }, TRACK_FLOOR = 55.6;
function track() {
  const { at, turn, straight, inner, lane, lanes } = OVAL, ground = groundOf(scene().hills), c = cos(turn), d = sin(turn), outer = inner + lane * lanes, RUN = "paint #a5483a", GRASS = "paint #5f8746", LINE = "paint #e9e4da";
  /** A little above the highest ground close by, so that no bump of the map's ground shows through. */
  const top = (e, n) => { let y = -Infinity; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) y = max(y, ground(e + i * 5, n + j * 5)); return y + 0.1; };
  const P = (u, v, up) => { const e = u * c - v * d, n = u * d + v * c; return [e, top(at[0] + e, at[1] + n) - TRACK_FLOOR + up, -n]; };
  /** The oval at a distance `q` from the inner edge of the track, as points in order. */
  const TURNS = 28, STRAIGHTS = 24, ring = (q, up) => { const R = inner + q, out = [], h = straight / 2; for (let i = 0; i < STRAIGHTS; i++) out.push(P(-h + (straight * i) / STRAIGHTS, -R, up)); for (let i = 0; i < TURNS; i++) { const a = -PI / 2 + (PI * i) / TURNS; out.push(P(h + cos(a) * R, sin(a) * R, up)); } for (let i = 0; i < STRAIGHTS; i++) out.push(P(h - (straight * i) / STRAIGHTS, R, up)); for (let i = 0; i < TURNS; i++) { const a = PI / 2 + (PI * i) / TURNS; out.push(P(-h + cos(a) * R, sin(a) * R, up)); } return out; };
  const band = (m, a, b, up) => { const p = ring(a, up), q = ring(b, up); p.forEach((_, i) => { const j = (i + 1) % p.length; s.quad(m, p[i], q[i], q[j], p[j]); }); };
  band(RUN, 0, lane * lanes, 0.14);
  // Its edge, down into the ground
  { const p = ring(lane * lanes, 0.14), q = ring(lane * lanes, -1.6); p.forEach((_, i) => { const j = (i + 1) % p.length; sheet("concrete #a8a59c", p[i], p[j], q[j], q[i]); }); }
  for (let i = 0; i <= lanes; i++) band(LINE, i * lane - 0.06, i * lane + 0.06, 0.26);
  // The field, in strips that follow the ground
  for (let v = -inner; v < inner - 0.01; v += inner / 9) { const w = v + inner / 9, x = (y) => straight / 2 + Math.sqrt(max(0, inner ** 2 - y ** 2)), N = 30; for (let i = 0; i < N; i++) { const q = (y, k) => P(-x(y) + (2 * x(y) * k) / N, y, 0.12); s.quad(GRASS, q(v, i), q(v, i + 1), q(w, i + 1), q(w, i)); } }
  // The finish line, across the straight in front of the grandstand
  s.quad(LINE, P(-straight / 2, inner, 0.2), P(-straight / 2 + 0.3, inner, 0.2), P(-straight / 2 + 0.3, outer, 0.2), P(-straight / 2, outer, 0.2));
}

const [what, file] = process.argv.slice(2);
if (what === "temple") temple(); else if (what === "track") track(); else console.log(market([28, -6]), "stalls");
writeFileSync(file, glb(s));
let n = 0; for (const p of s.sets.values()) n += p.length / 9; console.log(file, n, "triangles");
