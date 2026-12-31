// Terminal Tower in Cleveland, finished in the 1920s: node site/scripts/art/terminal-tower.mjs OUT.glb
// Outlines: OpenStreetMap. The height of every step, from the wings to the tip: the US Geological Survey's laser scan of 2019 (public domain).
// The fronts and the order of columns, turrets and drums follow photos on Wikimedia Commons: "Terminal Tower Cleveland 02" by Erik Drost (CC BY 2.0),
//   "Terminal Tower (Cleveland)-1" by Scheueja (CC BY-SA 4.0), "Terminal Tower front" and "Terminal Tower, June 2019" by Cards84664 (CC BY-SA 4.0).
// Estimated: the height of each floor, and the walls toward the river, which are drawn like the front.
import { gon } from "./temple-kit.mjs";
import { FRAME, GLASS, street } from "./playhouse-square-parts.mjs";

const [out] = process.argv.slice(2), { PI, cos, max, min, round, sin } = Math; if (!out) throw new Error("Say where to save it: node site/scripts/art/terminal-tower.mjs OUT.glb");
/** The middle of the tower, and the turn of its walls. */
export const AT = [41.4982737, -81.6939018], TURN = -5;
const s = street([0, 0], TURN), { k } = s, seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)), C = cos((TURN * PI) / 180), S = sin((TURN * PI) / 180), LOW = -5;
/** OpenStreetMap's corners, in meters east and north of 41.5035, -81.6950, turned into the tower's own grid. */
const uv = ([x, y]) => { const [a, b] = [x - 91.6, y + 581.8]; return [a * C + b * S, -a * S + b * C]; };
const WALL = "stone #b9b0a1", TRIM = "stone #c8c0b2", UP = "flood #bdb4a5", UP2 = "flood #cbc3b5", ROOF = "dull #8f8c86", CONE = "flood #a39a8c", GOLD = "gold #c9a24a", DARK = "paint #24272a", BRASS = "metal #a98a4c";
const ccw = (l) => (l.reduce((t, [u, v], i) => { const [p, q] = l[(i + 1) % l.length]; return t + u * q - p * v; }, 0) < 0 ? [...l].reverse() : l);

