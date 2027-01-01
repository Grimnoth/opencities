// The Mesa Arizona Temple: a tall block of cream terra-cotta with pairs of fluted pilasters, carved friezes at its corners and a deep cornice, on a low wide base with lower halls to the west and south.
// Every block, ledge, roof and parapet has its place and height from the public 2020 laser scan (US Geological Survey 3DEP, AZ_MaricopaPinal_1_2020). The bays, pilasters, windows, panels, friezes and moldings follow these openly licensed photos on Wikimedia Commons, and on the east side the public domain aerial photo of September 15, 2023 (USDA NAIP):
//   "Mesa Temple.jpg" by midiman, CC BY 2.0; "TempleMesaArizona.JPG" by Maithe38, CC BY-SA 3.0; "Mesa-Mesa Arizona Temple-1919.jpg" by Tony the Marine, CC BY-SA 3.0; "Mesa Temple - panoramio.jpg" by runt35, CC BY 3.0; "Arizona Temple dedication.png", public domain.
// Typical, not recorded: the single figures in the friezes, and the windows of the south side.
//   node site/scripts/art/mesa-temple.mjs OUT.glb
import { MID, TERRACE, lift } from "./mesa.mjs";
import { kit, rect, roll } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, max, min, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/mesa-temple.mjs OUT.glb");
const k = kit(), bar = k.bar, UP = lift(), Z = (v) => v + UP, LOW = Z(-3), [CX, CY] = MID;
k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
const TILE = "flood #eadfcd", TRIM = "flood #efe6d6", CARVED = "paint #eadfcc", SHADE = "paint #d9ccb7", FIELD = "flood #dccfba", ROOF = "concrete #ded8cb", GLASS = "glass #3b4a57", LIT = "lamp #3b4a57", IRON = "metal #26292c", DOOR = "metal #8a5a34", GLOW = "lamp #ffdca6", INK = "paint #7c6a52";
const box = (m, x0, x1, y0, y1, z0, z1) => k.box(m, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, z0, z1);
const ring = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** The top of a hall: an inner face, a coping and a roof that lies lower. */
function lid(r, high, roof, thick = 0.45) { const inner = k.inset(r, thick); k.skin(TRIM, [[inner, high], [inner, roof]], { cap: false }); k.flat(ROOF, inner, roof); k.skin(TRIM, [[r, high - 0.16], [k.inset(r, -0.07), high - 0.13], [k.inset(r, -0.07), high], [inner, high]], { cap: false }); }

// ---- Ornament ----

