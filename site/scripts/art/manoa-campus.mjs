// More buildings of the university at Mānoa: Kennedy Theatre, Jefferson Hall, Hale Mānoa, the Center for Korean Studies, Bachman Hall, Bilger Hall and Hamilton Library.
// Outlines, roofs and floors are measured in the 2020 USGS laser scan. Fronts follow the photos named in `notes`.
import { mix } from "./london-kit.mjs";
import { GLASS, around, belt, build, place, post, rail, rect, side, slab, spread, walls, windows } from "./honolulu-kit.mjs";
import { shape } from "./tools.mjs";
import { roof as tiles } from "./seoul.mjs";

const WHITE = "concrete #e9e4d8", SHADE = "concrete #cfc8b8", ROOF = "concrete #bdb8ab", FLOOR = "stone #c4b594", DOOR = "paint #6a3524", IRON = "metal #33332f", BRICK = "brick #9a5138", DEEP = "paint #4b4a45", LAWN = "lawn #6d8a45";
const both = [-1, 1];

// ---------- Kennedy Theatre ----------
function kennedy(d) {
  const g = 30, W = -9, E = 30.8, S = -19.8, N = 18.3, low = 40.2, top = 42.6, sides = [-14.2, 12.7], wall = 15, floor = 33.2;
  slab(d, WHITE, rect(W, E, S, N), low + 1.1, top); belt(d, rect(W, E, S, N), low, low + 1.1, 0, WHITE); d.k.lid(ROOF, rect(W + 0.5, E - 0.5, S + 0.5, N - 0.5), top + 0.02);
  // A rim hangs below the roof's edge, and beams run between its two long sides.
  for (const f of around(rect(W, E, S, N))) d.curb(WHITE, f, 0, f.long, low, low + 1.15, -0.45, 0);
  for (let u = W + 2; u < E - 0.6; u += 2.2) { d.box(SHADE, u - 0.2, u + 0.2, S + 0.4, N - 0.4, low + 0.15, low + 1.12); d.k.lid(SHADE, rect(u - 0.2, u + 0.2, S + 0.4, N - 0.4), low + 0.15, true); }
  // Two girders carry them, each on three piers in the open and more along the wall.
  for (const v of sides) {
    d.box(WHITE, W, E - 1.2, v - 0.6, v + 0.6, low - 1.9, low + 0.16); d.k.lid(SHADE, rect(W, E - 1.2, v - 0.6, v + 0.6), low - 1.9, true);
    for (const e of both) d.box(WHITE, E - 3, E - 0.9, v + e * 0.8 - 0.2, v + e * 0.8 + 0.2, low - 1.2, low - 0.5);
    for (const u of [25, 16, 8.5, 1, -6.5]) post(d, WHITE, u, v, 1.1, 1.3, g - 2, low - 1.8);
  }
  // The hall behind them: plain panels, and glass and doors under the balcony.
  for (const f of [side([W, sides[0] + 0.25], [wall, sides[0] + 0.25]), side([wall, sides[1] - 0.25], [W, sides[1] - 0.25])]) { d.pane(WHITE, f, 0, f.long, g - 2, low + 0.2, 0); for (let s = 1.9; s < f.long; s += 3.75) d.pane(SHADE, f, s - 0.05, s + 0.05, g, low - 1.9, 0.02); }
  const front = side([wall, sides[0] + 0.25], [wall, sides[1] - 0.25]), l = front.long, ledge = 24;
  d.front(front, 0, l, g - 2, low + 0.2, [windows(d, [g, g + 2.4], 1.9, spread(l / 2, 5, 3.4), { cols: 2, rows: 1, glass: DOOR, sill: false }), windows(d, [g + 1, g + 2.4], 1.6, [2, l - 2], { cols: 1, rows: 1, sill: false }), windows(d, [floor + 0.3, floor + 2.9], 2.6, spread(l / 2, 5, 4), { cols: 3, rows: 1, sill: false })], { m: WHITE });
  const deck = rect(wall, ledge, sides[0] + 0.6, sides[1] - 0.6);
  slab(d, WHITE, deck, floor, floor + 1.15); d.k.lid(FLOOR, deck, floor + 1.17);
  // The balcony's rail is a row of square holes.
  around(deck).forEach((f, i) => { if (i === 3) return; d.curb(WHITE, f, 0, f.long, floor + 1.95, floor + 2.2, -0.3, 0); const n = Math.round(f.long / 0.95); for (let j = 0; j <= n; j++) { const s = (f.long * j) / n; d.curb(WHITE, f, Math.max(0, s - 0.14), Math.min(f.long, s + 0.14), floor + 1.15, floor + 1.96, -0.28, -0.02); } });
  { const f = around(deck)[1], c = f.long / 2; for (let i = 0; i < 20; i++) { const s = c - 5.6 + i * 0.58; if ([4, 7, 15].includes(i)) continue; d.block(DEEP, f, s, s + 0.36, floor + 0.4, floor + 0.8, 0, 0.04); } }
  // The round stair beside the hall, and the paved porch.
  d.k.turned(WHITE, 11, sides[0] - 2.2, [[3, g - 2], [3, low - 1.95]], 28);
  d.box(FLOOR, wall - 0.5, E - 1, S + 1, N - 1, g - 1.5, g + 0.05);
  // The tower over the stage, and the low rooms behind it.
  slab(d, WHITE, rect(-12, W, -15, 13.5), 37.5, 42.5); walls(d, WHITE, rect(-12, W, -15, 13.5), g - 2, 37.5);
  const tower = rect(-25.6, -11.9, -12.3, 11.5); d.prism(WHITE, ROOF, tower, g - 2, 53.5); belt(d, tower, 53.1, 53.9, 0.12, WHITE);
  for (const f of around(tower)) for (let s = 3.4; s < f.long - 1; s += 3.4) d.pane(SHADE, f, s - 0.04, s + 0.04, 40, 53, 0.02);
  const back = rect(-32.1, -12, -30.9, 30.1); d.prism(WHITE, ROOF, back, g - 2, 39.7); for (const f of around(back)) { d.curb(WHITE, f, 0, f.long, 39.7, 40.3, -0.3, 0); const n = Math.max(2, Math.round(f.long / 6)); for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * f.long; d.dress(f, { u0: s - 1, u1: s + 1, y0: 33.6, y1: 34.8 }, 0, { frame: 0.1, sill: false, m: SHADE }); d.pane(GLASS, f, s - 1, s + 1, 33.6, 34.8, 0.03); } }
}