/** An office wall: rows of windows between string courses, under a cornice with small brackets. */
function office(a, b, top, { m = WALL, trim = TRIM, from = LOW, first = 6.8, every = 3.72, cornice = 0.7, gap = 3.1, crest = false } = {}) {
  const f = s.wall(m, a, b, from, top), L = f.long, n = max(1, round(L / gap)); if (L < 1.4) { f.panel(m, 0, L, from, top); return f; }
  const rows = seq(Math.floor((top - 2.6 - first) / every), (i) => [first + i * every, first + i * every + 1.95]); f.grid(m, 0, L, from, top, seq(n, (i) => [(L * (i + 0.5)) / n, min(1.35, (L / n) * 0.55)]), rows, {});
  for (const z of [first - 1.1, rows.at(-1)[0] - every * 1.6]) f.course(trim, 0, L, [[0, z - 0.2], [0.16, z - 0.15], [0.22, z + 0.12], [0, z + 0.2]]);
  if (cornice) { f.course(trim, -cornice * 0.7, L + cornice * 0.7, [[0, top - 1.5], [0.15, top - 1.45], [0.2, top - 1.05], [cornice, top - 0.9], [cornice, top - 0.45], [cornice + 0.1, top - 0.3], [0.1, top - 0.2], [0.1, top]]); s.brackets(trim, f, top - 1.4, top - 0.92, cornice * 0.8, 1.05, 0.36); if (crest) for (let u = 0.4; u < L; u += 1.1) f.block(trim, u - 0.28, u + 0.28, top - 0.3, top + 0.45, cornice * 0.9, { back: cornice * 0.45 }); }
  return f;
}
// ---- The two wings, 62 m high, and the low parts between them ----
const WEST = [[61.6, -537.4], [70.7, -551.9], [69.9, -565], [77.3, -565.6], [75.4, -596.2], [73.1, -629.6], [53.1, -627.9], [55.7, -597.9], [58, -598.1], [58.5, -592.6], [62, -556.6], [52.6, -542.7]].map(uv), EAST = [[106.4, -567.9], [116.5, -569.4], [117.5, -555.9], [131.3, -546.1], [146.3, -566.8], [136.6, -573.5], [139.1, -576.7], [138, -586.2], [135.8, -606.1], [132.6, -634.6], [120.7, -633.8], [101.7, -632.1], [104.8, -598.9]].map(uv);
for (const wing of [WEST, EAST]) { const r = ccw(wing); r.forEach((a, i) => office(a, r[(i + 1) % r.length], 62.4, { cornice: 0.75, crest: true })); }
// Roofs are cut into triangles, because the wings bend.
{ const { ShapeUtils, Vector2 } = await import("three"); for (const wing of [WEST, EAST]) { const r = ccw(wing), v = r.map((p) => new Vector2(...p)); for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map((i) => r[i]), turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); s.tri(ROOF, ...(turn > 0 ? q : [q[0], q[2], q[1]]).map((p) => [...p, 61])); } r.forEach((a, i) => { const b = r[(i + 1) % r.length]; s.quad(WALL, [...b, 61], [...a, 61], [...a, 62.4], [...b, 62.4]); }); } }
for (const [u, v, w, d, h] of [[-24, 28, 6, 8, 3.6], [-25, -8, 7, 10, 4.6], [-26, -32, 8, 7, 3.4], [27, 22, 7, 9, 3.4], [35, 2, 8, 12, 5.4], [31, -20, 9, 9, 9], [32, -42, 8, 7, 3.6]]) { s.box(WALL, u - w / 2, u + w / 2, v - d / 2, v + d / 2, 61, 61 + h); s.roof(ROOF, [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]], 61.03 + h); }
{ const r = ccw([[75.4, -596.2], [73.1, -629.6], [101.7, -632.1], [104.8, -598.9]].map(uv)), z = 16.4; office(r.find(() => true), r[1], z, { cornice: 0.3 }); r.forEach((a, i) => { if (i) office(a, r[(i + 1) % 4], z, { cornice: 0.3 }); }); s.roof(ROOF, r, z - 0.3); const [u, v] = uv([88.4, -609.6]); s.lathe("glass #4c5a63", u, v, [[8.6, z - 0.3], [8.6, z + 0.3], [7.4, z + 1.4], [4.6, z + 2.3], [0.05, z + 2.7]], 28); }

