// The Great Mill in Gdańsk, on the Radunia Canal.
// GUGiK's open 0.5 m surface model gives the walls, the huge roof, all 33 dormers, the end walls, both chimneys and the low house at the east end. Windows, blind arches and the brickwork of the end walls are read off open photos on Wikimedia Commons and scaled to those heights.
// u runs along the ridge from west to east, v across it toward the north, and y above the street.
// Run with: node site/scripts/art/gdansk-mill.mjs
import { ground } from "./gdansk-mariacka.mjs";
import { draw, rect, studio } from "./gdansk-mariacka-gate.mjs";
import { mix } from "./tools.mjs";

const { PI, abs, cos, sin } = Math, LOW = -3, TURN = (28.35 * PI) / 180;
const BRICK = "brick #94513a", OLD = "brick #84493a", DEEP = "brick #6b3a2d", TILE = "slate #82402f", NEW = "slate #c0562f", BOARD = "paint #3a2b25", WHITE = "paint #dcd8cd", GLASS = "glass #46535d", LEAD = "lead #6a6c6d", STONE = "stone #7f6b5d", SHADE = "paint #221e1c", OAK = "paint #43322a";
const L = 39.8, W = 26.2, MID = 13.2, RIDGE = 24.4;

function mill() {
  const at = [477000 + 242.1 + 20 * cos(TURN) - 13 * sin(TURN), 721000 + 140.7 + 20 * sin(TURN) + 13 * cos(TURN)], q = studio(at, [477242.1, 721140.7], [cos(TURN), sin(TURN)]), { k, w, p, P, s, side } = q, { flat, block, pointed } = w;
  const up = (u, v, y) => { const [e, n] = P(u, v); return [e, y, -n]; };
  const sky = (m, ...c) => { const [a, b, d] = c, n = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (n < 0) c.reverse(); for (let i = 1; i + 1 < c.length; i++) s.tri(m, c[0], c[i], c[i + 1]); };
  const both = (m, ...c) => { for (const l of [c, [...c].reverse()]) for (let i = 1; i + 1 < l.length; i++) s.tri(m, l[0], l[i], l[i + 1]); };
  /** How high the roof is. It bends and runs flatter over its last meters. */
  const S = [[-1.6, 4.8], [1, 6.7], [MID, RIDGE]], N = [[27.9, 4.7], [25.4, 6.9], [MID, RIDGE]], line = (l, v) => { const i = abs(v - MID) > abs(l[1][0] - MID) ? 0 : 1, [a, b] = [l[i], l[i + 1]]; return mix(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
  /** A window with its own low brick arch, dark bars and a frame. */
  const window = (f, [x, wide, y0, y1], wall = BRICK, frame = OAK) => { const r = p.arch(x, wide, y0, y1, 0.35); p.reveal(DEEP, f, r, 0, -0.28); p.sash(frame, GLASS, f, r, -0.28, { bars: [3, 4], wide: 0.07, thin: 0.03, posts: 1 }); p.trim(DEEP, f, p.arch(x, wide, y1 - 0.3, y1, 0.35), 0.16, 0.03, true); return r; };

  // ---- The long walls under the eaves
  const south = side([0, 0], [L, 0]), north = side([L, W], [0, W]);
  for (const f of [south, north]) {
    const xs = [3.4, 7.4, 11.4, 15.4, 19.4, 23.4, 27.4, 31.4, 35.6], ws = xs.map((x) => [x, 1.25, 2.1, 3.8]); flat(OLD, f, rect(L / 2, L, LOW, 6), 0, ws.map((x) => window(f, x))); block(DEEP, f, 0, L, 1.1, 1.3, 0, 0.1);
    for (let x = 0.8; x < L; x += 1.3) { const y = 4.55; s.bar(BOARD, f.at(x, y + 0.9, -0.1), f.at(x, y + 0.15, 1.45), 0.16); }
  }
  // ---- The roof, with rounded tiles over the ridge
  for (const [l, o] of [[S, -1], [N, 1]]) {
    for (let i = 0; i < 2; i++) sky(TILE, up(0.3, l[i][0], l[i][1]), up(L - 0.3, l[i][0], l[i][1]), up(L - 0.3, l[i + 1][0], l[i + 1][1]), up(0.3, l[i + 1][0], l[i + 1][1]));
    const [v, y] = l[0]; both(BOARD, up(0.3, v, y), up(L - 0.3, v, y), up(L - 0.3, v, y - 0.16), up(0.3, v, y - 0.16)); both(BOARD, up(0.3, v, y - 0.16), up(L - 0.3, v, y - 0.16), up(L - 0.3, v - o * 1.8, y + 0.9), up(0.3, v - o * 1.8, y + 0.9));
  }
  for (let u = 1.6; u < L - 1.4; u += 0.42) k.turned(TILE, ...P(u, MID), [[0.17, RIDGE - 0.12], [0.15, RIDGE + 0.09], [0.05, RIDGE + 0.16]], 6);
  // ---- The dormers. Each has one window, a tiled lid and dark boards that spread out onto the roof.
  const dormer = (u, v, l) => {
    const o = l === S ? 1 : -1, y0 = line(l, v) + 0.1, y1 = y0 + 1.5, f = o > 0 ? side([u - 5, v], [u + 5, v]) : side([u + 5, v], [u - 5, v]), h = 0.68; let back = 0.2; while (line(l, v + o * back) < y1 + 0.42 * back && back < 6) back += 0.05; const top = y1 + 0.42 * back;
    flat(BOARD, f, rect(5, h * 2, y0 - 0.3, y1), 0); const r = rect(5, 0.98, y0 + 0.12, y1 - 0.14); flat("paint #8d8578", f, rect(5, 1.12, y0 + 0.04, y1 - 0.06), 0.015); p.sash(WHITE, GLASS, f, r, 0.02, { bars: [2, 3], wide: 0.06, thin: 0.03 });
    const a = [f.at(5 - h - 0.12, y1 - 0.06, 0.28), f.at(5 + h + 0.12, y1 - 0.06, 0.28), f.at(5 + h + 0.3, top, -back), f.at(5 - h - 0.3, top, -back)]; both(TILE, ...a); block(BOARD, f, 5 - h - 0.12, 5 + h + 0.12, y1 - 0.14, y1 - 0.06, -0.1, 0.27);
    for (const g of [-1, 1]) { const x = 5 + g * h; both(BOARD, f.at(x, y0 - 0.3, 0), f.at(x, y1, 0), f.at(5 + g * (h + 0.3), top, -back)); both(BOARD, f.at(x + g * 0.12, y1 - 0.06, 0.28), f.at(5 + g * (h + 0.95), line(l, v + o * back * 0.55) + 0.06, -back * 0.55), f.at(5 + g * (h + 0.3), top, -back)); }
  };
  for (const [v, us] of [[0.45, [5.6, 10.2, 15, 19.8, 24.4, 29, 33.4]], [3.95, [7.8, 12.6, 17.2, 21.8, 26.5, 31]], [6.95, [14.8, 24.3]]]) for (const u of us) dormer(u, v, S);
  for (const [v, us] of [[26.2, [5.6, 10, 14.8, 19.4, 24, 28.6, 33.1]], [22.7, [7.7, 12.5, 17.1, 21.8, 26.4, 31.1]], [19.8, [10.1, 14.9, 19.5, 24.2, 28.8]]]) for (const u of us) dormer(u, v, N);

  // ---- The two end walls, a little above the roof, with a block at each foot
  const end = (east) => {
    const f = east ? side([L + 0.2, -0.6], [L + 0.2, 26.8]) : side([-0.4, 26.8], [-0.4, -0.6]), l = f.long, X = (v) => (east ? v + 0.6 : 26.8 - v), high = 0.95;
    const field = [[X(-0.6), LOW], [X(26.8), LOW], [X(26.8), 8], [X(25), 8], [X(24.9), line(N, 24.9) + high], [X(MID + 0.9), RIDGE + 0.55], [X(MID - 0.9), RIDGE + 0.55], [X(1.4), line(S, 1.4) + high], [X(1.3), 8], [X(-0.6), 8]], ring = east ? field : [...field].reverse();
    // A coping of worn tiles along the slopes, and little tiled roofs on the blocks
    for (const [a, b] of [[field[4], field[5]], [field[7], field[6]]]) { const [p0, p1] = a[0] < b[0] ? [a, b] : [b, a]; k.slab(STONE, f, [p0, p1, [p1[0], p1[1] + 0.13], [p0[0], p0[1] + 0.13]], -0.95, 0.1); }
    for (const [a, b] of [[-0.7, 1.4], [24.9, 26.9]]) { const [x0, x1] = [X(a), X(b)].sort((g, h) => g - h); block("slate #6d4136", f, x0, x1, 7.95, 8.15, -1.7, 0.12); block(BRICK, f, x0 + 0.1, x1 - 0.1, 5, 7.95, -1.6, -0.02); }
    return { f, X, l, ring, face: (holes) => { flat(BRICK, f, ring, 0, holes); const b = { at: (x, y, d) => f.at(l - x, y, -0.85 - d) }; flat(OLD, b, ring.map(([x, y]) => [l - x, y]).reverse(), 0); } };
  };
  // West: rows of small windows, a ledge, and larger openings below it
  {
    const { f, X, face } = end(false), list = [[20.1, 21.3], [17.3, 18.6]].flatMap(([a, b]) => [-1.6, 0.4, 2.3].map((o) => [X(MID - o), 0.72, a, b]));
    list.push(...[[-1.6], [2.3]].map(([o]) => [X(MID - o), 0.72, 14.4, 15.6]), ...[-6.6, -1.6, 2.3, 6.4].map((o) => [X(MID - o), 0.72, 11.5, 12.7]), ...[-6.6, -3, 2.5, 6.4].map((o) => [X(MID - o), 0.74, 9, 10.2]), ...[-10.4, -6.6, -2.6, 2.6, 6.4, 9.4].map((o) => [X(MID - o), 0.95, 5.7, 7.3]), ...[-9.6, 6.6, 10].map((o) => [X(MID - o), 1.25, 1.9, 3.6]));
    const door = p.arch(X(MID - 1.8), 2.9, LOW, 4.3, 0.45), shop = p.arch(X(MID + 4.6), 2.2, 1, 3.7, 0.4); face([...list.map((x) => window(f, x)), door, shop]); for (const r of [door, shop]) { p.reveal(DEEP, f, r, 0, -0.45); p.sash(BOARD, GLASS, f, r, -0.45, { bars: [6, 5], wide: 0.12, thin: 0.04, posts: 1 }); p.trim(DEEP, f, r, 0.24, 0.04); }
    block("slate #7b4437", f, 1, 26.4, 8.05, 8.25, 0, 0.35); s.quad("slate #7b4437", f.at(1, 8.25, 0.35), f.at(26.4, 8.25, 0.35), f.at(26.4, 8.6, 0), f.at(1, 8.6, 0));
    // Tall slim niches run up between the windows.
    for (const o of [-2.6, 1.35, 3.25]) block(DEEP, f, X(MID - o) - 0.09, X(MID - o) + 0.09, 8.7, 21.9 - abs(o) * 0.9, 0, 0.07);
    const [e, n] = P(0.45, MID + 0.1); k.square(BRICK, e, n, [[0.85, 23.5], [0.85, 26.1], [0.98, 26.2], [0.98, 26.4]], 28.35); k.square(SHADE, e, n, [[0.55, 26.38], [0.55, 26.43]], 28.35);
  }
  // East: blind pointed arches with windows in them, on both sides of the great chimney
  {
    const { f, X, face } = end(true), holes = [], CH = 13.35;
    for (const g of [-1, 1]) {
      const at2 = (o) => X(CH + g * o), arches = [[2.55, 1.25, 13.4, 21.6, [[19.2, 20.4], [16.7, 17.9], [14, 15.2]]], [4.6, 1.5, 10.9, 17.4, [[11.4, 12.7]]], [7.4, 1.3, 9.1, 13.2, []]];
      for (const [o, wide, y0, y1, ws] of arches) { const r = pointed(at2(o), wide, y0, y1, 0.95); holes.push(r); p.reveal(BRICK, f, r, 0, -0.2); const inner = { at: (x, y, d) => f.at(x, y, d - 0.2) }; flat(OLD, f, r, -0.2, ws.map(([a, b]) => window(inner, [at2(o), 0.66, a, b]))); p.trim(DEEP, f, r, 0.15, 0.05); }
      for (const [o, wide, a, b] of [[4.7, 0.72, 8.5, 9.8], [7.4, 0.95, 5.7, 7.5], [4.7, 0.85, 5.3, 7.3], [4.9, 1, 1.7, 3.2], [8, 1, 1.7, 3.2]]) holes.push(window(f, [at2(o), wide, a, b])); block(DEEP, f, Math.min(at2(3.9), at2(10.6)), Math.max(at2(3.9), at2(10.6)), 10.25, 10.5, 0, 0.12);
    }
    face(holes);
    // The chimney: a broad brick slope that narrows into a square shaft
    const ring = (v, u0, u1, h, y) => [up(u0, v - h, y), up(u1, v - h, y), up(u1, v + h, y), up(u0, v + h, y)]; s.skin(OLD, [ring(CH, 39.2, 42.7, 3.3, 9.5), ring(CH, 39.2, 42.5, 3.1, 11.8), ring(CH, 39.2, 41.5, 1.75, 17.8), ring(CH, 39.2, 40.9, 1.1, 21.6)], { cap: false }); s.skin(BRICK, [ring(CH, 39, 40.9, 1.1, 21.5), ring(CH, 39, 40.9, 1.1, 27)]); s.skin(DEEP, [ring(CH, 38.9, 41, 1.2, 27), ring(CH, 38.9, 41, 1.2, 27.3)], { base: true }); s.skin(SHADE, [ring(CH, 39.4, 40.5, 0.7, 27.29), ring(CH, 39.4, 40.5, 0.7, 27.34)]);
  }
  // ---- The low house before the east wall, with a newer orange roof
  {
    const U0 = L, U1 = 45.9, V0 = 8.9, V1 = 16.8, E = 8, plan = [[U0, V0], [U1, V0], [U1, V1], [U0, V1]];
    for (const [i, a] of plan.slice(0, 3).entries()) {
      const f = side(a, plan[i + 1]), l = f.long, xs = i === 1 ? [1.6, 4, 6.4] : [1.7, 4.4], holes = [];
      for (const x of xs) { const r = pointed(x, 1.35, 4.3, 7.3, 0.8); holes.push(r); p.reveal(BRICK, f, r, 0, -0.14); const inner = { at: (g, y, d) => f.at(g, y, d - 0.14) }, mid = i === 1 ? x === 4 : x < 2; flat(OLD, f, r, -0.14, mid ? [window(inner, [x, 0.62, 5, 6.3])] : []); }
      const lower = i === 1 ? [[4, 0.7, 2.2, 3.4]] : [[1.7, 0.7, 2.2, 3.4]]; flat(OLD, f, rect(l / 2, l, LOW, E), 0, [...holes, ...lower.map((x) => window(f, x))]); block(DEEP, f, 0, l, 3.8, 4, 0, 0.08); block(DEEP, f, 0, l, E - 0.35, E, 0, 0.16); block(LEAD, f, -0.4, l + 0.4, E - 0.02, E + 0.12, 0.3, 0.44);
    }
    const o = 0.4, [a, b, c, d] = [[U0, V0 - o], [U1 + o, V0 - o], [U1 + o, V1 + o], [U0, V1 + o]].map(([u, v]) => up(u, v, E)), t0 = up(41.7, 12.2, 12.4), t1 = up(41.7, 14.4, 12.4), g0 = up(U0, 12.2, 12.4), g1 = up(U0, 14.4, 12.4); sky(NEW, a, b, t0, g0); sky(NEW, b, c, t1, t0); sky(NEW, c, d, g1, t1); sky(LEAD, t0, t1, g1, g0); for (const [m, n] of [[b, t0], [c, t1]]) s.bar(NEW, m, n, 0.24); s.bar(LEAD, side([U1, V0], [U1, V1]).at(0.15, LOW, 0.1), side([U1, V0], [U1, V1]).at(0.15, E, 0.1), 0.12);
  }
  return { s, at, zero: ground(...at), building: "w96145708", name: "Great Mill", notes: "Drawn by site/scripts/art/gdansk-mill.mjs. The plan, the ridge at 24.4 m, the eaves, all 33 dormers, both end walls, the chimneys at 27.3 and 26.4 m and the low house at the east end are measured in GUGiK's open surface model (0.5 m, flown in 2024). Windows, blind arches and brickwork are drawn by eye from open photos on Wikimedia Commons. Parts of the end walls that trees hide in the photos mirror the visible half. The canal around the mill is left out, because the map's ground is flat there." };
}

await draw({ mill });
