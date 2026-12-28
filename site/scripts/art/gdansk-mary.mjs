// St. Mary's Church in Gdańsk, drawn by gdansk.mjs.
// u is meters along the nave toward the choir, from the middle of the tower, v across it toward the north, and y above the square.
// The plan, the roofs, the steps of the tower and the spires are measured from GUGiK's open surface model. Windows, gables, niches and the clock are drawn by eye from openly licensed photos.
import { walls } from "./gdansk-walls.mjs";
import { box, lift, masonry } from "./masonry.mjs";
import { along, mix } from "./tools.mjs";

const { PI, abs, cos, max, min, round, sin } = Math;
const BRICK = "brick #85594a", DEEP = "brick #6b4539", TILE = "concrete #9c4c37", STONE = "stone #cfc9bb", WHITE = "paint #ded9cc", COPPER = "copper #7fb29c", DARK = "metal #33302e", LOUVER = "paint #37322d", GLASS = "glass #4a5560", GOLD = "gold #c79a3f", LEAD = "lead #6d6f70";
const MIDDLE = 40, FOOT = -2, CORNICE = 29;

export function church() {
  const k = masonry(), { s } = k;
  const { wall, flat, block, pointed, oval, reveal, border } = walls(k);
  /** Glass deep inside an opening, with stone posts, iron bars and tracery in its head. */
  const glazing = (f, x, w, y0, y1, d, m = STONE, ring = w > 2.4) => {
    flat(GLASS, f, pointed(x, w, y0, y1), d);
    const lights = max(2, round(w / 1.05)), rise = w * 0.95, spring = y1 - rise, post = 0.13, step = w / lights;
    for (let i = 1; i < lights; i++) { const u = x - w / 2 + step * i; block(m, f, u - post / 2, u + post / 2, y0, spring + step * 0.5, d, d + 0.16); }
    for (let y = y0 + 1.9; y < spring - 0.4; y += 1.9) block(DARK, f, x - w / 2, x + w / 2, y - 0.035, y + 0.035, d, d + 0.07);
    const curve = (from, to, foot, high) => { let last; for (let i = 0; i <= 8; i++) { const t = i / 8, p = f.at(mix(from, to, t), foot + high * sin(t * PI) ** 0.75, d + 0.08); if (last) s.bar(m, last, p, 0.13); last = p; } };
    for (let i = 0; i < lights; i++) curve(x - w / 2 + step * i, x - w / 2 + step * (i + 1), spring, step * 0.8);
    if (ring) { const r = w * 0.19; let last; for (let i = 0; i <= 12; i++) { const a = (i / 12) * 2 * PI, p = f.at(x + r * cos(a), spring + rise * 0.55 + r * sin(a), d + 0.08); if (last) s.bar(m, last, p, 0.13); last = p; } }
  };
  /** A wall with pointed windows cut into it: [middle, width, sill, top, framed]. */
  const pierced = (f, x0, x1, y0, y1, windows, deep = 0.85) => {
    flat(BRICK, f, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0, windows.map(([x, w, a, b]) => pointed(x, w, a, b)));
    for (const [x, w, a, b, framed, posts] of windows) {
      const step = pointed(x, w - 0.5, a + 0.3, b - 0.35); flat(DEEP, f, pointed(x, w, a, b), -0.35, [step]); reveal(BRICK, f, pointed(x, w, a, b), 0, -0.35); reveal(DEEP, f, step, -0.35, -deep);
      glazing(f, x, w - 0.5, a + 0.3, b - 0.35, -deep, posts); border(framed ? WHITE : DEEP, f, x, w, a, b, framed ? 0.28 : 0.16, 0.05);
      s.quad(STONE, f.at(x - w / 2, a, 0.1), f.at(x + w / 2, a, 0.1), f.at(x + w / 2, a + 0.5, -0.4), f.at(x - w / 2, a + 0.5, -0.4));
      if (framed) for (const g of [-1, 1]) block(WHITE, f, x + g * (w / 2 + 0.75) - 0.09, x + g * (w / 2 + 0.75) + 0.09, a, b + 1, 0, 0.07);
      if (framed) block(WHITE, f, x - w / 2 - 0.84, x + w / 2 + 0.84, b + 1, b + 1.18, 0, 0.07);
    }
  };

  // The walls, side by side around the plan.
  const S0 = [0.4, -20.8], S1 = [41.2, -20.8], S2 = [41.2, -32.6], S3 = [77, -32.6], S4 = [77, -17.4], S5 = [92.7, -17.4], N5 = [92.7, 18], N4 = [77.4, 18], N3 = [77.4, 26.6], N2 = [69, 26.6], N1 = [69, 34], N0 = [41.4, 34], M1 = [41.4, 20.7], M0 = [0.4, 20.7];
  const plan = [S0, S1, S2, S3, S4, S5, N5, N4, N3, N2, N1, N0, M1, M0], sides = plan.map((p, i) => wall(p, plan[(i + 1) % plan.length]));
  const [south, sw, transept, se, choirS, east, choirN, chapelE, chapelN, ne, north, nw, naveN, west] = sides, nave = [6.5, 13.5, 19, 24.6, 30.2, 36.1];
  const openings = [
    [south, [[14.6, 3.2, 5.6, 25.6], [21, 3.2, 5.6, 25.6, false, DARK], [27.7, 3.2, 5.6, 25.6], [34.2, 3.2, 5.6, 25.6], [39.1, 2.6, 5.6, 26.4]]], [sw, [[5.6, 3, 5, 25.4]]], [transept, [[7.4, 3.2, 5.6, 25.5, false, DARK], [16.9, 5, 6.3, 27, true, DARK], [27.4, 3.2, 5.6, 25.5, false, DARK]]],
    [se, [[4.6, 2.7, 4.8, 25], [10.9, 3.6, 4.8, 25.4]]], [choirS, [[4, 2.5, 5, 24.6], [10.2, 2.8, 5, 24.8]]], [east, [[6.6, 3.8, 5.4, 25.2, true], [17.9, 6, 5.4, 26.6, true], [29, 3.8, 5.4, 25.2, true]]],
    [choirN, [[5.2, 2.8, 5, 24.8], [11.2, 2.8, 14, 24.8]]], [chapelE, [[4.3, 2.8, 14.5, 25]]], [chapelN, [[4.2, 3.2, 5, 25]]], [ne, []],
    [north, [[9.6, 5.4, 7.4, 26.6, true], [20.4, 3.4, 4.6, 25.4]]], [nw, [[6.6, 3, 5, 25.4]]], [naveN, nave.map((u, i) => [41.4 - u, i ? 3 : 3.8, i ? 4.6 : 7, 25.6, !i])], [west, []],
  ];
  for (const [f, list] of openings) {
    // The first window on the south side stands in a deep recess that reaches the ground, so the wall leaves room for it.
    const [r0, r1] = f === south ? [4.9, 11.1] : [0, 0]; if (r1) flat(BRICK, f, [[r0, FOOT], [r1, FOOT], [r1, CORNICE], [r0, CORNICE]], 0, [pointed(8, 5.8, -0.3, 27.2)]); if (r1) pierced(f, 0, r0, FOOT, CORNICE, []);
    pierced(f, r1, f.long, FOOT, CORNICE, list);
    // The sloping foot of the wall, a white ledge under the parapet, and dark rain pipes.
    for (const [y0, y1, d0, d1, m] of [[FOOT, 2.2, 0.35, 0.35, BRICK], [2.2, 2.5, 0.35, 0, f === south || f === transept || f === sw ? BRICK : STONE], [CORNICE - 0.35, CORNICE, 0, 0.3, STONE]]) for (const [a, b] of r1 && y1 < 9 ? [[0, r0], [r1, f.long]] : [[0, f.long]]) s.quad(m, f.at(a, y0, d0), f.at(b, y0, d0), f.at(b, y1, d1), f.at(a, y1, d1));
    s.quad(STONE, f.at(0, CORNICE, 0.3), f.at(f.long, CORNICE, 0.3), f.at(f.long, CORNICE, -0.6), f.at(0, CORNICE, -0.6));
    if (f === south) s.bar(DARK, f.at(30.4, 0, 0.14), f.at(30.4, CORNICE - 0.3, 0.14), 0.16); else for (let i = 0; i + 1 < list.length; i++) { const x = (list[i][0] + (list[i][1] * (list[i + 1][0] > list[i][0] ? 1 : -1)) / 2 + list[i + 1][0] - (list[i + 1][1] * (list[i + 1][0] > list[i][0] ? 1 : -1)) / 2) / 2; s.bar(DARK, f.at(x, 0, 0.14), f.at(x, CORNICE - 0.3, 0.14), 0.16); }
  }
  k.lid(LEAD, plan, 28.1);
  southSide();

  /** What only the south side has: the first window in its stepped recess with a doorway below, the porch with battlements, the lean-to beside it, and the sundial. */
  function southSide() {
    const f = south, at = (i) => pointed(8, 5.8 - i * 0.46, -0.3 + i * 0.04, 27.2 - i * 0.34), n = 5;
    for (let i = 0; i < n; i++) { reveal(i % 2 ? DEEP : BRICK, f, at(i), -i * 0.28, -(i + 1) * 0.28); flat(i + 1 < n ? (i % 2 ? BRICK : DEEP) : BRICK, f, at(i), -(i + 1) * 0.28, [i + 1 < n ? at(i + 1) : pointed(8, 3.2, 6, 25)]); }
    border(DEEP, f, 8, 5.8, -0.3, 27.2, 0.2, 0.05); reveal(DEEP, f, pointed(8, 3.2, 6, 25), -1.4, -1.8); glazing(f, 8, 3.2, 6, 25, -1.8, STONE, false);
    s.quad(BRICK, f.at(6, 5.6, -0.9), f.at(10, 5.6, -0.9), f.at(10, 6.2, -1.7), f.at(6, 6.2, -1.7)); block(BRICK, f, 6, 10, -0.3, 5.6, -1.4, -0.9);
    // The doorway: a pointed opening under a curved stone hood that ends in a small finial.
    const door = pointed(8, 1.9, 0, 3.7); flat(STONE, f, pointed(8, 2.7, 0, 4.3), -0.82); flat("paint #453a31", f, door, -0.78); for (let y = 0.5; y < 3.2; y += 0.5) block(DARK, f, 7.1, 8.9, y, y + 0.06, -0.78, -0.74); for (let x = 7.4; x < 8.8; x += 0.4) block(DARK, f, x, x + 0.06, 0, 3, -0.78, -0.74);
    { const hood = [[-1.35, 2.6], [-1.3, 3.2], [-1, 3.8], [-0.5, 4.2], [-0.15, 4.6], [0, 5.1], [0.15, 4.6], [0.5, 4.2], [1, 3.8], [1.3, 3.2], [1.35, 2.6]]; hood.slice(1).forEach((p, i) => s.bar(STONE, f.at(8 + hood[i][0], hood[i][1], -0.72), f.at(8 + p[0], p[1], -0.72), 0.2)); block(STONE, f, 7.8, 8.2, 4.95, 5.15, -0.85, -0.6); }
    // The white ledge that runs below the other windows, up to the porch.
    for (const [a, b] of [[0, 4.9], [11.1, 29.6]]) s.quad(STONE, f.at(a, 5, 0.32), f.at(b, 5, 0.32), f.at(b, 5.35, 0), f.at(a, 5.35, 0)), block(STONE, f, a, b, 4.85, 5, 0, 0.32);

    // The porch: brick with battlements round a small gable, and two doors under curved stone arches.
    const P0 = [30, -23.2], P1 = [36.6, -23.2], p = wall(P0, P1), c = p.long / 2, body = [P0, P1, [36.6, -20.7], [30, -20.7]], faces = [p, wall(P1, body[2]), wall(body[3], P0)];
    s.skin(BRICK, [FOOT, 7.4].map((y) => lift(body, y))); k.lid(LEAD, box(30.4, 36.2, -22.8, -20.7), 7.41);
    for (const q of faces) {
      block(DEEP, q, 0, q.long, 6.85, 7.05, 0, 0.12); block(DEEP, q, 0, q.long, 7.3, 7.42, -0.4, 0.08); const m = round(q.long / 0.95), w = q.long / m;
      for (let i = 0; i < m; i++) if (q !== p || abs(w * (i + 0.5) - c) > 0.9) { block(BRICK, q, w * (i + 0.22), w * (i + 0.78), 7.4, 8.05, -0.35, 0); block(TILE, q, w * (i + 0.17), w * (i + 0.83), 8.05, 8.2, -0.4, 0.07); }
    }
    const peak = [[c - 0.85, 7.05], [c + 0.85, 7.05], [c + 0.85, 8], [c + 0.5, 8.45], [c, 8.85], [c - 0.5, 8.45], [c - 0.85, 8]]; flat(BRICK, p, peak, 0.1); flat(BRICK, { at: (x, y, d) => p.at(x, y, d - 0.35) }, [...peak].reverse(), 0); border(DEEP, p, c, 1.5, 4.9, 8.6, 0.16, 0.14); flat("brick #94604c", p, pointed(c, 1.3, 5, 8.35), 0.13);
    for (const g of [-1.95, 1.95]) { flat(DEEP, p, [[c + g - 0.75, 5.1], [c + g + 0.75, 5.1], [c + g + 0.75, 6.8], [c + g - 0.75, 6.8]], 0.03); for (const e of [-0.36, 0.36]) flat("brick #94604c", p, pointed(c + g + e, 0.6, 5.2, 6.7, 0.8, 5), 0.05); }
    const half = (x, y, a, b, m = 12) => Array.from({ length: m + 1 }, (_, i) => [x + a * cos((i / m) * PI), y + b * sin((i / m) * PI)]);
    flat(DEEP, p, half(c, 3.6, 1.95, 1), 0.04); flat(LOUVER, p, half(c, 3.6, 1.6, 0.68), 0.06); for (let i = 1; i < 8; i++) { const a = (i / 8) * PI; s.bar(DARK, p.at(c, 3.62, 0.08), p.at(c + 1.55 * cos(a), 3.6 + 0.65 * sin(a), 0.08), 0.04); }
    block(STONE, p, c - 1.85, c + 1.85, 0, 3.6, 0, 0.12); block(STONE, p, c - 2.15, c + 2.15, 2.8, 3.25, 0, 0.1);
    for (const g of [-0.86, 0.86]) {
      const x = c + g, arch = [[-0.62, 0], [0.62, 0], [0.62, 2.65], [0.5, 2.88], [0.3, 2.94], [0.22, 3.1], [0, 3.3], [-0.22, 3.1], [-0.3, 2.94], [-0.5, 2.88], [-0.62, 2.65]].map(([a, b]) => [x + a, b]); flat("paint #40352e", p, arch, 0.14);
      arch.slice(2).forEach((q, i, l) => i && s.bar("stone #b9b1a0", p.at(...l[i - 1], 0.17), p.at(...q, 0.17), 0.1)); block("paint #2c2520", p, x - 0.03, x + 0.03, 0, 2.9, 0.14, 0.17); block("paint #2c2520", p, x - 0.6, x + 0.6, 1.5, 1.6, 0.14, 0.18);
      for (let y = 0.25; y < 2.5; y += 0.42) for (const e of [-0.32, 0.32]) { const q = (a, b) => p.at(x + e + a, y + b, 0.17); s.quad("paint #594b40", q(0, -0.18), q(0.24, 0), q(0, 0.18), q(-0.24, 0)); }
    }
    // The lean-to between the porch and the transept. Its roof climbs to the east.
    const A = [[36.6, -28.3], [41.3, -28.3], [41.3, -20.7], [36.6, -20.7]], h = (u) => mix(4.8, 6.2, (u - 36.6) / 4.7), a = wall(A[0], A[1]), b = wall(A[3], A[0]);
    flat(BRICK, a, [[0, FOOT], [a.long, FOOT], [a.long, 6.6], [0, 5.2]], 0); flat(BRICK, b, [[0, FOOT], [b.long, FOOT], [b.long, 4.8], [0, 4.8]], 0); s.quad(LEAD, ...A.map(([u, v]) => [u, h(u), -v])); s.quad(DEEP, a.at(0, 5.2, 0.1), a.at(a.long, 6.6, 0.1), a.at(a.long, 6.6, -0.4), a.at(0, 5.2, -0.4)); s.bar(DEEP, a.at(0, 5.1, 0.05), a.at(a.long, 6.5, 0.05), 0.22); s.quad(BRICK, a.at(a.long, 6.1, -0.4), a.at(0, 4.7, -0.4), a.at(0, 5.2, -0.4), a.at(a.long, 6.6, -0.4));
    flat("stone #a39d90", a, pointed(1.9, 1.9, 0, 3.6), 0.05); flat(LOUVER, a, pointed(1.9, 1.3, 0, 3.2), 0.08); flat(LOUVER, a, [[3.4, 3.9], [4, 3.9], [4, 4.9], [3.4, 4.9]], 0.04);

    // The sundial: a dark sky with a gilded sun and stars, over half a dial with a black ring of hours. Narrow slits light the stairs behind the corner.
    const t = transept, sx = 3.95, top = 17.6, mid = 16.3, star = (x, y, r, m) => { for (let i = 0; i < m; i++) { const w = (i / m) * 2 * PI, q = PI / m; s.tri(GOLD, t.at(x + r * 0.42 * cos(w - q), y + r * 0.42 * sin(w - q), 0.13), t.at(x + r * 0.42 * cos(w + q), y + r * 0.42 * sin(w + q), 0.13), t.at(x + r * cos(w), y + r * sin(w), 0.13)); } flat(GOLD, t, oval(x, y, r * 0.44, r * 0.44, m), 0.13); };
    block("brick #9a6250", t, sx - 1.45, sx + 1.45, 14.6, top, 0, 0.05); block("slate #4c5259", t, sx - 1.45, sx + 1.45, mid, top, 0, 0.1); block(DARK, t, sx - 1.6, sx + 1.6, top, top + 0.1, 0, 0.35); star(sx, 16.95, 0.52, 14); for (const [x, y] of [[-1.1, 16.75], [-0.8, 17.25], [-0.72, 16.55], [0.75, 16.7], [0.72, 17.3], [1.15, 17.05]]) star(sx + x, y, 0.14, 5);
    const low = (r, q) => half(sx, mid, r, -q, 18).reverse(); flat(GOLD, t, low(1.36, 1.46), 0.07); flat("paint #23211f", t, low(1.3, 1.4), 0.09); flat(GOLD, t, low(1.02, 1.1), 0.11); flat("stone #a99a84", t, low(0.97, 1.05), 0.13);
    for (let i = 1; i < 12; i++) { const w = (i / 12) * PI, e = (r) => t.at(sx + r * cos(w), mid - r * 1.07 * sin(w), 0.12); s.bar(GOLD, e(1.08), e(1.24), 0.07, 0.02); s.bar("paint #5c5247", t.at(sx + 0.25 * cos(w), mid - 0.27 * sin(w), 0.14), t.at(sx + 0.92 * cos(w), mid - 0.98 * sin(w), 0.14), 0.025, 0.02); } s.bar(GOLD, t.at(sx, 16.95, 0.12), t.at(sx, mid - 0.4, 0.75), 0.05);
    for (const y of [8.6, 12.3, 18.6, 22.6]) block(LOUVER, t, 1.75, 1.97, y, y + 1.3, 0, 0.04); for (const y of [9, 14, 20, 25]) block(LOUVER, t, 33.6, 33.82, y, y + 1.3, 0, 0.04);
    // The doorway under the great window of the transept, and the ledge beside it.
    const [w0, w1] = [14.4, 19.4]; for (const [e, g] of [[2, w0], [w1, t.long]]) { s.quad(STONE, t.at(e, 5, 0.32), t.at(g, 5, 0.32), t.at(g, 5.35, 0), t.at(e, 5.35, 0)); block(STONE, t, e, g, 4.85, 5, 0, 0.32); }
    flat(STONE, t, pointed(16.9, 3.7, 0, 5.4), 0.38); flat("paint #453a31", t, pointed(16.9, 2.7, 0, 4.7), 0.42);
  }

  /** The parapet of a long wall: small white niches in brick, with gaps between its tiled caps. */
  const parapet = (f, x0, x1) => {
    const n = round((x1 - x0) / 1.5), w = (x1 - x0) / n; block(BRICK, f, x0, x1, CORNICE, 29.9, -0.5, 0.12);
    for (let i = 0; i < n; i++) { const x = x0 + w * (i + 0.5); block(BRICK, f, x - 0.5, x + 0.5, 29.9, 30.5, -0.5, 0.12); block(TILE, f, x - 0.58, x + 0.58, 30.5, 30.66, -0.58, 0.2); for (const g of [-0.26, 0.26]) flat(WHITE, f, pointed(x + g, 0.32, 29.2, 30.2, 0.7, 4), 0.14); }
  };
  parapet(south, 4.4, 40.4); parapet(naveN, 1.2, 36.4); parapet(sw, 1, 7.4); parapet(se, 3.6, 15); parapet(choirS, 0.4, 12.4); parapet(choirN, 3.2, 14.8); parapet(nw, 4.2, 12.8); parapet(chapelN, 0.4, 8);

  // The roofs. Each is a list of [across, height] points from one side to the other, run along a ridge. They cut into each other where they cross, as the real ones do.
  const roofU = (list, u0, u1, hip = 0) => { for (let i = 0; i + 1 < list.length; i++) { const [a, h] = list[i], [b, g] = list[i + 1]; const q = [[u0, h, -a], [u0, g, -b], [u1 + (g < h ? hip : 0), g, -b], [u1 + (h < g ? hip : 0), h, -a]]; s.quad(TILE, ...q.reverse()); } if (hip) { const top = list.find(([, h]) => h === max(...list.map((p) => p[1]))); s.tri(TILE, [u1 + hip, list[0][1], -list[0][0]], [u1 + hip, list.at(-1)[1], -list.at(-1)[0]], [u1, top[1], -top[0]]); } };
  const roofV = (list, v0, v1, lean = 0) => { for (let i = 0; i + 1 < list.length; i++) { const [a, h] = list[i], [b, g] = list[i + 1]; s.quad(TILE, [a, h, -v0], [b, g, -v0], [b + lean, g, -v1], [a + lean, h, -v1]); } };
  const NAVE_N = [[5.4, 28.6], [11.2, 37.9], [19.6, 28]], NAVE = [[-6.6, 28.7], [0.2, 39.9], [6.6, 28.7]], NAVE_S = [[-19.8, 28.2], [-10.5, 37.6], [-5.5, 29]];
  roofU(NAVE_N, 0.9, 46.6, 5); roofU(NAVE, 0.9, 92.2); roofU(NAVE_S, 0.9, 46.6, 5);
  const LOW = [[42.6, 28], [47.8, 36], [52.7, 28.2]], HIGH = [[51.6, 28], [58, 39.8], [64.4, 28]], THIRD = [[63.4, 27.8], [70, 37.6], [76, 29]];
  roofV(LOW, -32.1, 0); roofV(LOW, 0, 33.5, 0.2); roofV(HIGH, -32.1, 0); roofV([[51.8, 28], [58.4, 39.8], [63, 30.8], [68.4, 28]], 0, 33.5, 0.4); roofV(THIRD, -32.1, 0);
  roofU([[-17, 28.6], [-11.3, 37.6], [-5.7, 28.2]], 69.5, 92.2); roofU([[6, 28], [12, 37.7], [17.6, 28.6]], 58.5, 92.2); roofU([[16.6, 28], [21, 34.8], [26, 28.8]], 60, 77);
  flat(BRICK, chapelE, [[0, CORNICE], [8.6, CORNICE], [8.6, 29.6], [3, 35.4], [0, 30.6]], 0);
  for (const [u0, u1, v, h] of [[1, 46.6, 11.2, 37.9], [1, 92, 0.2, 39.9], [1, 46.6, -10.5, 37.6], [70, 92, -11.3, 37.6], [60, 92, 12, 37.7], [61, 77, 21, 34.8]]) s.bar(TILE, [u0, h, -v], [u1, h, -v], 0.3);
  for (const [u, v0, v1, h] of [[47.8, -32, 0, 36], [48, 0, 33.4, 36], [58, -32, 0, 39.8], [58.6, 0, 33.4, 39.8], [70, -32, -11, 37.6]]) s.bar(TILE, [u, h, -v0], [u, h, -v1], 0.3);
  // The dormer for lifting goods, over the east side of the south transept.
  const lift0 = wall([78.3, -24.4], [78.3, -21.5]); s.skin(BRICK, [27.8, 33.4].map((y) => lift(box(73, 78.3, -24.4, -21.5), y))); flat(BRICK, lift0, [[0, 33.4], [2.9, 33.4], [1.45, 35.8]], 0); flat(LOUVER, lift0, pointed(1.45, 1.3, 29.8, 32.8), 0.05);
  for (const g of [-1, 1]) { const q = [[72, 33.1, 22.95 - g * 1.8], [78.7, 33.1, 22.95 - g * 1.8], [78.7, 36, 22.95], [72, 36, 22.95]]; s.quad(TILE, ...(g < 0 ? q : q.reverse())); }

  /** A gable: a wall that follows the roof behind it, white niches in rows, and slim brick posts with small caps that climb to the middle. */
  const gable = (f, x0, x1, roof, { posts = 1.75, over = 3.4, tops = LEAD, clear = 0 } = {}) => {
    const n = round((x1 - x0) / posts), w = (x1 - x0) / n, high = (x) => along(roof, x), mid = roof.reduce((a, b) => (b[1] > a[1] ? b : a));
    for (let i = 0; i < n; i++) {
      const x = x0 + w * (i + 0.5), h = max(high(x) + 0.9, 30.8); block(BRICK, f, x - w / 2, x + w / 2, CORNICE, h, -0.55, 0.02); block(TILE, f, x - w / 2, x + w / 2, h, h + 0.16, -0.62, 0.1);
      const end = abs(x - mid[0]) < clear + 0.4 ? 34.3 : h;
      for (let y = CORNICE + 0.3; y + 2 < end; y += 3.1) for (const g of [-0.27, 0.27]) { const top = min(y + 2.7, end - 0.2); flat(DEEP, f, pointed(x + g * w * 0.9, 0.5, y, top + 0.12, 0.75, 4), 0.04); flat((i + round(y)) % 3 ? WHITE : LOUVER, f, pointed(x + g * w * 0.9, 0.34, y + 0.12, top, 0.75, 4), 0.06); }
    }
    for (let i = 0; i <= n; i++) {
      const x = x0 + w * i; if (abs(x - mid[0]) < clear) continue;
      const near = 1 - min(1, abs(x - mid[0]) / 7), h = max(high(x), 29.8) + mix(1.9, over, near), [e, , z] = f.at(x, 0, 0);
      k.turned(BRICK, e, -z, [[0.3, CORNICE], [0.3, h]], 8); k.turned(STONE, e, -z, [[0.4, h], [0.4, h + 0.14]], 8); k.turned(tops, e, -z, [[0.34, h + 0.14], [0.26, h + 0.5], [0, h + 0.95]], 8);
    }
    const [e, , z] = f.at(mid[0], 0, 0), h = mid[1] + over + 0.9; if (!clear) { s.bar(GOLD, [e, h, z], [e, h + 1.5, z], 0.1); const a = f.at(mid[0] - 0.45, h + 1), b = f.at(mid[0] + 0.45, h + 1); s.bar(GOLD, a, b, 0.1); }
  };
  const seen = (list, on) => list.map(([a, h]) => [on(a), h]).sort((a, b) => a[0] - b[0]);
  gable(east, 2.6, 11.7, seen([[-17, 28.6], [-11.3, 37.6], [-6, 28.6]], (v) => v + 17.4)); gable(east, 11.7, 23.6, seen([[-6, 28.6], [0.2, 39.9], [6.2, 28.6]], (v) => v + 17.4)); gable(east, 23.6, 32.6, seen([[6.2, 28.6], [12, 37.7], [17.6, 28.6]], (v) => v + 17.4));
  gable(transept, 3.6, 11.4, seen(LOW, (u) => u - 41.2)); gable(transept, 11.4, 22.6, seen(HIGH, (u) => u - 41.2)); gable(transept, 22.6, 31, seen(THIRD, (u) => u - 41.2));
  gable(north, 5.6, 16.6, seen([[52.2, 28.2], [58.9, 39.8], [63.4, 31]], (u) => 69 - u), { clear: 2.7 }); gable(north, 16.6, 23.8, seen(LOW, (u) => 69 - u));
  // The west ends of the side aisles rise to the tower, with a few posts and one small window each.
  for (const [g, edge] of [[1, 20.7], [-1, -20.8]]) {
    const x = (v) => 20.7 - v, p = [[x(edge), CORNICE], [x(g * 8), CORNICE], [x(g * 8), 36.4], [x(g * 11), 38.9], [x(g * 17.4), 31.4], [x(edge), 31.4]]; flat(BRICK, west, p, 0); flat(BRICK, { at: (a, y, d) => west.at(a, y, d - 0.6) }, [...p].map(([a, b]) => [a, b]).reverse(), 0);
    for (const v of [11.6, 13.8, 16]) { const [e, , z] = west.at(x(g * v), 0, 0.1), h = mix(39.2, 33.3, (v - 11) / 5.6); k.turned(BRICK, e, -z, [[0.32, 31], [0.32, h]], 8); k.turned(TILE, e, -z, [[0.42, h], [0.36, h + 0.3], [0, h + 0.6]], 8); }
    flat(LOUVER, west, pointed(x(g * 14.9), 0.8, 32, 33.6), 0.04); for (let v = 11.4; v < 18.4; v += 0.85) flat(WHITE, west, pointed(x(g * v), 0.42, 29.7, 30.6, 0.7, 4), 0.04);
    block(STONE, west, min(x(edge), x(g * 11)), max(x(edge), x(g * 11)), 29, 29.25, 0, 0.25);
    for (const [v, y] of [[17, 24], [18.6, 20], [18.4, 13], [17, 9], [15.6, 17]]) block(LOUVER, west, x(g * v) - 0.14, x(g * v) + 0.14, y, y + 1.5, 0, 0.04);
  }
  // The clock on the north transept, between the posts of its gable.
  const cx = 10.1, cy = 37; flat(STONE, north, oval(cx, cy, 2.25, 2.25, 40), 0.3); k.hoop(GOLD, north, [cx, cy], [[2.6, 0.1], [2.6, 0.42], [2.25, 0.42], [2.2, 0.3]], 40); k.hoop(GOLD, north, [cx, cy], [[1.35, 0.33], [1.25, 0.33]], 32); flat(GOLD, north, oval(cx, cy, 0.45, 0.45, 16), 0.35);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, r = i % 6 ? 1.55 : 1.45; s.bar(DARK, north.at(cx + r * cos(a), cy + r * sin(a), 0.33), north.at(cx + 2.05 * cos(a), cy + 2.05 * sin(a), 0.33), i % 2 ? 0.07 : 0.14, 0.05); }
  { const [e, , z] = north.at(cx, 0, 0); k.turned(COPPER, e, -z, [[0.75, 39.5], [0.75, 40.6], [0.95, 40.7], [0.6, 41.6], [0.1, 42.6]], 8); s.bar(GOLD, [e, 42.4, z], [e, 44, z], 0.1); s.bar(GOLD, north.at(cx - 0.45, 43.4), north.at(cx + 0.45, 43.4), 0.1); }
  s.bar(GOLD, north.at(cx, cy, 0.4), north.at(cx + 0.9, cy + 1.5, 0.4), 0.13, 0.05);

  /** An eight-sided turret with rings and niches. `copper` gives it a tall green spire, and otherwise a tiled cone. */
  const turret = (u, v, tip, copper, top = 41.4) => {
    const r = 1.95, eight = (a, y) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * 2 * PI; return [u + a * cos(t), y, -(v + a * sin(t))]; }), ring = (a, y0, y1, m = STONE) => s.skin(m, [y0, y1].map((y) => eight(a, y)), { base: true });
    s.skin(BRICK, [CORNICE - 1, top].map((y) => eight(r, y))); for (const y of [31.6, 34.6, 37.4]) ring(r + 0.09, y, y + 0.17); ring(r + 0.16, top - 0.35, top); ring(r + 0.3, top, top + 0.25);
    for (let i = 0; i < 8; i++) {
      const a = eight(r, 0)[i], b = eight(r, 0)[(i + 1) % 8], f = wall([a[0], -a[2]], [b[0], -b[2]]), x = f.long / 2; flat(WHITE, f, pointed(x, 0.62, top - 2.5, top - 0.7, 0.8, 5), 0.04); flat(LOUVER, f, pointed(x, 0.3, 35.2, 36.8, 0.8, 4), 0.04);
      if (copper) { const mid = f.at(x, 0, 0.12); s.tri(COPPER, f.at(0, top + 0.25, 0.14), f.at(f.long, top + 0.25, 0.14), [mix(mid[0], u, 0.24), top + 2.5, mix(mid[2], -v, 0.24)]); }
    }
    const spire = copper ? [[r + 0.18, top + 0.25], [1.45, top + 2.2], [0.95, mix(top, tip, 0.4)], [0.42, mix(top, tip, 0.72)], [0.09, tip - 1.4]] : [[r + 0.3, top + 0.25], [r * 0.62, mix(top, tip, 0.36)], [0.1, tip - 0.8]];
    s.skin(copper ? COPPER : TILE, spire.map(([a, y]) => eight(a, y))); const y = spire.at(-1)[1]; k.turned(GOLD, u, v, [[0.05, y], [0.24, y + 0.25], [0.05, y + 0.5]], 8); s.bar(DARK, [u, y, -v], [u, tip, -v], 0.07); s.bar(GOLD, [u, tip - 0.4, -v], [u + 0.6, tip - 0.4, -v], 0.05, 0.3);
  };
  for (const [u, v, tip, top] of [[2.4, -18.4, 59.5, 40.4], [43, -30.3, 67, 41.4], [74.4, -31, 66.8, 41.4], [90.4, -15.4, 62.9, 41.2], [90.4, 15.8, 61.6, 41.2]]) turret(u, v, tip, true, top);
  for (const [u, v, tip] of [[2.5, 18.7, 49.8], [43.4, 32, 48.8], [66.4, 31.8, 48.8]]) turret(u, v, tip, false, 40.8);
  // The two slim spires on the ridge. The one over the crossing has an open lantern.
  k.turned(LEAD, 57.9, 0.6, [[1.9, 37], [1.9, 46.2], [2.3, 46.5], [2.3, 46.8]], 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; s.bar(COPPER, [57.9 + 1.6 * cos(a), 46.8, -0.6 - 1.6 * sin(a)], [57.9 + 1.6 * cos(a), 49.6, -0.6 - 1.6 * sin(a)], 0.26); }
  k.turned(DARK, 57.9, 0.6, [[0.8, 46.8], [0.8, 49.6]], 8); k.turned("copper #6b4a3c", 57.9, 0.6, [[2.3, 49.4], [2.25, 49.8], [1.75, 52.2], [1.35, 54.6]], 8); k.turned(COPPER, 57.9, 0.6, [[1.35, 54.6], [0.9, 56.6], [0.4, 62.5], [0.07, 66.8]], 8); k.turned(GOLD, 57.9, 0.6, [[0.05, 66.6], [0.25, 66.9], [0.05, 67.2]], 8); s.bar(DARK, [57.9, 66.8, -0.6], [57.9, 68.4, -0.6], 0.07);
  k.turned(LEAD, 38.3, 0.4, [[1.35, 38.5], [1.35, 41.6], [1.65, 41.8], [1, 46], [0.4, 52.5], [0.07, 57.6]], 8); s.bar(DARK, [38.3, 57.6, -0.4], [38.3, 59, -0.4], 0.07);

  // The tower.
  const T0 = -11.4, T1 = 5.2, B0 = -8.1, B1 = 9.2, shaft = [[T0, B0], [T1, B0], [T1, B1], [T0, B1]], STEPS = [[FOOT, 27, 3.2], [27, 46, 2.5], [46, 55.5, 1.7], [55.5, 64.4, 0.9]];
  shaft.forEach((p, i) => {
    const f = wall(p, shaft[(i + 1) % 4]), c = f.long / 2, front = i === 3, holes = [], bays = [-2.55, 2.55];
    for (const [y] of [[47], [56.6]]) for (const x of bays) holes.push(pointed(c + x, 4.1, y, y + 8.4, 0.85, 8));
    for (const x of bays) holes.push(pointed(c + x, 3.9, 37.6, 45.4, 0.85, 8)); if (front) holes.push(pointed(c, 4.9, 8.6, 25.4), pointed(c, 3.8, 0, 6.8));
    flat(BRICK, f, [[0, FOOT], [f.long, FOOT], [f.long, 66.3], [0, 66.3]], 0, holes);
    for (const h of holes) { reveal(DEEP, f, h, 0, -0.5); flat(DEEP, f, h, -0.5); }
    // Two rows of belfry windows with wooden shutters, white fields above them, and a white disk at the top of each arch.
    for (const y of [47, 56.6]) for (const x of bays) {
      for (const g of [-0.92, 0.92]) { const w = pointed(c + x + g, 1.25, y + 0.5, y + 4.9, 0.8, 6); flat(LOUVER, f, w, -0.44); for (let q = y + 0.8; q < y + 4; q += 0.42) block("paint #5a5147", f, c + x + g - 0.55, c + x + g + 0.55, q, q + 0.12, -0.44, -0.3); flat(WHITE, f, pointed(c + x + g, 1.35, y + 5, y + 6.4, 0.6, 6), -0.42); }
      block(BRICK, f, c + x - 0.2, c + x + 0.2, y, y + 6, -0.5, -0.1); flat(WHITE, f, oval(c + x, y + 7.25, 0.72, 0.55), -0.42);
    }
    flat(DARK, f, oval(c, 64.9, 0.8, 0.55), 0.03);
    for (const x of bays) { flat(LOUVER, f, pointed(c + x, 1.7, 38.2, 41.9, 0.8, 6), -0.42); for (let q = 38.5; q < 41.2; q += 0.42) block("paint #5a5147", f, c + x - 0.75, c + x + 0.75, q, q + 0.12, -0.42, -0.28); for (const g of [-0.75, 0.75]) flat(WHITE, f, pointed(c + x + g, 1.1, 43, 44, 0.6, 5), -0.42); block(STONE, f, c + x - 2.1, c + x + 2.1, 37.3, 37.6, 0, 0.15); }
    for (const y of [46.4, 56]) block(STONE, f, 2.6, f.long - 2.6, y - 0.15, y + 0.2, 0, 0.2);
    if (front) {
      glazing(f, c, 4.3, 8.9, 25, -0.46); border(DEEP, f, c, 4.9, 8.6, 25.4, 0.3, 0.05); flat("paint #3b2c22", f, pointed(c, 3.2, 0, 6.3), -0.45); border(STONE, f, c, 3.8, 0, 6.8, 0.25, 0.05);
      for (const y of [28, 31.5, 34.8]) block(LOUVER, f, c - 0.25, c + 0.25, y, y + 1.3, 0, 0.04); for (const g of [-1, 1]) block(DEEP, f, c + g * 3.6 - 0.15, c + g * 3.6 + 0.15, 5, 27.2, 0, 0.08); block(DEEP, f, c - 3.75, c + 3.75, 27.2, 27.5, 0, 0.08);
    }
    // The pale band under the roof.
    block("ashlar #b5b1a2", f, 0, f.long, 66.3, 69.4, -0.4, 0.1);
    // Two buttresses on each side, in steps, each with a sloping white cap.
    for (const x of [2.05, f.long - 2.05]) for (const [y0, y1, d] of STEPS) {
      const q = STEPS.find((e) => e[0] === y1)?.[2] ?? 0, w = 0.95; block(BRICK, f, x - w, x + w, y0, y1, -0.1, d); s.quad(STONE, f.at(x - w - 0.08, y1, d + 0.1), f.at(x + w + 0.08, y1, d + 0.1), f.at(x + w + 0.08, y1 + 1.1, q), f.at(x - w - 0.08, y1 + 1.1, q));
      block(STONE, f, x - w - 0.08, x + w + 0.08, y1 - 0.2, y1, 0, d + 0.1); for (const g of [-1, 1]) { const t = [f.at(x + g * w, y1, d), f.at(x + g * w, y1, q), f.at(x + g * w, y1 + 1.1, q)]; s.tri(BRICK, ...(g > 0 ? t : t.reverse())); }
    }
  });
  // Its roof has two short ridges side by side, with a platform for visitors between them.
  const E = (e, y) => [[T0 - e, B0 - e], [T1 + e, B0 - e], [T1 + e, B1 + e], [T0 - e, B1 + e]].map(([a, b]) => [a, y, -b]);
  s.skin(DARK, [E(0.1, 69.2), E(0.85, 69.4)], { cap: false }); s.skin(TILE, [E(0.85, 69.4), E(-0.9, 70.9)], { cap: false });
  for (const [v0, v1, r] of [[B0 + 0.9, 0.7, -3], [0.4, B1 - 0.9, 4.1]]) { const a = [T0 + 0.9, 70.9, -v0], b = [T1 - 0.9, 70.9, -v0], c = [T1 - 0.9, 70.9, -v1], d = [T0 + 0.9, 70.9, -v1], p = [-7, 76.5, -r], q = [0.8, 76.5, -r]; s.quad(TILE, a, b, q, p); s.tri(TILE, b, c, q); s.quad(TILE, c, d, p, q); s.tri(TILE, d, a, p); s.bar(TILE, p, q, 0.3); for (const e of [p, q]) s.bar(DARK, e, [e[0], 78.2, e[2]], 0.07); }
  k.lid(LEAD, box(-4, -0.4, -0.6, 1.7), 74.9); for (const v of [-0.6, 0.55, 1.7]) for (const u of [-4, -2.2, -0.4]) s.bar(DARK, [u, 70.5, -v], [u, 76, -v], 0.07); for (const y of [75.5, 76]) { for (const v of [-0.6, 1.7]) s.bar(DARK, [-4, y, -v], [-0.4, y, -v], 0.05); for (const u of [-4, -0.4]) s.bar(DARK, [u, y, 0.6], [u, y, -1.7], 0.05); } s.bar(DARK, [-2.2, 75, -0.6], [-2.2, 79.5, -0.6], 0.09);
  // The low chapels beside the tower.
  for (const g of [-1, 1]) {
    const a = g > 0 ? B1 : B0, b = g > 0 ? 14.3 : -13.9, p = g > 0 ? [[T0 - 0.6, a], [0.5, a], [0.5, b], [T0 - 0.6, b]] : [[T0 - 0.6, b], [0.5, b], [0.5, a], [T0 - 0.6, a]];
    const out = wall(p[g > 0 ? 2 : 0], p[g > 0 ? 3 : 1]), front = wall(p[3], p[0]); s.skin(BRICK, [FOOT, 18.6].map((y) => lift(box(T0 - 0.6, 0.5, min(a, b - g * 0.7), max(a, b - g * 0.7)), y))); pierced(out, 0, out.long, FOOT, 18.6, [[3.6, 2.6, 4, 14.6], [8.6, 2.6, 4, 14.6]], 0.4);
    const roof = [[T0 - 0.6, 18.8, -b], [0.5, 18.8, -b], [0.5, 22.6, -a], [T0 - 0.6, 22.6, -a]]; s.quad(TILE, ...(g > 0 ? roof.reverse() : roof)); const e = g > 0 ? [0, 5.1] : [0, 5.8], lowX = g > 0 ? 0 : e[1], highX = g > 0 ? e[1] : 0; flat(BRICK, front, [[lowX, 18.6], [highX, 18.6], [highX, 26.4], [mix(lowX, highX, 0.3), 26.4], [mix(lowX, highX, 0.3), 20.6], [lowX, 20.6]], 0.05);
    for (const t of [0.45, 0.72]) flat(WHITE, front, pointed(mix(lowX, highX, t), 0.75, 21.4, 25.2, 0.7, 5), 0.09); const n = 9; for (let i = 0; i < n; i++) flat(WHITE, out, pointed(((i + 0.5) / n) * out.long, 0.55, 16.4, 18, 0.7, 4), 0.05); block(BRICK, out, 0, out.long, 18.6, 19.5, -0.4, 0.05);
  }
  // The round sacristy behind the choir.
  const ring = (r, y) => Array.from({ length: 9 }, (_, i) => { const a = (-90 + i * 22.5) * (PI / 180); return [77 + r * cos(a), y, -(22.4 + r * sin(a) * 0.72)]; });
  s.skin(BRICK, [ring(6.4, FOOT), ring(6.4, 9.4)], { cap: false }); { const a = ring(6.8, 9.3), b = ring(0.4, 13.6); for (let i = 0; i < 8; i++) s.quad(TILE, a[i], a[i + 1], b[i + 1], b[i]); const w = ring(6.4, 0); for (let i = 0; i < 8; i++) { const f = wall([w[i][0], -w[i][2]], [w[i + 1][0], -w[i + 1][2]]); flat(GLASS, f, pointed(f.long / 2, 1.2, 2.6, 8), 0.05); block(STONE, f, 0, f.long, 9.1, 9.4, 0, 0.2); } }

  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 3) p[i] -= MIDDLE;
  s.turn(349.335);
  return { s, east: 477413.36 + MIDDLE * cos((349.335 * PI) / 180), north: 720700.777 + MIDDLE * sin((349.335 * PI) / 180) };
}
