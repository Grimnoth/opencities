// Osaka Castle's main tower. Its sizes, floor by floor, are read from PLATEAU, the government's open 3D city model (CC BY 4.0), and its colors and ornaments from openly licensed photos.
// Axes of the tower's own: x to the east and z to the south, in meters from its middle.
import { hoop, slopes } from "./japan-halls.mjs";
import { mix, rect } from "./tools.mjs";
import { solid } from "./osaka-kit.mjs";

const { PI, cos, sin, max, min, abs, hypot } = Math;
const COPPER = "copper #6fa78d", RIDGE = "copper #3f5f55", WHITE = "paint #ece9df", SHADE = "paint #d9d5c9", BLACK = "paint #24221f", DARK = "paint #3a3c3b", BAR = "paint #dedacd", STONE = "ashlar #7d766a", GOLD = "gold #dba833", GLASS = "glass #6f8288", STEEL = "metal #a9adad";

/** PLATEAU has the stone base at 13.16 m and the ridge at 53.2 m. The prefecture says 13.3 and 52.7 m, so everything between is moved a little. */
const up = (y) => (y < 13.16 ? (y * 13.3) / 13.16 : 13.3 + ((y - 13.16) * 39.4) / 40.04);
/** The five roofs: how wide and deep each is at its edge, the edge's height, and where it meets the walls above. */
const ROOFS = [
  { edge: [37.8, 42], y: 19.15, to: [28.7, 33.3], top: 21.3, walls: [33.7, 37.9] },
  { edge: [32.8, 37.3], y: 25.47, to: [23, 28.2], top: 27.75, walls: [28.7, 33.3] },
  { edge: [27, 32.2], y: 31.97, to: [17.6, 17.7], top: 34.4, walls: [23, 28.2] },
  { edge: [21.6, 21.7], y: 37.74, to: [14.6, 14.9], top: 39.6, walls: [17.6, 17.7] },
];

/** A side of the tower: `at(u, y, d)` is a point u meters to the right of its middle, seen from outside, and d meters out from the tower's middle. */
const side = (k) => { const c = Math.round(cos((k * PI) / 2)), s = Math.round(sin((k * PI) / 2)); return (u, y, d) => [u * c + d * s, y, d * c - u * s]; };
const SOUTH = side(0), EAST = side(1), NORTH = side(2), WEST = side(3);

/** A block on a side. */
function block(s, m, at, u0, u1, y0, y1, d0, d1) {
  const p = (u, y, d) => at(u, y, d);
  s.quad(m, p(u0, y0, d1), p(u1, y0, d1), p(u1, y1, d1), p(u0, y1, d1));
  s.quad(m, p(u1, y0, d1), p(u1, y0, d0), p(u1, y1, d0), p(u1, y1, d1)); s.quad(m, p(u0, y0, d0), p(u0, y0, d1), p(u0, y1, d1), p(u0, y1, d0));
  s.quad(m, p(u0, y1, d1), p(u1, y1, d1), p(u1, y1, d0), p(u0, y1, d0)); s.quad(m, p(u0, y0, d0), p(u1, y0, d0), p(u1, y0, d1), p(u0, y0, d1));
}
/** A dark window behind white bars. */
function pane(s, at, u, y0, y1, wide, d, bars = 3) {
  block(s, DARK, at, u - wide / 2, u + wide / 2, y0, y1, d - 0.1, d + 0.03);
  for (let i = 1; i <= bars; i++) { const v = u - wide / 2 + (wide * i) / (bars + 1); block(s, BAR, at, v - 0.055, v + 0.055, y0, y1, d, d + 0.11); }
}
const pairs = (s, at, list, y0, y1, d, wide = 0.95) => { for (const u of list) for (const e of [-1, 1]) pane(s, at, u + e * (wide / 2 + 0.17), y0, y1, wide, d); };

