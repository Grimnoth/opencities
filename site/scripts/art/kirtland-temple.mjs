// The Kirtland Temple in Kirtland, Ohio, from the measured drawings of 1934: node site/scripts/art/kirtland-temple.mjs OUT.glb
// Sizes: Historic American Buildings Survey, HABS OH-22-25, sheets 1 to 6 (Library of Congress, public domain), https://www.loc.gov/item/oh0043/
// Heights and place checked with the US Geological Survey's laser scan of 2019 (public domain).
// Today's colors, the railing around the tower, the gutters and the inscription follow photos on Wikimedia Commons:
//   "Kirtland Temple ext 1 (3-26-24)", "Kirtland Temple ext 2 (3-26-24)", "Kirtland Temple ext (7-25-18)", "Kirtland Temple bell tower", "Kirtland Temple roof" by JonRidinger, CC BY-SA 4.0
//   "Kirtland Temple - Kirtland, OH" by Upstateherd, CC BY-SA 4.0
// The drawings are in feet, so everything here is too, and F turns it into meters. 0 is the ground at the east front. East is +x, north is +y.
import { gon, kit, rect, roll } from "./temple-kit.mjs";
import { strokes } from "./deco-letters.mjs";
import { outward } from "./south-jordan-parts.mjs";

const OUT = process.argv[2] ?? "kirtland-temple.glb", F = 0.3048, k = outward(kit()), { PI, abs, cos, hypot, max, min, sin, sqrt } = Math, TAU = 2 * PI;
// `neon` is a plain painted wall by day, drawn 1.65 times as bright as its color here, and after dark it stands in a soft white light.
const STUCCO = "neon #c4c3bf", WHITE = "neon #c1c1bd", BOARD = "neon #bebeba", BOARD2 = "neon #b2b3af", TRIM = "stone #8d7b68", GLASS = "glass #46535c", SASH = "paint #f4f4f1", SHINGLE = "slate #615c55", COPPER = "copper #4e6b60", DOME = "copper #35443f", PIPE = "metal #3a403c", IRON = "metal #23282a", GREEN = "paint #1f4a30", GREEN2 = "paint #2a5c3e", LOUVER = "paint #dfe0dc", DARK = "dull #23272a", GOLD = "gold #b5923f";
const QUOINS = ["stone #8b7a68", "stone #96836d", "stone #7d6e60", "stone #a08d76", "stone #87796c"], ROCK = ["stone #a39a8b", "stone #968d80", "stone #aea595", "stone #8f877b"];
const LONG = 79.17, WIDE = 59, X = LONG / 2, Y = WIDE / 2, SLOPE = 0.495, RIDGE = 63.1, FLOOR = 3.17, EAVE = 2.3, ridgeAt = (y) => RIDGE - SLOPE * abs(y);
const m = (v) => v * F, M = (p) => p.map((v) => v * F);

// ---- Helpers that take feet ----
const box = (mm, x0, x1, y0, y1, z0, z1) => k.box(mm, m((x0 + x1) / 2), m((y0 + y1) / 2), m(x1 - x0), m(y1 - y0), m(z0), m(z1));
const bar = (mm, a, b, w, h) => k.bar(mm, M(a), M(b), m(w), m(h ?? w));
const quad = (mm, a, b, c, d) => k.quad(mm, M(a), M(b), M(c), M(d));
/** A wall in feet. `side` is east, south, west or north. */
const CORNERS = { east: [[X, -Y], [X, Y]], south: [[-X, -Y], [X, -Y]], west: [[-X, Y], [-X, -Y]], north: [[X, Y], [-X, Y]] };
function wall(mm, a, b, low, high) {
  const w = k.wall(mm, M(a), M(b), m(low), m(high)), g = {
    w, long: w.long / F, p: (u, z, out = 0) => w.p(m(u), m(z), m(out)),
    block: (mt, u0, u1, z0, z1, out, o) => w.block(mt, m(u0), m(u1), m(z0), m(z1), m(out), o),
    course: (mt, u0, u1, line) => w.course(mt, m(u0), m(u1), line.map(([o, z]) => [m(o), m(z)])),
    window: (u, z0, spring, wide, o) => w.window(m(u), m(z0), m(spring), m(wide), o),
    line: (mt, a, b, out, t, h) => k.bar(mt, g.p(...a, out), g.p(...b, out), m(t), m(h ?? t)),
    /** A flat band between two outlines with as many points, standing out from the wall. */
    band(mt, A, B, out, back = 0) { for (let i = 0; i + 1 < A.length; i++) { k.quad(mt, g.p(...A[i], out), g.p(...A[i + 1], out), g.p(...B[i + 1], out), g.p(...B[i], out)); k.quad(mt, g.p(...B[i], out), g.p(...B[i + 1], out), g.p(...B[i + 1], back), g.p(...B[i], back)); k.quad(mt, g.p(...A[i + 1], out), g.p(...A[i], out), g.p(...A[i], back), g.p(...A[i + 1], back)); } },
    done: () => w.done(),
  };
  return g;
}
/** The Gothic arch of the windows, as [across from the middle, above the spring], for a half width h. */
const gothic = (h, rise, n = 7) => { const top = PI / 3, left = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * top; return [h - 2 * h * cos(a), (sin(a) / sin(top)) * rise]; }); return [...left, ...left.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
const ellipse = (h, rise, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [h * cos(a), rise * sin(a)]; });

