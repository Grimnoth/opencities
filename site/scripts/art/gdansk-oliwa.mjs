// The cathedral in Oliwa, Gdańsk.
// Heights and the plan come from GUGiK's open 0.5 m surface model: all walls and roofs, both slim towers, the white front between them, the three turrets, the porch, the house beside it and the flying buttresses. Windows, the portal, the golden suns and the colors are read off open photos on Wikimedia Commons, some taken from the air, and scaled to those heights.
// u runs along the church from its west front toward the choir, v across it toward the north, and y above the ground beside the nave. The square before the front lies almost half a meter higher.
// Run with: node site/scripts/art/gdansk-oliwa.mjs
import { ground } from "./gdansk-mariacka.mjs";
import { draw, rect, studio } from "./gdansk-mariacka-gate.mjs";
import { mix } from "./tools.mjs";

const { PI, abs, cos, max, min, round, sin } = Math, LOW = -3, TURN = (9.0223 * PI) / 180;
const BRICK = "brick #9a5540", DARK = "brick #82463a", DEEP = "brick #6b3a2f", WHITE = "paint #ded9cb", PLASTER = "concrete #d9d2c1", YELLOW = "concrete #cda955", PINK = "concrete #d6c1b1", STONE = "stone #9d998e", PALE = "stone #b9b4a6", COPPER = "copper #5c8f7f", ROOF = "copper #54796d", SLATE = "lead #4d5a58", TILE = "slate #a94f35", GLASS = "glass #3b4852", IRON = "metal #2b2c2d", GOLD = "gold #c99a35", SHADE = "paint #221e1c", OAK = "paint #35453f", BRONZE = "metal #3b352f";
const MID = -2.45, RIDGE = 25.75, NORTH = 3.2, SOUTH = -8.3, EAVE = 17, WEST = 58, EAST = 68.9, CROSS = 63.4, TOP = 12.9, FOOT = -17.8;

/** Drawing tools with their middle at u and v. */
function kit(u0, v0) {
  const O = [471318, 727524], at = [O[0] + u0 * cos(TURN) - v0 * sin(TURN), O[1] + u0 * sin(TURN) + v0 * cos(TURN)], q = studio(at, O, [cos(TURN), sin(TURN)]), { k, w, p, P, s, side } = q, { flat, block, pointed, oval } = w;
  const up = (u, v, y) => { const [e, n] = P(u, v); return [e, y, -n]; };
  /** A sloping face that is always turned to the sky. */
  const sky = (m, ...c) => { const [a, b, d] = c, n = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (n < 0) c.reverse(); for (let i = 1; i + 1 < c.length; i++) s.tri(m, c[0], c[i], c[i + 1]); };
  const both = (m, ...c) => { for (const l of [c, [...c].reverse()]) for (let i = 1; i + 1 < l.length; i++) s.tri(m, l[0], l[i], l[i + 1]); };
  const eight = (u, v, r, y, n = 8, turn = 0.5) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return up(u + (r / cos(PI / n)) * cos(a), v + (r / cos(PI / n)) * sin(a), y); });
  const rings = (m, u, v, list, n = 8, o = {}) => s.skin(m, list.map(([r, y]) => eight(u, v, max(r, 0.01), y, n)), { cap: list.at(-1)[0] > 0.03, ...o });
  const spin = (m, u, v, list, n = 10) => k.turned(m, ...P(u, v), list, n);
  const cross = (u, v, y, h, m = IRON, t = 0.06) => { s.bar(m, up(u, v, y), up(u, v, y + h), t); s.bar(m, up(u, v - h * 0.2, y + h * 0.72), up(u, v + h * 0.2, y + h * 0.72), t); };
  /** A ball, a lattice flag and a cross on a rod. */
  const flag = (u, v, y, h, r) => { spin(GOLD, u, v, [[0.02, y - r * 1.5], [r * 0.75, y - r], [r, y], [r * 0.75, y + r], [0.02, y + r * 1.5]]); s.bar(IRON, up(u, v, y), up(u, v, y + h), 0.06); s.bar(IRON, up(u, v - h * 0.11, y + h * 0.9), up(u, v + h * 0.11, y + h * 0.9), 0.05); for (const t of [0.42, 0.54, 0.66]) s.bar(IRON, up(u, v, y + h * t), up(u, v + h * 0.42, y + h * (t + 0.08)), 0.05); for (const t of [0.14, 0.28, 0.42]) s.bar(IRON, up(u, v + h * t, y + h * (0.42 + t * 0.19)), up(u, v + h * t, y + h * (0.66 + t * 0.19)), 0.05); };

  /** Leaded glass with iron bars, and stone posts when `lights` is more than one. */
  const glazing = (f, x, wide, y0, y1, d, lights = 1) => {
    flat(GLASS, f, pointed(x, wide, y0, y1), d); const spring = y1 - wide * 0.8, bars = max(2, round(wide / 0.6)), rise = (a) => spring + wide * 0.62 * (1 - abs(a - x) / (wide / 2)) ** 0.7;
    for (let i = 1; i < bars; i++) { const a = x - wide / 2 + (wide / bars) * i; block(IRON, f, a - 0.025, a + 0.025, y0, rise(a), d, d + 0.05); } for (let y = y0 + 0.8; y < spring + 0.2; y += 0.8) block(IRON, f, x - wide / 2, x + wide / 2, y - 0.025, y + 0.025, d, d + 0.05);
    for (let i = 1; i < lights; i++) { const a = x - wide / 2 + (wide / lights) * i; block(PALE, f, a - 0.06, a + 0.06, y0, rise(a), d, d + 0.14); }
    if (lights > 1) for (let i = 0; i < lights; i++) { const c = x - wide / 2 + (wide / lights) * (i + 0.5), h = min(spring, rise(c) - 0.6); p.trim(PALE, f, pointed(c, wide / lights - 0.12, h - 0.9, h + 0.1), 0.08, d + 0.12); }
  };
  /** A pointed window whose white sides open outward, with a course of bricks around its head. Gives its outline, to be cut out of the wall. A blind one is filled with plaster. */
  const window = (f, [x, wide, y0, y1, rim = 0.32, lights = 1, blind = false]) => {
    const big = pointed(x, wide + rim * 2, y0 - 0.22, y1 + rim * 1.3), small = pointed(x, wide, y0, y1), n = big.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.quad(i ? WHITE : DEEP, f.at(...big[i], 0), f.at(...big[j], 0), f.at(...small[j], -0.5), f.at(...small[i], -0.5)); }
    if (blind) flat(WHITE, f, small, -0.5); else glazing(f, x, wide, y0, y1, -0.5, lights); p.trim(DEEP, f, pointed(x, wide + rim * 2, y1 - wide * 0.6, y1 + rim * 1.3), 0.17, 0.04, true); return big;
  };
  const niche = (f, ring, d = -0.16, m = WHITE) => { p.reveal(BRICK, f, ring, 0, d); flat(m, f, ring, d); return ring; };
  /** A brick buttress: how wide it is, how far it stands out, and where its sloping top starts and ends. */
  const prop = (f, x, wide, out, y0, y1, foot = out) => { const a = x - wide / 2, b = x + wide / 2, l = [[foot, LOW], [out, y0], [0, y1], [0, LOW]]; s.quad(BRICK, f.at(a, LOW, foot), f.at(b, LOW, foot), f.at(b, y0, out), f.at(a, y0, out)); for (const g of [a, b]) both(BRICK, ...l.map(([d, y]) => f.at(g, y, d))); s.quad(SLATE, f.at(a - 0.07, y0 - 0.04, out + 0.14), f.at(b + 0.07, y0 - 0.04, out + 0.14), f.at(b + 0.07, y1 + 0.06, 0), f.at(a - 0.07, y1 + 0.06, 0)); both(SLATE, f.at(a - 0.07, y0 - 0.04, out + 0.14), f.at(b + 0.07, y0 - 0.04, out + 0.14), f.at(b + 0.07, y0 - 0.14, out + 0.1), f.at(a - 0.07, y0 - 0.14, out + 0.1)); };
  /** The white band under the high roofs, and the gutter over it. */
  const frieze = (f, a = 0, b = f.long, y = EAVE) => { block(WHITE, f, a, b, y - 0.85, y - 0.12, -0.2, 0.1); block(WHITE, f, a, b, y - 0.25, y - 0.05, -0.2, 0.26); block(SLATE, f, a, b, y - 0.06, y + 0.06, -0.2, 0.42); };
  const hatch = (u, v, y, toward) => { const f = toward > 0 ? side([u + 0.45, v], [u - 0.45, v]) : side([u - 0.45, v], [u + 0.45, v]); block(SLATE, f, 0, 0.9, y - 0.5, y + 0.55, -1.1, 0); flat(GLASS, f, rect(0.45, 0.6, y - 0.15, y + 0.4), 0.02); };
  return { at, k, w, p, s, side, up, sky, both, eight, rings, spin, cross, flag, glazing, window, niche, prop, frieze, hatch };
}

