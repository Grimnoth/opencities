// The campus of Brigham Young University–Hawaii: the McKay building with its foyer, courtyards and stage tower, the circle of flags, and the library, halls, gym and homes around it.
// Every roof is measured in the public 2020 laser scan: where it stands, how it turns, its eaves and its ridge. The front of the McKay building follows an openly licensed photo on Wikimedia Commons. Walks come from OpenStreetMap.
// Typical, not recorded: windows and doors, and the colors of the flags, which show no real one. The mosaic at the entrance is a plain panel.
// Buildings from December 1990 on, and those without a known year, are plain: walls and a roof at their measured height.
//   node site/scripts/art/laie-campus.mjs OUT.glb
import { readFileSync } from "node:fs";
import { strokes } from "./deco-letters.mjs";
import { BROWN, DARK, DARKROOF, parts, SHINGLE, WOOD } from "./laie-parts.mjs";
import { gon, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

export const CAMPUS = ["us/laie", [21.6413, -157.9256]];
const [out] = process.argv.slice(2), { abs, atan2, cos, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/laie-campus.mjs OUT.glb");
const map = JSON.parse(readFileSync(new URL("./laie-campus.json", import.meta.url), "utf8")), k = grounds(...CAMPUS), p = parts(k), F = p.frame;
const CREAM = "paint #dccfae", TRIM = "paint #efe8d6", TAN = "paint #c9b48e", BLOCK = "paint #e2d8bf", GLASS = "glass #45545c", FLAT = "dull #cfccc3", WALK = "stone #cfc7b8", LAWN = "dull #608c3e", GROUT = "paint #b7a884", big = { course: 1.05, piece: 3.3, ragged: 0.02, lift: 0.06 }, PLAIN = { course: 99, piece: 999, ragged: 0, lift: 0, cap: false };
const T = -7.6, xy = (f, list) => list.map(([u, v]) => f(u, v).slice(0, 2)), box4 = (l, w) => [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]];
/** Windows in rows on every side of an outline. `up` lists each row's sill and head. */
const rows = (ring, z, up, o = {}) => ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; for (const [low, high] of up) p.panes(a, b, z + low, z + high, { every: 3.4, wide: 2.3, simple: true, glass: GLASS, frame: TRIM, ...o }); });
/** A building with straight walls and a sloping roof. */
const house = (x, y, L, W, turn, eave, ridge, { hip = 2.5, m = BROWN, wall = CREAM, up = [[0.9, 2.6]], inset = 1, over = 0.3, plain = false, ...o } = {}) => { const f = F(x, y, turn), r = xy(f, box4(L - 2 * inset, W - 2 * inset)); k.prism(wall, r, f.z - 0.8, f.z + eave + 0.1); if (!plain) rows(r, f.z, up, o); p.roof(f, L, W, eave, ridge, { m: plain ? [m[0]] : m, ...(plain ? PLAIN : big), hip, over, ends: over, gable: wall }); return f; };
/** The same between two spots of its ridge. */
const wing = (a, b, W, eave, ridge, o = {}) => house((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, hypot(b[0] - a[0], b[1] - a[1]), W, (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, eave, ridge, { hip: 0, ...o });
/** Four wings around a courtyard, under one roof that runs all the way round. */
const court = (x, y, L, W, turn, deep, eave, ridge, floors, { m = BROWN, wall = CREAM, green = true, plain = false } = {}) => {
  const f = F(x, y, turn), z = f.z, outer = box4(L, W), mid = box4(L - deep, W - deep), inner = box4(L - 2 * deep, W - 2 * deep), at = (r, h) => r.map(([u, v]) => f(u, v, h)); const [A, M, B] = [at(outer, eave - 0.2), at(mid, ridge), at(inner, eave - 0.2)];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.sheet(plain ? [m[0]] : m, A[i], A[j], M[j], M[i], { ...(plain ? PLAIN : big), under: DARK }); p.sheet(plain ? [m[0]] : m, B[j], B[i], M[i], M[j], { ...(plain ? PLAIN : big), under: DARK }); if (!plain) k.bar(m[1], M[i], M[j], 0.45, 0.25); }
  const o = xy(f, box4(L - 2, W - 2)), n = xy(f, box4(L - 2 * deep + 2, W - 2 * deep + 2)); k.skin(wall, [[o, z - 0.8], [o, z + eave]], { cap: false }); k.skin(wall, [[[...n].reverse(), z - 0.8], [[...n].reverse(), z + eave]], { cap: false }); const up = Array.from({ length: floors }, (_, i) => [0.8 + (i * (eave - 0.3)) / floors, 0.8 + (i * (eave - 0.3)) / floors + 1.5]); if (!plain) { rows(o, z, up); rows([...n].reverse(), z, up, { every: 4.5 }); }
  if (!plain) for (let i = 1; i < floors; i++) for (const r of [o]) r.forEach((a, j) => { const b = r[(j + 1) % 4]; k.bar(TRIM, [...a, z + (i * (eave - 0.3)) / floors + 0.1], [...b, z + (i * (eave - 0.3)) / floors + 0.1], 0.25); }); if (green) { k.area(LAWN, xy(f, box4(L - 2 * deep, W - 2 * deep)), 0.05, { cell: 10 }); for (let i = 0; i < 9; i++) k.bush(...f((roll(i + x) - 0.5) * (L - 2 * deep - 3), (roll(i * 3 + y) - 0.5) * (W - 2 * deep - 3)).slice(0, 2), 0.8, 1, "paint #4d7a35", { sides: 7, rings: 3 }); }
};
const hall = (f, L, W, high, { m = CREAM, roof = FLAT, up = [[0.8, 2.8]], edge = 0.5, eaves = 0.8 } = {}) => { const r = xy(f, box4(L, W)), c = k.inset(r, -eaves); k.prism(m, r, f.z - 0.8, f.z + high - edge); rows(r, f.z, up, { bars: 2 }); k.skin("dull #7d6a55", [[c, f.z + high - edge], [c, f.z + high]], { base: true, cap: false }); k.area(roof, c, 0, { level: () => f.z + high, cell: 10 }); };

// ---- Lawns and walks ----

k.area(LAWN, gon(33, 97, 32.5, 44), 0.06, { cell: 5 }); for (const q of map.paths) k.walk(q, 2.4, { m: WALK, h: 0.09, joint: "stone #b7ae9d", every: 2.4 });

// ---- The McKay building ----

const LOW = { eave: 4.3, ridge: 6.3 }, L = (a, b, W = 10.6, o) => wing(a, b, W, LOW.eave, LOW.ridge, { up: [[1, 3.1]], every: 2.9, wide: 2.1, inset: 1.4, ...o });
L([-47, 33.6], [11, 26.2]); L([35, 23], [95.5, 15]); L([-48.5, 40.5], [-57.5, -29], 10.4); L([95.2, 19], [86, -49], 10.4); L([-52, 4.6], [9, -3.2]); L([30.5, -5.6], [91.5, -13.4]); L([-55, -18.4], [5.5, -26.2]); L([28.5, -29], [88.5, -36.6]); L([-14.6, 50.4], [-17, 31], 9.6); L([64.4, 40.4], [62, 20], 11.4);
for (const [x, y, l, w] of [[-17, 18, 44, 11], [-18, -11, 42, 9], [62, 5, 46, 12], [57, -21, 46, 11]]) { const f = F(x, y, T); k.area(LAWN, xy(f, box4(l, w)), 0.05, { cell: 10 }); k.walk([f(-l / 2, 0), f(l / 2, 0)].map((q) => q.slice(0, 2)), 1.8, { m: WALK, h: 0.09, every: 2 }); for (let i = 0; i < 16; i++) { const q = f((roll(i * 3 + x) - 0.5) * l, (i % 2 ? 1 : -1) * (1.8 + roll(i + y) * (w / 2 - 2.4))); i % 3 ? p.leaves(q[0], q[1], { high: 1.3, m: ["paint #4c7a35", "paint #7a2f3c", "paint #7f9c3a"][i % 3] }) : k.bush(q[0], q[1], 0.9, 1.1, "paint #4a7434"); } }
// The auditorium, and the tower over its stage.
wing([21.6, 13.4], [17.3, -21.6], 21, 8.4, 12.3, { up: [], wall: TAN, m: SHINGLE }); { const f = F(17, -28, T), r = xy(f, box4(22.4, 11)); k.prism("paint #dcc799", r, f.z - 0.8, f.z + 16.6); k.skin(DARKROOF[1], [[k.inset(r, -1.1), f.z + 16.4], [k.inset(r, -1.1), f.z + 16.9], [k.inset(r, 0.4), f.z + 17.5]], { base: true }); const c = xy(f, box4(15, 6)); k.prism("dull #5a4437", c, f.z + 17.3, f.z + 19.8); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) f.box("dull #7d5f49", -7 + i * 0.93, s * 3.04, 0.35, 0.1, 17.5, 19.6); k.skin(DARKROOF[1], [[k.inset(c, -1), f.z + 19.7], [k.inset(c, -1), f.z + 20.1], [k.inset(c, 0.5), f.z + 20.5]], { base: true }); for (const u of [-6.5, 6.5]) f.bar("metal #b9bcbe", [u, 0, 20.4], [u, 0, 26], 0.07); }
house(24, -42.4, 37, 16.6, T, 7.8, 10.6, { hip: 6, wall: TAN, up: [[1, 3], [4.6, 6.2]] }); house(58, -51, 29, 13, T, 6.6, 8.9, { hip: 1, up: [[1, 3.4]] }); house(92, -56.6, 20, 16, T, 6.8, 8.9, { hip: 1, up: [[1, 3.2]] }); house(-26.5, -37, 18, 15.5, T, 4, 7.5, { hip: 0 }); house(-59.5, -36.6, 18.4, 15.6, T, 7, 10, { hip: 7 });
// The foyer: a wide gable with a pointed cupola, stone pillars, a white lintel and a plain panel behind them.
{ const f = F(22.8, 27, T), W = 26; k.prism(CREAM, xy(f, box4(W, 13)), f.z - 0.8, f.z + 6.4); p.roof(f, W + 1, 18.5, 6.5, 9.6, { m: SHINGLE, ...big, hip: 3.5, over: 0.8 }); f.box(TRIM, 0, 9.8, W + 0.4, 3.2, 6, 6.5);
  // The cupola.
  const c = [[1.75, 8.6], [1.6, 9.9], [2.3, 10], [1.6, 11.4], [1.1, 13.2], [0.85, 14.8], [1.15, 15], [0.5, 15.9], [0.12, 16.8]]; for (let i = 0; i + 1 < c.length; i++) k.skin(i % 2 ? DARKROOF[0] : DARKROOF[2], [c[i], c[i + 1]].map(([r, h]) => [gon(...f(0.4, 0).slice(0, 2), r, 8, T + 22.5), f.z + h]), { cap: false }); f.lathe("gold #cda349", 0.4, 0, [[0.06, 16.7], [0.05, 17.6], [0.17, 17.75], [0.02, 18.2]], 8);
  const y0 = 6.55, y1 = 11.2; k.flat("stone #c6b89c", xy(f, box4(W + 2, 9)).map(([a, b]) => [a + 8.4 * sin((-T * PI) / 180), b + 8.4 * cos((T * PI) / 180)]), f.z + 0.12);
  for (const s of [-1, 1]) { for (let r = 0; r < 12; r++) for (const [du, dv, w, d] of [[0, 0, 1.7, 1.7]]) f.box(p.pick(["stone #b49a74", "stone #a68c67", "stone #c0a884"], roll(r * 3 + s)), s * 6 + du, y1 - 0.4 + dv, w + 0.08 * roll(r + s), d + 0.08 * roll(r * 2), r * 0.52, r * 0.52 + 0.54);
    // Screens of pierced blocks beside the pillars.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 11; j++) { const u = s * (7.4 + i * 0.62), z = 0.3 + j * 0.52; f.box(BLOCK, u, y1 - 0.5, 0.62, 0.22, z, z + 0.09); f.box(BLOCK, u - 0.28, y1 - 0.5, 0.09, 0.22, z, z + 0.52); f.bar(BLOCK, [u - 0.24, y1 - 0.5, z + 0.08], [u + 0.28, y1 - 0.5, z + 0.5], 0.1, 0.07); if ((i + j) % 2) f.bar(BLOCK, [u - 0.24, y1 - 0.5, z + 0.5], [u + 0.28, y1 - 0.5, z + 0.08], 0.1, 0.07); } f.box(TRIM, s * 9.95, y1 - 0.5, 5.8, 0.4, 5.95, 6.3); f.box("glass #37454c", s * 9.9, y0 + 0.12, 5.6, 0.1, 0.4, 5.6); }
  f.box(TRIM, 0, y1 - 0.3, 14.4, 2.1, 5.9, 7); strokes(k, "metal #6b4e2c", "BRIGHAM YOUNG UNIVERSITY - HAWAII", 0.42, (u, z) => f(-u, y1 + 0.78, 6.24 + z), { gap: 0.24, thick: 0.16, deep: 0.04 });
  // A plain panel in a frame, where the building has a mosaic.
  const mw = 9.6, mh = 4.6; f.quad("paint #9fb0ac", [mw / 2, y0 + 0.1, 1], [-mw / 2, y0 + 0.1, 1], [-mw / 2, y0 + 0.1, 1 + mh], [mw / 2, y0 + 0.1, 1 + mh]); f.box("paint #6f8076", 0, y0 + 0.02, mw + 0.5, 0.1, 0.8, 5.8);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = f(s * (2 + i * 1.35), 13.6 + 0.8 * roll(i)); p.leaves(q[0], q[1], { high: 1.2 + 0.4 * roll(i), m: ["paint #a8323a", "paint #4c7a35", "paint #c0453c"][i % 3], n: 9 }); } }