/** A fluted pilaster on a plain foot, under a small carved capital. */
function pilaster(w, u, z0, z1, wide, out) {
  const h = wide / 2, foot = z0 + 0.34, cap = z1 - 0.62;
  w.block(TRIM, u - h - 0.07, u + h + 0.07, z0, z0 + 0.2, out + 0.07); w.block(TRIM, u - h - 0.03, u + h + 0.03, z0 + 0.2, foot, out + 0.03); w.block(TRIM, u - h, u + h, foot, cap, out - 0.045);
  const n = 4, step = wide / n; for (let i = 0; i < n; i++) w.block(TRIM, u - h + i * step + 0.02, u - h + (i + 1) * step - 0.02, foot + 0.12, cap - 0.1, out, { back: out - 0.05 });
  w.block(TRIM, u - h - 0.02, u + h + 0.02, cap, cap + 0.07, out + 0.03);
  for (let i = 0; i < 4; i++) { const a = u - h + 0.02 + (i * (wide - 0.04)) / 4, b = a + (wide - 0.04) / 4; w.block(CARVED, a + 0.015, b - 0.015, cap + 0.09, cap + 0.42, out + 0.05, { lean: -0.05 }); }
  w.block(CARVED, u - h - 0.02, u + h + 0.02, cap + 0.07, z1 - 0.13, out - 0.01); w.block(TRIM, u - h - 0.08, u + h + 0.08, z1 - 0.15, z1, out + 0.1);
}
/** The oval ornament over each pilaster: a raised rim, a boss inside it and a drop below. */
function oval(w, u, z, rx, rz, out) {
  const n = 12, p = (r, i, o) => w.p(u + rx * r * cos((i / n) * TAU), z + rz * r * sin((i / n) * TAU), o);
  for (let i = 0; i < n; i++) { k.quad(CARVED, p(0.72, i, out + 0.1), p(1, i, out + 0.06), p(1, i + 1, out + 0.06), p(0.72, i + 1, out + 0.1)); k.quad(CARVED, p(1, i, out + 0.06), p(1, i, out), p(1, i + 1, out), p(1, i + 1, out + 0.06)); k.quad(SHADE, p(0.6, i, out + 0.02), p(0.72, i, out + 0.1), p(0.72, i + 1, out + 0.1), p(0.6, i + 1, out + 0.02)); k.tri(CARVED, w.p(u, z, out + 0.09), p(0.6, i, out + 0.02), p(0.6, i + 1, out + 0.02)); }
  w.block(CARVED, u - rx * 0.7, u + rx * 0.7, z + rz - 0.02, z + rz + 0.09, out + 0.1); w.block(CARVED, u - rx * 0.45, u + rx * 0.45, z - rz - 0.08, z - rz + 0.02, out + 0.08);
}
/** A walking figure in low relief, half sunk in the wall. */
function figure(w, u, z, tall, seed, way) {
  const f = (i) => roll(seed * 7.3 + i), q = tall / 1.75, lean = way * (0.05 + 0.08 * f(1)), rows = [[0, 0.22, 0.6], [0.3, 0.2, 0.7], [0.75, 0.2, 0.85], [1.0, 0.18, 0.8], [1.3, 0.24, 0.9], [1.42, 0.18, 0.7], [1.48, 0.07, 0.5], [1.55, 0.09, 0.8], [1.66, 0.1, 0.8], [1.75, 0.03, 0.4]], deep = 0.13;
  k.skin(CARVED, rows.map(([h, r, d]) => { const c = w.p(u + lean * h * q, z + h * q, 0.03), R = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU, s = r * q * (0.85 + 0.35 * roll(seed + i * 3.1 + h * 5)), x = cos(a) * deep * d, y = sin(a) * s; return [c[0] + w.n[0] * x + w.d[0] * y, c[1] + w.n[1] * x + w.d[1] * y]; }); return [R, c[2]]; }));
  const o = 0.12; k.bar(CARVED, w.p(u, z + 0.62 * q, o), w.p(u + way * (0.26 + 0.12 * f(4)) * q, z + 0.02, o), 0.12 * q); k.bar(CARVED, w.p(u, z + 0.62 * q, o * 0.7), w.p(u - way * (0.18 + 0.16 * f(5)) * q, z + 0.02, o * 0.7), 0.12 * q);
  k.bar(CARVED, w.p(u + lean * q, z + 1.3 * q, o), w.p(u + way * (0.3 + 0.2 * f(6)) * q, z + (0.8 + 0.5 * f(7)) * q, o), 0.09 * q); if (f(8) < 0.35) k.bar(CARVED, w.p(u + way * 0.42 * q, z, o), w.p(u + way * 0.36 * q, z + 1.62 * q, o), 0.05); if (f(9) < 0.3) k.box(CARVED, ...w.p(u - way * 0.2 * q, 0, 0.09).slice(0, 2), 0.3 * q, 0.3 * q, z + 1.0 * q, z + 1.4 * q);
}
/** A broad animal, such as an ox or a horse with a load. */
function beast(w, u, z, tall, way) {
  const o = 0.1, L = tall * 0.62, y = z + tall * 0.52; const p = (a, b, d = o) => w.p(u + way * a, b, d);
  k.bar(CARVED, p(-L, y), p(L * 0.8, y + 0.02), tall * 0.34, 0.2); k.bar(CARVED, p(L * 0.7, y + tall * 0.06), p(L * 1.2, y + tall * 0.3), tall * 0.2, 0.18); k.bar(CARVED, p(L * 1.12, y + tall * 0.3), p(L * 1.5, y + tall * 0.16), tall * 0.15, 0.16); for (const a of [-0.9, -0.7, 0.5, 0.72]) k.bar(CARVED, p(L * a, y - tall * 0.1), p(L * (a + 0.08), z + 0.02), tall * 0.09, 0.12); k.bar(CARVED, p(-L * 1.02, y + tall * 0.08), p(-L * 1.16, z + tall * 0.25), 0.05);
}
/** A carved frieze in a sunken band: people and animals on the way to the middle of the wall. */
function frieze(w, u0, u1, z0, z1, seed, way) {
  w.block(FIELD, u0, u1, z0, z1, 0.02); w.block(TRIM, u0, u1, z0 - 0.09, z0, 0.1); w.block(TRIM, u0, u1, z1, z1 + 0.08, 0.1); const H = z1 - z0, n = round((u1 - u0) / 0.52);
  for (let i = 0; i < n; i++) { const u = u0 + 0.28 + ((u1 - u0 - 0.56) * (i + 0.25 * roll(seed + i))) / (n - 1 || 1); if (roll(seed * 3 + i) < 0.16 && i && i < n - 1) beast(w, u, z0 + 0.03, H * 0.7, way); else figure(w, min(u, u1 - 0.2), z0 + 0.03, H * (0.68 + 0.24 * roll(seed * 5 + i)), seed * 41 + i, way); }
}

