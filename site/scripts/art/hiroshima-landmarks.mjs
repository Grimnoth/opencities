// Hiroshima's landmarks. Outlines are from OpenStreetMap and PLATEAU, the government's open 3D city model (CC BY 4.0). Meters east (x) and south (z) of each middle, and up.
import { BARK, DARK, PALE, STONE, WHITE, WOOD, balcony, frame, hall, hoop, put, slopes } from "./japan-halls.mjs";
import { masonry, solid } from "./osaka-kit.mjs";
import { box, grow, lift, sides } from "./masonry.mjs";
import { mix, rect, round } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, floor, ceil } = Math;
/** The same value between 0 and 1 for the same numbers, so every run draws the same shape. */
const chance = (...v) => { const n = sin(v.reduce((t, a, i) => t + a * (12.9898 + i * 65.231), 4.137)) * 43758.5453; return n - floor(n); };

// ---- The Atomic Bomb Dome, as the ruin stands today ----

/** The middle lines of the walls still standing, as [height, thickness, corners as (east, north), share of bare brick, how far the top is worn down, space from window to window, width of a window]. Places and heights are OpenStreetMap's. */
const WALLS = [
  [17, 0.75, [[-16.1, 1.35], [-14.5, -6.15]], 0.04, 0.15, 9, 3.9], [17, 0.75, [[-9.2, 2.7], [-16.1, 1.35]], 0.1, 0.5, 7, 1.2], [17, 0.75, [[-14.5, -6.15], [-7.9, -4.6]], 0.42, 0.9, 7, 1.5],
  [13.5, 0.6, [[-12.5, 2.45], [-13.1, 4.2], [-13.55, 6.15]], 0.2, 0.4, 2.4, 1.1],
  [8.5, 0.5, [[-13.55, 6.15], [-13.8, 9.2], [-13.7, 11.15], [-15.2, 11.4], [-16.3, 12.25], [-17.05, 13.35], [-17.55, 14.6], [-17.8, 15.85], [-17.85, 17.3], [-17.6, 18.45]], 0.16, 0.2, 2.6, 1.6],
  [13.5, 0.55, [[-17.6, 18.45], [-17.1, 19.6], [-15.95, 20.8], [-14.65, 21.4]], 0.22, 0.7, 1.5, 0.85],
  [8.5, 0.5, [[-14.65, 21.4], [-7.25, 22.15]], 0.3, 0.3, 3, 1.7], [8.5, 0.5, [[-13.6, 11.2], [-10.1, 11.65]], 0.5, 0.5, 3, 1.5],
  [13.5, 0.5, [[-10.1, 11.65], [-5.7, 12.15], [-4.1, 12.35]], 0.68, 1.6, 3, 1.6], [13.5, 0.55, [[-5.65, 12], [-4.75, 4.4]], 0.72, 1.4, 3.4, 1.8],
  [13.5, 0.55, [[-2.8, -4.3], [-0.95, -12.1]], 0.72, 1.6, 3.4, 1.8], [8.5, 0.5, [[-0.95, -12.1], [6.05, -10.2]], 0.62, 1.4, 3, 1.5],
  [4, 0.5, [[-7.25, 22.15], [-1.4, 22.75], [10.2, 23.9], [11.3, 14.35], [13.9, -1.7], [17.9, -17.1], [-5.85, -23.85], [-7.4, -23.9], [-8.5, -23.45], [-9.45, -22.5], [-10.1, -21.5], [-10.85, -20.1], [-11.1, -18.55], [-11, -17.05], [-10.55, -15.9], [-9.75, -14.9], [-8.4, -14.15], [-9.55, -12.6], [-10.2, -11.2], [-10.75, -8.4], [-10.6, -5.6]], 0.24, 0.25, 3, 1.5],
  [4, 0.45, [[-1.2, 22.6], [-0.1, 13.05], [1.35, 13.15], [1.85, 9.1]], 0.5, 1.2, 3, 1.4], [4, 0.45, [[1.8, 12], [5.95, 12.35], [5.95, 13.75], [11.3, 14.35]], 0.5, 1.2, 3, 1.4],
];
export function dome() {
  const s = solid(), PLASTER = ["stone #a0978b", "stone #958c80"], BRICK = "brick #8f6a5c", STEEL = "metal #94706c";
  /** Slow, smooth change along a wall and up it, from 0 to 1. */
  const drift = (x, y) => { const [i, j] = [floor(x), floor(y)], ease = (v) => v * v * (3 - 2 * v), [f, g] = [ease(x - i), ease(y - j)]; return mix(mix(chance(i, j), chance(i + 1, j), f), mix(chance(i, j + 1), chance(i + 1, j + 1), f), g); };
  // One upright strip of wall between two spots, from y0 up to y1 at its start and y2 at its end, in pieces of plaster and bare brick.
  const strip = (a, b, thick, y0, y1, bare, y2 = y1) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / long) * thick * 0.5, (-(b[0] - a[0]) / long) * thick * 0.5], ring = (y) => [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]].map(([e, u]) => [e, y, -u]), parts = max(1, Math.round((y1 - y0) / 0.8));
    // Neighbors of one color become one piece.
    const kind = (i) => { const y = mix(y0, y1, (i + 0.5) / parts), v = drift((a[0] - a[1] * 0.8) * 0.45, y * 0.45 + 9); return v < bare ? BRICK : PLASTER[v < 0.62 ? 0 : 1]; };
    for (let i = 0, j; i < parts; i = j) { for (j = i + 1; j < parts && kind(j) === kind(i); j++); const last = j === parts, top = ring(mix(y0, y1, j / parts)); if (last) for (const k of [1, 2]) top[k][1] = y2; s.skin(kind(i), [ring(mix(y0, y1, i / parts)), top], { base: i === 0 && y0 > 0, cap: last }); }
  };
  // The empty windows of each floor, as [foot, head].
  const FLOORS = [[1.1, 3.3], [5.3, 7.7], [9.6, 11.9], [13.6, 15.4]];
  for (const [top, thick, line, bare, wear, pitch, open0] of WALLS) for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), bays = max(1, Math.round(long / pitch)), room = long / bays, wide = room > open0 + 0.7 ? open0 : 0, at = (d) => [mix(a[0], b[0], d / long), mix(a[1], b[1], d / long)];
    for (let j = 0; j < bays; j++) {
      const from = j * room, pier = (room - wide) / 2, cuts = wide ? [0, pier / 2, pier, pier + wide, pier * 1.5 + wide, room] : [0, room / 2, room];
      for (let c = 0; c + 1 < cuts.length; c++) {
        const p = at(from + cuts[c]), q = at(from + cuts[c + 1]), edge = (v) => top - (drift((v[0] + v[1] * 1.3) * 0.7, top) ** 1.5 + chance(...v) * 0.08) * wear, [left, right] = [edge(p), edge(q)], high = min(left, right), open = wide && c === 2 ? FLOORS.filter(([, h]) => h + 0.35 < high) : [];
        let y = -2; for (const [f, h] of open) { strip(p, q, thick, y, f, bare); y = h; } strip(p, q, thick, y, left, bare + 0.05, right);
        // Pale sills and heads that stand out a little.
        for (const [f, h] of open) for (const e of [f - 0.09, h + 0.12]) { const o = (v) => [v[0], e, -v[1]]; s.bar(PLASTER[0], o(p), o(q), thick + 0.16, 0.2); }
        // Thin posts that still divide the wider windows.
        const posts = wide > 3 ? 3 : wide > 1.45 ? 1 : 0; for (const [f, h] of open) for (let m = 1; m <= posts; m++) { const c = [0, 1].map((k) => mix(p[k], q[k], m / (posts + 1))); s.bar(PLASTER[1], [c[0], f, -c[1]], [c[0], h, -c[1]], 0.16, 0.3); }
      }
    }
  }
  // The front block's stone ledge over the ground floor, and its cornice.
  for (const [y, w, h] of [[4.5, 0.75, 0.5], [16.75, 0.4, 0.3]]) { const c = [[-9.9, 2.6], [-16.1, 1.35], [-14.5, -6.15], [-10.4, -5.2]]; for (let i = 0; i < 3; i++) s.bar(PLASTER[1], [c[i][0], y, -c[i][1]], [c[i + 1][0], y, -c[i + 1][1]], 0.75 + w, h); }
  // The oval stair tower. Its middle, half its length and its width are measured on the map's outline.
  const M = [-5.03, -0.15], turn = -0.08, spot = (r, t) => { const [x, y] = [(4.95 + r) * cos(t), (4.1 + r) * sin(t)]; return [M[0] + x * cos(turn) - y * sin(turn), M[1] + x * sin(turn) + y * cos(turn)]; }, N = 16;
  const bareTower = 0.22, HOLES = [[1, 3.6], [5.4, 7.7], [9.6, 11.9], [13.5, 15.3], [16.7, 18.5]];
  for (let i = 0; i < N; i++) for (const [u, v, mid] of [[0, 0.24, 0], [0.24, 0.76, 1], [0.76, 1, 0]]) {
    const p = spot(0, ((i + u) / N) * 2 * PI), q = spot(0, ((i + v) / N) * 2 * PI); let y = -2;
    if (mid) for (const [f, h] of HOLES) { if (h < 16 && i % 2) continue; strip(p, q, 0.95, y, f, f > 16 ? 0 : bareTower); y = h; }
    strip(p, q, 0.95, y, 19.5 - chance(i, u) * 0.1, 0.05);
  }
  // Two ledges around the tower, and the bare steel frame of the dome.
  for (const [y, r, h] of [[16.1, 0.55, 0.3], [19.1, 0.6, 0.4]]) { const ring = (o, e) => Array.from({ length: 32 }, (_, i) => { const [x, n] = spot(o, (i / 32) * 2 * PI); return [x, e, -n]; }); s.skin(PLASTER[0], [ring(0.45, y - 0.15), ring(r + 0.1, y), ring(r + 0.1, y + h), ring(0.45, y + h + 0.1)], { cap: false }); }
  const ribs = 20, rise = 5.35, at = (i, a) => { const k = cos(a), [x, n] = [4.95 * k * cos((i / ribs) * 2 * PI), 4.1 * k * sin((i / ribs) * 2 * PI)]; return [M[0] + x * cos(turn) - n * sin(turn), 19.5 + rise * sin(a), -(M[1] + x * sin(turn) + n * cos(turn))]; }, levels = [0, 0.2, 0.42, 0.65, 0.88, 1.12, 1.36];
  for (let i = 0; i < ribs; i++) for (let j = 0; j < levels.length; j++) { if (j) s.bar(STEEL, at(i, levels[j - 1]), at(i, levels[j]), i % 5 ? 0.13 : 0.2, i % 5 ? 0.16 : 0.24); s.bar(STEEL, at(i, levels[j]), at(i + 1, levels[j]), j ? 0.12 : 0.22); }
  for (let i = 0; i < ribs; i += 5) s.bar(STEEL, at(i, 1.36), [M[0], 24.9, -M[1]], 0.14);
  s.skin(STEEL, [round(0.35, 24.75, 10, M[0], -M[1]), round(0.35, 25, 10, M[0], -M[1])], { base: true });
  return s;
}

