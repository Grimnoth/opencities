// The Zytglogge in Bern: the gate tower with its passage, the great dial on each side, the astronomical dial, the curved tile roof, the belfry and the copper spire.
// Outline and heights: OpenStreetMap, and swissSURFACE3D Raster (2023), Bundesamt für Landestopografie swisstopo. The rest follows photos on Wikimedia Commons, listed in places/ch/bern/SOURCES.md. The west wall is plain plaster, without its painting.
//   node site/scripts/art/bern-zytglogge.mjs OUT.glb
import { gon, kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { cos, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bern-zytglogge.mjs OUT.glb");
const k = kit(), H = 5.75, STONE = "ashlar #a3a391", PLAIN = "stone #aeae9c", PLASTER = "paint #ddd8c4", TRIM = "stone #96978a", TILE = "slate #7a5747", COPPER = "copper #7fa892", GOLD = "gold #e0b040", BLACK = "paint #1f2226", RED = "paint #8e2f28", GLASS = "glass #3a454c", NONE = "none";
const sq = (r, z) => [rect(0, 0, 2 * r, 2 * r), z], corners = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]];

// ---- The shaft, with the passage of the street through it ----
const walls = [0, 1, 2, 3].map((i) => { const c = corners(H), w = k.wall(STONE, c[i], c[(i + 1) % 4], -1.5, 11.6); return w; }), [south, east, north, west] = walls;
east.window(H, -1.5, 2.9, 4.5, { arch: "round", deep: 2 * H, glass: NONE, frame: NONE, jamb: PLAIN, bars: 1, parts: 16 }); west.window(H, -1.5, 2.9, 4.5, { arch: "round", deep: 0.02, glass: NONE, frame: NONE, jamb: PLAIN, bars: 1, parts: 16 });
for (const w of [south, north]) { for (const z of [4.4, 8]) w.window(w === south ? 8.4 : 3.4, z, z + 1.7, 0.95, { deep: 0.35, glass: GLASS, frame: PLASTER, bars: 2, rows: 2 }); } for (const w of walls) w.done();
for (const w of [east, west]) { // the arch stones and the band at its spring
  for (let i = 0; i < 15; i++) { const [a, b] = [i, i + 0.94].map((v) => (v / 15) * PI), p = (r, t) => w.p(H + r * cos(t), 2.9 + r * sin(t), 0.1), q = [p(2.25, a), p(2.85, a), p(2.85, b), p(2.25, b)]; k.quad(PLAIN, ...q); const o = (r, t) => w.p(H + r * cos(t), 2.9 + r * sin(t), 0); k.quad(PLAIN, q[1], o(2.85, a), o(2.85, b), q[2]); }
  for (const s of [-1, 1]) w.block(TRIM, H + s * 2.55 - 0.32, H + s * 2.55 + 0.32, 2.68, 2.9, 0.16);
}
for (const w of walls) { w.course(TRIM, 0, 2 * H, [[0, 11.2], [0.12, 11.35], [0.32, 11.5], [0.38, 11.7], [0.02, 11.95]]); for (const [a, b] of w === east || w === west ? [[0, H - 2.27], [H + 2.27, 2 * H]] : [[0, 2 * H]]) w.course(TRIM, a, b, [[0.02, -0.2], [0.16, -0.2], [0.16, 0.7], [0.02, 0.85]]); }