// ---- The tall block ----

const FOOT = Z(6.3), BASE = Z(6.75), HEAD = Z(13.95), CORN = Z(15.62), HW = 16.2, HD = 12.7, PITCH = 2.69;
/** One side, from its left corner to its right one. `many` is how many windows stand between its pilasters. `blind` lists bays without glass. The east side has a second row of windows below, and one small window in each plain corner, as the aerial photo of 2023 shows. */
function front(a, b, many, seed, { blind = [], east = false } = {}) {
  const w = k.wall(TILE, a, b, FOOT, Z(17.05)), mid = w.long / 2, half = (many * PITCH) / 2 + 0.75, R = 0.78, u0 = mid - half, u1 = mid + half;
  // The windows: two tall lights with a thin pier between them that runs on down over a plain panel.
  for (let i = 0; i < many; i++) {
    const u = mid + (i - (many - 1) / 2) * PITCH, shut = blind.includes(i), two = shut || east; if (!shut) w.window(u, Z(9.55), Z(13.4), 1.28, { deep: 0.32, glass: LIT, frame: IRON, jamb: SHADE, bars: 4, rows: 5, bar: 0.045 }); else w.block(FIELD, u - 0.6, u + 0.6, Z(9.4), Z(13.4), 0.03); if (two) { w.window(u, Z(6.95), Z(7.85), 1.15, { deep: 0.25, glass: GLASS, frame: IRON, jamb: SHADE, bars: 4, rows: 1, bar: 0.045 }); }
    w.block(TRIM, u - 0.085, u + 0.085, two ? Z(7.9) : BASE, Z(13.4), 0.09, { back: -0.36 }); for (const s of [-1, 1]) { w.block(FIELD, u + s * 0.36 - 0.24, u + s * 0.36 + 0.24, two ? Z(8.1) : BASE + 0.1, Z(9.3), 0.035); w.block(TRIM, u + s * 0.68 - 0.04, u + s * 0.68 + 0.04, BASE, Z(13.5), 0.06); } w.block(TRIM, u - 0.72, u + 0.72, Z(9.4), Z(9.55), 0.12); w.block(TRIM, u - 0.72, u + 0.72, Z(13.42), HEAD, 0.05);
  }
  for (let i = 0; i <= many; i++) for (const s of [-1, 1]) pilaster(w, mid + (i - many / 2) * PITCH + s * 0.44, BASE, HEAD, 0.6, R - 0.16);
  // The beam they carry: a stepped band, ovals over the pilasters with panels between them, small blocks, and the cornice.
  w.block(TRIM, u0, u1, HEAD, Z(14.13), R - 0.08); w.block(TRIM, u0 - 0.02, u1 + 0.02, Z(14.13), Z(14.28), R - 0.03); w.block(TRIM, u0, u1, Z(14.28), Z(15.46), R - 0.14);
  for (let i = 0; i <= many; i++) { const u = mid + (i - many / 2) * PITCH; for (const s of [-1, 1]) oval(w, u + s * 0.44, Z(14.87), 0.21, 0.42, R - 0.14); if (i < many) { const c = u + PITCH / 2; for (const [p, q, e, f] of [[-0.76, 0.76, 14.5, 14.58], [-0.76, 0.76, 15.12, 15.2], [-0.76, -0.68, 14.5, 15.2], [0.68, 0.76, 14.5, 15.2]]) w.block(TRIM, c + p, c + q, Z(e), Z(f), R - 0.06, { back: R - 0.2 }); w.block(FIELD, c - 0.6, c + 0.6, Z(14.64), Z(15.06), R - 0.1, { back: R - 0.2 }); } }
  for (let u = u0 + 0.1; u < u1 - 0.1; u += 0.32) w.block(TRIM, u, u + 0.19, Z(15.46), CORN, R + 0.02, { back: R - 0.2 });
  const shelf = (p, q, o, lo) => { w.course(TRIM, p, q, [[o, lo], [o + 0.1, lo + 0.05], [o + 0.16, lo + 0.14], [o + 0.4, lo + 0.17], [o + 0.4, lo + 0.27], [o + 0.47, lo + 0.34], [o - 0.12, lo + 0.4]]); };
  w.block(TRIM, u0, u1, CORN - 0.18, CORN, R - 0.1); shelf(u0 - 0.36, u1 + 0.36, R, CORN);
  // The parapet over the middle, with a scroll at each end.
  w.block(TILE, u0 - 0.1, u1 + 0.1, CORN + 0.38, Z(17.32), R - 0.12, { back: -0.35 }); w.course(TRIM, u0 - 0.14, u1 + 0.14, [[R - 0.12, Z(17.12)], [R - 0.04, Z(17.18)], [R - 0.04, Z(17.5)], [-0.4, Z(17.5)]]); w.block(TRIM, u0 - 0.12, u1 + 0.12, Z(16.62), Z(16.72), R - 0.07);
  for (const s of [-1, 1]) { const c = mid + s * (half - 0.34), n = 12; for (let i = 0; i < n; i++) { const g = (j, r, o) => w.p(c + r * cos((j / n) * TAU), Z(17.42) + r * sin((j / n) * TAU), o); k.tri(TRIM, w.p(c, Z(17.42), R + 0.02), g(i, 0.3, R + 0.02), g(i + 1, 0.3, R + 0.02)); k.quad(SHADE, g(i, 0.15, R + 0.05), g(i, 0.21, R + 0.05), g(i + 1, 0.21, R + 0.05), g(i + 1, 0.15, R + 0.05)); k.tri(CARVED, w.p(c, Z(17.42), R + 0.07), g(i, 0.1, R + 0.06), g(i + 1, 0.1, R + 0.06)); k.quad(CARVED, g(i, 0.3, R + 0.02), g(i, 0.3, -0.3), g(i + 1, 0.3, -0.3), g(i + 1, 0.3, R + 0.02)); } w.block(TRIM, min(c - s * 0.3, c - s * 1.0), max(c - s * 0.3, c - s * 1.0), Z(17.5), Z(17.58), R - 0.08, { back: -0.3 }); }
  // The plain corners: flat strips at both edges, a carved frieze, and the lower cornice.
  for (const s of [-1, 1]) {
    const p = s < 0 ? 0 : u1, q = s < 0 ? u0 : w.long, way = -s; for (const [e, f, o] of [[p + 0.12, p + 0.72, 0.13], [p + 0.86, p + 1.3, 0.07], [q - 0.72, q - 0.12, 0.13], [q - 1.3, q - 0.86, 0.07]]) { w.block(TRIM, e, f, BASE, Z(13.72), o); w.block(TRIM, e - 0.05, f + 0.05, Z(13.46), Z(13.54), o + 0.05); w.block(TRIM, e - 0.05, f + 0.05, BASE, BASE + 0.25, o + 0.06); }
    w.course(TRIM, p, q, [[0.1, Z(13.72)], [0.17, Z(13.77)], [0.17, Z(13.9)], [0.05, Z(13.98)]]); frieze(w, p + 0.14, q - 0.14, Z(14.1), Z(15.3), seed + s, way); w.block(TRIM, p, q, Z(15.38), Z(15.5), 0.16); shelf(p - (s < 0 ? 0.34 : 0), q + (s < 0 ? 0 : 0.34), 0.08, Z(15.48));
    w.course(TRIM, p, q, [[0, Z(16.78)], [0.08, Z(16.84)], [0.08, Z(17.1)], [-0.4, Z(17.1)]]); w.block(TRIM, p, q, Z(16.3), Z(16.38), 0.05);
  }
  if (east) for (const s of [-1, 1]) w.window(mid + s * (half + (mid - half) / 2), Z(10.2), Z(11.7), 0.62, { deep: 0.25, glass: GLASS, frame: IRON, jamb: SHADE, bars: 2, rows: 2, bar: 0.04 });
  w.course(TRIM, 0, w.long, [[0.24, FOOT], [0.24, Z(6.6)], [0.12, BASE]]); w.block(TRIM, u0 - 0.1, u1 + 0.1, FOOT, BASE, R + 0.02); w.done(); return w;
}
const [X0, X1, Y0, Y1] = [CX - HW, CX + HW, CY - HD, CY + HD];
front([X1, Y1], [X0, Y1], 7, 3, { blind: [1] }); front([X0, Y0], [X1, Y0], 7, 7); front([X0, Y1], [X0, Y0], 5, 11); front([X1, Y0], [X1, Y1], 5, 15, { east: true });
{ const r = k.inset(ring(X0, X1, Y0, Y1), 0.4); k.skin(TRIM, [[r, Z(17.1)], [r, Z(15.8)]], { cap: false }); k.flat(ROOF, r, Z(15.8)); }
// On the roof: a skylight between two low walls, and the machines beside it.
box(TRIM, 0.4, 14.4, 15.3, 20.7, Z(15.7), Z(16.5)); box("glass #6b7b84", 1.4, 13.4, 16.2, 19.8, Z(16.5), Z(16.6)); for (const y of [15.3, 20.3]) box(TRIM, 0.4, 14.4, y, y + 0.4, Z(16.4), Z(17)); for (const [x, y, a, b, h] of [[16.6, 9.4, 3.4, 2, 1.2], [12.8, 9.8, 2, 1.6, 0.9], [-4, 17.5, 1.2, 1.4, 1]]) box("metal #b9bcbb", x, x + a, y, y + b, Z(15.75), Z(15.8 + h));

