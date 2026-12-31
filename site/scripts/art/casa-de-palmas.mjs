// The Casa de Palmas hotel in McAllen: three floors around a courtyard under red tile, two square towers with small domes, two front wings with curved mission gables, an arcade between them, and the entrance porch.
// The outline and the courtyard are OpenStreetMap's. The height of every roof and tower is from the public laser scan of 2022 (US Geological Survey 3DEP). The windows on the other sides repeat those of the front. Sources and licenses are in places/us/mcallen/SOURCES.md.
//   node site/scripts/art/casa-de-palmas.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2); if (!out) throw new Error("Say where to save it: node site/scripts/art/casa-de-palmas.mjs OUT.glb");
// x runs to the front, which faces Main Street, and y to the left of someone coming out. The whole block is turned 9.4 degrees.
const k = kit(), { PI, sin, abs, max, hypot } = Math, WALL = "paint #eee3d6", TRIM = "paint #f6efe5", BAND = "paint #b9c3bb", TILE = "slate #a9563f", RIDGE = "dull #a44d37", FLAT = "concrete #d9d7d1", TEAL = "paint #2f7d76", GLASS = "glass #4c6a70", DARK = "dull #6d6259", IRON = "metal #2c2f31", DOME = "metal #7c8086", LOW = -2;

/** A pair of narrow glazed doors with teal frames in an arched opening, with a small iron balcony if it has one. */
function doors(w, u, z, { wide = 1.15, high = 2.15, arch = true, balcony = false, rows = 4, parts = 8 } = {}) {
  w.window(u, z, z + high - (arch ? wide * 0.22 : 0), wide, { arch: arch ? "round" : "flat", rise: 0.44, deep: 0.28, glass: GLASS, frame: TEAL, bars: 2, rows, bar: 0.075, parts });
  w.block(TRIM, u - wide / 2 - 0.12, u + wide / 2 + 0.12, z - 0.14, z, 0.1);
  if (balcony) { const a = u - 1.5, b = u + 1.5; w.block(TRIM, a, b, z - 0.2, z - 0.08, 0.72); for (const q of [z + 0.08, z + 0.86]) { k.bar(IRON, w.p(a, q, 0.7), w.p(b, q, 0.7), 0.04); for (const e of [a, b]) k.bar(IRON, w.p(e, q, 0.7), w.p(e, q, 0), 0.04); } for (let i = 0; i <= 20; i++) k.bar(IRON, w.p(a + (3 * i) / 20, z - 0.08, 0.7), w.p(a + (3 * i) / 20, z + 0.86, 0.7), 0.02); }
}
/** An outer wall with three floors of windows about `every` meters apart. */
function side(a, b, high = 9.9, { every = 4.1, floors = [0.35, 3.75, 7.05], low = LOW, skip = () => false } = {}) { const w = k.wall(WALL, a, b, low, high), n = max(1, Math.round((w.long - 1.6) / every)); for (let i = 0; i < n; i++) { const u = 0.8 + ((w.long - 1.6) * (i + 0.5)) / n; if (skip(u)) continue; floors.forEach((z, f) => doors(w, u, z, { arch: f === floors.length - 1, rows: 1, parts: 5 })); } w.course(BAND, 0, w.long, [[0, 3.02], [0.07, 3.05], [0.07, 3.2], [0, 3.23]]); w.done(); return w; }
/** A slope of red tiles from the lower edge a-b to the upper edge d-c, with rolls down its length. */
function tiles(a, b, c, d) { k.quad(TILE, a, b, c, d); const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.05), mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t); for (let i = 0; i <= n; i++) { const t = i / n, p = mix(a, b, t), q = mix(d, c, t); if (hypot(...p.map((v, j) => v - q[j])) < 0.3) continue; k.bar(TILE, [p[0], p[1], p[2] + 0.05], [q[0], q[1], q[2] + 0.05], 0.2, 0.1); } k.bar(TRIM, [a[0], a[1], a[2] - 0.1], [b[0], b[1], b[2] - 0.1], 0.18, 0.2); }