// ---- The circle of flags ----

{ const c = [33, 97], N = 62, cloth = ["paint #b9342e", "paint #2f5f9a", "paint #3a7d4c", "paint #d9a52d", "paint #ece7da", "paint #3f8a86", "paint #7a3f86", "paint #d9702d"]; k.leafy(gon(...c, 31, 48), { wide: 0.7, high: 0.45, m: "paint #7f9a3a", closed: true });
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU + 0.05; if (abs(((a - PI / 2 + 3 * PI) % TAU) - PI) < 0.32) continue; const x = c[0] + 36.4 * cos(a), y = c[1] + 37.5 * sin(a), g = k.ground(x, y), m = cloth[Math.floor(roll(i * 5.7) * 8)], w = 0.25 * sin(i); k.post("paint #eceae2", x, y, [[0.1, -0.2], [0.07, 0.3], [0.04, 6.6]], 6); k.post("gold #cda349", x, y, [[0.02, 6.6], [0.09, 6.68], [0.01, 6.78]], 6); for (let j = 0; j < 4; j++) { const q = (t, h) => [x - 1.7 * t, y - 0.35 * t + 0.13 * sin(t * 7 + i), g + h - 0.16 * t + w * t * 0.2]; for (const [lo, hi, e] of [[5.3, 6.5, m]]) { k.quad(e, q(j / 4, lo), q((j + 1) / 4, lo), q((j + 1) / 4, hi), q(j / 4, hi)); k.quad(e, q((j + 1) / 4, lo), q(j / 4, lo), q(j / 4, hi), q((j + 1) / 4, hi)); } } }
  for (const [x, y] of [[18, 68.5], [39.5, 66]]) k.flowers(gon(x, y, 3.6, 18), { colors: ["paint #c8323c", "paint #e8c13e", "paint #f3efe6"], step: 0.55, band: 0.8 }); k.flowers(gon(...c, 5, 26), { colors: ["paint #e8c13e", "paint #c8323c", "paint #f3efe6", "paint #d9702d"], step: 0.6, band: 1.1 });
  // The sign on the roundabout, among red flowers.
  const s = [41.5, 164.5], f = F(...s, 172); k.disc(LAWN, ...s, 0, 15.5, 0.1, 40); k.leafy(gon(...s, 12.4, 32), { wide: 0.8, high: 0.5, m: "paint #8fa03c", closed: true }); k.flowers(gon(...s, 5.6, 26), { colors: ["paint #b8323c", "paint #d9483f", "paint #e8c13e"], step: 0.6, band: 1.4 }); for (const e of [0, 180]) { const g = f.at(0, 0, e); g.box("stone #e9e4d6", 0, -5.9, 8.4, 0.5, -0.2, 1.7); g.box("stone #cfc6b2", 0, -5.9, 8.8, 0.7, 1.7, 1.85); strokes(k, "paint #8a1f35", "BYU HAWAII", 0.72, (u, z) => g(u, -6.17, 0.55 + z), { gap: 0.28, thick: 0.17 }); } }