function cathedral() {
  const { at, k, w, p, s, side, up, sky, both, eight, rings, spin, cross, flag, window, glazing, niche, prop, frieze, hatch } = kit(50, -3), { flat, block, pointed, oval } = w;

  // ---- Roofs: the nave and choir in one, the transept across it, and the choir's five-sided end
  const slope = (v) => (v > MID ? RIDGE - ((RIDGE - EAVE) * (v - MID)) / (NORTH - MID) : RIDGE - ((RIDGE - EAVE) * (MID - v)) / (MID - SOUTH)), over = 0.4;
  const APSE = [[94.3, NORTH], [97.8, 0], [97.8, -4.9], [94.3, SOUTH]], peak = [94, MID];
  for (const v of [NORTH + over, SOUTH - over]) sky(ROOF, up(2.9, v, slope(v)), up(94.3, v, slope(v)), up(94, MID, RIDGE), up(2.9, MID, RIDGE));
  const wide = [[94.3, NORTH + over], [98.2, 0.15], [98.2, -5.05], [94.3, SOUTH - over]].map(([u, v]) => up(u, v, EAVE - 0.55)); for (let i = 0; i < 3; i++) { sky(ROOF, wide[i], wide[i + 1], up(...peak, RIDGE)); s.bar(ROOF, wide[i ? i : 0], up(...peak, RIDGE), 0.16); } s.bar(ROOF, wide[3], up(...peak, RIDGE), 0.16);
  s.bar(ROOF, up(2.9, MID, RIDGE), up(94, MID, RIDGE), 0.28); spin(GOLD, ...peak, [[0.1, RIDGE], [0.06, 26.5], [0.3, 26.8], [0.34, 27.1], [0.2, 27.4], [0.02, 27.5]]); cross(...peak, 27.4, 1.5);
  const across = (u) => RIDGE - ((RIDGE - EAVE) * abs(u - CROSS)) / (CROSS - WEST);
  for (const u of [WEST - over, EAST + over]) sky(ROOF, up(u, FOOT + 0.4, across(u)), up(u, TOP - 0.4, across(u)), up(CROSS, TOP - 0.4, RIDGE), up(CROSS, FOOT + 0.4, RIDGE)); s.bar(ROOF, up(CROSS, FOOT + 0.4, RIDGE), up(CROSS, TOP - 0.4, RIDGE), 0.28);
  // Standing seams
  for (let u = 4.2; u < 94; u += 1.35) for (const v of [NORTH + over, SOUTH - over]) if (abs(u - CROSS) > 5.6) s.bar(ROOF, up(u, v, slope(v) + 0.02), up(u, MID, RIDGE + 0.02), 0.06);
  for (let v = FOOT + 1.2; v < TOP - 0.6; v += 1.35) if (v > NORTH || v < SOUTH) for (const u of [WEST - over, EAST + over]) s.bar(ROOF, up(u, v, across(u) + 0.02), up(CROSS, v, RIDGE + 0.02), 0.06);
  hatch(45, 1.2, slope(1.2) + 0.2, 1); hatch(78.5, 1.6, slope(1.6) + 0.2, 1); hatch(60, -7, slope(-7) + 0.2, -1);

  // ---- High walls of the nave and choir, with a window in every bay
  const bays = [6.5, 12, 17.5, 23, 28.4, 34, 39.4, 44.9, 50.5, 55.8], choir = [70.8, 74.5, 78.7, 82.9, 87.1, 91.6];
  {
    const n = side([WEST, NORTH], [2.9, NORTH]), X = (u) => WEST - u; flat(BRICK, n, rect(n.long / 2, n.long, LOW, EAVE), 0, bays.map((u, i) => window(n, [X(u), 1.35, 11, 15.4, 0.32, 1, i === 0]))); frieze(n); for (const u of [14.8, 36.6, 47.7]) block(BRICK, n, X(u) - 0.45, X(u) + 0.45, 9, EAVE - 0.9, 0, 0.12);
    const c = side([94.3, NORTH], [EAST, NORTH]), Y = (u) => 94.3 - u; flat(BRICK, c, rect(c.long / 2, c.long, LOW, EAVE), 0, choir.map((u) => window(c, [Y(u), 1.5, 11, 15.7, 0.36]))); frieze(c);
    const t = side([2.9, SOUTH], [WEST, SOUTH]); flat(BRICK, t, rect(t.long / 2, t.long, LOW, EAVE), 0, bays.filter((u) => u < 14 || u > 27).map((u) => window(t, [u - 2.9, 1.35, 11.4, 15.4, 0.32]))); frieze(t); prop(t, 6.5, 1, 1, 5, 6.2); s.bar(SLATE, t.at(10.9, LOW, 0.14), t.at(10.9, EAVE, 0.14), 0.13);
    const d = side([EAST, SOUTH], [94.3, SOUTH]); flat(BRICK, d, rect(d.long / 2, d.long, LOW, EAVE), 0, choir.map((u) => window(d, [u - EAST, 1.5, 11, 15.7, 0.36]))); frieze(d);
    for (let i = 0; i < 3; i++) { const f = side(APSE[i + 1], APSE[i]), m = f.long / 2; flat(BRICK, f, rect(m, f.long, LOW, EAVE - 0.5), 0, [window(f, [m, 1.7, 10.6, 15.1, 0.36, 1, i === 0])]); frieze(f, 0, f.long, EAVE - 0.45); }
    // White plaster corners on the choir's end, as a painted row of stones
    for (const [u, v] of APSE.slice(0, 3)) for (let y = 9.6; y < 15.6; y += 0.5) spin(WHITE, u, v, [[0.2, y], [0.2, y + 0.24]], 8);
  }

  // ---- Aisles under lean-to roofs
  const seams = (m, a, b, v0, h0, v1, h1, pitch = 1.1) => { for (let u = a + 0.5; u < b; u += pitch) s.bar(m, up(u, v0, h0 + 0.02), up(u, v1, h1 + 0.02), 0.05); };
  {
    const V = 9.3, f = side([WEST, V], [2.6, V]), X = (u) => WEST - u, us = [6.4, 11.9, 23, 28.4, 34, 44.9, 50.5, 56.1]; flat(BRICK, f, rect(f.long / 2, f.long, LOW, 6.6), 0, us.map((u) => window(f, [X(u), u === 34 ? 1.4 : 1.9, 1.5, 5.3, 0.36]))); for (let x = 0.2; x < f.long; x += 0.34) block(DEEP, f, x, x + 0.17, 5.95, 6.2, 0, 0.1);
    sky(SLATE, up(2.6, V + 0.6, 6.1), up(WEST, V + 0.6, 6.1), up(WEST, NORTH, 10.25), up(2.6, NORTH, 10.25)); both(SLATE, up(2.6, V + 0.6, 6.1), up(WEST, V + 0.6, 6.1), up(WEST, V + 0.6, 5.96), up(2.6, V + 0.6, 5.96)); both(SLATE, up(2.6, V + 0.6, 5.96), up(WEST, V + 0.6, 5.96), up(WEST, V, 6.15), up(2.6, V, 6.15)); seams(SLATE, 3, WEST, V + 0.6, 6.1, NORTH, 10.25);
    for (const u of [9.3, 25.5, 31.2, 47.7, 53.4]) prop(f, X(u), 1, 1.5, 4.3, 5.6); for (const u of [22.6, 31, 47, 55]) hatch(u, 7, 8.05, 1); block(STONE, f, 0, f.long, LOW, 0.5, 0, 0.12);
  }
  {
    const V = 8.75, f = side([96.4, V], [EAST, V]), X = (u) => 96.4 - u; flat(BRICK, f, rect(f.long / 2, f.long, LOW, 5.6), 0, [74.5, 78.7, 82.9, 87.1, 91.3].map((u) => window(f, [X(u), 1.8, 1.2, 4.7, 0.3])).concat([window(f, [X(70.4), 1.4, 0.8, 4.6, 0.25, 1, true])])); for (const u of [72.3, 76.6, 80.8, 85, 89.3]) prop(f, X(u), 1, 1.5, 3.9, 5); block(STONE, f, 0, f.long, LOW, 0.3, 0, 0.12);
    const z = -14.9, g = side([EAST, z], [97.4, z]); flat(BRICK, g, rect(g.long / 2, g.long, LOW, 5.8), 0, [70.7, 74.8, 78.9, 83, 87.2].map((u) => window(g, [u - EAST, 1.8, 1.2, 4.8, 0.3]))); for (const u of [72.8, 76.8, 80.9, 85, 89.1]) prop(g, u - EAST, 1, 1.5, 3.9, 5);
    sky(SLATE, up(EAST, V + 0.6, 5.3), up(96.4, V + 0.6, 5.3), up(94.3, NORTH, 10.2), up(EAST, NORTH, 10.2)); seams(SLATE, EAST, 94.3, V + 0.6, 5.3, NORTH, 10.2); sky(SLATE, up(EAST, z - 0.5, 5.4), up(97.5, z - 0.5, 5.4), up(94.3, SOUTH, 10.2), up(EAST, SOUTH, 10.2)); seams(SLATE, EAST, 94.3, z - 0.5, 5.4, SOUTH, 10.2); for (const u of [75.5, 86]) { hatch(u, 6.4, 7.6, 1); hatch(u, -12, 7.6, -1); }
    // Around the choir's end, with corner buttresses
    const out = [[96.4, V], [103.3, 1.5], [103.3, -7.7], [97.4, z]], rim = [[96.5, V + 0.6, 5.3], [103.9, 1.7, 5.3], [103.9, -7.9, 5.3], [97.6, z - 0.5, 5.4]], inner = [[94.3, NORTH, 10.2], [97.8, 0, 9.8], [97.8, -4.9, 9.8], [94.3, SOUTH, 10.2]];
    for (let i = 0; i < 3; i++) { const h = side(out[i + 1], out[i]), l = h.long; flat(BRICK, h, rect(l / 2, l, LOW, 5.7), 0, [l * 0.28, l * 0.72].map((x) => window(h, [x, 1.8, 1.2, 4.7, 0.3]))); sky(SLATE, up(...rim[i]), up(...rim[i + 1]), up(...inner[i + 1]), up(...inner[i])); for (let j = 0; j <= 8; j++) { const t = j / 8, c = (a, b) => a.map((x, m) => mix(x, b[m], t)); s.bar(SLATE, up(...c(rim[i], rim[i + 1])), up(...c(inner[i], inner[i + 1])), j % 8 ? 0.05 : 0.14); } }
    for (const [[u, v], a] of [[out[0], 67], [out[3], -65]]) { const c = cos((a * PI) / 180), d = sin((a * PI) / 180), h = side([u - d * 0.55, v + c * 0.55], [u + d * 0.55, v - c * 0.55]); prop(d > 0 ? side([u + d * 0.55, v - c * 0.55], [u - d * 0.55, v + c * 0.55]) : h, 0.55, 1.1, 1.6, 3.9, 5.2); }
    // The two sloping walls that hold up the choir's end, open below
    for (const [a, b] of [[[97.6, 0], [105, 2.6]], [[97.6, -4.9], [105, -8.8]]]) {
      const h = side(a, b), l = h.long, top = (x) => 12.9 - (4.7 * x) / l, ring = [[0, 11]]; for (let x = 0.6; x <= 4.8; x += 0.6) ring.push([x, top(x) - 1.35 - 0.35 * (1 - sin((x / 4.8) * PI))]); ring.push([5, LOW], [l, LOW], [l, top(l)], [0, top(0)]); k.slab(BRICK, h, ring, -0.45, 0.45);
      for (const d of [-0.55, 0.55]) both(TILE, h.at(0, top(0), d), h.at(l + 0.1, top(l), d), h.at(l + 0.1, top(l) + 0.28, 0), h.at(0, top(0) + 0.28, 0)); flat(BRICK, side(...[[b[0], b[1] - 0.45], [b[0], b[1] + 0.45]]), rect(0.45, 0.9, LOW, 8.2), 0);
    }
    // A small round chapel on the south side, under a pointed roof
    rings(BRICK, 94.3, -17, [[2.35, LOW], [2.35, 6.4]]); rings(WHITE, 94.3, -17, [[2.45, 6.2], [2.55, 6.6]]); rings(ROOF, 94.3, -17, [[2.75, 6.6], [2.3, 7.9], [1.5, 9.1], [0.9, 9.7], [0.75, 9.8]]); rings(GLASS, 94.3, -17, [[0.7, 9.8], [0.7, 10.6]]); rings(ROOF, 94.3, -17, [[0.95, 10.6], [0.8, 11], [0.3, 11.4], [0.04, 12]]); spin(GOLD, 94.3, -17, [[0.02, 11.9], [0.16, 12.1], [0.02, 12.3]], 8);
  }
  // The strip of red tiles beside the nave, where the abbey's roofs begin
  sky(TILE, up(31, SOUTH, 10.75), up(WEST, SOUTH, 10.75), up(WEST, -10.3, 9.8), up(31, -10.3, 9.8)); sky(TILE, up(19, SOUTH, 13.95), up(31, SOUTH, 7.1), up(31, -10.3, 7.1), up(19, -10.3, 13.95)); sky(TILE, up(19, SOUTH, 13.95), up(19, -10.3, 13.95), up(14.8, -10.3, 10.7), up(14.8, SOUTH, 10.7)); { const f = side([14.8, SOUTH], [14.8, -10.3]); flat(PINK, f, rect(1, 2, LOW, 10.7), 0); }

  // ---- Transept
  for (const [f, X, list] of [[side([WEST, TOP], [WEST, NORTH]), (v) => TOP - v, [8]], [side([EAST, NORTH], [EAST, TOP]), (v) => v - NORTH, [8]], [side([WEST, SOUTH], [WEST, FOOT]), (v) => SOUTH - v, [-13]], [side([EAST, FOOT], [EAST, SOUTH]), (v) => v - FOOT, [-13]]]) { flat(BRICK, f, rect(f.long / 2, f.long, LOW, EAVE), 0, list.map((v) => window(f, [X(v), 1.9, 11.2, 15.7, 0.42]))); frieze(f, 0.1, f.long); }
  /** The outline of a gable with hollow sides, given as half widths and heights. */
  const gable = (f, m, list, d0, face = true) => { const ring = [[0, LOW], [f.long, LOW], ...list.map(([x, y]) => [m + x, y]), ...[...list].reverse().filter(([x]) => x > 0).map(([x, y]) => [m - x, y])]; if (face) k.slab(BRICK, f, ring.map(([x, y]) => [x, max(y, 16)]).filter(([, y], i) => i > 1 || y), d0, -0.02); const pts = ring.slice(2); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; both(PALE, f.at(...a, 0.14), f.at(...b, 0.14), f.at(...b, d0 - 0.1), f.at(...a, d0 - 0.1)); both(WHITE, f.at(...a, 0.13), f.at(...b, 0.13), f.at(b[0], b[1] - 0.22, 0.13), f.at(a[0], a[1] - 0.22, 0.13)); } return ring; };
  {
    const f = side([EAST, TOP], [WEST, TOP]), m = f.long / 2, prof = [[m, 17.2], [4.6, 18.7], [3.4, 20.8], [2.3, 23.2], [1.45, 25], [1.15, 25.7], [1.2, 26.1], [0.75, 26.6], [0, 26.8]], ring = gable(f, m, prof, -0.7), house = (x) => niche(f, [[x - 0.8, 5.6], [x + 0.8, 5.6], [x + 0.8, 7.2], [x, 8.1], [x - 0.8, 7.2]]);
    const four = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI, r = 0.62 + 0.2 * abs(cos(2 * a)); return [m + r * cos(a), 20.6 + r * sin(a)]; });
    flat(BRICK, f, ring, 0, [window(f, [m, 3, 8.6, 15.9, 0.4, 4]), niche(f, p.arch(m - 3.5, 0.95, 11.2, 12.8)), niche(f, p.arch(m + 3.5, 0.95, 11.2, 12.8)), house(m - 3.1), house(m + 3.1), niche(f, p.arch(m + 0.4, 1.2, LOW, 3.1))]); flat(WHITE, f, four, 0.02); p.trim(DEEP, f, four, 0.12, 0.06);
    for (const x of [0.5, f.long - 0.5]) prop(f, x, 1.05, 1.4, 8.4, 9.3, 2.5); for (const [x, y] of [[m - 2, 19], [m + 2, 19]]) { s.bar(IRON, f.at(x - 0.25, y, 0.05), f.at(x + 0.25, y + 0.5, 0.05), 0.06); s.bar(IRON, f.at(x + 0.25, y, 0.05), f.at(x - 0.25, y + 0.5, 0.05), 0.06); } block(DEEP, f, 0, f.long, 8.45, 8.6, 0, 0.1);
    for (const o of [-0.25, 0, 0.25]) s.bar(COPPER, f.at(m, 26.8, -0.3), f.at(m + o * 1.6, 28 - abs(o) * 1.4, -0.3), 0.16);
  }
  {
    const f = side([WEST, FOOT], [EAST, FOOT]), m = f.long / 2, prof = [[m, 17.3], [5.1, 18.7], [4.3, 20.5], [3.3, 22.8], [2.6, 24.2], [2.5, 24.5], [2, 24.6], [1.6, 25.3], [1.05, 25.6], [1.05, 26.9], [0.6, 27.3], [0, 27.45]], ring = gable(f, m, prof, -0.7); flat(BRICK, f, ring, 0);
    for (const [o, top] of [[-2, 21.4], [0, 23.2], [2, 21.4]]) { const r = pointed(m + o, 1.1, 14.4, top); flat(DARK, f, r, 0.015); p.trim(DEEP, f, r, 0.13, 0.05); for (let y = 14.9; y < top - 1.2; y += 0.4) { s.bar(DEEP, f.at(m + o - 0.45, y, 0.02), f.at(m + o, y + 0.25, 0.02), 0.07); s.bar(DEEP, f.at(m + o, y + 0.25, 0.02), f.at(m + o + 0.45, y, 0.02), 0.07); } }
    for (const o of [-1, 1]) { block(WHITE, f, m + o * m - 0.5, m + o * m + 0.5, 16.4, 17.2, -0.6, 0.35); block(WHITE, f, m + o * 2.35 - 0.35, m + o * 2.35 + 0.35, 24.1, 24.5, -0.6, 0.3); }
    block(WHITE, f, m - 0.7, m + 0.7, 25, 26.4, 0, 0.08); s.bar(IRON, f.at(m, 26, 0.1), f.at(m - 0.3, 25.4, 0.35), 0.05); for (let i = 0; i <= 6; i++) { const a = PI + (i / 6) * PI; s.bar(IRON, f.at(m + 0.42 * cos(a), 26 + 0.42 * sin(a), 0.09), f.at(m + 0.56 * cos(a), 26 + 0.56 * sin(a), 0.09), 0.04); }
    for (const [a, h] of [[-0.62, 28.1], [-0.35, 28.8], [0, 29.3], [0.35, 28.8], [0.62, 28.1]]) s.bar(COPPER, f.at(m + a * 0.3, 27.4, -0.3), f.at(m + a, h, -0.3), 0.2);
  }

  // ---- The three copper turrets on the crossing and the transept
  const lantern = (u, v, r, y0, y1, posts = 0.11) => { rings(SHADE, u, v, [[r * 0.3, y0], [r * 0.3, y1]]); for (const [x, , z] of eight(u, v, r, 0)) k.turned(COPPER, x, -z, [[posts, y0], [posts, y1]], 6); const c = eight(u, v, r, y0 + 0.02), d = eight(u, v, r, y1 - 0.1); for (let i = 0; i < 8; i++) { s.bar(COPPER, d[i], d[(i + 1) % 8], 0.2); s.bar(COPPER, c[i].map((x, j) => x + (j === 1 ? (y1 - y0) * 0.3 : 0)), c[(i + 1) % 8].map((x, j) => x + (j === 1 ? (y1 - y0) * 0.3 : 0)), 0.07); } };
  {
    const [u, v] = [63.3, -2.6]; rings(SLATE, u, v, [[2.35, 20], [2.35, 26.3], [2.5, 26.4], [2.5, 26.55], [2.2, 26.6]]); lantern(u, v, 2.15, 26.6, 29.5, 0.17);
    for (const [a, b] of [[-0.8, 0.5], [0.8, -0.4], [0, 0.9]]) spin("metal #7d7a70", u + a, v + b, [[0.5, 27], [0.44, 27.2], [0.3, 27.7], [0.1, 27.9]], 10);
    rings(COPPER, u, v, [[2.2, 29.3], [2.55, 29.6], [2.55, 29.85], [2.2, 30.1], [2.15, 30.6], [1.95, 31.1], [1.55, 31.6], [1.35, 31.95], [1.35, 32.05]], 8, { base: true }); lantern(u, v, 1.2, 32, 34, 0.14);
    rings(COPPER, u, v, [[1.3, 33.9], [1.62, 34.15], [1.62, 34.4], [1.35, 34.6], [1.5, 35.1], [1.4, 35.7], [1, 36.3], [0.5, 36.8], [0.3, 37.3], [0.18, 38], [0.07, 39.3]], 8, { base: true }); flag(u, v, 39.6, 2.7, 0.3);
  }
  for (const v of [8, -12.2]) { const u = 63.3; rings(SLATE, u, v, [[0.95, 24], [0.95, 26.2], [1.08, 26.3], [1.08, 26.4]]); lantern(u, v, 0.85, 26.4, 28, 0.1); rings(COPPER, u, v, [[0.9, 27.9], [1.3, 28.1], [1.3, 28.25], [1, 28.4], [1.05, 28.8], [0.9, 29.3], [0.5, 29.8], [0.25, 30.2], [0.14, 31], [0.05, 32.2]], 8, { base: true }); flag(u, v, 32.45, 1.9, 0.2); }

  // ---- The front: two slim brick towers with a tall white wall between them
  for (const [v, slits, flip] of [[2, [18.6, 16, 13.4, 10.9, 8.2, 5.6, 3], 1], [-7.15, [20, 17.9, 15.3, 12.6, 9.7, 6.7], -1]]) {
    const u = 1.3, R = 2.1; rings(BRICK, u, v, [[R + 0.1, LOW], [R + 0.04, 9], [R, 24.8], [R + 0.13, 24.9], [R + 0.13, 25.05], [R, 25.1], [R, 25.9]]); rings(STONE, u, v, [[R + 0.2, LOW], [R + 0.17, 0.65], [R + 0.1, 0.75]], 8, { cap: false });
    rings(SLATE, u, v, [[R + 0.05, 25.6], [R + 0.4, 26.1], [R + 0.45, 26.4]], 8, { base: true }); rings(COPPER, u, v, [[R + 0.48, 26.4], [R + 0.3, 26.6], [R + 0.1, 27.2], [1.85, 27.75], [1.65, 27.95]]); rings(SLATE, u, v, [[1.45, 27.9], [1.25, 28.4], [1.35, 28.55], [1.35, 28.7], [1.05, 28.95], [0.98, 29.3]]);
    rings(COPPER, u, v, [[0.98, 29.3], [0.52, 34], [0.12, 38.7]]); spin(GOLD, u, v, [[0.12, 38.6], [0.05, 39.6]], 8); spin(GOLD, u, v, [[0.05, 39.5], [0.27, 39.7], [0.3, 40.2], [0.24, 40.45], [0.05, 40.6]], 10); flag(u, v, 40.5, 2.5, 0.08);
    const c = eight(u, v, R + 0.02, 0), faces = c.map((a, i) => { const b = c[(i + 1) % 8]; return w.wall([a[0], -a[2]], [b[0], -b[2]]); }), front = [3, 1, 5, 7];
    for (const i of front) { const f = faces[i], x = f.long / 2 + (i === 3 ? 0.1 * flip : 0), r = pointed(x, 0.42, 21.5, 23.1); flat(SHADE, f, r, 0.03); p.trim(DEEP, f, r, 0.13, 0.06); for (let y = 21.7; y < 22.8; y += 0.22) block("paint #4a4038", f, x - 0.2, x + 0.2, y, y + 0.06, 0.03, 0.07); }
    for (const y of slits) flat(SHADE, faces[flip > 0 ? 3 : 4], rect(flip > 0 ? faces[3].long / 2 + 0.15 : faces[4].long / 2 - 0.2, 0.2, y, y + 0.7), 0.1); for (const f of faces) p.trim(DEEP, f, p.arch(f.long / 2, 0.75, 25.1, 25.5, 0.7), 0.12, 0.03, true);
  }
  // The stepped buttress on the south tower
  { const f = side([-0.6, -8.6], [-0.6, -10.2]), l = f.long; block(BRICK, f, 0, l - 0.4, LOW, 11.2, -2.4, 0); block(BRICK, f, 0, l, LOW, 7.3, -2.4, 0.05); const [a, b, c, d] = [f.at(-0.1, 11.2, 0.12), f.at(l - 0.28, 11.2, 0.12), f.at(l - 0.28, 11.2, -2.5), f.at(-0.1, 11.2, -2.5)], t = f.at(0.3, 12.2, -1.2); for (const [x, y] of [[a, b], [b, c], [c, d], [d, a]]) both(COPPER, x, y, t); block("metal #3d4a50", f, 0.25, 1.05, 2, 2.6, 0.05, 0.09); }
  {
    const f = side([1.7, 0.4], [1.7, -5.55]), m = f.long / 2, W = m, D = 1.2, win = p.arch(m, 2.5, 7.55, 14.1), bell = [[-0.78, 18.15], [-0.4, 18], [0.4, 18], [0.78, 18.15], [0.78, 18.5], [0.5, 19.1], [0.45, 19.5], [0.25, 19.8], [-0.25, 19.8], [-0.45, 19.5], [-0.5, 19.1], [-0.78, 18.5]].map(([x, y]) => [m + x, y]), small = [[-0.45, 21.1], [0, 20.95], [0.45, 21.1], [0.52, 21.35], [0.3, 21.6], [0.27, 21.85], [0, 22.05], [-0.27, 21.85], [-0.3, 21.6], [-0.52, 21.35]].map(([x, y]) => [m + x, y]);
    const rim = p.arch(m, 3, 7.2, 14.45); flat(PLASTER, f, rect(m, W * 2, LOW, 24.6), 0, [rim, bell, small]);
    for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length; s.quad(WHITE, f.at(...rim[i], 0), f.at(...rim[j], 0), f.at(...win[j], -0.6), f.at(...win[i], -0.6)); } p.sash(IRON, GLASS, f, win, -0.6, { bars: [4, 8], wide: 0.09, thin: 0.05, posts: 0 });
    for (const r of [bell, small]) { p.reveal(PLASTER, f, r, 0, -0.4); flat(GLASS, f, r, -0.4); p.trim(WHITE, f, r, 0.24, 0.12); } for (const o of [-0.25, 0.25]) block(IRON, f, m + o - 0.02, m + o + 0.02, 18.05, 19.6, -0.4, -0.36); for (const y of [18.5, 19, 19.4]) block(IRON, f, m - 0.5, m + 0.5, y, y + 0.04, -0.4, -0.36);
    // Corner strips, and a cornice that bends up in the middle
    for (const o of [-1, 1]) { const x = m + o * 2.35; block(WHITE, f, x - 0.3, x + 0.3, 17.6, 24.2, 0, 0.1); block(WHITE, f, x - 0.4, x + 0.4, 24.2, 24.65, 0, 0.24); }
    const bend = (x) => 17.35 + 0.55 * max(0, cos(min(1, abs(x) / 1.7) * PI) * 0.5 + 0.5); for (let i = 0; i < 24; i++) { const a = -m + (i / 24) * 2 * m, b = -m + ((i + 1) / 24) * 2 * m; for (const [h, d] of [[0, 0.12], [0.14, 0.24]]) { s.quad(WHITE, f.at(m + a, bend(a) + h, d), f.at(m + b, bend(b) + h, d), f.at(m + b, bend(b) + h + 0.14, d), f.at(m + a, bend(a) + h + 0.14, d)); } both(SLATE, f.at(m + a, bend(a) + 0.29, 0.26), f.at(m + b, bend(b) + 0.29, 0.26), f.at(m + b, bend(b) + 0.36, 0), f.at(m + a, bend(a) + 0.36, 0)); both(WHITE, f.at(m + a, bend(a), 0.12), f.at(m + b, bend(b), 0.12), f.at(m + b, bend(b), 0), f.at(m + a, bend(a), 0)); }
    // The gable: hollow sides, two scrolls and a raised middle
    const half = [[2.95, 24.6], [2.5, 24.75], [2.15, 25.1], [1.95, 25.6], [1.9, 26.05], [2, 26.15], [2, 26.4], [1.5, 26.45], [1.05, 26.6], [0.78, 26.9], [0.72, 27.5], [0.8, 27.65], [0, 27.75]], ring = [...[...half].reverse().slice(1).reverse().map(([x, y]) => [m + x, y]), [m, 27.75], ...[...half].reverse().slice(1).map(([x, y]) => [m - x, y])];
    k.slab(PLASTER, f, ring, -D, 0); for (let i = 0; i + 1 < ring.length; i++) { const [a, b] = [ring[i], ring[i + 1]]; both(SLATE, f.at(...a, 0.2), f.at(...b, 0.2), f.at(...b, -D - 0.1), f.at(...a, -D - 0.1)); both(WHITE, f.at(a[0], a[1], 0.18), f.at(b[0], b[1], 0.18), f.at(b[0], b[1] - 0.2, 0.18), f.at(a[0], a[1] - 0.2, 0.18)); }
    for (const o of [-1, 1]) { k.hoop(WHITE, f, [m + o * 1.15, 26.3], [[0.3, 0], [0.3, 0.2], [0.14, 0.2], [0.14, 0]], 16); const [x, , z] = f.at(m + o * 1.7, 0, -0.5); k.turned(COPPER, x, -z, [[0.26, 26.4], [0.12, 26.55], [0.3, 26.9], [0.24, 27.1], [0.1, 27.25]], 10); k.turned(GOLD, x, -z, [[0.1, 27.2], [0.16, 27.4], [0.03, 27.75]], 8); }
    flat(BRONZE, f, oval(m, 27.1, 0.24, 0.3, 14), 0.05); { const [x, , z] = f.at(m, 0, -0.5), b = f.at(m - 0.62, 30, -0.5), c = f.at(m + 0.62, 30, -0.5); s.bar(IRON, [x, 27.7, z], [x, 28.4, z], 0.1); s.bar(GOLD, [x, 28.3, z], [x, 30.8, z], 0.15); s.bar(GOLD, b, c, 0.15); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; s.bar(GOLD, f.at(m, 30, -0.5), f.at(m + 0.42 * cos(a), 30 + 0.42 * sin(a), -0.5), 0.04); } }
    // Golden suns with the letters IHS and MARIA's sign
    const sun = (y, wavy) => {
      for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI, r = i % 2 ? 0.98 : 1.22, t = 0.055, g = (b, l) => f.at(m + l * cos(b), y + l * sin(b), 0.14 + (i % 2) * 0.02), h = wavy && i % 2 ? 0.05 : 0; both(GOLD, g(a - t / 1.2, 0.5), g(a + t / 1.2, 0.5), g(a + h + 0.03, r * 0.8), g(a, r), g(a + h - 0.03, r * 0.8)); }
      flat("paint #2b2723", f, oval(m, y, 0.5, 0.58, 28), 0.2); for (let i = 0; i < 5; i++) { const a = PI / 2 + (i / 5) * 2 * PI, c = f.at(m + 0.86 * cos(a), y + 0.86 * sin(a), 0.22); p.ball(BRONZE, c, 0.13, 8); for (const o of [-0.16, 0.16]) p.ball(BRONZE, f.at(m + 0.86 * cos(a) + o, y + 0.86 * sin(a) + 0.03, 0.18), 0.1, 6, 0.06); }
      for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI, b = ((i + 1) / 20) * 2 * PI; s.bar(BRONZE, f.at(m + 0.5 * cos(a), y + 0.58 * sin(a), 0.22), f.at(m + 0.5 * cos(b), y + 0.58 * sin(b), 0.22), 0.09); }
      const line = (...l) => { for (let i = 0; i + 1 < l.length; i++) s.bar(GOLD, f.at(m + l[i][0], y + l[i][1], 0.23), f.at(m + l[i + 1][0], y + l[i + 1][1], 0.23), 0.06, 0.03); };
      if (wavy) { line([-0.34, -0.2], [-0.34, 0.2], [-0.16, 0.12], [-0.34, 0], [-0.12, -0.2]); line([-0.2, -0.24], [0, 0.4], [0.2, -0.24]); line([0.08, -0.2], [0.22, 0.2], [0.36, -0.2]); line([-0.1, 0], [0.32, 0]); }
      else { line([-0.34, -0.2], [-0.34, 0.2]); line([-0.17, -0.2], [-0.17, 0.2]); line([0.07, -0.2], [0.07, 0.2]); line([-0.17, 0], [0.07, 0]); line([-0.05, 0], [-0.05, 0.42]); line([-0.13, 0.32], [0.03, 0.32]); line([0.36, 0.17], [0.24, 0.2], [0.19, 0.08], [0.35, -0.06], [0.3, -0.19], [0.17, -0.17]); p.ball(GOLD, f.at(m - 0.05, y - 0.36, 0.23), 0.08, 8); }
    }; sun(24.15, false); sun(16.05, true); for (const o of [-1, 1]) for (let i = 0; i < 5; i++) block(BRICK, f, m + o * (0.6 + i * 0.13) - 0.05, m + o * (0.6 + i * 0.13) + 0.05, 15.12 - i * 0.12, 15.35 - i * 0.12, 0, 0.03);
    // Two painted coats of arms
    for (const [o, a, b] of [[-1, "paint #3f63a8", "gold #c99a35"], [1, "paint #3d6b4c", "paint #b9483c"]]) { const x = m + o * 2.15, y = 8.25; flat("paint #b9c3cc", f, oval(x, y, 0.42, 0.55, 20), 0.02); flat(a, f, oval(x, y - 0.08, 0.24, 0.32, 14), 0.03); flat(b, f, oval(x, y + 0.34, 0.15, 0.13, 10), 0.03); flat(b, f, oval(x, y - 0.06, 0.09, 0.1, 10), 0.04); }

    // The stone portal: paired columns, a broken pediment, and a framed inscription under a round one
    const door = p.arch(m, 1.95, LOW, 3.75), Q = (o, y0, y1, h, d, mat = STONE) => block(mat, f, m + o - h, m + o + h, y0, y1, 0, d);
    flat(SHADE, f, p.arch(m, 1.95, LOW, 3.75), 0.05); block(OAK, f, m, m + 0.97, 0.45, 2.75, 0.05, 0.12); flat(GLASS, f, [[m - 0.97, 2.8], [m + 0.97, 2.8], ...p.arch(m, 1.95, LOW, 3.75).slice(2)], 0.07); p.trim(PALE, f, door, 0.24, 0.32); for (const o of [-1, 1]) { Q(o * 1.1, LOW, 2.8, 0.14, 0.34, PALE); Q(o * 1.1, 2.62, 2.85, 0.2, 0.42, PALE); }
    for (const o of [-1, 1]) {
      for (const [x, d] of [[1.52, 0.75], [2.05, 0.45]]) { Q(o * x, LOW, 1.35, 0.24, d + 0.12); Q(o * x, 1.3, 1.42, 0.29, d + 0.17); const [e, , z] = f.at(m + o * x, 0, d - 0.12); k.turned(PALE, e, -z, [[0.21, 1.42], [0.18, 1.55], [0.16, 1.62], [0.17, 2.4], [0.14, 3.7], [0.17, 3.74], [0.2, 3.9], [0.22, 4.05]], 12); Q(o * x, 4.02, 4.12, 0.25, d + 0.1); Q(o * x, 4.12, 4.5, 0.21, d + 0.05); Q(o * x, 1.42, 4.02, 0.17, 0.12); }
      Q(o * 1.78, 4.5, 4.62, 0.65, 0.85); Q(o * 1.78, 4.62, 4.74, 0.7, 0.98);
      // Half of the broken pediment, with a seated child and an urn on it
      const x0 = m + o * 2.25, x1 = m + o * 1.12, r = [[x0, 4.74], [x1, 4.74], [x1, 5.5], [m + o * 1.3, 5.52]]; k.slab(STONE, f, o > 0 ? [r[1], r[0], r[3], r[2]] : [r[0], r[1], r[2], r[3]], 0, 0.55); s.bar(PALE, f.at(x0, 4.84, 0.6), f.at(x1, 5.58, 0.6), 0.16, 0.2);
      const c = f.at(m + o * 1.52, 5.75, 0.4); p.ball(PALE, c, 0.17, 8, 0.22); p.ball(PALE, f.at(m + o * 1.5, 6.1, 0.42), 0.11, 8); s.bar(PALE, c, f.at(m + o * 1.85, 5.35, 0.55), 0.12); s.bar(PALE, f.at(m + o * 1.52, 5.9, 0.42), f.at(m + o * 1.25, 5.95, 0.5), 0.07); const [e, , z] = f.at(m + o * 2.2, 0, 0.42); k.turned(STONE, e, -z, [[0.17, 4.74], [0.17, 5], [0.08, 5.08], [0.22, 5.35], [0.18, 5.5], [0.07, 5.58], [0.14, 5.72], [0.02, 6.05]], 10);
      for (let i = 0; i < 4; i++) s.bar(PALE, f.at(m + o * 0.72, 3.75, 0.14), f.at(m + o * (1.05 + i * 0.05), 4.05 - i * 0.16, 0.16), 0.09); Q(o * 0.92, 4.75, 6.75, 0.14, 0.28); Q(o * 0.92, 5.1, 6.4, 0.07, 0.36, PALE); Q(o * 0.92, 6.65, 6.85, 0.24, 0.42);
    }
    Q(0, 4.12, 4.5, 1.35, 0.2); Q(0, 4.5, 4.74, 1.35, 0.4); Q(0, 4.74, 6.85, 0.95, 0.12); Q(0, 5.2, 6.35, 0.62, 0.2, "paint #3b4146"); for (let i = 0; i < 9; i++) Q(0, 5.3 + i * 0.112, 5.34 + i * 0.112, i % 3 ? 0.5 : 0.42, 0.215, "gold #b59a55");
    p.ball(STONE, f.at(m, 4.45, 0.45), 0.36, 10, 0.5); p.ball(PALE, f.at(m, 4.75, 0.62), 0.16, 8); for (const o of [-1, 1]) for (const [a, y] of [[0.38, 4.75], [0.42, 4.35], [0.28, 4]]) p.ball(PALE, f.at(m + o * a, y, 0.42), 0.13, 8);
    const seg = Array.from({ length: 11 }, (_, i) => { const a = PI * (0.17 + (0.66 * i) / 10); return [m + 1.32 * cos(a), 6.25 + 1.15 * sin(a)]; }); k.slab(STONE, f, [[m - 1.12, 6.85], [m + 1.12, 6.85], ...seg], 0, 0.3); for (let i = 0; i < 10; i++) s.bar(PALE, f.at(...seg[i], 0.36), f.at(...seg[i + 1], 0.36), 0.16, 0.24); Q(0, 6.83, 6.97, 1.2, 0.46); s.bar(PALE, f.at(m, 6.95, 0.33), f.at(m, 7.2, 0.33), 0.06); for (const o of [-0.16, 0, 0.16]) p.ball(PALE, f.at(m + o, 7.18, 0.32), 0.09, 6);
    { const [e, , z] = f.at(m, 0, 0.25); k.turned(PALE, e, -z, [[0.2, 7.4], [0.1, 7.5], [0.08, 7.65]], 8); p.ball("stone #a8a08c", f.at(m, 7.95, 0.25), 0.29, 12); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.ball(GOLD, f.at(m + 0.42 * cos(a), 7.95 + 0.42 * sin(a), 0.25), 0.05, 6); } } block("stone #8f8b80", f, m - 2.6, m + 2.6, LOW, 0.5, 0, 0.95);
  }
  // Low brick walls on both sides of the towers, which close off the aisle and the abbey's court
  {
    const f = side([2.6, 10.8], [2.6, 3.4]), X = (v) => 10.8 - v, l = f.long, high = (x) => mix(6.6, 10.5, x / l), holes = [niche(f, pointed(X(5.6), 1.9, 0.5, 5), -0.45), niche(f, pointed(X(6.9), 0.85, 5.9, 7.6)), niche(f, pointed(X(9.4), 0.7, 3.4, 5.1)), niche(f, pointed(X(4.85), 0.85, 6.4, 8.9))]; flat(BRICK, f, [[0, LOW], [l, LOW], [l, high(l)], [0, high(0)]], 0, holes); p.trim(DEEP, f, pointed(X(5.6), 1.9, 0.5, 5), 0.17, 0.04, true); block(SHADE, f, X(4.85) - 0.4, X(4.85) + 0.4, 6.7, 7.6, -0.16, -0.1); both(PALE, f.at(-0.1, high(0), 0.15), f.at(l, high(l), 0.15), f.at(l, high(l) + 0.05, -0.8), f.at(-0.1, high(0) + 0.05, -0.8)); { const g = side([3.4, 10.8], [2.6, 10.8]); flat(BRICK, g, rect(0.4, 0.8, LOW, 6.6), 0); }
    // A bronze figure of Christ in the niche, only as a simple shape
    const [e, , z] = f.at(X(5.6), 0, 0.05), c = X(5.6); block(BRICK, f, c - 0.5, c + 0.5, LOW, 1.25, -0.4, 0.45); k.turned(BRONZE, e, -z, [[0.42, 1.25], [0.4, 1.4], [0.3, 2.2], [0.24, 2.6], [0.3, 3.1], [0.27, 3.3], [0.08, 3.4], [0.06, 3.45]], 10); p.ball(BRONZE, [e, 3.62, z], 0.15, 8, 0.19); s.bar(BRONZE, f.at(c - 0.25, 3.15, 0.1), f.at(c - 0.45, 3.35, 0.35), 0.11); s.bar(BRONZE, f.at(c + 0.27, 3.15, 0.1), f.at(c + 0.1, 2.8, 0.35), 0.11);
    const g = side([2.7, -9.2], [2.7, -21.4]), n = g.long, top = (x) => mix(9.9, 4.9, x / n), arches = [[3.1, 1.5, 4.1, 7.6], [5.6, 1.5, 4.1, 6.9], [8.1, 1.5, 3.6, 5.9]].map((a) => pointed(...a)), gate = p.arch(3.2, 1.15, LOW, 3, 0.8); k.slab(BRICK, g, [[0, LOW], [n, LOW], [n, top(n)], [0, top(0)]], -1.2, -0.3); flat(BRICK, g, [[0, LOW], [n, LOW], [n, top(n)], [0, top(0)]], 0, [...arches, gate]); for (const r of arches) { p.reveal(BRICK, g, r, 0, -0.25); flat(DARK, g, r, -0.25); p.trim(DEEP, g, r, 0.15, 0.04, true); } p.reveal(WHITE, g, gate, 0, -0.28); flat(SHADE, g, gate, -0.28); p.trim(WHITE, g, gate, 0.2, 0.08); block(SLATE, g, 0, n, 3.75, 3.9, 0, 0.12);
    both(COPPER, g.at(0, top(0), 0.2), g.at(n + 0.1, top(n), 0.2), g.at(n + 0.1, top(n) + 0.35, -0.6), g.at(0, top(0) + 0.35, -0.6)); both(COPPER, g.at(0, top(0) + 0.35, -0.6), g.at(n + 0.1, top(n) + 0.35, -0.6), g.at(n + 0.1, top(n), -1.4), g.at(0, top(0), -1.4)); const z1 = side([2.7, -21.4], [3.9, -21.4]); flat(BRICK, z1, rect(0.6, 1.2, LOW, 4.9), 0);
  }

  // ---- The north porch in yellow plaster, with a curling white gable
  {
    const V = 14.4, a = 36, b = 42.7, c = (a + b) / 2, f = side([b, V], [a, V]), m = f.long / 2, door = p.arch(m, 2, LOW, 3.4), H = 4.35;
    for (const h of [side([a, V], [a, 9.3]), side([b, 9.3], [b, V])]) { const l = h.long, x = l / 2; flat("concrete #cbb07c", h, rect(x, l, LOW, H), 0, [rect(x, 0.8, 1.7, 3.1)]); p.reveal(WHITE, h, rect(x, 0.8, 1.7, 3.1), 0, -0.2); p.sash(IRON, GLASS, h, rect(x, 0.8, 1.7, 3.1), -0.2, { bars: [3, 4], thin: 0.04 }); p.trim(WHITE, h, rect(x, 0.8, 1.7, 3.1), 0.14, 0.05); for (const o of [-0.7, 0, 0.7]) flat(WHITE, h, oval(x + o, 3.5, 0.14, 0.14, 10), 0.04); for (const o of [0.35, l - 0.35]) block(WHITE, h, o - 0.35, o + 0.35, LOW, H, 0, 0.08); block(WHITE, h, 0, l, LOW, 0.5, 0, 0.1); block(WHITE, h, 0, l, H - 0.55, H, 0, 0.12); block(SLATE, h, 0, l, H, H + 0.1, -0.3, 0.55); }
    flat(YELLOW, f, rect(m, f.long, LOW, 5.2), 0, [door]); p.reveal(WHITE, f, door, 0, -0.5); flat(OAK, f, door, -0.5); flat(GLASS, f, p.arch(m, 1.8, 2.5, 3.3), -0.46); block("paint #2c3a35", f, m - 0.03, m + 0.03, LOW, 2.4, -0.5, -0.44); block(WHITE, f, m - 1, m + 1, 2.35, 2.5, -0.5, -0.4); p.trim(WHITE, f, door, 0.28, 0.12, true); block(WHITE, f, m - 0.16, m + 0.16, 3.35, 3.85, 0, 0.2);
    for (const o of [-1, 1]) { for (const x of [3, 1.6]) { block(WHITE, f, m + o * x - 0.3, m + o * x + 0.3, LOW, 3.85, 0, 0.12); block(WHITE, f, m + o * x - 0.36, m + o * x + 0.36, 3.65, 3.85, 0, 0.18); } flat(SHADE, f, rect(m + o * 2.3, 0.26, 1.2, 2.3), 0.02); p.trim(WHITE, f, rect(m + o * 2.3, 0.26, 1.2, 2.3), 0.07, 0.04); block(WHITE, f, m + o * 2.35 - 1.05, m + o * 2.35 + 1.05, 3.95, 4.3, 0, 0.26); block(SLATE, f, m + o * 2.35 - 1.12, m + o * 2.35 + 1.12, 4.3, 4.38, 0, 0.36); block(SHADE, f, m + o * 0.6 - 0.5, m + o * 0.6 + 0.5, 4.1, 4.45, 0, 0.04); }
    p.slabs(WHITE, f, 0, f.long, [[4.65, 4.9, 0.16], [4.9, 5.12, 0.32]], -0.2); block(SLATE, f, -0.35, f.long + 0.35, 5.12, 5.2, -0.2, 0.4);
    const half = [[3.1, 5.2], [3.15, 5.7], [2.95, 6.1], [2.55, 6.35], [2.35, 6.9], [2.45, 7.35], [2.1, 7.5], [2.05, 7.75], [2.2, 8.2], [1.95, 8.55], [1.4, 8.7], [1.3, 9], [1.4, 9.4], [1.15, 9.7], [0.8, 9.8], [0.78, 10.4], [0.9, 10.55], [0.55, 10.85]], ring = [...half.map(([x, y]) => [m + x, y]), [m, 11], ...[...half].reverse().map(([x, y]) => [m - x, y])]; k.slab(YELLOW, f, ring, -0.5, 0);
    for (let i = 0; i + 1 < ring.length; i++) { const [x, y] = [ring[i], ring[i + 1]]; both(COPPER, f.at(...x, 0.14), f.at(...y, 0.14), f.at(...y, -0.62), f.at(...x, -0.62)); s.bar(WHITE, f.at(x[0] + (m - x[0]) * 0.05, x[1] - 0.08, 0.08), f.at(y[0] + (m - y[0]) * 0.05, y[1] - 0.08, 0.08), 0.24, 0.16); }
    for (const o of [-1, 1]) { block(WHITE, f, m + o * 2.05 - 0.17, m + o * 2.05 + 0.17, 5.2, 7.4, 0, 0.12); block(WHITE, f, m + o * 1.65 - 0.15, m + o * 1.65 + 0.15, 7.5, 8.6, 0, 0.12); for (const [x, y, r] of [[2.7, 5.65, 0.34], [2, 8, 0.22]]) k.hoop(WHITE, f, [m + o * x, y], [[r, 0], [r, 0.18], [r * 0.5, 0.18], [r * 0.5, 0.05]], 16); block("paint #b98a6d", f, m + o * 1.35 - 0.09, m + o * 1.35 + 0.09, 5.9, 7.7, 0, 0.03); }
    const art = [[-0.5, 5.7], [0.5, 5.7], [0.85, 6.1], [0.85, 7.9], [0.45, 8.3], [-0.45, 8.3], [-0.85, 7.9], [-0.85, 6.1]].map(([x, y]) => [m + x, y]); flat("paint #c9ab98", f, art, 0.03); flat("paint #a96f5e", f, oval(m, 6.8, 0.38, 0.85, 14), 0.04); flat("paint #e0c0a5", f, oval(m, 7.75, 0.16, 0.2, 10), 0.05); s.bar(SLATE, f.at(m - 0.95, 8.25, 0.15), f.at(m, 8.75, 0.2), 0.14); s.bar(SLATE, f.at(m, 8.75, 0.2), f.at(m + 0.95, 8.25, 0.15), 0.14); block(SHADE, f, m - 0.1, m + 0.1, 9.2, 9.7, 0, 0.03);
    for (const u of [a - 0.5, b + 0.5]) { sky(SLATE, up(u, V - 0.3, 4.45), up(u, 8.4, 4.45), up(c, 4.2, 9.65), up(c, V - 0.3, 9.65)); for (let v = 8.8; v < V - 0.4; v += 1) s.bar(SLATE, up(u, v, 4.47), up(c, v, 9.67), 0.05); } s.bar(SLATE, up(c, 4.2, 9.65), up(c, V - 0.3, 9.65), 0.18);
  }
  // ---- The small pale house on the north side
  {
    const V = 17.3, a = 14.1, b = 20.3, c = (a + b) / 2, H = 8.5, f = side([b, V], [a, V]), m = f.long / 2; const win = (h, x) => { const r = pointed(x, 1.3, 1.9, 4.7); p.reveal(PINK, h, r, 0, -0.3); glazing(h, x, 1.3, 1.9, 4.7, -0.3); return r; };
    for (const [h, xs] of [[side([a, V], [a, 9.3]), [2.4, 5.6]], [side([b, 9.3], [b, V]), [2.4, 5.6]]]) { flat(PINK, h, rect(h.long / 2, h.long, LOW, H), 0, xs.map((x) => win(h, x))); block(WHITE, h, 0, h.long, H - 0.3, H, 0, 0.2); block(PALE, h, 0, h.long, LOW, 0.6, 0, 0.08); }
    const half = [[m, H], [m + 0.1, 8.9], [2.7, 9.3], [2.3, 10], [1.9, 11.1], [1.5, 11.6], [1.5, 12.4], [0.9, 12.9]], ring = [[0, LOW], [f.long, LOW], ...half.map(([x, y]) => [m + x, y]), [m, 13.1], ...[...half].reverse().map(([x, y]) => [m - x, y])], hole = rect(m, 0.7, 10.3, 11.3); flat(PINK, f, ring, 0, [hole]); p.reveal(WHITE, f, hole, 0, -0.2); flat(GLASS, f, hole, -0.2); k.slab(PINK, f, [[0, 8.3], [f.long, 8.3], ...ring.slice(2)], -0.5, -0.21); for (let i = 2; i + 1 < ring.length; i++) { const [x, y] = [ring[i], ring[i + 1]]; both(COPPER, f.at(...x, 0.12), f.at(...y, 0.12), f.at(...y, -0.6), f.at(...x, -0.6)); } block(WHITE, f, 0, f.long, H - 0.3, H, 0, 0.16); block(PALE, f, 0, f.long, LOW, 0.6, 0, 0.08);
    const g = side([a, 9.3], [b, 9.3]); flat(PINK, g, [[0, 6], [g.long, 6], [g.long, H], [m, 12.4], [0, H]], 0); for (const u of [a - 0.35, b + 0.35]) { sky(ROOF, up(u, V - 0.4, H - 0.05), up(u, 9, H - 0.05), up(c, 9, 12.5), up(c, V - 0.4, 12.5)); for (let v = 9.8; v < V - 0.5; v += 1) s.bar(ROOF, up(u, v, H), up(c, v, 12.52), 0.05); } s.bar(ROOF, up(c, 9, 12.5), up(c, V - 0.4, 12.5), 0.18);
  }
  return { s, at, zero: ground(...at), building: "w168908193", name: "Oliwa Cathedral", notes: "Drawn by site/scripts/art/gdansk-oliwa.mjs. The plan, the walls, all roofs with the ridge at 25.8 m, both towers up to their golden balls at 40.3 m, the turrets, the porch, the house beside it and the flying buttresses are measured in GUGiK's open surface model (0.5 m, flown in 2024). The flags and crosses above the balls are estimated from photos. Windows, the portal, the golden suns, the gables' outlines and the colors are drawn by eye from open photos on Wikimedia Commons. The south side, which the abbey hides, is partly estimated. The figure of Christ is only a simple shape." };
}

