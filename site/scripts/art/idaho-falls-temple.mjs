// The Idaho Falls Idaho Temple: a tall white block of cast stone panels with a stepped tower of six tiers, long lower halls around it, and the entrance hall to the east with its two fins and square frets.
// Every block, ledge, roof and tier has its place and height from the public 2023 laser scan (US Geological Survey 3DEP, ID_SouthernGaps_1_D23). Outlines are checked against OpenStreetMap.
// The ribs, frets, windows, doors, canopies and lettering follow the openly licensed photos on Wikimedia Commons that places/us/idaho-falls/SOURCES.md lists.
//   node site/scripts/art/idaho-falls-temple.mjs OUT.glb
import { ShapeUtils, Vector2 } from "three";
import { strokes } from "./deco-letters.mjs";
import { TURN, lift } from "./idaho-falls.mjs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { hypot, max, min, round } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/idaho-falls-temple.mjs OUT.glb");
// Heights below are over the laser scan's zero. UP turns them into heights over the model's own. East and north are the building's own, and the whole model turns at the end.
const UP = lift(), Z = (v) => v + UP, LOW = Z(-3.6);
const k = kit(), bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
// Smooth cast stone that stands in white light after dark.
const WALL = "neon #bdbbb5", TRIM = "neon #c5c3bd", SHADE = "neon #b3b0a9", JOINT = "neon #96897a", EDGE = "metal #a3a5a7", ROOF = "concrete #dedcd6", GRAY = "concrete #8e9092";
const PANE = "lamp #a9c1d3", PALE = "lamp #c3d6e3", FRAME = "paint #e6edf1", FRET = "metal #3f514e", DARK = "glass #2c353b", GAP = "neon #7d7a74", INK = "metal #6c6259", SOFFIT = "paint #ece6da", STEEL = "paint #c9cdd0", GEAR = "metal #b4b7b8";

