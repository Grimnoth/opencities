// The Taylorsville-Bennion Heritage Center: a farmhouse on the National Register of Historic Places, with crossed gables, a bay with cut corners and a porch with a balcony on it, the low rooms behind it, and the museum's hall with its double-sloped roof.
// Plans, eaves, ridges, the bay, the porch, the balcony and all three chimneys are measured in the public domain USGS 3DEP laser scan of 2023 (tile 12TVL2101). Lawns, walks and the red roofs follow the public domain USDA NAIP aerial photo of 2024.
// Typical, not recorded: windows, doors, porch posts, shingles in the gables, trim, the flowers and the colors of the walls.
//   node site/scripts/art/taylorsville-heritage.mjs OUT.glb
import { inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { hypot, max, min } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/taylorsville-heritage.mjs OUT.glb");
export const AT = [40.6645, -111.9333];
const G = grounds("us/taylorsville", AT), k = G, base = G.ground(12, -3) + 0.08, z = (v) => v + base, LOW = z(-2), WALL = "paint #ece7da", TRIM = "paint #fbfaf5", SHINGLE = "paint #d9cfb9", ROOF = "slate #8c5148", RIDGE = "paint #74423b", BRICK = "brick #9c5a45", STONE = "ashlar #a59a88", GLASS = "glass #46555f", DOOR = "paint #5d3a2a", BARN = "paint #c3b39a", TIN = "slate #7b6a5d", DECK = "paint #b9b4a8";
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A tall sash window with its frame, a sill and a small ledge over it. */
const sash = (w, u, a, b, wide = 0.95) => { w.window(u, z(a), z(b), wide, { deep: 0.14, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 1, rows: 1, bar: 0.07 }); w.block(TRIM, u - wide / 2 - 0.13, u - wide / 2, z(a), z(b), 0.05); w.block(TRIM, u + wide / 2, u + wide / 2 + 0.13, z(a), z(b), 0.05); w.block(TRIM, u - wide / 2 - 0.2, u + wide / 2 + 0.2, z(b), z(b + 0.2), 0.09); w.block(TRIM, u - wide / 2 - 0.18, u + wide / 2 + 0.18, z(a - 0.1), z(a), 0.1); };
const door = (w, u, high = 2.25, wide = 1) => { w.window(u, z(0.35), z(high + 0.3), wide, { deep: 0.16, glass: DOOR, frame: TRIM, jamb: TRIM, bars: 1, rows: 0, bar: 0.08 }); w.block("glass #5b6a72", u - wide * 0.3, u + wide * 0.3, z(1.5), z(high), -0.12, { back: -0.2 }); w.block(TRIM, u - wide / 2 - 0.2, u + wide / 2 + 0.2, z(high + 0.3), z(high + 0.52), 0.09); };
/** A straight wall with a foundation of stone, corner boards and a band under the eaves. */
function side(a, b, top, f, { m = WALL, gable, corners = true, line = true } = {}) {
  const w = k.wall(m, a, b, LOW, z(top)); f?.(w, w.long / 2); w.done(); w.block(STONE, 0, w.long, LOW, z(0.42), 0.06); if (corners) for (const u of [[0, 0.16], [w.long - 0.16, w.long]]) w.block(TRIM, ...u, z(0.42), z(top), 0.05); if (line) w.block(TRIM, 0, w.long, z(top - 0.26), z(top), 0.06);
  // The triangle under the roof, with rows of shingles and a small window.
  if (gable) { const c = w.long / 2, p = w.p; k.tri(SHINGLE, p(0, z(top)), p(w.long, z(top)), p(c, z(gable))); for (let h = top + 0.3; h < gable - 0.4; h += 0.3) { const r = c * (1 - (h - top) / (gable - top)); w.block("paint #c3b89f", c - r, c + r, z(h), z(h + 0.03), 0.03); } w.block(TRIM, c - 0.52, c + 0.52, z(top + 0.55), z(top + 1.75), 0.05); w.block(GLASS, c - 0.38, c + 0.38, z(top + 0.68), z(top + 1.62), 0.06); w.block(TRIM, c - 0.03, c + 0.03, z(top + 0.68), z(top + 1.62), 0.075); }
  return w;
}
/** One slope of a roof, with a thick edge. Corners go counterclockwise as seen from above. */
function slope(ring, { m = ROOF, thick = 0.16 } = {}) { const top = ring.map(([x, y, h]) => [x, y, z(h)]), low = ring.map(([x, y, h]) => [x, y, z(h - thick)]); for (let i = 1; i + 1 < ring.length; i++) { k.tri(m, top[0], top[i], top[i + 1]); k.tri(TRIM, low[0], low[i + 1], low[i]); } ring.forEach((_, i) => { const j = (i + 1) % ring.length; k.quad(TRIM, low[i], low[j], top[j], top[i]); }); }
const ridge = (a, b) => k.bar(RIDGE, [a[0], a[1], z(a[2] + 0.05)], [b[0], b[1], z(b[2] + 0.05)], 0.22, 0.12);

// ---- The house ----

const [W, E] = [6.4, 17.6], [S1, N1] = [-7.2, -0.9], NE = 4.3, EAVE = 4.75, HIGH = 6.35;
// The northern part: one and a half stories under a wide gable.
side([W, NE], [W, N1], EAVE, (w) => sash(w, w.long / 2, 1.1, 3.1)); side([E, N1], [E, NE], EAVE, (w) => sash(w, w.long / 2, 1.1, 3.1)); side([E, NE], [W, NE], EAVE, (w) => { sash(w, 7.6, 1.1, 3.1); sash(w, 9.6, 1.1, 3.1); }, { gable: 8.85 });
// The part across it, two stories high, with a gable to each side.
side([W, N1], [W, S1], HIGH, (w) => { for (const u of [1.9, 4.4]) { sash(w, u, 1.05, 3.05); sash(w, u, 4.1, 5.8); } }, { gable: 9.2 }); side([E, S1], [E, N1], HIGH, (w) => { for (const u of [1.9, 4.4]) { sash(w, u, 1.05, 3.05); sash(w, u, 4.1, 5.8); } }, { gable: 9.2 });
side([13.25, S1], [E, S1], HIGH, (w) => { door(w, 1.35); sash(w, 3.2, 1.05, 3.05, 0.9); w.window(1.35, z(4.35), z(6), 0.9, { deep: 0.14, glass: DOOR, frame: TRIM, jamb: TRIM, bars: 1, bar: 0.07 }); sash(w, 3.2, 4.25, 5.85, 0.85); }); side([E, N1], [13, N1], HIGH, null, { corners: false }); side([W + 4.4, N1], [W, N1], HIGH, null, { corners: false });
// The front bay with its cut corners.
const BAY = [[W, S1], [W, -10.55], [7.8, -12.1], [11.75, -12.1], [13.25, -10.75], [13.25, S1]], TOP = 6.6;
BAY.slice(1).forEach((b, i) => side(BAY[i], b, TOP, (w, u) => { const wide = w.long > 3.5 ? 1.25 : 0.85; if (w.long > 1.8 || i === 1 || i === 3) for (const c of w.long > 3.5 ? [u - 0.95, u + 0.95] : [u]) { sash(w, c, 1.05, 3.1, wide * 0.85); sash(w, c, 4.15, 5.95, wide * 0.8); } }));
for (const [a, b] of BAY.slice(1).map((b, i) => [BAY[i], b])) { const w = k.wall(WALL, a, b, z(3.5), z(3.5)); w.block(TRIM, 0, w.long, z(3.45), z(3.7), 0.07); }
// Roofs, a little past the walls.
const o = 0.42; slope([[W - o, NE + o, 4.8], [W - o, N1 - 2, 4.8], [12, N1 - 2.4, 9.05], [12, NE + o, 9.05]]); slope([[E + o, N1 - 2, 4.8], [E + o, NE + o, 4.8], [12, NE + o, 9.05], [12, N1 - 2.4, 9.05]]); ridge([12, NE + o, 9.05], [12, -3.6, 9.05]);
slope([[E + o, N1 + o, 6.3], [W - o, N1 + o, 6.3], [W - o, -4.05, 9.4], [E + o, -4.05, 9.4]]); slope([[W - o, S1 - o, 6.3], [E + o, S1 - o, 6.3], [E + o, -4.05, 9.4], [W - o, -4.05, 9.4]]); ridge([W - o, -4.05, 9.4], [E + o, -4.05, 9.4]);
{ const c = 9.85, h = 9.4, e = 6.55, f = -9.7; slope([[W - o, -4.4, e], [W - o, -10.75, e], [c, f, h], [c, -4.1, h]]); slope([[13.25 + o, -10.95, e], [13.25 + o, -4.4, e], [c, -4.1, h], [c, f, h]]); slope([[W - o, -10.75, e], [7.62, -12.1 - o, e], [c, f, h]]); slope([[7.62, -12.1 - o, e], [11.95, -12.1 - o, e], [c, f, h]]); slope([[11.95, -12.1 - o, e], [13.25 + o, -10.95, e], [c, f, h]]); ridge([c, f, h], [c, -4.1, h]); }
for (const [x, y, h, from] of [[8, -6.25, 9.95, 7], [12.45, -7.45, 9.8, 6.5], [15.5, 3.4, 9.85, 5]]) { k.prism(BRICK, box(x - 0.34, x + 0.34, y - 0.34, y + 0.34), z(from), z(h - 0.3)); k.prism(BRICK, box(x - 0.42, x + 0.42, y - 0.42, y + 0.42), z(h - 0.3), z(h), { base: true }); k.prism("dull #2b2a29", box(x - 0.2, x + 0.2, y - 0.2, y + 0.2), z(h), z(h + 0.02)); }
// The porch: posts, a balustrade below and one on its flat roof.
{ const P = [[10, -13.2], [17.7, -13.2], [17.7, S1]], turned = (x, y, a, b, r = 0.09) => { k.box(TRIM, x, y, 0.2, 0.2, z(a), z(a + 0.45)); k.lathe(TRIM, x, y, [[r, z(a + 0.45)], [r * 0.7, z(a + 0.7)], [r * 1.05, z((a + b) / 2)], [r * 0.75, z(b - 0.6)], [r, z(b - 0.4)]], 10); k.box(TRIM, x, y, 0.2, 0.2, z(b - 0.4), z(b)); };
  k.prism(DECK, [[10, -13.2], [17.7, -13.2], [17.7, S1], [13.25, S1], [13.25, -10.75], [11.75, -12.1], [10, -12.1]], LOW, z(0.4)); k.prism(TRIM, [[9.8, -13.4], [17.9, -13.4], [17.9, S1 + 0.1], [13.25, S1 + 0.1], [13.25, -10.75], [11.75, -12.1], [9.8, -12.1]], z(3.72), z(4.18), { base: true }); k.prism("dull #a49e93", [[9.95, -13.25], [17.75, -13.25], [17.75, S1], [13.25, S1], [13.25, -10.75], [11.75, -12.1], [9.95, -12.1]], z(4.18), z(4.22));
  const posts = [[10.15, -13.05], [12.4, -13.05], [14.9, -13.05], [17.55, -13.05], [17.55, -10.2]]; for (const [x, y] of posts) { turned(x, y, 0.4, 3.72); k.box(TRIM, x, y, 0.18, 0.18, z(4.2), z(5.2)); k.box(TRIM, x, y, 0.26, 0.26, z(5.2), z(5.28)); }
  for (const [a, h] of [[0.4, 0.85], [4.22, 0.88]]) G.along(P.map(([x, y]) => [x - (x > 17 ? 0.15 : -0.15), y + (y < -13 ? 0.15 : 0)]), 0.17, (p, q) => { if (a < 1 && p[0] > 12.5 && p[0] < 14.8) return; k.box(TRIM, p[0], p[1], 0.045, 0.045, z(a + 0.12), z(a + h)); for (const v of [0.1, h]) k.bar(TRIM, [...p, z(a + v)], [...q, z(a + v)], 0.07); });
  for (let i = 0; i < 3; i++) k.prism(DECK, box(12.6, 14.7, -13.5 - i * 0.32, -13.2), LOW, z(0.27 - i * 0.13)); }
// The low rooms behind the house, and the workshop with a red gabled roof.
side([11.2, 10], [11.2, NE], 4.1, (w) => { door(w, 4.4); sash(w, 1.9, 1.1, 2.9); }, { line: false }); side([17.4, NE], [17.4, 10], 4.1, (w) => { sash(w, 1.5, 1.1, 2.9); sash(w, 4.1, 1.1, 2.9); }, { line: false }); { const r = box(11.2, 17.4, NE, 10), i = k.inset(r, 0.25); k.skin(TRIM, [[r, z(4.1)], [k.inset(r, -0.08), z(4.95)], [k.inset(r, -0.08), z(5.1)], [i, z(5.1)], [i, z(4.1)]], { cap: false }); k.quad("dull #cfcac0", ...i.map((p) => [...p, z(4.12)])); }
side([10.4, 21.2], [10.4, 10], 2.75, (w) => { for (const u of [2.4, 5.6, 8.8]) sash(w, u, 1, 2.3, 0.9); }); side([19.2, 10], [19.2, 21.2], 2.75, (w) => { door(w, 2.2, 2); for (const u of [5.6, 8.8]) sash(w, u, 1, 2.3, 0.9); }); side([19.2, 21.2], [10.4, 21.2], 2.75, null, { gable: 4.05 }); side([10.4, 10], [19.2, 10], 2.75, null, { gable: 4.05 });
slope([[10.1, 21.5, 2.75], [10.1, 9.9, 2.75], [14.8, 9.9, 4.15], [14.8, 21.5, 4.15]]); slope([[19.5, 9.9, 2.75], [19.5, 21.5, 2.75], [14.8, 21.5, 4.15], [14.8, 9.9, 4.15]]); ridge([14.8, 9.9, 4.15], [14.8, 21.5, 4.15]);

// ---- The hall ----

/** A hall with a double-sloped roof along north and south. `steps` are [out from the middle, up]. */
function hall(c, half, y0, y1, steps, { front, back } = {}) {
  const eave = steps[0][1], outline = [...steps.map(([d, h]) => [c - d, h]), ...[...steps].reverse().map(([d, h]) => [c + d, h])].filter((p, i, l) => !i || hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.01);
  for (const [y, s] of [[y0, 1], [y1, -1]]) { const w = k.wall(BARN, [c - half * s, y], [c + half * s, y], LOW, z(eave)); (s > 0 ? front : back)?.(w); w.done(); const P = ([x, h]) => [x, y, z(h - 0.12)], mid = [c, y, z(eave)]; const ring = outline.map(P); for (let i = 0; i + 1 < ring.length; i++) k.tri(BARN, ...(s > 0 ? [mid, ring[i + 1], ring[i]] : [mid, ring[i], ring[i + 1]])); w.block(STONE, 0, w.long, LOW, z(0.3), 0.06); for (let u = 0.3; u < w.long; u += 0.34) { const x = c - half + u, d = Math.abs(x - c), i = steps.findIndex(([e], j) => j && d >= e), h = i > 0 ? steps[i - 1][1] + ((steps[i][1] - steps[i - 1][1]) * (steps[i - 1][0] - d)) / (steps[i - 1][0] - steps[i][0]) : eave; w.block("paint #a89a83", u, u + 0.03, z(0.3), z(h - 0.2), 0.02); } }
  for (const s of [-1, 1]) { const w = k.wall(BARN, s < 0 ? [c - half, y1] : [c + half, y0], s < 0 ? [c - half, y0] : [c + half, y1], LOW, z(eave)); for (let u = 2.6; u < w.long - 1; u += 3.4) w.window(u, z(1.3), z(2.3), 1, { deep: 0.12, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 2, rows: 1, bar: 0.07 }); w.done(); w.block(STONE, 0, w.long, LOW, z(0.3), 0.06); for (let u = 0.3; u < w.long; u += 0.34) w.block("paint #a89a83", u, u + 0.03, z(2.5), z(eave), 0.02);
    for (let i = 0; i + 1 < steps.length; i++) { const [a, b] = [steps[i], steps[i + 1]], f = (d) => d + (i ? 0 : 0.35), q = (d, h, y) => [c + s * d, y, h], r = [q(f(a[0]), a[1] - (i ? 0 : 0.25), y0 - 0.35), q(f(a[0]), a[1] - (i ? 0 : 0.25), y1 + 0.35), q(b[0], b[1], y1 + 0.35), q(b[0], b[1], y0 - 0.35)]; slope(s > 0 ? r : r.reverse(), { m: TIN, thick: 0.14 }); } }
}
/** A wide door in two leaves, with white boards around them. */
const leaves = (w, u, wide, high) => { w.block(BARN, u - wide / 2, u + wide / 2, z(0.1), z(high), 0.07); for (const [a, b] of [[u - wide / 2, u], [u, u + wide / 2]]) { for (const [p, q] of [[[a, 0.15], [b, 0.15]], [[a, high], [b, high]], [[a + 0.07, 0.1], [a + 0.07, high]], [[b - 0.07, 0.1], [b - 0.07, high]], [[a, high * 0.5], [b, high * 0.5]]]) k.bar(TRIM, w.p(p[0], z(p[1]), 0.1), w.p(q[0], z(q[1]), 0.1), 0.14, 0.05); } };
hall(-18.15, 6.1, -4.9, 13.3, [[6.1, 4.25], [4.45, 6.75], [0, 8.25]], { front: (w) => { leaves(w, 6.1, 3.6, 3.1); for (const u of [2, 10.2]) w.window(u, z(1.2), z(2.4), 1, { deep: 0.12, glass: GLASS, frame: TRIM, jamb: TRIM, bars: 2, rows: 1, bar: 0.07 }); } }); hall(-18.3, 3.9, 13.3, 20.2, [[3.9, 3.35], [3.2, 4.75], [0, 5.3]]);
{ const w = k.wall(BARN, [-24.25, -4.9], [-12.05, -4.9], z(4.6), z(4.6)); leaves({ ...w, block: (m, a, b, c, d, e) => w.block(m, a, b, c + 4.7, d + 4.7, e), p: (u, h, e) => w.p(u, h + 4.7, e) }, 6.1, 1.8, 1.6); }

// ---- Lawns, walks and trees' feet ----

const UP = 0.12; for (const r of [box(3.4, 10.6, -28.4, -14.9), box(12.6, 18.9, -28.4, -14.9), box(20.2, 36, -27, 8.8)]) k.area((x, y) => ["lawn #6a8748", "lawn #658244"][Math.floor((x + 300) / 2.5) & 1], r, UP + 0.03, { cell: 2.5 });
for (const r of [box(10.6, 12.6, -30.4, -14.5), box(3.4, 18.9, -14.9, -13.6), box(18.9, 20.2, -28.4, 21), box(20.2, 27.4, 20.2, 21.6), box(26.2, 27.4, 15, 20.2)]) k.area("concrete #cdc9be", r, UP + 0.06, { cell: 2.5 });
k.area("dull #a39c8e", [[-5.4, -29], [3.4, -29], [3.4, -13.6], [5.2, -13.6], [5.2, 21], [9.2, 21], [9.2, 34], [-5.4, 34]], UP, { cell: 5 }); k.area("dull #aaa395", [[-25, -28], [-6.2, -28], [-6.2, 20.5], [-11.6, 20.5], [-11.6, -5.4], [-25, -5.4]], UP, { cell: 5 });
// Flower beds beside the front walk and under the bay.
for (const [r, s] of [[box(9.9, 10.5, -28, -15.4), 1], [box(12.7, 13.3, -28, -15.4), 2], [[[5.2, -6.8], [6.2, -6.8], [6.2, -10.6], [7.5, -12.3], [9.7, -12.3], [9.7, -13.4], [6.8, -13.4], [5.2, -11.4]], 3]]) { k.area("dull #5b4132", r, UP + 0.07, { cell: 2.5 }); let i = s * 40; const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); for (let x = min(...xs) + 0.22; x < max(...xs); x += 0.42) for (let y = min(...ys) + 0.22; y < max(...ys); y += 0.42) { i++; if (inside([x, y], r)) k.bush(x, y, 0.2, 0.2 + 0.16 * roll(i), ["planting #c9507c", "planting #4b6f38", "planting #f1ece4", "planting #5b7f3e", "planting #b8283f"][i % 5], { z: G.ground(x, y) + UP + 0.05, sides: 6, rings: 2 }); } }
// The gazebo on the lawn: eight posts under a pointed roof.
{ const c = [26.7, 12.6], ring = (r) => Array.from({ length: 8 }, (_, i) => [c[0] + r * Math.cos((i / 4) * Math.PI + 0.39), c[1] + r * Math.sin((i / 4) * Math.PI + 0.39)]), g = G.ground(...c) + UP; k.prism(DECK, ring(2.5), g - 0.4, g + 0.28); for (const [x, y] of ring(2.25)) k.box(TRIM, x, y, 0.13, 0.13, g + 0.28, g + 2.55); k.skin(TRIM, [[ring(2.3), g + 2.45], [ring(2.7), g + 2.55], [ring(2.7), g + 2.68]], { cap: false, base: true }); k.skin("paint #eceae4", [[ring(2.75), g + 2.66], [ring(0.12), g + 3.75]]); const e = ring(2.25); e.forEach((p, i) => { const q = e[(i + 1) % 8]; if (i === 5) return; for (const h of [0.45, 1.05]) k.bar(TRIM, [...p, g + h], [...q, g + h], 0.07); G.along([p, q], 0.2, (a) => k.box(TRIM, ...a, 0.04, 0.04, g + 0.45, g + 1.05)); }); }
k.save(out, { crease: 50 });