// ---- The lower halls ----

/** A small window with a plain sill, as [spot along the wall, sill, head, width]. */
const small = (w, u, z0 = 2.75, z1 = 4.2, wide = 0.78) => { w.window(u, Z(z0), Z(z1), wide, { deep: 0.28, glass: GLASS, frame: IRON, jamb: SHADE, bars: 2, rows: 2, bar: 0.04 }); w.block(TRIM, u - wide / 2 - 0.1, u + wide / 2 + 0.1, Z(z0 - 0.14), Z(z0), 0.07); };
/** One wall of a lower hall, with its plinth, its band and its coping. `skip` leaves a stretch of the moldings out. */
function low(a, b, high, holes = [], { cut } = {}) {
  const w = k.wall(TILE, a, b, LOW, Z(high)); for (const h of holes) small(w, ...(Array.isArray(h) ? h : [h])); w.done();
  for (const [p, q] of cut ? [[0, cut[0]], [cut[1], w.long]] : [[0, w.long]]) { w.course(TRIM, p, q, [[0.16, LOW], [0.16, Z(TERRACE + 0.42)], [0.05, Z(TERRACE + 0.54)]]); w.course(TRIM, p, q, [[0.02, Z(high - 0.86)], [0.09, Z(high - 0.82)], [0.09, Z(high - 0.72)], [0.2, Z(high - 0.66)], [0.2, Z(high - 0.55)], [0.02, Z(high - 0.48)]]); for (let u = p + 0.1; u < q - 0.15; u += 0.3) w.block(TRIM, u, u + 0.15, Z(high - 0.95), Z(high - 0.86), 0.07); }
  return w;
}
const P = [-23.1, 34.7, -2.3, 38], M0 = CX - 10.4, M1 = CX + 10.4;
// The ring that the tall block stands on.
{ const r = ring(X0 - 1.1, X1 + 1.1, Y0 - 1, Y1 + 0.7); k.prism(TRIM, r, Z(4.8), Z(6.42)); k.molding(TRIM, r, [[0, Z(6.2)], [0.09, Z(6.24)], [0.09, Z(6.44)], [-0.2, Z(6.45)]]); }
// The base. Its north side comes forward under the tall windows, with seven wide windows of its own.
low([P[1], P[3]], [M1, P[3]], 5.42, [6.9, 9.6, 14.5]); low([M0, P[3]], [P[0], P[3]], 5.42, [1.9, 7.3, 12.8, 18]);
{
  const w = k.wall(TILE, [M1, P[3] + 0.4], [M0, P[3] + 0.4], LOW, Z(5.78)), c = w.long / 2; for (let i = 0; i < 7; i++) { const edge = i === 0 || i === 6; w.window(c + (i - 3) * 2.86 + (i === 0 ? 0.2 : i === 6 ? -0.2 : 0), Z(1.75), Z(4.66), edge ? 1.8 : 2.2, { deep: 0.4, glass: LIT, frame: IRON, jamb: SHADE, bars: edge ? 4 : 5, rows: 4, bar: 0.06 }); } w.done();
  for (let i = 0; i < 6; i++) { const u = c + (i - 2.5) * 2.86; w.block(TRIM, u - 0.3, u + 0.3, Z(1.55), Z(4.72), 0.09); } w.course(TRIM, 0, w.long, [[0.16, LOW], [0.16, Z(1.5)], [0.05, Z(1.6)]]); w.course(TRIM, 0, w.long, [[0.02, Z(4.78)], [0.1, Z(4.82)], [0.1, Z(4.94)], [0.26, Z(5.02)], [0.26, Z(5.14)], [0.02, Z(5.22)]]); for (let u = 0.1; u < w.long - 0.1; u += 0.3) w.block(TRIM, u, u + 0.15, Z(4.68), Z(4.78), 0.08);
  for (const [x, s] of [[M1, 1], [M0, -1]]) { const a = [x, P[3]], b = [x, P[3] + 0.4]; const e = k.wall(TILE, s > 0 ? a : b, s > 0 ? b : a, LOW, Z(5.78)); e.done(); } const r = ring(M0, M1, P[3] - 5.4, P[3] + 0.4); k.skin(TRIM, [[r, Z(5.62)], [k.inset(r, -0.07), Z(5.65)], [k.inset(r, -0.07), Z(5.8)], [k.inset(r, 0.45), Z(5.8)], [k.inset(r, 0.45), Z(5.5)]], { cap: false }); k.flat(ROOF, k.inset(r, 0.45), Z(5.5)); k.quad(TRIM, [M0, P[3] - 5.4, Z(5)], [M0, P[3], Z(5)], [M0, P[3], Z(5.7)], [M0, P[3] - 5.4, Z(5.7)].map((v) => v)); k.quad(TRIM, [M0, P[3], Z(5)], [M0, P[3] - 5.4, Z(5)], [M0, P[3] - 5.4, Z(5.7)], [M0, P[3], Z(5.7)]); k.quad(TRIM, [M1, P[3] - 5.4, Z(5)], [M1, P[3], Z(5)], [M1, P[3], Z(5.7)], [M1, P[3] - 5.4, Z(5.7)]);
}
low([P[0], P[3]], [P[0], 24.4], 5.42, [4, 9.6]); low([P[0], 11.9], [P[0], P[2]], 5.42, [4, 9.6]); low([P[0], P[2]], [-14.4, P[2]], 5.42, [4.4]); low([P[1], P[2]], [P[1], P[3]], 5.42, [12.5, 14.95, 17.35, 22.95, 25.4, 27.85].map((u) => [u, 1.75, 4.2, 1.45]), { cut: [18.2, 22.2] }); lid(ring(...P), 5.42, Z(5.05) - Z(0) + Z(0), 0.45);
// A plain door in the east side, where the walk from the street meets it.
{ const w = k.wall(TRIM, [P[1] + 0.12, 16.1], [P[1] + 0.12, 19.7], LOW, Z(4.5)); w.window(1.8, Z(TERRACE), Z(3.75), 2, { deep: 0.1, glass: "glass #2c3438", frame: DOOR, jamb: SHADE, bars: 2, rows: 1, bar: 0.1 }); w.done(); w.course(TRIM, -0.15, w.long + 0.15, [[0, Z(4.3)], [0.2, Z(4.4)], [0.2, Z(4.6)], [-0.15, Z(4.66)]]); }

