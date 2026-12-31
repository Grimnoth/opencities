// Grand Front Osaka: Tower A on the round South Building, towers B and C on the North Building, and the Owners Tower.
import { rect, round, shape } from "./tools.mjs";
import { bend, block, chance, cos, curtain, edges, fin, flat, floor, holes, max, min, near, pane, PI, pieces, port, shelf, side, slab, sin, smooth, soft, strip, tree, up } from "./osaka-umeda-parts.mjs";

/** Shop floors behind clear glass: a pale edge at each floor, and warm and dark rooms. */
function shops(s, w, t0, t1, y0, rows, high, out, { CLEAR, WARM, LIT, INK, EDGE }, { pitch = 1.9 } = {}) {
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * high; strip(s, CLEAR, w, t0, t1, y, y + high, out);
    pieces(t0, t1, pitch, (a, b, i) => {
      const c = chance(i, j, t0, y), m = c < 0.12 ? LIT : c < 0.55 ? WARM : c < 0.86 ? INK : null; if (m) pane(s, m, w, a + 0.07, b - 0.07, y + 1.05, y + high - 0.75, out + 0.04);
    });
    strip(s, INK, w, t0, t1, y - 0.09, y + 0.09, out + 0.1); strip(s, EDGE, w, t0, t1, y + 0.95, y + 1.05, out + 0.08);
  }
}

