// The St. George Tabernacle: a red sandstone meeting house with a white bracketed cornice, tall windows of small panes, and a square tower with four clocks and a slender white spire.
// Its plan and heights come from the public 2017 laser scan. Windows, doors, cornice, clocks and spire follow a public domain survey photo of 1968 and an openly licensed photo on Wikimedia Commons.
//   node site/scripts/art/st-george-tabernacle.mjs OUT.glb
import { kit, gon, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, sin, hypot, max } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/st-george-tabernacle.mjs OUT.glb");
const k = kit(), RED = "ashlar #a3523a", SILL = "stone #8f4632", WHITE = "paint #f1efe8", SHADE = "paint #dedbd2", ROOF = "slate #77716a", GLASS = "glass #56656c", IRON = "metal #2c2f31", GOLD = "gold #c9a24a", STEP = "stone #b9afa2", LOW = -2.5;
const bar = k.bar; k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
/** The walls, the middle line, the edge of the roof and its ridge, in the scan's numbers. */
const X0 = -16.4, X1 = 19.2, CY = -2.2, H = 10.6, EAVE = 12, RIDGE = 16.7, S = CY - H, N = CY + H, slope = (RIDGE - EAVE) / (H + 0.75);

/** A shaped band along a wall, with both ends closed. */
function course(w, m, u0, u1, line) { w.course(m, u0, u1, line); for (const [u, f] of [[u0, 0], [u1, 1]]) for (let i = 1; i + 1 < line.length; i++) { const t = [line[0], line[i], line[i + 1]].map(([o, z]) => w.p(u, z, o)); k.tri(m, ...(f ? t.reverse() : t)); } }
/** A window of small panes with a stone lintel that has a shallow point, and a sill. */
function sash(w, u, z0, z1, wide, { bars = 4, rows = 8, arch = "flat", glass = GLASS, hood = true } = {}) {
  w.window(u, z0, z1, wide, { arch, deep: 0.3, glass, frame: WHITE, jamb: SILL, bars, rows, bar: 0.035 }); for (const s of [-1, 1]) w.block(WHITE, u + s * (wide / 2 - 0.06) - 0.06, u + s * (wide / 2 - 0.06) + 0.06, z0, z1, -0.14, { back: -0.3 }); for (const t of rows > 6 ? [1 / 3, 2 / 3] : [0.5]) w.block(WHITE, u - wide / 2, u + wide / 2, z0 + (z1 - z0) * t - 0.06, z0 + (z1 - z0) * t + 0.06, -0.16, { back: -0.3 });
  w.block(SILL, u - wide / 2 - 0.16, u + wide / 2 + 0.16, z0 - 0.2, z0, 0.12); if (hood && arch === "flat") { const e = wide / 2 + 0.34, p = w.p; w.block(SILL, u - e, u + e, z1 + 0.02, z1 + 0.26, 0.14); k.quad(SILL, p(u - e - 0.08, z1 + 0.26, 0.22), p(u + e + 0.08, z1 + 0.26, 0.22), p(u, z1 + 0.56, 0.22), p(u, z1 + 0.56, 0.22)); k.quad(SILL, p(u, z1 + 0.56, 0.22), p(u + e + 0.08, z1 + 0.26, 0.22), p(u + e + 0.08, z1 + 0.26, 0), p(u, z1 + 0.56, 0)); k.quad(SILL, p(u - e - 0.08, z1 + 0.26, 0.22), p(u, z1 + 0.56, 0.22), p(u, z1 + 0.56, 0), p(u - e - 0.08, z1 + 0.26, 0)); }
  if (hood && arch === "round") for (let i = 0; i < 12; i++) { const c = (q, r) => w.p(u + r * cos(PI * (1 - q / 12)), z1 + r * sin(PI * (1 - q / 12)), 0.1), r = wide / 2; k.quad(SILL, c(i, r), c(i + 1, r), c(i + 1, r + 0.24), c(i, r + 0.24)); k.quad(SILL, c(i, r + 0.24), c(i + 1, r + 0.24), w.p(u + (r + 0.24) * cos(PI * (1 - (i + 1) / 12)), z1 + (r + 0.24) * sin(PI * (1 - (i + 1) / 12)), 0), w.p(u + (r + 0.24) * cos(PI * (1 - i / 12)), z1 + (r + 0.24) * sin(PI * (1 - i / 12)), 0)); }
}
/** Pairs of carved brackets under a cornice. */
const brackets = (w, spots, z, out2 = 0.5) => { for (const u of spots) for (const s of [-0.24, 0.24]) { w.block(WHITE, u + s - 0.1, u + s + 0.1, z - 0.3, z, out2); w.block(WHITE, u + s - 0.09, u + s + 0.09, z - 0.62, z - 0.28, out2 * 0.62); w.block(WHITE, u + s - 0.08, u + s + 0.08, z - 0.86, z - 0.6, out2 * 0.3); } };
const door = (w, u, z, high, wide) => { w.window(u, z, z + high, wide, { deep: 0.55, glass: WHITE, frame: WHITE, jamb: WHITE, bars: 1, bar: 0.05 }); for (const s of [-1, 1]) { const a = u + (s * wide) / 4; for (const [b, c] of [[0.2, 0.9], [1.05, high - 0.25]]) for (const e of [-1, 1]) { const q = a + (e * wide) / 9; w.block(SHADE, q - wide / 11, q + wide / 11, z + b, z + c, -0.5, { back: -0.56 }); } } w.block(IRON, u - 0.012, u + 0.012, z, z + high, -0.52, { back: -0.56 }); w.block(SILL, u - wide / 2 - 0.4, u + wide / 2 + 0.4, z + high + 0.02, z + high + 0.3, 0.16); w.block(SILL, u - wide / 2 - 0.5, u + wide / 2 + 0.5, z + high + 0.3, z + high + 0.44, 0.26); };