/** The curved outline of a mission gable over a wall `wide` meters across, as heights from its eaves to `top`. */
const curve = (wide, eave, top) => (u) => { const t = abs(u / (wide / 2) - 1), h = top - eave; if (t > 0.86) return eave + h * 0.3; if (t > 0.62) return eave + h * (0.3 + 0.12 * (1 - (t - 0.62) / 0.24) ** 1.6); if (t > 0.36) return eave + h * (0.42 + 0.3 * sin(((0.62 - t) / 0.26) * (PI / 2)) ** 1.4); return eave + h * (0.72 + 0.28 * Math.sqrt(max(0, 1 - (t / 0.36) ** 2))); };
/** A wall that ends in a mission gable, with a molded edge and square finials. `dress(w)` puts its windows in. */
function mission(a, b, low, eave, top, dress = () => {}, thick = 0.5) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), T = curve(l, eave, top), w = k.wall(WALL, a, b, low, eave, { top: T }); dress(w); w.done(); const N = 60;
  for (let i = 0; i < N; i++) { const [u, v] = [(l * i) / N, (l * (i + 1)) / N], [p, q] = [T(u + 1e-4), T(v - 1e-4)]; k.quad(WALL, w.p(v, eave - 1.5, -thick), w.p(u, eave - 1.5, -thick), w.p(u, p, -thick), w.p(v, q, -thick)); for (const [o0, z0, o1, z1] of [[0.02, -0.22, 0.14, -0.14], [0.14, -0.14, 0.14, 0.05], [0.14, 0.05, -thick - 0.1, 0.05]]) k.quad(TRIM, w.p(u, p + z0, o0), w.p(v, q + z0, o0), w.p(v, q + z1, o1), w.p(u, p + z1, o1)); }
  for (const u of [0.62, l - 0.62]) { const h = T(u); w.block(WALL, u - 0.62, u + 0.62, eave - 0.4, h + 0.62, 0.16, { back: -thick - 0.1 }); w.block(TRIM, u - 0.74, u + 0.74, h + 0.62, h + 0.76, 0.26, { back: -thick - 0.2 }); const c = w.p(u, 0, -0.2); k.lathe(TRIM, c[0], c[1], [[0.5, h + 0.76], [0.46, h + 0.95], [0.3, h + 1.12], [0.02, h + 1.2]], 12); }
  return w;
}
/** A row of open arches along a wall, with darkness behind. */
function arcade(a, b, low, high, count, { spring = 1.95, wide = 2.1, sill = 0, deep = 1.9, rail = false } = {}) { const w = k.wall(WALL, a, b, low, high); for (let i = 0; i < count; i++) { const u = (w.long * (i + 0.5)) / count; w.window(u, sill, sill + spring, wide, { arch: "round", deep, glass: DARK, frame: DARK, jamb: WALL, bars: 0, bar: 0.02, hood: 0.06, hoodWide: 0.17, hoodOf: TRIM, parts: 14 }); if (rail) { for (const z of [sill + 0.1, sill + 0.88]) k.bar(IRON, w.p(u - wide / 2, z, -0.1), w.p(u + wide / 2, z, -0.1), 0.045); for (let j = 0; j <= 12; j++) k.bar(IRON, w.p(u - wide / 2 + (wide * j) / 12, sill, -0.1), w.p(u - wide / 2 + (wide * j) / 12, sill + 0.88, -0.1), 0.02); } } w.course(BAND, 0, w.long, [[0, sill + spring - 0.16], [0.08, sill + spring - 0.12], [0.08, sill + spring + 0.04], [0, sill + spring + 0.08]]); w.done(); return w; }

// ---- The three floors around the courtyard ----
const X0 = -26.8, X1 = 24, Y0 = -31.5, Y1 = 32.4, C = [-7.6, 11.4, -13.2, 12.6], E = 9.9, R = 11.1;
side([X0, Y1], [X0, Y0]); side([X0, Y0], [19, Y0]); side([X1, Y1], [X0, Y1]); side([X1, 21.5], [X1, Y1]); side([19, Y0], [19, -37]); 
for (const [a, b] of [[[C[0], C[2]], [C[0], C[3]]], [[C[1], C[3]], [C[1], C[2]]], [[C[0], C[3]], [C[1], C[3]]], [[C[1], C[2]], [C[0], C[2]]]]) side(a, b, 9.9, { every: 3.8 });
{ const O = 0.7, I = 2.3, o = [[X0 - O, Y0 - O], [X1 + O, Y0 - O], [X1 + O, Y1 + O], [X0 - O, Y1 + O]], i = [[X0 + I, Y0 + I], [X1 - I, Y0 + I], [X1 - I, Y1 - I], [X0 + I, Y1 - I]]; for (let s = 0; s < 4; s++) { const n = (s + 1) % 4; tiles([...o[s], E], [...o[n], E], [...i[n], R + 0.35], [...i[s], R + 0.35]); }
  const c = [[C[0], C[2]], [C[1], C[2]], [C[1], C[3]], [C[0], C[3]]], q = [[C[0] - 2, C[2] - 2], [C[1] + 2, C[2] - 2], [C[1] + 2, C[3] + 2], [C[0] - 2, C[3] + 2]], e = c.map(([x, y], j) => [x + [0.6, -0.6, -0.6, 0.6][j], y + [0.6, 0.6, -0.6, -0.6][j]]); for (let s = 0; s < 4; s++) { const n = (s + 1) % 4; tiles([...e[n], E], [...e[s], E], [...q[s], R + 0.35], [...q[n], R + 0.35]); }
  for (const [x0, y0, x1, y1] of [[X0 + I, Y0 + I, C[0] - 2, Y1 - I], [C[1] + 2, Y0 + I, X1 - I, Y1 - I], [C[0] - 2, Y0 + I, C[1] + 2, C[2] - 2], [C[0] - 2, C[3] + 2, C[1] + 2, Y1 - I]]) { k.box(FLAT, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, R - 0.2, R); } 
  for (const [x, y] of [[-20, 24], [-16, 21], [-22, -20], [-14, -25], [2, 25], [-20, 2], [4, -24]]) k.box("metal #b9bcbd", x, y, 1.7, 1.3, R, R + 1); }
