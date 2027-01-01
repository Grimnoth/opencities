// Founders Hall at Haverford College (1832 to 1833), by the builder George Seneff, with its dining hall of 1905 behind.
// The college's own history gives the sizes of the main block and its two wings. Shapes and colors are from the open photos in SOURCES.md.
// `x` runs to the east and `y` to the north along the building, in meters around the middle of the map's outline. The long porch faces south.
//   node site/scripts/art/haverford-founders-hall.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(); if (!out) throw new Error("Say where to save it.");
const WALL = "stone #c8b48c", ROUGH = "stone #9a8c74", TRIM = "paint #efe9d8", WHITE = "paint #f4f1e8", SLATE = "slate #5a5e65", METAL = "metal #8d949a", GLASS = "glass #45525c", DARK = "stone #2a2d2e", BRICK = "brick #86503f", PORCH = "paint #d9c49a", STEP = "stone #a7a49b";
// Heights in meters from the laser scan and the photos: the eaves, the ridge of the main roof, the ridges of the wings, the porch's floor and roof, the lantern, and the dining hall behind.
const EAVE = 11.6, RIDGE = 14, WING = 14.3, FLOOR = 2.1, PORCHTOP = 5.9, LANTERN = 18, HALL = 9.2, HALLTOP = 12, LOW = -1.5, BASE = 1.95;
const A = (15.9 * Math.PI) / 180, P = ([x, y]) => [x * Math.cos(A) - y * Math.sin(A), x * Math.sin(A) + y * Math.cos(A)], V = (x, y, z) => [...P([x, y]), z];
const square = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], box = (m, x0, x1, y0, y1, z0, z1) => k.prism(m, square(x0, x1, y0, y1).map(P), z0, z1, { base: z0 > 0.05 });
const pane = (w, u, z0, z1, wide = 1.05) => w.window(u, z0, z1, wide, { deep: 0.2, glass: GLASS, frame: TRIM, bars: 3, rows: 3, bar: 0.06, sill: 0.1 });
/** A roof with two slopes along x or y, with eaves that stick out. */
const roof = (x0, x1, y0, y1, low, high, along, o = 0.35) => { const t = 0.16, X = [x0 - o, x1 + o], Y = [y0 - o, y1 + o], drop = low - 0.05; if (along === "x") { const m = (y0 + y1) / 2; k.quad(SLATE, V(X[0], Y[0], drop), V(X[1], Y[0], drop), V(X[1], m, high), V(X[0], m, high)); k.quad(SLATE, V(X[1], Y[1], drop), V(X[0], Y[1], drop), V(X[0], m, high), V(X[1], m, high)); for (const y of Y) k.bar(TRIM, V(X[0], y, drop - t), V(X[1], y, drop - t), 0.24, 0.3); } else { const m = (x0 + x1) / 2; k.quad(SLATE, V(X[1], Y[0], drop), V(X[1], Y[1], drop), V(m, Y[1], high), V(m, Y[0], high)); k.quad(SLATE, V(X[0], Y[1], drop), V(X[0], Y[0], drop), V(m, Y[0], high), V(m, Y[1], high)); for (const x of X) k.bar(TRIM, V(x, Y[0], drop - t), V(x, Y[1], drop - t), 0.24, 0.3); for (const y of Y) for (const x of X) k.bar(TRIM, V(x, y, drop - t), V(m, y, high - t), 0.2, 0.34); } };
/** Four walls, each with its own windows, and gables where asked. */
const block = (x0, x1, y0, y1, top, draw, gable = {}, cellar = false) => { const c = square(x0, x1, y0, y1); ["s", "e", "n", "w"].forEach((side, i) => { const a = P(c[i]), b = P(c[(i + 1) % 4]), high = gable[side], w = k.wall(WALL, a, b, BASE, top, high ? { top: (u) => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); return high - (Math.abs(u - long / 2) / (long / 2)) * (high - top); } } : {}); draw(w, side); w.done(); const g = k.wall(ROUGH, a, b, LOW, BASE); if (cellar) for (const f of side === "s" || side === "n" ? [0.26, 0.74] : [0.12, 0.63, 0.88]) g.window(g.long * f, 0.35, 1.3, 1.05, { deep: 0.2, glass: GLASS, frame: TRIM, bars: 3, rows: 1, bar: 0.06 }); g.block(ROUGH, 0, g.long, BASE - 0.12, BASE, 0.07); g.done(); }); };