// ---- The upper stage: plaster between corners of blocks, the frieze and its brackets ----
const up = [0, 1, 2, 3].map((i) => { const c = corners(H - 0.12); return k.wall(PLASTER, c[i], c[(i + 1) % 4], 11.6, 25.4); }), U = H - 0.12;
for (const w of up) {
  if (w === up[1]) for (const u of [-1.5, 1.5]) w.window(U + u, 21.35, 22.05, 0.7, { deep: 0.3, glass: GLASS, frame: TRIM, bars: 1 }); if (w === up[0] || w === up[2]) for (const z of [13.6, 18]) w.window(U, z, z + 2, 1.1, { deep: 0.35, glass: GLASS, frame: TRIM, bars: 2, rows: 2 }); w.done();
  for (const s of [0, 1]) for (let i = 0; i < 11; i++) { const wide = i % 2 ? 1.05 : 1.5, z = 11.95 + i; w.block(PLAIN, s ? w.long - wide : 0, s ? w.long : wide, z + 0.03, z + 0.97, 0.14); }
  w.course(TRIM, 0, w.long, [[0, 22.8], [0.16, 22.95], [0.24, 23.2], [0.1, 23.3]]); for (let i = 0; i < 6; i++) { const u = 1.05 + i * ((w.long - 2.1) / 5); w.block("dull #4e4b44", u - 0.62, u + 0.62, 23.65, 24.45, 0.13); for (let j = 0; j < 5; j++) w.block(PLASTER, u - 0.56 + j * 0.25, u - 0.46 + j * 0.25, 23.65, 24.45, 0.17); }
  w.course(TRIM, 0, w.long, [[0.1, 24.65], [0.45, 24.95], [0.6, 25.3], [0.6, 25.5]]);
}