/** 179.4 m. A glass tower with one pale fin at each floor, on a round shopping building with clear glass, hanging fins and a roof garden. */
export function towerA() {
  const s = shape(), GLASS = "glass #4d7a8f", PALE = "glass #6796ab", DEEP = "glass #3c6477", LINE = "metal #36525f", LIP = "stone #d3ccc0", FIN = "stone #aea497", BLACK = "stone #34383b", CLEAR = "glass #a3bbbb", LIT = "lamp #efd29a", WARM = "paint #c2aa80", INK = "glass #263038", GREEN = "leaf #57783f", LIGHT = "leaf #82a055", TILE = "stone #c9c6be", MOSS = "stone #55625b", RED = "paint #b3543d", CREAM = "paint #ece7dc";
  const look = { CLEAR, WARM, LIT, INK, EDGE: LIP }, wood = [GREEN, LIGHT, BLACK];
  // The outline: straight at the back and along the street, one long curve toward the plaza and the station.
  const line = smooth([[-41.8, -52], [-43.1, -46], [-42.5, -36], [-40.4, -25.4], [-36.9, -15.9], [-32.4, -4.8], [-26.7, 5.8], [-19.7, 17.4], [-11.6, 28.7], [-1.8, 41], [9, 51.5], [20, 57.3], [31, 59.6], [37.6, 58.8], [41.6, 55.6], [43, 50.5]]), w = bend(line), L = w.l;
  const fins = [0, 0.5 * L], bay = [0.5 * L, 0.575 * L], open = [0.575 * L, 0.88 * L], glass = [0.88 * L, L], back = [[43, 2], [39.6, 2], [39.6, -58], [-41.8, -58]];
  const deep = (t, a, b) => (t > open[0] && t < open[1] ? b : a), ring = (a, b, y) => { const r = []; pieces(0, L, 2, (t) => { const p = w.at(t, y, deep(t, a, b)); r.push([p[0], p[2]]); }); const p = w.at(L, y, a); return [...r, [p[0], p[2]], ...back]; };
  // Two glass floors at the street behind tall dark columns, five shop floors, then a terrace of restaurants under the roof ring.
  block(s, BLACK, ring(-3.2, -11, 0), 0, 11.5); block(s, BLACK, ring(-0.6, -10, 0), 11.5, 39); block(s, INK, ring(-5, -5, 0), 39, 43.4);
  shops(s, w, 0, open[0], 0.3, 2, 5.5, -3.1, look); shops(s, w, glass[0], L - 9, 5.5, 1, 6, -3.1, look);
  strip(s, MOSS, w, L - 16, L, 0, 11.5, -0.3); strip(s, MOSS, side([43, 50.5], [43, 2]), 0, 14, 0, 11.5, 0.06);
  shops(s, w, bay[0], bay[1], 11.5, 5, 5, 0.1, look); shops(s, w, glass[0], glass[1], 11.5, 5, 5, 0.1, look);
  shelf(s, FIN, w, bay[0], bay[1], 11.1, 11.6, -3.4, 0.4); shelf(s, BLACK, w, glass[0], glass[1], 10.6, 11.6, -3.4, 0.4); shelf(s, BLACK, w, fins[0], fins[1], 11.2, 11.7, -3.4, 0.2);
  for (let y = 12.6; y < 36; y += 5) { strip(s, CLEAR, w, fins[0], fins[1], y, y + 3.4, -0.5); pieces(fins[0], fins[1], 3, (a, b, i) => { if (chance(i, y) < 0.35) pane(s, chance(i, y, 2) < 0.5 ? LIT : WARM, w, a + 0.1, b - 0.1, y + 0.4, y + 3, -0.44); }); }
  // The open hall behind the hanging fins: balconies, a wide deck and one great white column that forks.
  shops(s, w, open[0], open[1], 0.3, 1, 5.3, -10.9, look); shops(s, w, open[0], open[1], 6.5, 6, 5, -9.9, look);
  shelf(s, FIN, w, open[0], open[1], 5.7, 6.4, -11, 1.4); for (let j = 1; j < 6; j++) { shelf(s, LIP, w, open[0], open[1], 6.1 + j * 5, 6.6 + j * 5, -10, -7.4); strip(s, CLEAR, w, open[0], open[1], 6.6 + j * 5, 7.7 + j * 5, -7.4); }
  shelf(s, BLACK, w, open[0], open[1], 36.5, 39, -10, 0.1);
  { const m = 0.705 * L, foot = w.at(m, 0, -2.4), knot = w.at(m, 17, -2.6), a = w.at(m - 5, 37, -3.4), b = w.at(m + 7, 37, -3.4); s.skin(LIP, [round(2, 0, 14, foot[0], foot[2]), round(1.8, 17, 14, knot[0], knot[2])]); s.bar(LIP, knot, a, 2.2); s.bar(LIP, knot, b, 2.2); }
  // Fins: close together and slightly waved to the west, long and loose in front of the hall, ending in steps.
  pieces(fins[0] + 0.4, fins[1], 1.05, (t, _, i) => { const o = 1.15 + 0.4 * sin(i * 0.5); fin(s, FIN, w, t, 0.44, 11.8, 30, 0.2, 1.15); fin(s, FIN, w, t, 0.44, 30, 38.6, 0.2, o); });
  { let t = open[0] + 0.3, i = 0; while (t < glass[0] + 3) { const drop = 14.4 + (floor(i / 3) % 3) * 0.7; fin(s, i % 3 ? FIN : LIP, w, t, 0.42, drop, 39.7, 0.4, 1.35); t += [1.15, 1.15, 1.75][i % 3]; i++; } }
  for (const y of [21, 29, 35.6]) strip(s, FIN, w, open[0], glass[0] + 2, y, y + 0.25, 0.5);
  // The dark band, the terrace with round columns, and the pale roof ring.
  shelf(s, BLACK, w, 0, L, 36.6, 39, -1, 0.3); shelf(s, FIN, w, 0, L, 36, 36.6, -1, 0.45);
  strip(s, CLEAR, w, 0, L, 39, 43.3, -4.9); pieces(1, L - 1, 2.6, (a, b, i) => { const c = chance(i, 77); if (c < 0.7) pane(s, c < 0.3 ? LIT : c < 0.5 ? WARM : INK, w, a + 0.15, b - 0.15, 39.6, 42.6, -4.84); });
  strip(s, CLEAR, w, 0, L, 39, 40.1, -0.2); pieces(3, L - 3, 6.6, (t) => { const p = w.at(t, 39, -1.4); s.skin(LIP, [round(0.72, 39, 10, p[0], p[2]), round(0.72, 43.4, 10, p[0], p[2])]); });
  { const r = (o, y) => ring(o, o, 0).map(([x, z]) => [x, y, z]); s.skin(LIP, [r(0.9, 43.4), r(1.7, 44.1), r(1.5, 45.4), r(0.6, 45.8)], { base: true }); block(s, GREEN, ring(-3, -3, 0), 45.8, 46.3); strip(s, CLEAR, w, 0, L, 45.8, 46.9, 0.4); }
  // The street side: dark panels, two pale tile walls, one with a long slot and one with small square holes.
  const north = side([39.6, 2], [39.6, -58]), south = side([43, 50.5], [43, 2]);
  for (const v of [north, south]) { for (let y = 12; y < 40; y += 3) pane(s, FIN, v, 0, v.l, y, y + 0.2, 0.07); pane(s, INK, v, 1, v.l - 1, 1, 6, 0.08); pane(s, LIT, v, 2, v.l - 2, 5.2, 5.8, 0.12); }
  slab(s, TILE, north, 18, 50, 9, 30, 0.5); for (let i = 0; i < 4; i++) for (let j = 0; j < 13; j++) pane(s, INK, side([40.1, 2], [40.1, -58]), 29 + i * 1.7, 30 + i * 1.7, 10.6 + j * 1.45, 11.5 + j * 1.45);
  slab(s, TILE, south, 15, 44, 11, 32, 0.5); pane(s, INK, side([43.5, 50.5], [43.5, 2]), 20, 38, 22, 23.6); slab(s, MOSS, north, 2, 12, 12, 38, 0.4);
  // The back: two round glass bays with open terraces and a round column between them.
  for (const [x0, x1, r] of [[19, 40.4, [7, 0, 7, 0]], [-20, 4, [0, 7, 0, 7]]]) { const q = bend([...soft(x0, -61, x1, -50, [0, 0, 9, 6], 8).slice(1), [x0, -50]]); block(s, CLEAR, soft(x0, -61, x1, -50, [0, 0, 9, 6], 8), 7, 33, { base: true }); shops(s, q, 0.2, q.l - 0.4, 7, 5, 5.2, 0.05, look); }
  for (let y = 7; y < 34; y += 5.2) s.box(LIP, 11.5, -58.5, 16, 5, y, y + 0.5); s.skin(LIP, [round(0.9, 0, 12, 11.5, -60), round(0.9, 34, 12, 11.5, -60)]); s.box(BLACK, 4, -58.6, 73, 5.6, 34, 38.4); shops(s, side([39, -58], [-41, -58]), 1, 79, 0.4, 1, 6.2, 0.1, look);
  pieces(0, 20, 1.05, (t) => { const v = side([-21, -58], [-41.8, -58]); fin(s, FIN, v, t, 0.44, 11.8, 38.6, 0.2, 1.15); });
  // Tall dark columns under the west side, planting on the roof, and round planters with trees at the door.
  pieces(4, bay[1], 7.4, (t) => { const p = w.at(t, 0, -0.4); s.skin(BLACK, [round(0.72, 0, 10, p[0], p[2]), round(0.72, 11.4, 10, p[0], p[2])]); });
  for (let i = 0; i < 46; i++) { const t = 0.12 * L + chance(i, 31) * 0.84 * L, p = w.at(t, 0, -4 - chance(i, 32) * 11); if (p[0] > -23 && p[2] < 16) continue; tree(s, p[0], p[2], 46.2, 3.4 + 3.6 * chance(i, 33), wood, i); }
  s.box(MOSS, 35, 32, 9, 14, 46.2, 53); s.box(TILE, 22, 22, 12, 6, 46.2, 49.4);
  for (const [o, t] of [[7, 0.61], [8, 0.655], [12, 0.63], [10, 0.83]]) { const p = w.at(t * L, 0, o); s.skin(BLACK, [round(1.5, 0, 12, p[0], p[2]), round(1.7, 1.1, 12, p[0], p[2])]); tree(s, p[0], p[2], 1, 7.5, wood, o); }
  for (const t of [0.08, 0.14, 0.2, 0.26, 0.32]) { const p = w.at(t * L, 0, 5.5); tree(s, p[0], p[2], 0, 7, wood, t); }
  // The tower: about 57 by 66 m with cut corners.
  const cut = 4.6, x0 = -20, x1 = 37, z0 = -53, z1 = 13, t = [[x0, z1 - cut], [x0 + cut, z1], [x1 - cut, z1], [x1, z1 - cut], [x1, z0 + cut], [x1 - cut, z0], [x0 + cut, z0], [x0, z0 + cut]], small = [[x0 + 1.6, z1 - cut], [x0 + cut, z1 - 1.6], [x1 - cut, z1 - 1.6], [x1 - 1.6, z1 - cut], [x1 - 1.6, z0 + cut], [x1 - cut, z0 + 1.6], [x0 + cut, z0 + 1.6], [x0 + 1.6, z0 + cut]], base = 53.4, high = 172, rows = 28, f = (high - base) / rows;
  block(s, BLACK, t, 45.8, 48.6); block(s, INK, small, 48.6, base); for (const v of edges(t)) { pieces(0, v.l, 4.6, (a) => { const p = v.at(a, 0, -0.8); s.box(LIP, p[0], p[2], 1, 1, 48.6, base); }); pane(s, CLEAR, v, 0, v.l, 48.6, 49.7, 0.1); }
  block(s, GLASS, t, base, high, { base: true });
  for (const v of edges(t)) {
    const corner = v.l < 10; curtain(s, v, base, high, { floor: f, pitch: 1.55, tints: corner ? [PALE, CLEAR, PALE] : [PALE, DEEP, DEEP, PALE], share: corner ? 0.75 : 0.42, line: LINE, thick: 0.32, post: LINE, wide: 0.1 });
    pieces(0, v.l, 3.1, (a, b) => { pane(s, CLEAR, v, a + 0.06, b - 0.06, high, 175.4, 0); s.quad(CLEAR, v.at(b, high), v.at(a, high), v.at(a, 175.4), v.at(b, 175.4)); s.bar(LINE, v.at(a, high), v.at(a, 175.4), 0.14); }); slab(s, LIP, v, 0, v.l, 175.2, 175.5, 0.15);
    if (corner) continue;
    // Each fin is thin in the middle and turns up into a flat paddle at both ends.
    const a = 3, b = v.l - 3, p = [[a, 1.35, 0.5, 0.35], [a + 1.6, 0.75, 0.95, 0.55], [a + 4.4, 0.2, 0.7, 0.4], [a + 10, 0, 0.55, 0.28], [(a + b) / 2, -0.1, 0.55, 0.28], [b - 10, 0, 0.55, 0.28], [b - 4.4, 0.2, 0.7, 0.4], [b - 1.6, 0.75, 0.95, 0.55], [b, 1.35, 0.5, 0.35]];
    for (let j = 1; j < rows; j++) { const y = base + j * f + 0.3; for (let i = 0; i + 1 < p.length; i++) s.bar(LIP, v.at(p[i][0], y + p[i][1], 0.6), v.at(p[i + 1][0], y + p[i + 1][1], 0.6), (p[i][2] + p[i + 1][2]) / 2, (p[i][3] + p[i + 1][3]) / 2); }
    // Dark vents up the middle of the street side.
    if (v.at(1, 0, 1)[0] > x1 + 0.5) for (let j = 1; j < rows - 4; j++) pane(s, BLACK, v, v.l / 2 - 3, v.l / 2 + 3, base + j * f + 0.7, base + j * f + 3.3, 0.16);
  }
  const roof = flat(x0 + 5, z0 + 6, x1 - 5, z1 - 6); block(s, FIN, roof, high, 178.4); for (const v of edges(roof)) pieces(0, v.l, 1.5, (a) => s.bar(LIP, v.at(a, high + 1, 0.2), v.at(a, 179.4, 0.2), 0.24));
  return s;
}