/** A pointed window: its frame of tooled sandstone, white sashes, 6 panes across and the crossing bars under the arch (sheet 4, "Typical window"). */
function pointed(w, u, sill) {
  const half = 1.98, rise = 4.0, spring = sill + 6.9, deep = 0.55, glassHalf = 1.78, gRise = 3.6;
  w.window(u, sill, spring, half * 2, { arch: "pointed", rise: rise / (half * 2) / 0.8660254, parts: 14, deep: m(deep), glass: GLASS, frame: SASH, jamb: SASH, bars: 1, rows: 0, bar: m(0.2) });
  const o = -deep + 0.1, t = 0.075, put = (a, b, th = t) => w.line(SASH, [u + a[0], a[1]], [u + b[0], b[1]], o, th, 0.09);
  for (let i = 1; i < 6; i++) { const x = -glassHalf + (2 * glassHalf * i) / 6; put([x, sill], [x, spring]); }
  for (let i = 1; i < 9; i++) put([-glassHalf, sill + (6.9 * i) / 9], [glassHalf, sill + (6.9 * i) / 9]);
  put([-glassHalf, spring], [glassHalf, spring], 0.16); put([-glassHalf, sill + 6.9 * (4 / 9)], [glassHalf, sill + 6.9 * (4 / 9)], 0.16); put([-glassHalf, sill + 0.1], [glassHalf, sill + 0.1], 0.2);
  // Every upright splits into two arcs with the curve of the arch itself.
  const top = PI / 3, up = (a) => (sin(a) / sin(top)) * gRise;
  for (let i = 0; i <= 6; i++) for (const q of [1, -1]) {
    const x0 = -glassHalf + (2 * glassHalf * i) / 6; let last = null;
    for (let j = 0; j <= 8; j++) { const a = (j / 8) * top, x = x0 + q * 2 * glassHalf * (1 - cos(a)), z = up(a), edge = 2 * glassHalf * cos(a) - glassHalf; if (abs(x) > edge + 0.02) break; const here = [x, spring + z]; if (last && !(i === 0 && q === 1) && !(i === 6 && q === -1)) put(last, here); last = here; }
  }
  const A = [[-half, 0], ...gothic(half, rise).map(([x, z]) => [x, z + 6.9]), [half, 0]].map(([x, z]) => [u + x, sill + z]), h2 = half + 0.6, B = [[-h2, 0], ...gothic(h2, rise + 0.95).map(([x, z]) => [x, z + 6.9]), [h2, 0]].map(([x, z]) => [u + x, sill + z]);
  w.band(TRIM, A, B, 0.12); w.block(TRIM, u - h2 - 0.15, u + h2 + 0.15, sill - 0.55, sill, 0.3);
}
/** The wide windows in the middle: three lights between stone posts and a fan of glass above (sheet 6, "West window"). */
function fanned(w, u, sill, vase = false) {
  const spring = sill + 8.6, half = 4.0, rise = 1.75, deep = 0.7, o = -deep + 0.12;
  w.window(u, sill, spring, half * 2, { arch: "round", rise: rise / half, parts: 18, deep: m(deep), glass: GLASS, frame: SASH, jamb: TRIM, bars: 1, rows: 0, bar: m(0.18) });
  const put = (a, b, th = 0.075) => w.line(SASH, [u + a[0], sill + a[1]], [u + b[0], sill + b[1]], o, th, 0.09);
  for (const q of [-1, 1]) { w.block(TRIM, u + q * 2.3 - 0.27, u + q * 2.3 + 0.27, sill, sill + 8.0, -0.1, { back: m(-deep - 0.02) }); w.block(TRIM, u + q * 2.3 - 0.36, u + q * 2.3 + 0.36, sill, sill + 0.55, -0.02, { back: m(-deep) }); w.block(TRIM, u + q * 2.3 - 0.36, u + q * 2.3 + 0.36, sill + 7.75, sill + 8.0, -0.02, { back: m(-deep) }); put([q * 3.28, 0], [q * 3.28, 8]); }
  w.block(TRIM, u - half - 0.55, u + half + 0.55, sill + 8.0, sill + 8.6, 0.2, { back: m(-deep) });
  for (let i = 1; i < 6; i++) { const x = -2.03 + (4.06 * i) / 6; put([x, 0], [x, 8]); }
  for (let i = 1; i < 10; i++) { put([-2.03, 0.8 * i], [2.03, 0.8 * i], i === 5 ? 0.16 : 0.075); for (const q of [-1, 1]) put([q * 2.57, 0.8 * i], [q * half, 0.8 * i], i === 5 ? 0.16 : 0.075); }
  for (let i = 1; i < 10; i++) { const a = (i / 10) * PI; put([0.7 * cos(a), 8.6 + 0.32 * sin(a)], [half * cos(a), 8.6 + rise * sin(a)]); }
  const inner = ellipse(0.7, 0.32, 8), mid = ellipse(2.4, 1.05, 12); for (const l of [inner, mid]) for (let i = 0; i + 1 < l.length; i++) put([l[i][0], 8.6 + l[i][1]], [l[i + 1][0], 8.6 + l[i + 1][1]]);
  const A = [[-half, 0], ...ellipse(half, rise).map(([x, z]) => [x, z + 8.6]), [half, 0]].map(([x, z]) => [u + x, sill + z]), h2 = half + 0.62, B = [[-h2, 0], ...ellipse(h2, rise + 0.75).map(([x, z]) => [x, z + 8.6]), [h2, 0]].map(([x, z]) => [u + x, sill + z]);
  w.band(TRIM, A, B, 0.14); w.block(TRIM, u - h2 - 0.25, u + h2 + 0.25, sill - 0.6, sill, 0.36); w.block(TRIM, u - h2 - 0.1, u + h2 + 0.1, sill - 0.75, sill - 0.6, 0.24);
  key(w, u, sill + 8.6 + rise + 0.05, 0.95, vase);
}
/** A keystone: wider at the top, with a sunk panel, and a carved urn on the east window. */
function key(w, u, z, high, vase) {
  const s = (z0, z1, a, b, out, mt) => { k.quad(mt, w.p(u - a, z0, out), w.p(u + a, z0, out), w.p(u + b, z1, out), w.p(u - b, z1, out)); k.quad(mt, w.p(u - a, z0, 0), w.p(u - a, z0, out), w.p(u - b, z1, out), w.p(u - b, z1, 0)); k.quad(mt, w.p(u + a, z0, out), w.p(u + a, z0, 0), w.p(u + b, z1, 0), w.p(u + b, z1, out)); k.quad(mt, w.p(u - b, z1, out), w.p(u + b, z1, out), w.p(u + b, z1, 0), w.p(u - b, z1, 0)); };
  s(z, z + high, 0.32, 0.48, 0.3, TRIM); s(z + 0.12, z + high - 0.12, 0.2, 0.32, 0.33, "stone #a1907c");
  if (vase) { w.block(TRIM, u - 0.1, u + 0.1, z + 0.2, z + 0.27, 0.37); w.block(TRIM, u - 0.16, u + 0.16, z + 0.34, z + 0.44, 0.38); for (const q of [-1, 0, 1]) w.line(TRIM, [u, z + 0.44], [u + q * 0.17, z + 0.74], 0.36, 0.035); }
}
/** A front door: green panels with ovals, a carved band, a fan of glass, and a stone frame (sheet 4, "Main entrance"). */
function door(w, u) {
  const spring = 12.75, half = 2.5, rise = 1.75, deep = 1.0, leaf = 12.1;
  w.window(u, FLOOR, spring, half * 2, { arch: "round", rise: rise / half, parts: 16, deep: m(deep), glass: GLASS, frame: SASH, jamb: TRIM, bars: 1, rows: 0, bar: m(0.16) });
  w.block(GREEN, u - half + 0.1, u + half - 0.1, FLOOR, leaf, -deep + 0.2, { back: m(-deep - 0.02) });
  for (const q of [-1, 1]) for (const [z0, z1] of [[3.65, 5.75], [6.1, 7.05], [7.4, 9.75], [10.15, 11.2]]) {
    const c = u + q * 1.05, zc = (z0 + z1) / 2, rx = 0.62, rz = (z1 - z0) / 2 - 0.12, o = -deep + 0.23, ov = (r) => Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [c + rx * r * cos(a), zc + rz * r * sin(a)]; });
    for (const [a, b, d, e] of [[c - 0.86, c + 0.86, z0 - 0.05, z0 + 0.03], [c - 0.86, c + 0.86, z1 - 0.03, z1 + 0.05], [c - 0.86, c - 0.78, z0, z1], [c + 0.78, c + 0.86, z0, z1]]) w.block(GREEN2, a, b, d, e, -deep + 0.27, { back: m(-deep) });
    const e = ov(1); for (let i = 0; i < 16; i++) k.tri(GREEN2, w.p(c, zc, o + 0.05), w.p(...e[i], o), w.p(...e[i + 1], o));
  }
  w.block(DARK, u - 0.02, u + 0.02, FLOOR + 0.05, leaf, -deep + 0.225, { back: m(-deep) }); w.block(GOLD, u + 0.14, u + 0.26, 7.1, 7.22, -deep + 0.34, { back: m(-deep) });
  w.block(TRIM, u - half - 0.6, u + half + 0.6, leaf, spring, 0.2, { back: m(-deep) });
  // The fret on the band over the door.
  for (let i = 0; i < 7; i++) { const c = u - 2.35 + i * 0.78, z = leaf + 0.12; for (const [a, b] of [[[0, 0], [0, 0.4]], [[0, 0.4], [0.5, 0.4]], [[0.5, 0.4], [0.5, 0.14]], [[0.5, 0.14], [0.22, 0.14]]]) w.line("stone #a1907c", [c + a[0], z + a[1]], [c + b[0], z + b[1]], 0.21, 0.06); }
  for (let i = 1; i < 8; i++) { const a = (i / 8) * PI; w.line(SASH, [u + 0.6 * cos(a), spring + 0.42 * sin(a)], [u + half * cos(a), spring + rise * sin(a)], -deep + 0.12, 0.08); }
  const l = ellipse(0.6, 0.42, 8); for (let i = 0; i < 8; i++) w.line(SASH, [u + l[i][0], spring + l[i][1]], [u + l[i + 1][0], spring + l[i + 1][1]], -deep + 0.12, 0.08);
  const A = [[-half, FLOOR], ...ellipse(half, rise).map(([x, z]) => [x, z + spring]), [half, FLOOR]].map(([x, z]) => [u + x, z]), h2 = half + 0.58, B = [[-h2, FLOOR], ...ellipse(h2, rise + 0.7).map(([x, z]) => [x, z + spring]), [h2, FLOOR]].map(([x, z]) => [u + x, z]);
  w.band(TRIM, A, B, 0.16); for (const q of [-1, 1]) { w.block(TRIM, u + q * (half + 0.29) - 0.36, u + q * (half + 0.29) + 0.36, FLOOR, FLOOR + 0.95, 0.24); for (const v of [-0.12, 0.06]) w.block("stone #7b6a58", u + q * (half + 0.29) + v, u + q * (half + 0.29) + v + 0.06, FLOOR + 1.1, leaf - 0.1, 0.17); }
  key(w, u, spring + rise + 0.05, 0.85); w.block("lamp #fff0cf", u - 0.16, u + 0.16, spring + 0.55, spring + 0.9, -deep + 0.05, { back: m(-deep) });
}

