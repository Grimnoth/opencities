// The Capitolio in Havana.   node site/scripts/art/havana-capitolio.mjs OUT.glb
// Plan from OpenStreetMap relation 12639209. Total height 91.72 m. Levels and details are read from openly licensed photos on Wikimedia Commons:
//   "09423 - Havanna Capitol E facade.jpg" by Virtual-Pano, CC BY 4.0
//   "El Capitolio, La Habana, 2024.jpg" by Dudva, CC0
// Meters. +x is the front (the east side, toward the Paseo), +y is north along the building. The map turns it by 9 degrees.
import { kit, gon } from "./temple-kit.mjs";

const out = process.argv[2]; if (!out) throw new Error("Say where to save the model: OUT.glb");
const k = kit(), { PI, cos, sin, sqrt } = Math, TAU = 2 * PI;
const STONE = "ashlar #ddd3bf", TRIM = "stone #e4dbc9", GRANITE = "stone #cdccc6", STEPS = "stone #bdbab1", ROOF = "concrete #b7b0a2", GOLD = "gold #dcae45", DARK = "glass #39434a", DOOR = "metal #4a3b2c";

/** A round column with a base and a capital. `leaf` flares the capital as a Corinthian one does. */
function column(x, y, low, high, r, { m = TRIM, leaf = false, n = 12 } = {}) {
  const cap = r * (leaf ? 2.2 : 0.9);
  k.box(m, x, y, r * 2.7, r * 2.7, low, low + r * 0.45);
  k.lathe(m, x, y, [[r * 1.3, low + r * 0.45], [r * 1.3, low + r * 0.7], [r * 1.05, low + r * 0.95], [r, low + r * 1.1], [r * 0.99, low + (high - low) * 0.35], [r * 0.85, high - cap - r * 0.2], [r * 0.95, high - cap], ...(leaf ? [[r * 0.92, high - cap * 0.7], [r * 1.15, high - cap * 0.45], [r * 1.05, high - cap * 0.4], [r * 1.4, high - r * 0.3]] : [[r * 1.15, high - r * 0.5]])], n);
  k.box(m, x, y, r * 2.7, r * 2.7, high - r * 0.35, high);
}
/** The two scrolls of an Ionic capital, seen from the front (`along` y) or from the side. */
function scrolls(m, x, y, z, r, front = true) { for (const q of [-1, 1]) front ? k.bar(m, [x - r, y + q * r * 1.15, z], [x + r, y + q * r * 1.15, z], r * 0.75, r * 0.75) : k.bar(m, [x + q * r * 1.15, y - r, z], [x + q * r * 1.15, y + r, z], r * 0.75, r * 0.75); }
/** A block with its outline as [x0, x1, y0, y1]. */
const block = (m, x0, x1, y0, y1, low, high) => k.box(m, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, low, high);
const ring = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A main cornice around an outline, with its small blocks underneath. */
function cornice(outline, z, { tall = 1.5, deep = 1.1, teeth = 1.1 } = {}) {
  k.molding(TRIM, outline, [[0, z], [0.18, z + tall * 0.12], [0.18, z + tall * 0.42], [deep * 0.85, z + tall * 0.55], [deep, z + tall * 0.62], [deep, z + tall * 0.82], [deep * 1.12, z + tall], [0, z + tall]]);
  outline.forEach(([ax, ay], i) => { const [bx, by] = outline[(i + 1) % outline.length], l = Math.hypot(bx - ax, by - ay), many = Math.floor(l / teeth); if (l < 2) return; const d = [(bx - ax) / l, (by - ay) / l], q = [d[1], -d[0]];
    for (let j = 0; j < many; j++) { const u = (j + 0.5) * (l / many), x = ax + d[0] * u, y = ay + d[1] * u; k.bar(TRIM, [x + q[0] * 0.1, y + q[1] * 0.1, z + tall * 0.44], [x + q[0] * deep * 0.78, y + q[1] * deep * 0.78, z + tall * 0.44], 0.36, 0.3); } });
}