// ---------- Jefferson Hall ----------
function jefferson(d) {
  const W = -19.7, E = 19.5, S = -33, N = 31.7, floor = 30.42, plan = rect(W, E, S, N), inner = rect(W + 4.6, E - 4.6, S + 4.6, N - 4.6), hall = rect(W + 7.8, E - 7.8, S + 7.4, N - 7.4);
  slab(d, WHITE, plan, 41, 43); d.k.lid(ROOF, rect(W + 0.4, E - 0.4, S + 0.4, N - 0.4), 42.5); for (const f of around(plan)) d.pane(WHITE, side(f.plan(f.long, -0.4), f.plan(0, -0.4)), 0.4, f.long - 0.4, 42.5, 43, 0);
  // A dark ribbon of windows between two pale bands.
  const ribbon = rect(W + 0.9, E - 0.9, S + 0.9, N - 0.9); walls(d, GLASS, ribbon, 39.3, 41); for (const f of around(ribbon)) d.row(IRON, f, 0, f.long, 1.2, 0.09, 39.3, 41, 0, 0.1);
  slab(d, WHITE, rect(W + 0.2, E - 0.2, S + 0.2, N - 0.2), 37.95, 39.3, SHADE);
  // The ends of the beams step back twice, as in a Japanese bracket.
  for (const f of around(plan)) { const n = Math.round((f.long - 2) / 1.25); for (let i = 0; i <= n; i++) { const s = 1 + ((f.long - 2) * i) / n; for (const [z0, z1, o] of [[37.5, 37.97, 0.05], [37.1, 37.5, -0.45]]) { d.block(WHITE, f, s - 0.2, s + 0.2, z0, z1, -4.7, o); d.face(SHADE, [0, -1, 0], f.at(s - 0.2, z0, -4.7), f.at(s + 0.2, z0, -4.7), f.at(s + 0.2, z0, o), f.at(s - 0.2, z0, o)); } } }
  for (const f of around(inner)) {
    d.curb(WHITE, f, -0.9, f.long + 0.9, 35.8, 37.12, -0.9, 0); d.face(SHADE, [0, -1, 0], f.at(-0.9, 35.8, -0.9), f.at(f.long + 0.9, 35.8, -0.9), f.at(f.long + 0.9, 35.8, 0), f.at(-0.9, 35.8, 0));
    // Pairs of piers, joined by a slim arch at the top.
    const n = Math.round(f.long / 7); for (let i = 0; i <= n; i++) { const s = (f.long * i) / n; for (const e of both) d.curb(WHITE, f, s + e * 0.75 - 0.3, s + e * 0.75 + 0.3, floor - 1, 35.8, -0.9, 0); d.curb(WHITE, f, s - 0.45, s + 0.45, 35.1, 35.8, -0.85, -0.05); }
  }
  slab(d, WHITE, hall, 36.5, 37.9, SHADE);
  around(hall).forEach((f, i) => {
    const n = Math.round(f.long / 7), step = f.long / n; d.pane(WHITE, f, 0, f.long, floor - 1, 36.6, 0);
    for (let j = 0; j < n; j++) { const c = step * (j + 0.5), door = i === 3 && j % 2 === 1; d.pane(DEEP, f, c - 2.6, c + 2.6, floor + 0.9, 34.4, 0.02); d.row(WHITE, f, c - 2.6, c + 2.6, 0.42, 0.14, floor + 0.9, 34.4, 0.03, 0.12); d.block(WHITE, f, c - 2.75, c + 2.75, floor + 0.75, floor + 0.92, 0, 0.18); if (door) { d.block(DOOR, f, c - 1.1, c + 1.1, floor + 0.5, 34.4, 0, 0.16); d.steps(f, c - 1.5, c + 1.5, floor, floor + 0.5, 0.1, 0.35, BRICK); } }
  });
  // The terrace. On the garden side it stands on arches, wide and narrow by turns.
  const t = [[W + 1, -39], [21.8, -39], [21.8, N - 1], [W + 1, N - 1]]; d.k.lid(FLOOR, t, floor);
  around(t).forEach((f, i) => {
    if (i !== 1) return d.pane(WHITE, f, 0, f.long, 25, floor, 0);
    const n = 8, step = f.long / n, holes = []; for (let j = 0; j < n; j++) { holes.push({ u0: j * step + 0.6, u1: j * step + 6.1, y0: 24.5, y1: 28.9, arch: true, rise: 2.7, deep: 0.8, fill: (h, e) => { d.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, e); d.row(IRON, f, h.u0, h.u1, 1.4, 0.08, h.y0, h.y1, e, e + 0.05); } }); holes.push({ u0: j * step + 6.9, u1: j * step + step - 0.2, y0: 24.5, y1: 28.3, arch: true, deep: 0.8, fill: (h, e) => d.pane(DEEP, f, h.u0, h.u1, h.y0, h.y1, e) }); }
    d.wall(WHITE, f, 0, f.long, 24.5, floor - 0.3, 0, holes); d.band(f, 0, f.long, floor - 0.35, floor, 0.12, WHITE);
  });
  { const f = around(t)[1]; d.balustrade(f, 0, f.long, floor, floor + 0.95, { m: WHITE, every: step8(f.long), gap: 0.5 }); const g = around(t)[0]; d.balustrade(g, 18, g.long, floor, floor + 0.95, { m: WHITE, every: 5, gap: 0.5 }); }
}
/** Ways under the eaves on all four sides of a plan, each `w` wide. People can only leave a way at its ends, so one across each corner leads from side to side. It has to come first. */
function ring([[u0, v0], , [u1, v1]], w, high) {
  const h = w / 2, arms = [[[u0 + h, v0], [u0 + h, v1]], [[u1 - h, v0], [u1 - h, v1]], [[u0, v0 + h], [u1, v0 + h]], [[u0, v1 - h], [u1, v1 - h]]];
  const corners = [[u0 + h, v0 + h, 1], [u1 - h, v1 - h, 1], [u1 - h, v0 + h, -1], [u0 + h, v1 - h, -1]].map(([u, v, s]) => [w * Math.SQRT2, high, [u - 0.7 * w, v + 0.7 * w * s], [u + 0.7 * w, v - 0.7 * w * s]]);
  return [...corners, ...arms.map(([p, q]) => [w, high, p, q])];
}
const step8 = (l) => l / 8;