// ---- The four walls ----
const ALONG = [11.29, 22.62, 33.96, 45.29, 56.62, 67.96], LOWS = 5.75, UPS = 28.0, FRIEZE = 44.45, CORNICE = 45.65;
for (const [side, [a, b]] of Object.entries(CORNERS)) {
  const w = wall(STUCCO, a, b, FLOOR, CORNICE), long = w.long, C = long / 2;
  if (side === "south" || side === "north") for (const v of ALONG) { const u = side === "south" ? v : long - v; pointed(w, u, LOWS); pointed(w, u, UPS); }
  if (side === "east") {
    for (const q of [-1, 1]) { pointed(w, C + q * 20.46, LOWS); pointed(w, C + q * 20.46, UPS); door(w, C + q * 9.08); }
    fanned(w, C, 20.4, true); tablet(w, C);
  }
  if (side === "west") { for (const q of [-1, 1]) { pointed(w, C + q * 14.04, LOWS); pointed(w, C + q * 14.04, UPS); } fanned(w, C, 8.4); fanned(w, C, 30.3); }
  w.done();
  // The foundation: courses of split stone, uneven on purpose. Its joints step from row to row.
  for (let r = 0, z = -9; z < FLOOR - 0.1; r++) { const h = z < -1 ? 2 : 1.04, z1 = min(FLOOR, z + h); let u = 0, n = 0; while (u < long) { const step = 2.6 + 2.6 * roll(r * 13 + n * 7 + side.length * 3), u1 = min(long, u + (n === 0 && r % 2 ? step * 0.5 : step)); if (!opening(side, u, u1, z)) w.block(ROCK[Math.floor(roll(r * 5 + n * 3 + long) * 4)], u, u1 - 0.05, z, z1 - 0.05, 0.1 + 0.1 * roll(r + n * 11), { back: -0.05 }); u = u1; n++; } z = z1; }
  w.block("stone #7f776b", 0, long, -9, FLOOR - 0.06, 0.06, { back: -0.1 });
  w.block("stone #b3aa9a", -0.12, long + 0.12, FLOOR - 0.12, FLOOR + 0.06, 0.2);
  // The corners: long and short stones in turn, 4 ft and 7 in wide.
  for (let i = 0; i < 28; i++) { const z = FLOOR + 0.3 + i * 1.462; for (const q of [0, 1]) { const f = (x0, x1, z0, z1, o) => w.block(QUOINS[Math.floor(roll(i * 7 + q * 3 + long + x1) * 5)], q ? long - x1 : x0, q ? long - x0 : x1, z0, z1, o); f(-0.1, 4, z, z + 0.68, 0.1); f(-0.06, 0.6, z + 0.72, z + 1.42, 0.06); } }
  // The stone frieze with its small upright blocks.
  w.block("stone #857363", -0.08, long + 0.08, FRIEZE, CORNICE, 0.08); const many = Math.round(long / 4.55); for (let i = 0; i <= many; i++) { const u = 0.45 + ((long - 0.9) * i) / many; w.block("stone #7a6959", u - 0.42, u + 0.42, FRIEZE - 0.06, CORNICE, 0.17); }
}
/** Whether a foundation stone would cover a cellar window. Those are drawn on the south and north sides, as in the photos. */
function opening(side, u0, u1, z) { return (side === "south" || side === "north") && z > 0 && [ALONG[1], ALONG[4]].some((c) => u1 > c - 1.7 && u0 < c + 1.7); }
for (const s of ["south", "north"]) { const w = wall(STUCCO, ...CORNERS[s], -5, -4.9); for (const c of [ALONG[1], ALONG[4]]) { w.block(DARK, c - 1.75, c + 1.75, -0.3, 2.9, 0.09); w.block(GLASS, c - 1.3, c + 1.3, 0.55, 2.55, 0.12); for (const [a, b, d, e] of [[-1.55, 1.55, 0.25, 0.55], [-1.55, 1.55, 2.55, 2.85], [-1.55, -1.3, 0.5, 2.6], [1.3, 1.55, 0.5, 2.6]]) w.block(SASH, c + a, c + b, d, e, 0.2); for (const v of [-0.65, 0, 0.65]) w.block(SASH, c + v - 0.04, c + v + 0.04, 0.55, 2.55, 0.16); w.block(SASH, c - 1.3, c + 1.3, 1.5, 1.6, 0.16); } for (const c of [ALONG[0]]) for (let i = 0; i < 4; i++) w.block(DARK, c - 0.6, c + 0.6, 0.8 + i * 0.35, 0.95 + i * 0.35, 0.22); }