/** The abbey beside the church, around its cloister. */
function abbey() {
  const { at, w, p, s, side, up, sky, both, glazing, prop } = kit(42, -36), { flat, block, pointed } = w, WALL = "concrete #d9b7a3", PLINTH = "stone #a79c8d", FRAME = "paint #e8e4da", RED = "slate #a5452f";
  const square = (f, x, wide, y0, y1) => { const r = rect(x, wide, y0, y1); p.reveal(WHITE, f, r, 0, -0.16); p.sash(FRAME, GLASS, f, r, -0.16, { bars: [2, 3], wide: 0.09, thin: 0.04 }); p.trim(WHITE, f, r, 0.12, 0.03); return r; };
  const arched = (f, x, wide, y0, y1) => { const r = pointed(x, wide, y0, y1); p.reveal(WHITE, f, r, 0, -0.4); glazing(f, x, wide, y0, y1, -0.4); return r; };
  const wall = (f, y1, holes) => { flat(WALL, f, rect(f.long / 2, f.long, LOW, y1), 0, holes); block(PLINTH, f, 0, f.long, LOW, 0.2, 0, 0.07); block(WHITE, f, 0, f.long, y1 - 0.4, y1 - 0.08, 0, 0.18); block(LEAD, f, 0, f.long, y1 - 0.08, y1 + 0.06, 0, 0.4); }, LEAD = "lead #6a6c6d";
  /** A dormer with a small roof that runs back onto the slope behind it. `slope(d)` is the height of the roof d meters behind its front. */
  const dormer = (f, x, y0, slope, { wide = 1.1, tall = 1.25, out = -0.5, m = RED } = {}) => { const h = wide / 2, y1 = y0 + tall; let back = 0.2; while (slope(back - out) < y1 + 0.3 * back && back < 5) back += 0.1; const top = y1 + 0.3 * back; flat(m, f, rect(x, wide, y0 - 0.5, y1), out); p.sash(FRAME, GLASS, f, rect(x, wide - 0.24, y0 + 0.08, y1 - 0.12), out + 0.03, { bars: [2, 3], wide: 0.08, thin: 0.035 }); for (const o of [-h, h]) both(m, f.at(x + o, y0 - 0.5, out), f.at(x + o, y1, out), f.at(x + o, top, out - back)); both(m, f.at(x - h - 0.14, y1, out + 0.22), f.at(x + h + 0.14, y1, out + 0.22), f.at(x + h + 0.14, top, out - back), f.at(x - h - 0.14, top, out - back)); };

  // ---- West wing: steep at the foot of its roof, with a long slope over the cloister behind it
  const A = 14.6, R = 19, TOPS = 13.95, V0 = -10.2, V1 = -58.3, C = 31;
  {
    const f = side([A, V0], [A, V1]), l = f.long, holes = [2.2, 5.2, 8.2].map((x) => arched(f, x, 1.5, 1.4, 5.2)), door = p.arch(27, 1.5, LOW, 2.7);
    for (let x = 12; x < l - 1; x += 3.6) { if (abs(x - 27) > 1.6) holes.push(square(f, x, 1.05, 1.2, 3)); holes.push(square(f, x, 1.05, 5, 6.8)); } p.reveal(WHITE, f, door, 0, -0.35); flat(OAK, f, door, -0.35); p.trim(STONE, f, door, 0.28, 0.12, true); block(STONE, f, 25.8, 28.2, 3, 3.2, 0, 0.4); wall(f, 8.4, [...holes, door]); block(WHITE, f, 0, l, 4.1, 4.3, 0, 0.08);
    sky(RED, up(A - 0.5, V0, 8.35), up(A - 0.5, V1, 8.35), up(15.3, V1, 10.6), up(15.3, V0, 10.6)); sky(RED, up(15.3, V0, 10.6), up(15.3, V1, 10.6), up(R, V1, TOPS), up(R, V0, TOPS)); sky(RED, up(R, V0, TOPS), up(R, V1, TOPS), up(C + 0.4, V1, 6.9), up(C + 0.4, V0, 6.9)); s.bar(RED, up(R, V0, TOPS), up(R, V1, TOPS), 0.3); s.bar(RED, up(15.3, V0, 10.6), up(15.3, V1, 10.6), 0.16);
    for (let x = 2; x < l; x += 3.6) dormer(f, x, 8.9, (d) => (d < 0.7 ? 8.35 + 3 * d : 10.6 + 0.9 * (d - 0.7)), { out: -0.05, wide: 1.2, tall: 1.4 });
    const g = side([C, -41.6], [C, -17.2]); wall(g, 7, [2.1, 5.8, 9.6, 13.4, 17.2, 21].flatMap((x) => [arched(g, x, 1.7, 0.4, 3), square(g, x, 0.9, 4.7, 6)])); for (const x of [3.9, 7.7, 11.5, 15.3, 19.1]) prop(g, x, 0.7, 0.6, 3, 3.8);
    const e = side([A, V1], [24, V1]); flat(WALL, e, [[0, LOW], [e.long, LOW], [e.long, 10.9], [R - A, TOPS], [0.7, 10.6], [0, 8.4]], 0, [2.6, 6].flatMap((x) => [square(e, x, 1, 1.2, 3), square(e, x, 1, 5, 6.8)]));
  }
  // ---- The covered walk along the church
  {
    const f = side([C, -17.2], [53.3, -17.2]); wall(f, 5.8, [1.2, 4.35, 8.4, 12.6, 16.9, 20.9].map((x) => arched(f, x, 2, 0.2, 3.3))); for (const x of [2.5, 6.3, 10.4, 14.8, 19]) prop(f, x, 0.9, 0.6, 3.4, 4.3); sky(RED, up(C, -10.2, 9.85), up(58, -10.2, 9.85), up(58, -17.7, 5.6), up(C, -17.7, 5.6));
  }
  // ---- East wing, on both sides of a ridge at 13.5 m
  {
    const B = 53.3, D = 68.8, M = 61.6, H = 13.5, n0 = -10.2, n1 = -17.9, v1 = -57.2, f = side([B, -41.4], [B, -17.2]), xs = [1.8, 5.2, 8.6, 12, 15.4, 18.8, 22.4]; wall(f, 7.4, xs.flatMap((x) => [arched(f, x, 1.8, 0.2, 3.1), square(f, x, 1, 4.7, 6.2)])); for (const x of [3.5, 6.9, 10.3, 13.7, 17.1, 20.6]) prop(f, x, 0.7, 0.5, 3, 3.8);
    const g = side([D, v1], [D, n1]); wall(g, 7.4, [3, 6.4, 12.4, 15, 19.3, 24, 28, 34.6, 37.6].flatMap((x) => [square(g, x, 1.1, 0.8, 2.7), square(g, x, 1.1, 4.4, 6.3)])); for (const v of [-24.8, -36.1, -40.2, -48]) prop(g, v - v1, 1.1, 2.2, 3.6, 6);
    sky(RED, up(B - 0.4, n0, 7.2), up(B - 0.4, v1, 7.2), up(M, v1, H), up(M, n0, H)); sky(RED, up(D + 0.5, n1, 7.1), up(D + 0.5, v1, 7.1), up(M, v1, H), up(M, n1, H)); s.bar(RED, up(M, n1, H), up(M, v1, H), 0.3); const slope = (d) => 7.4 + 0.75 * d; for (const x of xs) { dormer(f, x, 8.3, slope, { out: -0.9 }); if (x > 4 && x < 16) dormer(f, x + 1.7, 8.3, slope, { out: -0.9 }); }
    const e = side([54.7, v1], [D, v1]); flat(WALL, e, [[0, LOW], [e.long, LOW], [e.long, 7.4], [M - 54.7, H], [0, 8.4]], 0);
  }
  // ---- South range: the walk, and the tall hall above it with its chapel in the court
  {
    const a = 29, b = 54.4, r = -52, H = 18, n = side([53.3, -41.4], [C, -41.4]), z = side([24, -57.6], [54.7, -57.6]); wall(n, 7.3, [1.9, 19.6].map((x) => arched(n, x, 1.9, 0.2, 3.1)));
    sky(TILE, up(a, -41.8, 7.2), up(b, -41.8, 7.2), up(b, -45, 10.2), up(a, -45, 10.2)); sky(TILE, up(a, -45, 10.2), up(b, -45, 10.2), up(b, r, H), up(a, r, H)); sky(TILE, up(a, -58.1, 9.9), up(b, -58.1, 9.9), up(b, r, H), up(a, r, H)); s.bar(TILE, up(a, r, H), up(b, r, H), 0.3);
    wall(z, 9.9, [8, 13.8, 19.6, 25.4].map((x) => arched(z, x, 1.9, 2, 7.6))); for (const u of [30.2, 36.1, 42.1, 47.8]) prop(z, u - 24, 1.2, 2.2, 5.5, 8); for (const [u, turn] of [[a, 1], [b, -1]]) { const h = turn > 0 ? side([u, -41.8], [u, -57.9]) : side([u, -57.9], [u, -41.8]), L = h.long, X = (v) => (turn > 0 ? -41.8 - v : v + 57.9); const ring = [[-41.8, LOW], [-57.9, LOW], [-57.9, 10.2], [r, H + 0.35], [-45, 10.6], [-41.8, 7.5]].map(([v, y]) => [X(v), y]); flat("concrete #e0d5c6", h, turn > 0 ? ring : ring.reverse(), 0, turn > 0 ? [square(h, L - 6, 0.8, 13.6, 14.8)] : []); both(TILE, h.at(X(r), H + 0.35, 0.12), h.at(X(-45), 10.6, 0.12), h.at(X(-45), 10.6, -0.4), h.at(X(r), H + 0.35, -0.4)); both(TILE, h.at(X(r), H + 0.35, 0.12), h.at(X(-57.9), 10.2, 0.12), h.at(X(-57.9), 10.2, -0.4), h.at(X(r), H + 0.35, -0.4)); }
    sky(RED, up(23, -58.1, 8.5), up(a, -58.1, 8.5), up(a, -52.3, 13.7), up(R, -52.3, 13.7)); sky(RED, up(a, -41.8, 8), up(a, -52.3, 13.7), up(R, -52.3, 13.7), up(24, -41.8, 10.8));
    // The chapel, five-sided toward the court
    const plan = [[40.9, -41.4], [40.9, -36], [42.7, -33.5], [46.2, -33.5], [47.8, -35.6], [47.8, -41.4]], tip = up(44.35, -37.4, 13.3), back = up(44.35, -46.6, 13.3);
    for (let i = 0; i < 5; i++) { const f = side(plan[i + 1], plan[i]), l = f.long; flat(BRICK, f, rect(l / 2, l, LOW, 9.7), 0, l > 4 ? [arched(f, l * 0.3, 1.2, 2.2, 7.6), arched(f, l * 0.72, 1.2, 2.2, 7.6)] : [arched(f, l / 2, 1.3, 2.2, 7.6)]); block(DEEP, f, 0, l, 9.3, 9.7, 0, 0.2); for (const x of l > 4 ? [l * 0.51, l - 0.35] : [0.35, l - 0.35]) prop(f, x, 0.6, 0.7, 6.8, 8); }
    const eave = plan.map(([u, v], i) => up(u + (i < 3 ? -0.35 : 0.35), v + (i === 2 || i === 3 ? 0.4 : 0), 9.6)); for (let i = 1; i < 4; i++) sky(TILE, eave[i], eave[i + 1], tip); sky(TILE, up(40.55, -44.6, 9.7), eave[1], tip, back); sky(TILE, up(48.15, -44.6, 9.7), eave[4], tip, back);
  }
  return { s, at, zero: ground(...kit(50, -3).at), building: "r3517159", name: "Cistercian Abbey in Oliwa", notes: "Drawn by site/scripts/art/gdansk-oliwa.mjs. The plan, the four wings around the court, the chapel and all roofs, with ridges at 13.5 to 18 m, are measured in GUGiK's open surface model (0.5 m, flown in 2024). Doors, windows, dormers and colors are drawn by eye from open photos on Wikimedia Commons, and the east and south walls, which no open photo shows well, are estimated." };
}

await draw({ cathedral, abbey });