// The south halls, plain and low, with the way down to the service door in their southeast corner.
const S = [[-14.4, 32.8, -20, -2.2], [-13.4, 28.6, -38, -19.9]];
low([S[0][0], P[2]], [S[0][0], S[0][2]], 5.62, [3.6, 8.8, 14]); low([S[0][1], S[0][2]], [S[0][1], P[2]], 5.62, [3.6, 8.8, 14]); low([S[0][0], S[0][2]], [S[1][0], S[0][2]], 5.62); low([S[1][1], S[0][2]], [S[0][1], S[0][2]], 5.62);
low([S[1][0], S[0][2]], [S[1][0], S[1][2]], 5.62, [3.4, 9, 14.6]); low([S[1][0], S[1][2]], [S[1][1], S[1][2]], 5.62, [4, 9, 14, 27, 32, 37]); low([S[1][1], S[1][2]], [S[1][1], S[0][2]], 5.62, [3.4, 9, 14.6]);
for (const s of S) lid(ring(...s), 5.62, Z(5.3), 0.45);
{ const r = ring(4.2, 9.2, -39.4, -37.9); k.prism(TILE, r, LOW, Z(5.2)); k.molding(TRIM, r, [[0, Z(4.9)], [0.12, Z(5)], [0.12, Z(5.2)], [-0.2, Z(5.21)]]); const w = k.wall(TILE, [4.2, -39.42], [9.2, -39.42], Z(0.5), Z(4.8)); w.block(DOOR, 1.5, 3.5, Z(TERRACE), Z(3.5), 0.04); w.block(TRIM, 1.3, 3.7, Z(3.5), Z(3.68), 0.1); }
for (const [x, y, a, b, h] of [[2.8, -23.6, 1.4, 2, 0.8], [-6, -30, 0.8, 0.8, 0.6], [18, -30, 0.8, 0.8, 0.6], [-6, -13, 0.8, 0.8, 0.6], [18, -13, 0.8, 0.8, 0.6]]) box("metal #c3c3bf", x, x + a, y, y + b, Z(5.2), Z(5.3 + h));