// ---- The library and the classrooms beside it ----

{ const f = F(-97.5, 81, T); k.prism(CREAM, xy(f, box4(58, 43)), f.z - 0.8, f.z + 5); rows(xy(f, box4(58, 43)), f.z, [[0.7, 3.8]], { every: 3.1, wide: 2.4 }); for (const [l, w, a, b, h] of [[62, 47, 5, 9, 11], [46, 31, 8.6, 11.6, 8], [33, 16, 11.3, 14.6, 5]]) p.roof(f, l, w, a, b, { m: SHINGLE, ...big, hip: h, over: 0.3, cap: b > 14 }); wing([-99, 66], [-101.6, 41], 21, 5, 9.2, { m: SHINGLE, up: [[0.7, 3.8]] }); }
house(-121, 37, 22, 16.6, T, 5.4, 9, { hip: 3, plain: true }); wing([-120.6, 30], [-124.6, 0], 13, 5, 8, { hip: 1, plain: true }); house(-91, 26.5, 36, 18.5, T, 3.8, 6.2, { hip: 6, plain: true }); house(-86, -29, 20, 19, T, 6.6, 10.2, { hip: 9, plain: true }); hall(F(-86.4, -12, T), 8.4, 8.6, 8.2, { up: [] }); for (const x of [-170.7, -157.6, -144.4]) house(x, x < -160 ? 66 : 64, 19, 8, 82.4, 3.2, 4.2, { hip: 0, wall: "paint #d8d2c2", inset: 0.3, plain: true });
court(-108.8, -88.3, 92, 31.6, T, 14, 6.4, 9, 2); court(99, -119, 51, 33, T, 13.4, 6.4, 9.2, 2); house(-39.6, -92, 24, 12, 82.6, 4, 6, { plain: true }); house(2, -93, 38, 11, T, 3.9, 5.6, { plain: true }); house(-19, -110.5, 27, 8.6, T, 3.9, 5.7, { plain: true }); house(16.5, -114.6, 27, 9.6, T, 3.9, 6, { plain: true }); house(52.6, -106, 22, 11, 83, 4, 6, { plain: true });

