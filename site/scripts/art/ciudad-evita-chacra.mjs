// The Chacra de los Tapiales, an old farmhouse beside the Mercado Central: low ranges of ocher plaster around a paved court, a two-storey range with a wooden balcony, a gallery of pointed arches and the battlemented lookout tower.
// The ranges follow OpenStreetMap's outline and the aerial photo of 2013 by the Instituto Geográfico Nacional. The tower, its battlements, the brick terraces on timber beams and the gallery with pointed arches are described by the national register of monuments:
// https://www.argentina.gob.ar/capital-humano/cultura/monumentos/chacra-de-los-tapiales (CC BY 4.0). The court, the balcony, the columns and the colors follow "Chacra de los tapiales 2" and "Chacra de los tapiales por dentro" by Sebaf18 on Wikimedia Commons (CC BY-SA 4.0).
// All heights, the spot of the tower and the north front are estimated.
//   node site/scripts/art/ciudad-evita-chacra.mjs OUT.glb
import { kit, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, floor, hypot, sin, max } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/ciudad-evita-chacra.mjs OUT.glb");
const k = kit(), OCHER = "paint #c98a5e", OCHER2 = "paint #c08055", WHITE = "paint #ebe6db", ROSE = "paint #d9b7a8", RED = "paint #9c4f41", BRICK = "brick #b5765a", ZINC = "metal #b9beb9", WOOD = "paint #5a3d2c", BEAM = "paint #7b5c44", GREEN = "paint #3f5647", IRON = "metal #2f3234", GLASS = "glass #3a464a", LOW = -1.5;
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A tall window behind an iron grille, or a pair of green doors, in a wall. */
const grille = (w, u, z0, z1, wide) => { w.window(u, z0, z1, wide, { deep: 0.32, glass: GLASS, frame: GREEN, bars: 2, rows: 2, bar: 0.07 }); for (let x = -wide / 2 + 0.12; x < wide / 2; x += 0.16) k.bar(IRON, w.p(u + x, z0, 0.05), w.p(u + x, z1, 0.05), 0.022); for (const t of [0.12, 0.5, 0.88]) k.bar(IRON, w.p(u - wide / 2, z0 + (z1 - z0) * t, 0.05), w.p(u + wide / 2, z0 + (z1 - z0) * t, 0.05), 0.03); w.block(WHITE, u - wide / 2 - 0.16, u + wide / 2 + 0.16, z1 + 0.04, z1 + 0.2, 0.06); };
const door = (w, u, z1, wide, z0 = 0.15) => { w.window(u, z0, z1, wide, { deep: 0.3, glass: GREEN, frame: "paint #34483b", bars: 2, rows: 3, bar: 0.08 }); };
/** A low range: plastered walls with a red foot, beam ends under a cornice, and a brick terrace behind a parapet. `sides` says what each wall has: south, east, north, west. */
function range(x0, y0, x1, y1, high, sides, { wall = OCHER, roof = BRICK, merlons = false } = {}) {
  const r = R(x0, y0, x1, y1);
  r.forEach((a, i) => {
    const b = r[(i + 1) % 4], w = k.wall(wall, a, b, LOW, high), kind = sides[i]; if (kind === null) { w.done(); return; }
    const n = max(1, Math.round(w.long / 3.6)), step = w.long / n; for (let j = 0; j < n; j++) { const u = (j + 0.5) * step; if (kind === "doors" ? j % 2 === 0 : j % 4 === 2) door(w, u, 2.65, 1.15); else grille(w, u, 1.0, 2.7, 1.05); } w.done();
    w.block(RED, 0, w.long, LOW, 0.55, 0.05); w.course(WHITE, 0, w.long, [[0, high - 0.72], [0.12, high - 0.66], [0.12, high - 0.52], [0.02, high - 0.48]]); w.course(wall, 0, w.long, [[0, high - 0.12], [0.1, high - 0.08], [0.1, high], [-0.3, high]]);
    for (let u = 0.6; u < w.long - 0.3; u += 0.95) k.bar(BEAM, w.p(u, high - 0.95, -0.2), w.p(u, high - 0.95, 0.42), 0.17, 0.17);
    if (merlons) teeth(w, high);
  });
  const e = 0.3; k.flat(roof, R(x0 + e, y0 + e, x1 - e, y1 - e), high - 0.38); r.forEach((a, i) => { const b = r[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; k.quad(wall, [b[0] + n[0] * e, b[1] + n[1] * e, high - 0.4], [a[0] + n[0] * e, a[1] + n[1] * e, high - 0.4], [a[0] + n[0] * e, a[1] + n[1] * e, high], [b[0] + n[0] * e, b[1] + n[1] * e, high]); });
  if (roof === BRICK) for (let x = x0 + 1; x < x1 - 0.5; x += 1.4) k.quad("brick #a56a50", [x, y0 + e, high - 0.365], [x + 0.06, y0 + e, high - 0.365], [x + 0.06, y1 - e, high - 0.365], [x, y1 - e, high - 0.365]);
}
/** Battlements: square merlons with small caps. */
const teeth = (w, z, high = 0.75, wide = 0.6, gap = 0.55) => w.crenels(WHITE, z, high, { wide, gap, out: 0.04, deep: 0.36, cap: WHITE });

// ---- The ranges around the court ----
range(-15.4, -20.6, -7.4, 8.6, 4.5, ["windows", "doors", "windows", "windows"]); range(19.4, -23, 27.4, 6.4, 4.5, ["windows", "windows", "windows", "doors"]);
range(-8.6, 7.4, 27.4, 13.2, 5, ["doors", "windows", "doors", "windows"], { merlons: true });
// ---- The two-storey range, with a white gallery below and a wooden balcony over it ----
{
  const [x0, x1, y0, y1] = [-0.4, 19.4, 0.4, 7.4], F = 3.75, T = 7.1;
  { const w = k.wall(WHITE, [x0, y0], [x1, y0], LOW, F); for (const [j, u] of [1.6, 4.6, 7.6, 10.6, 13.6, 16.6, 18.7].entries()) if (j % 3 === 1) door(w, u, 2.75, 1.2); else if (u < 18) grille(w, u, 0.75, 2.75, 1.25); w.done(); }
  { const w = k.wall(OCHER2, [x0, y0], [x1, y0], F, T); for (const u of [2, 5.6, 9.2, 12.8, 16.4]) { w.window(u, F + 0.15, F + 2.35, 1.2, { arch: "round", rise: 0.35, deep: 0.28, glass: GREEN, frame: "paint #34483b", bars: 2, rows: 3, bar: 0.08 }); w.block(IRON, u + 1.5, u + 1.62, F + 1.75, F + 2.2, 0.16); w.block("lamp #ffdf9e", u + 1.46, u + 1.66, F + 1.55, F + 1.8, 0.24, { back: 0.06 }); } w.done(); }
  for (const [a, b] of [[[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) { const w = k.wall(OCHER, a, b, LOW, T); if (w.long > 9) for (let u = 2; u < w.long; u += 3.6) w.window(u, F + 0.9, F + 2.3, 0.95, { deep: 0.25, glass: GLASS, frame: GREEN, bars: 2, rows: 1 }); w.done(); }
  // The gallery: thick round columns on a low wall with an iron fence, under the balcony's floor of palm beams.
  const G = -2.6; k.prism(RED, R(x0, G - 1.3, x1, y0), LOW, 0.14); k.prism(WHITE, R(x0, G - 0.18, x1, G + 0.18), LOW, 1.05); k.prism(WHITE, R(x0, G - 0.3, x1, G + 0.3), F - 0.75, F - 0.12, { base: true }); k.prism(WHITE, R(x0 - 0.05, G - 0.55, x1 + 0.05, y0), F - 0.12, F + 0.12, { base: true });
  k.molding(WHITE, R(x0, G - 0.5, x1, y0), [[0, F - 0.45], [0.14, F - 0.36], [0.14, F - 0.2], [0.28, F - 0.1], [0.28, F + 0.06], [0.1, F + 0.12]]);
  for (let i = 0; i <= 6; i++) { const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / 6; k.lathe(WHITE, x, G, [[0.34, 0.9], [0.34, 1.2], [0.27, 1.28], [0.25, F - 1], [0.33, F - 0.9], [0.33, F - 0.7]], 16); if (i < 6) { const long = (x1 - x0 - 0.6) / 6; for (let u = 0.45; u < long - 0.3; u += 0.17) { k.bar(IRON, [x + u, G, 1.05], [x + u, G, 2.05], 0.035); k.bar(IRON, [x + u, G, 2.05], [x + u, G, 2.17], 0.018); } for (const z of [1.2, 1.88]) k.bar(IRON, [x + 0.25, G, z], [x + long - 0.25, G, z], 0.045); } }
  for (let x = x0 + 0.4; x < x1; x += 0.85) k.bar(BEAM, [x, y0, F - 0.55], [x, G - 0.95, F - 0.55], 0.16, 0.18);
  // The balcony's turned rail, its slim posts and the eaves over it.
  for (let x = x0 + 0.1; x < x1; x += 0.16) k.lathe(WOOD, x, G - 0.4, [[0.028, F + 0.12], [0.045, F + 0.34], [0.024, F + 0.5], [0.045, F + 0.72], [0.026, F + 0.95]], 6, { cap: false }); for (const z of [F + 0.2, F + 1]) k.bar(WOOD, [x0, G - 0.4, z], [x1, G - 0.4, z], 0.08, 0.07); for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [F + 0.2, F + 1]) k.bar(WOOD, [x, G - 0.4, z], [x, y0, z], 0.07);
  for (let i = 0; i <= 6; i++) { const x = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / 6; k.bar(WOOD, [x, G - 0.4, F + 0.1], [x, G - 0.4, T - 0.35], 0.11); for (const s of [-1, 1]) if ((i || s > 0) && (i < 6 || s < 0)) k.bar(WOOD, [x, G - 0.4, T - 0.95], [x + s * 0.55, G - 0.4, T - 0.4], 0.06); } k.bar(WOOD, [x0, G - 0.4, T - 0.35], [x1, G - 0.4, T - 0.35], 0.12, 0.14); for (let x = x0 + 0.2; x < x1; x += 0.62) k.bar(BEAM, [x, y0, T + 0.12], [x, G - 0.95, T - 0.36], 0.08, 0.12);
  const Q = (x, y, z) => [x, y, z], M = 3.4, H = T + 1.35, [a0, a1] = [x0 - 0.3, x1 + 0.3]; k.quad(ZINC, Q(a0, G - 1, T - 0.25), Q(a1, G - 1, T - 0.25), Q(a1, M, H), Q(a0, M, H)); k.quad(BEAM, Q(a0, M, H - 0.07), Q(a1, M, H - 0.07), Q(a1, G - 1, T - 0.32), Q(a0, G - 1, T - 0.32)); k.quad(ZINC, Q(a1, y1 + 0.35, T - 0.05), Q(a0, y1 + 0.35, T - 0.05), Q(a0, M, H), Q(a1, M, H)); for (const [x, f] of [[x0, 1], [x1, 0]]) { const t = [[x, y0, T], [x, y1, T], [x, M, H - 0.1]]; k.tri(OCHER, ...(f ? [t[1], t[0], t[2]] : t)); } for (let x = a0; x <= a1; x += 0.8) { k.bar("metal #a5aaa5", Q(x, G - 1, T - 0.23), Q(x, M, H + 0.02), 0.04); k.bar("metal #a5aaa5", Q(x, y1 + 0.35, T - 0.03), Q(x, M, H + 0.02), 0.04); }
}
// ---- The lookout tower, in three steps with battlements ----
{
  const sq = (h) => R(-4.4 - h, 4.4 - h, -4.4 + h, 4.4 + h); let low = LOW; for (const [h, top] of [[2.7, 5.4], [2.45, 9], [2.3, 11.6]]) { const r = sq(h); r.forEach((a, i) => { const w = k.wall(low < 0 ? OCHER : WHITE, a, r[(i + 1) % 4], low, top); if (low > 0) w.window(w.long / 2, low + 0.8, low + (top > 11 ? 1.5 : 2.1), 0.85, { arch: "pointed", deep: 0.3, glass: GLASS, frame: GREEN, bars: 2, rows: 1, bar: 0.06, hood: 0.07, hoodOf: WHITE }); else if (i === 0) door(w, w.long / 2, 2.5, 1.1); w.done(); w.course(WHITE, 0, w.long, [[0, top - 0.35], [0.16, top - 0.25], [0.16, top - 0.05], [0, top]]); if (top > 11) teeth(w, top, 0.8, 0.62, 0.48); }); k.flat(BRICK, sq(h - 0.05), top - (top > 11 ? 0.15 : 0.01)); low = top - 0.02; }
}
// ---- The gallery of pointed arches along the north front ----
{
  const [x0, x1, y] = [-6.2, 24.2, 16.4], n = 6, H = 4.7, w = k.wall(WHITE, [x1, y], [x0, y], LOW, H), step = w.long / n, half = 1.72, spring = 2.35, arc = (c, j) => { const t = j / 10, s = t < 0.5 ? -1 : 1, q = t < 0.5 ? t * 2 : 2 - t * 2, a = (q * PI) / 3; return [c + s * half * (1 - 2 * (1 - cos(a))), spring + 2 * half * sin(a) * 0.72]; };
  k.prism(RED, R(x0 - 0.2, 13.2, x1 + 0.2, y + 0.5), LOW, 0.14); const p = w.p;
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * step, [l, r] = [i * step, (i + 1) * step], T = 0.34; for (const [a, b] of [[l, c - half], [c + half, r]]) { for (const [o, f] of [[0, 1], [-T, 0]]) { const q = [p(a, 0.14, o), p(b, 0.14, o), p(b, H, o), p(a, H, o)]; k.quad(WHITE, ...(f ? q : q.reverse())); } } for (let j = 0; j < 10; j++) { const [a, b] = [arc(c, j), arc(c, j + 1)]; k.quad(WHITE, p(...a, 0), p(...b, 0), p(b[0], H, 0), p(a[0], H, 0)); k.quad(WHITE, p(b[0], b[1], -T), p(a[0], a[1], -T), p(a[0], H, -T), p(b[0], H, -T)); k.quad(ROSE, p(...a, -T), p(...b, -T), p(...b, 0), p(...a, 0)); k.bar(ROSE, p(a[0], a[1] + 0.09, 0.03), p(b[0], b[1] + 0.09, 0.03), 0.12, 0.08); } for (const s of [-1, 1]) { const u = c + s * half, q = [p(u, 0.14, -T), p(u, 0.14, 0), p(u, spring, 0), p(u, spring, -T)]; k.quad(ROSE, ...(s < 0 ? q.reverse() : q)); w.block(ROSE, u - (s > 0 ? 0.02 : 0.24), u + (s > 0 ? 0.24 : 0.02), spring - 0.16, spring + 0.02, 0.07); } }
  w.block(RED, 0, w.long, LOW, 0.5, 0.03); w.course(WHITE, 0, w.long, [[0, H - 0.4], [0.15, H - 0.3], [0.15, H - 0.08], [0, H]]); teeth(w, H, 0.65, 0.55, 0.6); k.flat(BRICK, R(x0, 13.1, x1, y - 0.05), H - 0.12); for (const [x, s] of [[x0, -1], [x1, 1]]) { const e = k.wall(WHITE, ...(s > 0 ? [[x, 13.2], [x, y]] : [[x, y], [x, 13.2]]), LOW, H); e.window(1.6, 0.14, 2.6, 1.7, { arch: "pointed", deep: 0.34, glass: "dull #8d8375", frame: WHITE, bars: 1 }); e.done(); teeth(e, H, 0.65, 0.55, 0.6); }
}
// ---- The court: old stone slabs with red joints and the rose columns of the east gallery ----
{
  const [x0, x1, y0, y1] = [-7.3, 19.3, -20, -3.9]; k.prism(RED, R(x0, y0, x1, y1), LOW, 0.05); let i = 0; for (let y = y0; y < y1 - 0.3; y += 1.35) for (let x = x0 + (floor((y - y0) / 1.35) % 2) * 0.9; x < x1 - 0.4; x += 1.8, i++) { const m = ["stone #8f9184", "stone #868b78", "stone #9a998c", "stone #7f8770"][floor(roll(i * 2.7) * 4)]; k.quad(m, [x + 0.05, y + 0.05, 0.075], [Math.min(x1, x + 1.75), y + 0.05, 0.075], [Math.min(x1, x + 1.75), Math.min(y1, y + 1.3), 0.075], [x + 0.05, Math.min(y1, y + 1.3), 0.075]); }
  const X = 16.9; k.prism(RED, R(X - 0.4, y0, x1, y1), LOW, 0.2); for (let y = y0 + 0.5; y < y1; y += 2.95) k.lathe(ROSE, X, y, [[0.2, 0.2], [0.2, 0.75], [0.15, 0.8], [0.13, 3.25], [0.2, 3.35], [0.2, 3.5]], 14); for (let y = y0 + 0.5; y < y1; y += 2.95) k.lathe(RED, X, y, [[0.205, 0.2], [0.205, 0.74]], 14, { cap: false }); k.bar(BEAM, [X, y0, 3.58], [X, y1, 3.58], 0.18, 0.2); for (let y = y0 + 0.2; y < y1; y += 0.7) k.bar(BEAM, [X - 0.5, y, 3.62], [x1 + 0.2, y, 3.95], 0.1, 0.12); const q = [[X - 0.7, y0, 3.7], [x1 + 0.1, y0, 4.1], [x1 + 0.1, y1, 4.1], [X - 0.7, y1, 3.7]]; k.quad(BRICK, ...q); k.quad(BEAM, ...q.map(([x, y, z]) => [x, y, z - 0.06]).reverse());
}
k.save(out);