const ccw = (r) => (r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...r].reverse() : r);
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const solid = (m, u0, u1, v0, v1, z0, z1) => k.prism(m, box(u0, u1, v0, v1), Z(z0), Z(z1), { base: true });
/** A flat roof inside any outline. */
function sheet(m, ring, z) { const r = ccw(ring); for (const t of ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t.map((i) => r[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; k.tri(m, ...(up ? [a, b, c] : [a, c, b]).map((p) => [...p, Z(z)])); } }
/** The top of a hall: a thin metal coping, the parapet's inner face and a roof that lies lower. */
function lid(ring, high, roof, { thick = 0.38, m = ROOF } = {}) {
  const inner = k.inset(ring, thick), skirt = k.inset(ring, -0.05);
  k.skin(EDGE, [[ring, Z(high - 0.13)], [skirt, Z(high - 0.13)], [skirt, Z(high)], [inner, Z(high)], [inner, Z(high - 0.1)]], { cap: false });
  k.skin(TRIM, [[inner, Z(high - 0.1)], [inner, Z(roof)]], { cap: false }); sheet(m, inner, roof);
}

// ---- Walls of large panels ----

/** A wall with its joints. Openings go into `cut` as [u0, u1, z0, z1], so no joint crosses them. */
function wall(a, b, low, high, { m = WALL, rows = 1.18, cols = 3.3, from } = {}) {
  const w = k.wall(m, a, b, Z(low), Z(high)), cut = [], P = w.p; w.p = (u, z, o) => P(u, z, o);
  const strip = (u0, u1, z0, z1) => { if (u1 - u0 > 0.01 && z1 - z0 > 0.01) k.quad(JOINT, P(u0, Z(z0), 0.006), P(u1, Z(z0), 0.006), P(u1, Z(z1), 0.006), P(u0, Z(z1), 0.006)); };
  const gaps = (lo, hi, list) => { let at = lo; const o = []; for (const [x, y] of list.sort((p, q) => p[0] - q[0])) { if (x > at) o.push([at, min(x, hi)]); at = max(at, y); } if (at < hi) o.push([at, hi]); return o; };
  return Object.assign(w, {
    cut,
    close() {
      const base = from ?? low; for (let z = high - rows; z > base + 0.2; z -= rows) for (const [x, y] of gaps(0, w.long, cut.filter((c) => z > c[2] && z < c[3]).map((c) => [c[0], c[1]]))) strip(x, y, z - 0.014, z + 0.014);
      const n = max(1, round(w.long / cols)); for (let i = 1; i < n; i++) { const u = (w.long * i) / n; for (const [x, y] of gaps(base, high - 0.13, cut.filter((c) => u > c[0] - 0.02 && u < c[1] + 0.02).map((c) => [c[2], c[3]]))) strip(u - 0.013, u + 0.013, x, y); }
      w.done();
    },
  });
}
/** A rib with a sharp nose, like a folded sheet, that stands in front of a wall and rises a little over it. */
function rib(w, u, wide, z0, z1, nose = 0.3, m = TRIM) {
  const h = wide / 2, P = (x, z, o) => w.p(x, Z(z), o), f = [[u - h, -0.05], [u - h * 0.72, nose * 0.62], [u + h * 0.1, nose], [u + h, 0.02], [u + h, -0.05]];
  for (let i = 0; i + 1 < f.length; i++) k.quad(m, P(f[i][0], z0, f[i][1]), P(f[i + 1][0], z0, f[i + 1][1]), P(f[i + 1][0], z1, f[i + 1][1]), P(f[i][0], z1, f[i][1]));
  for (let z = z1 - 1.18; z > z0; z -= 1.18) for (let i = 0; i + 1 < f.length; i++) k.quad(JOINT, P(f[i][0], z - 0.013, f[i][1] + 0.005), P(f[i + 1][0], z - 0.013, f[i + 1][1] + 0.005), P(f[i + 1][0], z + 0.013, f[i + 1][1] + 0.005), P(f[i][0], z + 0.013, f[i][1] + 0.005));
  for (let i = 1; i + 1 < f.length; i++) k.tri(EDGE, P(f[0][0], z1, f[0][1]), P(f[i][0], z1, f[i][1]), P(f[i + 1][0], z1, f[i + 1][1])); k.quad(m, P(u + h, z1 - 0.5, -0.05), P(u - h, z1 - 0.5, -0.05), P(u - h, z1, -0.05), P(u + h, z1, -0.05));
}

// ---- The square fret, the temple's own ornament ----

/** A square ring around a stepped cross, tied together by short bars. `o` is where its face lies and `b` its back. `pitch` runs the bars on to the next one. */
function fret(w, m, u, z, S, o, b, { pitch = S, sides = pitch, t = 0.12 } = {}) {
  const B = (x0, x1, z0, z1, oo = o) => w.block(m, u + x0 * S, u + x1 * S, Z(z + z0 * S), Z(z + z1 * S), oo, { back: b }), r = 0.43, c = 0.165, a = 0.055, e = pitch / S / 2, g = sides / S / 2;
  B(-r, r, r - t, r); B(-r, r, -r, -r + t); B(-r, -r + t, -r + t, r - t); B(r - t, r, -r + t, r - t);
  B(-c, c, -c, c); for (const q of [-1, 1]) { B(...[q * c, q * (r - t)].sort((x, y) => x - y), -a, a, o - 0.012); B(-a, a, ...[q * c, q * (r - t)].sort((x, y) => x - y), o - 0.012); if (e > r) B(-a, a, ...[q * r, q * e].sort((x, y) => x - y), o - 0.012); if (g > r) B(...[q * r, q * g].sort((x, y) => x - y), -a, a, o - 0.012); }
}
/** Squares within squares, sunk and raised in the tower's stone. */
function relief(w, u, z, S) {
  const h = S / 2, sq = (q, o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => w.p(u + i * q * h, Z(z + j * q * h), o)), step = (m, q0, o0, q1, o1) => { const [a, b] = [sq(q0, o0), sq(q1, o1)]; for (let i = 0; i < 4; i++) k.quad(m, a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]); };
  step(JOINT, 1, 0.008, 0.955, 0.008); step(TRIM, 0.955, 0.012, 0.955, 0.03); step(TRIM, 0.955, 0.03, 0.72, 0.03); step(TRIM, 0.72, 0.03, 0.7, 0.13); step(SHADE, 0.7, 0.13, 0.46, 0.035); step(TRIM, 0.46, 0.035, 0.44, 0.09); step(TRIM, 0.44, 0.09, 0.24, 0.09); step(SHADE, 0.24, 0.09, 0.2, 0.03); step(SHADE, 0.2, 0.03, 0.12, 0.03); step(TRIM, 0.12, 0.03, 0.11, 0.1); k.quad(TRIM, ...sq(0.11, 0.1));
}
/** Pale blue glass with a column of bronze frets between two narrow lights, in white frames. `top` is its upper edge. */
function glassy(w, u, top, rows, { pitch = 1.125, wide = 2.07, mid = 1.0, deep = 0.26, cols = 1, ties = true } = {}) {
  const tall = rows * pitch, z0 = top - tall, side = (wide - mid * cols) / 2; w.cut.push([u - wide / 2 - 0.02, u + wide / 2 + 0.02, z0 - 0.02, top + 0.02]);
  w.window(u, Z(z0), Z(top), wide, { deep, glass: PANE, frame: FRAME, jamb: TRIM, bars: 1, bar: 0.09 });
  const o = -deep + 0.05, b = -deep - 0.02, F = (m, x0, x1, za, zb, oo = o) => w.block(m, u + x0, u + x1, Z(za), Z(zb), oo, { back: b }), S = min(mid, pitch);
  for (let c = 0; c <= cols; c++) { const x = -wide / 2 + side + c * mid; F(FRAME, x - 0.035, x + 0.035, z0, top, o + 0.04); }
  for (let i = 1; i < rows; i++) F(FRAME, -wide / 2, wide / 2, z0 + i * pitch - 0.03, z0 + i * pitch + 0.03, o + 0.03);
  for (let i = 0; i < rows; i++) {
    const z = z0 + (i + 0.5) * pitch;
    for (let c = 0; c < cols; c++) { const x = u - ((cols - 1) * mid) / 2 + c * mid; fret(w, FRET, x, z, S * 0.88, o + 0.025, b, { pitch: S * 0.98, sides: mid * 0.98, t: 0.15 }); }
    if (ties && side > 0.2) for (const q of [-1, 1]) { const x = q * (wide / 2 - side / 2); F(PALE, x - side * 0.2, x + side * 0.2, z - pitch * 0.4, z + pitch * 0.4, o - 0.02); for (const d of [-0.26, 0.26]) F(FRET, x + d * side - 0.012, x + d * side + 0.012, z - pitch * 0.42, z + pitch * 0.42, o); F(FRET, x - side * 0.36, x + side * 0.36, z - 0.05, z + 0.05, o + 0.005); }
  }
}
/** White stone frets in front of dark glass, one over the other. `blind` rows at the top have stone behind them. */
function grille(w, u, top, rows, { pitch = 1.21, wide = 1.3, deep = 0.5, blind = 0, S = min(wide, pitch) } = {}) {
  const z0 = top - rows * pitch; w.cut.push([u - wide / 2 - 0.02, u + wide / 2 + 0.02, z0 - 0.02, top + 0.02]);
  w.window(u, Z(z0), Z(top), wide, { deep, glass: DARK, frame: "metal #59636a", jamb: SHADE, bars: 3, rows: rows * 2 - 1, bar: 0.03 });
  if (blind) w.block(GAP, u - wide / 2, u + wide / 2, Z(top - blind * pitch), Z(top), -0.3, { back: -deep });
  for (let i = 0; i < rows; i++) fret(w, TRIM, u, z0 + (i + 0.5) * pitch, S, 0.0, -0.24, { pitch, sides: wide, t: 0.14 });
}
/** A pair of doors with fretted glass, and lights over them. */
function doors(w, u, floor, { wide = 2.3, tall = 2.15, light = 0.75 } = {}) {
  const top = floor + tall + light + 0.12; w.cut.push([u - wide / 2 - 0.1, u + wide / 2 + 0.1, floor, top]);
  w.window(u, Z(floor), Z(top), wide, { deep: 0.3, glass: PANE, frame: FRAME, jamb: TRIM, bars: 2, bar: 0.1 });
  const F = (m, x0, x1, z0, z1, o, b = -0.32) => w.block(m, u + x0, u + x1, Z(z0), Z(z1), o, { back: b }), h = wide / 2; F(FRAME, -h, h, floor + tall, floor + tall + 0.12, -0.2);
  for (const q of [-1, 1]) {
    const c = (q * wide) / 4, e = wide / 4 - 0.03, lo = floor + 0.02, hi = floor + tall; F(FRAME, c - e, c - e + 0.12, lo, hi, -0.2); F(FRAME, c + e - 0.12, c + e, lo, hi, -0.2); F(FRAME, c - e, c + e, lo, lo + 0.24, -0.2); F(FRAME, c - e, c + e, hi - 0.13, hi, -0.2);
    for (let i = 0; i < 3; i++) fret(w, FRET, u + c, floor + 0.58 + i * 0.6, 0.6, -0.22, -0.31, { t: 0.15 }); fret(w, FRET, u + c, floor + tall + 0.12 + light / 2, min(light, wide / 2) * 0.86, -0.22, -0.31, { t: 0.15, sides: wide / 2 });
    w.block(STEEL, u + q * 0.09 - 0.02, u + q * 0.09 + 0.02, Z(floor + 0.8), Z(floor + 1.45), -0.1, { back: -0.14 });
  }
}

// ---- The tower: six tiers, each a square with notched corners. Up every side runs a band of squares between two ribs. ----

const [CU, CV] = [-9.25, -13.4];
/** `half` is to the outer faces, `face` how far a face reaches before the corner is cut, `fold` where the wall folds in toward the ribs, `bay` half the middle band, `sink` how deep it lies. */
function tier(z0, z1, half, face, fold, bay, ribWide, sink, S, squares, { window: glass = false } = {}) {
  const side = [[-face, half], [-fold, half], [-bay - ribWide, half - sink], [bay + ribWide, half - sink], [fold, half], [face, half]].map(([t, o]) => [o, t]);
  const ring = [], turnBy = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [-y, x]; return [CU + x, CV + y]; };
  for (let q = 0; q < 4; q++) { for (const p of side) ring.push(turnBy(p, q)); if (half - face > 0.02) ring.push(turnBy([face, face], q)); }
  const loop = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 0.01; });
  const lines = []; for (let z = z1 - 0.98; z > z0 + 0.15; z -= z1 - z0 > 6 ? 1.18 : 0.98) lines.push(z);
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length], l = hypot(b[0] - a[0], b[1] - a[1]), w = k.wall(WALL, a, b, Z(z0 - 0.4), Z(z1)), middle = Math.abs(l - 2 * (bay + ribWide)) < 0.01 && hypot((a[0] + b[0]) / 2 - CU, (a[1] + b[1]) / 2 - CV) < half - sink + 0.01;
    let cut = null;
    if (middle) {
      w.cut = [];
      if (glass) { cut = [z0, z1 - 2.95]; w.window(l / 2, Z(z0 + 0.35), Z(z1 - 2.95), 2.17, { deep: 0.3, glass: PANE, frame: FRAME, bars: 1, bar: 0.1 }); const o = -0.22, B = (m, x0, x1, za, zb, oo = o) => w.block(m, l / 2 + x0, l / 2 + x1, Z(za), Z(zb), oo, { back: -0.3 }); for (const q of [-1, 1]) { B(FRAME, q * 0.6 - 0.03, q * 0.6 + 0.03, z0 + 0.35, z1 - 2.95, -0.18); fret(w, FRET, l / 2 + q * 0.84, z1 - 3.2, 0.42, o, -0.3, { t: 0.16 }); for (const d of [-0.12, 0, 0.12]) B(FRET, q * 0.84 + d - 0.012, q * 0.84 + d + 0.012, z0 + 0.4, z1 - 3.5); } B(FRAME, -1.08, 1.08, z1 - 3.48, z1 - 3.42, -0.18); fret(w, FRET, l / 2, z0 + 0.85, 1.05, o, -0.3, { t: 0.15 }); for (const d of [-0.1, 0, 0.1]) B(FRET, -0.55, 0.55, z1 - 3.2 + d - 0.012, z1 - 3.2 + d + 0.012); }
      for (const d of squares) relief(w, l / 2, z1 - d, S);
      for (const q of [0, 1]) rib(w, q ? l - ribWide / 2 : ribWide / 2, ribWide, z0, z1 + 0.2, sink + 0.16);
    }
    for (const z of lines) { const P = (u, h) => w.p(u, Z(h), 0.006), runs = cut && z > cut[0] && z < cut[1] + 0.1 ? [[0, l / 2 - 1.15], [l / 2 + 1.15, l]] : middle ? [[0, l / 2 - S / 2 - 0.02], [l / 2 + S / 2 + 0.02, l]] : [[0, l]]; for (const [x, y] of runs) if (y - x > 0.02) k.quad(JOINT, P(x, z - 0.013), P(y, z - 0.013), P(y, z + 0.013), P(x, z + 0.013)); }
    w.done();
  }
  const skirt = k.inset(loop, -0.04), inner = k.inset(loop, 0.12); k.skin(EDGE, [[loop, Z(z1 - 0.09)], [skirt, Z(z1 - 0.09)], [skirt, Z(z1)], [inner, Z(z1)]], { cap: false }); sheet(ROOF, inner, z1);
}
tier(14.2, 19.75, 6.8, 5.95, 3.0, 1.57, 0.5, 0.42, 2.1, [1.37], { window: true });
tier(19.75, 26.85, 5.35, 4.45, 2.45, 1.4, 0.5, 0.36, 1.45, [0.99, 2.8, 4.56, 6.35]);
tier(26.85, 29.5, 3.95, 3.1, 2.08, 1.12, 0.42, 0.28, 1.2, [0.7, 2.0]);
tier(29.5, 33.5, 2.28, 1.64, 1.36, 0.78, 0.34, 0.2, 1.0, [0.8, 2.05, 3.36]);
tier(33.5, 39.6, 1.28, 1.15, 0.98, 0.5, 0.22, 0.13, 0.78, [0.7, 1.7, 2.68, 3.7, 4.7, 5.6]);
tier(39.6, 41.5, 0.7, 0.66, 0.6, 0.4, 0.12, 0.05, 0.72, [0.46, 1.35]);
// The plinth at the top.
k.box(TRIM, CU, CV, 1.06, 1.06, Z(41.45), Z(42.0)); k.box(EDGE, CU, CV, 1.12, 1.12, Z(42.0), Z(42.06));