/** The tablet over the middle window, with the words of 1834 in gold. */
function tablet(w, C) {
  const T = "stone #e4e2dc", low = 33.9;
  w.block("stone #dcdee0", C - 3.9, C + 3.9, low, 41, 0.1); w.block(T, C - 4.1, C + 4.1, 41, 43.0, 0.22);
  for (const q of [-1, 1]) { const c = C + q * 4.05; w.block(T, c - 0.3, c + 0.3, low + 0.45, 40.6, 0.3); w.block(T, c - 0.42, c + 0.42, low, low + 0.45, 0.42); w.block(T, c - 0.42, c + 0.42, 40.5, 40.75, 0.4); w.block(T, c - 0.52, c + 0.52, 40.75, 41.05, 0.5); w.block(T, c - 0.34, c + 0.34, 41.05, 43, 0.32); }
  w.course(T, C - 4.7, C + 4.7, [[0, 42.9], [0.35, 43], [0.4, 43.3], [0.75, 43.5], [0.8, 43.85], [0, 43.95]]); w.block(TRIM, C - 4.8, C + 4.8, low - 0.6, low, 0.75); w.block(TRIM, C - 4.6, C + 4.6, low - 0.75, low - 0.6, 0.5);
  const lines = [["HOUSE OF THE LORD", 42.27, 0.5], ["BUILT BY THE CHURCH OF THE", 41.72, 0.36], ["LATTER DAY SAINTS A D ", 41.2, 0.36]];
  for (const [t, z, h] of lines) strokes(k, GOLD, t.trim(), m(h), (u, v) => w.p(C + (t.endsWith(" ") ? -0.55 : 0) + u / F, z + v / F, 0.235), { thick: 0.15, deep: 0.02 });
  // 1834, drawn stroke by stroke.
  const D = { 1: [[[0.15, 0], [0.15, 1]], [[0.15, 1], [0, 0.8]]], 8: [[[0, 0], [0.4, 0], [0.4, 1], [0, 1], [0, 0]], [[0, 0.53], [0.4, 0.53]]], 3: [[[0, 1], [0.4, 1], [0.4, 0], [0, 0]], [[0.08, 0.53], [0.4, 0.53]]], 4: [[[0.32, 0], [0.32, 1], [0, 0.35], [0.45, 0.35]]] };
  let u = C + 1.95; for (const c of "1834") { for (const l of D[c]) for (let i = 0; i + 1 < l.length; i++) w.line(GOLD, [u + l[i][0] * 0.36, 41.2 + l[i][1] * 0.36], [u + l[i + 1][0] * 0.36, 41.2 + l[i + 1][1] * 0.36], 0.24, 0.05); u += c === "1" ? 0.13 : 0.24; }
}

// ---- The wooden cornice on all four sides, with its blocks, and the gutters ----
const RING = rect(0, 0, m(LONG), m(WIDE));
k.molding(WHITE, RING, [[0.1, 45.6], [0.36, 45.75], [0.42, 46.05], [0.55, 46.2], [0.55, 46.42], [1.62, 46.42], [1.62, 46.86], [1.72, 46.9], [1.78, 47.0], [2.05, 47.22], [2.12, 47.42], [2.12, 47.52]].map(M));
for (const [a, b] of Object.values(CORNERS)) { const w = wall(WHITE, a, b, 46, 46.01), n = Math.round((w.long + 2) / 1.75); for (let i = 0; i <= n; i++) { const u = -0.6 + ((w.long + 1.2) * i) / n; w.block(WHITE, u - 0.42, u + 0.42, 46.28, 46.43, 1.5, { back: m(0.6) }); for (const d of [0.8, 1.05, 1.3]) w.block("paint #a9aaa6", u - 0.3, u + 0.3, 46.265, 46.29, d + 0.05, { back: m(d) }); } }
for (const s of [-1, 1]) {
  // The ledge at the foot of the gable, covered with copper.
  quad(COPPER, [s * (X + 2.12), -s * (Y + 2.1), 47.52], [s * (X + 2.12), s * (Y + 2.1), 47.52], [s * X, s * (Y + 2.1), 47.95], [s * X, -s * (Y + 2.1), 47.95]);
  // Gutters along the eaves.
  const y = s * (Y + 2.32); box(COPPER, -X - 2.2, X + 2.2, min(y, y + s * 0.4), max(y, y + s * 0.4), 47.1, 47.62); box("copper #6f9484", -X - 2.2, X + 2.2, min(y - s * 0.1, y + s * 0.45), max(y - s * 0.1, y + s * 0.45), 47.56, 47.66);
  // Downspouts at the four corners.
  for (const e of [-1, 1]) { const x = e * (X - 1.1), q = Y + 0.35; for (const [a, b] of [[[x, s * (Y + 2.4), 47.1], [x, s * (Y + 2.3), 46.2]], [[x, s * (Y + 2.3), 46.2], [x, s * q, 43.6]], [[x, s * q, 43.6], [x, s * q, 0.4]], [[x, s * q, 0.4], [x, s * (q + 1), 0.1]]]) bar(PIPE, a, b, 0.32); for (const z of [8, 18, 28, 38]) box(PIPE, x - 0.26, x + 0.26, min(s * Y, s * (q + 0.2)), max(s * Y, s * (q + 0.2)), z, z + 0.14); }
}