/** 175.3 m. A blue-green glass tower with clear glass lanterns at the corners, on the south half of the North Building. */
export function towerB() {
  const s = shape(), GLASS = "glass #457a87", PALE = "glass #5b909a", DEEP = "glass #396b78", WHITE = "metal #cfd8d6", MINT = "glass #7fabad", TILE = "stone #c9c9c5", FIN = "stone #96928b", BLACK = "stone #3b3e40", CLEAR = "glass #a3bbbb", LIT = "lamp #efd29a", WARM = "paint #c2aa80", INK = "glass #263038", GREEN = "leaf #57783f", LIGHT = "leaf #82a055", RED = "paint #a03a3a", PINK = "paint #c78d86", CREAM = "paint #ece7dc";
  const look = { CLEAR, WARM, LIT, INK, EDGE: WHITE }, X = 40, N = -48, S = 47, wood = [GREEN, LIGHT, BLACK];
  block(s, BLACK, flat(-X + 9, N, X - 2, S - 12), 0, 39); block(s, BLACK, flat(-X + 2, N, -X + 9, 6), 0, 39); block(s, INK, flat(-X + 5, N, X - 6, S - 5), 39, 44);
  // Southeast: a pale tile box with one window, on a glazed corner of two floors.
  const box = flat(4, 8, X, S); block(s, TILE, box, 11.5, 38, { base: true }); const [bs, be] = edges(box); for (const v of [bs, be]) { for (const y of [18, 24.6, 31.3]) pane(s, FIN, v, 0, v.l, y, y + 0.12, 0.05); for (let t = 6; t < v.l; t += 7.2) pane(s, FIN, v, t, t + 0.1, 11.5, 38, 0.05); }
  pane(s, INK, bs, 23, 34, 14, 24, 0.12); pane(s, CLEAR, bs, 23.4, 33.6, 14.4, 23.6, 0.16); slab(s, TILE, be, 2, 37, 13, 36, 0.6);
  const foot = flat(5.5, 9, X - 1.5, S - 1.5); block(s, CLEAR, foot, 0, 11.5); for (const v of edges(foot).slice(0, 2)) shops(s, v, 0.2, v.l - 0.2, 0.2, 2, 5.6, 0.06, look);
  // A tall glass lift tower, then the box of upright fins with a loft under a pale eave.
  block(s, GLASS, flat(-6, 40, -1, S + 1), 0, 52); block(s, INK, flat(-1, 41, 4, S), 0, 50); for (const v of edges(flat(-6, 40, -1, S + 1))) curtain(s, v, 0, 52, { floor: 2.6, pitch: 1.3, line: WHITE, thick: 0.12, post: WHITE, wide: 0.08 });
  const west = flat(-X, 6, -6, S - 1); block(s, INK, west, 11, 36, { base: true }); const we = edges(west);
  for (const [k, v] of [[0, we[0]], [3, we[3]]]) { for (let t = 0.4; t < v.l; t += 0.95) { const slot = k ? t > 9 && t < 36 : t > 6 && t < 27; const o = 0.45 + 0.22 * ((near(t / 0.95) * 7) % 3); if (slot) { fin(s, FIN, v, t, 0.36, 11.4, 29.4, 0.05, o + 0.35); fin(s, FIN, v, t, 0.36, 32.2, 37, 0.05, o + 0.35); } else fin(s, FIN, v, t, 0.36, 11.4, 37.4, 0.05, o + 0.35); } pane(s, k ? LIT : CLEAR, v, k ? 9 : 6, k ? 36 : 27, 29.6, 32, 0.2); }
  const under = flat(-X + 2, 8, -8, S - 3); block(s, CLEAR, under, 0, 11); for (const [i, v] of edges(under).entries()) if (i === 0 || i === 3) shops(s, v, 0.2, v.l - 0.2, 0.2, 2, 5.4, 0.06, look);
  // West side, going north: an open stair with balconies, then a second fin wall with small lit windows.
  for (let y = 12; y < 38; y += 5) s.box(TILE, -X + 1.4, 2.5, 3.4, 6.4, y, y + 0.9); const w2 = side([-X, N], [-X, -1]); pane(s, INK, w2, 0, w2.l, 11, 38.5, -1.6); block(s, INK, flat(-X, N, -X + 6, -1), 11, 38, { base: true }); pieces(0, w2.l, 1.05, (t, _, i) => { fin(s, FIN, w2, t, 0.36, 11.4, 38, 0.05, 0.75 + 0.25 * (i % 2)); }); for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) if (chance(i, j, 3) < 0.45) pane(s, LIT, w2, 3 + i * 3.7, 4.2 + i * 3.7, 13 + j * 5, 15.4 + j * 5, 1.1);
  const low = side([-X + 2, N], [-X + 2, 6]); shops(s, low, 0.2, low.l - 0.2, 0.2, 2, 5.4, 0.1, look); pieces(1, 92, 7.6, (t) => { const v = side([-X, N], [-X, S]); const p = v.at(t, 0, -0.4); s.box(BLACK, p[0], p[2], 0.8, 0.8, 0, 11); });
  // The glazed top floor under one long eave, with columns, and trees on the roof.
  const loft = [side([-X + 5, N], [-X + 5, S - 5]), side([-X + 5, S - 5], [-8, S - 5])]; for (const v of loft) { shops(s, v, 0.1, v.l - 0.1, 38.8, 1, 5, 0.1, look, { pitch: 2.6 }); pieces(1, v.l, 6.4, (t) => { const p = v.at(t, 0, 3.4); s.box(BLACK, p[0], p[2], 0.7, 0.7, 38, 44); }); }
  block(s, BLACK, flat(-X, N, -6, S - 1), 37.6, 38.6, { base: true }); block(s, TILE, flat(-X - 1, N, -5, S + 0.5), 43.6, 45, { base: true }); block(s, WARM, flat(-X, N, -6, S - 0.6), 43.4, 43.6, { base: true });
  for (let i = 0; i < 16; i++) { const x = -X + 3 + chance(i, 1) * 9, z = N + 3 + chance(i, 2) * 88; tree(s, x, z, 45, 3 + 3 * chance(i, 4), wood, i); }
  // East side: dark open stairs, dark shop floors and a second tile wall, with an eave above.
  const e = side([X - 2, 8], [X - 2, N]); shops(s, e, 0.2, e.l - 0.2, 0.4, 2, 5.6, 0.1, look); pane(s, TILE, e, 0, e.l, 11.4, 13.4, 0.9); slab(s, TILE, e, 36, 55, 13.4, 36, 2); slab(s, TILE, e, 0, e.l, 38, 39.6, 3); for (const t0 of [3, 27]) for (let j = 0; j < 5; j++) { const y = 13 + j * 5; slab(s, BLACK, e, t0, t0 + 8, y, y + 0.35, 2.4); slab(s, INK, e, t0, t0 + 8, y + 0.35, y + 1.4, 2.4, 2.3); s.bar(BLACK, e.at(t0 + (j % 2 ? 1 : 7), y, 1.6), e.at(t0 + (j % 2 ? 7 : 1), y + 5, 1.6), 0.7, 0.3); } shops(s, e, 12, 26, 14, 4, 5.6, 0.12, look);
  pane(s, RED, e, 0.4, 2.6, 13.4, 19, 0.3);
  // The tower: 48 by 60 m, on a dark open floor with louvres.
  const x0 = -11, x1 = 37, z0 = -20, z1 = 40, t = flat(x0, z0, x1, z1), base = 54, high = 171, rows = 34, f = (high - base) / rows;
  block(s, INK, flat(x0 + 3, z0 + 3, x1 - 3, z1 - 3), 38, base); for (const v of edges(t)) { pieces(0, v.l, 7, (a, b) => { slab(s, BLACK, v, a, a + 1.1, 38, base, 0, -1.4); pane(s, BLACK, v, a, a + 1.1, 38, base, 0); for (let y = 47.5; y < base - 0.3; y += 0.62) pane(s, BLACK, v, a + 1.1, b, y, y + 0.36, -0.5); }); slab(s, BLACK, v, 0, v.l, base - 0.8, base, 0.15); }
  block(s, GLASS, t, base, high, { base: true });
  for (const v of edges(t)) {
    curtain(s, v, base, high, { floor: f, pitch: 1.6, tints: [DEEP, DEEP, PALE], share: 0.4, line: WHITE, thick: 0.4, post: DEEP, wide: 0.1 });
    // Clear lanterns stand off both sides of every corner, from a quarter of the way up, and run along the top.
    const from = base + 9 * f, box = (a, b, y0, y1) => { slab(s, MINT, v, a, b, y0, y1, 1.1); for (let y = y0; y < y1 - 0.5; y += f) { pane(s, WHITE, v, a, b, y, y + 0.16, 1.16); s.bar(WHITE, v.at(a, y, 0.1), v.at(a, near(min(y1, y + f) * 100) / 100 - 0.1, 1.1), 0.12); } for (let q = a + 1.3; q < b - 0.3; q += 1.3) pane(s, WHITE, v, q - 0.04, q + 0.04, y0, y1, 1.16); };
    box(0, 4, from, 175.3); box(v.l - 4, v.l, from, 175.3); box(4, v.l - 4, high - f, 175.3);
  }
  block(s, FIN, flat(x0 + 9, z0 + 9, x1 - 9, z1 - 9), high, 174);
  return s;
}