// Levels: ground floor, column foot, column head, main cornice, attic.
const FLOOR = 9, HEAD = 20.6, TOP = 22.8, ATTIC = 28.6;

// 1. The two long wings with their courtyards, and an end pavilion at the corners.
for (const q of [-1, 1]) {
  const Y = (a, b) => (q > 0 ? [a, b] : [-b, -a]);
  // The solid middle of the wing, around the courtyard.
  block(STONE, -24, -7, ...Y(15, 78), -3, HEAD); block(STONE, 8.6, 24, ...Y(15, 78), -3, HEAD); block(STONE, -7, 8.6, ...Y(15, 20), -3, ATTIC - 1); block(STONE, -7, 8.6, ...Y(60, 78), -3, ATTIC - 1);
  k.box(ROOF, 0.8, q * 40, 15.6, 40, -0.2, 0.12);
  for (const s of [-1, 1]) {
    // The ground floor below the open gallery, with arched windows, and the gallery's floor.
    const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), foot = [Y(16.5, 62), Y(62, 78)];
    for (const [f, [y0, y1]] of foot.entries()) {
      const front = f ? 29.6 : 28.4, a = s > 0 ? [front, y0] : [-front, y1], b = s > 0 ? [front, y1] : [-front, y0], w = k.wall(STONE, a, b, -3, FLOOR), many = f ? 3 : 9, step = (y1 - y0) / many;
      for (let i = 0; i < many; i++) w.window((i + 0.5) * step, 2.2, 4.9, 1.7, { arch: "round", glass: DARK, frame: TRIM, deep: 0.5, bars: 2, rows: 1, hood: 0.08, parts: 8 });
      w.course(TRIM, 0, w.long, [[0, 0.2], [0.3, 0.2], [0.3, 1.1], [0, 1.25]]); w.course(TRIM, 0, w.long, [[0, FLOOR - 0.9], [0.3, FLOOR - 0.7], [0.3, FLOOR - 0.15], [0, FLOOR]]); w.done();
      block(TRIM, ...X(24, front), y0, y1, FLOOR - 0.3, FLOOR + 0.02);
    }
    // The open gallery: columns in front of a wall with tall windows.
    const [g0, g1] = Y(16.5, 62), a = s > 0 ? [24.02, g0] : [-24.02, g1], b = s > 0 ? [24.02, g1] : [-24.02, g0], w = k.wall(STONE, a, b, FLOOR, HEAD), bays = 10, step = 45.5 / bays;
    for (let i = 0; i < bays; i++) w.window((i + 0.5) * step, FLOOR + 1, FLOOR + 6.6, 1.9, { glass: DARK, frame: TRIM, deep: 0.4, bars: 2, rows: 3, hood: 0.12, sill: 0.25 });
    w.done();
    for (let i = 0; i <= bays; i++) { const y = q * (17.4 + (i * (61.2 - 17.4)) / bays), x = s * 27.4; column(x, y, FLOOR, HEAD, 0.62); scrolls(TRIM, x, y, HEAD - 0.5, 0.62); }
    // A low rail between the columns.
    for (let i = 0; i < bays; i++) { const y0 = q * (17.4 + (i * 43.8) / bays), y1 = q * (17.4 + ((i + 1) * 43.8) / bays), x = s * 27.7; k.bar(TRIM, [x, y0, FLOOR + 1.05], [x, y1, FLOOR + 1.05], 0.3, 0.18); for (let j = 1; j < 9; j++) { const y = y0 + ((y1 - y0) * j) / 9; k.box(TRIM, x, y, 0.16, 0.16, FLOOR, FLOOR + 1); } }
    // The corner pavilion: solid piers with four columns between them.
    const [p0, p1] = Y(62, 78); block(STONE, ...X(24, 29.6), ...Y(62, 65), FLOOR, HEAD); block(STONE, ...X(24, 29.6), ...Y(75, 78), FLOOR, HEAD);
    const c = s > 0 ? [26.4, p0 + 3] : [-26.4, p1 - 3], d = s > 0 ? [26.4, p1 - 3] : [-26.4, p0 + 3], v = k.wall(STONE, c, d, FLOOR, HEAD); for (let i = 0; i < 3; i++) v.window(1.67 + i * 3.33, FLOOR + 1, FLOOR + 6.6, 1.9, { glass: DARK, frame: TRIM, deep: 0.4, bars: 2, rows: 3, hood: 0.12, sill: 0.25 }); v.done();
    for (let i = 0; i < 4; i++) { const y = q * (65.7 + i * 2.87), x = s * 28.4; column(x, y, FLOOR, HEAD, 0.55); scrolls(TRIM, x, y, HEAD - 0.45, 0.55); }
    // The beam over the columns, the cornice and the attic above.
    block(STONE, ...X(22, 28.4), ...Y(15, 62), HEAD, ATTIC - 0.5); block(STONE, ...X(22, 29.8), p0, p1, HEAD, ATTIC + 0.3);
    block(ROOF, ...X(8, 24), ...Y(15, 78), HEAD, ATTIC - 1.2);
    cornice(ring(...X(22, 28.4), ...Y(15, 62)), HEAD + 0.9); cornice(ring(...X(22, 29.8), p0, p1), HEAD + 0.9);
    k.molding(TRIM, ring(...X(22, 28.4), ...Y(15, 62)), [[0, ATTIC - 1], [0.25, ATTIC - 0.8], [0.25, ATTIC - 0.5], [-0.6, ATTIC - 0.5]]); k.molding(TRIM, ring(...X(22, 29.8), p0, p1), [[0, ATTIC - 0.2], [0.3, ATTIC], [0.3, ATTIC + 0.3], [-0.6, ATTIC + 0.3]]);
    k.skin(ROOF, [[ring(...X(9, 29.2), ...Y(62.6, 77.4)), ATTIC + 0.3], [ring(...X(13, 25), ...Y(66.5, 73.5)), ATTIC + 1.6]]);
  }
  // 2. The round hall at the end, for each chamber: half-round, with columns all around.
  const n = 36, R = 19.4, cy = 82.5, arc = (r, y0 = 77) => { const l = []; for (let i = 0; i <= n; i++) { const a = (i / n) * PI; l.push([r * cos(a), q * (cy + r * sin(a))]); } l.push([-r, q * y0], [r, q * y0]); return q > 0 ? l : l.reverse(); };
  k.prism(STONE, arc(R + 0.9), -3, FLOOR); k.molding(TRIM, arc(R + 0.9), [[0, 0.2], [0.3, 0.2], [0.3, 1.1], [0, 1.25]]); k.molding(TRIM, arc(R + 0.9), [[0, FLOOR - 0.9], [0.3, FLOOR - 0.7], [0.3, FLOOR - 0.15], [0, FLOOR]]);
  k.prism(STONE, arc(R - 2.2), FLOOR, HEAD); k.prism(STONE, arc(R + 0.3), HEAD, ATTIC - 0.4, { base: true }); cornice(arc(R + 0.3), HEAD + 0.9, { teeth: 99 }); k.molding(TRIM, arc(R + 0.3), [[0, ATTIC - 0.9], [0.25, ATTIC - 0.7], [0.25, ATTIC - 0.4], [-0.6, ATTIC - 0.4]]);
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI, x = (R - 0.6) * cos(a), y = q * (cy + (R - 0.6) * sin(a)); column(x, y, FLOOR, HEAD, 0.58); }
  for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * PI, t = 0.95 / (R - 2.2), P = (b, r, z) => [r * cos(b), q * (cy + r * sin(b)), z], face = (m, r, h, z0, z1) => (q > 0 ? k.quad(m, P(a - h, r, z0), P(a + h, r, z0), P(a + h, r, z1), P(a - h, r, z1)) : k.quad(m, P(a + h, r, z0), P(a - h, r, z0), P(a - h, r, z1), P(a + h, r, z1))); face(TRIM, R - 2.08, t * 1.3, FLOOR + 0.8, FLOOR + 7); face(DARK, R - 2.02, t, FLOOR + 1.1, FLOOR + 6.7); face(DARK, R + 0.98, t * 0.85, 2.2, 5.6); }
  k.lathe(ROOF, 0, q * 80, [[14, ATTIC - 0.6], [13.4, ATTIC + 0.6], [9, ATTIC + 1.9], [0.01, ATTIC + 2.6]], 32);
}