// ---- The roof ----
const EX = X + EAVE, EY = Y + 2.62;
for (const s of [-1, 1]) {
  // Rows of shingles that step a little, so the roof has the grain of the photos.
  const rows = 46; for (let i = 0; i < rows; i++) { const y0 = EY - (EY * i) / rows, y1 = EY - (EY * (i + 1)) / rows, parts = 12; for (let j = 0; j < parts; j++) { const x0 = -EX + (2 * EX * j) / parts, x1 = -EX + (2 * EX * (j + 1)) / parts, mt = ["slate #625d56", "slate #5a554f", "slate #6b655d", "slate #5f5a53"][Math.floor(roll(i * 9 + j * 5 + s) * 4)], a = [s > 0 ? x1 : x0, s * y0, ridgeAt(y0) + 0.42], b = [s > 0 ? x0 : x1, s * y0, ridgeAt(y0) + 0.42], c = [s > 0 ? x0 : x1, s * y1, ridgeAt(y1) + 0.3], d = [s > 0 ? x1 : x0, s * y1, ridgeAt(y1) + 0.3]; quad(mt, a, b, c, d); quad(mt, [a[0], a[1], a[2] - 0.12], [b[0], b[1], b[2] - 0.12], b, a); } }
  quad(WHITE, [-s * EX, s * EY, ridgeAt(EY)], [s * EX, s * EY, ridgeAt(EY)], [s * EX, 0, RIDGE], [-s * EX, 0, RIDGE]);
  quad(SHINGLE, [s * EX, s * EY, ridgeAt(EY)], [-s * EX, s * EY, ridgeAt(EY)], [-s * EX, s * EY, ridgeAt(EY) + 0.4], [s * EX, s * EY, ridgeAt(EY) + 0.4]);
}
bar(SHINGLE, [-EX, 0, RIDGE + 0.42], [EX, 0, RIDGE + 0.42], 0.7, 0.16);
// The gables: painted boards, a slanting cornice with blocks, an oval window in the east and two square ones in the west.
for (const e of [-1, 1]) {
  const P = (y, z, out) => [e * (X + out), e * y, z], q4 = (mt, a, b, c, d) => quad(mt, P(...a), P(...b), P(...c), P(...d));
  for (let z = 47.6; z < 62.2; z += 0.5) { const half = (h) => max(0.02, (RIDGE - 0.35 - h) / SLOPE), z1 = min(z + 0.5, 62.5), a = min(Y, half(z)), b = min(Y, half(z1)); q4(BOARD, [-a, z, 0.07], [a, z, 0.07], [b, z1, 0], [-b, z1, 0]); q4(BOARD2, [a, z, 0], [-a, z, 0], [-a, z, 0.07], [a, z, 0.07]); }
  for (const s of [-1, 1]) {
    // Each line is [out from the wall, down from the roof], swept up the slope.
    const line = [[0, 1.75], [0.36, 1.6], [0.42, 1.3], [0.55, 1.15], [0.55, 0.95], [1.62, 0.95], [1.62, 0.5], [1.78, 0.42], [2.05, 0.2], [2.3, 0.02], [2.3, -0.3]], at = (y, [o, d]) => P(s * y, ridgeAt(y) - d, o);
    for (let i = 0; i + 1 < line.length; i++) { const [a, b, c, d] = [at(EY, line[i]), at(0, line[i]), at(0, line[i + 1]), at(EY, line[i + 1])]; if (s > 0) quad(WHITE, b, a, d, c); else quad(WHITE, a, b, c, d); }
    for (let i = 0; i < line.length - 2; i++) k.tri(WHITE, M(at(EY, [0, 0.5])), M(at(EY, line[i + (s > 0 ? 0 : 1)])), M(at(EY, line[i + (s > 0 ? 1 : 0)])));
    for (let y = 1.4; y < Y + 1; y += 1.75) bar(WHITE, P(s * (y - 0.4), ridgeAt(y - 0.4) - 1.02, 1.05), P(s * (y + 0.4), ridgeAt(y + 0.4) - 1.02, 1.05), 0.9, 0.14);
  }
  if (e > 0) {
    const cz = 52.35, el = (rx, rz, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return [rx * cos(a), cz + rz * sin(a)]; }), ring = (mt, A, B, o0, o1) => { for (let i = 0; i < 32; i++) q4(mt, [...A[i], o0], [...B[i], o1], [...B[i + 1], o1], [...A[i + 1], o0]); };
    const g = el(4.35, 2.55); for (let i = 0; i < 32; i++) k.tri(GLASS, M(P(0, cz, 0.12)), M(P(...g[i], 0.12)), M(P(...g[i + 1], 0.12)));
    ring(SASH, el(4.35, 2.55), el(4.35, 2.55), 0.12, 0.3); ring(WHITE, el(4.35, 2.55), el(4.75, 2.9), 0.3, 0.34); ring(WHITE, el(4.75, 2.9), el(4.8, 2.95), 0.34, 0.24); ring(WHITE, el(4.8, 2.95), el(5.35, 3.42), 0.24, 0.28); ring(WHITE, el(5.35, 3.42), el(5.4, 3.46), 0.28, 0);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; bar(SASH, P(0.75 * cos(a), cz + 0.45 * sin(a), 0.17), P(4.35 * cos(a), cz + 2.55 * sin(a), 0.17), 0.1); }
    for (const [rx, rz] of [[0.75, 0.45], [2.7, 1.6]]) { const l = el(rx, rz); for (let i = 0; i < 32; i++) bar(SASH, P(...l[i], 0.17), P(...l[i + 1], 0.17), 0.1); }
    for (const [y, z, wy, wz] of [[0, cz + 3.05, 0.45, 0.62], [0, cz - 3.05, 0.45, 0.62], [4.95, cz, 0.62, 0.45], [-4.95, cz, 0.62, 0.45]]) box(WHITE, X, X + 0.44, y - wy, y + wy, z - wz, z + wz);
  } else for (const q of [-1, 1]) sash(P, q * 5.35, 51.0, 2.9, 3.5, 4, 4, 0.62);
}
/** A small wooden window set on a boarded wall: glass, bars and a grooved frame with square corner blocks. */
function sash(P, y, z, w, h, across, up, frame) {
  const f = (mt, a, b, c, d, o) => { const [p, q] = [P(a, c, 0), P(b, d, o)]; box(mt, min(p[0], q[0]), max(p[0], q[0]), min(p[1], q[1]), max(p[1], q[1]), c, d); };
  f(GLASS, y - w / 2, y + w / 2, z, z + h, 0.1); for (let i = 1; i < across; i++) f(SASH, y - w / 2 + (w * i) / across - 0.04, y - w / 2 + (w * i) / across + 0.04, z, z + h, 0.15); for (let i = 1; i < up; i++) f(SASH, y - w / 2, y + w / 2, z + (h * i) / up - 0.04, z + (h * i) / up + (i * 2 === up ? 0.1 : 0.04), 0.15);
  for (const [a, b, c, d] of [[y - w / 2 - frame, y - w / 2, z, z + h], [y + w / 2, y + w / 2 + frame, z, z + h], [y - w / 2, y + w / 2, z + h, z + h + frame], [y - w / 2, y + w / 2, z - frame * 0.7, z]]) { f(WHITE, a, b, c, d, 0.22); if (d - c > b - a) for (const t of [0.3, 0.7]) f(BOARD2, a + (b - a) * t - 0.03, a + (b - a) * t + 0.03, c, d, 0.24); }
  for (const s of [-1, 1]) { f(WHITE, y + s * (w / 2 + frame / 2) - frame / 2, y + s * (w / 2 + frame / 2) + frame / 2, z + h, z + h + frame, 0.3); f(BOARD2, y + s * (w / 2 + frame / 2) - frame / 4, y + s * (w / 2 + frame / 2) + frame / 4, z + h + frame / 4, z + h + (frame * 3) / 4, 0.33); }
}

