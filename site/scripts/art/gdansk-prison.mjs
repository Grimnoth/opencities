// Gdańsk's Prison Tower, Torture House and the walls between them, drawn by gdansk.mjs.
// u is meters toward the town, v toward the north, both from the middle of the tower's lantern, and y above the street.
// The plans follow OpenStreetMap. Roofs, ridges, eaves and the lantern are measured from GUGiK's open surface model. The rest is drawn by eye from openly licensed photos.
import { parts } from "./gdansk-parts.mjs";
import { walls } from "./gdansk-walls.mjs";
import { masonry } from "./masonry.mjs";

const { PI, abs, cos, max, min, sin } = Math;
const BRICK = "brick #985a43", DEEP = "brick #744434", TRIM = "brick #8a4d39", PALE = "brick #a58a68", CREAM = "paint #cfc6b2", STONE = "stone #9b907b", DARK = "stone #7e7666", TILE = "slate #9c4632", SHEET = "metal #4f4a45", TIMBER = "metal #37312e", WOOD = "paint #7a4b32", GLASS = "glass #37434d", IRON = "metal #2a2827", SHADE = "paint #1b1918", COPPER = "copper #6fa392", FIGURE = "stone #57524a";

/** Everything the three buildings share: walls between points of the plan, and the shapes on them. */
function kit() {
  const k = masonry(), { s } = k, w = walls(k), p = parts(k, w), { flat, block, wall } = w, { reveal, arch } = p;
  /** The outline of an opening that ends in a soft point. */
  const ogee = (x, wide, y0, y1, rise = wide * 0.75) => { const side = [[1, 0], [0.96, 0.16], [0.82, 0.34], [0.58, 0.48], [0.33, 0.62], [0.13, 0.8]].map(([a, b]) => [(a * wide) / 2, y1 - rise + b * rise]); return [[x - wide / 2, y0], [x + wide / 2, y0], ...side.map(([a, b]) => [x + a, b]), [x, y1], ...side.reverse().map(([a, b]) => [x - a, b])]; };
  /** An opening with its sides, a border and whatever fills it. */
  const hole = (side, f, r, deep, { fill = SHADE, border, wide = 0.16, out = 0.05, foot = false, d = 0 } = {}) => { reveal(side, f, r, d, d - deep); if (fill) flat(fill, f, r, d - deep); if (border) p.trim(border, f, r.map((q) => q), wide, d + out, foot); };
  /** A stone window with a cross and bars. */
  const cross = (f, r, { posts = 1, beam = 0.55, bars = [4, 6], stone = STONE, wide = 0.22 } = {}) => {
    const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
    reveal(stone, f, r, 0, -0.3); p.trim(stone, f, r, wide, 0.05, true); p.sash(IRON, GLASS, f, r, -0.3, { bars, wide: 0.05, thin: 0.03, posts: 0 });
    for (let i = 1; i <= posts; i++) { const x = x0 + ((x1 - x0) * i) / (posts + 1); block(stone, f, x - 0.075, x + 0.075, y0, y1 - 0.02, -0.28, -0.08); } if (beam) { const y = y0 + (y1 - y0) * beam; block(stone, f, x0, x1, y - 0.075, y + 0.075, -0.28, -0.08); }
  };
  const slit = (f, x, y, wide = 0.28, high = 0.95) => { const r = p.ring(x, wide, y, y + high); hole(DEEP, f, r, 0.25); return r; };
  /** A flat face through four or three points, seen from the side where they turn left. */
  const face = (m, ...q) => { for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]); };
  const P = (u, y, v) => [u, y, -v];
  /** Moves everything so that [u, v] is the middle, and turns it onto the map. */
  const finish = ([u, v]) => { for (const l of s.sets.values()) for (let i = 0; i < l.length; i += 3) { l[i] -= u; l[i + 2] += v; } s.turn(-18.2); return s; };
  const vane = (u, v, y0, y1, ball = 0.14) => { s.bar(IRON, P(u, y0, v), P(u, y1, v), 0.06); p.ball(IRON, P(u, y0 + (y1 - y0) * 0.45, v), ball, 8); const a = y1 - 0.75, b = y1 - 0.3; s.quad(IRON, P(u, a, v), P(u + 0.55, a, v), P(u + 0.55, b, v), P(u, b, v)); s.quad(IRON, P(u, b, v), P(u + 0.55, b, v), P(u + 0.55, a, v), P(u, a, v)); };
  return { k, s, w, p, flat, block, wall, reveal, arch, ogee, hole, cross, slit, face, P, finish, vane };
}