// 3. The middle: the great portico in front, a plainer one behind, and the base of the dome.
const W = 17.6, ATT = 33.6;
block(STONE, -27, 27, -W, W, -3, 29); block(ROOF, -26, 26, -W + 1, W - 1, 29, 30.2);
for (const s of [1, -1]) {
  const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), face = 39.4, H = 23.1;
  block(STONE, ...X(26, face), -W, W, -3, FLOOR - 0.05); block(TRIM, ...X(26, face), -W, W, FLOOR - 0.05, FLOOR + 0.03);
  // The solid piers left and right of the columns, and the wall behind them with three doors.
  for (const e of [-1, 1]) block(STONE, ...X(26.5, face), e > 0 ? 13 : -W, e > 0 ? W : -13, FLOOR, H);
  const a = s > 0 ? [28.4, -13] : [-28.4, 13], b = s > 0 ? [28.4, 13] : [-28.4, -13], w = k.wall(STONE, a, b, FLOOR, H);
  for (let i = -1; i <= 1; i++) { w.window(13 + i * 4.7, FLOOR + 0.05, FLOOR + 6.8, 2.5, { glass: DOOR, frame: "metal #5b4a35", deep: 0.6, bars: 2, rows: 4, hood: 0.18, hoodOf: TRIM }); w.block(TRIM, 13 + i * 4.7 - 1.75, 13 + i * 4.7 + 1.75, FLOOR + 9, FLOOR + 11.6, 0.18); }
  for (const i of [-2, 2]) { w.window(13 + i * 4.7, FLOOR + 1, FLOOR + 5.8, 1.7, { glass: DARK, frame: TRIM, deep: 0.4, bars: 2, rows: 2, hood: 0.12 }); w.block(TRIM, 13 + i * 4.7 - 1.5, 13 + i * 4.7 + 1.5, FLOOR + 9, FLOOR + 11.6, 0.18); }
  w.done();
  for (const [row, x] of [37.7, 32.6].entries()) for (let i = 0; i < 6; i++) { const y = -11.6 + i * 4.64; column(s * x, y, FLOOR, H, 0.775, { m: GRANITE, n: row ? 10 : 18 }); scrolls(GRANITE, s * x, y, H - 0.62, 0.82); }
  // Beam, band of ornament, cornice and the tall attic.
  block(STONE, ...X(26.5, face), -W, W, H, 27.2); k.molding(TRIM, ring(...X(26.5, face), -W, W), [[0, H + 0.1], [0.22, H + 0.15], [0.22, H + 0.95], [0, H + 1]]); cornice(ring(...X(26.5, face), -W, W), 26.4, { tall: 2, deep: 1.7, teeth: 1.25 });
  block(STONE, ...X(27, face - 0.9), -W + 0.7, W - 0.7, 27.2, ATT); k.molding(TRIM, ring(...X(27, face - 0.9), -W + 0.7, W - 0.7), [[0, 28.4], [0.3, 28.5], [0.3, 29.1], [0, 29.3]]); k.molding(TRIM, ring(...X(27, face - 0.9), -W + 0.7, W - 0.7), [[0, ATT - 1.1], [0.5, ATT - 0.7], [0.5, ATT - 0.1], [0.6, ATT + 0.1], [-0.8, ATT + 0.1]]);
}
// The great stairs, 28 m long, between two rows of stepped blocks. The rear stairs are short.
const many = 55; for (let i = 0; i < many; i++) { const x0 = 39.4 + (i * 28) / many, z = FLOOR - ((i + 1) * FLOOR) / (many + 1); block(STEPS, x0 - 0.02, x0 + 28 / many, -15, 15, Math.max(-1.5, z - 1.2), z); }
k.prism(STEPS, ring(39.4, 40.4, -15, 15), -3, FLOOR - 0.9); for (let i = 0; i < 6; i++) { const x0 = 39.4 + i * 4.6; for (const e of [-1, 1]) { const z = FLOOR + 0.6 - i * 1.42; k.box(GRANITE, x0 + 2.3, e * 16.5, 4.6, 3.2, -2, z); k.box(TRIM, x0 + 2.3, e * 16.5, 4.7, 3.4, z, z + 0.3); } }
for (let i = 0; i < 24; i++) { const x0 = 39.4 + (i * 11) / 24, z = FLOOR - ((i + 1) * FLOOR) / 25; block(STEPS, -x0 - 11 / 24, -x0 + 0.02, -12, 12, Math.max(-1.5, z - 1.2), z); } for (const e of [-1, 1]) k.box(GRANITE, -44.9, e * 13, 11, 2, -2, FLOOR * 0.55);
for (const e of [-1, 1]) k.box(GRANITE, 42, e * 16.5, 4.2, 2.9, FLOOR + 0.9, FLOOR + 2.4); // the two plain pedestals beside the stairs