// ---- Aloha Center, ballroom and dining hall ----

{ const f = F(155.4, 57, T); hall(f, 60, 72, 5.1, { up: [[0.5, 3.6]], eaves: 1.6 }); k.skin("dull #8b7862", [[k.inset(xy(f, box4(60, 72)), -1.6), f.z + 5.1], [k.inset(xy(f, box4(60, 72)), 1.2), f.z + 5.7], [k.inset(xy(f, box4(60, 72)), 2), f.z + 5.7], [k.inset(xy(f, box4(60, 72)), 2), f.z + 5.15]], { cap: false }); const g = f.at(-2, -1); g.box(CREAM, 0, 0, 52, 11, 5, 6.1); g.box(FLAT, 0, 0, 53, 12, 6.1, 6.35); hall(F(211.4, 48.2, T), 31, 32, 8, { up: [], eaves: 0.2 }); for (let i = 0; i < 12; i++) F((roll(i) - 0.5) * 46 + 155, 57 + (roll(i * 3) - 0.5) * 56, T).box("metal #b4b6b4", 0, 0, 1.8, 1.4, 5.1, 6.1); }
house(141, 12, 40, 10.6, T, 3.6, 5.2, { up: [] }); house(155, -4, 71, 10.6, T, 3.7, 5.6, { up: [[0.8, 2.6]] }); house(147.5, -3, 15, 11, T, 5.2, 7.7, { hip: 4, up: [] });
// The dining hall, which is new.
{ house(146.6, -26.4, 68, 23, T, 9.2, 13.9, { hip: 8, m: SHINGLE, wall: TAN, plain: true }); const f = F(151, -42.6, T); hall(f, 76, 8, 5.5, { up: [], eaves: 0.2 }); hall(F(133.6, -49, T), 40, 15, 5.4, { up: [], eaves: 0.2 }); for (let i = 0; i < 13; i++) { const g = F(108 + i * 3.7, -62.8 - i * 0.55, 82.4); g.box("stone #bdb3a1", 0, 0, 11, 0.6, -0.3, 0.45); } }