/** The Prison Tower, and the taller block on its west side. */
export function prisonTower() {
  const { k, s, p, flat, block, wall, reveal, arch, ogee, hole, slit, face, P, finish, vane, w } = kit();
  const E0 = 4.75, W0 = -5.2, S0 = -7.95, N0 = 7.25, SET = 18.5, FRIEZE = 27.4, EAVE = 29.3, CUT = 1.15;
  // The lower tower: a plain brick shaft with a few old windows.
  const low = [[W0, S0], [E0 - 0.35, S0], [E0 + 0.3, N0], [W0, N0]], f = low.map((q, i) => wall(q, low[(i + 1) % 4])), [south, east, north, west] = f, mid = (g, o = 0) => g.long / 2 + o;
  const gate = w.pointed(mid(east, 0.05), 3.7, 0, 4.3, 0.95), back = w.pointed(mid(west, -0.05), 3.4, 0, 4, 0.95);
  const stone = (g, r, o = {}) => { reveal(STONE, g, r, 0, -0.35); p.trim(STONE, g, r, 0.24, 0.04, true); flat(GLASS, g, r, -0.35); const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = o.top ?? max(...ys); for (let i = 1; i < 6; i++) { const x = x0 + ((x1 - x0) * i) / 6; s.bar(IRON, g.at(x, y0, -0.2), g.at(x, y1, -0.2), 0.035); } for (let i = 1; i < 7; i++) { const y = y0 + ((y1 - y0) * i) / 7; s.bar(IRON, g.at(x0, y, -0.2), g.at(x1, y, -0.2), 0.035); } };
  const e = (o) => mid(east, o), EAST = [arch(e(-1.2), 1.05, 5.15, 6.45, 0.4), arch(e(0.85), 1.05, 5.15, 6.45, 0.4), arch(e(-1.3), 1.15, 9.75, 11.2, 0.4), arch(e(0.95), 1.15, 9.75, 11.2, 0.4), ogee(e(-1.3), 1.15, 14.5, 16.5, 0.7), ogee(e(1.85), 1.15, 14.5, 16.5, 0.7), p.ring(e(-1.7), 0.95, 17.75, 18.45), p.ring(e(2), 0.95, 17.75, 18.45), ogee(e(4.3), 0.8, 2.4, 4.3, 0.01)];
  const slits = [[-6.3, 13.8], [-5.1, 12.3], [-5.5, 10.4], [-5.5, 6.1], [4.6, 12.3], [5.3, 10.6], [4.9, 6.2], [5.6, 14.9]].map(([o, y]) => slit(east, e(o), y));
  flat(BRICK, east, [[0, 0], [east.long, 0], [east.long, SET], [0, SET]], 0, [gate, ...EAST, ...slits]);
  for (const r of EAST.slice(0, 8)) stone(east, r); hole(STONE, east, EAST[8], 0.12, { fill: STONE, border: STONE });
  block(CREAM, east, e(-2.2), e(2.05), 7.05, 9.15, 0, 0.09); p.trim(STONE, east, p.ring(e(-0.07), 3.6, 7.35, 8.85), 0.1, 0.13, true); p.letters(DARK, east, "MVZEVM BVRSZTYNV", e(-1.55), e(1.45), 7.95, 8.3, 0.1);
  p.trim(TRIM, east, gate, 0.34, 0.06);
  const holes = { south: [p.ring(mid(south, 0.4), 1.15, 16.2, 17.4), p.ring(mid(south, 0.2), 0.6, 2.6, 3.7)], north: [arch(mid(north, 0.6), 1, 16.3, 17.7, 0.5), p.ring(mid(north, 1.4), 0.5, 3.1, 4.2)], west: [arch(mid(west, -2.4), 1.3, 16.4, 17.9, 0.5), arch(mid(west, 4.5), 1.2, 16.4, 17.9, 0.5)] };
  for (const [g, name, list] of [[south, "south", [[3.4, 14.2], [3.4, 11.4], [0.2, 9.4], [2.4, 6.1], [-1.9, 13.6], [-3, 5.8]]], [north, "north", [[-3.7, 13.8], [2.8, 10], [-1.2, 7.2]]], [west, "west", [[-5.6, 11.5], [-4.6, 14], [-0.8, 9.6]]]]) {
    const cuts = list.map(([o, y]) => slit(g, mid(g, o), y)); flat(BRICK, g, [[0, 0], [g.long, 0], [g.long, SET], [0, SET]], 0, [...holes[name], ...cuts, ...(g === west ? [back] : [])]); for (const r of holes[name]) hole(STONE, g, r, 0.4);
  }
  // The passage through the tower.
  { const a = gate.map((q) => east.at(...q, 0)), b = back.map((q) => west.at(...q, 0)), n = a.length, turn = (i) => b[(n + 1 - i) % n]; for (let i = 1; i < n; i++) { const j = (i + 1) % n; s.quad(DEEP, a[i], turn(i), turn(j), a[j]); } }
  // Above the ledge the corners are cut off.
  const top = [[W0 + CUT, S0 + 0.1], [E0 - 0.35 - CUT, S0 + 0.1], [E0 - 0.4, S0 + CUT], [E0 + 0.15, N0 - CUT], [E0 + 0.3 - CUT, N0 - 0.1], [W0 + CUT, N0 - 0.1], [W0 + 0.1, N0 - CUT], [W0 + 0.1, S0 + CUT]], at8 = (e8, y) => { const c = [-0.2, -0.35]; return top.map(([a, b]) => P(a + Math.sign(a - c[0]) * e8, y, b + Math.sign(b - c[1]) * e8)); };
  k.lid(DARK, low, SET); for (const [a, b] of [[W0, S0], [E0 - 0.35, S0], [E0 + 0.3, N0], [W0, N0]]) { const g = Math.sign(a), h = Math.sign(b); face(TILE, ...(g * h > 0 ? [P(a + g * 0.12, SET, b + h * 0.12), P(a - g * CUT, SET + 0.75, b), P(a, SET + 0.75, b - h * CUT)] : [P(a + g * 0.12, SET, b + h * 0.12), P(a, SET + 0.75, b - h * CUT), P(a - g * CUT, SET + 0.75, b)])); }
  const sides = top.map((q, i) => wall(q, top[(i + 1) % 8]));
  const zone = (g, big, small, wide) => {
    const c = g.long / 2, B = big.map(([o, q, kind]) => [c + o, q, kind]), S = small.map(([o, q, open]) => [c + o, q, open]), lowR = B.map(([x, q, kind]) => (kind === "panel" ? p.ring(x, q, 20.65, 23.35) : kind === "wide" ? arch(x, q, 20.65, 23.9, 0.35) : ogee(x, q, 20.65, 23.95, min(1.1, q * 0.75)))), upR = S.map(([x, q]) => ogee(x, q, 25.15, 26.75, q * 0.62));
    flat(BRICK, g, [[0, SET], [g.long, SET], [g.long, FRIEZE], [0, FRIEZE]], 0, [...lowR, ...upR]);
    // A pale band whose lower edge follows the points of the arches.
    const edge = []; for (const [x, q, kind] of B) { const h = q / 2 + 0.16; if (kind === "panel") edge.push([x - h, 23.62], [x + h, 23.62]); else if (kind === "wide") edge.push([x - h, 23.5], [x - h * 0.6, 24.1], [x + h * 0.6, 24.1], [x + h, 23.5]); else edge.push([x - h, 23.3], [x - h * 0.75, 23.72], [x - h * 0.3, 24], [x, 24.4], [x + h * 0.3, 24], [x + h * 0.75, 23.72], [x + h, 23.3]); }
    const line = edge.filter((q, i) => !i || q[0] > edge[i - 1][0] + 0.02); flat(CREAM, g, [[0, 23.5], ...line.filter((q) => q[0] > 0.02 && q[0] < g.long - 0.02), [g.long, 23.5], [g.long, 24.75], [0, 24.75]], 0.03);
    B.forEach(([x, q, kind], i) => { const r = lowR[i]; hole(TRIM, g, r, 0.22, { fill: CREAM, border: TRIM, wide: 0.13, out: 0.09 }); if (kind === "open" || kind === "slit") { const o = kind === "open" ? p.arch(x, q * 0.55, 20.75, 22.9) : p.ring(x + q * 0.1, q * 0.32, 20.75, 21.5); flat(SHADE, g, o, -0.18); } if (kind !== "wide" && q > 0.9) { for (const y of [21.55, 22.45]) block(TRIM, g, x - q / 2, x + q / 2, y, y + 0.08, -0.22, -0.14); if (kind !== "panel") p.trim(TRIM, g, ogee(x, q * 0.66, 20.65, 23.25, q * 0.45), 0.09, -0.12); } });
    S.forEach(([x, q, open], i) => { hole(TRIM, g, upR[i], open ? 0.7 : 0.18, { fill: open === true ? SHADE : CREAM, border: TRIM, wide: 0.09, out: 0.05, foot: true }); if (open === "slit") flat(SHADE, g, p.ring(x, 0.28, 25.2, 26), -0.15); });
    for (const [y0, y1, d] of [[20.2, 20.42, 0.1], [24.75, 24.95, 0.1], [26.95, 27.2, 0.12], [27.2, FRIEZE, 0.2]]) block(TRIM, g, -d * 0.4, g.long + d * 0.4, y0, y1, 0, d); for (let x = 0.1; x < g.long - 0.1; x += 0.3) block(TRIM, g, x, x + 0.15, 20.42, 20.56, 0, 0.08);
    // Carved plaster below the eaves.
    flat(CREAM, g, [[0, FRIEZE], [g.long, FRIEZE], [g.long, EAVE], [0, EAVE]], 0.02); const n = max(1, Math.round(g.long / 1.25)), t = g.long / n;
    for (let i = 0; i < n; i++) { const x = t * (i + 0.5), y = 28.3; for (const j of [-1, 1]) { k.hoop(STONE, g, [x + j * t * 0.24, y + 0.2 * j], [[0.27, 0.02], [0.27, 0.07], [0.2, 0.07]], 8); s.bar(STONE, g.at(x - t * 0.5, y + j * 0.55, 0.05), g.at(x, y + j * 0.3, 0.05), 0.06); s.bar(STONE, g.at(x, y + j * 0.3, 0.05), g.at(x + t * 0.5, y + j * 0.55, 0.05), 0.06); } }
    for (let i = 0; i <= n; i++) { const x = t * i; s.bar(TIMBER, g.at(x, EAVE - 0.55, 0.05), g.at(x, EAVE - 0.05, 0.55), 0.14); } if (wide) p.letters(STONE, g, "ANNO 1586", c - 1.3, c + 1.3, 28.05, 28.5, 0.1);
  };
  const long = [[-5.2, 1.35, "slit"], [-3.3, 1.45, "panel"], [-1.35, 1.1, "open"], [0.3, 1.1, "open"], [1.95, 1.1, "open"], [3.6, 1.05, "plain"], [5.3, 1.4, "slit"]], tops = [[-5.6, 0.8], [-4.2, 0.9], [-2.8, 0.95], [-1.3, 0.9, true], [0.2, 0.9, true], [1.7, 0.9, true], [3.2, 0.9, true], [4.5, 0.75], [5.7, 0.8, "slit"]];
  const short = [[-2.9, 1.35, "plain"], [-1, 1.35, "plain"], [0.95, 1.35, "slit"], [2.85, 1.35, "plain"]], five = [[-3.1, 0.9, "slit"], [-1.55, 0.95], [0, 0.95, "slit"], [1.55, 0.95], [3.05, 0.95]];
  zone(sides[0], short, five); zone(sides[2], long, tops, true); zone(sides[4], short, five.map(([a, b, c]) => [-a, b, c])); zone(sides[6], [[-5.4, 1.1, "plain"], [-3.9, 1.25, "plain"], [-2.3, 1.1, "open"], [0.1, 2.7, "wide"], [2.5, 1.1, "open"], [4, 1.25, "plain"], [5.5, 1.1, "plain"]], tops.map(([a, b, c]) => [-a, b, c === true ? "slit" : c]));
  for (const i of [1, 3, 5, 7]) zone(sides[i], [[0, 0.95, "slit"]], [[0, 0.85]]);
  // The roof: concave, with four wooden dormers.
  const [ru0, ru1, rv0, rv1] = [W0 - 0.35, E0 + 0.55, S0 - 0.45, N0 + 0.45], ring = (y, a, b) => [P(ru0 + a, y, rv0 + b), P(ru1 - a, y, rv0 + b), P(ru1 - a, y, rv1 - b), P(ru0 + a, y, rv1 - b)];
  s.skin(TIMBER, [ring(EAVE - 0.12, 0.25, 0.25), ring(EAVE, 0, 0), ring(EAVE + 0.2, 0, 0)]); s.skin(SHEET, [ring(EAVE + 0.2, 0, 0), ring(30.4, 1, 0.9), ring(31.7, 1.85, 1.75), ring(33.4, 2.75, 2.6), ring(35.2, 3.7, 3.4), ring(37, 4.75, 4.1), ring(37.9, 5.3, 4.5)]);
  for (const [f0, wide, eave, tip, end, out] of [["e", 4.1, 32.7, 36.3, E0 + 0.35, 5], ["w", 4.1, 32.7, 36.3, W0 - 0.15, 5], ["n", 3, 32.9, 35.5, N0 + 0.3, 5.5], ["s", 3, 32.9, 35.5, S0 - 0.3, 5.5]]) {
    const sign = f0 === "e" || f0 === "n" ? 1 : -1, across = f0 === "e" || f0 === "w" ? -0.3 : -0.2, q = (a, y, d) => (f0 === "e" || f0 === "w" ? P(end - sign * d, y, across + sign * a) : P(across - sign * a, y, end - sign * d)), g = { long: wide, at: (x, y, d = 0) => q(x - wide / 2, y, -d) }, h = wide / 2;
    flat(TIMBER, g, [[0, EAVE + 0.2], [wide, EAVE + 0.2], [wide, eave], [0, eave]], 0); for (const j of [-1, 1]) { const a = q(j * h, EAVE + 0.2, 0), b = q(j * h, EAVE + 0.2, out), c = q(j * h, eave, out), d = q(j * h, eave, 0); face(SHEET, ...(j > 0 ? [a, b, c, d] : [d, c, b, a])); }
    for (const j of [-1, 1]) { block(WOOD, g, h + j * wide * 0.23 - wide * 0.17, h + j * wide * 0.23 + wide * 0.17, 30.3, eave - 0.3, 0, 0.05); block(GLASS, g, h + j * wide * 0.23 - 0.27, h + j * wide * 0.23 + 0.27, 30.9, 31.7, 0.05, 0.08); }
    for (const x of [0.08, h, wide - 0.08]) block(TIMBER, g, x - 0.12, x + 0.12, 29.9, eave, 0, 0.16); block(TIMBER, g, -0.15, wide + 0.15, eave - 0.18, eave + 0.05, 0, 0.35); block(TIMBER, g, -0.1, wide + 0.1, 30.05, 30.25, 0, 0.2);
    flat(SHEET, g, [[-0.2, eave + 0.05], [wide + 0.2, eave + 0.05], [h, tip]], 0.12); flat(TIMBER, g, p.arch(h, wide * 0.36, eave + 0.35, eave + 0.35 + (tip - eave) * 0.4), 0.17); face(SHEET, q(-h - 0.35, eave, -0.4), q(0, tip + 0.12, -0.4), q(0, tip + 0.12, out), q(-h - 0.35, eave, out)); face(SHEET, q(h + 0.35, eave, -0.4), q(h + 0.35, eave, out), q(0, tip + 0.12, out), q(0, tip + 0.12, -0.4)); face(TIMBER, q(-h - 0.35, eave, -0.4), q(-h - 0.35, eave, out), q(0, tip + 0.12, out), q(0, tip + 0.12, -0.4)); face(TIMBER, q(h + 0.35, eave, -0.4), q(0, tip + 0.12, -0.4), q(0, tip + 0.12, out), q(h + 0.35, eave, out));
    const [x, , z] = q(0, 0, -0.1); vane(x, -z, tip, tip + 3.4, 0.16);
  }
  for (const v of [-3.45, 2.95]) { k.turned(SHEET, -0.15, v, [[0.5, 37.2], [0.5, 39.3], [0.72, 39.5], [0.55, 39.95], [0.28, 41], [0.14, 43.4]], 8); vane(-0.15, v, 43.2, 46.4, 0.24); }
  // The lantern: two open stages below a bulb.
  const [lu, lv] = [-0.15, 0], stage = (r, y0, y1, post) => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, b = ((i + 1.5) / 8) * 2 * PI, q = (o, t, y) => P(lu + cos(t) * o, y, lv + sin(t) * o); s.bar(TIMBER, q(r, a, y0), q(r, a, y1), post); const g = wall([lu + cos(a) * r, lv + sin(a) * r], [lu + cos(b) * r, lv + sin(b) * r]), c = g.long / 2, o = p.arch(c, g.long * 0.62, y0 + 0.5, y1 - 0.25); flat(SHEET, g, [[0, y0], [g.long, y0], [g.long, y1], [0, y1]], 0, [o]); reveal(TIMBER, g, o, 0, -0.18); } }, eight = (steps) => k.turned(SHEET, lu, lv, steps, 8);
  eight([[1.6, 36.5], [1.6, 41], [1.78, 41.15], [1.5, 41.4]]); stage(1.55, 41.3, 44.7, 0.26); k.turned(SHADE, lu, lv, [[0.55, 41.4], [0.55, 44.7]], 6); eight([[1.5, 44.6], [2.05, 44.95], [2, 45.2], [1.35, 45.75], [1.05, 46.1]]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = P(lu + cos(a) * 1.7, 45.2, lv + sin(a) * 1.7); s.bar(SHEET, q, [q[0], 46.1, q[2]], 0.5); s.bar(SHEET, [q[0], 46.1, q[2]], [q[0], 46.5, q[2]], 0.25); if (i % 2) { s.bar(IRON, [q[0], 46.4, q[2]], [q[0], 48.2, q[2]], 0.045); p.ball(IRON, [q[0], 47.3, q[2]], 0.12, 6); } }
  stage(1.0, 45.9, 48.7, 0.18); k.turned(SHADE, lu, lv, [[0.35, 46], [0.35, 48.7]], 6); eight([[0.95, 48.6], [1.4, 48.9], [1.36, 49.1], [0.95, 49.35], [1.22, 49.9], [1.18, 50.35], [0.62, 50.95], [0.4, 51.5], [0.36, 51.9], [0.62, 52.2], [0.6, 52.6], [0.25, 52.95], [0.12, 53.6]]); s.bar(IRON, P(lu, 53.4, lv), P(lu, 58.6, lv), 0.08); p.ball(SHEET, P(lu, 55.2, lv), 0.3, 10); s.quad(IRON, P(lu, 57, lv), P(lu, 57, lv + 0.8), P(lu, 57.7, lv + 0.8), P(lu, 57.9, lv)); s.quad(IRON, P(lu, 57.9, lv), P(lu, 57.7, lv + 0.8), P(lu, 57, lv + 0.8), P(lu, 57, lv));
  // The taller block on the west side, with one sloping roof.
  { const [u0, u1, v0, v1] = [-10.25, W0, -7.15, -2.3], [y0, y1] = [18.1, 20], a = wall([u0, v0], [u1, v0]), b = wall([u1, v1], [u0, v1]), c = wall([u0, v1], [u0, v0]), L = u1 - u0; for (const [g, one, two] of [[a, y0, y1], [b, y1, y0]]) { const r = [p.ring(L * (g === a ? 0.35 : 0.65), 0.6, 16.6, 17.5), p.ring(L * (g === a ? 0.35 : 0.65), 0.6, 12.4, 13.4)]; flat(PALE, g, [[0, 14], [L, 14], [L, two], [0, one]], 0, [r[0]]); flat(BRICK, g, [[0, 11], [L, 11], [L, 14], [0, 14]], 0, [r[1]]); flat(PALE, g, [[0, 0], [L, 0], [L, 11], [0, 11]], 0); for (const q of r) hole(STONE, g, q, 0.3, { border: STONE, wide: 0.12, foot: true }); }
    flat(PALE, c, [[0, 0], [c.long, 0], [c.long, y0], [0, y0]], 0); face(TILE, P(u0 - 0.2, y0, v0 - 0.2), P(u1, y1 + 0.1, v0 - 0.2), P(u1, y1 + 0.1, v1 + 0.2), P(u0 - 0.2, y0, v1 + 0.2)); }
  // A low buttress with a tiled top.
  { const l = [[-8.2, 1.15], [W0, 1.15], [W0, 5.3], [-8.2, 5.3]]; for (const i of [0, 2, 3]) { const g = wall(l[i], l[(i + 1) % 4]); flat(BRICK, g, [[0, 0], [g.long, 0], [g.long, 7], [0, 7]], 0); } s.skin(TILE, [[-0.15, 7], [0, 7.3], [1.2, 8.4]].map(([o, y]) => [P(-8.2 + o, y, 1.15 + o), P(W0 + 0.1, y, 1.15 + o), P(W0 + 0.1, y, 5.3 - o), P(-8.2 + o, y, 5.3 - o)])); }
  return finish([-0.6, -0.4]);
}

