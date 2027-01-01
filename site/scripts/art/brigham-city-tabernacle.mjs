// The Box Elder Tabernacle: walls of many-colored fieldstone, sixteen brick buttresses with white spires, a gabled front and a white domed tower.
// Its plan follows OpenStreetMap and the published size of 50 by 95 feet. Heights, windows, doors and trim follow openly licensed photos on Wikimedia Commons, which give them to about a meter.
//   node site/scripts/art/brigham-city-tabernacle.mjs OUT.glb
import { kit, gon, rect, roll } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, sin, max, min } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/brigham-city-tabernacle.mjs OUT.glb");
const k = kit(), bar = k.bar; k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
const STONE = "ashlar #a2917e", PLINTH = "ashlar #928a7f", BRICK = "brick #a3503a", DARK = "brick #8f4432", WHITE = "paint #f2eee2", SHADE = "paint #ddd8ca", TRIM = "stone #e6e0d2", ROOF = "slate #4d5056", GLASS = "glass #c7b67f", IRON = "metal #2c2f31", GOLD = "gold #c9a24a", STEP = "stone #c4beb2", DOOR = "paint #ece6d4";
const MOTTLE = ["ashlar #bea184", "ashlar #8c8379", "ashlar #b5876a", "ashlar #9a8f88", "ashlar #c9b294", "ashlar #83807f", "ashlar #a87358"];
/** The hall: front and back ends, half its width, the eaves, the ridge. The middle of the front stands out to FRONT. */
const X0 = -15, X1 = 15, H = 6.9, EAVE = 9.3, RIDGE = 15.6, FRONT = -15.8, B = 2.45, LOW = -0.6, slope = (RIDGE - EAVE) / H, TX = FRONT + B;

/** Stones of other colors over a wall, in courses, leaving out the openings. */
function mottle(w, u0, u1, z0, top, skip, seed) {
  let row = 0;
  for (let z = z0; z < 17.2; z += 0.3, row++) for (let u = u0 + roll(seed + row) * 0.3, i = 0; u < u1; i++) {
    const long = 0.32 + roll(seed + row * 37 + i) * 0.5, e = min(u + long, u1), r = roll(seed * 3 + row * 11 + i * 7);
    if (r < 0.72 && z + 0.27 <= min(top(u), top(e)) && !skip.some(([a, b, c, d]) => e > a && u < b && z + 0.27 > c && z < d)) k.quad(MOTTLE[(row * 3 + i * 5 + Math.floor(r * 40)) % MOTTLE.length], w.p(u + 0.02, z + 0.02, 0.012), w.p(e - 0.02, z + 0.02, 0.012), w.p(e - 0.02, z + 0.27, 0.012), w.p(u + 0.02, z + 0.27, 0.012));
    u = e;
  }
}
/** A tall pointed window with a white frame, small panes, a brick arch over it and a stone sill. */
function lancet(w, u, sill, spring, wide) {
  w.window(u, sill, spring, wide, { arch: "pointed", deep: 0.32, glass: GLASS, frame: WHITE, jamb: WHITE, bars: 3, rows: 7, bar: 0.04, hood: 0.07, hoodOf: DARK, hoodWide: 0.24 });
  w.block(TRIM, u - wide / 2 - 0.18, u + wide / 2 + 0.18, sill - 0.24, sill, 0.14);
  return [u - wide / 2 - 0.34, u + wide / 2 + 0.34, sill - 0.28, spring + wide * 0.866 + 0.34];
}
/** The stone footing and the white ledge over it. */
const foot = (w, u0, u1) => { w.block(PLINTH, u0, u1, LOW, 1.25, 0.12); w.block(TRIM, u0, u1, 1.25, 1.46, 0.17); };
/** A small gable of white stone on the face of a pier: its foot, its peak and how far it stands out. */
function gablet(w, u, wide, z, high, o) {
  const a = w.p(u - wide / 2, z, o), b = w.p(u + wide / 2, z, o), c = w.p(u, z + high, o), back = o - 0.3, A = w.p(u - wide / 2, z, back), Bk = w.p(u + wide / 2, z, back), C = w.p(u, z + high, back);
  k.tri(WHITE, a, b, c); k.quad(WHITE, A, a, c, C); k.quad(WHITE, b, Bk, C, c); k.quad(WHITE, A, Bk, b, a);
  for (const [p, q] of [[a, c], [c, b]]) k.bar(TRIM, p, q, 0.09, 0.09);
}
/** A white spire on a pier: a square foot with a gable on each side, a slender point and a knob. */
function spirelet(x, y, z) {
  const sq = (r) => gon(x, y, r * Math.SQRT2, 4, 45);
  k.skin(WHITE, [[sq(0.47), z], [sq(0.52), z + 0.12], [sq(0.4), z + 0.18], [sq(0.4), z + 1.1]]);
  const r = sq(0.41); for (let i = 0; i < 4; i++) { const w = k.wall(WHITE, r[i], r[(i + 1) % 4], z, z + 1.1); gablet(w, w.long / 2, w.long + 0.12, z + 0.9, 0.85, 0.1); w.block(SHADE, w.long / 2 - 0.14, w.long / 2 + 0.14, z + 0.3, z + 0.85, 0.02); }
  k.skin(WHITE, [[sq(0.34), z + 1.1], [sq(0.2), z + 2.6], [sq(0.03), z + 4.5]]);
  k.lathe(WHITE, x, y, [[0.04, z + 4.35], [0.13, z + 4.5], [0.13, z + 4.6], [0.03, z + 4.75], [0.01, z + 5]], 8);
}