// ---- The tall block ----

const TOP = 14.72, HALL = 6.92, MID = -13.5;
const MAIN = [[-24.3, -31], [-17.8, -31], [-17.8, -34.8], [-1.2, -34.8], [-1.2, -31], [5.6, -31], [5.6, 4], [-1, 4], [-1, 7.5], [-17.6, 7.5], [-17.6, 4], [-24.3, 4]];
/** The middle bay of a side: two ribs, and between them three frets with dark glass behind the lower two. */
function bay(w, u, { frets = [13.55, 11.25, 8.95], foot = HALL } = {}) {
  for (const q of [-1, 1]) rib(w, u + q * 1.95, 0.66, foot, TOP + 0.25, 0.36);
  frets.forEach((z, i) => { const h = 0.75; w.cut.push([u - h - 0.02, u + h + 0.02, z - h - 0.02, z + h + 0.02]); w.window(u, Z(z - h), Z(z + h), 2 * h, { deep: 0.34, glass: i ? DARK : GAP, frame: SHADE, jamb: SHADE, bars: 1, bar: 0.04 }); fret(w, TRIM, u, z, 1.62, 0.0, -0.2, { pitch: 1.5, sides: 1.5, t: 0.13 }); });
}
{
  const at = (i) => [MAIN[i], MAIN[(i + 1) % MAIN.length]], face = (i, foot, f) => { const [a, b] = at(i), w = wall(a, b, -3.6, TOP, { from: foot }); f?.(w); w.close(); };
  const tallOne = (w, u) => glassy(w, u, 12.05, 4), lowOne = (w, u) => glassy(w, u, 5.6, 2);
  // South: a recess, the front that stands out, and a recess. North is the same.
  face(0, 2.6, (w) => { tallOne(w, w.long / 2); lowOne(w, w.long / 2); });
  face(1, 2.6); face(2, 2.6, (w) => { const c = w.long / 2; bay(w, c, { foot: 2.4 }); for (const q of [-1, 1]) { tallOne(w, c + q * 5.2); lowOne(w, c + q * 5.2); } });
  face(3, HALL, (w) => grille(w, w.long / 2, 12.05, 3, { pitch: 1.35, wide: 1.4 }));
  face(4, HALL, (w) => tallOne(w, w.long / 2));
  // East, over the entrance hall.
  face(5, HALL, (w) => { const c = MID + 31; for (const q of [-1, 1]) { rib(w, c + q * 1.95, 0.66, 7.8, TOP + 0.25, 0.36); for (const [d, n] of [[7, 1], [10.55, 1], [14.1, 3]]) grille(w, c + q * d, 12.05, n, { pitch: 1.35, wide: 1.4 }); } });
  face(6, HALL, (w) => tallOne(w, w.long / 2)); face(7, HALL, (w) => grille(w, w.long / 2, 12.05, 3, { pitch: 1.35, wide: 1.4 }));
  face(8, 3.1, (w) => { const c = w.long / 2; bay(w, c, { foot: 3.1 }); for (const q of [-1, 1]) { tallOne(w, c + q * 5.2); lowOne(w, c + q * 5.2); } });
  face(9, 3.1); face(10, 1, (w) => { tallOne(w, w.long / 2); });
  // West, toward the river.
  face(11, HALL, (w) => { const c = 4 - MID; bay(w, c); for (const q of [-1, 1]) for (const d of [5.2, 8.5, 11.8]) glassy(w, c + q * d, 12.05, 4); });
  lid(MAIN, TOP, 14.18);
  for (const [u, v, a, b, h] of [[-20.5, -24, 1.6, 1.2, 0.9], [1.5, -3, 1.2, 1.2, 0.8], [2.2, -25, 1.4, 1, 0.8]]) solid(GEAR, u - a / 2, u + a / 2, v - b / 2, v + b / 2, 14.1, 14.18 + h);
}

