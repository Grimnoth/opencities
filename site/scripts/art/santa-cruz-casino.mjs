// The Casino of the Santa Cruz Beach Boardwalk, with the Cocoanut Grove, the Sun Room, the round tower on the beach and Neptune's Kingdom behind its long arcade.
// Run with: node site/scripts/art/santa-cruz-casino.mjs
// Where the walls stand and how high the roofs are comes from the USGS laser scan of 2020. Colors, arches and windows follow openly licensed photos on Wikimedia Commons.
import { drawing, frame, put } from "./santa-cruz-kit.mjs";

const { PI, cos, sin, abs } = Math;
const CREAM = "paint #e8d083", PALE = "paint #efe3b4", WHITE = "paint #ecebe3", ROOF = "slate #5c4142", FLAT = "concrete #a9a49b", TEAL = "paint #7fcdb4", RED = "paint #8d2e35", PLUM = "paint #55284a", SHADE = "paint #4a2331", COLUMN = "paint #7b2747", CAP = "paint #a33233", PANE = "glass #39454e", DARK = "paint #2c2a2e", LAMP = "lamp #ffdf9e", IRON = "paint #3b4a46", WOOD = "paint #8a6a4c", PAVE = "concrete #c3bcae";
const PENNANTS = ["#d9a92c", "#c02f5a", "#3f9fb5", "#d4622a", "#5b3f86", "#2f8f86", "#b9353a"].map((c) => `paint ${c}`);
const PROM = 4.85, SAND = 2.6;
/** The long arcade faces the beach: u runs east along it from the round tower, v inland. */
const A = frame(-117, 138.2, 9.9), LONG = 92.9;
/** The Casino itself stands a little more turned. */
const C = frame(-159, 126, 15.5), ROUND = [-128, 136.3];