// ---------- Hale Mānoa ----------
function hale(d) {
  const W = -31.6, E = 36.6, S = -8.5, N = 7.1, base = 31.4, fl = 2.88, n = 17, end = 1.6, plan = rect(W, E, S, N), step = (E - W - 2 * end) / n;
  d.k.lid(ROOF, plan, 63.8); belt(d, plan, 65.4, 65.52, 0.05, WHITE); for (const f of around(plan)) d.curb(WHITE, f, 0, f.long, base + 11 * fl, 65.5, -0.3, 0);
  for (const [a, b, z] of [[-18, -9, 66.7], [12, 22, 66.7]]) d.prism(WHITE, ROOF, rect(a, b, -3.5, 3), 63.8, z);
  for (const i of [1, 3]) { const f = around(plan)[i]; d.pane(WHITE, f, 0, f.long, 22, base + 11 * fl, 0); for (let j = 1; j < 12; j++) d.pane(SHADE, f, 0, f.long, base + j * fl - 0.03, base + j * fl + 0.03, 0.02); }
  for (const f of [around(plan)[0], around(plan)[2]]) {
    for (const [a, b] of [[0, end], [f.long - end, f.long]]) d.pane(WHITE, f, a, b, 22, base + 11 * fl, 0);
    for (let j = 0; j < 11; j++) {
      // Counting from the top, the second floor of every three is an open gallery.
      const y = base + j * fl, open = (10 - j) % 3 === 1, deep = open ? 1.9 : 0.75;
      d.pane(WHITE, f, end, f.long - end, y - 0.02, y + 0.42, 0);
      const back = side(f.plan(end, -deep), f.plan(f.long - end, -deep)); d.pane(open ? SHADE : WHITE, back, 0, back.long, y + 0.4, y + fl, 0);
      d.face(WHITE, [0, 1, 0], f.at(end, y + 0.42, 0), f.at(f.long - end, y + 0.42, 0), f.at(f.long - end, y + 0.42, -deep), f.at(end, y + 0.42, -deep)); d.face(SHADE, [0, -1, 0], f.at(end, y + fl - 0.02, 0), f.at(f.long - end, y + fl - 0.02, 0), f.at(f.long - end, y + fl - 0.02, -deep), f.at(end, y + fl - 0.02, -deep));
      const k = open ? n : n * 2, w = (f.long - 2 * end) / k;
      for (let i = 0; i <= k; i++) { const s = end + i * w; d.block(WHITE, f, Math.max(0, s - 0.17), Math.min(f.long, s + 0.17), y + 0.4, y + fl, -deep, 0); }
      for (let i = 0; i < k; i++) { const s = i * w; d.pane(open ? DEEP : GLASS, back, s + 0.35, s + w - 0.35, y + (open ? 0.5 : 1.25), y + fl - 0.3, 0.02); if (!open) { d.pane(SHADE, back, s + 0.35, s + w - 0.35, y + 0.95, y + 1.25, 0.03); d.pane(IRON, back, s + w / 2 - 0.03, s + w / 2 + 0.03, y + 1.25, y + fl - 0.3, 0.04); } }
      if (open) { d.curb(WHITE, f, end, f.long - end, y + 1.12, y + 1.34, -0.25, 0); d.row(WHITE, f, end, f.long - end, 0.62, 0.2, y + 0.42, y + 1.13, -0.25, -0.03); }
    }
    // The ground floor stands back behind its posts.
    const g = side(f.plan(end, -2.2), f.plan(f.long - end, -2.2)); d.front(g, 0, g.long, 22, base, [windows(d, [28.6, 30.8], step * 0.8, spread(g.long / 2, n, step), { cols: 3, rows: 1, sill: false })], { m: SHADE });
    d.face(SHADE, [0, -1, 0], f.at(end, base, 0), f.at(f.long - end, base, 0), f.at(f.long - end, base, -2.2), f.at(end, base, -2.2)); for (let i = 0; i <= n; i++) d.block(WHITE, f, Math.max(0, end + i * step - 0.25), end + i * step + 0.25, 22, base, -0.7, 0);
  }
  d.k.lid(FLOOR, plan, 27.9);
}