// ---- The lower halls ----

/** A lower hall. `f(side, wall)` may put openings into a side: s, e, n or w for a plain box, or the number of the side. */
function hall(ring, high, roof, f, { from = 2.4, m } = {}) { ring.forEach((a, i) => { const w = wall(a, ring[(i + 1) % ring.length], -3.6, high, { from }); f?.(ring.length === 4 ? "senw"[i] : i, w); w.close(); }); lid(ring, high, roof, { m }); }
const low3 = (w, u) => glassy(w, u, 5.25, 3, { pitch: 0.6, wide: 1.75, mid: 0.78 });
// West, with the door toward the river between two ribs.
hall(box(-36.9, -24.3, -33, 6.6), HALL, 6.88 - 0.1, (s, w) => {
  if (s !== "w") return; const c = 6.6 - MID; for (const q of [-1, 1]) rib(w, c + q * 2.25, 0.62, 2, HALL + 0.25, 0.5);
  glassy(w, c, 6.15, 1, { pitch: 1.55, wide: 3.2, mid: 0.95, cols: 2 }); glassy(w, c, 4.15, 3, { pitch: 0.71, wide: 3.2, mid: 0.95, cols: 2 });
}, { from: 1.8 });
solid(TRIM, -39.9, -36.9, MID - 2.95, MID + 2.95, 4.2, 4.46); k.molding(EDGE, box(-39.9, -36.85, MID - 2.95, MID + 2.95), [[0, Z(4.38)], [0.05, Z(4.38)], [0.05, Z(4.5)], [-0.2, Z(4.5)]]);
// South-east and north-east.
hall([[3.7, -36.6], [15.1, -36.6], [15.1, -39], [25.4, -39], [25.4, -19.4], [3.7, -19.4]], HALL, 6.6, (i, w) => { if (i === 3) for (const v of [-36.2, -32, -27.8]) low3(w, v + 39); });
hall([[-1, -7.4], [25.4, -7.4], [25.4, 19], [-1, 19]], HALL, 6.6, (s, w) => { if (s === "e") for (const v of [0.9, 5.1, 9.3]) low3(w, v + 7.4); });
hall(box(5.3, 16.6, 5.5, 17.6), 9.12, 8.92, undefined, { from: HALL });
// The link, and the entrance hall.
hall(box(5.6, 17.1, -19.4, -7.4), 7.92, 7.7, undefined, { from: HALL, m: GRAY });
{
  const E = 39.9, S = -19.45, N = -7.4, C = (S + N) / 2, side = (w, far) => grille(w, far ? w.long - 1.35 : 1.35, 6.4, 3, { pitch: 1.21, wide: 0.95, S: 1.1 });
  hall(box(17, E, S, N), 9.12, 8.62, (s, w) => {
    if (s === "s") side(w, true); if (s === "n") side(w, false); if (s !== "e") return;
    const c = w.long / 2; for (const q of [-1, 1]) {
      // The fins: thin blades that stand out from the front and rise over it.
      const u = c + q * 2.3, P = (x, z, o) => w.p(x, Z(z), o), f = [[u - 0.26, -0.02], [u - 0.17, 0.5], [u, 0.66], [u + 0.17, 0.5], [u + 0.26, -0.02]];
      for (let i = 0; i + 1 < f.length; i++) k.quad(TRIM, P(f[i][0], 2, f[i][1]), P(f[i + 1][0], 2, f[i + 1][1]), P(f[i + 1][0], 9.42, f[i + 1][1]), P(f[i][0], 9.42, f[i][1])); for (let i = 1; i + 1 < f.length; i++) k.tri(EDGE, P(f[0][0], 9.42, f[0][1]), P(f[i][0], 9.42, f[i][1]), P(f[i + 1][0], 9.42, f[i + 1][1])); k.quad(TRIM, P(u + 0.26, 9, -0.02), P(u - 0.26, 9, -0.02), P(u - 0.26, 9.42, -0.02), P(u + 0.26, 9.42, -0.02));
      grille(w, c + q * 4.26, 7.76, 4, { blind: 1, wide: 1.36 }); grille(w, c + q * 0.7, 7.76, 4, { blind: 1, wide: 1.24 });
    }
    for (const [t, z] of [["HOLINESS TO THE LORD", 8.58], ["THE HOUSE OF THE LORD", 8.33]]) strokes(k, INK, t, 0.155, (u, h) => w.p(c + u, Z(z) + h, 0.025), { deep: 0.03, thick: 0.15 });
  }, { m: GRAY });
  for (const [u, v] of [[20.5, -15.5], [24, -11.5], [27.5, -15], [30.5, -11]]) solid(GEAR, u, u + 2.1, v, v + 1.5, 8.55, 9.55);
  // The porches on both sides: a lobby with doors, a thin canopy, and slender posts in pairs.
  for (const q of [-1, 1]) {
    const v0 = q > 0 ? N : S - 6.1, v1 = q > 0 ? N + 5.6 : S, D = 31.3, c = q > 0 ? N + 3.1 : S - 3.1, w = wall([D, v0], [D, v1], -3.6, 6.5, { from: 3.4 }); doors(w, c - v0, 3.42); w.close();
    const e = q > 0 ? wall([D, v1], [25.4, v1], -3.6, 6.5, { from: 3 }) : wall([25.4, v0], [D, v0], -3.6, 6.5, { from: 3 }); grille(e, q > 0 ? 1.3 : e.long - 1.3, 6.1, 2, { pitch: 1.21, wide: 0.95, S: 1.1 }); e.close();
    const a = q > 0 ? N - 0.02 : S - 6.75, b = q > 0 ? N + 8.3 : S + 0.02, slab = box(25.4, 39.3, a, b); k.prism(TRIM, slab, Z(6.52), Z(6.9), { base: true }); sheet(SOFFIT, slab.map(([x, y]) => [x, y]), 6.515); { const s = ccw(slab); k.quad(SOFFIT, ...[...s].reverse().map((p) => [...p, Z(6.51)])); }
    k.molding(EDGE, slab, [[0, Z(6.5)], [0.06, Z(6.5)], [0.06, Z(6.95)], [-0.25, Z(6.95)]]);
    const far = q > 0 ? b - 0.7 : a + 0.7; for (const u of [33.4, 38.4]) for (const d of [0, 0.42]) k.box(STEEL, u + d, far, 0.13, 0.13, Z(2), Z(6.52)); for (const u of [34.5, 37]) for (const v of [c - 1.4, c + 1.4]) k.quad("lamp #fff1d2", [u, v + 0.24, Z(6.5)], [u + 0.24, v + 0.24, Z(6.5)], [u + 0.24, v, Z(6.5)], [u, v, Z(6.5)]);
  }
}