function make(how) {
  const d = drawing(), near = how === "near", far = how === "far", detail = !far;
  const wall = (f, v, dir = -1) => (u, z, out = 0) => [...f(u, v + dir * out), z];
  /** A flat piece on a wall that faces -v, from u0 to u1, standing out a little. */
  const panel = (m, f, u0, u1, v, z0, z1, out = 0.04) => d.box(m, f, u0, u1, v - out, v + 0.02, z0, z1, { base: true });
  /** The same on a wall that faces +v, +u or -u. */
  const back = (m, f, u0, u1, v, z0, z1, out = 0.04) => d.box(m, f, u0, u1, v - 0.02, v + out, z0, z1, { base: true });
  const side = (m, f, u, v0, v1, z0, z1, out) => d.box(m, f, Math.min(u, u + out), Math.max(u, u + out), v0, v1, z0, z1, { base: true });
  const pole = (p, z, i, tall = 3.4) => { if (far) return; d.pole("paint #d9d9d4", [...p, z], [...p, z + tall], 0.05, 0.035, near ? 6 : 4, false); const m = PENNANTS[i % PENNANTS.length], t = z + tall; d.tri(m, [...p, t - 0.95], [p[0] + 1.25, p[1] + 0.25, t - 0.5], [...p, t - 0.05]); d.tri(m, [...p, t - 0.05], [p[0] + 1.25, p[1] + 0.25, t - 0.5], [...p, t - 0.95]); };
  /** A roof with an even, rounded slope, as rows of strips along u. `list` holds [v, z]. */
  const vault = (m, f, u0, u1, list, end = m) => { for (let i = 0; i + 1 < list.length; i++) { const [[v, z], [w, y]] = [list[i], list[i + 1]]; d.quad(m, [...f(u0, v), z], [...f(u1, v), z], [...f(u1, w), y], [...f(u0, w), y]); d.quad(end, [...f(u1, v), list[0][1]], [...f(u1, w), list[0][1]], [...f(u1, w), y], [...f(u1, v), z]); d.quad(end, [...f(u0, w), list[0][1]], [...f(u0, v), list[0][1]], [...f(u0, v), z], [...f(u0, w), y]); } };

  // The arcade: round arches on plum columns, a floor of windows above, and shops in the shade behind.
  const bays = 20, from = 7, bay = (LONG - from) / bays, SPRING = 8.25, LEDGE = 10.35, DEEP = 5.2, TOP = 14.5, HIGH = 18.2, tallTo = 24.2, top = (u) => (u < tallTo ? HIGH : TOP);
  const arch = (u0, u1, v, z0, z1, r, m, thick, n = far ? 6 : near ? 16 : 10) => {
    const c = (u0 + u1) / 2, at = (i) => { const a = PI - (i / n) * PI; return [c + r * cos(a), z0 + r * sin(a)]; }, ring = Array.from({ length: n + 1 }, (_, i) => at(i)), f = A, p = (u, z, o = 0) => [...f(u, v + o), z];
    for (let i = 0; i < n; i++) { const [a, b] = [ring[i], ring[i + 1]]; d.quad(m, p(a[0], a[1]), p(b[0], b[1]), p(b[0], z1), p(a[0], z1)); d.quad(m, p(b[0], b[1], thick), p(a[0], a[1], thick), p(a[0], z1, thick), p(b[0], z1, thick)); d.quad(m, p(a[0], a[1]), p(a[0], a[1], thick), p(b[0], b[1], thick), p(b[0], b[1])); }
    for (const [a, b] of [[u0, c - r], [c + r, u1]]) { d.quad(m, p(a, z0), p(b, z0), p(b, z1), p(a, z1)); d.quad(m, p(b, z0, thick), p(a, z0, thick), p(a, z1, thick), p(b, z1, thick)); d.quad(m, p(a, z0, thick), p(b, z0, thick), p(b, z0), p(a, z0)); }
    return { c, ring, p };
  };
  for (let k = 0; k <= bays; k++) {
    const u = from + k * bay;
    d.turned(COLUMN, A(u, 0.35), [[0.5, PROM - 0.2], [0.5, PROM + 0.35], [0.43, PROM + 0.4], [0.4, SPRING - 0.45]], far ? 6 : near ? 14 : 8); d.turned(CAP, A(u, 0.35), [[0.4, SPRING - 0.45], [0.55, SPRING - 0.2], [0.55, SPRING], [0, SPRING]], far ? 6 : near ? 14 : 8);
    if (near) { d.turned(PALE, A(u, -0.02), [[0, SPRING + 0.7], [0.32, SPRING + 0.85], [0.4, SPRING + 1.25], [0.28, SPRING + 1.6], [0, SPRING + 1.7]], 10, { ky: 0.35, turn: 9.9 }); }
    if (k === bays) break;
    const w = u + bay, { c, ring, p } = arch(u, w, 0, SPRING, LEDGE, 1.78, WHITE, 0.7);
    if (near) for (let i = 0; i + 1 < ring.length; i++) d.rod(PALE, p(c + (ring[i][0] - c) * 1.05, SPRING + (ring[i][1] - SPRING) * 1.05, -0.03), p(c + (ring[i + 1][0] - c) * 1.05, SPRING + (ring[i + 1][1] - SPRING) * 1.05, -0.03), 0.13, 0.08);
    // Bulbs follow each arch, and the ceiling behind it is lit.
    if (detail) for (let i = 1; i < ring.length - 1; i += near ? 2 : 3) d.bulb(LAMP, p(ring[i][0] * 0.97 + c * 0.03, ring[i][1] - 0.08, 0.3), 0.07);
    d.box(LAMP, A, c - 1, c + 1, 2.6, 2.85, LEDGE - 0.22, LEDGE - 0.16, { base: true });
    // Shop fronts, each in its own color.
    const shop = ["#2d6f86", "#b5532a", "#8a2431", "#23395d", "#c08a2c", "#2f6a4d"][k % 6];
    d.box(`paint ${shop}`, A, u, w, DEEP, DEEP + 0.3, PROM - 0.2, LEDGE, { cap: false });
    if (detail) { panel(PANE, A, u + 0.35, w - 0.35, DEEP, PROM + 0.9, 7.6, 0.03); panel(LAMP, A, u + 0.6, w - 0.6, DEEP, 7.85, 8.5, 0.05); d.box(WOOD, A, u + 0.2, w - 0.2, DEEP - 0.7, DEEP, PROM, PROM + 0.95); if (near) for (const q of [0.37, 0.63]) panel(`paint ${shop}`, A, u + bay * q - 0.05, u + bay * q + 0.05, DEEP, PROM + 0.9, 7.6, 0.08); }
  }
  d.box(WHITE, A, from - 0.4, LONG + 0.4, 0, DEEP + 0.3, LEDGE - 0.05, LEDGE, { base: true });
  // The part between the round tower and the arcade has two tall arched windows in yellow frames.
  d.box(WHITE, A, -2, from - 0.4, 0, 12, PROM - 0.6, HIGH, { top: FLAT });
  if (detail) for (const [z, y] of [[PROM, 8], [11, 13]]) for (const [r, m, out] of [[1.95, CREAM, 0.08], [1.55, PANE, 0.13]]) {
    const n = near ? 14 : 8, c = 2.9, pts = [[c - r, z], [c + r, z], ...Array.from({ length: n + 1 }, (_, i) => [c + r * cos((i / n) * PI), y + r * sin((i / n) * PI)])], mid = [...A(c, -out), y];
    pts.forEach((q, i) => { const w = pts[(i + 1) % pts.length]; d.tri(m, mid, [...A(q[0], -out), q[1]], [...A(w[0], -out), w[1]]); });
  }
  // Upper floors.
  const upper = (u0, u1, v0, v1, z1) => d.box(WHITE, A, u0, u1, v0, v1, LEDGE, z1, { top: FLAT });
  upper(from - 0.4, tallTo, 0, 14, HIGH); upper(tallTo, LONG + 0.4, 0, 21.4, TOP);
  const strip = (u, w, z0, z1) => {
    panel(PANE, A, u + 0.55, w - 0.55, 0, z0, z1, 0.05);
    if (!detail) return;
    const c = (u + w) / 2; panel(WHITE, A, c - 0.09, c + 0.09, 0, z0, z1, 0.12); if (near) { for (const q of [-0.8, 0.8]) panel(DARK, A, c + q - 0.03, c + q + 0.03, 0, z0, z1, 0.08); panel(WHITE, A, u + 0.45, w - 0.45, 0, z0 - 0.16, z0, 0.2); }
  };
  for (let k = 0; k < bays; k++) { const u = from + k * bay, w = u + bay; strip(u, w, 11, 13); if (w < tallTo + 0.5) strip(u, w, 15, 17); if (near) panel(PALE, A, u - 0.28, u + 0.28, 0, LEDGE + 0.2, u < tallTo ? 17.4 : 13.5, 0.16); }
  const cornice = (f, u0, u1, v, z, out = 0.5) => { d.box(RED, f, u0, u1, v - out * 0.5, v, z - 0.95, z - 0.62, { base: true }); d.box(TEAL, f, u0 - 0.1, u1 + 0.1, v - out, v + 0.5, z - 0.6, z - 0.12, { base: true }); };
  d.box(RED, A, from - 0.6, LONG + 0.6, -0.4, 0, LEDGE - 0.05, LEDGE + 0.28, { base: true }); d.box(PALE, A, from - 0.6, LONG + 0.5, -0.25, 0, LEDGE + 0.28, LEDGE + 0.42);
  cornice(A, tallTo, LONG + 0.4, 0, TOP + 0.1); cornice(A, -2, tallTo, 0, HIGH + 0.1);
  d.box(WHITE, A, tallTo, LONG + 0.4, 0, 0.35, TOP, TOP + 0.45); d.box(WHITE, A, -2, tallTo, 0, 0.35, HIGH, HIGH + 0.45); d.box(WHITE, A, LONG, LONG + 0.4, 0, 21, TOP, TOP + 0.45);
  for (let k = 0; k <= bays; k++) { const u = from + k * bay, z = u < tallTo + 1 ? HIGH : TOP; if (detail && (k % 2 === 0 || u < tallTo + 1)) d.box(WHITE, A, u - 0.45, u + 0.45, -0.1, 0.5, z + 0.35, z + 0.95); if (k % 2 === 0 || u < tallTo + 1) pole(A(u, 0.2), z + 0.9, k); }
  // The east end repeats the windows along the walk to the rides.
  d.box(WHITE, A, LONG - 9.8, LONG + 0.2, 21.4, 34, PROM - 0.8, 12.5, { top: FLAT }); d.box(WHITE, A, LONG - 3.5, LONG + 0.4, DEEP, 21.4, PROM - 0.8, LEDGE, { cap: false });
  if (detail) for (let v = 1.5; v < 20; v += 4.3) { side(PANE, A, LONG + 0.4, v, v + 3.1, 11, 13, 0.05); side(RED, A, LONG + 0.4, v - 1.1, v + 3.2, LEDGE, LEDGE + 0.28, 0.3); } side(TEAL, A, LONG + 0.4, -0.4, 21.4, TOP - 0.5, TOP - 0.05, 0.45);

  // Neptune's Kingdom, the swimming hall of old: a long rounded roof with a row of small windows along its top.
  d.box(CREAM, A, 27, 84.5, 21.4, 43, PROM - 0.8, 14.6, { top: FLAT });
  const steps = far ? 6 : 12, hall = Array.from({ length: steps + 1 }, (_, i) => { const t = -1 + (2 * i) / steps; return [32 + t * 10.4, 14.6 + 5.6 * (1 - abs(t) ** 2.1)]; });
  vault(ROOF, A, 28.5, 84, hall, PALE);
  d.box(PALE, A, 34.5, 79.5, 29.6, 34.4, 19, 21.3, { top: FLAT });
  if (detail) for (let u = 35.6; u < 79; u += near ? 1.9 : 3.8) { panel(PANE, A, u, u + 1.1, 29.6, 20, 20.8); back(PANE, A, u, u + 1.1, 34.4, 20, 20.8); }
  if (detail) for (let u = 30; u < 84; u += 7.7) back(PANE, A, u, u + 4.6, 43, 8.4, 11.4);
  // Its door on Beach Street, between two short towers, and the tower at the corner.
  d.box(CREAM, A, 47, 59.6, 43, 49.4, PROM - 0.8, 14, { top: FLAT });
  for (const u of [47.3, 57.2]) { d.box(PALE, A, u, u + 2.4, 46.4, 49.7, PROM - 0.8, 15.7, { top: TEAL }); if (detail) back(TEAL, A, u - 0.1, u + 2.5, 49.7, 14.9, 15.4, 0.12); }
  if (detail) { back(PLUM, A, 50, 57, 49.4, 9, 10.2, 1.8); back(PANE, A, 50.4, 56.6, 49.4, PROM, 8.6); back(LAMP, A, 50.2, 56.8, 51.2, 9.35, 9.85, 0.05); if (near) d.sign("lamp #fff1cf", "ARCADE", (u, z) => [...A(53.5 - u, 49.55), 11 + z], 1.7, 0.18); }
  d.box(CREAM, A, 79.5, 90, 41.5, 52, PROM - 0.8, 14.3, { top: FLAT }); d.box(PALE, A, 81.7, 87.2, 43.6, 49.2, 14.3, 17.7, { top: ROOF }); if (detail) for (let u = 82.3; u < 86.6; u += 1.7) { back(PANE, A, u, u + 0.9, 49.2, 15.2, 17); panel(PANE, A, u, u + 0.9, 43.6, 15.2, 17); }

  // The Sun Room, with its glass roof that rolls open.
  d.box(PALE, A, 13.5, 34.5, DEEP + 0.35, 38, PROM - 0.8, 14.8, { top: FLAT });
  const glass = Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return [26.4 + t * 6.2, 14.8 + 2.9 * (1 - t * t)]; }), bow = (i, v, up = 0) => [...A(glass[i][0], v), glass[i][1] + up];
  for (let i = 0; i < 8; i++) { d.quad("paint #6d8791", bow(i, 3), bow(i + 1, 3), bow(i + 1, 31), bow(i, 31)); d.tri(PANE, [...A(26.4, 2.95), 14.8], bow(i + 1, 2.95), bow(i, 2.95)); if (detail) d.rod(WHITE, bow(i, 2.9, 0.05), bow(i + 1, 2.9, 0.05), 0.3); }
  if (detail) for (let v = 3; v <= 31; v += near ? 2 : 5.6) for (let i = 0; i < 8; i++) d.rod(WHITE, bow(i, v, 0.04), bow(i + 1, v, 0.04), 0.16);
  if (near) for (let i = 1; i < 8; i++) d.rod(WHITE, bow(i, 3, 0.05), bow(i, 31, 0.05), 0.09);
  if (near) for (let i = 1; i < 8; i++) d.rod(DARK, [...A(glass[i][0], 2.9), 14.8], bow(i, 2.9), 0.1);
  d.box(PALE, A, 21, 34.4, 38, 47.5, PROM - 0.8, 17.6, { top: ROOF }); if (detail) for (let u = 22; u < 33.6; u += 3.1) { back(PANE, A, u, u + 1.9, 47.5, 14.2, 16.2); back(PANE, A, u, u + 1.9, 47.5, 9.4, 12); }

  // The Casino: cream walls, plum screens, long tiled roofs and the oval dome of the Cocoanut Grove.
  d.box(CREAM, C, 0, 22.5, 0, 8, PROM - 0.8, 14.2, { top: FLAT }); d.box(CREAM, C, 0, 42, 8, 41.5, PROM - 0.8, 16.3, { top: FLAT }); d.box(CREAM, C, 42, 64.5, 6, 42.5, PROM - 0.8, 17.9, { top: FLAT });
  const ridge = (u0, u1, v0, v1, z0, z1, hip) => d.gable(ROOF, C, u0, u1, v0, v1, z0, z1, { hip, wall: PALE });
  ridge(1.2, 40, 15.5, 36, 16.3, 20.3, 5); ridge(36, 63, 18, 37, 17.9, 20.7, 3);
  const O = C(32, 25.4), oval = [[1, 16.4], [1, 20.2], [0.965, 21], [0.88, 21.6], [0.78, 21.8], [0, 21.8]].map(([r, z]) => [r * 18.4, z]);
  d.turned((_, k) => (k < 1 ? CREAM : ROOF), O, oval, far ? 20 : near ? 56 : 32, { ky: 0.65, turn: 15.5 });
  if (near) for (let i = 0; i < 28; i++) { const t = (i / 28) * 2 * PI, at = (r) => [O[0] + r * cos(t) * cos(0.27) * 18.4 - r * sin(t) * 11.96 * sin(0.27), O[1] + r * cos(t) * sin(0.27) * 18.4 + r * sin(t) * 11.96 * cos(0.27)]; const [a, b] = [at(1.012), at(0.99)]; d.rod(PALE, [...a, 16.4], [...a, 20.3], 0.45, 0.45); d.rod(TEAL, [...b, 20.3], [...at(1.03), 20.3], 0.6, 0.3); }
  // Beach side: painted panels below, a slanted band, and tall plum screens.
  if (detail) {
    panel("paint #2f78a8", C, 0.6, 21.8, 0, PROM, 8.3, 0.06); for (let i = 0; i < 5; i++) panel(WOOD, C, 0.6 + i * 5.2, 1.5 + i * 5.2, 0, PROM - 0.4, 8.4, 0.5); panel("paint #c98a3c", C, 0, 22.4, 0, 8.4, 9.4, 0.7); panel(PLUM, C, 0.8, 21.6, 0, 9.5, 13.6, 0.12);
    if (near) for (let u = 1; u < 21.6; u += 0.8) panel(SHADE, C, u, u + 0.12, 0, 9.5, 13.6, 0.18);
    side(PLUM, C, 0, 1.5, 7, 9.5, 13.6, -0.12); side(PLUM, C, 0, 10, 24, 10, 15, -0.12); if (near) for (let v = 10; v < 24; v += 0.8) side(SHADE, C, 0, v, v + 0.12, 10, 15, -0.18);
    for (let v = 26; v < 40; v += 3.4) for (const [z, y] of [[6, 8.4], [10.4, 13.4]]) side(PANE, C, 0, v, v + 1.8, z, y, -0.05);
  }
  // Street side: the marquee, two short towers and rows of windows.
  d.box(WHITE, C, 14, 31, 41.5, 45.6, 8.6, 9.6, { top: TEAL, base: true });
  if (detail) { back(LAMP, C, 14.4, 30.6, 45.6, 8.85, 9.35, 0.06); for (const u of [14.6, 20, 25, 30.2]) d.pole(WHITE, [...C(u, 45.2), PROM - 0.8], [...C(u, 45.2), 8.6], 0.16, 0.16, 8, false); if (near) d.sign("lamp #ffe9b8", "COCOANUT GROVE", (u, z) => [...C(22.6 - u, 41.7), 13.4 + z], 1.5, 0.15); }
  for (const [u, w] of [[10.5, 13.8], [33, 36.6]]) d.box(PALE, C, u, w, 40.6, 44, PROM - 0.8, 17, { top: TEAL });
  if (detail) for (let u = 2; u < 62; u += 3.9) { if ((u > 8.6 && u < 14) || (u > 31 && u < 37)) continue; back(PANE, C, u, u + 2.1, u < 42 ? 41.5 : 42.5, 11, 13); if (u < 13 || u > 32) back(PANE, C, u, u + 2.1, u < 42 ? 41.5 : 42.5, PROM + 0.8, 7.8); }
  if (detail) back(TEAL, C, 0, 42, 41.5, 15.6, 16.1, 0.3), back(TEAL, C, 42, 64.5, 42.5, 17.2, 17.7, 0.3);

  // The round tower on the beach: yellow piers, plum awnings over glass, a dome, and a very tall flagpole.
  const sides = far ? 18 : near ? 48 : 30, R = 10.4, ring = (m, r0, z0, r1, z1) => d.turned(m, ROUND, [[r0, z0], [r1, z1]], sides);
  for (const [m, z0, z1] of [[PANE, PROM - 1.6, 7.8], [SHADE, 7.8, 9.5], [CREAM, 9.5, 11], [PANE, 11, 12.9], [SHADE, 12.9, 14.6], [CREAM, 14.6, 16.3]]) ring(m, m === CREAM ? R + 0.35 : R, z0, m === CREAM ? R + 0.35 : R, z1);
  for (const z of [9.5, 11, 14.6, 16.3]) d.turned(CREAM, ROUND, z === 11 || z === 16.3 ? [[R + 0.35, z], [R - 0.5, z]] : [[R - 0.5, z], [R + 0.35, z]], sides);
  if (near) for (const z of [7.9, 8.25, 8.6, 8.95, 9.3, 13, 13.35, 13.7, 14.05, 14.4]) d.turned(SHADE, ROUND, [[R, z - 0.1], [R + 0.22, z - 0.05], [R, z + 0.08]], sides);
  d.turned(TEAL, ROUND, [[R + 0.4, 16.3], [R + 0.4, 16.95], [R - 0.2, 16.95], [R - 0.2, 16.4], [0, 16.4]], sides);
  for (let i = 0; i < 12; i++) {
    const t = ((-164 + i * 22.4 + 15) * PI) / 180, n = [cos(t), sin(t)], f = frame(ROUND[0] + n[0] * R, ROUND[1] + n[1] * R, (t * 180) / PI - 90); if (sin(t) > 0.62) continue;
    d.box(CREAM, f, -0.62, 0.62, -0.4, 0.95, PROM - 1.6, 17.5); pole(f(0, 0.3), 17.4, i, 4.2);
  }
  d.turned(ROOF, ROUND, [...Array.from({ length: far ? 5 : 11 }, (_, i, n = far ? 4 : 10) => { const a = (i / n) * 1.19; return [8.05 * cos(a), 16.4 + 7 * sin(a)]; }), [0, 22.95]], sides);
  if (near) for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI; for (let k = 0; k < 8; k++) { const q = (a) => [ROUND[0] + 8.1 * cos(a) * cos(t), ROUND[1] + 8.1 * cos(a) * sin(t), 16.42 + 7.03 * sin(a)]; d.rod("paint #4f3839", q(k * 0.148), q((k + 1) * 0.148), 0.09); } }
  const S = frame(...ROUND, 15.5);
  d.box(CREAM, S, -1.35, 1.35, -1.35, 1.35, 22.9, 23.6); for (const [w, z] of [[1.15, 26.2], [0.95, 27.6], [0.7, 28.5]]) d.box(ROOF, S, -w, w, -w, w, 23.5, z);
  if (detail) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) d.box(WHITE, S, x * 1.12 - 0.16, x * 1.12 + 0.16, y * 1.12 - 0.16, y * 1.12 + 0.16, 23.5, 27.4);
  d.pole("paint #dcdcd6", [...ROUND, 28.4], [...ROUND, 42.6], far ? 0.22 : 0.17, far ? 0.18 : 0.08, near ? 10 : 6);
  // A long pennant flies from it, in the colors of the building.
  const flag = (x, y) => [ROUND[0] + 0.1 + x, ROUND[1] + 0.25 * sin(x * 2.2), 42.3 - y];
  if (detail) for (let i = 0; i < 6; i++) { const w = (t) => 1.9 * (1 - t * 0.55), o = (t) => (1.9 - w(t)) / 2, [p, q] = [i / 6, (i + 1) / 6]; for (const [m, k0, k1] of [[RED, 0, 0.5], [CREAM, 0.5, 1]]) d.sheet(m, flag(p * 4, o(p) + w(p) * k1), flag(q * 4, o(q) + w(q) * k1), flag(q * 4, o(q) + w(q) * k0), flag(p * 4, o(p) + w(p) * k0)); }

  // The wooden deck in front, its railing, steps to the sand, lamps, umbrellas and benches.
  const edge = [[-118.5, 128.5], [-106.3, 131.8], [-95.3, 134.2], [-95.3, 135.9], [-84.9, 137], [-83, 135.4], [-65.7, 138.3], [-64.9, 141.4], [-39.7, 145.1], [-33.7, 140.6], [-24, 141.6]], inner = [A(LONG + 1.5, 2), A(LONG, DEEP), A(from - 3, DEEP)];
  d.block("concrete #57504a", [...edge, ...inner], SAND, PROM - 0.12, { cap: false }); d.lid(PAVE, [...edge, ...inner], PROM);
  if (detail) for (let k = 0; k + 1 < edge.length; k++) {
    const [a, b] = [edge[k], edge[k + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, PROM + z], m = Math.max(1, Math.round(long / (near ? 1.6 : 3.2)));
    for (const z of near ? [0.15, 0.6, 1.05] : [1.05]) d.rod(IRON, at(0, z), at(1, z), 0.07);
    for (let j = 0; j <= m; j++) d.rod(IRON, at(j / m, 0), at(j / m, 1.05), 0.06);
    if (near) for (let j = 1; j < long / 0.2; j++) d.rod(IRON, at((j * 0.2) / long, 0.15), at((j * 0.2) / long, 1.05), 0.022);
  }
  if (detail) for (let k = 0; k < 13; k++) {
    const u = 12 + k * 6.4, p = A(u, -2.6), m = `paint ${["#d98a4e", "#9cc7a4"][k % 2]}`; d.pole(WHITE, [...p, PROM], [...p, PROM + 2.5], 0.035, 0.035, 5, false); d.turned(m, p, [[1.35, PROM + 2.1], [0, PROM + 2.75]], 8); d.turned(m, p, [[0, PROM + 2.7], [1.35, PROM + 2.1]], 8);
    if (near) { d.turned(WOOD, p, [[0, PROM + 0.7], [0.65, PROM + 0.7], [0.65, PROM + 0.76], [0, PROM + 0.76]], 10); const f = frame(...p, 9.9); for (const v of [-1.05, 1.05]) d.box(WOOD, f, -0.7, 0.7, v - 0.15, v + 0.15, PROM + 0.4, PROM + 0.46, { base: true }); }
  }
  if (detail) for (let k = 0; k < 7; k++) { const p = A(9 + k * 12.8, -4.3); d.pole(IRON, [...p, PROM], [...p, PROM + 3.9], 0.09, 0.05, 6, false); for (const [x, y, z] of [[0, 0, 4.15], [-0.55, 0, 3.7], [0.55, 0, 3.7], [0, 0.55, 3.7], [0, -0.55, 3.7]]) { d.bulb("lamp #fff0cd", [p[0] + x, p[1] + y, PROM + z], 0.2); if (near && z < 4) d.rod(IRON, [...p, PROM + 3.4], [p[0] + x, p[1] + y, PROM + z - 0.15], 0.05); } }
  return d;
}

await put("santa-cruz-casino", {
  name: "Casino Arcade", building: "w34300810", script: "santa-cruz-casino", spot: [-75, 160], replaces: ["w34300823", "w34300833"], open: true, make,
  notes: "Where the walls stand and the height of every roof are read from the USGS laser scan of 2020. Arches, windows, colors and shop fronts follow openly licensed photos. The street side is simplified.",
});