// The main block: nine bays on three floors, over a basement of bare stone.
const X0 = -19.6, X1 = 13.45, S = -17.25, N = -8.2, bay = (X1 - X0) / 9;
block(X0, X1, S, N, EAVE, (w, side) => { if (side === "e" || side === "w") return; for (let i = 0; i < 9; i++) { const u = bay * (i + 0.5), hid = side === "n" && u > 9.4 && u < 24.3; if (hid) continue; pane(w, u, 6.6, 8.3); pane(w, u, 9.5, 10.9); if (side === "n") pane(w, u, 3, 4.8); else if (i === 4) { w.window(u, FLOOR, 4.3, 1.3, { arch: "flat", deep: 0.2, glass: DARK, frame: WHITE, bars: 1 }); for (const q of [-1, 1]) w.window(u + q * 1.05, FLOOR + 0.7, 4.3, 0.42, { deep: 0.12, glass: GLASS, frame: WHITE, bars: 1, rows: 4, bar: 0.05 }); w.block(WHITE, u - 1.4, u + 1.4, 4.4, 4.75, 0.08); } else if (i === 0 || i === 8) w.window(u, FLOOR, 4.3, 1, { deep: 0.2, glass: DARK, frame: TRIM, bars: 1 }); else { pane(w, u, 2.95, 4.6); for (const q of [-1, 1]) w.block(TRIM, u + q * 0.85 - 0.25, u + q * 0.85 + 0.25, 2.9, 4.65, 0.06); } } });
roof(X0, X1, S, N, EAVE, RIDGE, "x", 0.3);

// The two wings, each with a low gable to the front and the back and a brick chimney.
for (const [x0, x1, y0, y1, outer] of [[13.45, 22.4, -20.8, -4.5, "e"], [-29.7, -19.6, -21.05, -4.75, "w"]]) {
  block(x0, x1, y0, y1, EAVE, (w, side) => { const us = side === "s" || side === "n" ? [0.26, 0.74] : side === outer ? [0.12, 0.37, 0.63, 0.88] : []; for (const f of us) { const u = w.long * f; pane(w, u, 9.6, 11); pane(w, u, 6.5, 8.4); if (side === outer && f === 0.37) w.window(u, FLOOR, 4.5, 1.1, { deep: 0.2, glass: DARK, frame: WHITE, bars: 1 }); else pane(w, u, 2.9, 4.9); } if (side === outer) { const u = w.long * 0.37; w.block(WHITE, u - 1.5, u + 1.5, 5, 5.35, 1.5); w.block(STEP, u - 1.3, u + 1.3, LOW, FLOOR, 1.4); for (const q of [-1, 1]) { const a = w.p(u + q * 1.3, FLOOR, 1.35), b = w.p(u + q * 1.3, 5, 1.35); k.bar(WHITE, a, b, 0.18, 0.18); } for (let i = 0; i < 9; i++) w.block(STEP, u + 1.3 + i * 0.28, u + 1.58 + i * 0.28, LOW, FLOOR - (i + 1) * 0.21, 1.4); } }, { s: WING, n: WING }, true);
  roof(x0, x1, y0, y1, EAVE, WING, "y", 0.4);
  // A flat molding closes the gable below, as on a temple.
  for (const y of [y0, y1]) { const d = y === y0 ? -1 : 1; box(TRIM, x0 - 0.3, x1 + 0.3, Math.min(y, y + d * 0.35), Math.max(y, y + d * 0.35), EAVE - 0.25, EAVE + 0.02); }
  const m = (x0 + x1) / 2; for (const y of [y0 + 1.1, y1 - 1.1]) { box(BRICK, m - 0.9, m + 0.9, y - 0.45, y + 0.45, WING - 1.2, WING + 1.5); box(BRICK, m - 1, m + 1, y - 0.55, y + 0.55, WING + 1.5, WING + 1.75); }
}