// ---- The front on Public Square: three great arches between Ionic columns, with a clock above ----
{
  const a = uv([117.5, -555.9]), b = uv([70.7, -551.9]), f = s.wall(TRIM, a, b, LOW, 20.4), L = f.long, c = L / 2, W = 9.6, mids = [c - W, c, c + W], side = [c - 2 * W + 0.4, c + 2 * W - 0.4];
  for (const m of mids) { f.window(m, 0.1, 7.7, 6.6, { arch: "round", parts: 20, deep: 1.7, glass: "glass #2f3a40", frame: BRASS, jamb: TRIM, bars: 1, rows: 0, bar: 0.16, hood: 0.35, hoodOf: TRIM, hoodWide: 0.75 }); for (let i = 1; i < 8; i++) f.block(DARK, m - 3.3 + i * 0.825 - 0.03, m - 3.3 + i * 0.825 + 0.03, 3.6, 7.7 + 3.1 * Math.sqrt(max(0, 1 - ((i - 4) / 4) ** 2)), -1.58, { back: -1.7 }); for (let z = 4.4; z < 10.6; z += 0.85) { const h = z < 7.7 ? 3.3 : Math.sqrt(max(0, 3.3 ** 2 - (z - 7.7) ** 2)); f.block(DARK, m - h, m + h, z - 0.03, z + 0.03, -1.58, { back: -1.7 }); }
    f.block(BRASS, m - 3.25, m + 3.25, 3.1, 3.7, -1.4, { back: -1.7 }); for (let i = 0; i < 4; i++) { const u = m - 2.45 + i * 1.63; f.block(BRASS, u - 0.72, u - 0.6, 0.1, 3.1, -1.45, { back: -1.7 }); f.block(BRASS, u + 0.6, u + 0.72, 0.1, 3.1, -1.45, { back: -1.7 }); f.panel("lamp #ffe0a8", u - 0.5, u + 0.5, 2.5, 3.0, -1.66); } f.block(TRIM, m - 0.4, m + 0.4, 10.9, 12.1, 0.6); }
  for (const u of side) { f.window(u, 0.1, 3.6, 2.6, { deep: 0.8, glass: "glass #2f3a40", frame: BRASS, jamb: TRIM, bars: 2, rows: 1, bar: 0.1 }); f.window(u, 6.4, 9.4, 2.6, { deep: 0.5, glass: GLASS, frame: FRAME, jamb: TRIM, bars: 2, rows: 1, bar: 0.1 }); }
  f.done();
  for (const u of [c - 1.5 * W, c - 0.5 * W, c + 0.5 * W, c + 1.5 * W]) { const p = f.p(u, 0, 0.55), w = 0.72; k.lathe(TRIM, p[0], p[1], [[w * 1.35, -0.6], [w * 1.35, 0.5], [w * 1.2, 0.62], [w * 1.08, 0.95], [w, 1.1], [w * 0.98, 5], [w * 0.86, 11.3], [w * 0.96, 11.4], [w * 1.05, 11.7]], 22); for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI; k.bar("stone #b3aa9b", [p[0] + w * 0.97 * cos(t), p[1] + w * 0.97 * sin(t), 1.3], [p[0] + w * 0.88 * cos(t), p[1] + w * 0.88 * sin(t), 11.1], 0.09); } for (const e of [-1, 1]) f.rosette(TRIM, u + e * 0.78, 11.75, 0.42, 1.5, 12); f.block(TRIM, u - 1.05, u + 1.05, 12.0, 12.35, 1.55); f.block(TRIM, u - 1.0, u + 1.0, 12.35, 15.1, 1.2); }
  f.course(TRIM, -0.2, L + 0.2, [[0, 12.3], [0.35, 12.4], [0.35, 13.2], [0.45, 13.3], [0.45, 14.3], [0.7, 14.5], [1.5, 14.75], [1.5, 15.1], [1.65, 15.3], [1.65, 15.5], [0.25, 15.7], [0.25, 19.3], [0.7, 19.6], [0.7, 20.0], [0.15, 20.2], [0.15, 20.4]]); s.brackets(TRIM, f, 14.35, 14.75, 1.3, 0.8, 0.34);
  // The clock.
  f.rosette(TRIM, c, 17.5, 1.45, 0.45, 24); { const n = 28, q = (r, i, o) => f.p(c + r * sin((i / n) * 2 * PI), 17.5 + r * cos((i / n) * 2 * PI), o); for (let i = 0; i < n; i++) k.tri("lamp #f6efdc", f.p(c, 17.5, 0.62), q(1.12, i + 1, 0.62), q(1.12, i, 0.62)); for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI; k.bar(DARK, f.p(c + 0.86 * sin(t), 17.5 + 0.86 * cos(t), 0.66), f.p(c + 1.04 * sin(t), 17.5 + 1.04 * cos(t), 0.66), 0.07); } k.bar(DARK, f.p(c, 17.5, 0.68), f.p(c + 0.5, 17.86, 0.68), 0.09); k.bar(DARK, f.p(c, 17.5, 0.7), f.p(c - 0.2, 18.4, 0.7), 0.07); }
  s.roof(ROOF, ccw([[70.7, -551.9], [69.9, -565], [77.3, -565.6], [91.9, -566.7], [106.4, -567.9], [116.5, -569.4], [117.5, -555.9]].map(uv)), 17.6); s.quad(TRIM, [...b, 17.5], [...a, 17.5], [...a, 20.4], [...b, 20.4]);
}