// ---- Cannon Activities Center: one great pyramid ----

{ const f = F(290.3, -11.7, -8.4), r = xy(f, box4(77, 75)), z = f.z; k.prism(TAN, r, z - 0.8, z + 9.6); rows(r, z, [[0.6, 3.4]], { every: 5.6, wide: 4.2, bars: 3 }); r.forEach((a, i) => { const b = r[(i + 1) % 4], n = 15; for (let j = 0; j <= n; j++) k.box("paint #b8a47e", a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, 0.9, 0.9, z - 0.5, z + 9.6, -8.4); }); const at = (l, w, h) => box4(l, w).map(([u, v]) => f(u, v, h)), [A, B] = [at(81.5, 79.5, 9.4), at(0.5, 0.5, 19.6)]; for (let i = 0; i < 4; i++) p.sheet(BROWN, A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], { ...big, course: 1.6, piece: 4.5, under: DARK }); k.skin("dull #6b5a4a", [[k.inset(r, -2.3), z + 9.2], [k.inset(r, -2.3), z + 9.7]], { cap: false }); const g = f.at(-39.5, 6, 90); g.box(TRIM, 0, 3, 16, 7, 3.9, 4.3); for (const u of [-7, -2.4, 2.4, 7]) g.box("stone #b49a74", u, 6, 0.9, 0.9, -0.3, 3.9); }