// ---- Ten dormers, five on each side ----
for (const s of [-1, 1]) for (const v of [18.1, 31.1, 43.8, 56.7, 70.3]) {
  const c = X - v, face = 22.6, foot = ridgeAt(face) - 0.2, top = 57.9, back = (RIDGE - top) / SLOPE, h = 2.25, P = (x, z, out) => [c + x, s * (face + out), z];
  // The boarded sides, down to the roof.
  for (const q of [-1, 1]) for (let z = foot; z < top; z += 0.5) { const z1 = min(top, z + 0.5), y0 = max(back, min(face, (RIDGE - z) / SLOPE)), y1 = max(back, min(face, (RIDGE - z1) / SLOPE)), A = [c + q * h, s * face, z], B = [c + q * h, s * y0, z], C = [c + q * h, s * y1, z1], D = [c + q * h, s * face, z1]; (q * s > 0 ? quad(BOARD, A, B, C, D) : quad(BOARD, B, A, D, C)); bar(BOARD2, [c + q * (h + 0.02), s * face, z1], [c + q * (h + 0.02), s * y1, z1], 0.05); }
  box(WHITE, c - h, c + h, min(s * (face - 0.4), s * face), max(s * (face - 0.4), s * face), foot, top); sash(P, 0, 52.95, 2.7, 4.1, 4, 6, 0.7); box(WHITE, c - h - 0.15, c + h + 0.15, min(s * face, s * (face + 0.42)), max(s * face, s * (face + 0.42)), 52.0, 52.4);
  // A small gable with a molded edge, and its own shingles.
  const hw = 2.85, zr = 60.2, ze = 58.05, zAt = (x) => zr - ((zr - ze) * abs(x)) / hw, yEnd = (z) => (RIDGE - z) / SLOPE;
  box(WHITE, c - h - 0.3, c + h + 0.3, min(s * face, s * (face + 0.5)), max(s * face, s * (face + 0.5)), top - 0.2, top + 0.2); k.tri(WHITE, M([c + s * h, s * (face + 0.1), ze]), M([c - s * h, s * (face + 0.1), ze]), M([c, s * (face + 0.1), zr - 0.35]));
  for (const q of [-1, 1]) {
    const o = [c + q * hw, s * (face + 1), ze], r = [c, s * (face + 1), zr], rb = [c, s * yEnd(zr), zr], ob = [c + q * hw, s * yEnd(ze), ze], up = (p) => [p[0], p[1], p[2] + 0.28];
    if (q * s > 0) quad(SHINGLE, up(o), up(r), up(rb), up(ob)); else quad(SHINGLE, up(r), up(o), up(ob), up(rb));
    if (q * s > 0) quad(WHITE, r, o, ob, rb); else quad(WHITE, o, r, rb, ob);
    bar(WHITE, [o[0], o[1] - s * 0.1, o[2] + 0.08], [r[0], r[1] - s * 0.1, r[2] + 0.08], 0.3, 0.42); bar(WHITE, [o[0], o[1] - s * 0.4, o[2] - 0.12], [r[0], r[1] - s * 0.4, r[2] - 0.12], 0.5, 0.2); bar(SHINGLE, [o[0], o[1], o[2] + 0.2], [ob[0], ob[1], ob[2] + 0.2], 0.12, 0.22);
  }
}