// ---- The shaft ----
const H = 14.8, SQ = [[-H, -H], [H, -H], [H, H], [-H, H]], TOP = 134.2, side4 = (h) => [[[-h, -h], [h, -h]], [[h, -h], [h, h]], [[h, h], [-h, h]], [[-h, h], [-h, -h]]];
for (const [a, b] of side4(H)) {
  const f = s.wall(WALL, a, b, LOW, TOP), L = f.long, mid = seq(5, (i) => L / 2 + (i - 2) * 2.95), ends = [2.2, L - 2.2], rows = seq(24, (i) => [21.2 + i * 3.72, 23.2 + i * 3.72]), cols = [...mid.map((u) => [u, 1.4]), ...ends.map((u) => [u, 1.4])];
  f.grid(WALL, 0, L, LOW, 111.2, cols, rows, {}); for (const u of [4.35, ...seq(4, (i) => L / 2 + (i - 1.5) * 2.95), L - 4.35]) f.block(TRIM, u - 0.36, u + 0.36, 24, 109.6, 0.16); f.course(TRIM, 0, L, [[0, 110.9], [0.22, 110.95], [0.3, 111.4], [0, 111.6]]); f.course(TRIM, 0, L, [[0, 64.6], [0.16, 64.65], [0.2, 65], [0, 65.1]]);
  f.grid(WALL, 0, L, 111.2, 116.4, cols, [[112.6, 114.7]], {});
  // The arcade: five deep arches on slender columns.
  const g = s.wall(WALL, a, b, 116.4, 128.2); for (const u of mid) g.window(u, 117.2, 124.7, 2.2, { arch: "round", parts: 12, deep: 1.1, glass: "glass #3a3f42", frame: FRAME, jamb: TRIM, bars: 2, rows: 3, bar: 0.09, hood: 0.16, hoodOf: TRIM, hoodWide: 0.24 }); for (const u of ends) for (const z of [117.4, 121.1, 124.8]) g.window(u, z, z + 2, 1.4, { deep: 0.28, glass: GLASS, frame: FRAME, jamb: WALL, bars: 1, rows: 1, bar: 0.07 }); g.done();
  for (const i of seq(6, (q) => q)) { const u = L / 2 + (i - 2.5) * 2.95, p = g.p(u, 0, 0.1); k.lathe(TRIM, p[0], p[1], [[0.36, 117.1], [0.36, 117.5], [0.26, 117.6], [0.24, 124.0], [0.4, 124.5], [0.42, 124.75]], 10); } g.block(TRIM, mid[0] - 1.7, mid[4] + 1.7, 116.7, 117.15, 0.3); g.block(TRIM, mid[0] - 1.7, mid[4] + 1.7, 127.0, 127.35, 0.2); for (let u = mid[0] - 1.5; u < mid[4] + 1.6; u += 0.74) g.block(TRIM, u - 0.26, u + 0.26, 126.35, 126.95, 0.12);
  f.grid(WALL, 0, L, 128.2, 131.4, cols, [[128.9, 130.8]], {}); f.panel(WALL, 0, L, 131.4, TOP); f.course(TRIM, -1, L + 1, [[0, 131.2], [0.2, 131.3], [0.25, 131.9], [1.2, 132.2], [1.2, 132.7], [1.4, 132.95], [1.4, 133.2], [0.6, 133.3], [0.6, TOP], [0, TOP]]); s.brackets(TRIM, f, 131.55, 132.2, 1.05, 0.92, 0.38); for (let u = -0.6; u < L + 0.8; u += 1.15) f.block(TRIM, u - 0.34, u + 0.34, 133.2, 134.7, 1.35, { back: 0.9, lean: 0.12 });
}
s.roof(ROOF, SQ.map(([u, v]) => [u * 0.98, v * 0.98]), 132.6);

