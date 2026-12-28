// St. Catherine's Church in Gdańsk.
// Heights and the plan come from GUGiK's open 0.5 m surface model: the walls, all roofs and their valleys, the tower with its cornice and corner posts, the copper crown up to its ball, the spire on the ridge and the stepped gables. Arches, windows, white bands, roundels, clocks and gable posts are read off open photos on Wikimedia Commons and scaled to those heights.
// u runs along the church from its west front toward the choir, v across it toward the north, and y above the street.
// Run with: node site/scripts/art/gdansk-catherine.mjs
import { ground } from "./gdansk-mariacka.mjs";
import { draw, rect, studio } from "./gdansk-mariacka-gate.mjs";
import { mix } from "./tools.mjs";

const { PI, abs, cos, max, min, round, sin } = Math, LOW = -3, TURN = (16.3 * PI) / 180;
const BRICK = "brick #9c5339", DARK = "brick #7a4333", DEEP = "brick #69392b", TILE = "slate #a94a32", STONE = "stone #cfc9bb", WHITE = "paint #e2ddd0", PLASTER = "concrete #a49a88", GLASS = "glass #3d4a55", LEAD = "lead #5a5653", ROOF = "metal #4b3d39", COPPER = "copper #558572", IRON = "metal #2b2c2d", GOLD = "gold #c99a35", SHADE = "paint #221e1c", OAK = "paint #3b2c22", CREAM = "paint #d9d5a6";