// ---- The long sides, with seven windows between eight buttresses ----
const PIERS = [-14.45, -10.9, -6.7, -2.65, 1.65, 5.6, 9.8, 14.4], BAYS = [-12.6, -8.8, -4.7, -0.5, 3.65, 7.7, 12.1];
for (const s of [-1, 1]) {
  const w = s < 0 ? k.wall(STONE, [X0, -H], [X1, -H], LOW, EAVE) : k.wall(STONE, [X1, H], [X0, H], LOW, EAVE), u = (x) => (s < 0 ? x - X0 : X1 - x), L = w.long;
  const skip = BAYS.map((x) => lancet(w, u(x), 2.1, 6.7, 1.35)); w.done();
  mottle(w, 0, L, 1.5, () => 8.55, skip, s < 0 ? 11 : 29); foot(w, 0, L);
  // The cornice under the eaves, with its row of small blocks.
  w.block(WHITE, 0, L, 8.6, 9.0, 0.08); w.course(WHITE, 0, L, [[0.08, 8.95], [0.3, 9.08], [0.34, 9.3], [0.5, 9.4], [0.45, 9.48], [0, 9.5]]);
  for (let d = 0.2; d < L - 0.2; d += 0.42) w.block(SHADE, d, d + 0.2, 8.76, 8.96, 0.2);
  for (const x of PIERS.slice(1, -1)) {
    const c = u(x); w.block(PLINTH, c - 0.66, c + 0.66, LOW, 1.3, 1.02); w.block(TRIM, c - 0.7, c + 0.7, 1.3, 1.52, 1.06);
    w.block(BRICK, c - 0.54, c + 0.54, 1.52, 5.3, 0.9); w.block(TRIM, c - 0.62, c + 0.62, 5.3, 5.56, 0.98); w.block(BRICK, c - 0.5, c + 0.5, 5.56, 9.75, 0.82);
    w.block(TRIM, c - 0.58, c + 0.58, 9.72, 9.9, 0.9); gablet(w, c, 1.18, 9.9, 0.75, 0.92);
    w.block(BRICK, c - 0.4, c + 0.4, 9.9, 11.4, 0.7, { back: -0.35 }); w.block(TRIM, c - 0.48, c + 0.48, 11.3, 11.48, 0.76, { back: -0.42 });
    spirelet(x, s * (H + 0.22), 11.45);
  }
  // The corner piers, square, so they show on both faces.
  for (const [x, e] of [[PIERS[0], -1], [PIERS.at(-1), 1]]) {
    const y = s * (H + 0.25), cx = x + e * 0.05;
    k.box(PLINTH, cx, y, 1.5, 1.5, LOW, 1.3); k.box(TRIM, cx, y, 1.58, 1.58, 1.3, 1.52); k.box(BRICK, cx, y, 1.25, 1.25, 1.52, 5.3); k.box(TRIM, cx, y, 1.4, 1.4, 5.3, 5.56); k.box(BRICK, cx, y, 1.18, 1.18, 5.56, 9.72); k.box(TRIM, cx, y, 1.34, 1.34, 9.72, 9.9);
    const r = rect(cx, y, 1.2, 1.2); for (let i = 0; i < 4; i++) { const g = k.wall(BRICK, r[i], r[(i + 1) % 4], 9.9, 10); gablet(g, g.long / 2, 1.22, 9.9, 0.75, 0.08); }
    k.box(BRICK, cx, y, 0.85, 0.85, 9.9, 11.4); k.box(TRIM, cx, y, 1.02, 1.02, 11.3, 11.48); spirelet(cx, y, 11.45);
  }
}