/** The Torture House, with its four gables and its stair tower. */
export async function tortureHouse() {
  const { k, s, p, flat, block, wall, reveal, arch, hole, cross, slit, face, P, finish, w } = kit();
  const U0 = -32.6, U1 = -24.35, V0 = -8.25, V1 = 5.55, EAVE = 12.35, RIDGE = 18.4, UC = (U0 + U1) / 2, GV = -0.95, MID = 8.8;
  const west = wall([U0, V1], [U0, V0]), south = wall([U0, V0], [U1, V0]), east = wall([U1, V0], [U1, V1]), north = wall([U1, V1], [U0, V1]), X = (v) => V1 - v, Y = (v) => v - V0;
  const body = (g, holes, upper) => { const L = g.long; flat(BRICK, g, [[0, 0], [L, 0], [L, MID], [0, MID]], 0, holes); flat(PALE, g, [[0, MID], [L, MID], [L, EAVE], [0, EAVE]], 0, upper); };
  // The front: a gate with a stone surround, two small doors and three windows.
  const doors = [3, -4.9].map((v) => arch(X(v), 0.95, 0, 1.85)), gate = arch(X(GV), 3.75, 0, 4.95), three = [3, GV, -5.15].map((v) => p.ring(X(v), 1.4, 8.85, 11.65)), inner = w.pointed(X(GV), 3.1, 0, 3.2, 0.85);
  body(west, [gate, ...doors], three); for (const r of three) cross(west, r); for (const r of doors) hole(BRICK, west, r, 0.14, { fill: DEEP });
  reveal(BRICK, west, gate, 0, -0.75); flat(BRICK, west, gate, -0.75, [inner]); p.trim(TRIM, west, inner, 0.42, -0.7);
  for (const [v, r, spring, wide, d] of [[GV, 1.875, 3.075, 0.5, 0], [3, 0.475, 1.375, 0.34, 0], [-4.9, 0.475, 1.375, 0.34, 0]]) {
    const x = X(v), big = r > 1; for (const g of [-1, 1]) { const a = x + g * r, b = x + g * (r + wide * 0.85), n = big ? 6 : 3; for (let i = 0; i < n; i++) block(i % 2 ? STONE : DARK, west, min(a, b) - (i % 2 ? 0 : 0.04), max(a, b) + (i % 2 ? 0 : 0.04), (spring * i) / n + 0.01, (spring * (i + 1)) / n - 0.01, 0, big ? 0.14 : 0.1); block(STONE, west, min(a, b) - 0.07, max(a, b) + 0.07, spring - 0.12, spring + 0.02, 0, 0.2); }
    p.wedges(STONE, west, x, r, spring, wide, big ? 13 : 7, 0, big ? 0.17 : 0.12); if (big) for (let i = 0; i < 13; i += 2) { const a = ((i + 0.5) / 13) * PI, c = [x + cos(a) * (r + 0.3), spring + sin(a) * (r + 0.3)]; block(DARK, west, c[0] - 0.24, c[0] + 0.24, c[1] - 0.22, c[1] + 0.22, 0.1, 0.25); }
  }
  block(DARK, west, X(GV) - 0.25, X(GV) + 0.25, 5.05, 5.75, 0, 0.34); block(STONE, west, X(GV) - 0.5, X(GV) + 0.5, 4.55, 4.75, -0.75, -0.3); block(STONE, west, X(GV) - 0.16, X(GV) + 0.16, 4.2, 4.55, -0.75, -0.45);
  const band = (g, x0, x1) => { block(STONE, g, x0, x1, 2.72, 3.02, 0, 0.06); for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.24) block(DARK, g, x, x + 0.12, 2.81, 2.93, 0.06, 0.09); };
  for (const v of [3, -4.9]) { const x = X(v); k.hoop(STONE, west, [x, 2.95], [[0.56, 0], [0.56, 0.14], [0.38, 0.14], [0.36, 0.05]], 18); flat(DARK, west, w.oval(x, 2.95, 0.38, 0.38), 0.05); p.ball(STONE, west.at(x, 2.98, 0.1), 0.2, 8, 0.26); flat(STONE, west, [[x - 0.42, 3.42], [x + 0.42, 3.42], [x, 3.95]], 0.12); }
  band(west, 0, X(3) - 0.56); band(west, X(3) + 0.56, X(GV) - 2.35); band(west, X(GV) + 2.35, X(-4.9) - 0.56); band(west, X(-4.9) + 0.56, west.long);
  block(STONE, west, 0, west.long, 0, 0.3, 0, 0.08);
  const ledges = (g, x0 = 0, x1 = g.long) => { block(STONE, g, x0, x1, 6.05, 6.22, 0, 0.07); p.slabs(STONE, g, x0, x1, [[7.05, 7.2, 0.08], [7.2, 7.38, 0.18], [7.38, 7.52, 0.28]]); s.quad(DARK, g.at(x0, 7.52, 0.28), g.at(x1, 7.52, 0.28), g.at(x1, 7.75, 0), g.at(x0, 7.75, 0)); };
  ledges(west); for (const x of [0.22, X(GV), west.long - 0.22]) { block(STONE, west, x - 0.18, x + 0.18, 6.22, 7.05, 0, 0.1); for (const o of [-0.09, 0, 0.09]) block(DARK, west, x + o - 0.02, x + o + 0.02, 6.35, 6.95, 0.1, 0.13); }
  // The other sides.
  const sw = [cross, p.ring(2.6, 1.3, 8.85, 11.5)], se = p.ring(6.1, 0.6, 9.3, 10.4); body(south, [], [sw[1], se]); cross(south, sw[1]); hole(STONE, south, se, 0.3, { border: STONE, foot: true }); ledges(south, 0, 5.2); band(south, 0, 4.5);
  const nw = p.ring(5.6, 1.45, 8.85, 11.6), ns = p.ring(2.2, 0.55, 8.9, 10); body(north, [], [nw, ns]); cross(north, nw); hole(STONE, north, ns, 0.3, { border: STONE, wide: 0.24, foot: true }); ledges(north, 5.2, north.long);
  const court = p.ring(Y(-2.15), 2.9, 8.95, 11.35), behind = w.pointed(Y(GV), 3.5, 0, 3.9, 0.9), low = [arch(Y(-3), 1.2, 6.3, 7.7, 0.45), arch(Y(-1.4), 1.2, 6.3, 7.7, 0.45)]; body(east, [behind, ...low], [court]); cross(east, court, { posts: 3 }); for (const r of low) hole(BRICK, east, r, 0.2, { fill: PALE }); p.trim(TRIM, east, behind, 0.4, 0.05);
  // The passage under the house, with its dark door standing open.
  { const n = inner.length, a = inner.map((q) => west.at(...q, -0.75)), b = behind.map((q) => east.at(...q, 0)); for (let i = 1; i < n; i++) { const j = (i + 1) % n, t = (o) => b[(n + 1 - o) % n]; s.quad(DEEP, a[i], a[j], t(j), t(i)); } for (const g of [-1, 1]) { const x = X(GV) + g * 1.4; s.quad(IRON, ...[[x, 0, -0.9], [x - g * 0.12, 0, -2.3], [x - g * 0.12, 2, -2.3], [x, 2.2, -0.9]].map((q) => west.at(...q)).toSorted(() => 0)); s.quad(IRON, ...[[x, 2.2, -0.9], [x - g * 0.12, 2, -2.3], [x - g * 0.12, 0, -2.3], [x, 0, -0.9]].map((q) => west.at(...q))); } }
  // Roofs.
  const over = 0.3, along = [[V0 + 0.35, GV - 2.6], [GV + 2.6, V1 - 0.35]], slope = (RIDGE - EAVE) / (UC - U0);
  for (const [a, b] of [[V0 + 0.3, V1 - 0.3]]) { face(TILE, P(U0 - over, EAVE - over * slope, b), P(U0 - over, EAVE - over * slope, a), P(UC, RIDGE, a), P(UC, RIDGE, b)); face(TILE, P(U1 + over, EAVE - over * slope, a), P(U1 + over, EAVE - over * slope, b), P(UC, RIDGE, b), P(UC, RIDGE, a)); }
  { const h = 2.75, rise = RIDGE - 13; for (const u of [0]) { face(TILE, P(U0 + 0.3, 13, GV - h), P(U1 - 0.3, 13, GV - h), P(U1 - 0.3, RIDGE, GV), P(U0 + 0.3, RIDGE, GV)); face(TILE, P(U1 - 0.3, 13, GV + h), P(U0 + 0.3, 13, GV + h), P(U0 + 0.3, RIDGE, GV), P(U1 - 0.3, RIDGE, GV)); } void rise; }
  for (const g of [west, east]) for (const [a, b] of along) { const [x0, x1] = g === west ? [X(b), X(a)] : [Y(a), Y(b)]; block(TRIM, g, x0, x1, EAVE - 0.35, EAVE - 0.12, 0, 0.14); for (let x = x0 + 0.1; x < x1; x += 0.34) block(TRIM, g, x, x + 0.17, EAVE - 0.5, EAVE - 0.35, 0, 0.12); }
  // A gable of brick and carved stone. `half` is half its width at the foot.
  const gable = async (g, c, half, foot, statue) => {
    const y0 = 13.35, d = 0.04, T = 0.42;
    flat(PALE, g, [[c - half, EAVE - 0.4], [c + half, EAVE - 0.4], [c + half, y0], [c - half, y0]], 0.02); if (foot) for (const j of [-1, 1]) flat(PALE, g, [[c + j * half - (j > 0 ? 0 : 0.01), EAVE - 0.4], [c + j * half + 0.01, EAVE - 0.4], [c + j * half, y0]], 0.01);
    p.slabs(STONE, g, c - half, c + half, [[y0 - 0.2, y0 - 0.08, 0.1], [y0 - 0.08, y0 + 0.02, 0.22]], -T, 0); for (const o of [-0.8, 0.8]) block(STONE, g, c + o - 0.16, c + o + 0.16, y0 - 0.6, y0 - 0.2, 0, 0.08);
    // The lower stage, with a cross window between two pale niches, and scrolls outside them.
    const mid = p.ring(c, 1.25, y0 + 0.2, 15.75), nich = [-1, 1].map((j) => arch(c + j * 1.48, 0.78, y0 + 0.08, 15.1, 0.8)), a = 2.02;
    flat(BRICK, g, [[c - a, y0], [c + a, y0], [c + a, 16.25], [c - a, 16.25]], d, [mid, ...nich]); flat(BRICK, { at: (x, y, o) => g.at(2 * c - x, y, -o) }, [[c - a, y0], [c + a, y0], [c + a, 16.25], [c - a, 16.25]], T); for (const j of [-1, 1]) block(DARK, g, c + j * a - 0.02, c + j * a + 0.02, y0, 16.25, -T, d);
    reveal(STONE, g, mid, d, -0.2); p.sash(IRON, GLASS, g, mid, -0.2, { bars: [4, 6], wide: 0.05, thin: 0.03, posts: 0 }); p.trim(STONE, g, mid, 0.14, 0.1, true); block(STONE, g, c - 0.07, c + 0.07, y0 + 0.2, 15.75, -0.18, 0.06); block(STONE, g, c - 0.62, c + 0.62, 14.55, 14.69, -0.18, 0.06);
    for (const r of nich) hole(STONE, g, r, 0.3, { fill: CREAM, border: STONE, wide: 0.1, out: 0.1, d }); for (const y of [13.75, 14.25, 14.75, 15.25]) for (const j of [-1, 1]) block(STONE, g, c + j * 0.87 - 0.13, c + j * 0.87 + 0.13, y, y + 0.22, d, d + 0.06);
    const scroll = (x, y, r, j) => { k.hoop(STONE, g, [x, y], [[r, -T], [r, 0.12], [r * 0.45, 0.12], [r * 0.45, 0.02]], 12); flat(DARK, g, w.oval(x, y, r * 0.5, r * 0.5, 10), 0.05); void j; };
    for (const j of [-1, 1]) { const q = (l) => (j > 0 ? l : l.reverse()).map(([o, y]) => [c + j * o, y]); const side = q([[a, y0], [half - 0.15, y0], [half - 0.2, 13.95], [a + 0.5, 14.5], [a + 0.42, 15.3], [a + 0.1, 16], [a, 16.2]]); flat(BRICK, g, side, 0); flat(BRICK, { at: (x, y, o) => g.at(2 * c - x, y, -o) }, side.map(([x, y]) => [2 * c - x, y]).reverse(), T); s.quad(DARK, ...(j > 0 ? [[a + 0.5, 14.5, 0], [a + 0.5, 14.5, -T], [a + 0.42, 15.3, -T], [a + 0.42, 15.3, 0]] : [[a + 0.42, 15.3, 0], [a + 0.42, 15.3, -T], [a + 0.5, 14.5, -T], [a + 0.5, 14.5, 0]]).map(([o, y, z]) => g.at(c + j * o, y, z))); scroll(c + j * (half - 0.4), 13.85, 0.4, j); scroll(c + j * (a + 0.38), 14.6, 0.32, j); scroll(c + j * (a + 0.28), 15.7, 0.3, j); block(STONE, g, c + j * (a - 0.02) - 0.16, c + j * (a - 0.02) + 0.16, 15.1, 16.25, d, 0.2); const o = g.at(c + j * 2.2, 0, -T / 2); k.square(STONE, o[0], -o[2], [[0.17, 16.4], [0.14, 16.75], [0.2, 16.85], [0.12, 17], [0.03, 18.1], [0.02, 18.15]]); p.ball(DARK, [o[0], 18.2, o[2]], 0.08, 6); }
    p.slabs(STONE, g, c - a - 0.1, c + a + 0.1, [[16.1, 16.25, 0.12], [16.25, 16.42, 0.24]], -T, 0);
    // The upper stage and its small pediment.
    const up = [[-1.75, 16.42], [1.75, 16.42], [1.55, 16.9], [1.05, 17.2], [0.95, 17.75], [0.62, 18], [0.62, 19.2], [-0.62, 19.2], [-0.62, 18], [-0.95, 17.75], [-1.05, 17.2], [-1.55, 16.9]].map(([o, y]) => [c + o, y]); flat(BRICK, g, up, d); flat(BRICK, { at: (x, y, o) => g.at(2 * c - x, y, -o) }, up, T); up.forEach((q, i) => { const n = up[(i + 1) % up.length]; if (i) s.quad(STONE, g.at(...q, d), g.at(...q, -T), g.at(...n, -T), g.at(...n, d)); });
    for (const j of [-1, 1]) { scroll(c + j * 1.5, 16.78, 0.3, j); scroll(c + j * 1, 17.5, 0.28, j); block(STONE, g, c + j * 0.5 - 0.1, c + j * 0.5 + 0.1, 18, 19.2, d, 0.14); } scroll(c, 17.35, 0.34, 1); p.ball(STONE, g.at(c, 17.4, 0.12), 0.2, 8, 0.25); block(STONE, g, c - 0.12, c + 0.12, 18.35, 18.9, d, 0.12);
    p.slabs(STONE, g, c - 0.7, c + 0.7, [[19.2, 19.35, 0.12], [19.35, 19.45, 0.2]], -T, 0); flat(STONE, g, [[c - 0.85, 19.45], [c + 0.85, 19.45], [c, 20.05]], 0.12); flat(STONE, { at: (x, y, o) => g.at(2 * c - x, y, -o) }, [[c - 0.85, 19.45], [c + 0.85, 19.45], [c, 20.05]], T); s.quad(DARK, g.at(c + 0.9, 19.45, 0.2), g.at(c + 0.9, 19.45, -T), g.at(c, 20.1, -T), g.at(c, 20.1, 0.2)); s.quad(DARK, g.at(c, 20.1, 0.2), g.at(c, 20.1, -T), g.at(c - 0.9, 19.45, -T), g.at(c - 0.9, 19.45, 0.2));
    const o = g.at(c, 0, -T / 2); k.square(STONE, o[0], -o[2], [[0.22, 19.9], [0.18, 20.25]]); await p.figure(FIGURE, IRON, [o[0], -o[2]], 20.2, 1.6, { bare: true, left: [[-0.36, 1.2, 0], [-0.24, 1, 0.16]], right: statue ? [[0.4, 1.35, 0.05], [0.42, 1.68, 0.12]] : [[0.36, 1.2, 0.02], [0.3, 0.95, 0.12]], more: [p.blob([0, 1.85, 0], [0.15, 0.05, 0.15]), p.lump([0, 1.18, 0], [0.17, 0.24, 0.12], 0.05)] }, (Math.atan2(g.at(0, 0, 1)[0] - g.at(0, 0, 0)[0], g.at(0, 0, 1)[2] - g.at(0, 0, 0)[2]) * 180) / PI);
  };
  await gable(west, X(GV), 3, false, true); await gable(east, Y(GV), 3, false, false);
  // At the two ends the wall rises with the roof behind the gable.
  for (const g of [south, north]) { const c = g.long / 2; await gable(g, c, 3, false, g === south); for (const j of [-1, 1]) { const l = [[c + j * 3, EAVE - 0.4], [c + j * g.long / 2, EAVE - 0.4], [c + j * g.long / 2, EAVE], [c + j * 3, 14]]; flat(PALE, g, j > 0 ? l : l.reverse(), 0.01); s.bar(STONE, g.at(c + j * (g.long / 2 + 0.05), EAVE + 0.1, -0.1), g.at(c + j * 2.9, 14.15, -0.1), 0.3); const o = g.at(c + j * (g.long / 2 - 0.15), 0, -0.2); k.square(STONE, o[0], -o[2], [[0.17, EAVE - 0.1], [0.14, 13], [0.19, 13.1], [0.1, 13.3], [0.02, 14.4]]); } }
  // Two round chimneys side by side.
  for (const u of [-27, -26.25]) { k.turned(BRICK, u, -4.45, [[0.62, 14], [0.62, 18.7], [0.72, 18.8], [0.72, 19], [0.58, 19.1], [0.58, 20.7], [0.7, 20.9], [0.7, 21.2], [0.4, 21.5]], 10); }
  // The eight-sided stair tower with a copper dome.
  { const [cu, cv, r] = [-23.75, 3.35, 2.45], q = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [cu + r * cos(a), cv + r * sin(a)]; });
    q.forEach((a, i) => { const g = wall(a, q[(i + 1) % 8]), c = g.long / 2, list = (i === 6 ? [4.2, 8.2, 11.4] : i === 7 ? [15.2] : i === 0 ? [15.4] : i === 1 ? [10.2] : []).map((y) => p.ring(c, 0.65, y, y + 0.95)); flat(PALE, g, [[0, 0], [g.long, 0], [g.long, 18.2], [0, 18.2]], 0, list); for (const h of list) hole(STONE, g, h, 0.25, { fill: GLASS, border: STONE, wide: 0.2, foot: true }); });
    k.turned(STONE, cu, cv, [[2.45, 14], [2.62, 14.15], [2.62, 14.4], [2.45, 14.5]], 8); k.turned("metal #3f4d4a", cu, cv, [[2.45, 17.8], [2.75, 18.05], [2.75, 18.45], [2.6, 18.6]], 8); k.turned(COPPER, cu, cv, [[2.7, 18.6], [2.65, 19.3], [2.35, 20.15], [1.7, 20.9], [0.8, 21.35], [0.3, 21.45]], 16); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, l = [[2.72, 18.6], [2.67, 19.3], [2.37, 20.17], [1.72, 20.92], [0.8, 21.38]].map(([o, y]) => P(cu + o * cos(a), y, cv + o * sin(a))); for (let j = 0; j < 4; j++) s.bar(COPPER, l[j], l[j + 1], 0.07); } p.ball(COPPER, P(cu, 21.65, cv), 0.4, 10, 0.25); }
  // The low rounded tower on the north side.
  { const n = 9, r = 1.75, c = [-29.7, V1 - 0.35], q = Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * PI; return [c[0] + r * 1.05 * cos(a), c[1] + r * 0.95 * sin(a)]; }); for (let i = 0; i + 1 < n; i++) { const g = wall(q[i], q[i + 1]); flat(BRICK, g, [[0, 0], [g.long, 0], [g.long, 6.3], [0, 6.3]], 0); block(TRIM, g, 0, g.long, 6.1, 6.3, 0, 0.08); if (i === 4) { block(CREAM, g, 0.02, g.long - 0.02, 4, 5.1, 0, 0.04); flat(SHADE, g, p.ring(g.long / 2, 0.34, 4.15, 4.95), 0.05); } const [a, b] = [q[i], q[i + 1]].map(([x, y]) => P(c[0] + (x - c[0]) * 1.08, 6.3, c[1] + (y - c[1]) * 1.08)); s.tri(DARK, a, b, P(c[0], 7.6, V1)); } }
  void slit; return finish([-28.4, -1.4]);
}