// ---- The west entrance ----

const W0 = -32.4, WF = -33.9, N0 = 11.9, N1 = 24.4, E0 = 13.1, E1 = 22.9;
low([-22, N1], [W0, N1], 6.02, [5.2]); low([W0, N0], [-22, N0], 6.02, [5.2]); low([W0, N1], [W0, E1], 6.02); low([W0, E0], [W0, N0], 6.02); lid(ring(W0, -20.5, N0, N1), 6.02, Z(5.8), 0.4);
{
  const w = k.wall(TILE, [WF, E1], [WF, E0], LOW, Z(6.45)), c = w.long / 2, F = Z(TERRACE + 0.06), T = Z(4.5);
  for (const [u, wide, m] of [[c, 2.5, 0], [c - 2.85, 1.25, 1], [c + 2.85, 1.25, 1]]) { w.window(u, F, T, wide, { deep: 0.75, glass: m ? GLOW : "glass #4a3222", frame: DOOR, jamb: TRIM, bars: m ? 2 : 2, rows: m ? 4 : 1, bar: m ? 0.05 : 0.13 }); if (!m) { for (const s of [-1, 1]) for (const [a, b] of [[0.35, 1.15], [1.3, 2.25]]) w.block(DOOR, u + s * 0.62 - 0.4, u + s * 0.62 + 0.4, F + a, F + b, -0.66, { back: -0.74 }); w.block(GLOW, u - 1.05, u + 1.05, T - 0.72, T - 0.16, -0.68, { back: -0.74 }); for (const s of [-1, 1]) w.block("gold #d9ac55", u + s * 0.12 - 0.03, u + s * 0.12 + 0.03, F + 1.02, F + 1.4, -0.58, { back: -0.66 }); } }
  // Broad piers between the doors, and the stone over them with its words.
  for (const [u, h] of [[c - 4.35, 0.45], [c - 1.72, 0.36], [c + 1.72, 0.36], [c + 4.35, 0.45]]) { w.block(TRIM, u - h, u + h, F - 0.1, F + 0.34, 0.2); w.block(TRIM, u - h + 0.05, u + h - 0.05, F + 0.34, T - 0.1, 0.13); for (const e of [-1, 1]) w.block(TRIM, u + e * (h - 0.16) - 0.05, u + e * (h - 0.16) + 0.05, F + 0.5, T - 0.35, 0.17); w.block(TRIM, u - h, u + h, T - 0.16, T + 0.05, 0.2); }
  w.block(TRIM, 0, w.long, T + 0.05, T + 0.28, 0.14); w.course(TRIM, -0.14, w.long + 0.14, [[0.14, T + 0.28], [0.22, T + 0.34], [0.36, T + 0.4], [0.36, T + 0.52], [0.05, T + 0.6]]); w.course(TRIM, -0.08, w.long + 0.08, [[0, Z(6.22)], [0.1, Z(6.27)], [0.1, Z(6.5)], [-0.45, Z(6.5)]]); w.course(TRIM, 0, w.long, [[0.1, LOW], [0.1, F]]); w.done();
  for (const [s, z, h] of [["HOLINESS TO THE LORD", 5.72, 0.27], ["THE HOUSE OF THE LORD", 5.3, 0.27]]) text(k, INK, s, h, (u, v) => w.p(c + u, Z(z) + v, 0.02), { gap: 0.1 });
  for (const s of [-1, 1]) { const u = c + s * 4.25, n = 10; for (let i = 0; i < n; i++) { const g = (j, r, o) => w.p(u + r * cos((j / n) * TAU), Z(5.72) + r * 1.3 * sin((j / n) * TAU), o); k.tri(CARVED, w.p(u, Z(5.72), 0.1), g(i, 0.22, 0.05), g(i + 1, 0.22, 0.05)); k.quad(CARVED, g(i, 0.22, 0.05), g(i, 0.22, 0), g(i + 1, 0.22, 0), g(i + 1, 0.22, 0.05)); } }
  low([W0, E1], [WF, E1], 6.02); low([WF, E0], [W0, E0], 6.02); lid(ring(WF, W0 + 0.6, E0, E1), 6.46, Z(6.1), 0.4);
}

// Small lamps on the ledges throw light up the walls after dark.
for (const [u0, u1, y, n] of [[-6, 23, P[3] - 1.2, 8], [-6, 23, Y0 - 1.6, 8]]) for (let i = 0; i < n; i++) { const x = u0 + ((u1 - u0) * i) / (n - 1); box(SHADE, x - 0.16, x + 0.16, y - 0.16, y + 0.16, Z(5), Z(5.72)); box("lamp #fff0d2", x - 0.12, x + 0.12, y - 0.12, y + 0.12, Z(5.72), Z(5.76)); }
for (const x of [X0 - 2.2, X1 + 2.2]) for (let i = 0; i < 6; i++) { const y = 9 + i * 3.6; box(SHADE, x - 0.16, x + 0.16, y - 0.16, y + 0.16, Z(5), Z(x < 0 && y > N0 && y < N1 ? 6.4 : 5.7)); box("lamp #fff0d2", x - 0.12, x + 0.12, y - 0.12, y + 0.12, Z(x < 0 && y > N0 && y < N1 ? 6.4 : 5.7), Z(x < 0 && y > N0 && y < N1 ? 6.44 : 5.74)); }
void [rect, abs]; k.save(out);