/** 154 m. The hotel tower: bronze fins and projecting glass corners, on the north half of the North Building. */
export function towerC() {
  const s = shape(), BRONZE = "stone #9c8c76", SHADE = "stone #564d42", WIN = "glass #46565c", GLASS = "glass #6f969c", PALE = "glass #9dbfc0", TILE = "stone #c9c9c5", BEIGE = "stone #b3a491", BLACK = "stone #3b3e40", CLEAR = "glass #a3bbbb", LIT = "lamp #efd29a", WARM = "paint #c2aa80", INK = "glass #263038", GREEN = "leaf #57783f", LIGHT = "leaf #82a055", PINK = "paint #c78d86", WHITE = "metal #cfd8d6", CREAM = "paint #ece7dc";
  const look = { CLEAR, WARM, LIT, INK, EDGE: WHITE }, X = 40, N = -40, S = 40;
  // The base, from north to south on the west side: beige stone with a dark screen, white balconies, a white box, a glowing glass box over a pink wall.
  block(s, BEIGE, flat(-X + 1, N, X - 4, S), 9, 44, { base: true }); block(s, CLEAR, flat(-X + 3, N + 2, X - 3, S), 0, 9); const w = side([-X + 1, N], [-X + 1, S]), low = side([-X + 3, N + 2], [-X + 3, S]); shops(s, low, 0.2, low.l - 0.2, 0.2, 2, 4.4, 0.06, look); pieces(1, 78, 7.6, (t) => { const p = w.at(t, 0, -0.6); s.box(TILE, p[0], p[2], 0.9, 0.9, 0, 9); });
  slab(s, TILE, w, 0, 48, 8.4, 9.6, 1.4); slab(s, BLACK, w, 1, 22, 11, 29, 0.5); pane(s, LIT, w, 2, 21, 9.8, 11, 0.4); pane(s, PALE, w, 2, 21, 29.3, 30.4, 0.3); for (let j = 0; j < 5; j++) slab(s, TILE, w, 24.5, 32, 12 + j * 5.4, 13.5 + j * 5.4, 2); pane(s, INK, w, 25, 32, 11, 36, 0.05);
  slab(s, TILE, w, 32, 42, 10, 36, 1.6); slab(s, CLEAR, w, 42, S * 2, 22, 37, 2.2); const g = side([-X - 1.2, N + 42], [-X - 1.2, S]); for (let t = 0.8; t < g.l; t += 0.8) pane(s, WHITE, g, t, t + 0.12, 22, 37, 0.06); for (const y of [26.5, 31.4]) pane(s, LIT, g, 0.4, g.l - 0.4, y, y + 0.7, 0.1);
  slab(s, PINK, w, 68, S * 2, 9, 21.4, 1); slab(s, BLACK, w, 42, 68, 9, 11, 2.4); pane(s, INK, w, 42, 68, 11, 22, 0.1); shops(s, w, 42.4, 67.6, 14.6, 1, 5, 0.2, look);
  block(s, INK, flat(-X + 5, N + 24, 0, S), 38, 44); { const v = side([-X + 1, N + 24], [-X + 1, S]); pane(s, BLACK, v, 0, v.l, 37.6, 38.8, 0.12); shops(s, v, 0.1, v.l - 0.1, 38.6, 1, 5, 0.1, look, { pitch: 2.6 }); pieces(1, v.l, 6.4, (t) => slab(s, BLACK, v, t, t + 0.7, 38.6, 43.8, 1.6)); }
  block(s, TILE, flat(-X - 1, N + 18, -4, S), 43.6, 45, { base: true });
  // The street side: a wall of upright stone lines, bent slightly inward, and dark open stairs to the south.
  { const q = bend(smooth([[X, S - 14], [X - 1.8, 6], [X - 2.2, -14], [X, N]], 3)), n = near(q.l / 0.95); for (let i = 0; i < n; i++) { const t = (i + 0.5) * (q.l / n); fin(s, i % 5 === 3 ? SHADE : chance(i, 8) < 0.5 ? BRONZE : BEIGE, q, t, 0.55, 0.4, 41 - 3 * chance(i, 5), -2.4, 0.2 + 0.9 * chance(i, 2)); } const e = side([X - 1, S], [X - 1, S - 14]); pane(s, INK, e, 0, 14, 0, 44, 0.05); for (let j = 0; j < 8; j++) { slab(s, BLACK, e, 1, 13, 4 + j * 5, 4.4 + j * 5, 2.2); s.bar(WHITE, e.at(j % 2 ? 2 : 12, 4.4 + j * 5, 1.4), e.at(j % 2 ? 12 : 2, 9 + j * 5, 1.4), 0.9, 0.3); } slab(s, TILE, e, 0, 14, 40, 42, 3); }
  for (let i = 0; i < 12; i++) tree(s, -X + 4 + chance(i, 1) * 10, N + 22 + chance(i, 2) * 54, 45, 3 + 2.4 * chance(i, 4), [GREEN, LIGHT, BLACK], i);
  // The tower: 38 by 48 m. Windows between bronze fins, wider below, with a step where the upper fins begin.
  const x0 = -1, x1 = 37, z0 = -34, z1 = 14, r = flat(x0, z0, x1, z1), base = 44, step = 84, top = 154; block(s, SHADE, r, base, 151);
  for (const v of edges(r)) {
    const n = near((v.l - 7) / 1.65), p = (v.l - 7) / n;
    for (let y = base + 3; y < 148; y += y < step ? 4.1 : 3.35) { if (y > step - 4 && y < step + 5) continue; pane(s, WIN, v, 3.5, v.l - 3.5, y, y + (y < step ? 2.7 : 2.4), 0.06); if (y < step) for (let i = 0; i < n; i++) if (chance(i, y, v.l) < 0.3) pane(s, chance(i, y) < 0.15 ? LIT : PALE, v, 3.5 + i * p + 0.3, 3.5 + (i + 1) * p - 0.3, y + 0.1, y + 2.6, 0.1); }
    for (let i = 0; i <= n; i++) { const t = 3.5 + i * p; const u = t + (i < n ? p / 2 : 0); fin(s, BRONZE, v, t, 0.45, base + (i % 2) * 1.2, step + 2 + (i % 2) * 2.4, 0, 0.8); fin(s, BRONZE, v, u, 0.42, step - 1.6 - (i % 2) * 1.8, top - (i % 2) * 1.1, 0.05, 1); }
  }
  for (const [x, z, a, b] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x1, z1, 1, 1], [x0, z1, -1, 1]]) for (const [y0, y1, o] of [[base + 6, 86, 2.1], [86, 151.5, 1.3]]) { const q = flat(x - (a < 0 ? o : 4), z - (b < 0 ? o : 4), x + (a < 0 ? 4 : o), z + (b < 0 ? 4 : o)); block(s, GLASS, q, y0, y1, { base: true }); for (const v of edges(q)) curtain(s, v, y0, y1, { floor: 3.7, pitch: 1.5, tints: [PALE], share: 0.35, line: WHITE, thick: 0.14, post: WHITE, wide: 0.08 }); }
  block(s, BLACK, flat(x0 + 7, z0 + 8, x1 - 7, z1 - 8), 151, 153);
  return s;
}