// ---- Hiroshima Castle's main keep ----

const CLAY = "tile #5a5e60", EDGE = "tile #3f4345", PLASTER = "paint #e9e6dc", BOARD = "paint #49382d", LOW = "paint #352c27", LATH = "paint #2b221c", TIMBER = "paint #6a5140";
/** A side of the keep: u to the right of its middle, seen from outside, and d out from the keep's middle. */
const side = (k) => { const c = Math.round(cos((k * PI) / 2)), n = Math.round(sin((k * PI) / 2)); return (u, y, d) => [u * c + d * n, y, d * c - u * n]; };
const [SOUTH, EAST, NORTH, WEST] = [0, 1, 2, 3].map(side);
function block(s, m, at, u0, u1, y0, y1, d0, d1) {
  s.quad(m, at(u0, y0, d1), at(u1, y0, d1), at(u1, y1, d1), at(u0, y1, d1)); s.quad(m, at(u1, y0, d1), at(u1, y0, d0), at(u1, y1, d0), at(u1, y1, d1)); s.quad(m, at(u0, y0, d0), at(u0, y0, d1), at(u0, y1, d1), at(u0, y1, d0));
  s.quad(m, at(u0, y1, d1), at(u1, y1, d1), at(u1, y1, d0), at(u0, y1, d0)); s.quad(m, at(u0, y0, d0), at(u1, y0, d0), at(u1, y0, d1), at(u0, y0, d1));
}
/** A gable that stands on a roof, `half` as wide at its foot y0 as from its middle to its edge, with its ridge at y1. It reaches from `front` back to `back`. */
function gable(s, at, u, half, y0, y1, front, back, windows = 0, skin = PLASTER) {
  const n = 5, line = Array.from({ length: n + 1 }, (_, i) => [half * (1 - i / n), mix(y0, y1, (i / n) ** 1.18)]), face = front - 0.55, thick = 0.3, pt = (e, i, d, down = 0) => at(u + e * line[i][0], line[i][1] - down, d);
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
    const q = (m, a, b, c, d) => (e > 0 ? s.quad(m, a, b, c, d) : s.quad(m, d, c, b, a));
    q(CLAY, pt(e, i, front), pt(e, i, back), pt(e, i + 1, back), pt(e, i + 1, front)); q(PLASTER, pt(e, i + 1, front, thick), pt(e, i + 1, face, thick), pt(e, i, face, thick), pt(e, i, front, thick));
    q(EDGE, pt(e, i, front, thick * 0.6), pt(e, i, front), pt(e, i + 1, front), pt(e, i + 1, front, thick * 0.6)); const w = 0.25 + half * 0.05; q(PLASTER, pt(e, i, front - 0.05, thick * 0.5 + w), pt(e, i, front - 0.05, thick * 0.5), pt(e, i + 1, front - 0.05, thick * 0.5), pt(e, i + 1, front - 0.05, thick * 0.5 + w));
    s.bar(EDGE, pt(e, i, front - 0.3, -0.08), pt(e, i + 1, front - 0.3, -0.08), 0.28, 0.22);
  }
  for (let i = 0; i < n; i++) s.quad(skin, pt(-1, i, face, 0.1), pt(1, i, face, 0.1), pt(1, i + 1, face, 0.1), pt(-1, i + 1, face, 0.1));
  const h = (y1 - y0) * 0.27, foot = y0 + 0.35; if (half > 3) block(s, BOARD, at, u - half * 0.62, u + half * 0.62, y0, foot, face - 0.1, face + 0.06);
  for (let i = 0; i < windows; i++) { const c = u + (i - (windows - 1) / 2) * 1.35; window(s, at, c, foot + 0.12, foot + 0.12 + h, 0.95, face); }
  block(s, BOARD, at, u - half * 0.07, u + half * 0.07, y1 - (y1 - y0) * 0.3, y1 - (y1 - y0) * 0.14, face, front - 0.02);
  s.bar(EDGE, at(u, y1 + 0.15, front + 0.05), at(u, y1 + 0.15, back), 0.4, 0.45); block(s, EDGE, at, u - 0.24, u + 0.24, y1, y1 + 0.7, front - 0.12, front + 0.12);
}
/** A dark window behind upright wooden bars. */
function window(s, at, u, y0, y1, wide, d) { block(s, LATH, at, u - wide / 2, u + wide / 2, y0, y1, d - 0.1, d + 0.04); const n = max(3, Math.round(wide / 0.26)); for (let i = 0; i <= n; i++) { const v = u + (i / n - 0.5) * wide; block(s, TIMBER, at, v - 0.045, v + 0.045, y0, y1, d, d + 0.1); } }
/** Rounded tiles that run down a roof, as low ribs. */
function ribs(s, [w, d], [iw, id], y0, y1, sag, lifted, pitch = 0.62) {
  for (const [at, long, short, out, inner] of [[SOUTH, w, iw, d / 2, id / 2], [NORTH, w, iw, d / 2, id / 2], [EAST, d, id, w / 2, iw / 2], [WEST, d, id, w / 2, iw / 2]]) for (let n = Math.round(long / pitch), i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * long * 0.99, reach = min(1, (long / 2 - abs(u)) / max(0.01, (long - short) / 2)); if (reach < 0.2) continue;
    const p = (t) => at(u, mix(y0, y1, t ** sag) + lifted * (abs(u) / (long / 2)) ** 4 * (1 - t) ** 2 + 0.04, mix(out, inner, t)); for (let j = 0; j < 2; j++) s.bar(CLAY, p((reach * j) / 2), p((reach * (j + 1)) / 2), 0.17, 0.14);
  }
}
/** `top` is how high the top of the stone base stands above the map's ground. The base is 12.4 m and the keep 26.6 m tall, as the city says. */
export function castle(top) {
  const s = solid(), k = solid(), sag = 1.15;
  k.skin("ashlar #857d70", [[-12.4, 7.4], [-9.6, 5.2], [-6.4, 3.1], [-3.2, 1.4], [0, 0]].map(([y, o]) => rect(0, 0, 24.3 + o, 18.4 + o, y)));
  /** Walls with boards below and white plaster above. */
  const walls = (w, d, y0, board, y1, seams = 0, wood = BOARD) => { k.box(PLASTER, 0, 0, w, d, y0, y1); k.box(wood, 0, 0, w + 0.12, d + 0.12, y0, board); hoop(k, LATH, w + 0.14, d + 0.14, board, 0.12, 0.14); if (seams) for (const [at, l, o] of [[SOUTH, w, d], [NORTH, w, d], [EAST, d, w], [WEST, d, w]]) for (let i = 0, n = Math.round(l / seams); i <= n; i++) block(k, LATH, at, (i / n - 0.5) * l - 0.04, (i / n - 0.5) * l + 0.04, y0, board, o / 2, o / 2 + 0.11); };
  const roof = (edge, to, y0, y1, body, lifted = 0.4) => { slopes(k, edge, to, y0, y1, { top: CLAY, under: PLASTER, body, lift: lifted, sag, thick: 0.28, steps: 4, side: 10, deep: 0.3, hips: 0.34 }); ribs(k, edge, to, y0, y1, sag, lifted); };
  const row = (at, list, y0, y1, d, wide = 1.05) => { for (const u of list) window(k, at, u, y0, y1, wide, d + 0.05); };
  // First and second floors, equally large. The first has upright boards.
  walls(23.6, 17.7, 0, 1.75, 3, 0.95, LOW); roof([26.96, 21.06], [23.6, 17.7], 2.4, 3.45, [23.6, 17.7]);
  for (const at of [SOUTH, NORTH]) row(at, [-9.8, -6.6, -3.3, 3.3, 6.6, 9.8], 0.55, 1.75, 8.85); for (const at of [EAST, WEST]) row(at, [-6.6, -3.3, 0, 3.3, 6.6], 0.55, 1.75, 11.8);
  walls(23.6, 17.7, 3.3, 4.85, 6.3, 1.97); for (const at of [SOUTH, NORTH]) row(at, [-9.8, -5.9, -2, 2, 5.9, 9.8], 4.05, 5.25, 8.85); for (const at of [EAST, WEST]) row(at, [-5.9, -2, 2, 5.9], 4.05, 5.25, 11.8);
  // The great roof over them, with a wide gable at each end and twin gables along the sides.
  roof([26.86, 20.96], [22.6, 15.6], 5.8, 7.7, [23.6, 17.7], 0.5); k.skin(CLAY, [rect(0, 0, 22.6, 15.6, 7.7), rect(0, 0, 15.6, 14.9, 8.05)], { cap: false });
  for (const at of [EAST, WEST]) gable(k, at, 0, 8, 7.45, 10.75, 11.9, 7.7, 4); for (const at of [SOUTH, NORTH]) for (const u of [-3.9, 3.9]) gable(k, at, u, 3.7, 6.35, 9.1, 9.75, 7.4, 2);
  walls(15.6, 14.9, 7.6, 9.75, 11.5, 1.95); for (const at of [SOUTH, NORTH]) row(at, [-6.3, 0, 6.3], 8.7, 10, 7.45); for (const at of [EAST, WEST]) row(at, [-6.2, 6.2], 8.7, 10, 7.8);
  roof([18.2, 17.5], [11.6, 11.3], 11, 13.3, [15.6, 14.9]); for (const at of [SOUTH, NORTH]) gable(k, at, 0, 4.5, 11.5, 15.2, 8.2, 5.6, 3); for (const at of [EAST, WEST]) gable(k, at, 0, 3.4, 11.5, 14.4, 8.5, 5.7, 2);
  walls(11.6, 11.3, 12.8, 15.1, 16.7, 1.9); for (const at of [SOUTH, NORTH]) row(at, [-4.6, 4.6], 13.95, 15.3, 5.65, 1.3); for (const at of [EAST, WEST]) row(at, [-4.2, 4.2], 13.95, 15.3, 5.8, 1.3);
  roof([14.06, 13.76], [7.6, 7.3], 16.3, 18.6, [11.6, 11.3]);
  // The top floor: bare timber, white panels and a railed balcony.
  k.box(TIMBER, 0, 0, 7.7, 7.4, 18.3, 19.2); balcony(k, TIMBER, 9, 8.7, 19.4, { tall: 0.78, gap: 1, thick: 0.1 }); for (const [at, l, d] of [[SOUTH, 7.4, 3.7], [NORTH, 7.4, 3.7], [EAST, 7.2, 3.85], [WEST, 7.2, 3.85]]) for (let i = 0; i <= 6; i++) block(k, TIMBER, at, (i / 6 - 0.5) * l - 0.09, (i / 6 - 0.5) * l + 0.09, 18.95, 19.2, d, d + 0.55);
  frame(k, 7, 6.7, 19.4, 21.9, 3, 3, { post: TIMBER, wall: PLASTER, thick: 0.24, rail: 0.28 });
  for (const [at, d] of [[SOUTH, 3.3], [NORTH, 3.3], [EAST, 3.45], [WEST, 3.45]]) { block(k, LATH, at, -0.95, 0.95, 19.5, 21.3, d, d + 0.06); for (const e of [-1, 1]) { const p = [[-0.4, 0], [0.4, 0], [0.36, 0.75], [0.2, 1], [0, 1.18], [-0.2, 1], [-0.36, 0.75]].map(([u, y]) => at(e * 2.3 + u, 20.05 + y, d + 0.1)); for (let i = 1; i < 6; i++) k.tri(LATH, p[0], p[i], p[i + 1]); p.forEach((q, i) => k.bar(TIMBER, q, p[(i + 1) % 7], 0.09)); } }
  hall(k, 9.1, 8.8, 21.75, 26.35, { gable: 0.72, deepGable: 0.66, share: 0.3, top: CLAY, ridge: EDGE, face: PLASTER, under: TIMBER, body: [7, 6.7], lift: 0.4, thick: 0.26, deep: 0.3, ridgeWide: 0.42 }); ribs(k, [9.1, 8.8], [6.55, 5.81], 21.75, 23.13, 1.35, 0.4);
  // A tiled fish on each end of the ridge, tail up.
  for (const e of [-1, 1]) k.skin(EDGE, [[0, 0.24, 26.6], [0.06, 0.26, 26.95], [-0.05, 0.17, 27.3], [-0.2, 0.09, 27.6], [-0.12, 0.13, 27.85]].map(([o, r, y]) => round(r, y, 8, e * (3.2 + o), 0)));
  // The wooden entrance in the south, lower than the top of the base: a wide ground floor under two side roofs, and an upper room with a gable.
  k.skin("ashlar #857d70", [rect(0.2, 12.6, 15.5, 9.5, -12.4), rect(0.2, 11.8, 12.6, 6.6, -3.1)]);
  k.box(LOW, 0.2, 11.7, 11.4, 5.4, -3.1, -0.95); block(k, "paint #1d1916", SOUTH, -1.3, 0.7, -3.05, -1, 14.38, 14.46); for (const u of [-3.6, 4]) window(k, SOUTH, u, -2.4, -1.35, 1.2, 14.4);
  { const f = 14.4, p = (u, y, d) => SOUTH(u + 0.2, y, d); k.quad(PLASTER, p(-5.7, -0.95, f), p(5.7, -0.95, f), p(2.9, 0.65, f), p(-2.9, 0.65, f)); block(k, PLASTER, SOUTH, -2.7, 3.1, -0.95, 0.1, 9, f + 0.02); block(k, BOARD, SOUTH, -2.7, 3.1, 0.1, 2.1, 9, f + 0.25); window(k, SOUTH, 0.2, 0.75, 1.75, 2.4, f + 0.27); for (let i = 0; i < 5; i++) block(k, LATH, SOUTH, -2.5 + i * 1.3, -2.3 + i * 1.3, -0.15, 0.08, f, f + 0.4);
    for (const e of [-1, 1]) { const a = [e * 6.5, -1.15], b = [e * 2.8, 1], q = (m, ...c) => k.quad(m, ...(e > 0 ? c : c.toReversed())); q(CLAY, p(...a, 14.9), p(...a, 9), p(...b, 9), p(...b, 14.9)); q(PLASTER, p(b[0], b[1] - 0.2, 14.9), p(b[0], b[1] - 0.2, 9), p(a[0], a[1] - 0.2, 9), p(a[0], a[1] - 0.2, 14.9)); q(EDGE, p(a[0], a[1] - 0.2, 14.9), p(...a, 14.9), p(...b, 14.9), p(b[0], b[1] - 0.2, 14.9)); q(EDGE, p(a[0], a[1] - 0.2, 9), p(...a, 9), p(...a, 14.9), p(a[0], a[1] - 0.2, 14.9)); }
    gable(k, SOUTH, 0.2, 3.75, 1.65, 4.2, 15.2, 8.9, 0, BOARD); k.quad(CLAY, p(-1.9, -0.95, 15.5), p(1, -0.95, 15.5), p(0.8, -0.5, 14.4), p(-1.7, -0.5, 14.4)); }
  return put(s, k, { y: top }).turn(-16.7);
}