// ---- The first step back, with cut corners and four turrets ----
const cut = (h, c) => [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]], ring = cut(11.6, 2.4);
ring.forEach((a, i) => { const b = ring[(i + 1) % 8], f = s.wall(UP, a, b, 132.6, 147), L = f.long, wide = L > 6; f.grid(UP, 0, L, 132.6, 147, wide ? seq(5, (q) => [L / 2 + (q - 2) * 2.95, 1.4]) : [[L / 2, 1.2]], [[137.6, 139.6], [141.4, 143.4]], {}); f.course(UP2, -0.3, L + 0.3, [[0, 144.4], [0.2, 144.5], [0.25, 144.8], [0.7, 145], [0.7, 145.4], [0.1, 145.5]]); balusters(f, 145.4, 146.9, L); });
s.roof(ROOF, ring, 145.3);
/** A row of balusters between posts. */
function balusters(f, z0, z1, L, m = UP2) { const n = max(1, round(L / 2.6)); for (let i = 0; i <= n; i++) { const u = (L * i) / n; f.block(m, u - 0.24, u + 0.24, z0, z1, 0.42, { back: 0.02 }); if (i < n) for (let j = 1; j < 5; j++) { const c = u + ((L / n) * j) / 5; f.block(m, c - 0.08, c + 0.08, z0, z1 - 0.2, 0.32, { back: 0.12 }); } } f.block(m, 0, L, z1 - 0.22, z1, 0.4, { back: 0.04 }); }
for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const u = i * 8.9, v = j * 8.9, r = 1.9; const o = gon(u, v, r, 8); o.forEach((a, q) => { const f = s.wall(UP, a, o[(q + 1) % 8], 145.3, 153.2); f.grid(UP, 0, f.long, 145.3, 153.2, q % 2 ? [] : [[f.long / 2, 0.7]], [[147.4, 149.0], [150.6, 152.2]], { rail: false }); }); s.lathe(UP2, u, v, [[r * 1.1, 153], [r * 1.24, 153.3], [r * 1.24, 153.6], [r * 0.98, 153.8], [r * 0.55, 155.9], [r * 0.22, 157.3], [0.18, 157.6], [0.36, 157.9], [0.4, 158.3], [0.2, 158.7], [0.26, 159.0], [0.02, 159.6]], 8); }

// ---- The round drums with their rings of columns ----
/** A round wall of `n` flat pieces. `draw(f, i)` puts the windows in. */
const drum = (r, z0, z1, n, draw, m = UP) => { const o = gon(0, 0, r, n); o.forEach((a, i) => { const f = s.wall(m, a, o[(i + 1) % n], z0, z1); draw(f, i); }); }, moldring = (r, line, n = 32) => s.lathe(UP2, 0, 0, line.map(([o, z]) => [r + o, z]), n);
drum(8.9, 145.3, 161.4, 24, (f) => f.grid(UP, 0, f.long, 145.3, 161.4, [[f.long / 2, 1.25]], [[147.6, 149.7], [151.5, 153.6], [155.4, 157.5], [158.7, 160.4]], {})); moldring(8.9, [[0, 160.9], [0.35, 161.1], [0.4, 161.5], [0.75, 161.7], [0.75, 162.1], [-1.9, 162.15]]);
drum(7.1, 162, 172, 24, (f, i) => f.grid(UP, 0, f.long, 162, 172, i % 3 ? [[f.long / 2, 1.2]] : [], [[163.2, 166.4], [167.6, 169.8]], {}));
const column = (u, v, w, z0, z1, m = UP2) => s.lathe(m, u, v, [[w * 1.35, z0], [w * 1.35, z0 + 0.25], [w * 1.05, z0 + 0.45], [w, z0 + 0.7], [w * 0.86, z1 - 0.8], [w * 1.2, z1 - 0.25], [w * 1.35, z1 - 0.2], [w * 1.35, z1]], 12);
for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * PI; if (i % 6 === 2 || i % 6 === 3) column(9.1 * cos(a), 9.1 * sin(a), 0.5, 162.1, 171.6); else column(8.55 * cos(a), 8.55 * sin(a), 0.44, 162.1, 171.6); }
moldring(8.5, [[-1.6, 171.5], [0.55, 171.55], [0.55, 172.6], [0.7, 172.7], [0.75, 173.2], [1.15, 173.45], [1.15, 173.85], [0.6, 174], [-3, 174.05]]); { const o = gon(0, 0, 9.0, 16); o.forEach((a, i) => { const f = s.wall(UP2, a, o[(i + 1) % 16], 173.9, 175.6); balusters(f, 173.95, 175.5, f.long); }); }
for (let q = 0; q < 4; q++) { const a = PI / 4 + (q * PI) / 2; s.lathe(UP2, 7.9 * cos(a), 7.9 * sin(a), [[0.75, 173.9], [0.75, 176.4], [0.5, 176.7], [0.62, 177.4], [0.3, 178.2], [0.05, 178.6]], 8); }
drum(5.75, 174, 182, 16, (f, i) => { f.panel(UP, 0, f.long, 174, 182); if (i % 2 === 0) { f.rosette(UP2, f.long / 2, 178.6, 0.86, 0.14, 14); const n = 14, q = (j) => f.p(f.long / 2 + 0.58 * cos((j / n) * 2 * PI), 178.6 + 0.58 * sin((j / n) * 2 * PI), 0.19); for (let j = 0; j < n; j++) k.tri(GLASS, f.p(f.long / 2, 178.6, 0.19), q(j), q(j + 1)); } }); moldring(5.75, [[0, 181.4], [0.25, 181.5], [0.3, 182], [0.5, 182.1], [0.5, 182.4], [-1.6, 182.45]]);
drum(4.3, 182.3, 191, 16, (f, i) => f.grid(UP, 0, f.long, 182.3, 191, i % 2 ? [[f.long / 2, 0.9]] : [], [[183.2, 189.6]], { rail: false, glass: "lamp #ffd9a0" })); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; column(5.45 * cos(a), 5.45 * sin(a), 0.33, 182.4, 190.6); }
moldring(5.45, [[-1.3, 190.5], [0.4, 190.55], [0.4, 191.3], [0.5, 191.4], [0.8, 191.7], [0.8, 192.1], [0.3, 192.2], [-1.8, 192.25]]); { const o = gon(0, 0, 5.75, 12); o.forEach((a, i) => { const f = s.wall(UP2, a, o[(i + 1) % 12], 192.1, 193.6); balusters(f, 192.15, 193.5, f.long); }); }