function catherine() {
  const at = [477000 + 318 + 28 * cos(TURN) - 13 * sin(TURN), 721000 + 147.9 + 28 * sin(TURN) + 13 * cos(TURN)], q = studio(at, [477318, 721147.9], [cos(TURN), sin(TURN)]), { k, w, p, P, s, side } = q, { flat, block, pointed, oval } = w;
  const up = (u, v, y) => { const [e, n] = P(u, v); return [e, y, -n]; };
  /** A sloping face that is always turned to the sky. */
  const sky = (m, ...c) => { const [a, b, d] = c, n = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (n < 0) c.reverse(); for (let i = 1; i + 1 < c.length; i++) s.tri(m, c[0], c[i], c[i + 1]); };
  const both = (m, ...c) => { for (const l of [c, [...c].reverse()]) for (let i = 1; i + 1 < l.length; i++) s.tri(m, l[0], l[i], l[i + 1]); };
  const eight = (u, v, r, y, n = 8, turn = 0.5) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return up(u + (r / cos(PI / n)) * cos(a), v + (r / cos(PI / n)) * sin(a), y); });
  const rings = (m, u, v, list, n = 8, o = {}) => s.skin(m, list.map(([r, y]) => eight(u, v, max(r, 0.01), y, n)), { cap: list.at(-1)[0] > 0.03, ...o });
  const square = (m, u, v, list) => s.skin(m, list.map(([r, y]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => up(u + a * r, v + b * r, y))), { base: true });
  const cross = (u, v, y, h, vane = true) => { s.bar(IRON, up(u, v, y), up(u, v, y + h), 0.06); s.bar(IRON, up(u, v - h * 0.17, y + h * 0.82), up(u, v + h * 0.17, y + h * 0.82), 0.05); if (vane) both(IRON, up(u, v, y + h * 0.42), up(u, v + h * 0.3, y + h * 0.44), up(u, v + h * 0.3, y + h * 0.56), up(u, v, y + h * 0.58)); };

  /** Leaded glass deep inside an opening, with stone posts and iron bars. */
  const glazing = (f, x, wide, y0, y1, d) => {
    flat(GLASS, f, pointed(x, wide, y0, y1), d); const lights = max(2, round(wide / 0.75)), spring = y1 - wide * 0.8, step = wide / lights;
    for (let i = 1; i < lights; i++) { const a = x - wide / 2 + step * i; block(STONE, f, a - 0.05, a + 0.05, y0, spring + (wide * 0.62) * (1 - abs(a - x) / (wide / 2)) ** 0.7, d, d + 0.1); }
    for (let y = y0 + 1.1; y < spring + 0.2; y += 1.1) block(IRON, f, x - wide / 2, x + wide / 2, y - 0.025, y + 0.025, d, d + 0.05);
  };
  /** A pointed window whose sides open outward. `rim` is how wide they are, white unless `m` says otherwise. Gives its outline, to be cut out of the wall. */
  const window = (f, [x, wide, y0, y1, rim = 0.42, m = WHITE]) => {
    const big = pointed(x, wide + rim * 2, y0 - 0.25, y1 + rim * 1.3), small = pointed(x, wide, y0, y1), n = big.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.quad(i ? m : STONE, f.at(...big[i], 0), f.at(...big[j], 0), f.at(...small[j], -0.55), f.at(...small[i], -0.55)); }
    glazing(f, x, wide, y0, y1, -0.55); return big;
  };
  /** A blind arch, set a little into the wall. */
  const blind = (f, x, wide, y0, y1, d = -0.18, m = DARK, wall = BRICK) => { const r = pointed(x, wide, y0, y1); p.reveal(wall, f, r, 0, d); flat(m, f, r, d); return r; };
  const pipe = (f, x, y) => { s.bar(LEAD, f.at(x, LOW, 0.12), f.at(x, y, 0.12), 0.13); block(LEAD, f, x - 0.25, x + 0.25, y - 0.4, y + 0.1, 0, 0.35); };
  /** A bundle of round brick rods, as on the gables' posts. */
  const post = (m, f, x, y0, y1, wide = 0.62, out = 0.16, cap = "flat") => {
    block(m, f, x - wide / 2, x + wide / 2, y0, y1, -0.42, 0.02); const [e, , z] = f.at(x, 0, -0.18); for (const o of [-0.34, 0, 0.34]) { const [a, , b] = f.at(x + o * wide, 0, 0.03); k.turned(m, a, -b, [[out * (o ? 0.75 : 1), y0], [out * (o ? 0.75 : 1), y1]], 6); }
    if (cap === "flat") block(DEEP, f, x - wide * 0.62, x + wide * 0.62, y1, y1 + 0.16, -0.5, 0.22);
    else { k.turned(DEEP, e, -z, [[wide * 0.62, y1], [wide * 0.62, y1 + 0.1]], 8); k.turned(m, e, -z, [[wide * 0.56, y1 + 0.1], [wide * 0.36, y1 + 0.6], [0.05, y1 + 1.15]], 8); k.turned(IRON, e, -z, [[0.05, y1 + 1.1], [0.16, y1 + 1.24], [0.2, y1 + 1.42], [0.02, y1 + 1.46]], 6); }
  };

  // ---- The west front, with the tower rising out of it
  const U = -0.7, S = -0.4, N = 26.6, E = 12.3, west = side([U, N], [U, S]), long = N - S, X = (v) => N - v, T0 = 6.6, T1 = 20.4, BAND = 11.8, southW = side([U, S], [E, S]), northW = side([E, N], [U, N]);
  {
    const c = X(13.4), gate = pointed(c, 3.9, LOW, 9.2), holes = [[X(22.9), 1.9, 4.1, 10.5], [X(3.3), 1.9, 4.1, 10.5]].map((l) => window(west, l)), niche = p.arch(X(19.4), 1.1, 3.6, 5.6);
    flat(BRICK, west, rect(long / 2, long, LOW, BAND), 0, [gate, niche, ...holes]); p.reveal(BRICK, west, niche, 0, -0.2); flat(WHITE, west, niche, -0.2); block(WHITE, west, X(8.6), X(7.2), 3.6, 5.2, 0, 0.05);
    // The portal: four steps inward, a tall window over the door
    let last = gate; for (let i = 1; i <= 4; i++) { const r = pointed(c, 3.9 - i * 0.24, LOW, 9.2 - i * 0.14), d = -0.16 * (i - 1); p.reveal(i % 2 ? DARK : BRICK, west, last, d, d - 0.16); flat(i % 2 ? BRICK : DARK, west, last, d - 0.16, [r]); last = r; }
    p.reveal(DARK, west, last, -0.64, -1); glazing(west, c, 2.94, 3.9, 8.64, -1); block(WHITE, west, c - 1.47, c + 1.47, 3.3, 3.9, -1.05, -0.85); flat(SHADE, west, rect(c, 2.94, LOW, 3.3), -1); for (const o of [-0.74, 0.74]) { block(OAK, west, c + o - 0.68, c + o + 0.68, LOW, 3.1, -1, -0.92); for (const y of [0.4, 1.7]) block("paint #4d3a2c", west, c + o - 0.5, c + o + 0.5, y, y + 1, -0.92, -0.88); }
    for (const [x, y] of [[X(6.4), 9.9], [X(6.4), 7.1], [X(6.3), 3.7]]) block(SHADE, west, x - 0.17, x + 0.17, y, y + 0.6, 0, 0.05);
    for (const [f, a, b] of [[southW, 0, E - U], [northW, 0, E - U]]) { const ws = f === southW ? [[4.2, 1.7, 4.3, 10.4], [9.3, 1.5, 4.3, 10.2]] : [[3.7, 1.5, 4.3, 10.2], [8.8, 1.7, 4.3, 10.4]]; flat(BRICK, f, rect((a + b) / 2, b - a, LOW, BAND), 0, ws.map((l) => window(f, l))); block(WHITE, f, a, b, BAND, BAND + 0.45, -0.4, 0.14); }
    block(WHITE, west, -0.14, long + 0.14, BAND, BAND + 0.45, -0.4, 0.14); pipe(southW, 12.2, 11.4); pipe(northW, 0.6, 11.4);
  }
  // The dark wall over the band, with two broad blind arches, a window and a row of small arches
  {
    const a = X(T1), b = X(T0), c = (a + b) / 2, y0 = BAND + 0.45, wide = b - a, big = [[c - 4.1, 2.5, 12.7, 17.3], [c, 2, 12.7, 17.2], [c + 4.1, 2.5, 12.7, 17.3]], small = Array.from({ length: 9 }, (_, i) => [a + wide * ((i + 0.5) / 9), 0.95, 18.0, 19.75]);
    flat(DARK, west, rect(c, wide, y0, 20.3), 0, [...big, ...small].map(([x, l, g, h]) => pointed(x, l, g, h)));
    for (const [x, l, g, h] of [...big, ...small]) { const r = pointed(x, l, g, h); p.reveal(DEEP, west, r, 0, -0.22); flat(l > 2.1 ? BRICK : DARK, west, r, -0.22); if (l > 1) p.trim(DEEP, west, r, 0.14, 0.05); block(l > 1 ? DEEP : WHITE, west, x - l / 2, x + l / 2, g - 0.12, g + 0.04, -0.2, 0.05); }
    flat(SHADE, west, pointed(c, 0.95, 14, 16.4), -0.2); p.trim(DEEP, west, pointed(c, 0.95, 14, 16.4), 0.13, -0.1);
  }
  // The low roofs beside the tower, and the gables with posts and crosses that climb to it
  const lean = { s: (v) => 12.5 + 1.29 * v, n: (v) => 14.3 + 1.36 * (25 - v) };
  for (const [edge, t, h, g] of [[S, T0, lean.s, -1], [N, T1, lean.n, 1]]) {
    const e = edge + g * 0.3; sky(TILE, up(U + 0.4, e, h(e)), up(E + 0.2, e, h(e)), up(E + 0.2, t, h(t)), up(U + 0.4, t, h(t)));
    const f = west, vs = [0.5, 2, 3.5, 5, 6.3].map((o) => edge - g * o), high = [14.9, 16.6, 18.3, 20.1, 21.3], y0 = BAND + 0.45;
    for (let i = 0; i < 5; i++) {
      post(DARK, f, X(vs[i]), y0, high[i], 0.62, 0.15); const [x, , z] = f.at(X(vs[i]), 0, -0.2); if (i) { s.bar(IRON, [x, high[i], z], [x, high[i] + 1.15, z], 0.05); s.bar(IRON, f.at(X(vs[i]) - 0.2, high[i] + 0.85, -0.2), f.at(X(vs[i]) + 0.2, high[i] + 0.85, -0.2), 0.05); }
      if (i < 4) { const a = X(vs[i]), b = X(vs[i + 1]), l = min(a, b), r = max(a, b), low = h(vs[i]) + 0.55, top = h(vs[i + 1]) + 0.35, ring = a < b ? [[l, y0], [r, y0], [r, top], [l, low]] : [[l, y0], [r, y0], [r, low], [l, top]]; k.slab(DARK, f, ring, -0.4, 0); const m = (a + b) / 2, r2 = pointed(m, 0.62, y0 + 0.3, min(low, top) - 0.35 + 0.3); flat(DEEP, f, r2, 0.02); if (i > 0 && i < 4) flat(SHADE, f, pointed(m, 0.5, y0 + 1, y0 + 2.4), 0.03); block(WHITE, f, m - 0.45, m + 0.45, y0, y0 + 0.14, 0, 0.12); }
    }
    // The wall at the back of these roofs, in steps
    const back = side([E, edge], [E, t]), B = abs(t - edge), v = (x) => edge - g * x, prof = [[0, h(edge) + 0.7], ...[1.2, 3.1, 5].flatMap((x) => [[x - 0.45, h(v(x)) + 0.3], [x - 0.45, h(v(x)) + 1.9], [x + 0.45, h(v(x)) + 1.9], [x + 0.45, h(v(x)) + 0.9]]), [B, h(t) + 0.6]];
    k.slab(DARK, back, [[0, LOW], [B, LOW], ...prof.reverse()], -1, 0);
  }

  // ---- The tower above the roofs
  const A0 = -0.55, A1 = 12.35, C = [(A0 + A1) / 2, (T0 + T1) / 2], plan = [[A0, T0], [A1, T0], [A1, T1], [A0, T1]];
  plan.forEach((a, i) => {
    const f = side(a, plan[(i + 1) % 4]), l = f.long, c = l / 2, step = (l - 0.8) / 6, tall = Array.from({ length: 6 }, (_, j) => [0.4 + step * (j + 0.5), step * 0.72, i === 3 ? 21.1 : 22, 30.4]), recess = pointed(c, 7.6, 31.9, 40.6, 0.62, 12), holes = tall.map((t) => pointed(...t));
    flat(DARK, f, rect(c, l, i === 3 ? 20 : 14, 42.2), 0, [...holes, recess]);
    for (const [j, [x, wide, y0, y1]] of tall.entries()) {
      p.reveal(DEEP, f, holes[j], 0, -0.4); flat(j % 2 ? DARK : BRICK, f, holes[j], -0.4); const inner = pointed(x, wide - 0.42, y0, y1 - 0.22); p.reveal(DARK, f, inner, -0.22, -0.4); flat(DEEP, f, holes[j], -0.22, [inner]);
      const slit = j === 1 || j === 4 ? [[25, 26.8]] : j === 2 || j === 3 ? [[28, 29.4], [21.9, 23.1]] : []; for (const [b, d] of slit) flat(SHADE, f, pointed(x, 0.62, b, d, 0.8), -0.38);
      // A sloping white sill, and a white disk between the heads of the arches
      s.quad(WHITE, f.at(x - wide / 2 - 0.1, y0 - 0.45, 0.16), f.at(x + wide / 2 + 0.1, y0 - 0.45, 0.16), f.at(x + wide / 2 + 0.1, y0 + 0.12, -0.36), f.at(x - wide / 2 - 0.1, y0 + 0.12, -0.36));
      if (j) { const y = 31.15, r = oval(x - step / 2, y, 0.5, 0.5, 18); flat(WHITE, f, r, 0.03); k.hoop(DEEP, f, [x - step / 2, y], [[0.6, 0], [0.6, 0.07], [0.5, 0.07], [0.5, 0.02]], 18); }
    }
    for (let j = 0; j <= 6; j++) { const [e, , z] = f.at(0.4 + step * j, 0, 0.02); k.turned(DEEP, e, -z, [[0.13, tall[0][2]], [0.13, 30.1], [0.04, 30.3]], 6); }
    // The bell stage: a wide recess, two pairs of slim openings and a white strip between them
    p.reveal(DEEP, f, recess, 0, -0.35); const bells = [-2.75, -1.3, 1.3, 2.75].map((o) => [c + o, 0.85, 32.3, 36.6]), blinds = [-2.75, -1.3, 1.3, 2.75].map((o) => [c + o, 0.85, 37.1, abs(o) > 2 ? 38.2 : 39]); flat(DARK, f, recess, -0.35, bells.map((b) => pointed(...b)));
    for (const b of bells) { const r = pointed(...b); p.reveal(DEEP, f, r, -0.35, -0.95); flat(SHADE, f, r, -0.95); for (let y = 32.7; y < 36; y += 0.62) s.quad("paint #5a5147", f.at(b[0] - 0.42, y, -0.45), f.at(b[0] + 0.42, y, -0.45), f.at(b[0] + 0.42, y + 0.28, -0.8), f.at(b[0] - 0.42, y + 0.28, -0.8)); p.trim(DEEP, f, r, 0.16, -0.2); block(WHITE, f, b[0] - 0.5, b[0] + 0.5, 31.95, 32.12, -0.35, 0.05); }
    for (const b of blinds) { const r = pointed(...b); flat(DEEP, f, r, -0.33); p.trim(BRICK, f, r, 0.13, -0.2); }
    for (const o of [-2.03, 2.03, -3.55, 3.55]) { const [e, , z] = f.at(c + o, 0, -0.25); k.turned(DEEP, e, -z, [[0.14, 32], [0.14, abs(o) > 3 ? 35.8 : 38.6]], 6); }
    block(WHITE, f, c - 0.4, c + 0.4, 32, 38.6, -0.35, 0.06); p.trim(DEEP, f, recess, 0.2, 0.06);
    for (const o of [-2.45, 2.45]) { flat(WHITE, f, oval(c + o, 39.1, 0.52, 0.52, 18), 0.05); k.hoop(DEEP, f, [c + o, 39.1], [[0.62, 0], [0.62, 0.09], [0.52, 0.09], [0.52, 0.04]], 18); }
    // Wheels of small stones, and a woven band between them
    for (const o of [-5.4, 5.4]) { const y = 40.9; flat(DEEP, f, oval(c + o, y, 0.72, 0.72, 20), 0.02); k.hoop(BRICK, f, [c + o, y], [[0.82, 0], [0.82, 0.08], [0.7, 0.08], [0.7, 0.02]], 20); flat(WHITE, f, oval(c + o, y, 0.24, 0.24, 10), 0.05); for (let j = 0; j < 8; j++) { const t = (j / 8) * 2 * PI; flat(WHITE, f, oval(c + o + 0.48 * cos(t), y + 0.48 * sin(t), 0.12, 0.12, 6), 0.05); } }
    for (const o of [-1, 1]) for (let j = 0; j < 5; j++) { const x = c + o * (2.35 + j * 0.42); for (const [a, b] of [[-0.19, 0.19], [0.19, -0.19]]) s.bar(BRICK, f.at(x + a, 40.7, 0.03), f.at(x + b, 41.4, 0.03), 0.09, 0.05); }
    // The clock on its square plate
    const y = 40.1, h = 1.85, notch = 0.35, plate = [[-h + notch, -h], [h - notch, -h], [h - notch, -h + notch * 0.5], [h, -h + notch], [h, h - notch], [h - notch, h - notch * 0.5], [h - notch, h], [-h + notch, h], [-h + notch, h - notch * 0.5], [-h, h - notch], [-h, -h + notch], [-h + notch, -h + notch * 0.5]].map(([a, b]) => [c + a, y + b]);
    k.slab(CREAM, f, plate, 0, 0.28); k.hoop("paint #7fa6a3", f, [c, y], [[1.6, 0.28], [1.6, 0.32], [1.05, 0.32], [1.05, 0.28]], 40); flat("paint #efeada", f, oval(c, y, 1.06, 1.06, 32), 0.32); k.hoop(GOLD, f, [c, y], [[1.68, 0.28], [1.68, 0.36], [1.58, 0.36], [1.58, 0.3]], 40);
    for (let j = 0; j < 12; j++) { const t = (j / 12) * 2 * PI; s.bar(GOLD, f.at(c + 1.14 * cos(t), y + 1.14 * sin(t), 0.35), f.at(c + 1.5 * cos(t), y + 1.5 * sin(t), 0.35), j % 3 ? 0.13 : 0.22, 0.05); } s.bar(IRON, f.at(c, y, 0.39), f.at(c + 0.72, y + 0.72, 0.39), 0.12, 0.04); s.bar(IRON, f.at(c, y, 0.41), f.at(c - 0.95, y - 0.95, 0.41), 0.09, 0.04);
    // A white band and the dark cornice that carries the terrace
    block(WHITE, f, -0.12, l + 0.12, 42.2, 43.2, -0.3, 0.12); block(STONE, f, -0.25, l + 0.25, 43.2, 43.35, -0.3, 0.25);
    p.slabs(ROOF, f, 0, l, [[43.35, 43.6, 0.35], [43.6, 43.95, 0.55], [43.95, 44.2, 0.75]], -0.3); block(ROOF, f, -0.75, l + 0.75, 44.2, 44.4, 0.35, 0.75);
    block(COPPER, f, 1.8, l - 1.8, 44.35, 44.5, 0.38, 0.62); block(COPPER, f, 1.8, l - 1.8, 45.35, 45.5, 0.38, 0.62); for (let x = 2; x < l - 1.9; x += 0.36) { const [e, , z] = f.at(x, 0, 0.5); k.turned(COPPER, e, -z, [[0.06, 44.5], [0.12, 44.8], [0.05, 45.1], [0.09, 45.35]], 5); }
  });
  k.lid(ROOF, plan.map(([a, b]) => [a + (a < 5 ? -0.5 : 0.5), b + (b < 13 ? -0.5 : 0.5)]).map((c) => P(...c)), 44.22);
  // The corner posts, each with a small copper onion, a ball and a flag
  for (const [a, b] of [[0.3, 7.5], [11.5, 7.5], [11.5, 19.5], [0.3, 19.5]]) {
    square(ROOF, a, b, [[1.35, 44.2], [1.35, 46.7], [1.5, 46.8], [1.5, 47], [1.3, 47.05], [1.3, 48.4], [1.5, 48.55], [1.5, 48.75], [0.9, 49.2]]);
    for (const [g, h] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const f = side([a + g * 1.31 + h * 0.45, b + h * 1.31 - g * 0.45], [a + g * 1.31 - h * 0.45, b + h * 1.31 + g * 0.45]); flat("metal #362b28", f, p.arch(f.long / 2, 0.6, 47.2, 48.25), 0.02); }
    rings(ROOF, a, b, [[0.7, 49.1], [0.7, 49.9], [0.85, 50]]); rings(COPPER, a, b, [[0.85, 50], [1.08, 50.5], [1.05, 51], [0.6, 51.5], [0.35, 51.8], [0.42, 52.1], [0.3, 52.4], [0.08, 52.9], [0.05, 54]]); const [e, n] = P(a, b); k.turned(GOLD, e, n, [[0.02, 53.7], [0.2, 53.95], [0.02, 54.2]], 8); cross(a, b, 54.1, 2.4);
  }
  // The crown: a sloping skirt, an open lantern, an onion, a smaller lantern and onion, and a tall rod with a ball
  {
    const [a, b] = [C[0] - 0.9, C[1]]; s.skin(ROOF, [eight(a, b, 5.6, 44.3), eight(a, b, 4.4, 45.4), eight(a, b, 3.6, 47), eight(a, b, 3.3, 48.6), eight(a, b, 3.15, 49.4)], { cap: true });
    const corner = (r, i, y) => eight(a, b, r, y)[i % 8]; rings(ROOF, a, b, [[3.15, 49.4], [3.4, 49.5], [3.4, 49.7], [3.1, 49.75]]);
    for (let i = 0; i < 8; i++) {
      const o = corner(3.2, i, 0), n = corner(2.25, i, 0), pin = (m, [x, , z], list, g = 6) => k.turned(m, x, -z, list, g);
      pin(ROOF, o, [[0.17, 49.6], [0.17, 53.3], [0.26, 53.4], [0.12, 53.7], [0.02, 54.9]]); pin(GOLD, o, [[0.01, 54.8], [0.12, 54.95], [0.01, 55.1]]); pin(ROOF, n, [[0.24, 49.6], [0.24, 54.2]]); s.bar(ROOF, corner(3.2, i, 53), corner(2.3, i, 54), 0.12);
      for (const y of [50.75, 53.1]) s.bar(ROOF, corner(3.2, i, y), corner(3.2, i + 1, y), 0.13); for (let j = 1; j < 6; j++) { const l = corner(3.2, i, 49.7), r = corner(3.2, i + 1, 49.7), t = j / 6; s.bar(ROOF, l.map((v, h) => mix(v, r[h], t)), l.map((v, h) => (h === 1 ? 50.7 : mix(v, r[h], t))), 0.07); }
      // Arched heads between the inner posts
      const f = w.wall([n[0], -n[2]], [corner(2.25, i + 1, 0)[0], -corner(2.25, i + 1, 0)[2]]), l = f.long, head = p.arch(l / 2, l - 0.45, 50, 53.9, 0.9); flat(ROOF, f, [[0, 52.6], [head.at(-1)[0], 52.6], ...head.slice(2).reverse().filter(([, y]) => y > 52.6), [head[1][0], 52.6], [l, 52.6], [l, 55.1], [0, 55.1]], 0.02);
    }
    rings("metal #332a27", a, b, [[0.7, 49.6], [0.7, 55]]);
    rings(COPPER, a, b, [[2.35, 54.9], [2.6, 55.2], [2.55, 55.6], [3.1, 56.4], [3.35, 57.2], [3.3, 57.9], [2.7, 58.7], [1.95, 59.3], [1.7, 59.9], [1.75, 60.1]], 8, { base: true });
    for (let i = 0; i < 8; i++) { const [x, , z] = corner(1.4, i, 0); k.turned(COPPER, x, -z, [[0.17, 60], [0.17, 62.3]], 6); } rings("metal #332a27", a, b, [[0.55, 60], [0.55, 62.4]]); rings(COPPER, a, b, [[1.55, 60.9], [1.55, 61.05]], 8, { base: true });
    rings(COPPER, a, b, [[1.6, 62.1], [1.85, 62.4], [1.8, 62.7], [2.2, 63.4], [2.2, 64.1], [1.6, 64.8], [0.95, 65.4], [0.7, 66], [0.55, 66.9], [0.6, 67.2], [0.92, 67.8], [0.88, 68.4], [0.45, 69], [0.26, 69.7], [0.12, 70.2], [0.08, 74.2]], 8, { base: true });
    const [e, n] = P(a, b); k.turned(GOLD, e, n, [[0.02, 74.05], [0.28, 74.25], [0.36, 74.5], [0.28, 74.75], [0.02, 75]], 10); cross(a, b, 74.9, 1.8); for (const y of [57.2, 63.4]) for (let i = 0; i < 8; i++) s.bar("copper #557f70", corner(y > 60 ? 2.22 : 3.37, i, y), corner(y > 60 ? 2.22 : 3.37, i + 1, y), 0.07);
  }

  // ---- The nave: one tall roof, its south chapels with their gables, and the north side
  const RIDGE = 32.4, MID = 13.1, EAST = 37.6, nave = { s: (v) => RIDGE - 1.57 * (MID - v), n: (v) => RIDGE - 1.52 * (v - MID) }, CH = -6.5, H0 = 15.2, H1 = 60.1, NN = 33.3;
  sky(TILE, up(E - 0.5, -0.8, 12), up(EAST, -0.8, 12), up(EAST, 4, nave.s(4)), up(E - 0.5, 4, nave.s(4))); sky(TILE, up(E - 0.5, 4, nave.s(4)), up(EAST, 4, nave.s(4)), up(EAST, MID, RIDGE), up(E - 0.5, MID, RIDGE)); sky(TILE, up(E - 0.5, N + 0.3, nave.n(N + 0.3)), up(EAST, N + 0.3, nave.n(N + 0.3)), up(EAST, MID, RIDGE), up(E - 0.5, MID, RIDGE)); s.bar(TILE, up(E - 0.5, MID, RIDGE), up(EAST, MID, RIDGE), 0.32);
  { const f = side([E, S], [H0, S]); flat(BRICK, f, rect(f.long / 2, f.long, LOW, 12.3), 0, [window(f, [1.6, 1.5, 4.3, 10.2])]); block(BRICK, southW, 11.6, 13.2, LOW, 8.4, -0.2, 1.1); s.quad(TILE, southW.at(11.5, 8.35, 1.2), southW.at(13.3, 8.35, 1.2), southW.at(13.3, 9.8, 0), southW.at(11.5, 9.8, 0)); }
  {
    const f = side([33, N], [E, N]), l = f.long, ws = [2.3, 7.8, 13, 18.4].map((x) => [x, 1.9, 4, 10.4]); flat(BRICK, f, rect(l / 2, l, LOW, 12.3), 0, ws.map((x) => window(f, x))); block(DARK, f, 0, l, 11.9, 12.2, 0, 0.15);
    for (const x of [10.4, 15.7]) { block(BRICK, f, x - 0.75, x + 0.75, LOW, 7.6, -0.1, 1.6); s.quad(TILE, f.at(x - 0.85, 7.55, 1.7), f.at(x + 0.85, 7.55, 1.7), f.at(x + 0.85, 9, 0), f.at(x - 0.85, 9, 0)); for (const o of [-1, 1]) both(BRICK, f.at(x + o * 0.75, 7.6, 1.6), f.at(x + o * 0.75, 7.6, 0), f.at(x + o * 0.75, 8.9, 0)); }
    // A stair turret with its own small gable
    block(BRICK, f, 4.4, 7.6, LOW, 15.2, -2.6, 1.7); flat(BRICK, f, [[4.4, 15.2], [7.6, 15.2], [6, 17.6]], 1.7); for (const o of [-1, 1]) sky(TILE, f.at(6, 17.6, 1.8), f.at(6, 17.6, -3), f.at(6 + o * 1.75, 15, -3), f.at(6 + o * 1.75, 15, 1.8)); for (const y of [4, 8, 12]) block(SHADE, f, 5.85, 6.15, y, y + 1.2, 1.7, 1.74); flat(DARK, f, pointed(6, 1, 15.3, 16.9), 1.72);
  }
  // The south chapels
  const ridges = [18.6, 24.6, 30, 35.6], valleys = [15.2, 21.9, 27.3, 32.8, 38.2];
  {
    const f = side([H0, CH], [38.2, CH]), l = f.long, wests = side([H0, S], [H0, CH]); flat(BRICK, wests, [[0, LOW], [wests.long, LOW], [wests.long, 12.8], [0, 12.8]], 0, [window(wests, [3.2, 2, 4.6, 9.6])]);
    const ws = ridges.map((r) => [r - H0, 2.4, 3.6, 10.8, 0.35]); flat(BRICK, f, rect(l / 2, l, LOW, 12.9), 0, ws.map((x) => window(f, x))); for (const y of [11.5, 12.6]) block(DEEP, f, 0, l, y, y + 0.22, 0, 0.16); for (const v of valleys.slice(1, 4)) { block(BRICK, f, v - H0 - 0.55, v - H0 + 0.55, LOW, 12.9, -0.1, 0.5); pipe({ at: (x, y, d) => f.at(x, y, d + 0.5) }, v - H0, 12.7); }
    ridges.forEach((r, i) => {
      const c = r - H0, [a, b] = [valleys[i], valleys[i + 1]]; for (const [e, back] of [[a, 4], [b, 4]]) sky(TILE, up(r, CH + 0.3, 17.4), up(r, back, 17.4), up(e, back, 13), up(e, CH + 0.3, 13)); s.bar(TILE, up(r, CH + 0.3, 17.4), up(r, 3.6, 17.4), 0.25);
      // Four posts of round bricks, and three plastered fields with a round opening at the top of each
      const y0 = 12.9; for (const o of [-1, 1]) { post(BRICK, f, c + o * 2.45, y0, 16.3, 0.6, 0.15); post(BRICK, f, c + o * 0.95, y0, 18.7, 0.66, 0.16); }
      for (const [o, top, foot] of [[-1.7, 16.2, y0], [0, 18.3, 14.6], [1.7, 16.2, y0]]) {
        const wide = o ? 0.95 : 1.3, ring = [[c + o - wide / 2, y0], [c + o + wide / 2, y0], [c + o + wide / 2, top - 0.95], [c + o, top], [c + o - wide / 2, top - 0.95]]; k.slab(PLASTER, f, ring, -0.36, -0.16); p.trim(DEEP, f, [[c + o - wide / 2 + 0.05, y0], [c + o + wide / 2 - 0.05, y0], ring[2], ring[3], ring[4]], 0.12, 0.02, true);
        block(BRICK, f, c + o - 0.07, c + o + 0.07, foot, top - 1.65, -0.16, 0); for (const y of [top - 1.65, top - 2.35, foot]) block(BRICK, f, c + o - wide / 2, c + o + wide / 2, y - 0.07, y + 0.07, -0.16, 0); flat("slate #8d4430", f, oval(c + o, top - 1.12, 0.28, 0.24, 14), -0.14); k.hoop(DEEP, f, [c + o, top - 1.12], [[0.42, -0.14], [0.42, 0.02], [0.28, 0.02], [0.28, -0.12]], 14);
      }
      flat(SHADE, f, p.arch(c, 1, y0 + 0.1, 14.2, 0.5), -0.13); block(PLASTER, f, c - 0.62, c + 0.62, 14.25, 14.55, -0.3, -0.12);
    });
  }
  // The slim spire on the ridge
  { const [a, b] = [30.75, MID]; rings(ROOF, a, b, [[0.95, 31.4], [0.95, 33.4], [1.1, 33.5], [1.1, 33.7], [0.8, 33.75]]); rings("metal #332a27", a, b, [[0.5, 33.7], [0.5, 35.4]]); for (const y of [0, 1, 2, 3, 4, 5, 6, 7]) { const [x, , z] = eight(a, b, 0.8, 0)[y]; k.turned(ROOF, x, -z, [[0.09, 33.7], [0.09, 35.3]], 5); const [g, , h] = eight(a, b, 1.15, 0)[y]; k.turned(ROOF, g, -h, [[0.03, 35.5], [0.03, 36.3], [0.11, 36.42], [0.02, 36.55]], 5); } rings(ROOF, a, b, [[1.05, 35.2], [1.15, 35.4], [1.15, 35.6], [0.72, 36.5], [0.36, 39.6], [0.06, 43.6]], 8, { base: true }); const [e, n] = P(a, b); k.turned(GOLD, e, n, [[0.02, 43.4], [0.2, 43.65], [0.02, 43.9]], 8); cross(a, b, 43.8, 1.7); }

  // ---- The choir hall: three roofs side by side, closed to the east by three different gables
  const roofs = [[CH, 12.5, 2, 24.8, 8.6, 14.9], [8.6, 14.9, 14.2, 22.9, 20, 14.3], [20, 14.3, 26.4, 23.8, NN, 12.7]];
  for (const [a, ha, r, hr, b, hb] of roofs) { const o0 = a === CH ? a - 0.35 : a, o1 = b === NN ? b + 0.35 : b; for (const [v, h] of [[o0, ha], [o1, hb]]) sky(TILE, up(EAST + 0.5, v, h), up(H1 - 0.5, v, h), up(H1 - 0.5, r, hr), up(EAST + 0.5, r, hr)); s.bar(TILE, up(EAST + 0.5, r, hr), up(H1 - 0.5, r, hr), 0.3); }
  for (const o of [-1, 1]) sky(TILE, up(50, 13.5, 22.9), up(50, 20, 22.9), up(50 + o * 1.5, 20, 20.8), up(50 + o * 1.5, 13.5, 20.8)); { const f = side([51.5, 19.6], [48.5, 19.6]); flat(BRICK, f, [[0, 14.6], [3, 14.6], [3, 20.8], [1.5, 22.8], [0, 20.8]], 0); for (const u of [48.5, 51.5]) both(BRICK, up(u, 14, 15), up(u, 19.6, 14.4), up(u, 19.6, 20.8), up(u, 14, 20.8)); }
  // The east end of the nave rises over these roofs as a plain gable with steps
  {
    const f = side([EAST + 0.4, S], [EAST + 0.4, N]), l = f.long, line = (x) => (x + S < MID ? nave.s(max(4, x + S)) : nave.n(x + S)) + 0.6, prof = []; for (let x = 0; x <= l + 0.01; x += l / 18) prof.push([x, line(x)]); prof.push([MID - S, RIDGE + 0.7]); prof.sort((a, b) => a[0] - b[0]);
    k.slab(DARK, f, [[0, LOW], [l, LOW], ...prof.reverse()], -0.8, 0); square(DARK, EAST, MID, [[0.45, RIDGE], [0.45, 33.9], [0.55, 34], [0.55, 34.15], [0.05, 34.9]]); for (const x of [8.6, 13.5, 18.4]) flat(DEEP, f, pointed(x, 1.5, 24.2, x === 13.5 ? 30.2 : 27, 0.9), 0.03);
  }
  // The hall's own gables toward the west, over the south chapels and the north porch
  for (const [a, b, list, y0] of [[-6.3, 6.6, [[-5.6, 18.4], [-3.2, 20.2], [-0.8, 23.6], [1.2, 26], [3, 25.4], [5, 22.6]], 12.6], [20.4, NN, [[21.6, 21.2], [23.8, 23.4], [25.4, 25.4], [27.3, 25.6], [29.3, 23.2], [31.4, 19.6]], 12.6]]) {
    const f = side([37.6, b], [37.6, a]), x = (v) => b - v; const r = roofs[a < 0 ? 0 : 2], h = (v) => (v < r[2] ? mix(r[1], r[3], (v - r[0]) / (r[2] - r[0])) : mix(r[3], r[5], (v - r[2]) / (r[4] - r[2]))); k.slab(DARK, f, [[0, a < 0 ? y0 : LOW], [f.long, a < 0 ? y0 : LOW], [f.long, h(a) + 0.7], [x(r[2]), r[3] + 0.6], [0, h(b) + 0.7]], -0.7, 0); for (const [v, y] of list) post(DARK, f, x(v), h(v) - 3, y, 0.6, 0.14); for (let i = 0; i + 1 < list.length; i++) { const v = (list[i][0] + list[i + 1][0]) / 2; flat(PLASTER, f, pointed(x(v), 0.85, h(v) - 3, h(v) - 0.1, 0.8), 0.03); }
  }
  // South and north walls of the hall
  {
    const f = side([38.2, CH], [H1, CH]), ws = [[4.6, 2.3, 3.6, 11, 0.55], [11.2, 2.7, 3.4, 11.2, 0.55], [17.4, 2.7, 3.4, 11.3, 0.55]]; flat(BRICK, f, rect(f.long / 2, f.long, LOW, 12.4), 0, ws.map((x) => window(f, x))); block(DARK, f, 0, f.long, 12, 12.3, 0, 0.16); block(OAK, f, 3.7, 5.5, LOW, 2.6, 0, 0.06); block(STONE, f, 3.5, 5.7, 2.6, 2.85, 0, 0.14); for (const x of [0.4, 21.3]) pipe(f, x, 11.9);
    const g = side([H1, NN], [36.4, NN]), l = g.long; flat(BRICK, g, rect(l / 2, l, LOW, 12.5), 0, [5, 12, 19].map((x) => window(g, [x, 2.5, 3.8, 11, 0.45]))); block(DARK, g, 0, l, 12.1, 12.4, 0, 0.16); for (const x of [8.5, 15.5]) pipe(g, x, 12);
    // The north porch, with a roof that leans against the hall
    const n = side([36.6, 32], [32.6, 32]), wst = side([32.6, 32], [32.6, N]); flat(BRICK, n, [[0, LOW], [4, LOW], [4, 11], [0, 16]], 0, [window(n, [2, 1.7, 3.4, 8.6])]); flat(BRICK, wst, rect(2.7, 5.4, LOW, 10.4), 0); sky(TILE, up(32.3, 32, 10.2), up(32.3, N - 0.5, 10.2), up(37.4, N - 0.5, 16.1), up(37.4, 32, 16.1));
  }
  // East, south part: tall panels between slim posts, each pair a step higher than the last
  const strip = (f, a, b, y) => { block("stone #b3a08a", f, a, b, y, y + 0.36, 0, 0.03); const n = max(1, round((b - a) / 0.4)); for (let i = 0; i < n; i++) flat(DEEP, f, oval(a + ((i + 0.5) / n) * (b - a), y + 0.18, 0.12, 0.12, 6), 0.045); };
  {
    const f = side([H1, CH], [H1, 8.4]), x = (v) => v - CH, l = f.long, win = window(f, [x(0.2), 3.3, 5.9, 11.2, 0.75]), bl = [[x(-4.2), 1.8, 0.8, 9.3], [x(4.8), 1.8, 0.8, 9.6]]; flat(BRICK, f, rect(l / 2, l, LOW, 12.7), 0, [win, ...bl.map((b) => blind(f, ...b))]); block(WHITE, f, 0, l, 12.7, 12.95, -0.4, 0.12); block(DEEP, f, 0, l, 5.2, 5.4, 0, 0.08);
    const posts = [[-3.9, 18.9], [-2.1, 21.4], [-0.3, 24.8], [1.4, 26.4], [3.1, 25], [4.7, 21.9], [6.3, 19.2]], y0 = 12.95; for (const [v, y] of posts) post(BRICK, f, x(v), y0, y, 0.62, 0.17, "cone");
    const ends = [[-5.4, 17], ...posts, [7.9, 17.4]]; for (let i = 0; i + 1 < ends.length; i++) {
      const [[a, ha], [b, hb]] = [ends[i], ends[i + 1]], top = max(ha, hb), low = min(ha, hb), rise = (v, h) => (h === top ? top - 1.9 : low - 0.5); k.slab(DARK, f, [[x(a), y0], [x(b), y0], [x(b), rise(b, hb)], [x((a + b) / 2), mix(rise(a, ha), rise(b, hb), 0.5) + 0.25], [x(a), rise(a, ha)]], -0.4, -0.02);
      const c = x((a + b) / 2), y = mix(rise(a, ha), rise(b, hb), 0.5) - 0.75; flat("paint #5d666c", f, oval(c, y, 0.36, 0.36, 14), 0); k.hoop(DEEP, f, [c, y], [[0.5, -0.02], [0.5, 0.12], [0.36, 0.12], [0.36, 0]], 14); for (const h of [y0 + 1, y0 + 4, y - 1.1]) if (h < y - 0.9) strip(f, x(a) + 0.36, x(b) - 0.36, h); block(LEAD, f, x(a) + 0.3, x(b) - 0.3, y0, y0 + 0.35, 0, 0.12);
      if (abs((a + b) / 2 - 0.5) < 2.2) { flat(SHADE, f, p.arch(c, 0.55, y0 + 1.6, y0 + 3.2, 0.5), 0.01); }
    }
    // The round stair at the corner
    rings(DARK, H1 - 0.5, CH + 0.4, [[1.15, LOW], [1.15, 18.4], [1.35, 18.6], [1.35, 18.85]]); rings(STONE, H1 - 0.5, CH + 0.4, [[1.17, 8.6], [1.28, 8.7], [1.28, 8.85], [1.17, 8.95]], 8, { cap: false }); rings(BRICK, H1 - 0.5, CH + 0.4, [[1.3, 18.85], [0.8, 20.1], [0.06, 21.3]]); const [e, n] = P(H1 - 0.5, CH + 0.4); k.turned(IRON, e, n, [[0.05, 21.2], [0.2, 21.4], [0.22, 21.65], [0.02, 21.7]], 6);
  }
  // East, north part: a broad brick gable in two tiers
  {
    const f = side([H1, 18.8], [H1, NN]), x = (v) => v - 18.8, l = f.long, D = BRICK, ws = [[x(21.9), 2.3, 4.8, 10.6, 0.38], [x(28.9), 2.3, 3.7, 10.8, 0.38]], bl = [[x(25.3), 1.3, 0.6, 3.2], [x(19.7), 1.2, 5.6, 9.5], [x(32.2), 1.5, 5.2, 9.7], [x(19.7), 1.2, 0.3, 3.2], [x(32.2), 1.5, 0.3, 3]]; flat(D, f, rect(l / 2, l, LOW, 12.9), 0, [...ws.map((a) => window(f, a)), ...bl.map((b) => blind(f, ...b, -0.18, BRICK, DARK))]); block(DARK, f, 0, l, 12.9, 13.25, -0.4, 0.16); flat(OAK, f, p.arch(x(21.9), 1.5, LOW, 2.4, 0.6), 0.04); block(WHITE, f, x(20.2), x(23.6), 3.1, 4.4, 0, 0.05);
    const y0 = 13.25; k.slab(D, f, [[0, y0], [l, y0], [l, 18.5], [x(29.4), 18.5], [x(28.9), 22.8], [x(21.3), 22.8], [x(20.9), 18.3], [0, 18.3]], -0.45, 0); block(DARK, f, 0, l, 18.1, 18.45, -0.45, 0.16); block(DARK, f, x(21), x(29.2), 22.6, 22.95, -0.45, 0.16);
    for (const [v, y] of [[19, 18.4], [21.2, 24.4], [25.1, 22.7], [29, 24.4], [32.9, 20]]) post(D, f, x(v), y0, y, 0.68, 0.17, y > 23 || v > 32 ? "cone" : "flat");
    k.slab(D, f, [[x(23), 22.9], [x(27.2), 22.9], [x(25.9), 24.3], [x(25.6), 26], [x(24.6), 26], [x(24.3), 24.3]], -0.45, 0); post(D, f, x(25.1), 22.9, 26.1, 1, 0.2, "cone"); for (const v of [23.2, 27]) post(D, f, x(v), 22.9, 24.1, 0.5, 0.12, "cone"); post(D, f, x(30.9), 18.4, 19.6, 0.5, 0.12, "cone");
    // Paired blind arches in each field, with small windows in the lower tier and white disks in the upper one
    for (const [a, b, lo, hi, disk] of [[19.4, 20.9, 13.6, 17.7], [21.6, 24.7, 13.6, 17.7], [25.5, 28.6, 13.6, 17.7], [29.4, 32.5, 13.6, 17.7], [21.6, 24.7, 18.7, 22.4, 1], [25.5, 28.6, 18.7, 22.4, 1]]) { const c = x((a + b) / 2), h = (b - a) / 4; for (const o of [-1, 1]) { const r = p.arch(c + o * h, h * 1.7, lo, hi - (disk ? 1.2 : 0), 0.9); flat(DARK, f, r, 0.012); p.trim(DEEP, f, r, 0.1, 0.05); } if (disk) { p.trim(DEEP, f, p.arch(c, b - a - 0.4, lo, hi + 0.1, 0.8), 0.14, 0.08); flat(WHITE, f, oval(c, hi - 0.75, 0.42, 0.42, 16), 0.06); k.hoop(DEEP, f, [c, hi - 0.75], [[0.56, 0], [0.56, 0.1], [0.42, 0.1], [0.42, 0.04]], 16); } else if (b - a > 2 && a > 21 && a < 29) { const r = p.arch(c, 1.2, 14.4, 16.4, 0.5); flat(SHADE, f, r, 0.06); p.trim(DEEP, f, r, 0.14, 0.09); } }
  }
  // East, middle: the choir's end stands forward between two eight-sided turrets, with a third one on its gable
  {
    const a = [H1 - 0.2, 8.4], b = [61.7, 10.2], c = [61.7, 17.4], d = [H1 - 0.2, 19], f = side(b, c), l = f.long, m = l / 2; for (const [g, h] of [[a, b], [c, d]]) { const o = side(g, h); flat(DARK, o, rect(o.long / 2, o.long, LOW, 17.8), 0); block(DEEP, o, 0, o.long, 13.1, 13.35, 0, 0.14); }
    flat(DARK, f, rect(m, l, LOW, 13.2), 0, [window(f, [m, 3.1, 4.4, 11.6, 0.5])]); block(DEEP, f, -0.1, l + 0.1, 13.2, 13.5, -0.3, 0.16); block(WHITE, f, m - 2.7, m + 2.7, 12.2, 12.8, 0, 0.05);
    const cap = (x, h, y0, y1, d0, d1) => { s.quad("stone #9b8a78", f.at(x - h - 0.05, y0 - 0.05, d0 + 0.08), f.at(x + h + 0.05, y0 - 0.05, d0 + 0.08), f.at(x + h + 0.05, y1, d1), f.at(x - h - 0.05, y1, d1)); for (const o of [-1, 1]) both(DARK, f.at(x + o * h, y0, d0), f.at(x + o * h, y0, d1), f.at(x + o * h, y1, d1)); };
    for (const x of [0.35, l - 0.35]) { block(DARK, f, x - 0.75, x + 0.75, LOW, 9.4, -0.2, 1.3); cap(x, 0.75, 9.4, 10.4, 1.3, 0.55); block(DARK, f, x - 0.6, x + 0.6, 9.4, 11.8, -0.2, 0.6); cap(x, 0.6, 11.8, 12.7, 0.6, 0); }
    // The low vault under the window
    const g = side([63.5, 10.9], [63.5, 16]), low = [p.arch(1.4, 1.6, LOW, 1.6), p.arch(3.7, 1.6, LOW, 1.6)]; flat(BRICK, g, rect(g.long / 2, g.long, LOW, 2.6), 0, low); for (const r of low) { p.reveal(DEEP, g, r, 0, -0.5); flat(SHADE, g, r, -0.5); } for (const [q0, q1] of [[[61.2, 9.6], [63.5, 10.9]], [[63.5, 16], [61.2, 17.8]]]) { const o = side(q0, q1); flat(BRICK, o, rect(o.long / 2, o.long, LOW, 2.6), 0); } sky(LEAD, up(63.7, 10.8, 2.55), up(63.7, 16.1, 2.55), up(61.6, 17.9, 3.7), up(61.6, 9.5, 3.7));
    // The gable, with white and dark niches, then two pointed fields
    const y0 = 13.5, peak = 23.2; k.slab(DARK, f, [[0, y0], [l, y0], [l, 18.6], [m + 1.9, 21.4], [m + 0.9, peak], [m - 0.9, peak], [m - 1.9, 21.4], [0, 18.6]], -0.5, 0); block(DEEP, f, 0, l, 17.7, 18, -0.5, 0.16);
    for (const [o, wide, white] of [[-2.6, 0.75, 1], [-1.15, 0.55, 0], [1.15, 0.55, 0], [2.6, 0.75, 1]]) { const r = pointed(m + o, wide, 13.8, white ? 16.6 : 15.6, 0.85); flat(white ? WHITE : SHADE, f, r, 0.02); p.trim(DEEP, f, r, 0.13, 0.08); if (!white) p.trim(DEEP, f, pointed(m + o, 0.95, 13.8, 16.9, 0.85), 0.12, 0.06); }
    for (const o of [-1.25, 1.25]) { p.trim(DEEP, f, pointed(m + o, 1.7, 18.2, 21.6, 0.9), 0.14, 0.09); flat(BRICK, f, pointed(m + o, 1.7, 18.2, 21.6, 0.9), 0.015); for (const e of [-0.42, 0.42]) p.trim(DEEP, f, p.arch(m + o + e, 0.72, 18.2, 20.6, 0.9), 0.09, 0.05); } post(DARK, f, m, y0, 21.8, 0.5, 0.14); for (const o of [-2, 2]) post(DARK, f, m + o, 21, 23.6, 0.6, 0.14, "cone");
    // Turrets: brick shafts with a crown of small gables around a pointed cap
    const turret = (u, v, r, foot, neck, tip) => {
      rings(DARK, u, v, [[r, foot], [r, neck], [r + 0.18, neck + 0.25], [r + 0.18, neck + 0.45]]); for (const y of [13.2, 17.7].filter((t) => t > foot)) rings(DEEP, u, v, [[r, y], [r + 0.12, y + 0.1], [r + 0.12, y + 0.28], [r, y + 0.36]], 8, { cap: false });
      const e = eight(u, v, r + 0.02, 0), g = eight(u, v, r + 0.2, 0); for (let i = 0; i < 8; i++) { const [x0, x1] = [e[i], e[(i + 1) % 8]], o = w.wall([x0[0], -x0[2]], [x1[0], -x1[2]]), n = o.long / 2; for (let y = max(foot, 13.6); y + 1.6 < neck; y += 4.3) { const t = min(y + 3.7, neck - 0.2); p.trim(DEEP, o, p.arch(n, o.long * 0.72, y, t, 0.9), 0.07, 0.05); } k.turned(DEEP, x0[0], -x0[2], [[0.09, foot], [0.09, neck]], 5); const [y0b, y1b] = [g[i], g[(i + 1) % 8]], z = w.wall([y0b[0], -y0b[2]], [y1b[0], -y1b[2]]); k.slab(BRICK, z, [[0, neck + 0.45], [z.long, neck + 0.45], [z.long / 2, neck + 1.35]], -0.14, 0); flat(SHADE, z, oval(z.long / 2, neck + 0.75, 0.1, 0.13, 6), 0.02); }
      rings(BRICK, u, v, [[r + 0.02, neck + 0.45], [r * 0.62, mix(neck, tip, 0.55)], [0.05, tip]]); const [x, n] = P(u, v); k.turned(GOLD, x, n, [[0.02, tip - 0.05], [0.16, tip + 0.15], [0.02, tip + 0.35]], 8); cross(u, v, tip + 0.3, 1.5);
    };
    turret(61.1, 9.8, 1.12, LOW, 20.8, 23.6); turret(61.1, 17.9, 1.12, LOW, 20.8, 23.6); turret(61.3, 13.8, 0.98, 22.2, 26.3, 28.6); { const [x, , z] = f.at(m, 0, 0.1); k.turned(DEEP, x, -z, [[0.1, 20.8], [0.5, 21.4], [0.95, 22.2]], 8); }
  }
  return { s, at, zero: ground(...at), building: "w96209716", name: "St. Catherine's Church", notes: "Drawn by site/scripts/art/gdansk-catherine.mjs. The plan, the walls, every roof, the tower's cornice at 44 m, its copper crown with the ball at 74.5 m, the ridge at 32.4 m and the stepped gables are measured in GUGiK's open surface model (0.5 m, flown in 2024). The cross above the ball is estimated from photos. Arches, windows, white bands, clocks and the posts of the gables are drawn by eye from open photos on Wikimedia Commons. The north side, which houses and trees hide, is partly estimated." };
}

await draw({ catherine });