// ---------- Center for Korean Studies ----------
const TILE = "slate #59616b", JADE = "paint #2f7266", RED = "paint #7a3a30", LATTICE = "paint #1f8f7c", STONE = "stone #b9b0a0";
/** A row of red posts with green lattice doors between them, a band of small windows and brackets under the eaves. */
function bay(d, f, n, floor, eave, { lattice = LATTICE } = {}) {
  const step = f.long / n; d.pane(RED, f, 0, f.long, floor, eave, 0);
  for (let i = 0; i < n; i++) {
    const a = i * step + 0.42, b = (i + 1) * step - 0.42, k = Math.max(2, Math.round((b - a) / 1.05)), w = (b - a) / k;
    for (let j = 0; j < k; j++) { const s = a + j * w; for (const [z0, z1, bars] of [[floor + 0.35, mix(floor, eave, 0.52), 6], [mix(floor, eave, 0.58), mix(floor, eave, 0.7), 2]]) { d.block(lattice, f, s + 0.05, s + w - 0.05, z0, z1, 0, 0.07); d.row(JADE, f, s + 0.1, s + w - 0.1, w / 5, 0.03, z0 + 0.1, z1 - 0.1, 0.07, 0.1); for (let q = 1; q <= bars; q++) { const z = mix(z0, z1, q / (bars + 1)); d.pane(JADE, f, s + 0.1, s + w - 0.1, z - 0.015, z + 0.015, 0.1); } } }
  }
  d.block(JADE, f, 0, f.long, mix(floor, eave, 0.74), mix(floor, eave, 0.8), 0, 0.2);
  for (let i = 0; i <= n; i++) {
    const s = i * step, [x, , z] = f.at(s, 0, 0); d.k.turned(RED, x, -z, [[0.34, floor - 0.3], [0.32, eave - 1.1]], 10); d.k.turned(STONE, x, -z, [[0.5, floor - 1.5], [0.45, floor + 0.05]], 10);
    for (const [y, o, w] of [[1.25, 0.5, 0.45], [0.95, 0.85, 0.8], [0.62, 1.2, 1.15], [0.35, 1.5, 0.6]]) d.block(JADE, f, s - w / 2, s + w / 2, eave - y, eave - y + 0.24, -0.1, o);
  }
  d.row(JADE, f, 0, f.long, 0.75, 0.32, eave - 0.6, eave - 0.2, 0, 0.7);
}
function korea(d) {
  const floor = 33.6, cu = 7.3, cv = 0.1, wide = 22.2, long = 41, eave = 40.8, s = shape();
  tiles(s, long, wide, eave, 47.9, true); place(d, recolor(s), cu, cv, 90);
  const hall = rect(cu - 8.3, cu + 8.3, cv - 17.6, cv + 17.6); d.prism(STONE, STONE, rect(cu - 9.2, cu + 9.2, cv - 18.5, cv + 18.5), 30.5, floor);
  around(hall).forEach((f, i) => bay(d, f, i % 2 ? 7 : 3, floor, eave));
  rafters(d, hall, eave, 2.6);
  // Steps to the door in the middle of the west side.
  const west = side([cu - 9.2, cv + 1.7], [cu - 9.2, cv - 1.7]); d.steps(west, 0, west.long, 32.4, floor, 0, 0.34, STONE);
  // The six-sided pavilion: a room with a red balcony, raised on posts.
  const pu = -16, pv = 9, ring = (r, z) => Array.from({ length: 6 }, (_, i) => { const a = ((i * 60 + 30) * Math.PI) / 180; return [pu + r * Math.cos(a), pv + r * Math.sin(a), z]; }), hex = (r) => ring(r).map(([u, v]) => [u, v]), up = 35.4;
  for (const [u, v] of hex(4.2)) { d.k.turned(STONE, u, v, [[0.45, 30.5], [0.34, up - 0.4]], 10); }
  slab(d, JADE, hex(5.2), up - 0.45, up); for (const f of around(hex(4))) bay(d, f, 1, up, 39.6);
  for (const f of around(hex(5.1))) { d.curb(RED, f, 0, f.long, up + 0.85, up + 0.97, -0.12, 0); d.curb(RED, f, 0, f.long, up + 0.05, up + 0.5, -0.08, -0.02); d.row(RED, f, 0, f.long, 0.6, 0.09, up, up + 0.9, -0.1, -0.02); }
  d.k.turned(STONE, pu, pv, [[2, 30.5], [2, up - 0.4]], 6);
  const lift = (t, i, j, n) => 39.9 + (44 - 39.9) * t ** 1.5 + 0.75 * Math.abs((2 * j) / n - 1) ** 4 * (1 - t), n = 8;
  const level = (t, dy = 0) => { const c = hex(mix(6.7, 0.25, t)); return c.flatMap((p, i) => Array.from({ length: n }, (_, j) => { const q = c[(i + 1) % 6]; return [mix(p[0], q[0], j / n), lift(t, i, j, n) + dy, -mix(p[1], q[1], j / n)]; })); };
  d.k.s.skin(JADE, [level(0, -0.35), level(0, -0.14)], { cap: false, base: true }); d.k.s.skin(TILE, [level(0, -0.14), ...[0, 0.2, 0.45, 0.7, 1].map((t) => level(t))]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) { const m = j ? 0.09 : 0.24; for (const [a, b] of [[0, 0.2], [0.2, 0.45], [0.45, 0.7], [0.7, 1]]) d.k.s.bar(TILE, level(a)[i * n + j], level(b)[i * n + j], m); }
  d.k.turned(TILE, pu, pv, [[0.45, 43.9], [0.55, 44.2], [0.2, 44.5], [0.28, 44.8], [0.02, 45.1]], 8);
}
/** Seoul's roof in this building's own colors. */
function recolor(s) { const t = shape(); for (const [m, p] of s.sets) { const to = m.startsWith("slate") ? TILE : m.startsWith("stone") ? "slate #6d757e" : m.includes("924337") ? "paint #a14a3a" : JADE; for (let i = 0; i < p.length; i += 9) t.tri(to, p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9)); } return t; }
function rafters(d, plan, z, out) { for (const f of around(plan)) d.row(JADE, f, -out * 0.8, f.long + out * 0.8, 0.55, 0.16, z - 0.42, z - 0.22, 0, out); }