// ---- The low roofs to the north, over the rooms and the dock below the garden, and the service court ----

hall(box(-17.6, -1, 7.4, 21.9), 4.28, 3.12, undefined, { from: -0.4 }); hall(box(-1, 25.1, 18.9, 22.1), 4.22, 2.8, undefined, { from: -0.4 }); hall(box(-17.1, -7.8, 21.8, 41.6), 2.95, 2.72, undefined, { from: -0.4 });
{ const r = box(-36.8, -17.5, 6.5, 23.5); r.forEach((a, i) => { const w = wall(a, r[(i + 1) % 4], -3.6, 4.22, { from: 1.4 }); w.close(); }); const inner = k.inset(r, 0.4); k.skin(EDGE, [[r, Z(4.22)], [inner, Z(4.22)]], { cap: false }); k.skin(TRIM, [[inner, Z(4.22)], [inner, Z(1.55)]], { cap: false }); sheet(ROOF, inner, 1.58);
  for (const [u, v, a, b, h] of [[-31, 13, 3.4, 2.4, 1.5], [-26.6, 13, 3.4, 2.4, 1.5], [-22, 11, 1.6, 1.6, 1.1], [-32, 19, 2.2, 1.4, 1]]) { solid(GEAR, u - a / 2, u + a / 2, v - b / 2, v + b / 2, 1.5, 1.58 + h); k.lathe(GRAY, u, v, [[0.6, Z(1.55 + h)], [0.6, Z(1.75 + h)], [0.1, Z(1.72 + h)]], 14); } }

k.s.turn(TURN); k.save(out, { crease: 9 });