// ---- The roof ----
for (const s of [-1, 1]) {
  const y = s * (H + 0.35), a = [X0 + 0.15, y, EAVE + 0.12], b = [X1 - 0.15, y, EAVE + 0.12], c = [X1 - 0.15, 0, RIDGE + 0.15], d = [X0 + 0.15, 0, RIDGE + 0.15];
  k.quad(ROOF, ...(s < 0 ? [a, b, c, d] : [b, a, d, c]));
}
k.bar(IRON, [X0 + 0.1, 0, RIDGE + 0.2], [X1 - 0.1, 0, RIDGE + 0.2], 0.18, 0.14);
/** The white coping up both slopes of a gable, with small blocks under it. */
function rake(w, from, to, z0, z1) {
  const L = abs(to - from), n = Math.round(L / 0.45), at = (t, dz, o) => w.p(from + (to - from) * t, z0 + (z1 - z0) * t + dz, o), flip = to < from;
  const q = (m, a, b, c, d) => k.quad(m, ...(flip ? [b, a, d, c] : [a, b, c, d]));
  q(WHITE, at(0, -0.3, 0.2), at(1, -0.3, 0.2), at(1, 0.28, 0.2), at(0, 0.28, 0.2)); q(TRIM, at(0, 0.28, 0.2), at(1, 0.28, 0.2), at(1, 0.28, -0.3), at(0, 0.28, -0.3)); q(SHADE, at(0, -0.3, 0), at(1, -0.3, 0), at(1, -0.3, 0.2), at(0, -0.3, 0.2));
  for (let i = 1; i < n; i++) { const c = from + ((to - from) * i) / n, z = z0 + ((z1 - z0) * i) / n - 0.34; w.block(SHADE, c - 0.09, c + 0.09, z - 0.24, z, 0.14); }
}

// ---- The front: a gable on each side of the tower ----
for (const s of [1, -1]) {
  const w = s > 0 ? k.wall(STONE, [X0, H], [X0, B], LOW, EAVE, { top: (u) => EAVE + u * slope }) : k.wall(STONE, [X0, -B], [X0, -H], LOW, EAVE, { top: (u) => EAVE + (H - B - u) * slope });
  const L = w.long, c = s > 0 ? H - 4.6 : 4.6 - B, top = (u) => (s > 0 ? EAVE + u * slope : EAVE + (L - u) * slope);
  const skip = [lancet(w, c, 1.75, 5.35, 1.35)]; w.done(); mottle(w, 0.05, L, 1.5, (u) => top(u) - 0.35, skip, s > 0 ? 53 : 71); foot(w, 0, L);
  if (s > 0) rake(w, 0, L, EAVE + 0.05, EAVE + L * slope + 0.05); else rake(w, L, 0, EAVE + 0.05, EAVE + L * slope + 0.05);
}