/** A golden fish with a tiger's head, tail up. It stands on the end of a ridge and looks along `at`'s way out. */
function shachi(s, at, y, d, tall) {
  const n = 8, line = [[0, 0, 0.24], [-0.02, 0.16, 0.3], [0.1, 0.32, 0.27], [0.2, 0.5, 0.2], [0.16, 0.68, 0.14], [0.02, 0.82, 0.09], [-0.06, 0.9, 0.05]];
  block(s, GOLD, at, -tall * 0.26, tall * 0.26, y - tall * 0.12, y + tall * 0.12, d - tall * 0.3, d + tall * 0.22);
  s.skin(GOLD, line.map(([o, h, r]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return at(cos(a) * r * tall * 0.72, y + tall * (0.1 + h * 0.9), d - o * tall - sin(a) * r * tall); })));
  // The tail's two fins, and one along the back.
  for (const e of [-1, 1]) { const p = [at(0, y + tall * 0.82, d + tall * 0.02), at(e * tall * 0.3, y + tall * 1.12, d + tall * 0.16), at(e * tall * 0.06, y + tall * 1.02, d + tall * 0.02)]; s.tri(GOLD, ...p); s.tri(GOLD, ...p.toReversed()); }
  const f = [at(0, y + tall * 0.3, d - tall * 0.3), at(0, y + tall * 0.62, d - tall * 0.44), at(0, y + tall * 0.8, d - tall * 0.12)]; s.tri(GOLD, ...f); s.tri(GOLD, ...f.toReversed());
}