// ---- The dials ----
const disc = (w, m, u, z, r0, r1, o, n = 48) => { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => (v / n) * TAU), p = (r, t) => w.p(u + r * cos(t), z + r * sin(t), o); if (r0 > 0) k.quad(m, p(r0, a), p(r1, a), p(r1, b), p(r0, b)); else k.tri(m, p(0, 0), p(r1, a), p(r1, b)); } };
const rim = (w, m, u, z, r, o, th = 0.1) => { const n = 48; for (let i = 0; i < n; i++) { const p = (v) => w.p(u + r * cos((v / n) * TAU), z + r * sin((v / n) * TAU), o); k.bar(m, p(i), p(i + 1), th, th); } };
const ray = (w, m, u, z, a, r0, r1, o, th) => k.bar(m, w.p(u + r0 * cos(a), z + r0 * sin(a), o), w.p(u + r1 * cos(a), z + r1 * sin(a), o), th, 0.05);
const star = (w, u, z, r, o, n = 8) => { for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + PI / 2, q = i % 2 ? r * 0.6 : r, p = (d, e, h = 0) => w.p(u + d * cos(a) - e * sin(a), z + d * sin(a) + e * cos(a), o + h); k.tri(GOLD, p(0, -0.09 * r, 0.05), p(q, 0), p(0, 0.09 * r, 0.05)); } disc(w, GOLD, u, z, 0, r * 0.24, o + 0.06, 20); };
/** The great dial: black, a pale ring in the middle, golden numerals and two golden hands. */
function great(w, u, z, r, face = BLACK, middle = "paint #3a3d3f") {
  disc(w, face, u, z, 0, r, 0.1); rim(w, GOLD, u, z, r, 0.12, 0.13); rim(w, GOLD, u, z, r * 0.68, 0.12, 0.07); disc(w, middle, u, z, 0, r * 0.66, 0.115);
  // Numerals, as strokes that point to the middle: I, II, III, IIII, V and so on.
  const marks = [[-1, 1, 0], [0], [-0.5, 0.5], [-1, 0, 1], [-1.5, -0.5, 0.5, 1.5], ["v"], ["v", 1.3], ["v", 1.1, 1.9], ["v", 0.9, 1.6, 2.3], [-1.6, "x"], ["x"], ["x", 1.5]];
  for (let h = 1; h <= 12; h++) { const a = PI / 2 - (h / 12) * TAU, q = (e, d) => { const t = a - (e * 0.042 * 3) / r; return w.p(u + d * r * cos(t), z + d * r * sin(t), 0.15); }, line = (e0, e1) => k.bar(GOLD, q(e0, 0.74), q(e1, 0.94), 0.07 * (r / 3), 0.04); if (h === 12) { line(-1.7, -0.3); line(-0.3, -1.7); line(0.7, 0.7); line(1.6, 1.6); continue; } for (const m of marks[h]) if (m === "v") { line(-0.6, -1.3); line(-0.6, 0.1); } else if (m === "x") { line(-0.8, 0.6); line(0.6, -0.8); } else line(m, m); }
  for (let i = 0; i < 24; i++) ray(w, GOLD, u, z, (i / 24) * TAU + TAU / 48, r * 0.69, r * 0.72, 0.15, 0.05);
  const hand = (t, d, wide) => { const a = PI / 2 - t * TAU, p = (l, e) => w.p(u + l * cos(a) - e * sin(a), z + l * sin(a) + e * cos(a), 0.24), q = [p(-d * 0.3, 0), p(0, -wide), p(d * 0.72, -wide * 0.6), p(d * 0.8, -wide * 1.9), p(d, 0), p(d * 0.8, wide * 1.9), p(d * 0.72, wide * 0.6), p(0, wide)]; for (let i = 1; i + 1 < q.length; i++) k.tri(GOLD, q[0], q[i], q[i + 1]); }; hand(10.17 / 12, r * 0.62, 0.11); hand(10 / 60, r * 0.86, 0.09); star(w, u, z, r * 0.3, 0.26);
}
great(up[1], U, 17.3, 3.25); great(up[3], U, 17.3, 3.25, "paint #4a4d4e", "paint #b98f5c");
{ // garlands under the east dial, with a head between them
  const w = up[1]; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const p = (t) => w.p(U + s * (0.35 + 3 * t), 13.0 + 1.5 * (2 * t - 0.75) ** 2 + 0.35 * t, 0.2); k.bar(TRIM, p(i / 9), p((i + 1) / 9), 0.3, 0.26); } const [x, y] = w.p(U, 0, 0.12).slice(0, 2); k.lathe(TRIM, x, y, [[0.02, 12.45], [0.34, 12.6], [0.45, 12.95], [0.34, 13.35], [0.02, 13.5]], 12);
}
{ // the astronomical dial, and the bay beside it, drawn without its moving figures
  const w = east, u = H, z = 7.75, r = 1.95; w.block("paint #55596a", H - 2.7, H + 2.7, 5.35, 10.6, 0.06); w.block(TRIM, H - 2.85, H - 2.65, 5.25, 10.75, 0.14); w.block(TRIM, H + 2.65, H + 2.85, 5.25, 10.75, 0.14); w.block(TRIM, H - 2.85, H + 2.85, 10.6, 10.8, 0.2); disc(w, RED, u, z, 0, r, 0.1); rim(w, GOLD, u, z, r, 0.12, 0.09); rim(w, GOLD, u, z, r * 0.78, 0.12, 0.05);
  for (let i = 0; i < 24; i++) ray(w, GOLD, u, z, (i / 24) * TAU, r * 0.82, r * 0.94, 0.13, 0.05); disc(w, "paint #6f8fa6", u, z, 0, r * 0.72, 0.115); disc(w, BLACK, u + 0.1, z - 0.42, 0, r * 0.44, 0.125, 32); disc(w, "paint #d8d3c3", u - 0.06, z + 0.22, r * 0.36, r * 0.5, 0.14, 36); for (let i = 0; i < 12; i++) ray(w, GOLD, u - 0.06, z + 0.22, (i / 12) * TAU, r * 0.37, r * 0.49, 0.15, 0.03); ray(w, GOLD, u, z, 0.7, -r * 0.3, r * 0.9, 0.18, 0.06); star(w, u + r * 0.52, z + r * 0.44, 0.26, 0.19); star(w, u, z, 0.3, 0.19);
  const c = w.p(H + 3.55, 0, 0.35).slice(0, 2), g = (q) => gon(...c, q, 8); k.skin(TRIM, [[g(0.1), 5.7], [g(0.5), 6.4], [g(0.78), 6.7], [g(0.78), 6.95]]); k.skin("paint #5b4636", [[g(0.6), 6.95], [g(0.6), 9.1]]); for (const p of gon(...c, 0.72, 8)) k.box(GOLD, ...p, 0.09, 0.09, 6.95, 9.1); k.skin(TRIM, [[g(0.82), 9.1], [g(0.82), 9.3], [g(0.5), 9.75], [g(0.12), 10.5]]);
}
// The round stair on the southeast corner.
{ const g = (r) => gon(H + 0.35, -H + 0.35, r, 10); k.skin(STONE, [[g(1.6), -1.5], [g(1.6), 9.6]]); k.skin(TRIM, [[g(1.6), 9.5], [g(1.82), 9.75], [g(1.82), 9.95]]); k.skin("slate #56585a", [[g(1.95), 9.9], [g(1.1), 11.1], [g(0.4), 12.2], [g(0.02), 13.2]]); for (const z of [2.4, 5.2, 8]) k.box(GLASS, H + 0.35 + 1.53, -H + 0.35, 0.1, 0.3, z, z + 1.1); }