// ---- The higher front part, with galleries toward the forecourt ----
k.box(WALL, 20.8, 0, 12.6, 40, 9.8, 12.9); k.box(FLAT, 20.8, 0, 12.2, 39.6, 12.9, 13.05); k.molding(TRIM, [[14.5, -20], [27.1, -20], [27.1, 20], [14.5, 20]], [[0, 12.7], [0.2, 12.8], [0.2, 13.2], [-0.3, 13.2], [-0.3, 13]]);
tiles([11.2, 20, 10.4], [11.2, -20, 10.4], [14.6, -20, 13.1], [14.6, 20, 13.1]);
arcade([27.1, -9.6], [27.1, 9.6], LOW, 3.3, 5, { wide: 2.3 }); arcade([27.4, -9.6], [27.4, 9.6], 3.3, 6.7, 6, { sill: 3.6, spring: 1.5, wide: 1.9, rail: true }); arcade([27.4, -9.6], [27.4, 9.6], 6.7, 10, 6, { sill: 6.95, spring: 1.4, wide: 1.9, rail: true }); tiles([28.3, -9.6, 9.9], [28.3, 9.6, 9.9], [25.6, 9.6, 11.6], [25.6, -9.6, 11.6]);

// ---- The two front wings ----
for (const s of [1, -1]) {
  const y0 = s > 0 ? 9.6 : -21.6, y1 = s > 0 ? 21.6 : -9.6, m = (y0 + y1) / 2, XE = 47.4;
  side([24, y0], [XE, y0]); side([XE, y1], [24, y1]);
  mission([XE, y0], [XE, y1], LOW, 9.9, 14.2, (w) => { for (const u of [w.long / 2 - 2.5, w.long / 2 + 2.5]) for (const [f, z] of [[0, 0.35], [1, 3.75], [2, 7.05]]) for (const o of [-0.78, 0.78]) doors(w, u + o, z, { arch: f !== 1, wide: 1.05, balcony: false }); for (const u of [w.long / 2 - 2.5, w.long / 2 + 2.5]) for (const z of [3.75, 7.05]) { const a = u - 1.7, b = u + 1.7; w.block(TRIM, a, b, z - 0.22, z - 0.08, 0.8); for (const q of [z + 0.06, z + 0.88]) { k.bar(IRON, w.p(a, q, 0.78), w.p(b, q, 0.78), 0.045); for (const e of [a, b]) k.bar(IRON, w.p(e, q, 0.78), w.p(e, q, 0), 0.045); } for (let i = 0; i <= 24; i++) k.bar(IRON, w.p(a + ((b - a) * i) / 24, z - 0.08, 0.78), w.p(a + ((b - a) * i) / 24, z + 0.88, 0.78), 0.02); } w.rose(w.long / 2, 11.6, 0.42, { frame: TRIM, spokes: 4, glass: GLASS }); });
  tiles([14, y0 - 0.6, 9.9], [XE - 0.4, y0 - 0.6, 9.9], [XE - 0.4, m, 13.1], [14, m, 13.1]); tiles([XE - 0.4, y1 + 0.6, 9.9], [14, y1 + 0.6, 9.9], [14, m, 13.1], [XE - 0.4, m, 13.1]); k.bar(RIDGE, [24, m, 13.2], [XE - 0.5, m, 13.2], 0.34, 0.24);
  // Its tower: a square lantern on a taller shaft, arched openings, a cornice and a dome with a dark cap.
  const tx = 28, ty = s * 10.1, h = 3.8; k.box(WALL, tx, ty, 2 * h, 2 * h, 9, 13.6); for (const [a, b] of [[[tx - h, ty - h], [tx + h, ty - h]], [[tx + h, ty - h], [tx + h, ty + h]], [[tx + h, ty + h], [tx - h, ty + h]], [[tx - h, ty + h], [tx - h, ty - h]]]) { const w = k.wall(WALL, a, b, 13.6, 16.8); for (const u of [1.9, 3.8, 5.7]) w.window(u, 14.1, 15.35, 1.15, { arch: "round", deep: 0.45, glass: GLASS, frame: TEAL, bars: 2, rows: 2, bar: 0.07, hood: 0.06, hoodOf: TRIM }); w.done(); }
  k.molding(TRIM, [[tx - h, ty - h], [tx + h, ty - h], [tx + h, ty + h], [tx - h, ty + h]], [[0, 13.4], [0.18, 13.5], [0.18, 13.7], [0, 13.8]]); k.molding(TRIM, [[tx - h, ty - h], [tx + h, ty - h], [tx + h, ty + h], [tx - h, ty + h]], [[0, 16.3], [0.2, 16.45], [0.35, 16.6], [0.6, 16.75], [0.6, 17], [-0.2, 17.1]]); k.box(FLAT, tx, ty, 2 * h, 2 * h, 16.8, 17.05);
  k.lathe(DOME, tx, ty, [[2.75, 17.05], [2.75, 17.35], [2.6, 18], [2.2, 18.75], [1.6, 19.35], [1, 19.7]], 28); k.lathe("metal #54484a", tx, ty, [[0.95, 19.6], [0.95, 20.7], [1.15, 20.8], [1.15, 21], [0.9, 21.2], [0.05, 21.5]], 12);
}
// ---- The wing to the south ----
side([19, -37], [19, -31.5]); side([29.2, -21.6], [29.2, -37]).long; mission([19, -37], [29.2, -37], LOW, 9.9, 13.9, (w) => { for (const z of [0.35, 3.75, 7.05]) for (const u of [3.2, 7]) doors(w, u, z, { balcony: z > 1 }); }); tiles([29.8, -36.6, 9.9], [29.8, -21, 9.9], [24.1, -21, 13], [24.1, -36.6, 13]); tiles([18.4, -21, 9.9], [18.4, -36.6, 9.9], [24.1, -36.6, 13], [24.1, -21, 13]); k.bar(RIDGE, [24.1, -36.5, 13.1], [24.1, -21, 13.1], 0.34, 0.24);
// ---- The arcade between the wings, and the entrance porch ----
arcade([49.2, -9.6], [49.2, -5], LOW, 3.9, 2, { wide: 1.75 }); arcade([49.2, 3.6], [49.2, 9.6], LOW, 3.9, 2, { wide: 2.1 }); arcade([43.4, 9.6], [43.4, -9.6], LOW, 3.9, 6, { wide: 2.2 }); tiles([49.9, -9.6, 3.9], [49.9, 9.6, 3.9], [46.3, 9.6, 5.9], [46.3, -9.6, 5.9]); tiles([42.7, 9.6, 3.9], [42.7, -9.6, 3.9], [46.3, -9.6, 5.9], [46.3, 9.6, 5.9]); k.bar(RIDGE, [46.3, -9.6, 6], [46.3, 9.6, 6], 0.32, 0.22);
arcade([49.2, -5.3], [56.4, -5.3], LOW, 4.1, 2, { wide: 2.3 }); arcade([56.4, 3.7], [49.2, 3.7], LOW, 4.1, 2, { wide: 2.3 }); tiles([48, -5.9, 4], [56.2, -5.9, 4], [56.2, -0.8, 5.7], [48, -0.8, 5.7]); tiles([56.2, 4.3, 4], [48, 4.3, 4], [48, -0.8, 5.7], [56.2, -0.8, 5.7]);
mission([56.6, -5.3], [56.6, 3.7], LOW, 4.1, 7.4, (w) => { for (const [u, q] of [[1.55, 1.5], [4.5, 2.1], [7.45, 1.5]]) w.window(u, 0, 1.95, q, { arch: "round", deep: 1.9, glass: DARK, frame: DARK, jamb: WALL, bars: 0, bar: 0.02, hood: 0.07, hoodWide: 0.18, hoodOf: TRIM, parts: 16 }); w.course(BAND, 0, w.long, [[0, 1.78], [0.09, 1.82], [0.09, 2], [0, 2.04]]); });
k.s.turn(-9.4); k.save(out);