/** A gable that stands on a roof. `line` lists [meters from its middle, height] of the roof's top, from the foot to the ridge. It reaches from `front` back to `back`, both in meters from the tower's middle. */
function gable(s, at, u, line, front, back, { deep = 0.9, windows = 0, fish = 0, sill } = {}) {
  const n = line.length, w = line[0][0], y0 = line[0][1], y1 = line.at(-1)[1], thick = 0.42, face = front - deep;
  const pt = (e, i, d, down = 0) => at(u + e * line[i][0], line[i][1] - down, d);
  for (const e of [-1, 1]) for (let i = 0; i + 1 < n; i++) {
    const q = (m, a, b, c, d2) => (e > 0 ? s.quad(m, a, b, c, d2) : s.quad(m, d2, c, b, a));
    q(COPPER, pt(e, i, front), pt(e, i, back), pt(e, i + 1, back), pt(e, i + 1, front));
    q(WHITE, pt(e, i + 1, front, thick), pt(e, i + 1, face - 0.1, thick), pt(e, i, face - 0.1, thick), pt(e, i, front, thick));
    // The roof's own edge, a wide white board under it, and a line of tiles on top.
    q(RIDGE, pt(e, i, front, thick * 0.5), pt(e, i, front), pt(e, i + 1, front), pt(e, i + 1, front, thick * 0.5));
    const wide = min(1.25, (y1 - y0) * 0.13);
    q(WHITE, pt(e, i, front - 0.12, thick * 0.4 + wide), pt(e, i, front - 0.12, thick * 0.4), pt(e, i + 1, front - 0.12, thick * 0.4), pt(e, i + 1, front - 0.12, thick * 0.4 + wide));
    s.bar(RIDGE, pt(e, i, front - 0.55, -0.14), pt(e, i + 1, front - 0.55, -0.14), 0.34, 0.3);
  }
  // The face: white, with a lattice on it.
  const foot = sill ?? y0 + 0.25, inside = (v, y) => { for (let i = 0; i + 1 < n; i++) if (y <= line[i + 1][1] - 0.6) { const [a, b] = line[i], [c, d] = line[i + 1]; return abs(v) < a + ((c - a) * (y + 0.6 - b)) / (d - b); } return false; };
  const flat = line.map(([v, y]) => [v, max(foot, y - thick)]);
  for (let i = 0; i + 1 < n; i++) s.quad(SHADE, at(u - flat[i][0], flat[i][1], face), at(u + flat[i][0], flat[i][1], face), at(u + flat[i + 1][0], flat[i + 1][1], face), at(u - flat[i + 1][0], flat[i + 1][1], face));
  const wall = (y) => { let v = 0; while (v < w && inside(v, y)) v += 0.1; return v; }, step = w > 8 ? 0.8 : 0.55, high = y1 - (y1 - y0) * 0.3;
  for (let y = foot + step * 0.7; y < high; y += step) { const v = wall(y) - 0.4; if (v > 0.5) block(s, WHITE, at, u - v, u + v, y - step * 0.2, y + step * 0.2, face - 0.05, face + 0.09); }
  for (let v = -Math.floor(w / step) * step; v < w; v += step) { let y = foot; while (y < high && inside(v, y + 0.4)) y += 0.2; if (y > foot + 0.4) block(s, WHITE, at, u + v - step * 0.2, u + v + step * 0.2, foot, y, face - 0.05, face + 0.12); }
  if (windows) { const t = w > 8 ? 1.15 : 0.62, h = w > 8 ? 1.45 : 0.85, b = foot + (y1 - y0) * 0.13, room = t + 0.45; block(s, WHITE, at, u - (windows * room) / 2 - 0.3, u + (windows * room) / 2 + 0.3, b - 0.25, b + h + 0.25, face, face + 0.16); for (let i = 0; i < windows; i++) pane(s, at, u + (i - (windows - 1) / 2) * room, b, b + h, t, face + 0.15, 2); }
  // A black band under the face, with golden fittings, and golden plates at the corners and the top of the boards.
  const v = wall(foot + 0.1); block(s, BLACK, at, u - v - 0.5, u + v + 0.5, foot - 0.55, foot + 0.12, face - 0.1, face + 0.2);
  for (const c of w > 8 ? [-0.86, -0.3, 0.3, 0.86] : [-0.8, 0, 0.8]) block(s, GOLD, at, u + c * v - w * 0.045, u + c * v + w * 0.045, foot - 0.42, foot + 0.02, face, face + 0.26);
  const plate = (e, a, b, down0, down1) => { const spot = (t, o) => { let i = 0; const x = t * (n - 1); i = min(n - 2, Math.floor(x)); const f = x - i; return at(u + e * mix(line[i][0], line[i + 1][0], f), mix(line[i][1], line[i + 1][1], f) - o, front - 0.06); }, q = [spot(a, down1), spot(a, down0), spot(b, down0), spot(b, down1)]; e > 0 ? s.quad(GOLD, ...q) : s.quad(GOLD, ...q.toReversed()); };
  const wide = min(1.25, (y1 - y0) * 0.13);
  for (const e of [-1, 1]) { plate(e, 0.03, 0.2, 0.25, 0.2 + wide); plate(e, 0.86, 1, 0.25, 0.3 + wide * 1.35); for (const t of [0.34, 0.5, 0.67]) plate(e, t, t + 0.035, 0.3 + wide * 0.25, 0.3 + wide * 0.75); }
  // White carved pendant under the top.
  block(s, WHITE, at, u - w * 0.085, u + w * 0.085, y1 - (y1 - y0) * 0.33, y1 - (y1 - y0) * 0.17, face, front - 0.3);
  s.bar(RIDGE, at(u, y1 + 0.2, front + 0.1), at(u, y1 + 0.2, back), 0.55, 0.6);
  if (fish) shachi(s, (a, y, d) => at(u + a, y, d), y1 + 0.55, front - 0.2, fish); else block(s, GOLD, at, u - 0.3, u + 0.3, y1 + 0.1, y1 + 1.1, front - 0.25, front + 0.15);
}
/** The ends of the rafters under a roof's edge. */
function rafters(s, [w, d], y, pitch = 0.62) {
  for (const [at, long, out] of [[SOUTH, w, d / 2], [NORTH, w, d / 2], [EAST, d, w / 2], [WEST, d, w / 2]]) { const n = Math.round((long - 3) / pitch); for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (long - 3); block(s, WHITE, at, u - 0.13, u + 0.13, y - 0.72, y - 0.46, out - 1.6, out - 0.12); } }
}
/** Rounded tiles that run down a roof, as low ribs. */
function ribs(s, { edge: [w, d], y, to: [iw, id], top }, sag, pitch = 0.72) {
  const f = (t) => mix(y, top, t ** sag) + 0.05;
  for (const [at, long, short, out, inner] of [[SOUTH, w, iw, d / 2, id / 2], [NORTH, w, iw, d / 2, id / 2], [EAST, d, id, w / 2, iw / 2], [WEST, d, id, w / 2, iw / 2]]) {
    const n = Math.round(long / pitch);
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * long, reach = min(1, (long / 2 - abs(u)) / max(0.01, (long - short) / 2));
      if (reach < 0.15) continue;
      const lift = 0.7 * (abs(u) / (long / 2)) ** 4;
      for (let j = 0; j < 3; j++) { const a = (reach * j) / 3, b = (reach * (j + 1)) / 3, p = (t) => at(u, f(t) + lift * (1 - t) ** 2, mix(out, inner, t)); s.bar(COPPER, p(a), p(b), 0.2, 0.16); }
    }
  }
}