/** The walls between the two, around a narrow courtyard with a wooden gallery. */
export function prisonNeck() {
  const { k, s, p, flat, block, wall, arch, hole, slit, face, P, finish } = kit();
  const U0 = -24.3, U1 = -5.2, S0 = -8.05, S1 = -4.6, S2 = -2.95, RIDGE = 11.4, L = U1 - U0;
  const south = wall([U0, S0], [U1, S0]), cuts = [[1.4, 4.4], [4.1, 4], [6.2, 4.1], [8.3, 4], [10.6, 4.2], [12.8, 4]].map(([x, y]) => slit(south, x, y, 0.26, 0.8)), near = p.ring(17.4, 0.8, 4.1, 5.1); flat(BRICK, south, [[0, 0], [L, 0], [L, 6.3], [0, 6.3]], 0, [...cuts, near]); hole(STONE, south, near, 0.3, { border: STONE, wide: 0.14, foot: true }); block(TRIM, south, 0, L, 6.05, 6.3, 0, 0.12);
  // The tiled roof over the cells and the gallery.
  face(TILE, P(U0, 6.15, S0 - 0.35), P(U1, 6.15, S0 - 0.35), P(U1, RIDGE, -5.05), P(U0, RIDGE, -5.05)); face(TILE, P(U1, 5.6, -1.1), P(U0, 5.6, -1.1), P(U0, RIDGE, -5.05), P(U1, RIDGE, -5.05)); face(TIMBER, P(U0, 5.5, -1.1), P(U1, 5.5, -1.1), P(U1, 9.6, S1), P(U0, 9.6, S1)); s.bar(TILE, P(U0, RIDGE + 0.02, -5.05), P(U1, RIDGE + 0.02, -5.05), 0.22); block(IRON, wall([U1, -1.1], [U0, -1.1]), 0, L, 5.45, 5.6, -0.02, 0.12);
  { const g = wall([-16.6, -2.35], [-17.8, -2.35]); block(TILE, g, 0, 1.2, 7.1, 8.05, -1.2, 0); block(GLASS, g, 0.2, 1, 7.3, 7.85, 0, 0.04); }
  // Toward the courtyard: arches below, and a wooden gallery above.
  const front = wall([U1, S2], [U0, S2]), n = 5, step = L / n, arches = Array.from({ length: n }, (_, i) => arch(step * (i + 0.5), step * 0.72, 0, 2.5, 0.6)), upper = wall([U1, S1], [U0, S1]);
  flat(BRICK, front, [[0, 0], [L, 0], [L, 3], [0, 3]], 0, arches); for (const r of arches) hole(BRICK, front, r, 1.3, { fill: PALE, border: TRIM, wide: 0.25, out: 0.04 }); s.quad(TIMBER, front.at(0, 3, 0), front.at(L, 3, 0), upper.at(L, 3, 0), upper.at(0, 3, 0));
  const windows = [2.2, 5.6, 9.4, 13.1, 16.6].map((x) => p.ring(x, 0.9, 4.2, 5.4)); flat(PALE, upper, [[0, 3], [L, 3], [L, 9.6], [0, 9.6]], 0, windows); for (const r of windows) hole(STONE, upper, r, 0.25, { fill: GLASS, border: STONE, foot: true });
  block(TIMBER, front, 0, L, 2.95, 3.12, -0.1, 0.12); block(TIMBER, front, 0, L, 3.95, 4.06, -0.05, 0.07); for (let x = 0.1; x < L; x += 0.2) block(TIMBER, front, x, x + 0.09, 3.12, 3.95, 0, 0.04); for (let i = 0; i <= n * 2; i++) { const x = min(L - 0.08, max(0.08, (step * i) / 2)); block(TIMBER, front, x - 0.08, x + 0.08, 3.1, 7.4, -0.08, 0.08); s.bar(TIMBER, front.at(x, 4.9, 0), front.at(x, 5.6, 1.6), 0.11); }
  // The north wall, with a narrow tiled roof inside it.
  const [A0, A1, B0, B1] = [-22.6, -8.2, 4.65, 5.3], out = wall([A1, B1], [A0, B1]), inside = wall([A0, B0], [A1, B0]), M = A1 - A0, holes = [[2.2, 4], [4.3, 3.9], [6.1, 4], [9, 3.9], [11.6, 4.1]].map(([x, y]) => arch(x, 0.5, y, y + 1, 1));
  flat(BRICK, out, [[0, 0], [M, 0], [M, 6], [0, 6]], 0, holes); for (const r of holes) hole(DEEP, out, r, 0.4); flat(PALE, out, arch(8.4, 3.6, 0.4, 3.2, 0.5), 0.02); p.trim(TRIM, out, arch(8.4, 3.6, 0.4, 3.2, 0.5), 0.3, 0.05); flat(BRICK, inside, [[0, 0], [M, 0], [M, 6], [0, 6]], 0); s.quad(DARK, P(A0, 6, B0), P(A1, 6, B0), P(A1, 6, B1), P(A0, 6, B1)); for (let x = 0; x < M; x += 0.6) block(TILE, out, x + 0.02, x + 0.58, 5.95, 6.2, -0.72, 0.08);
  face(TILE, P(A0, 2.9, B0 - 1.1), P(A1, 2.9, B0 - 1.1), P(A1, 3.9, B0), P(A0, 3.9, B0)); face(TIMBER, P(A0, 3.85, B0), P(A1, 3.85, B0), P(A1, 2.85, B0 - 1.1), P(A0, 2.85, B0 - 1.1)); for (let x = 0.8; x < M; x += 2.4) s.bar(TIMBER, inside.at(x, 2.1, 0), inside.at(x, 2.9, 1), 0.11);
  // Cobbles in the courtyard.
  s.quad("stone #8b857a", P(U0, 0.04, S2), P(U1, 0.04, S2), P(U1, 0.04, B0), P(U0, 0.04, B0));
  void k; return finish([-14.7, -5.5]);
}