// ---- The long sides ----

for (const s of [-1, 1]) {
  const w = s < 0 ? k.wall(RED, [X0, S], [X1, S], LOW, EAVE) : k.wall(RED, [X1, N], [X0, N], LOW, EAVE), L = w.long, at = Array.from({ length: 6 }, (_, i) => (s < 0 ? 4.1 + i * 5.4 : L - 4.1 - i * 5.4));
  for (const u of at) { sash(w, u, 4.75, 10.3, 1.5, { rows: 12 }); w.window(u, 0.75, 2.25, 1.35, { deep: 0.3, glass: GLASS, frame: WHITE, jamb: SILL, bars: 4, rows: 3, bar: 0.035 }); } w.done(); course(w, SILL, 0, L, [[0.02, 2.75], [0.14, 2.82], [0.14, 3.02], [0, 3.14]]); w.block("stone #a79c8f", 0, L, LOW, 0.4, 0.1);
  // The frieze, its brackets, and the gutter.
  w.block(WHITE, -0.05, L + 0.05, 10.95, 11.75, 0.07); course(w, WHITE, -0.7, L + 0.7, [[0.07, 11.66], [0.5, 11.74], [0.6, 11.84], [0.74, 11.96], [0.78, 12.12], [0.7, 12.14]]); brackets(w, Array.from({ length: 13 }, (_, i) => 0.35 + ((L - 0.7) * i) / 12), 11.7);
}
// The roof, with its edges over both gables.
for (const s of [-1, 1]) { const y = CY + s * (H + 0.75), a = [X0 - 0.75, y, EAVE + 0.12], b = [X1 + 0.75, y, EAVE + 0.12], c = [X1 + 0.75, CY, RIDGE + 0.12], d = [X0 - 0.75, CY, RIDGE + 0.12]; k.quad(ROOF, ...(s < 0 ? [a, b, c, d] : [b, a, d, c])); }
/** One end of the hall: its wall up to the roof, and the sloping white cornice. */
function gable(x, face, put, skip = 0) {
  const w = face > 0 ? k.wall(RED, [x, S], [x, N], LOW, EAVE, { top: (u) => EAVE + 0.35 + (H - abs(u - H)) * slope }) : k.wall(RED, [x, N], [x, S], LOW, EAVE, { top: (u) => EAVE + 0.35 + (H - abs(u - H)) * slope }); put(w, H); w.done(); course(w, SILL, 0, 2 * H, [[0.02, 2.75], [0.14, 2.82], [0.14, 3.02], [0, 3.14]]); w.block("stone #a79c8f", 0, 2 * H, LOW, 0.4, 0.1);
  for (const s of [-1, 1]) { const P = (d, z, o) => w.p(H + s * d, z, o), Z = (d) => EAVE + (H + 0.75 - d) * slope, q = (a, b, c, d, m = WHITE) => k.quad(m, ...(s > 0 ? [a, b, c, d] : [b, a, d, c])), A = H + 0.75, B = skip; q(P(B, Z(B) - 0.95, 0.07), P(A - 0.7, Z(A - 0.7) - 0.95, 0.07), P(A - 0.7, Z(A - 0.7), 0.07), P(B, Z(B), 0.07)); q(P(B, Z(B) - 0.28, 0.75), P(A, Z(A) - 0.28, 0.75), P(A, Z(A) + 0.12, 0.75), P(B, Z(B) + 0.12, 0.75)); q(P(B, Z(B) - 0.28, 0.05), P(A, Z(A) - 0.28, 0.05), P(A, Z(A) - 0.28, 0.75), P(B, Z(B) - 0.28, 0.75)); q(P(B, Z(B) - 0.95, 0), P(A - 0.7, Z(A - 0.7) - 0.95, 0), P(A - 0.7, Z(A - 0.7) - 0.95, 0.07), P(B, Z(B) - 0.95, 0.07));
    for (let d = B + 0.9; d < H - 1.4; d += 1.75) for (const e of [-0.22, 0.22]) { const u = H + s * (d + e), z = Z(d + e) - 0.28; w.block(WHITE, u - 0.1, u + 0.1, z - 0.55, z + 0.06, 0.42); }
    // The cornice turns the corner for a short way.
    const u0 = s > 0 ? 2 * H - 1.7 : -0.1, u1 = s > 0 ? 2 * H + 0.1 : 1.7; w.block(WHITE, u0, u1, 10.95, 11.75, 0.08); course(w, WHITE, u0 - (s > 0 ? 0.35 : 0.65), u1 + (s > 0 ? 0.65 : 0.35), [[0.07, 11.66], [0.5, 11.74], [0.74, 11.96], [0.78, 12.12], [0, 12.3]]); brackets(w, [s > 0 ? 2 * H - 0.35 : 0.35, s > 0 ? 2 * H - 1.35 : 1.35], 11.7); }
}
gable(X0, -1, (w, c) => { for (const d of [-5.4, 0, 5.4]) sash(w, c + d, 4.75, 10.3, 1.5, { rows: 12 }); w.window(c, 12.7, 13.7, 1.5, { arch: "round", deep: 0.2, glass: SHADE, frame: WHITE, jamb: SILL, bars: 1, rows: 6, bar: 0.05 }); for (const d of [-4.4, -0.2]) w.window(c + d, 0, 2.2, 1.2, { deep: 0.5, glass: GLASS, frame: WHITE, jamb: SILL, bars: 2, rows: 3, bar: 0.05 }); });