export function castle() {
  const s = solid(), sag = 1.18;
  // The stone base, a little steeper toward the top. It goes on below the ground.
  s.skin(STONE, [[-4, 41.4, 46], [0, 39.8, 44.3], [2.6, 38.1, 42.7], [5.6, 36.4, 41], [9, 34.9, 39.5], [13.3, 33.4, 38]].map(([y, w, d]) => rect(0, 0, w, d, y)));
  // The first floor, white, with small openings below and boxes that hang over the corners.
  const y1 = up(12.9), y2 = up(18.4);
  s.box(WHITE, 0, 0, 33.7, 37.9, y1, up(19.8));
  for (const [at, half, d] of [[SOUTH, 16.85, 18.95], [NORTH, 16.85, 18.95], [EAST, 18.95, 16.85], [WEST, 18.95, 16.85]]) {
    for (const e of [-1, 1]) { const c = e * (half - 1.5); s.skin(WHITE, [[0.05, y1 + 1.6], [0.95, y1 + 1.9], [0.95, y1 + 3.6], [0.3, y1 + 4.6]].map(([o, y]) => { const r = [[c - 1.9, d - 1], [c + 1.9 * (e > 0 ? 0.95 : 1), d - 1], [c + 1.9 * (e > 0 ? 0.95 : 1), d + o], [c - 1.9, d + o]]; return [r[3], r[2], r[1], r[0]].map(([u, k]) => at(u, y, k)); }), { base: true }); }
    const row = half > 17 ? [-12.5, -8.6, -3.6, 0.6, 4.8, 9, 12.8] : [-10.4, -5.4, 0, 5.4, 10.4];
    pairs(s, at, row, y1 + 2.7, y1 + 4.7, d, 0.95);
    for (let i = -5; i <= 5; i++) if (abs(i * 2.7) < half - 3) block(s, DARK, at, i * 2.7 - 0.22, i * 2.7 + 0.22, y1 + 0.9, y1 + 1.5, d - 0.1, d + 0.04);
  }
  // The floors above. A black board runs along the foot of each wall.
  const levels = [[28.7, 33.3, 20.6, 26.2, 22.4, 24.0, [-11.2, 11.2], [-13.2, -4.6, 0, 4.6, 13.2]], [23, 28.2, 26.6, 32.4, 28.4, 30.1, [-8.4, -3, 3, 8.4], [-11.6, 11.6]], [17.6, 17.7, 33.4, 38.2, 34.9, 36.4, [-6, 6], [-6, 0, 6]]];
  for (const [w, d, from, to, a, b, ns, ew] of levels) {
    s.box(WHITE, 0, 0, w, d, up(from), up(to)); s.box(BLACK, 0, 0, w + 0.14, d + 0.14, up(from), up(a - 0.65));
    for (const at of [SOUTH, NORTH]) pairs(s, at, ns, up(a), up(b), d / 2); for (const at of [EAST, WEST]) pairs(s, at, ew, up(a), up(b), w / 2);
  }
  for (const r of ROOFS) {
    const q = { ...r, y: up(r.y), top: up(r.top) };
    slopes(s, q.edge, q.to, q.y, q.top, { top: COPPER, under: WHITE, lift: 0.7, sag, thick: 0.45, steps: 4, side: 12, body: q.walls, deep: 0.55, hips: 0.5 });
    rafters(s, q.edge, q.y); ribs(s, q, sag);
    hoop(s, RIDGE, q.to[0] + 0.3, q.to[1] + 0.3, q.top + 0.1, 0.4, 0.4);
    // Gold on the four corners.
    for (const e of [-1, 1]) for (const f of [-1, 1]) { const [x, z] = [(e * q.edge[0]) / 2, (f * q.edge[1]) / 2]; s.bar(GOLD, [x - e * 0.9, q.y + 0.55, z - f * 0.9], [x - e * 0.05, q.y + 1.25, z - f * 0.05], 0.32, 0.4); }
  }
  // The gables: two great ones to the south and the north, one each to the east and the west, and small ones between.
  const line = (list) => list.map(([v, y]) => [v, up(y)]);
  for (const at of [SOUTH, NORTH]) {
    gable(s, at, 0, line([[17.1, 19.71], [12.6, 22.19], [7.6, 24.45], [3.5, 27.04], [0, 30.4]]), 19.5, 13.5, { windows: 5, fish: 2, sill: up(20.9) });
    gable(s, at, 0, line([[12.3, 32.41], [9.1, 34.3], [5.5, 36.09], [2.5, 38.15], [0, 40.81]]), 14.1, 7, { windows: 4, fish: 1.9, sill: up(33.4) });
  }
  for (const at of [EAST, WEST]) {
    for (const u of [-10.4, 10.4]) gable(s, at, u, line([[6.8, 19.83], [4.6, 21.1], [2.3, 22.6], [0, 24.53]]), 17.25, 13.5, { deep: 0.7, windows: 2, sill: up(20.7) });
    gable(s, at, 0, line([[11.5, 26.15], [8.6, 27.9], [5.6, 29.7], [2.6, 31.7], [0, 34.07]]), 14.9, 8.4, { windows: 4, fish: 1.8, sill: up(27.2) });
    gable(s, at, 0, line([[6.1, 38.5], [4, 39.5], [2, 40.65], [0, 41.99]]), 9.3, 7, { deep: 0.6, sill: up(39.2) });
  }
  // The top floors, black and gold, with a balcony all around.
  const b0 = up(39.3), deck = up(42.35), eave = up(45.55);
  s.box(BLACK, 0, 0, 14.6, 14.9, b0, deck); s.box("paint #1c1a18", 0, 0, 11.4, 11.6, deck, eave + 0.4);
  s.box(BLACK, 0, 0, 17.4, 17.7, deck - 0.3, deck); hoop(s, GOLD, 17.45, 17.75, deck - 0.15, 0.08, 0.14);
  for (const [at, half, d] of [[SOUTH, 7.3, 7.45], [NORTH, 7.3, 7.45], [EAST, 7.45, 7.3], [WEST, 7.45, 7.3]]) {
    // Brackets under the balcony, with golden ends.
    for (let i = 0; i <= 8; i++) { const u = (i / 8 - 0.5) * 2 * (half - 0.2); block(s, BLACK, at, u - 0.16, u + 0.16, deck - 0.85, deck - 0.3, d, d + 1.1); block(s, GOLD, at, u - 0.17, u + 0.17, deck - 0.78, deck - 0.5, d + 1.1, d + 1.16); }
    // Two crouching tigers, as plain golden shapes, and golden plates on the posts.
    for (const e of [-1, 1]) { const c = e * 4.1, f = -e; for (const [a, b, y, h] of [[-1.15, 0.85, 0.62, 0.62], [0.55, 1.3, 0.72, 0.72], [-1.2, -0.85, 0.2, 0.55], [-0.45, -0.15, 0.2, 0.5], [0.4, 0.75, 0.2, 0.5], [0.95, 1.4, 0.2, 0.32]]) { const [p, q] = [c + f * a, c + f * b]; block(s, GOLD, at, min(p, q), max(p, q), b0 + 0.55 + y, b0 + 0.55 + y + h, d, d + 0.12); } s.bar(GOLD, at(c - f * 1.1, b0 + 1.7, d + 0.08), at(c - f * 1.6, b0 + 2.1, d + 0.08), 0.14); }
    for (const u of [-half + 0.25, -1.9, 1.9, half - 0.25]) for (const y of [b0 + 0.5, deck - 1]) block(s, GOLD, at, u - 0.3, u + 0.3, y, y + 0.28, d, d + 0.08);
    // The railing, the posts and the net around the balcony.
    const o = d + 1.25, l = half + 1.25; for (const h of [0.35, 0.7, 1.1]) s.bar(BLACK, at(-l, deck + h, o), at(l, deck + h, o), 0.12);
    for (let i = 0; i <= 10; i++) { const u = (i / 10 - 0.5) * 2 * l; block(s, BLACK, at, u - 0.07, u + 0.07, deck, deck + 1.15, o - 0.07, o + 0.07); if (i % 2 === 0) block(s, GOLD, at, u - 0.1, u + 0.1, deck + 1.02, deck + 1.2, o - 0.1, o + 0.1); s.bar(STEEL, at(u, deck + 1.1, o), at(u, eave - 0.1, o + 0.2), 0.05); }
    for (let i = 0; i <= 4; i++) { const u = (i / 4 - 0.5) * 11.2; block(s, BLACK, at, u - 0.17, u + 0.17, deck, eave + 0.3, d - 1.7, d - 1.35); }
    for (const u of [-3.9, -1.3, 1.3, 3.9]) block(s, "lamp #8a7a52", at, u - 0.75, u + 0.75, deck + 0.5, deck + 2.2, d - 1.7, d - 1.62);
  }
  // The highest roof. Its gables face south and north.
  const top = { edge: [18.6, 19], y: eave, to: [14.1, 11.6], top: up(47.3), walls: [12, 12.2] };
  slopes(s, top.edge, top.to, top.y, top.top, { top: COPPER, under: BLACK, lift: 0.75, sag, thick: 0.45, steps: 4, side: 12, body: top.walls, deep: 0.5, hips: 0.5 }); ribs(s, top, sag);
  for (const e of [-1, 1]) for (const f of [-1, 1]) s.bar(GOLD, [e * 8.4, eave + 0.6, f * 8.6], [e * 9.2, eave + 1.3, f * 9.4], 0.32, 0.4);
  const roof = line([[7.04, 47.06], [5.2, 48.35], [3.4, 49.8], [1.6, 51.5], [0, 53.1]]);
  for (const at of [SOUTH, NORTH]) gable(s, at, 0, roof, 6.3, 0, { windows: 2, fish: 2.1, deep: 0.8, sill: up(47.75) });
  for (let i = 0; i <= 16; i++) for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { const z = (i / 16 - 0.5) * 11; s.bar(COPPER, [e * roof[j][0], roof[j][1] + 0.06, z], [e * roof[j + 1][0], roof[j + 1][1] + 0.06, z], 0.2, 0.16); }
  // A curved gable in the middle of its east and west edges.
  for (const at of [EAST, WEST]) { const n = 14, bump = (v) => 1.45 * cos((min(1, abs(v) / 2.9) * PI) / 2) ** 2, y = (t) => mix(eave + 0.05, up(48.9), t ** 1.05);
    for (let i = 0; i < n; i++) { const a = mix(-2.9, 2.9, i / n), b = mix(-2.9, 2.9, (i + 1) / n), p = (v, t) => at(v, y(t) + bump(v) * (1 - t * 0.75), mix(9.4, 4.6, t));
      for (let j = 0; j < 3; j++) s.quad(COPPER, p(a, j / 3), p(b, j / 3), p(b, (j + 1) / 3), p(a, (j + 1) / 3));
      const q = (v, o, h) => at(v, eave + bump(v) - h, o); s.quad(RIDGE, q(a, 9.42, 0.3), q(b, 9.42, 0.3), q(b, 9.42, -0.05), q(a, 9.42, -0.05)); s.quad(BLACK, q(a, 9.3, 0.75), q(b, 9.3, 0.75), q(b, 9.3, 0.25), q(a, 9.3, 0.25)); s.quad(BLACK, q(b, 9.4, 0.32), q(a, 9.4, 0.32), q(a, 7, 0.32), q(b, 7, 0.32)); }
    block(s, GOLD, at, -0.75, 0.75, eave + 0.45, eave + 0.95, 9.2, 9.36); block(s, GOLD, at, -0.25, 0.25, eave + 1.4, eave + 2.1, 9.2, 9.5); }
  // The entrance in the south, under a small roof of its own.
  block(s, BLACK, SOUTH, -2.6, 2.6, up(12.2), up(14.6), 18.4, 19.1); slopesOver(s, 0, up(15.5), 7.4);
  return s;
}
/** The small roof over the entrance. */
function slopesOver(s, u, y, wide) {
  const p = (x, h, d) => SOUTH(u + x, h, d), w = wide / 2;
  s.quad(COPPER, p(-w, y - 0.1, 21), p(w, y - 0.1, 21), p(w - 0.5, y + 1, 18.9), p(-w + 0.5, y + 1, 18.9)); s.quad(WHITE, p(-w, y - 0.45, 21), p(-w, y - 0.45, 18.9), p(w, y - 0.45, 18.9), p(w, y - 0.45, 21)); s.quad(RIDGE, p(-w, y - 0.45, 21), p(w, y - 0.45, 21), p(w, y - 0.1, 21), p(-w, y - 0.1, 21));
  for (const e of [-1, 1]) { const q = [p(e * w, y - 0.45, 21), p(e * w, y - 0.45, 18.9), p(e * (w - 0.5), y + 1, 18.9), p(e * w, y - 0.1, 21)]; e > 0 ? s.quad(COPPER, ...q) : s.quad(COPPER, ...q.toReversed()); }
}