// ---------- Bachman Hall ----------
function bachman(d) {
  const g = 20.4, floor = 23, TAN = "stucco #cbb497", CREAM = "concrete #e4dccb", EAVE = "paint #7b5542", GRILL = "concrete #d3cabb";
  // The tall hall: a flat roof on slim square posts, with walls well behind them.
  const flat = (u0, u1, v0, v1, z, posts, inset, low = floor) => {
    const p = rect(u0, u1, v0, v1); slab(d, CREAM, p, z - 0.75, z); belt(d, p, z - 0.12, z + 0.08, 0.06, EAVE);
    const q = rect(u0 + inset, u1 - inset, v0 + inset, v1 - inset); walls(d, TAN, q, g - 2, z - 0.7);
    around(p).forEach((f, i) => { const k = Math.max(1, Math.round(f.long / posts)); for (let j = 0; j <= k; j++) d.curb(CREAM, f, 0.1 + ((f.long - 0.9) * j) / k, 0.8 + ((f.long - 0.9) * j) / k, g - 2, z - 0.7, -0.8, -0.1); }); return q;
  };
  const tall = flat(8.3, 22, -32.5, 34, 29, 5.5, 2.2);
  around(tall).forEach((f) => { const k = Math.round(f.long / 5.3), s = f.long / k; for (let j = 0; j < k; j++) { const a = j * s + 0.5, b = (j + 1) * s - 0.5; d.pane(GLASS, f, a, b, floor + 0.7, 25.4, 0.03); d.row(CREAM, f, a, b, 1.1, 0.08, floor + 0.7, 25.4, 0.03, 0.09); d.pane(GRILL, f, a, b, 26, 28.1, 0.03); d.row(TAN, f, a, b, 0.4, 0.12, 26, 28.1, 0.03, 0.12); for (let y = 26.3; y < 28; y += 0.4) d.pane(TAN, f, a, b, y - 0.05, y + 0.05, 0.1); } });
  // The ring around the garden court, open to it on all sides.
  const out = rect(-20, 8.3, -11, 17), court = rect(-14, 2.5, -5.5, 11), hole = [...court].reverse();
  d.deck(ROOF, out, [court], 28.2); for (const f of [...around(out).filter((_, i) => i !== 1), ...around(hole)]) d.curb(CREAM, f, 0, f.long, 27.4, 28.25, -0.35, 0);
  for (const [a, b, c, e] of [[-20, 8.3, -11, -5.5], [-20, 8.3, 11, 17], [-20, -14, -5.5, 11], [2.5, 8.3, -5.5, 11]]) d.k.lid(CREAM, rect(a, b, c, e), 27.42, true);
  for (const f of around(hole)) { const k = Math.round(f.long / 4.1); for (let j = 0; j <= k; j++) d.curb(CREAM, f, (f.long - 0.5) * (j / k), (f.long - 0.5) * (j / k) + 0.5, g - 1, 27.5, -0.5, 0); }
  around(out).forEach((f, i) => { if (i === 1) return; const k = Math.round(f.long / 4.7); for (let j = 0; j <= k; j++) d.curb(CREAM, f, (f.long - 0.7) * (j / k), (f.long - 0.7) * (j / k) + 0.7, g - 2, 27.5, -0.7, 0); const w = side(f.plan(0.8, -2.6), f.plan(f.long - 0.8, -2.6)); if (i !== 3) { d.pane(TAN, w, 0, w.long, g - 2, 27.5, 0); d.pane(GLASS, w, 1, w.long - 1, 24, 26.4, 0.03); d.row(CREAM, w, 1, w.long - 1, 1.3, 0.09, 24, 26.4, 0.03, 0.1); } });
  d.k.lid(FLOOR, rect(-20, 8.3, -11, 17), floor - 0.02); d.k.lid(LAWN, court, floor); for (const f of around(out)) d.pane("concrete #9a9d98", f, 0, f.long, g - 2, floor, 0);
  // The low wings, with galleries in front.
  for (const [u0, u1, v0, v1] of [[-25.8, 8.3, 17, 29], [-18.5, 6, -23.3, -11], [22, 27, -12, 0]]) {
    const p = rect(u0, u1, v0, v1); d.prism(EAVE, "concrete #a59a8b", p, 24.7, 25.1); d.k.lid(CREAM, p, 24.7, true); const q = rect(u0 + 1.7, u1 - 0.3, v0 + 1.7, v1 - 1.7);
    walls(d, TAN, q, g - 2, 24.7); around(q).forEach((f) => { const k = Math.max(1, Math.round(f.long / 3.6)), s = f.long / k; for (let j = 0; j < k; j++) d.dress(f, { u0: s * (j + 0.5) - 0.9, u1: s * (j + 0.5) + 0.9, y0: 21.9, y1: 23.8 }, 0, { frame: 0.08, sill: false, m: CREAM }), d.pane(GLASS, f, s * (j + 0.5) - 0.9, s * (j + 0.5) + 0.9, 21.9, 23.8, 0.03); });
    around(p).forEach((f) => { const k = Math.max(1, Math.round(f.long / 3.6)); for (let j = 0; j <= k; j++) d.curb(CREAM, f, 0.1 + (f.long - 0.5) * (j / k), 0.4 + (f.long - 0.5) * (j / k), g - 2, 24.75, -0.45, -0.15); });
  }
  // The terrace and the steps on the west side.
  const t = rect(-24, -20, -4, 12); d.prism("concrete #9a9d98", FLOOR, t, g - 2, floor); const f = side([-24, 8.5], [-24, -0.5]); d.steps(f, 0, f.long, g, floor, 0, 0.36, "stone #b3ab9c"); for (const s of [0.3, f.long - 0.3]) rail(d, IRON, [...f.plan(s, 0.2), floor], [...f.plan(s, 5), g]);
}