// ---- The roof: a wide bell of tiles, dormers, the belfry with the golden bell striker of the old clock, the copper spire ----
k.skin("paint #8d8474", [sq(6.0, 25.45), sq(7.1, 25.75), sq(7.1, 25.9)]); k.skin(TILE, [sq(7.12, 25.86), sq(5.9, 26.7), sq(4.7, 28.1), sq(3.6, 30.2), sq(2.7, 32.6), sq(1.75, 35.4)]);
for (let q = 0; q < 4; q++) { const a = (q * PI) / 2, c = cos(a), s = sin(a), f = (d, e) => [d * c - e * s, d * s + e * c], b = (m, d0, d1, e, z0, z1) => k.prism(m, [f(d0, -e), f(d1, -e), f(d1, e), f(d0, e)], z0, z1, { base: true }); b(PLASTER, 2.6, 5.1, 0.85, 27.6, 29.5); b(GLASS, 5.0, 5.13, 0.4, 28.1, 29.4); b(TRIM, 2.4, 5.25, 1, 29.5, 29.7); b(TRIM, 2.4, 5.2, 0.6, 29.7, 30.1); }
k.skin("paint #5d4a3a", [sq(1.75, 35.3), sq(1.75, 36.9)]); k.skin(TRIM, [sq(1.95, 36.85), sq(1.95, 37.05)], { base: true }); for (const [x, y] of corners(1.5)) k.box("paint #5d4a3a", x, y, 0.32, 0.32, 37, 39.7); k.skin("paint #5d4a3a", [sq(1.75, 39.6), sq(2.15, 39.9), sq(2.15, 40.1)], { base: true });
k.lathe("metal #6d6a55", 0, 0, [[0.95, 37.5], [0.8, 37.7], [0.6, 38.5], [0.45, 38.95], [0.02, 39.1]], 20); k.lathe(GOLD, 1.05, 0.2, [[0.16, 37.05], [0.24, 37.5], [0.2, 38], [0.27, 38.35], [0.12, 38.6], [0.15, 38.8], [0.02, 39]], 10); k.bar(GOLD, [1.05, 0.2, 38.4], [0.7, -0.45, 38.9], 0.09); k.bar(GOLD, [0.6, -0.6, 38.75], [0.8, -0.3, 39.05], 0.18);
k.skin(COPPER, [sq(2.25, 40.05), sq(1.5, 40.9), sq(1.05, 43), sq(0.55, 47.5), sq(0.05, 52.4)]); k.lathe(GOLD, 0, 0, [[0.02, 52.1], [0.2, 52.35], [0.2, 52.5], [0.03, 52.75], [0.03, 54.4], [0.01, 54.5]], 10); k.quad(GOLD, [0, 0.05, 53.5], [0.9, 0.05, 53.6], [0.8, 0.05, 54.1], [0, 0.05, 54.05]); k.quad(GOLD, [0, 0.05, 54.05], [0.8, 0.05, 54.1], [0.9, 0.05, 53.6], [0, 0.05, 53.5]);
k.s.sets.delete(NONE); k.save(out);