// ---- The front, and the tower in its middle ----

const T = 4, TX1 = 21.4, TX0 = TX1 - 2 * T, TX = (TX0 + TX1) / 2;
gable(X1, 1, (w, c) => { for (const s of [-1, 1]) { door(w, c + s * 7.2, 3.3, 2.75, 1.75); sash(w, c + s * 7.2, 8.75, 10.75, 1.5, { rows: 5 }); } }, T);
{
  const r = rect(TX, CY, 2 * T, 2 * T); for (let i = 0; i < 4; i++) {
    const w = k.wall(RED, r[i], r[(i + 1) % 4], i === 3 || i === 0 || i === 2 ? 9 : LOW, 19.2), c = T;
    if (i === 1) { sash(w, c, 4.4, 6.6, 1.5, { rows: 5 }); w.block(WHITE, c - 0.75, c + 0.75, 3.3, 4.15, 0.05); sash(w, c, 9, 11.15, 1.45, { arch: "round", rows: 5 }); w.window(c, 14, 15.45, 1.4, { arch: "round", deep: 0.12, glass: WHITE, frame: WHITE, jamb: SILL, bars: 1, bar: 0.04 }); w.block(SILL, c - 0.9, c + 0.9, 13.8, 14, 0.12); for (const [z, e] of [[15.5, 0.3], [15.2, 0.42], [14.92, 0.5], [14.62, 0.34], [14.35, 0.5]]) w.block("paint #6b6a66", c - e, c + e, z, z + 0.07, -0.095, { back: -0.12 }); }
    else if (i !== 3) w.window(c, 14.6, 17.2, 1.3, { deep: 0.25, glass: SHADE, frame: WHITE, jamb: SILL, bars: 1, rows: 10, bar: 0.05 }); else w.window(c, 17.2, 18.4, 1.1, { deep: 0.25, glass: SHADE, frame: WHITE, jamb: SILL, bars: 1, rows: 5, bar: 0.05 });
    w.done(); w.block(WHITE, -0.06, 2 * T + 0.06, 18.75, 19.75, 0.08); brackets(w, [0.35, T, 2 * T - 0.35], 19.7, 0.55); if (i === 1) { course(w, SILL, 0, 2 * T, [[0.02, 2.75], [0.14, 2.82], [0.14, 3.02], [0, 3.14]]); w.block("stone #a79c8f", 0, 2 * T, LOW, 0.4, 0.1); }
  }
  // The short sides of the tower in front of the hall.
  for (const s of [-1, 1]) { const a = [X1 - 0.2, CY + s * T], b = [TX1, CY + s * T], w = s < 0 ? k.wall(RED, a, b, LOW, 9.1) : k.wall(RED, b, a, LOW, 9.1); w.done(); }
  k.molding(WHITE, r, [[0.08, 19.66], [0.5, 19.74], [0.62, 19.86], [0.74, 19.98], [0.78, 20.24], [0.7, 20.3], [-0.6, 20.36]]); k.prism(ROOF, rect(TX, CY, 2 * T - 0.2, 2 * T - 0.2), 20, 20.34);
  // A railing with turned posts.
  const q = rect(TX, CY, 2 * T - 0.5, 2 * T - 0.5); for (let i = 0; i < 4; i++) { const [a, b] = [q[i], q[(i + 1) % 4]], L = hypot(b[0] - a[0], b[1] - a[1]); k.box(WHITE, ...a, 0.62, 0.62, 20.3, 21.35); k.box(WHITE, ...a, 0.74, 0.74, 21.35, 21.46); k.lathe(WHITE, ...a, [[0.3, 21.46], [0.24, 21.6], [0.02, 21.75]], 12); for (const z of [20.42, 21.22]) k.bar(WHITE, [...a, z], [...b, z], 0.14, 0.14); const n = 18; for (let j = 1; j < n; j++) { const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]; if (j * (L / n) < 0.4 || L - j * (L / n) < 0.4) continue; k.lathe(WHITE, ...p, [[0.06, 20.45], [0.1, 20.7], [0.05, 21], [0.06, 21.2]], 6, { cap: false }); } }
  // The clock stage.
  const C = 2.42, cr = rect(TX, CY, 2 * C, 2 * C); for (let i = 0; i < 4; i++) {
    const w = k.wall(WHITE, cr[i], cr[(i + 1) % 4], 20.3, 25.9), c = C, z = 23.3, R = 1.02, P = (r2, a, o) => w.p(c + r2 * sin(a), z + r2 * cos(a), o); w.done(); for (const u of [0.24, 2 * C - 0.24]) w.block(WHITE, u - 0.27, u + 0.27, 20.3, 24.7, 0.07); for (let j = 1; j < 9; j++) if (j !== 0) w.block(SHADE, 0.55, 2 * C - 0.55, 20.9 + j * 0.45, 20.915 + j * 0.45, 0.012);
    for (let j = 0; j < 32; j++) { const [a, b] = [j, j + 1].map((v) => (v / 32) * TAU); k.tri("paint #fbfaf5", w.p(c, z, 0.05), P(R, b, 0.05), P(R, a, 0.05)); k.quad(IRON, P(R, a, 0.07), P(R, b, 0.07), P(R + 0.07, b, 0.07), P(R + 0.07, a, 0.07)); }
    for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; for (const e of j % 3 ? [0] : [-0.045, 0.045]) k.bar(IRON, P(R * 0.7, a + e, 0.065), P(R * 0.92, a + e, 0.065), 0.045, 0.02); } k.bar(IRON, w.p(c, z, 0.09), P(0.52, 5.24, 0.09), 0.09, 0.03); k.bar(IRON, w.p(c, z, 0.1), P(0.82, 0.93, 0.1), 0.06, 0.03);
  }
  k.molding(WHITE, cr, [[0, 24.65], [0.12, 24.7], [0.12, 24.86], [0, 24.92]]); k.molding(WHITE, cr, [[0, 25.35], [0.1, 25.45], [0.22, 25.62], [0.26, 25.84], [0.2, 25.92], [-1, 26]]); k.prism(WHITE, rect(TX, CY, 4, 4), 25.7, 26);
  for (const [x, y] of rect(TX, CY, 2 * C - 0.2, 2 * C - 0.2)) k.pinnacle(WHITE, x, y, 0.26, 25.9, 27.9, { n: 4, shaft: 0.3, finial: WHITE, turn: 45 });
  // The eight-sided spire, a ball and a rod.
  const o = (a) => gon(TX, CY, a / cos(PI / 8), 8), at = (z) => 1.72 - ((z - 26) / 14.9) * 1.5; k.skin(WHITE, [[o(at(26)), 25.95], [o(at(40.9)), 40.9]]);
  for (let z = 27; z < 40.5; z += 0.7) k.skin(SHADE, [[o(at(z) + 0.006), z], [o(at(z) + 0.004), z + 0.03]], { cap: false });
  for (const [z, f] of [[26.4, 0], [28.4, 1], [30.4, 0]]) for (let i = f; i < 8; i += 2) { const r2 = o(at(z)), a = r2[i], b = r2[(i + 1) % 8], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]], h = 0.24, p = (u, v, e) => { const back = (v / 14.9) * 1.5; return [m[0] + d[0] * u + n[0] * (e - back), m[1] + d[1] * u + n[1] * (e - back), z + v]; }; k.quad("dull #4b4f50", p(-h, 0, 0.03), p(h, 0, 0.03), p(h, 0.85, 0.03), p(-h, 0.85, 0.03)); k.tri("dull #4b4f50", p(-h, 0.85, 0.03), p(h, 0.85, 0.03), p(0, 1.25, 0.03)); for (const [u, v, q2, e] of [[-h, 0, -h, 0.85], [h, 0, h, 0.85], [-h, 0.85, 0, 1.25], [h, 0.85, 0, 1.25]]) k.bar(WHITE, p(u, v, 0.05), p(q2, e, 0.05), 0.07); }
  k.lathe(GOLD, TX, CY, [[0.2, 40.8], [0.3, 40.88], [0.24, 40.98], ...Array.from({ length: 11 }, (_, i) => { const a = -1.2 + (i / 10) * 2.5; return [0.5 * cos(a), 41.45 + 0.5 * sin(a)]; }), [0.06, 41.98], [0.05, 43.8], [0.13, 43.9], [0.13, 44], [0.01, 44.12]], 20);
}
// Two flights of steps to the doors, with iron rails.
for (const s of [-1, 1]) { const y = CY + s * 7.2, n = 18, run = 0.31, rise = 3.2 / n; k.box(STEP, X1 + 0.6, y, 1.4, 2.7, LOW, 3.3); k.steps(STEP, X1 + 1.3, y, 2.7, n, 0, { rise, run, low: 0.1 }); for (const e of [-1, 1]) { const f = (t, h) => [X1 + 1.2 + t * n * run, y + e * 1.28, 3.3 - t * 3.2 + h]; k.bar(IRON, [X1 + 0.05, y + e * 1.28, 4.2], f(0, 0.9), 0.05); k.bar(IRON, f(0, 0.9), f(1, 0.9), 0.05); for (let j = 0; j <= 12; j++) k.bar(IRON, f(j / 12, 0), f(j / 12, 0.9), 0.028); } }
void max; k.save(out);