// ---------- Bilger Hall ----------
function bilger(d) {
  const g = 24, eave = 37.4, CREAM = "concrete #ddd3c0", PANEL = "concrete #c9bda8", LOUVER = "glass #333a3a", levels = [[24.9, 27.6], [29.1, 31.8], [33.3, 36]];
  /** A wing with long bands of louvered windows between piers. */
  const wing = (plan, top, { blind = [], from = 0, entrance } = {}) => {
    d.prism(CREAM, ROOF, plan, g - 2, top); for (const f of around(plan)) d.curb(CREAM, f, 0, f.long, top, top + 0.35, -0.3, 0); belt(d, plan, top - 0.3, top + 0.02, 0.35, CREAM);
    around(plan).forEach((f, i) => {
      if (blind.includes(i) || f.long < 3) return; const k = Math.max(1, Math.round(f.long / 4.6)), s = f.long / k;
      for (const [y0, y1] of levels.filter((l) => l[1] < top).slice(from)) {
        for (let j = 0; j < k; j++) { const a = j * s + 0.32, b = (j + 1) * s - 0.32; if (entrance === i && y0 < 26 && Math.abs((a + b) / 2 - f.long / 2) < 4) continue; d.pane(LOUVER, f, a, b, y0, y1, 0.02); d.row(CREAM, f, a, b, (b - a) / 3, 0.07, y0, y1, 0.02, 0.1); for (let q = 1; q < 6; q++) { const z = mix(y0, y1, q / 6); d.block("metal #5a605c", f, a, b, z - 0.03, z + 0.03, 0.03, 0.09); } d.block(PANEL, f, a, b, y0 - 0.14, y0, 0, 0.18); }
        for (let j = 0; j <= k; j++) d.block(CREAM, f, Math.max(0, j * s - 0.32), Math.min(f.long, j * s + 0.32), y0 - 0.2, y1 + 0.2, 0, 0.14);
      }
      if (entrance === i) { const c = f.long / 2; d.block(PANEL, f, c - 3.6, c + 3.6, g - 1, 28.9, 0, 0.5); for (const e of [-1, 0, 1]) { d.pane("glass #23292a", f, c + e * 2 - 0.8, c + e * 2 + 0.8, g, 27.9, 0.52); } d.block(CREAM, f, c - 3.9, c + 3.9, 28.9, 29.3, 0, 0.7); d.steps(f, c - 3.4, c + 3.4, g - 0.3, g + 0.1, 0.5, 0.4, PANEL); }
    });
  };
  wing(rect(-30, 30, 16.5, 31.5), 37.7, { entrance: 2 }); wing(rect(-33, -5, 1.5, 16.5), 37.7, { blind: [2] }); wing(rect(-17, 17.5, -21, 1.5), 37.7, { blind: [2] });
  wing(rect(-30, -17, -20, 1), 33, { blind: [1] }); wing(rect(17.5, 30, -21, 2), 33, { blind: [3] }); wing(rect(-17, -5, -32, -21), 33, { blind: [2] });
  for (const [u, v, w, h] of [[-12, 24, 5, 2.4], [8, 25, 7, 1.8], [2, -10, 6, 2.2], [-8, -6, 4, 1.6]]) d.prism(PANEL, ROOF, rect(u - w / 2, u + w / 2, v - 2, v + 2), 37.7, 37.7 + h);
  for (let i = 0; i < 6; i++) d.k.turned("metal #b9bab4", -2 + i * 1.6, 28, [[0.28, 37.7], [0.28, 39.6], [0.4, 39.7], [0.4, 40]], 8);
}