// ---- Two plain museum buildings and a plain church, whose designers died less than 70 years ago ----

const CONCRETE = "concrete #b9b6ae", GLASS = "glass #55646a";
/** A plain front: strips of windows behind evenly spaced upright bars. */
function strips(k, f, rows, pitch) { const L = f.long / 2; for (const [y0, y1] of rows) { k.pane(GLASS, f, -L + 0.8, L - 0.8, y0, y1, 0.04); const n = Math.round((f.long - 1.6) / pitch); for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (f.long - 1.6); k.block(CONCRETE, f, u - 0.12, u + 0.12, y0, y1, 0, 0.16); } } }
export function museum() {
  const k = masonry(), { s } = k, plan = box(-41.6, 41.6, -8.85, 8.85), [under, top] = [6.2, 13.1];
  k.lid(CONCRETE, plan, under, true); k.lid("concrete #a7a49c", plan, top - 0.5); s.skin(CONCRETE, [lift(plan, under), lift(plan, top)], { cap: false }); s.skin(CONCRETE, [lift(grow(plan, -0.35), top), lift(grow(plan, -0.35), top - 0.5)], { cap: false }); { const a = lift(plan, top), b = lift(grow(plan, -0.35), top); a.forEach((p, i) => s.quad(CONCRETE, p, a[(i + 1) % 4], b[(i + 1) % 4], b[i])); }
  for (const f of sides(plan)) if (f.long > 20) strips(k, f, [[7.2, 12.3]], 1.9);
  for (let i = 0; i < 11; i++) for (const e of [-1, 1]) s.box(CONCRETE, (i - 5) * 7.6, e * 4.6, 1, 1.3, -1, under + 0.1);
  s.box(CONCRETE, 0, 0, 11.5, 6.5, -1, under + 0.1); s.box(CONCRETE, 0, -9.7, 12.1, 1.9, under, 11.5);
  // The two raised corridors to its neighbors, on plain posts.
  for (const [x0, x1] of [[-70.4, -41.4], [41.4, 71.4]]) { const c = [(x0 + x1) / 2, x1 - x0]; s.box(CONCRETE, c[0], -0.2, c[1], 3.5, 6.2, 10.1); for (const e of [-1, 1]) s.box(GLASS, c[0], -0.2 + e * 1.74, c[1] - 1, 0.1, 7.2, 9.3); for (const u of [0.25, 0.75]) s.box(CONCRETE, mix(x0, x1, u), -0.2, 0.7, 1.6, -1, 6.3); }
  return s.turn(-17.6);
}
export function museumEast() {
  const k = masonry(), { s } = k, plan = box(-24, 24, -25, 25), top = 11.4;
  s.skin(CONCRETE, [lift(plan, 4), lift(plan, top + 0.6)], { cap: false }); k.lid(CONCRETE, plan, 4, true); k.lid("concrete #a7a49c", plan, top); s.skin(CONCRETE, [lift(grow(plan, -0.35), top + 0.6), lift(grow(plan, -0.35), top)], { cap: false }); { const a = lift(plan, top + 0.6), b = lift(grow(plan, -0.35), top + 0.6); a.forEach((p, i) => s.quad(CONCRETE, p, a[(i + 1) % 4], b[(i + 1) % 4], b[i])); }
  const inner = grow(plan, -3); s.skin(CONCRETE, [lift(inner, -1), lift(inner, 4.1)], { cap: false });
  for (const f of sides(inner)) strips(k, f, [[0.4, 3.4]], 3); for (const f of sides(plan)) { strips(k, f, [[5.3, 7.2], [8.7, 10.4]], 3); const n = 8; for (let i = 0; i < n; i++) k.block(CONCRETE, f, (i / n - 0.5) * (f.long - 0.9) - 0.45, (i / n - 0.5) * (f.long - 0.9) + 0.45, -1, 4.1, -0.9, 0); }
  return s.turn(-17.6);
}
export function cathedral() {
  const k = masonry(), { s } = k, WALL = "brick #8d8880", COPPER = "copper #7f9a8a";
  const mass = (x0, x1, y0, y1, top, m = WALL) => { const p = box(x0, x1, y0, y1); s.skin(m, [lift(p, -1), lift(p, top)], { cap: false }); k.lid(CONCRETE, p, top); return p; };
  /** Plain bays: concrete posts and beams, with one plain window in each. */
  const bays = (p, y0, y1, pitch, skip = () => false, wins = 1) => { for (const f of sides(p)) { if (skip(f)) continue; const n = max(1, Math.round(f.long / pitch)); for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (f.long - 0.5); k.block(CONCRETE, f, u - 0.25, u + 0.25, -1, y1, 0, 0.12); if (i < n && wins) { const c = ((i + 0.5) / n - 0.5) * f.long; k.pane(GLASS, f, c - 0.55, c + 0.55, mix(y0, y1, 0.3), mix(y0, y1, 0.8), 0.05); } } k.block(CONCRETE, f, -f.long / 2, f.long / 2, y1 - 0.5, y1, 0, 0.14); } };
  // The aisles, then the high nave with its low copper roof.
  bays(mass(-20.5, 29.8, -10.4, 10.4, 8.5), 1, 8.5, 5); const nave = mass(-28.2, 15, -7.3, 7.3, 22.5); bays(nave, 9.5, 22.5, 5, (f) => abs(f.out[0]) > 0.9); bays(nave, 0, 22.5, 2.9, (f) => f.out[0] > -0.9, 0);
  { const [a, b, c, d] = lift(grow(nave, 0.5), 22.5), p = [-28.7, 25.6, 0], q = [15.5, 25.6, 0]; s.quad(COPPER, a, b, q, p); s.quad(COPPER, c, d, p, q); s.tri(WALL, b, c, q); s.tri(WALL, d, a, p); s.quad(CONCRETE, d, c, b, a); }
  { const f = sides(nave).find((g) => g.out[0] < -0.9); for (let i = -2; i <= 2; i++) k.pane("paint #3a3734", f, i * 2.82 - 1.05, i * 2.82 + 1.05, 0, 4.4, 0.05); }
  // The round end over the altar, with four plain lobes.
  { const n = 48, ring = (r, y) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, q = r * (0.86 + 0.14 * abs(cos(2 * t))); return [21.6 + q * cos(t), y, -q * sin(t)]; }); s.skin(WALL, [ring(7.4, 8), ring(7.4, 21)], { cap: false }); s.skin(CONCRETE, [ring(7.4, 21), ring(7.8, 21), ring(7.8, 21.7)], { cap: false }); s.skin(COPPER, Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * (PI / 2); return ring(max(0.05, 7.8 * cos(t)), 21.7 + 5.1 * sin(t)); })); }
  // The bell tower in the northwest, and two small round chapels beside the wing north of it.
  mass(-20.5, -15.5, 10.4, 22.8, 6.8); const tower = mass(-21.2, -15.2, 7.3, 13.3, 45); bays(tower, 0, 45, 3, () => false, 0); for (const f of sides(tower)) { for (let y = 5; y < 38; y += 5.5) k.block(CONCRETE, f, -3, 3, y, y + 0.45, 0, 0.12); k.pane("paint #4a4a46", f, -1.7, 1.7, 38.7, 42.8, 0.06); }
  for (const [x, y] of [[-22.7, 18.6], [-14.4, 18.7], [-15.8, -13.3]]) { const r = 2.9; k.turned(WALL, x, y, [[r, -1], [r, 5.2], [r + 0.2, 5.3], [r + 0.2, 5.6]], 24); k.turned(COPPER, x, y, Array.from({ length: 6 }, (_, i) => { const t = (i / 5) * (PI / 2); return [r * cos(t), 5.6 + 1.3 * sin(t)]; }), 24); }
  mass(-20.5, -11.3, -12.6, -10.3, 6.5); bays(mass(-23.4, -20.5, -10.2, -7.3, 17.5), 0, 17.5, 3, () => false, 0);
  return s.turn(-17.2);
}