// ---- The tower's front: the door, the name stone and a window ----
{
  const w = k.wall(STONE, [FRONT, B], [FRONT, -B], LOW, 17.4), c = B, L = 2 * B;
  w.window(c, 0.72, 4.55, 2.6, { arch: "pointed", deep: 0.6, glass: DOOR, frame: WHITE, jamb: WHITE, bars: 2, bar: 0.07, steps: 3 });
  const skip = [lancet(w, c, 11.75, 14.1, 1.25), [c - 1.85, c + 1.85, 0, 6.95], [c - 1.6, c + 1.6, 8.8, 10.4]]; w.done();
  mottle(w, 0.05, L - 0.05, 1.5, () => 16.5, skip, 97);
  for (const u of [[0, c - 1.75], [c + 1.75, L]]) foot(w, ...u);
  // The panels of the two doors and the carved band over them.
  for (const s of [-1, 1]) for (const [a, b] of [[0.95, 1.75], [1.9, 3.15], [3.3, 4.1]]) for (const e of [-1, 1]) { const q = c + s * 0.55 + e * 0.24; w.block(SHADE, q - 0.17, q + 0.17, a, b, -0.55, { back: -0.62 }); }
  w.block(WHITE, c - 1.02, c + 1.02, 4.2, 4.55, -0.45, { back: -0.6 }); for (let u = c - 0.9; u < c + 0.95; u += 0.3) w.block(SHADE, u - 0.08, u + 0.08, 4.28, 4.47, -0.42, { back: -0.46 });
  w.block(IRON, c - 0.04, c + 0.04, 2.35, 2.75, -0.48, { back: -0.6 });
  // The arch over the door, in stones of brick and white by turns.
  const arc = (r) => { const half = 8, o = []; for (let i = 0; i <= half; i++) { const a = PI - (i / half) * (PI / 3); o.push([1.3 + r * cos(a), r * sin(a)]); } return [...o, ...o.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
  const inner = arc(2.6), outer = arc(3.12), pt = ([x, y], z) => w.p(c + x, z + y, 0.1);
  for (let i = 0; i + 1 < inner.length; i++) k.quad(i % 2 ? TRIM : DARK, pt(inner[i], 4.55), pt(inner[i + 1], 4.55), pt(outer[i + 1], 4.55), pt(outer[i], 4.55));
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = c + s * 1.3, b = c + s * 1.82; w.block(i % 2 ? TRIM : DARK, min(a, b), max(a, b), 0.72 + i * 0.383, 0.72 + (i + 1) * 0.383, 0.1); }
  // A lantern over the door.
  k.bar(IRON, w.p(c, 5.3, 0), w.p(c, 5.3, 0.45), 0.05); w.block("lamp #ffe9bc", c - 0.14, c + 0.14, 4.75, 5.2, 0.58, { back: 0.3 }); w.block(IRON, c - 0.18, c + 0.18, 5.2, 5.3, 0.62, { back: 0.26 }); w.block(IRON, c - 0.1, c + 0.1, 4.65, 4.75, 0.54, { back: 0.34 });
  // The stone with the building's name and the year.
  w.block(TRIM, c - 1.5, c + 1.5, 8.9, 10.3, 0.1); w.block(WHITE, c - 1.38, c + 1.38, 9.02, 10.18, 0.13);
  const put = (z0) => (u, z) => w.p(c + u, z0 + z, 0.16);
  text(k, "metal #7a5f24", "TABERNACLE", 0.27, put(9.68)); text(k, "metal #7a5f24", "MDCCCLXXVI.", 0.22, put(9.22));
  w.block(TRIM, -0.1, L + 0.1, 11.2, 11.45, 0.14);
  // Two brick piers beside the door, and thinner strips up to the tower's cornice.
  for (const u of [0.05, L - 0.05]) {
    w.block(PLINTH, u - 0.66, u + 0.66, LOW, 1.3, 0.72); w.block(TRIM, u - 0.7, u + 0.7, 1.3, 1.52, 0.76);
    w.block(BRICK, u - 0.55, u + 0.55, 1.52, 5.3, 0.6); w.block(TRIM, u - 0.63, u + 0.63, 5.3, 5.56, 0.68); w.block(BRICK, u - 0.52, u + 0.52, 5.56, 10.9, 0.52);
    w.block(TRIM, u - 0.6, u + 0.6, 10.9, 11.08, 0.6); gablet(w, u, 1.22, 11.08, 0.8, 0.62); w.block(BRICK, u - 0.34, u + 0.34, 11.08, 17.4, 0.22); const e = u < c ? u - 0.34 : u + 0.34; w.block(TRIM, e - 0.06, e + 0.06, 11.08, 17.4, 0.26);
  }
}
// The tower's other three brick sides, above the roof, and the short walls where the middle stands out.
for (const [a, b, low] of [[[FRONT, -B], [TX + B, -B], 9], [[TX + B, -B], [TX + B, B], 11], [[TX + B, B], [FRONT, B], 9]]) {
  const w = k.wall(STONE, a, b, low, 17.4), c = w.long / 2, skip = [lancet(w, c, 13.3, 14.9, 0.9)]; w.done();
  mottle(w, 0.05, w.long - 0.05, low + 0.1, () => 16.5, skip, a[0] * 7 + b[1] * 3);
  for (const u of [0.34, w.long - 0.34]) w.block(BRICK, u - 0.34, u + 0.34, low, 17.4, 0.18);
}
for (const s of [-1, 1]) { const w = s < 0 ? k.wall(STONE, [FRONT, -B], [X0, -B], LOW, 9.5) : k.wall(STONE, [X0, B], [FRONT, B], LOW, 9.5); w.done(); foot(w, 0, w.long); }

// ---- The tower: little arches, a deep cornice, the belfry, four gables and the dome ----
const tower = rect(TX, 0, 2 * B, 2 * B);
for (let i = 0; i < 4; i++) {
  const w = k.wall(STONE, tower[i], tower[(i + 1) % 4], 16.5, 17.4);
  for (let u = 0.55; u < w.long - 0.4; u += 0.47) { w.block(WHITE, u - 0.05, u + 0.05, 16.55, 17.05, 0.14); gablet(w, u + 0.235, 0.5, 17.0, 0.3, 0.14); }
  w.block(BRICK, 0, w.long, 17.2, 17.45, 0.1);
}
k.molding(WHITE, tower, [[0.05, 17.4], [0.26, 17.55], [0.26, 17.85], [0.12, 17.95], [0.12, 18.6], [0.3, 18.75], [0.5, 19.0], [0.5, 19.2], [0.05, 19.35]]);
for (let i = 0; i < 4; i++) { const w = k.wall(WHITE, tower[i], tower[(i + 1) % 4], 17.9, 18.7); for (let u = 0.2; u < w.long - 0.2; u += 0.36) w.block(SHADE, u, u + 0.18, 18.3, 18.6, 0.24); }
k.prism(WHITE, rect(TX, 0, 4.4, 4.4), 19.2, 19.5);
const bell = rect(TX, 0, 4.3, 4.3);
for (let i = 0; i < 4; i++) {
  const w = k.wall(WHITE, bell[i], bell[(i + 1) % 4], 19.4, 24.3), c = w.long / 2;
  w.window(c, 20.5, 22.5, 0.95, { arch: "pointed", deep: 0.25, glass: GLASS, frame: WHITE, jamb: SHADE, bars: 2, rows: 4, bar: 0.04, hood: 0.08, hoodOf: TRIM, hoodWide: 0.14 }); w.done();
  w.block(TRIM, 0, w.long, 19.95, 20.2, 0.14);
  const big = Array.from({ length: 7 }, (_, i) => { const a = PI - (i / 6) * (PI / 3); return [0.8 + 1.6 * cos(a), 1.6 * sin(a)]; }), arch = [...big, ...big.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  for (let i = 0; i + 1 < arch.length; i++) k.bar(TRIM, w.p(c + arch[i][0], 22.55 + arch[i][1], 0.12), w.p(c + arch[i + 1][0], 22.55 + arch[i + 1][1], 0.12), 0.14, 0.14);
  for (const u of [0.3, w.long - 0.3]) { w.block(WHITE, u - 0.3, u + 0.3, 19.5, 23.5, 0.16); w.block(SHADE, u - 0.1, u + 0.1, 20.5, 23.0, 0.19); w.block(TRIM, u - 0.36, u + 0.36, 23.5, 23.75, 0.24); }
  for (const s of [-1, 1]) { const u = c + s * 0.92, [x, y] = w.p(u, 0, 0.16); k.lathe(WHITE, x, y, [[0.16, 20.2], [0.16, 20.4], [0.09, 20.5], [0.09, 22.6], [0.17, 22.75], [0.17, 22.95]], 10); }
  w.course(WHITE, -0.1, w.long + 0.1, [[0, 23.7], [0.2, 23.85], [0.28, 24.1], [0.28, 24.3], [0, 24.35]]);
  // The gable over this face, with its roof running back into the dome.
  const l = w.p(-0.1, 24.3, 0.18), r = w.p(w.long + 0.1, 24.3, 0.18), top = w.p(c, 28.1, 0.18), back = w.p(c, 28.1, -1.5), lb = w.p(-0.1, 24.3, -0.6), rb = w.p(w.long + 0.1, 24.3, -0.6);
  k.tri(WHITE, l, r, top); k.quad(SHADE, lb, l, top, back); k.quad(SHADE, r, rb, back, top);
  for (const [a, b] of [[l, top], [top, r]]) k.bar(TRIM, a, b, 0.2, 0.2);
  const inL = w.p(0.55, 24.55, 0.2), inR = w.p(w.long - 0.55, 24.55, 0.2), inT = w.p(c, 27.3, 0.2); k.tri(SHADE, inL, inR, inT);
  k.lathe(TRIM, ...w.p(c, 0, 0.18).slice(0, 2), [[0.14, 28.05], [0.08, 28.35], [0.15, 28.5], [0.02, 28.85]], 8);
}
const oct = (r) => gon(TX, 0, r, 8);
const dome = [[2.3, 24.3], [2.38, 25.6], [2.32, 26.9], [2.14, 28.1], [1.8, 29.2], [1.3, 30.15], [0.72, 30.8], [0.38, 31.1]];
k.skin(WHITE, dome.map(([r, z]) => [oct(r), z]));
for (let i = 0; i < 8; i++) for (let j = 0; j + 1 < dome.length; j++) k.bar(SHADE, [...oct(dome[j][0] + 0.01)[i], dome[j][1]], [...oct(dome[j + 1][0] + 0.01)[i], dome[j + 1][1]], 0.1, 0.1);
for (let z = 25.1; z < 30.4; z += 0.55) { let j = 0; while (dome[j + 1][1] < z) j++; const t = (z - dome[j][1]) / (dome[j + 1][1] - dome[j][1]), r = oct(dome[j][0] + (dome[j + 1][0] - dome[j][0]) * t + 0.01); for (let i = 0; i < 8; i++) k.bar(SHADE, [...r[i], z], [...r[(i + 1) % 8], z], 0.05, 0.05); }
k.lathe(WHITE, TX, 0, [[0.38, 31.05], [0.55, 31.25], [0.55, 31.4], [0.3, 31.5], [0.28, 32.2], [0.46, 32.35], [0.46, 32.45], [0.2, 32.65], [0.07, 33.9], [0.05, 34.2]], 8);
k.lathe(WHITE, TX, 0, [[0.05, 34.15], [0.2, 34.35], [0.2, 34.45], [0.05, 34.65], [0.01, 35]], 10);

// ---- The back end ----
{
  const w = k.wall(STONE, [X1, -H], [X1, H], LOW, EAVE, { top: (u) => EAVE + (H - abs(u - H)) * slope }), skip = [-3.4, 3.4].map((d) => lancet(w, H + d, 2.1, 6.7, 1.35));
  w.done();
  mottle(w, 0.05, 2 * H - 0.05, 1.5, (u) => EAVE + (H - abs(u - H)) * slope - 0.35, skip, 131); foot(w, 0, 2 * H);
  rake(w, 0, H, EAVE + 0.05, RIDGE + 0.05); rake(w, 2 * H, H, EAVE + 0.05, RIDGE + 0.05);
}

// ---- The rounded steps up to the door, and their rails ----
for (let i = 0; i < 4; i++) {
  const r = 3.3 - i * 0.36, ring = [...Array.from({ length: 17 }, (_, j) => { const a = PI / 2 + (j / 16) * PI; return [FRONT + 0.1 + r * cos(a), r * sin(a)]; })];
  k.prism(STEP, ring, i * 0.18, (i + 1) * 0.18, { base: i > 0 });
}
for (const y of [-1.35, 1.35]) { const top = [FRONT - 0.5, y, 1.7], foot2 = [FRONT - 2.9, y, 1.05]; k.bar(IRON, top, foot2, 0.06); for (const [x, , z] of [top, foot2]) k.bar(IRON, [x, y, z - 0.95], [x, y, z], 0.06); }
k.save(out);