// ---------- Hamilton Library ----------
function hamilton(d) {
  const g = 25.5, PALE = "concrete #e3ddd0", BAND = "concrete #d2cbbc", GAP = "glass #3a4042";
  /** Tall pale panels with dark gaps between them, under a thin wide roof on rows of beam ends. */
  const block = (plan, top, { pitch = 2.9, gap = 0.62, wide = 1.3, base = 3.2 } = {}) => {
    d.prism(GAP, null, plan, g - 2, top - 0.9); for (const f of around(plan)) { const n = Math.max(1, Math.round(f.long / pitch)), s = f.long / n; for (let i = 0; i < n; i++) d.block(PALE, f, i * s + gap / 2, (i + 1) * s - gap / 2, g + base, top - 1.7, 0, 0.35); d.block(PALE, f, 0, f.long, g - 2, g + 0.9, 0, 0.2); d.block(BAND, f, 0, f.long, g + base - 0.35, g + base, 0, 0.5); d.row(BAND, f, 0, f.long, s / 2, 0.3, top - 1.45, top - 0.7, 0, wide - 0.15); d.row(PALE, f, 0, f.long, s, 0.4, g + 0.9, g + base - 0.3, 0, 0.3); }
    const big = plan.map(([u, v]) => [u + wide * Math.sign(u - mean(plan, 0)), v + wide * Math.sign(v - mean(plan, 1))]); slab(d, PALE, big, top - 0.7, top, BAND); d.k.lid(ROOF, big, top + 0.02);
  };
  const mean = (p, i) => p.reduce((t, q) => t + q[i], 0) / p.length;
  block(rect(-4.8, 48.2, 0.2, 53.8), 46);
  block(rect(-4.6, 47.6, -53.6, -1.8), 35, { base: 3.4 }); const up = rect(2, 42, -46.5, -3); d.prism(GAP, null, up, 35, 38.2); for (const f of around(up)) d.row(PALE, f, 0, f.long, 2.2, 1.5, 35, 38.1, 0, 0.2); slab(d, PALE, rect(0.8, 43.2, -47.7, -1.8), 38.2, 38.8, BAND);
  d.prism(PALE, ROOF, rect(-16, -4.8, -41, -1), g - 2, 31); { const f = side([-16, -1], [-16, -41]); for (let i = 0; i < 10; i++) d.pane(GAP, f, i * 4 + 0.6, i * 4 + 3.4, g + 0.6, 30, 0.02); d.block(BAND, f, 0, f.long, 30.6, 31.1, 0, 0.6); }
  // The newer wing to the northwest is a plain block with rows of windows.
  const late = rect(-57, -13, 12.5, 58); d.prism(PALE, ROOF, late, g - 2, 48); for (const f of around(late)) { d.curb(PALE, f, 0, f.long, 48, 48.8, -0.3, 0); for (let z = g + 1.4; z < 46; z += 3.7) d.pane(GAP, f, 1.2, f.long - 1.2, z, z + 1.7, 0.03); }
  d.prism(BAND, ROOF, rect(14, 28, 18, 34), 46, 49.6); d.prism(BAND, ROOF, rect(4, 11, 36, 44), 46, 48.4);
}