// ---- The stone cone, the golden lantern and the flagpole ----
s.lathe(CONE, 0, 0, [[4.35, 192.2], [4.35, 194.6], [4.6, 194.8], [4.6, 195.3], [4.15, 195.5], [3.95, 197.4], [3.1, 201.4], [2.2, 205.2], [2.05, 205.5], [2.3, 205.7], [2.3, 206.1], [1.7, 206.2]], 28); s.lathe("neon #ffb46a", 0, 0, [[4.4, 194.0], [4.42, 194.5]], 28);
for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, o = 3.95, u = o * cos(a), v = o * sin(a), d = 0.55, t = [-d * sin(a), d * cos(a)], w = s.wall(UP2, [u * 1.09 - t[0], v * 1.09 - t[1]], [u * 1.09 + t[0], v * 1.09 + t[1]], 195.5, 197.3); w.panel(UP2, 0, w.long, 195.5, 198.0); w.panel(DARK, 0.3, w.long - 0.3, 195.9, 197.4, 0.03); w.block(UP2, -0.12, w.long + 0.12, 197.9, 198.2, 0.16, { back: -1.2 }); for (const q of [-1, 1]) s.quad(UP2, ...(q > 0 ? [[u * 1.09 + t[0], v * 1.09 + t[1], 195.5], [u * 0.75 + t[0], v * 0.75 + t[1], 195.5], [u * 0.75 + t[0], v * 0.75 + t[1], 198], [u * 1.09 + t[0], v * 1.09 + t[1], 198]] : [[u * 0.75 - t[0], v * 0.75 - t[1], 195.5], [u * 1.09 - t[0], v * 1.09 - t[1], 195.5], [u * 1.09 - t[0], v * 1.09 - t[1], 198], [u * 0.75 - t[0], v * 0.75 - t[1], 198]])); }
s.lathe("lamp #ffd98a", 0, 0, [[1.05, 206.1], [1.05, 208.7]], 14); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; s.lathe(GOLD, 1.5 * cos(a), 1.5 * sin(a), [[0.2, 206.1], [0.15, 206.4], [0.14, 208.4], [0.22, 208.8]], 8); }
s.lathe(GOLD, 0, 0, [[1.75, 208.7], [1.9, 208.9], [1.9, 209.2], [1.5, 209.4], [1.1, 210.8], [0.6, 212.8], [0.3, 214.2], [0.42, 214.5], [0.5, 214.9], [0.36, 215.3], [0.12, 215.6]], 20); s.lathe("metal #d5d8d9", 0, 0, [[0.12, 215.4], [0.1, 225], [0.06, 234.6]], 8); s.lathe(GOLD, 0, 0, [[0.02, 234.5], [0.17, 234.7], [0.17, 234.9], [0.02, 235.1]], 10);
k.save(out);