// The long porch between the wings, on brick piers, with a metal roof and a railing.
const F = -20.9, px0 = X0 + 0.05, px1 = X1 - 0.05, mid = (px0 + px1) / 2;
box(PORCH, px0, px1, F, S, FLOOR - 0.3, FLOOR); k.quad(METAL, V(px0, F - 0.4, PORCHTOP - 0.55), V(px1, F - 0.4, PORCHTOP - 0.55), V(px1, S, PORCHTOP), V(px0, S, PORCHTOP)); box(WHITE, px0, px1, F - 0.3, F + 0.1, PORCHTOP - 0.95, PORCHTOP - 0.58); k.quad(WHITE, V(px0, S, PORCHTOP - 0.7), V(px1, S, PORCHTOP - 0.7), V(px1, F - 0.3, PORCHTOP - 0.7), V(px0, F - 0.3, PORCHTOP - 0.7));
const step = (px1 - px0) / 10, posts = Array.from({ length: 11 }, (_, i) => px0 + 0.12 + i * ((px1 - px0 - 0.24) / 10)).map((x, i) => (i === 5 ? null : x)).filter((x) => x !== null), gate = [posts[4], posts[5]];
for (const x of posts) { box(WHITE, x - 0.1, x + 0.1, F - 0.02, F + 0.18, FLOOR, PORCHTOP - 0.9); box(BRICK, x - 0.28, x + 0.28, F, F + 0.5, LOW, FLOOR - 0.3); }
for (let i = 0; i + 1 < posts.length; i++) { const [a, b] = [posts[i], posts[i + 1]]; if (a === gate[0]) continue; for (const z of [0.18, 0.95]) k.bar(WHITE, V(a, F + 0.08, FLOOR + z), V(b, F + 0.08, FLOOR + z), 0.07, 0.08); const n = Math.round((b - a) / 0.3); for (let j = 1; j < n; j++) { const x = a + ((b - a) * j) / n; k.bar(WHITE, V(x, F + 0.08, FLOOR + 0.18), V(x, F + 0.08, FLOOR + 0.95), 0.05, 0.05); } }
for (let i = 0; i < 11; i++) box(STEP, mid - 2.2, mid + 2.2, F - (i + 1) * 0.3, F - i * 0.3, LOW, FLOOR - (i + 1) * 0.19);

// The eight-sided lantern in the middle of the roof.
{ const cy = (S + N) / 2, r = 1.55, ring = (q) => Array.from({ length: 8 }, (_, i) => P([mid + (q / Math.cos(Math.PI / 8)) * Math.cos(((i + 0.5) * Math.PI) / 4), cy + (q / Math.cos(Math.PI / 8)) * Math.sin(((i + 0.5) * Math.PI) / 4)])), c = ring(r), z0 = RIDGE - 0.9, top = LANTERN - 0.9;
  for (let i = 0; i < 8; i++) { const w = k.wall(WHITE, c[i], c[(i + 1) % 8], z0, top); w.window(w.long / 2, z0 + 1.9, top - 0.45, 0.72, { deep: 0.12, glass: GLASS, frame: WHITE, bars: 3, rows: 4, bar: 0.05 }); w.done(); }
  k.molding(WHITE, c, [[0, z0 + 1.45], [0.12, z0 + 1.5], [0.12, z0 + 1.65], [0, z0 + 1.7]]); k.molding(WHITE, c, [[0, top - 0.3], [0.1, top - 0.25], [0.3, top - 0.05], [0.32, top + 0.08], [0, top + 0.12]]); k.skin(METAL, [[ring(r + 0.3), top + 0.08], [ring(r * 0.55), top + 0.55], [ring(0.04), LANTERN]]); k.bar(DARK, V(mid, cy, LANTERN - 0.1), V(mid, cy, LANTERN + 1.7), 0.06, 0.06); }

// The dining hall behind, with tall windows, and its lower parts.
const hall = (x0, x1, y0, y1, top, high, along, tall) => { const g = along === "y" ? { n: high } : { w: high, e: high }; block(x0, x1, y0, y1, top, (w, side) => { if (side === "s") return; const n = Math.max(1, Math.round(w.long / (tall ? 3.4 : 2.8))); for (let i = 0; i < n; i++) { const u = (w.long * (i + 0.5)) / n; if (tall) w.window(u, 2.6, top - 1.7, 1.4, { arch: "round", deep: 0.2, glass: GLASS, frame: TRIM, bars: 3, rows: 4, bar: 0.06, sill: 0.1 }); else for (const z of [2.6, 5.9]) pane(w, u, z, z + 1.7); } }, g); roof(x0, x1, y0, y1, top, high, along, 0.3); };
hall(-10.85, 4.1, N, 11.3, HALL, HALLTOP, "y", true); hall(-15.1, 8, 11.3, 27.2, 8.3, 11.4, "y", false); hall(-20.4, -15.1, 11.3, 18.6, 8.3, 9.9, "x", false);
k.save(out);