// ---- Shukkeien's Seifukan and Fudoin's main hall ----

/** Three low hipped roofs of wood shingles over plastered rooms, with paper doors toward the garden. */
export function seifukan() {
  const s = solid(), SHINGLE = "roof #625c55", PAPER = "paint #e4dfd0", post = "paint #5b4636", SAND = "paint #dcd5c4";
  for (const [x, z, w, d, eave, top] of [[-0.2, -0.35, 11.7, 13.5, 2.75, 4.9], [0.7, 1, 18.6, 8, 2.6, 4.35], [8.55, 7.75, 8.3, 8.1, 2.55, 4.3]]) {
    const r = solid(), [bw, bd] = [w - 1.9, d - 1.9], run = min(w, d) / 2, nx = Math.round(bw / 1.9), nz = Math.round(bd / 1.9);
    r.box(STONE, 0, 0, bw + 0.8, bd + 0.8, -0.6, 0.12); r.box(post, 0, 0, bw + 0.9, bd + 0.9, 0.38, 0.48); frame(r, bw, bd, 0.45, eave - 0.05, nx, nz, { post, wall: SAND, thick: 0.13, rail: 0.76 });
    for (let i = 0; i < nx; i++) for (const e of [-1, 1]) if ((i + 1) % 4) { const u = ((i + 0.5) / nx - 0.5) * bw; r.box(PAPER, u, (e * bd) / 2, bw / nx - 0.22, 0.09, 0.55, eave - 0.75); r.box(post, u, (e * bd) / 2, 0.05, 0.13, 0.55, eave - 0.75); }
    for (let i = 0; i < nz; i++) for (const e of [-1, 1]) if (i % 3 !== 1) { const u = ((i + 0.5) / nz - 0.5) * bd; r.box(PAPER, (e * bw) / 2, u, 0.09, bd / nz - 0.22, 0.55, eave - 0.75); r.box(post, (e * bw) / 2, u, 0.13, 0.05, 0.55, eave - 0.75); }
    // The wing with the entrance has a small gable in its hipped roof.
    if (x > 5) { const g = solid(); hall(g, d, w, eave, top - 0.12, { gable: 0.62, deepGable: 0.62, share: 0.42, top: SHINGLE, ridge: SHINGLE, face: post, under: post, body: [bd, bw], lift: 0.1, thick: 0.14, deep: 0.05, ridgeWide: 0.16 }); put(s, put(r, g, { turn: 90 }), { x, z }); continue; }
    slopes(r, [w, d], [w - run * 2 + 0.12, d - run * 2 + 0.12], eave, top - 0.14, { top: SHINGLE, under: post, body: [bw, bd], lift: 0.12, sag: 1.12, thick: 0.14, steps: 4, deep: 0.05, cap: true });
    const l = [w - run * 2, d - run * 2]; r.box(SHINGLE, 0, 0, l[0] + 0.3, l[1] + 0.3, top - 0.3, top); put(s, r, { x, z });
  }
  return s.turn(-24.3);
}
/** One tall room with a second roof around it. Its front bay, in the south, is an open porch. */
export function fudoin() {
  const s = solid(), SHINGLE = "roof #5f564e", post = "paint #4f3b2f", wall = "paint #5f4a3b", b = [17.4, 16], u = [12.6, 11.2];
  s.skin(STONE, [rect(0, 0, 19.2, 17.8, -3), rect(0, 0, 18.6, 17.2, 0.7)]); for (let i = 0; i < 3; i++) s.box(STONE, 0, 8.7 + i * 0.35, 5, 0.36, -3, 0.5 - i * 0.2);
  // Rooms behind the porch, then the porch's own posts.
  { const r = solid(); frame(r, b[0], 13, 0.7, 4.3, 5, 4, { post, wall, low: "paint #5a4537", thick: 0.36, rail: 0.6 }); for (const x of [-3.5, 0, 3.5]) { r.box("paint #463429", x, 6.52, 2.7, 0.14, 0.9, 3.6); for (const e of [-1, 0, 1]) r.box(post, x + e * 0.9, 6.6, 0.1, 0.1, 0.9, 3.6); } put(s, r, { z: -1.5 }); }
  for (let i = 0; i <= 5; i++) s.box(post, (i / 5 - 0.5) * b[0], b[1] / 2, 0.36, 0.36, 0.7, 4.3); s.bar(post, [-b[0] / 2, 4, b[1] / 2], [b[0] / 2, 4, b[1] / 2], 0.3, 0.4); for (const e of [-1, 1]) s.bar(post, [(e * b[0]) / 2, 4, 5], [(e * b[0]) / 2, 4, b[1] / 2], 0.3, 0.4);
  slopes(s, [21.7, 20.3], [u[0] + 0.2, u[1] + 0.2], 4.4, 6.7, { top: SHINGLE, under: post, body: b, lift: 0.7, sag: 1.2, thick: 0.3, deep: 0.35 });
  frame(s, ...u, 6.3, 8.2, 3, 4, { post, wall, thick: 0.34, rail: 0.3 }); for (let i = 0; i <= 12; i++) for (const e of [-1, 1]) { s.box(post, (i / 12 - 0.5) * u[0], (e * (u[1] + 0.7)) / 2, 0.3, 1, 7.6, 8.05); s.box(post, (e * (u[0] + 0.7)) / 2, (i / 12 - 0.5) * u[1], 1, 0.3, 7.6, 8.05); }
  hall(s, 17.6, 16.2, 8.4, 12.9, { gable: 0.45, deepGable: 0.56, share: 0.4, top: SHINGLE, ridge: "tile #6a6d6d", face: post, under: post, body: u, lift: 1.1, thick: 0.34, deep: 0.8, ridgeWide: 0.42 });
  return s.turn(-1.6);
}