// ---- The tower ----
const TX = X - 6.33, TH = 6.28, TOP = 76.35, TC = [[TX + TH, -TH, TX + TH, TH, "east"], [TX - TH, -TH, TX + TH, -TH, "south"], [TX - TH, TH, TX - TH, -TH, "west"], [TX + TH, TH, TX - TH, TH, "north"]];
for (const [ax, ay, bx, by, side] of TC) {
  const low = 54, w = wall(BOARD, [ax, ay], [bx, by], low, TOP), long = w.long, C = long / 2; w.done();
  for (let z = low; z < 74; z += 0.5) w.course(BOARD, 0, long, [[0, z], [0.07, z], [0, z + 0.5]]);
  // Wooden corner blocks in turn, long and short.
  for (let i = 0; i < 26; i++) { const z = 56 + i * 0.72, l = i % 2 ? 1.45 : 2.0; if (z > 73.4) break; for (const q of [0, 1]) w.block(WHITE, q ? long - l : -0.1, q ? long + 0.1 : l, z, z + 0.66, 0.11); }
  if (side !== "west") {
    const z = 68.65, n = 32, c = (r, i) => [C + r * cos((i / n) * TAU), z + r * sin((i / n) * TAU)]; for (const [r0, r1, o] of [[1.92, 2.12, 0.2], [2.12, 2.3, 0.28], [2.3, 2.42, 0.18]]) w.band(WHITE, Array.from({ length: n + 1 }, (_, i) => c(r0, n - i)), Array.from({ length: n + 1 }, (_, i) => c(r1, n - i)), o);
    for (const [du, dz] of [[0, 2.25], [0, -2.25], [2.25, 0], [-2.25, 0]]) w.block(WHITE, C + du - (dz ? 0.27 : 0.46), C + du + (dz ? 0.27 : 0.46), z + dz - (dz ? 0.46 : 0.27), z + dz + (dz ? 0.46 : 0.27), 0.34);
  } else for (const [z0, h] of [[70.4, 2.5], [63.9, 3.4]]) sash((y, z, o) => [TX - TH - o, -y, z], 0, z0, 2.0, h, 3, 4, 0.42);
  // The frieze with grooved blocks, and the wide cornice under the railing.
  w.block(WHITE, -0.1, long + 0.1, 74.05, TOP, 0.12); for (let i = 0; i < 7; i++) { const u = 0.55 + ((long - 1.1) * i) / 6; w.block(WHITE, u - 0.42, u + 0.42, 74.2, 76.0, 0.26); for (const g of [-0.24, 0, 0.24]) w.block("paint #cfd0cc", u + g - 0.05, u + g + 0.05, 74.45, 75.9, 0.27); w.block(WHITE, u - 0.48, u + 0.48, 74.05, 74.2, 0.3); }
}
const TR = rect(m(TX), 0, m(2 * TH), m(2 * TH));
k.molding(WHITE, TR, [[0.1, 75.95], [0.4, 76.05], [0.45, 76.3], [1.3, 76.35], [1.3, 76.95], [1.42, 77.05], [1.5, 77.4], [1.5, 77.6]].map(M)); box("paint #d9dad6", TX - TH - 1.5, TX + TH + 1.5, -TH - 1.5, TH + 1.5, 77.45, 77.62);
for (const [ax, ay, bx, by] of TC) { const w = wall(WHITE, [ax, ay], [bx, by], 76, 76.01); for (let i = 0; i < 8; i++) { const u = -0.5 + ((w.long + 1) * i) / 7; w.block(WHITE, u - 0.4, u + 0.4, 76.18, 76.36, 1.15, { back: m(0.3) }); } }
// The white railing of crossed laths around the bell stage, with posts at its corners.
{
  const r = TH + 1.15, z0 = 78.0, z1 = 80.6, cs = [[TX + r, -r], [TX + r, r], [TX - r, r], [TX - r, -r]];
  cs.forEach(([x, y], i) => {
    const [x2, y2] = cs[(i + 1) % 4], P = (t, z) => [x + (x2 - x) * t, y + (y2 - y) * t, z], L = 2 * r;
    box(WHITE, x - 0.2, x + 0.2, y - 0.2, y + 0.2, 77.6, 81.1); k.lathe(WHITE, m(x), m(y), [[0.12, 81.1], [0.26, 81.15], [0.26, 81.25], [0.1, 81.32], [0.2, 81.45], [0.24, 81.62], [0.16, 81.8], [0.01, 81.92]].map(M), 10);
    bar(WHITE, P(0, z1), P(1, z1), 0.24, 0.2); bar(WHITE, P(0, z0), P(1, z0), 0.2, 0.18);
    for (const v of [1 / 3, 2 / 3]) bar(WHITE, P(v, 77.6), P(v, z1), 0.2);
    // Laths at 45 degrees both ways.
    const h = z1 - z0; for (let a = -h; a < L; a += 0.93) for (const q of [0, 1]) { const u0 = max(0, a), u1 = min(L, a + h), f = (u) => (q ? z1 - (u - a) : z0 + (u - a)); if (u1 - u0 > 0.1) bar(WHITE, P(u0 / L, f(u0)), P(u1 / L, f(u1)), 0.1, 0.13); }
  });
}