// ---- Administration, gym and pool, science, art and the chapel ----

wing([252, 100], [274.6, 62.4], 17.5, 7, 13.4, { up: [[0.9, 2.8], [4.2, 6]], m: SHINGLE }); wing([279.4, 116.4], [302, 78.8], 17.5, 7, 13.4, { up: [[0.9, 2.8], [4.2, 6]], m: SHINGLE }); wing([268, 81], [290, 97], 13, 7, 10.4, { up: [[0.9, 2.8]], m: SHINGLE }); wing([270, 107], [282, 114], 9, 7, 9, { up: [], m: SHINGLE }); wing([285, 71.6], [296, 78], 9, 7, 9, { up: [], m: SHINGLE });
{ wing([232, -118.4], [262, -95.4], 35, 8.4, 13.6, { up: [[5, 7.4]], wall: TAN, m: BROWN }); wing([205.6, -91], [231, -124.6], 14.5, 4.2, 6.8, { hip: 2 }); wing([244.4, -57.4], [281, -103.6], 14.5, 4.2, 6.8, { hip: 2 }); wing([214, -132], [226, -116], 21, 5.2, 8.8, { up: [[0.9, 3]] }); wing([265, -101], [277, -86], 21, 5.2, 8.8, { up: [[0.9, 3]] }); const f = F(234.4, -79.4, 38); k.area("stone #d8d2c5", xy(f, box4(40, 26)), 0.08, { cell: 10 }); k.area("metal #6fd3d8", xy(f, box4(25, 15.6)), 0.14, { cell: 10 }); k.curb([...xy(f, box4(25.6, 16.2)), xy(f, box4(25.6, 16.2))[0]], { m: TRIM, h: 0.26, thick: 0.6 }); for (let i = 1; i < 6; i++) f.box("paint #2f5f9a", 0, -7.8 + i * 2.6, 24, 0.14, 0.16, 0.19); p.posts(f.at(-2, 15.6), 30, 4, 2.7, { every: 5 }); f.box(BROWN[0], -2, 15.6, 31.5, 5.2, 2.7, 2.95); }
house(-205.5, -16.4, 48, 30, -50.6, 16.6, 19.8, { hip: 9, wall: TAN, plain: true }); house(-185, -43, 27, 22, -50.6, 16.6, 19.8, { hip: 8, wall: TAN, plain: true });
court(-225, 105.6, 41, 43, T, 13, 8, 10.6, 2, { plain: true }); house(-229.6, 71.6, 41.6, 18, T, 9, 13.8, { hip: 1, wall: TAN, plain: true });
{ const t = 41; house(-186, 181, 86, 18.6, t, 5, 9.5, { hip: 0, m: SHINGLE, plain: true }); for (const u of [-26, 24]) { const [x, y] = F(-186, 181, t)(u, 0); house(x, y, 46, 14, t + 90, 4.6, 7.6, { hip: 0, m: SHINGLE, plain: true }); } }