// 4. The dome. A square base with cut corners, the ring of columns, a second drum with arched windows, and sixteen ribs over gold.
const cut = (h, c) => [[h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h], [h - c, -h]];
k.prism(STONE, cut(17.4, 5), 29, 40); k.molding(TRIM, cut(17.4, 5), [[0, 38.6], [0.5, 39.1], [0.5, 39.8], [-1, 40]]);
k.lathe(STONE, 0, 0, [[17.6, 40], [17.6, 43.2], [17.2, 43.4], [17.2, 45.6], [17.5, 45.9], [17.5, 46.5], [12.4, 46.5]], 64);
const D = 28, r1 = 15.9; k.lathe(STONE, 0, 0, [[12.6, 46.5], [12.6, 58]], 56);
for (let i = 0; i < D; i++) { const a = ((i + 0.5) / D) * TAU; column(r1 * cos(a), r1 * sin(a), 46.5, 57.6, 0.6, { leaf: true, n: 12 }); }
/** A pane on a round wall. */
const pane = (m, a, h, r, z0, z1) => k.quad(m, [r * cos(a - h), r * sin(a - h), z0], [r * cos(a + h), r * sin(a + h), z0], [r * cos(a + h), r * sin(a + h), z1], [r * cos(a - h), r * sin(a - h), z1]);
for (let i = 0; i < D; i += 2) { const a = (i / D) * TAU; pane(TRIM, a, 0.105, 12.72, 47.2, 53.6); pane(DARK, a, 0.078, 12.8, 47.4, 53.2); }
k.lathe(TRIM, 0, 0, [[14.9, 57.6], [16.7, 57.6], [16.7, 58.4], [16.9, 58.5], [16.9, 59.3], [17.9, 60], [18.1, 60.2], [18.1, 60.7], [18.3, 61], [14, 61.1]], 72);
for (let i = 0; i < 112; i++) { const a = (i / 112) * TAU; k.bar(TRIM, [16.8 * cos(a), 16.8 * sin(a), 59.35], [17.7 * cos(a), 17.7 * sin(a), 59.6], 0.4, 0.34); }
// The stone rail around the terrace.
for (let i = 0; i < 28; i++) { const a = ((i + 0.5) / 28) * TAU, b = ((i + 1.5) / 28) * TAU, r = 16.6, P = (t, z) => [r * cos(t), r * sin(t), z]; k.box(TRIM, ...P(a).slice(0, 2), 0.7, 0.7, 61, 62.6, (a * 360) / TAU); k.bar(TRIM, P(a, 62.3), P(b, 62.3), 0.36, 0.24); k.bar(TRIM, P(a, 61.2), P(b, 61.2), 0.36, 0.24); for (let j = 1; j < 8; j++) { const t = a + ((b - a) * j) / 8; k.box(TRIM, r * cos(t), r * sin(t), 0.2, 0.2, 61.2, 62.3); } }
k.lathe(STONE, 0, 0, [[13.1, 61], [13.1, 62], [12.8, 62.1], [12.8, 68.4]], 64);
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * TAU, h = 0.082, z = 65.9, r = 12.92, P = (t, up) => [r * cos(t), r * sin(t), up], arch = []; for (let j = 0; j <= 10; j++) { const f = PI - (j / 10) * PI; arch.push([a - h * cos(PI - f), z + h * r * sin(f)]); }
  pane(DARK, a, h, r, 63.4, z); for (let j = 0; j < 10; j++) { const [t0, z0] = arch[j], [t1, z1] = arch[j + 1], c = P(a, z), p = P(t0, z0), q = P(t1, z1); k.tri(DARK, c, t0 < t1 ? p : q, t0 < t1 ? q : p); k.bar(TRIM, p, q, 0.24, 0.24); }
  for (const e of [-1, 1]) k.bar(TRIM, P(a + e * h, 63.2), P(a + e * h, z), 0.24, 0.24); for (const e of [-0.13, 0.13]) { const t = a + TAU / 32 + e * 0.35; k.bar(TRIM, P(t, 62.2), P(t, 68), 0.5, 0.36); }
}
k.lathe(TRIM, 0, 0, [[12.8, 68], [13.2, 68.2], [13.2, 68.9], [14.1, 69.5], [14.2, 70], [12.2, 70.1]], 64);
for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, b = ((i + 1) / 48) * TAU, P = (t, z) => [13.7 * cos(t), 13.7 * sin(t), z]; k.bar("metal #4b4d4e", P(a, 71.1), P(b, 71.1), 0.09, 0.09); k.bar("metal #4b4d4e", P(a, 70), P(a, 71.1), 0.08, 0.08); }
// The shell: a tall half egg. `line(t)` gives its radius and height from the foot to the lantern.
const line = (t) => { const a = t * 1.33; return [12 * cos(a) ** 0.92, 70.1 + 12.1 * (sin(a) / sin(1.33))]; }, S = 14, shell = Array.from({ length: S + 1 }, (_, i) => line(i / S));
k.lathe(TRIM, 0, 0, [[12.3, 70], [12.3, 71], [12, 71.1]], 64); k.lathe(GOLD, 0, 0, shell, 64);
for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU; for (let j = 0; j < S; j++) { const [q0, z0] = shell[j], [q1, z1] = shell[j + 1], half = (r) => Math.max(0.24, r * 0.082), side = [-sin(a), cos(a)], P = (r, z, e, up) => [(r + up) * cos(a) + side[0] * e * half(r), (r + up) * sin(a) + side[1] * e * half(r), z + up * 0.3], u = 0.42;
  k.quad(TRIM, P(q0, z0, -1, u), P(q0, z0, 1, u), P(q1, z1, 1, u), P(q1, z1, -1, u)); k.quad(TRIM, P(q0, z0, -1, -0.2), P(q0, z0, -1, u), P(q1, z1, -1, u), P(q1, z1, -1, -0.2)); k.quad(TRIM, P(q0, z0, 1, u), P(q0, z0, 1, -0.2), P(q1, z1, 1, -0.2), P(q1, z1, 1, u)); } }
// The lantern: a ring of small columns around a light, a cap and a thin tip.
k.lathe(TRIM, 0, 0, [[3.4, 81.6], [3.6, 82.1], [3.6, 82.6], [3.1, 82.8], [1.7, 82.8]], 32); k.lathe("lamp #f3e3b8", 0, 0, [[1.55, 82.8], [1.55, 86.4]], 20);
for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; column(2.5 * cos(a), 2.5 * sin(a), 82.8, 86.4, 0.24, { n: 8 }); }
k.lathe(TRIM, 0, 0, [[1.7, 86.4], [2.9, 86.4], [2.9, 86.9], [3.2, 87.2], [3.2, 87.4], [2.5, 87.5], [2.1, 88.3], [1.3, 88.9], [0.5, 89.2], [0.3, 89.4]], 28); k.lathe(GOLD, 0, 0, [[0.28, 89.3], [0.34, 89.7], [0.14, 90], [0.06, 91.72]], 10);
k.save(out);