// ---- The eight-sided bell stage: shutters between pilasters with Ionic scrolls (sheet 5) ----
const BR = 4.5 / cos(PI / 8), oct = (r) => gon(m(TX), 0, m(r / cos(PI / 8)), 8), B0 = 77.6, BT = 87.35;
{
  const ring = gon(TX, 0, BR, 8);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 8], w = wall(WHITE, a, b, B0, BT), long = w.long, C = long / 2, half = 0.98, sill = 78.2, spring = 84.4, rise = 2.25, deep = 0.5;
    w.window(C, sill, spring, half * 2, { arch: "pointed", rise: rise / (half * 2) / 0.8660254, parts: 14, deep: m(deep), glass: DARK, frame: WHITE, jamb: WHITE, bars: 1, rows: 0, bar: m(0.05) });
    for (let z = sill + 0.1; z < spring + rise - 0.25; z += 0.47) { const t = max(0, z + 0.2 - spring) / rise, h = z < spring ? half : half * (2 * cos(Math.asin(min(1, t * 0.8660254))) - 1); if (h < 0.1) break; quadUp(w, C - h, C + h, z, -0.08, z + 0.34, -0.42); }
    w.done();
    const A = [[-half, sill], ...gothic(half, rise).map(([x, z]) => [x, z + spring]), [half, sill]].map(([x, z]) => [C + x, z]), h2 = half + 0.17, Q = [[-h2, sill], ...gothic(h2, rise + 0.27).map(([x, z]) => [x, z + spring]), [h2, sill]].map(([x, z]) => [C + x, z]); w.band(WHITE, A, Q, 0.1);
    for (const [u0, u1] of [[-0.02, 0.62], [long - 0.62, long + 0.02]]) { w.block(WHITE, u0, u1, B0, B0 + 0.5, 0.2); w.block(WHITE, u0 + 0.04, u1 - 0.04, B0 + 0.5, 86.2, 0.13); for (const g of [0.2, 0.42]) w.block("paint #d3d4d0", u0 + g - 0.03, u0 + g + 0.03, B0 + 0.7, 86, 0.14); w.block(WHITE, u0 - 0.03, u1 + 0.03, 86.75, 87.0, 0.24);
      for (const q of [u0 + 0.06, u1 - 0.06]) for (const [r, o] of [[0.3, 0.2], [0.17, 0.27], [0.07, 0.33]]) { const n = 12, c = (i) => [q + r * cos((i / n) * TAU), 86.48 + r * sin((i / n) * TAU)]; for (let j = 0; j < n; j++) { k.tri(WHITE, w.p(q, 86.48, o), w.p(...c(j), o), w.p(...c(j + 1), o)); k.quad(WHITE, w.p(...c(j), 0.05), w.p(...c(j + 1), 0.05), w.p(...c(j + 1), o), w.p(...c(j), o)); } } }
    for (let j = 0; j < 9; j++) { const u = (long * (j + 0.5)) / 9; w.block(WHITE, u - 0.1, u + 0.1, 89.45, 89.75, 0.42); }
  });
  function quadUp(w, u0, u1, z0, o0, z1, o1) { k.quad(LOUVER, w.p(u0, z0, o0), w.p(u1, z0, o0), w.p(u1, z1, o1), w.p(u0, z1, o1)); k.quad(LOUVER, w.p(u0, z1 - 0.06, o1), w.p(u1, z1 - 0.06, o1), w.p(u1, z0 - 0.07, o0), w.p(u0, z0 - 0.07, o0)); k.quad(LOUVER, w.p(u0, z0 - 0.07, o0), w.p(u1, z0 - 0.07, o0), w.p(u1, z0, o0), w.p(u0, z0, o0)); }
  k.skin(WHITE, [[4.55, BT - 0.4], [4.7, BT - 0.3], [4.7, BT], [4.55, BT + 0.05], [4.55, 88.05], [4.68, 88.15], [4.7, 88.35], [4.55, 88.4], [4.55, 89.4], [4.75, 89.5], [4.75, 89.75], [5.15, 89.8], [5.25, 90.05], [5.5, 90.3], [5.5, 90.42], [4.4, 90.55]].map(([r, z]) => [oct(r), m(z)]), { cap: true });
}
// ---- The copper dome, its finial and the weathervane ----
const D0 = 90.5, dome = [[4.42, 0], [4.36, 0.25], [4.25, 0.35], [4.12, 1.6], [3.86, 2.6], [3.46, 3.6], [2.96, 4.5], [2.36, 5.3], [1.74, 5.98], [1.15, 6.5]];
k.skin(DOME, dome.map(([r, z]) => [oct(r), m(D0 + z)]));
for (let i = 0; i < 8; i++) { const a = PI / 8 + (i * PI) / 4; for (let j = 1; j + 1 < dome.length; j++) { const [p, q] = [dome[j], dome[j + 1]].map(([r, z]) => [TX + ((r + 0.02) / cos(PI / 8)) * cos(a), ((r + 0.02) / cos(PI / 8)) * sin(a), D0 + z]); bar("copper #51655d", p, q, 0.13); } for (const j of [4, 6]) { const [r, z] = dome[j], p = (b) => [TX + ((r + 0.02) / cos(PI / 8)) * cos(b), ((r + 0.02) / cos(PI / 8)) * sin(b), D0 + z]; bar("copper #51655d", p(a), p(a + PI / 4), 0.07); } }
k.lathe(DOME, m(TX), 0, [[1.15, 97.0], [1.3, 97.1], [1.32, 97.5], [1.2, 97.7], [0.98, 97.85], [0.72, 98.3], [0.58, 99.0], [0.54, 100.4], [0.6, 100.9], [0.78, 101.1], [0.8, 101.4], [0.62, 101.55], [0.5, 101.8], [0.4, 102.5], [0.24, 103.6], [0.16, 104.2], [0.15, 104.35], [0.3, 104.5], [0.36, 104.75], [0.3, 105.0], [0.12, 105.15], [0.07, 105.4]].map(M), 16);
bar(IRON, [TX, 0, 105.2], [TX, 0, 114.4], 0.1); for (const q of [-1, 1]) bar(IRON, [TX, 0, 114.3], [TX + q * 0.18, q * 0.1, 115.4], 0.05);
{
  // The vane: a pointed arrow with small knobs, turned to a west wind.
  const a = (24 * PI) / 180, P = (t, z) => [TX + t * cos(a), t * sin(a), z]; bar(IRON, P(-4.3, 109.9), P(4.3, 109.9), 0.1);
  for (const t of [-3.4, -2.6, -1.8, 1.8, 2.6, 3.4]) k.lathe(IRON, ...M(P(t, 0)).slice(0, 2), [[0.01, 109.75], [0.11, 109.83], [0.13, 109.9], [0.11, 109.97], [0.01, 110.05]].map(M), 8);
  k.lathe(IRON, m(TX), 0, [[0.05, 109.5], [0.2, 109.7], [0.24, 109.9], [0.2, 110.1], [0.05, 110.3]].map(M), 10);
  for (const s of [1, -1]) { k.tri(IRON, M(P(-4.9, 109.9)), M(P(-4.0, 109.9 - 0.32 * s)), M(P(-4.0, 109.9 + 0.32 * s))); quad(IRON, P(3.7, 109.9 - 0.06 * s), P(4.5, 109.9 - 0.42 * s), P(4.5, 109.9 + 0.42 * s), P(3.7, 109.9 + 0.06 * s)); }
}
// Lightning rods along the ridge.
for (const x of [-X + 6, -X + 24, -X + 42, -X + 58]) { bar(IRON, [x, 0, RIDGE], [x, 0, RIDGE + 5.2], 0.06); k.lathe("glass #cdd8dc", m(x), 0, [[0.02, RIDGE + 2.0], [0.2, RIDGE + 2.15], [0.22, RIDGE + 2.35], [0.02, RIDGE + 2.55]].map(M), 10); }

// ---- The two flights of stone steps at the doors, with iron handrails ----
for (const s of [-1, 1]) {
  const c = s * 9.08; for (let i = 0; i < 5; i++) { const w = 4.3 + i * 0.95, d = 4.4 + i * 0.95, z = FLOOR - i * 0.634; box(["stone #b7a98f", "stone #ada086", "stone #bcae95", "stone #b0a38b", "stone #b9ab92"][i], X, X + d, c - w, c + w, i === 4 ? -1.2 : z - 0.75, z - 0.02); }
  for (const q of [-1, 1]) { const y = c + q * 3.5; bar(IRON, [X + 1.2, y, FLOOR], [X + 1.2, y, FLOOR + 2.9], 0.12); bar(IRON, [X + 7.9, y, 0.5], [X + 7.9, y, 3.3], 0.12); bar(IRON, [X + 0.4, y, FLOOR + 2.9], [X + 3.6, y, FLOOR + 2.9], 0.13); bar(IRON, [X + 3.6, y, FLOOR + 2.9], [X + 7.9, y, 3.3], 0.13); bar(IRON, [X + 7.9, y, 3.3], [X + 8.5, y, 3.1], 0.13); }
}
k.save(OUT);