// ---- Homes for students ----

for (const [x, y, l, w] of [[-110.6, -147.8, 77, 38], [-117.4, -224, 77, 40], [97.6, -177.6, 77.6, 38], [88.4, -251.6, 78.6, 40.6]]) court(x, y, l, w, T, 12, 10.4, 13.2, 3, { plain: true }); for (const [x, y, l, w] of [[-176.6, -145, 31, 43], [-187, -211, 33.6, 53], [-51.4, -220.6, 30.6, 41], [31.4, -231.6, 30.6, 41]]) court(x, y, l, w, T, 11, 11.4, 14.6, 3, { plain: true }); { const f = F(-10, -197, 10); p.posts(f, 9, 9, 3); p.roof(f, 10, 10, 3, 5.8, { hip: 4.4, m: [BROWN[0]], ...PLAIN }); }

// ---- Roofs of solar panels over the parking ----

for (const [x, y, l, w, t, lo, hi] of [[209.8, 132.5, 38, 16, -29.3, 4, 5.2], [171.3, 148.8, 35, 16, T + 0.3, 4, 5.2], [177, 172.6, 42, 16, T + 0.3, 4.2, 5.4], [220.7, 155.7, 45, 16, -32.2, 4.1, 5.4], [237.7, 173, 49, 16, -32.4, 4.1, 5.3], [209.8, 260.8, 83, 16, T + 0.3, 3.7, 5], [208, 237.5, 91, 16, T + 0.3, 3.8, 5.2], [183.7, 194, 50, 16, T + 0.3, 4.1, 5.3], [211.6, 212.8, 94, 16, T + 0.3, 4.1, 5.4], [39.8, -170.3, 47, 25, 81.7, 7.1, 9], [-44, -158.8, 46.6, 28, 82.7, 7, 9.1]]) { const f = F(x, y, t), n = Math.round(l / 8), s = l > 40 && w > 20 ? -1 : 1, h = (v) => (lo + hi) / 2 + ((hi - lo) * v * s) / w; f.quad("dull #a9acae", [-l / 2, w / 2, h(w / 2) - 0.2], [l / 2, w / 2, h(w / 2) - 0.2], [l / 2, -w / 2, h(-w / 2) - 0.2], [-l / 2, -w / 2, h(-w / 2) - 0.2]); f.quad("metal #1f2c44", [-l / 2, -w / 2, h(-w / 2)], [l / 2, -w / 2, h(-w / 2)], [l / 2, w / 2, h(w / 2)], [-l / 2, w / 2, h(w / 2)]); for (let i = 0; i <= n * 4; i++) { const u = -l / 2 + (l * i) / (n * 4); f.quad("metal #8d97a5", [u - 0.04, -w / 2, h(-w / 2) + 0.03], [u + 0.04, -w / 2, h(-w / 2) + 0.03], [u + 0.04, w / 2, h(w / 2) + 0.03], [u - 0.04, w / 2, h(w / 2) + 0.03]); } for (let i = 0; i < 9; i++) { const v = -w / 2 + (w * i) / 8; f.quad("metal #8d97a5", [-l / 2, v - 0.04, h(v) + 0.03], [l / 2, v - 0.04, h(v) + 0.03], [l / 2, v + 0.04, h(v) + 0.03], [-l / 2, v + 0.04, h(v) + 0.03]); } for (let i = 0; i <= n; i++) f.box("metal #c9ccce", -l / 2 + 1 + ((l - 2) * i) / n, 0, 0.4, 0.4, -0.3, (lo + hi) / 2 - 0.2); f.box("paint #e6e3da", 0, 0, l, 0.14, 0.02, 0.05); }

// ---- Lamps ----

for (const q of map.paths) for (const [x, y, t] of k.spots(q, 26, 9)) k.lamp(x + 1.8 * cos(((t + 90) * PI) / 180), y + 1.8 * sin(((t + 90) * PI) / 180), { tall: 4.2, iron: "metal #1f4a3c" });
void WOOD; void GROUT; void max; void min; k.save(out);