/** 174.2 m. 48 floors of homes: a brown grid with balconies, round glass corners and a dark flat cap. */
export function owners() {
  const s = shape(), TAN = "stone #8c7a66", BROWN = "stone #6d5e4d", SHADE = "stone #463d34", WIN = "glass #3f4b52", GLASS = "glass #7fa3a4", PALE = "glass #a9c6c3", WHITE = "stone #d8d4ca", INK = "glass #263038", LIT = "lamp #efd29a", CAP = "metal #3d3f45", GREEN = "leaf #57783f", LIGHT = "leaf #82a055", h = 18, k = 3.3;
  const body = (o, y0, y1, slot) => {
    const r = flat(-h - o, -h - o, h + o, h + o); block(s, SHADE, r, y0, y1);
    for (const v of edges(r)) {
      const c = 4.4, n = 8, p = (v.l - 2 * c) / n; for (let y = y0; y < y1 - 1; y += k) { slab(s, BROWN, v, c, v.l - c, y, y + 1.15, 1.1); for (let i = 0; i < n; i++) if (!(slot && (i === 3 || i === 4))) { const t = c + i * p; pane(s, chance(i, y, v.at(0, 0)[0]) < 0.03 ? LIT : chance(i, y, 5) < 0.45 ? GLASS : WIN, v, t + 0.5, t + p - 0.4, y + 1.2, y + 3.1, 0.12); } }
      for (let i = 0; i <= n; i++) { if (slot && i === 4) continue; const t = c + i * p; slab(s, TAN, v, t - 0.4, t + 0.4, y0, y1, 1.5); }
      // A dark slot runs up the middle, with small glass bays across it.
      if (slot) { const a = c + 3 * p + 1.4, b = c + 5 * p - 1.4; slab(s, SHADE, v, c + 3 * p + 0.4, c + 5 * p - 0.4, y0, y1, 0.9); slab(s, INK, v, a, b, y0, y1, 0.96, 0.9); for (let y = y0 + 12; y < y1; y += 4 * k) slab(s, PALE, v, a + 0.3, a + p * 0.9, y, y + 2 * k, 1.9, 1.1); }
    }
    // Round glass corners.
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let y = y0; y < y1 - 1; y += k) { const q = (m, rr, u, v) => s.skin(m, [round(rr, u, 14, a * (h + o - 2), b * (h + o - 2)), round(rr, v, 14, a * (h + o - 2), b * (h + o - 2))], { base: true }); q(chance(y, a, b) < 0.5 ? GLASS : PALE, 3.9, y + 0.7, y + k); q(TAN, 4.1, y, y + 0.72); }
  };
  body(1.5, 7, 40, false); body(0, 40, 162.1, true); block(s, TAN, flat(-h, -h, h, h), 162.1, 163.4);
  { const r = flat(-h + 2, -h + 2, h - 2, h - 2); block(s, BROWN, r, 163.4, 166.4); for (const v of edges(r)) pieces(0, v.l, 3.4, (t, _, i) => slab(s, TAN, v, t, t + 1, 158, 170 - (i % 2) * 1.5, 1.6)); }
  { const a = flat(-9, -9, 9, 9), b = flat(-12, -12, 12, 12); block(s, CAP, a, 166.4, 169.6); s.skin(CAP, [up(a, 169.6), up(b, 172), up(b, 172.7), up(flat(-7, -7, 7, 7), 174.2)], { base: true }); }
  // The street floors and the low white entrance wing with a green roof.
  block(s, INK, flat(-h, -h, h, h), 0, 7); for (const v of edges(flat(-h - 1.5, -h - 1.5, h + 1.5, h + 1.5))) { pieces(0.6, v.l, 5.4, (t) => { const p = v.at(t, 0, -0.5); s.box(TAN, p[0], p[2], 1, 1, 0, 7); }); pane(s, LIT, v, 3, v.l - 3, 4.8, 5.6, -1.4); slab(s, WHITE, v, 0, v.l, 6.4, 7.4, 0.7); }
  block(s, WHITE, flat(-34, -12, -19.6, 14), 0.1, 7.5, { base: true }); holes(s, INK, side([-34, -12], [-34, 14]), 1, 7, { floor: 5.6, pitch: 5, wide: 3.6, tall: 4 }); block(s, GREEN, flat(-33.2, -11.2, -20.4, 13.2), 7.5, 7.9); for (let i = 0; i < 5; i++) tree(s, -31 + i * 2.4, -8 + i * 4.6, 7.8, 3, [GREEN, LIGHT, SHADE], i);
  return s;
}