const commons = (name) => `https://commons.wikimedia.org/wiki/File:${name}`;
const note = "Roofs, heights and floors come from the 2020 laser scan of the US Geological Survey. ";
await build([
  { id: "kennedy-theatre", building: "w230066551", name: "Kennedy Theatre", mid: [2591, 146], draw: kennedy, ways: [[12, 2.9, [28, -13], [28, 11]]], floors: [[rect(14.5, 29.8, -18.8, 17.3), 30.05]], notes: `${note}The front follows the photo on https://manoa.hawaii.edu/campus-environments/kennedy-theater/. The back of the building, the number of beams and the colors are estimated.` },
  { id: "jefferson-hall", building: "w230066547", name: "Jefferson Hall", mid: [2681, 149], draw: jefferson, ways: ring(rect(-20.5, 20.3, -33.8, 32.5), 5.2, 5), floors: [[rect(-18.7, 21.8, -39, 30.7), 30.42]], notes: `${note}The fronts follow the photos on https://manoa.hawaii.edu/campus-environments/jefferson-hall/ and ${commons("JeffersonHall-wide.JPG")}. The number of beams and piers is estimated, and the two stone lions at the door are left out.` },
  { id: "hale-manoa", building: "w230066565", name: "Hale Mānoa", mid: [2662, 27], draw: hale, notes: `${note}The front follows ${commons("HaleManoa-wide.JPG")}. The number of bays, the ground floor and the colors are estimated.` },
  { id: "korean-studies", building: "r6682316", name: "Center for Korean Studies", mid: [2674, 352], draw: korea, notes: `${note}The fronts follow the photos on https://manoa.hawaii.edu/koreanstudies/about/buildings/. The painted patterns are left out, and the doors, brackets and colors are simplified.` },
  { id: "bachman-hall", building: "w315988972", name: "Bachman Hall", mid: [2076, -85], draw: bachman, notes: `${note}The front follows the photo on https://manoa.hawaii.edu/campus-environments/bachman-hall/. The other sides, the garden court and the colors are estimated.` },
  { id: "bilger-hall", building: "w230066573", name: "Bilger Hall", mid: [2424, 157], draw: bilger, notes: `${note}The front follows the photos on https://manoa.hawaii.edu/campus-environments/bilger-hall/. The other sides, the equipment on the roof and the colors are estimated.` },
  { id: "hamilton-library", building: "w31810981", name: "Hamilton Library", mid: [2450, 303], draw: hamilton, notes: `${note}The panels and the roof follow a photo of 1971 on https://scalar.usc.edu/works/wayne-thom/university-of-hawaii-library-honolulu-1971. The number of panels, the roof boxes and the colors are estimated. The newer wing is only a plain block.` },
]);
