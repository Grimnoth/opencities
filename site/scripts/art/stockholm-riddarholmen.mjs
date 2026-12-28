// Four large buildings on Riddarholmen in Stockholm, drawn in code: the Wrangel Palace, the Norstedt Building, the Old National Archives and the Old Parliament House.
// Plans are from OpenStreetMap. Heights, windows and colors are estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-riddarholmen.mjs. Run it after npm run new. Add names from DRAW to draw only some.
import { figure, inset, kit, more, plan, spread, turned } from "./stockholm-kit.mjs";

const { PI, cos, sin, hypot, min } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-riddarholmen.mjs", CREDIT = "OpenCities, buildings on Riddarholmen drawn in code";
const GOLD = "gold #c79b45", HOLE = "paint #2b2623", IRON = "metal #2f3133", BLACK = "metal #3a3d3f", GREEN = "copper #6f9582";
const NOTE = "Drawn in code. The plan is from OpenStreetMap. Heights, windows and colors are estimated from openly licensed photos, listed in SOURCES.md.";
/** A chimney with a wider top. */
const stack = (x, m, u, v, z0, z1, w = 0.8, d = 1.2) => { x.tiers(m, [u - w, u + w, v - d, v + d], [[z0, 0], [z1 - 0.5, 0]]); x.tiers(m, [u - w - 0.2, u + w + 0.2, v - d - 0.2, v + d + 0.2], [[z1 - 0.5, 0], [z1, 0]]); x.tiers(IRON, [u - w + 0.2, u + w - 0.2, v - d + 0.2, v + d - 0.2], [[z1, 0], [z1 + 0.35, 0]]); };
/** A small window that stands up from a roof, `back` meters in from the wall. */
const dormer = (f, t, z, { w = 1.3, h = 1.5, back = 1, m = BLACK } = {}) => { f.box(m, t, w, z, z + h, -back - 2, -back); f.panel("glass #55666f", t - w / 2 + 0.2, t + w / 2 - 0.2, z + 0.25, z + h - 0.2, -back + 0.04); f.box(m, t, w + 0.3, z + h, z + h + 0.12, -back - 2, -back + 0.2); };

// ---------------------------------------------------------------- the Wrangel Palace: white, with two round towers toward the water and two square ones toward the square
async function wrangel() {
  const WHITE = "paint #ebe6da", TRIM = "stone #cfc8b6", GREY = "paint #8f8977", ROOF = BLACK, DOME = "copper #5f8875", BASE = -9, EAVE = 20.4;
  const k = kit({ o: [-500, -121], u: [0.2169, -0.9762], trim: TRIM, pane: "glass #6d8494", bars: "paint #52636c" }), { s, P, front } = k, x = more(k), g = plan(k);
  const rows = [[6.8, 9.4], [11.4, 14], [15.8, 18.2]], wall = (f, n, { foot = 5, plain } = {}) => {
    const L = f.long; f.panel(WHITE, 0, L, foot, EAVE); f.slab(GREY, 0, L, BASE, foot, 0, 0.12); f.slab(TRIM, 0, L, foot, foot + 0.35, 0, 0.3); f.slab(TRIM, 0, L, 10, 10.25, 0, 0.14); f.slab(TRIM, -0.3, L + 0.3, EAVE - 0.6, EAVE, 0, 0.6);
    for (const t of spread(n, 0.8, L - 0.8)) { for (const [a, b] of rows) f.window(t, a, b, { w: 1.25, top: null }); if (!plain) f.small(t, foot - 2.4, foot - 1.2, 1.1, 0.12); }
  };
  // The long house along the water and its two wings round the courtyard.
  const ring = turned([[-24.1, 30], [-24, 12], [-26.5, 12], [-26.6, 4.4], [-21.5, 4.3], [-21.4, -4.4], [27.3, -4], [27.1, 4.2], [31.2, 4.3], [30.7, 30], [12.9, 30], [13.7, 6], [-10.5, 6], [-10.2, 30]]);
  g.sides(ring, (f, i) => { const yard = ring[i][1] > 5 && ring[(i + 1) % ring.length][1] > 5 && ring[i][0] > -11 && ring[(i + 1) % ring.length][0] < 14 && ring[i][0] < 14; wall(f, Math.max(1, Math.round(f.long / 3.4)), { foot: yard ? 3.4 : 5, plain: f.long < 5 }); });
  g.roof(ROOF, ring, [[EAVE, -0.5], [EAVE + 0.3, -0.5], [EAVE + 3.6, 4]]);
  for (const [a, b, n] of [[[-20, -4.4], [22, -4.4], 9]]) { const f = front(a, b); for (const t of spread(n, 9, f.long - 9)) dormer(f, t, EAVE + 1.4, { w: 1.2, h: 1.2, back: 1.2 }); }
  for (const [u, v] of [[-17, 18], [-17, 8], [-5, 0.5], [8, 0.5], [21, 10], [21, 21]]) stack(x, IRON, u, v, EAVE + 2, EAVE + 5.6);
  // The gate to the courtyard, with stairs.
  { const f = front([13.7, 6], [-10.5, 6]), m = f.long / 2; f.slab(TRIM, m - 1.9, m + 1.9, BASE, 7, 0.1, 0.6); f.arch(HOLE, m, 1.9, 2.2, 5.6, 0.65); f.slab(TRIM, m - 2.3, m + 2.3, 7, 7.5, 0, 0.9); x.gable(f, TRIM, m - 2.3, m + 2.3, 7.5, 8.6, 0, 0.7); for (let i = 0; i < 5; i++) f.slab("stone #a39c8d", m - 3 - i * 0.4, m + 3 + i * 0.4, BASE, 2.2 - i * 0.35, 0, 2 + i * 0.5); }
  /** An open lantern with a small dome, a ball and a vane. */
  const lantern = (u, v, z, q) => { x.turned(DOME, u, v, [[z - 0.4, 2.1 * q], [z + 0.3, 2.1 * q], [z + 0.3, 1.9 * q], [z + 0.7, 1.9 * q]], 12); x.turned(HOLE, u, v, [[z + 0.7, 0.9 * q], [z + 3.2 * q, 0.9 * q]], 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; x.turned(DOME, u + 1.45 * q * cos(a), v + 1.45 * q * sin(a), [[z + 0.7, 0.24], [z + 3.2 * q, 0.2]], 6); } x.turned(DOME, u, v, [[z + 3.1 * q, 1.7 * q], [z + 3.4 * q, 2 * q], [z + 3.6 * q, 1.7 * q], [z + 4.6 * q, 1.35 * q], [z + 5.3 * q, 0.55 * q], [z + 6 * q, 0.35 * q], [z + 6.4 * q, 0.6 * q], [z + 6.9 * q, 0.5 * q], [z + 7.2 * q, 0.12]], 12); s.bar(IRON, P(u, v, z + 7 * q), P(u, v, z + 9 * q), 0.1); s.bar(GOLD, P(u - 0.5, v, z + 8.4 * q), P(u + 0.4, v, z + 8.4 * q), 0.06, 0.4); };
  // The two round towers, once part of the city wall.
  for (const [u, v] of [[-18.9, -10.3], [22.9, -10.2]]) {
    const r = 6.85, n = 24, ringAt = (q, z) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return P(u + q * cos(a), v + q * sin(a), z); });
    s.skin(GREY, [ringAt(r + 0.35, BASE), ringAt(r + 0.12, 5.2)], { cap: false }); s.skin(TRIM, [ringAt(r + 0.45, 5.2), ringAt(r + 0.45, 5.7), ringAt(r, 5.7)], { cap: false }); s.skin(WHITE, [ringAt(r, 5.7), ringAt(r, 21)], { cap: false }); s.skin(TRIM, [ringAt(r + 0.05, 20.4), ringAt(r + 0.5, 20.8), ringAt(r + 0.9, 21.2), ringAt(r + 0.9, 21.5)], { cap: false });
    x.turned(DOME, u, v, [[21.45, r + 1], [22, r + 0.75], [23.6, r + 0.2], [25, r - 1.1], [26, r - 2.9], [26.5, 2]], n, 0); for (let i = 0; i < n; i += 2) { const a = (i / n) * 2 * PI, l = [[22, r + 0.78], [23.6, r + 0.23], [25, r - 1.07], [26, r - 2.87]]; for (let j = 0; j < 3; j++) s.bar("copper #74a08c", P(u + l[j][1] * cos(a), v + l[j][1] * sin(a), l[j][0]), P(u + l[j + 1][1] * cos(a), v + l[j + 1][1] * sin(a), l[j + 1][0]), 0.1, 0.1); }
    lantern(u, v, 26.4, 0.85);
    for (let i = 0; i < 9; i++) { const a = PI + ((i + 0.5) / 9) * PI, w = 1.35, f = front([u + r * 0.988 * cos(a) + sin(a) * 1, v + r * 0.988 * sin(a) - cos(a) * 1], [u + r * 0.988 * cos(a) - sin(a) * 1, v + r * 0.988 * sin(a) + cos(a) * 1]); for (const [z0, z1] of [[7, 9.8], [12, 14.8], [16.6, 19]]) f.window(1, z0, z1, { w, top: null }); f.small(1, 1.6, 3, 1.2, 0.3); }
  }
  // The two square towers on the square.
  for (const [u0, u1, v0, v1] of [[-17.9, -10.2, 27.9, 35], [12.9, 20.9, 27.9, 35.4]]) {
    for (const f of Object.values(x.box4(u0, u1, v0, v1))) { const L = f.long, m = L / 2; f.panel(WHITE, 0, L, 5, 22); f.slab(GREY, 0, L, BASE, 5, 0, 0.15); for (const [a, b] of [[5, 5.4], [10.4, 10.9], [15.2, 15.6]]) f.slab(TRIM, -0.15, L + 0.15, a, b, 0, 0.3); f.slab(TRIM, -0.4, L + 0.4, 21.2, 22, 0, 0.7); for (const t of [0.45, L - 0.45]) f.slab(TRIM, t - 0.45, t + 0.45, 5.4, 21.2, 0, 0.16); for (const [z0, z1] of [[6.8, 9.2], [12, 14.2], [16.8, 19.8]]) f.window(m, z0, z1, { w: 1.5, top: null }); f.small(m, 2.6, 3.8, 1.2, 0.15); f.arch(TRIM, m, 3, 21.4, 23.6, 0.5); }
    x.tiers(DOME, [u0, u1, v0, v1], [[22, -0.6], [22.5, -0.3], [23.8, 0.1], [25, 1], [25.8, 2.2], [26, 3]]); lantern((u0 + u1) / 2, (v0 + v1) / 2, 25.9, 0.95);
  }
  // Birger Jarl on his column, on the square in front.
  { const [u, v] = k.local([-440, -121.5]), z = k.land(u, v), at = (list, m, n = 12) => x.turned(m, u, v, list.map(([h, r]) => [z + h, r]), n); at([[-1, 3.4], [0.4, 3.4], [0.4, 2.7], [0.8, 2.7], [0.8, 2], [1.2, 2]], "stone #b4ac9c", 4); at([[1.2, 1.35], [3.2, 1.25], [3.3, 1.5], [3.6, 1.5]], TRIM, 4); at([[3.6, 0.85], [3.9, 0.7], [5.2, 0.68], [5.3, 0.78], [5.5, 0.66], [10.2, 0.56], [10.4, 0.8], [11, 0.95], [11.2, 1.05], [11.5, 1.05]], TRIM, 16); at([[11.5, 0.55], [11.8, 0.6], [13, 0.42], [13.9, 0.58], [14.3, 0.4], [14.4, 0.16], [14.6, 0.26], [15, 0.24], [15.2, 0.05]], "copper #4f7566", 10); s.bar("copper #4f7566", P(u, v + 0.6, z + 11.6), P(u, v + 0.6, z + 14.2), 0.12); }
  await k.save({ id: "wrangel-palace", name: "Wrangel Palace", building: "w34590009", source: SELF, credit: CREDIT, notes: `${NOTE} Architects: Jean de la Vallée and Nicodemus Tessin the Elder.` });
}

// ---------------------------------------------------------------- the Norstedt Building: brick, with a copper roof like a tall hat
/** Letters as lines on a grid 2 wide and 3 high. */
const LETTERS = { N: [[0, 0, 0, 3], [0, 3, 2, 0], [2, 0, 2, 3]], O: [[0, 0.6, 0, 2.4], [0, 2.4, 0.6, 3], [0.6, 3, 1.4, 3], [1.4, 3, 2, 2.4], [2, 2.4, 2, 0.6], [2, 0.6, 1.4, 0], [1.4, 0, 0.6, 0], [0.6, 0, 0, 0.6]], R: [[0, 0, 0, 3], [0, 3, 1.5, 3], [1.5, 3, 2, 2.4], [2, 2.4, 1.5, 1.6], [1.5, 1.6, 0, 1.6], [1, 1.6, 2, 0]], S: [[2, 2.6, 1.4, 3], [1.4, 3, 0.5, 3], [0.5, 3, 0, 2.4], [0, 2.4, 0.4, 1.7], [0.4, 1.7, 1.6, 1.3], [1.6, 1.3, 2, 0.6], [2, 0.6, 1.5, 0], [1.5, 0, 0.5, 0], [0.5, 0, 0, 0.4]], T: [[0, 3, 2, 3], [1, 3, 1, 0]], E: [[0, 0, 0, 3], [0, 3, 2, 3], [0, 1.6, 1.6, 1.6], [0, 0, 2, 0]], D: [[0, 0, 0, 3], [0, 3, 1.3, 3], [1.3, 3, 2, 2.3], [2, 2.3, 2, 0.7], [2, 0.7, 1.3, 0], [1.3, 0, 0, 0]] };
async function norstedts() {
  const BRICK = "brick #9c5443", SAND = "stone #c3b493", BLOCKS = "ashlar #d3c39b", FOOT = "stone #d6d3ca", ROOF = "metal #6c7678", COPPER = "copper #6fa58d", BASE = -4, EAVE = 20.6;
  const k = kit({ o: [-480, -20], u: [0.9889, 0.1483], trim: SAND, pane: "glass #44545c", bars: "paint #5b3a30" }), { s, P, front } = k, x = more(k), g = plan(k), GLASS = "glass #44545c";
  const arched = (f, t, w, z0, z1, out = 0) => { f.arch(SAND, t, w + 0.7, z0 - 0.15, z1 + 0.4, out + 0.08, 10); f.arch(GLASS, t, w, z0, z1, out + 0.13, 10); f.panel("paint #5b3a30", t - 0.05, t + 0.05, z0, z1 - 0.1, out + 0.17); f.panel("paint #5b3a30", t - w / 2, t + w / 2, z0 + (z1 - z0) * 0.55, z0 + (z1 - z0) * 0.55 + 0.1, out + 0.17); };
  /** The five floors that run all the way round. */
  const floors = (f, n, { t0 = 0, t1 = f.long, out = 0, top = true, rows = 5 } = {}) => {
    f.slab(FOOT, t0, t1, BASE, 3.4, 0, out + 0.45); f.slab(BLOCKS, t0 - out - 0.21, t1 + out + 0.21, 3.4, 7.9, 0, out + 0.22); for (let z = 3.8; z < 7.6; z += 0.8) f.slab(BLOCKS, t0, t1, z, z + 0.55, out + 0.22, out + 0.32); f.slab(SAND, t0, t1, 7.9, 8.5, 0, out + 0.55); f.panel(BRICK, t0, t1, 8.5, EAVE, out);
    for (const [a, b] of [[11.3, 11.8], [16.3, 16.9], [19.6, 20]]) f.slab(SAND, t0, t1, a, b, out, out + 0.22);
    for (const t of spread(n, t0 + 0.6, t1 - 0.6)) { f.small(t, 0.9, 2.5, 1.1, out + 0.45); arched(f, t, 1.4, 4.4, 7, out + 0.32); for (const j of [-0.62, 0.62]) f.small(t + j, 9.2, 10.8, 0.8, out); arched(f, t, 1.6, 12.6, 15.6, out); if (rows > 4) for (const j of [-0.9, 0, 0.9]) arched(f, t + j, 0.55, 17.2, 19.2, out); }
    if (top) { f.slab(SAND, t0 - 0.2, t1 + 0.2, EAVE - 0.5, EAVE, 0, out + 0.45); f.slab(SAND, t0 - 0.5, t1 + 0.5, EAVE, EAVE + 0.6, 0, out + 0.9); for (let t = t0 + 0.4; t < t1; t += 0.9) f.box(SAND, t, 0.35, EAVE - 1, EAVE - 0.5, out, out + 0.5); }
  };
  // The outline, with the walls toward the yard kept plain.
  const ring = turned([[1.5, 19.9], [-32.3, 17.5], [-39.3, 11], [-34.8, 3.7], [-21.3, -17.5], [-9.2, -7.2], [-1.4, 7.3], [16.6, -17.7], [10.3, -22.3], [17.5, -31.4], [30.7, -21.3], [30.6, -8.6], [12.3, 14.8]]);
  const word = (f) => { const list = "NORSTEDTS", n = list.length, w = min(1.25, (f.long - 8) / n / 2.2), gap = (f.long - 9) / (n - 1); [...list].forEach((c, i) => { const t = 4.5 + i * gap - w; for (const [a, b, q, r] of LETTERS[c]) s.bar("paint #f3efe6", f.at(t + a * w, 17.1 + b * 0.72, 0.62), f.at(t + q * w, 17.1 + r * 0.72, 0.62), 0.24, 0.16); }); };
  g.sides(ring, (f, i) => {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], water = m[1] > 17 || (m[0] > 19 && m[1] > -1);
    if (water) {
      floors(f, 10); word(f);
      for (const t of spread(5, 1.5, f.long - 1.5)) { f.box(BRICK, t, 1.9, EAVE + 0.4, 23.6, -2.6, 0); x.gable(f, BRICK, t - 1.15, t + 1.15, 23.6, 25.2, -2.6, 0.1); arched(f, t, 0.8, 21.6, 23.4, 0); for (const j of [-1, 1]) s.quad(ROOF, f.at(t, 25.35, 0.25), f.at(t + j * 1.35, 23.5, 0.25), f.at(t + j * 1.35, 23.5, -2.6), f.at(t, 25.35, -2.6)); f.lathe(SAND, t, 0.1, [[25.2, 0.12], [26.2, 0.05]], 6); }
    } else { f.panel(BRICK, 0, f.long, 3.4, EAVE); f.slab(FOOT, 0, f.long, BASE, 3.4, 0, 0.2); f.slab(SAND, 0, f.long, EAVE - 0.5, EAVE, 0, 0.4); const n = Math.floor(f.long / 3.2); if (n) for (const t of spread(n, 0.4, f.long - 0.4)) for (const [z0, z1] of [[4.6, 6.6], [9, 10.8], [12.8, 15.2], [17.2, 19]]) f.small(t, z0, z1, 1.2); }
  });
  g.roof(ROOF, ring, [[EAVE + 0.5, -0.3], [EAVE + 4.4, 3.4]]);
  // The tall corner tower.
  {
    const c = [6.6, 14.6], q = 5.1, body = [c[0] - q, c[0] + q, c[1] - q, c[1] + q], Z = 28.2;
    for (const f of Object.values(x.box4(...body))) { const L = f.long; floors(f, 1, { top: false, rows: 4 }); f.panel(BRICK, 0, L, EAVE, Z); for (const j of [-0.8, 0.8]) arched(f, L / 2 + j, 1, 17.2, 19.4); f.slab(SAND, 0, L, 21, 21.7, 0, 0.35); for (const j of [-1.9, 0, 1.9]) arched(f, L / 2 + j, 1.35, 22.5, 25.4); f.slab(SAND, 0, L, 26.2, 26.7, 0, 0.3); for (let t = 0.6; t < L; t += 0.85) f.box(SAND, t, 0.4, 26.7, 27.6, 0, 0.55); f.slab(SAND, -0.4, L + 0.4, 27.6, Z, 0, 0.8); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = c[0] + a * q, v = c[1] + b * q; x.turned(BRICK, u, v, [[15.8, 0.3], [18, 1.15], [27.4, 1.15]], 10); x.turned(SAND, u, v, [[27.4, 1.2], [27.8, 1.5], [28.3, 1.5]], 10); x.turned(BRICK, u, v, [[28.3, 1.05], [29.6, 1.05]], 10); x.turned(COPPER, u, v, [[29.5, 1.35], [29.8, 1.15], [33.2, 0.1]], 10); s.bar(IRON, P(u, v, 33), P(u, v, 34.6), 0.08); }
    x.tiers(COPPER, body, [[Z, -0.3], [Z + 0.7, 0.4], [Z + 2.4, 1.35], [Z + 5, 2.25], [Z + 8, 2.9], [Z + 10, 3.15], [Z + 10.2, 2.9], [Z + 10.5, 2.9]]); for (const f of Object.values(x.box4(...body))) for (let i = 1; i < 6; i++) { const l = [[Z + 0.7, 0.4], [Z + 2.4, 1.35], [Z + 5, 2.25], [Z + 8, 2.9], [Z + 10, 3.15]], at = ([z, d]) => f.at(d + ((f.long - 2 * d) * i) / 6, z, -d + 0.03); for (let j = 0; j < 4; j++) s.bar("copper #86b8a2", at(l[j]), at(l[j + 1]), 0.09, 0.09); }
    for (const f of Object.values(x.box4(c[0] - 2.1, c[0] + 2.1, c[1] - 2.1, c[1] + 2.1))) { s.bar(IRON, f.at(0, Z + 11.3, 0), f.at(4.2, Z + 11.3, 0), 0.08); for (let t = 0; t <= 4.2; t += 0.6) s.bar(IRON, f.at(t, Z + 10.4, 0), f.at(t, Z + 11.8, 0), 0.07); s.bar(IRON, f.at(0, Z + 10.4, 0), f.at(0, Z + 13.6, 0), 0.1); }
  }
  /** The two gabled houses at the ends. */
  const house = (outline, i0, zTop) => { const r = turned(outline); g.sides(r, (f, i) => { floors(f, f.long > 5 ? 2 : 1, { top: false }); f.panel(BRICK, 0, f.long, EAVE, 23.4); f.slab(SAND, -0.2, f.long + 0.2, 22.7, 23.4, 0, 0.4); const m = f.long / 2; if (i % 2 === i0) { f.fan(BRICK, [[0, 23.4], [f.long, 23.4], [m, zTop]], 0.02); f.band(SAND, [[-0.3, 23.3], [m, zTop + 0.3], [f.long + 0.3, 23.3]], 0.22, -0.4, 0.45); arched(f, m, 1.5, 24, 26.6); f.lathe(IRON, m, 0, [[zTop, 0.15], [zTop + 1.8, 0.03]], 6); } });
    const f0 = front(r[i0], r[i0 + 1]), f1 = front(r[(i0 + 2) % 4], r[(i0 + 3) % 4]), a = f0.at(f0.long / 2, zTop, 0), b = f1.at(f1.long / 2, zTop, 0); s.quad(COPPER, f0.at(f0.long + 0.3, 23.2, 0.3), f1.at(-0.3, 23.2, 0.3), b, a); s.quad(COPPER, f1.at(f1.long + 0.3, 23.2, 0.3), f0.at(-0.3, 23.2, 0.3), a, b); for (let j = 0; j <= 8; j++) { const p = a.map((v, q) => v + ((b[q] - v) * j) / 8); s.bar(IRON, p, [p[0], p[1] + 0.8, p[2]], 0.06); } };
  house([[-32.3, 18], [-39.2, 17.3], [-39.8, 11], [-32, 11.8]], 0, 30.4); house([[30.7, -21.6], [36.8, -16.8], [30.9, -8.2], [24.6, -13.2]], 1, 29.4);
  await k.save({ id: "norstedt-building", name: "Norstedt Building", building: "w23841377", source: SELF, credit: CREDIT, notes: `${NOTE} Architect: Magnus Isæus, 1882 to 1891.` });
}

// ---------------------------------------------------------------- the Old National Archives: red brick with tall round-arched windows
async function archives() {
  const BRICK = "brick #a8513a", SAND = "stone #b3a68c", FOOT = "ashlar #a39a89", BASE = -6, EAVE = 25.4, GLASS = "glass #3e4c55", BAR = "paint #3a3330";
  const k = kit({ o: [-432, -62], u: [-0.5647, -0.8253], trim: SAND, pane: GLASS, bars: BAR }), { s, P, front } = k, x = more(k), g = plan(k);
  const arched = (f, t, w, z0, z1, out = 0, n = 10) => { f.arch(SAND, t, w + 0.9, z0 - 0.2, z1 + 0.5, out + 0.1, n); f.arch(GLASS, t, w, z0, z1, out + 0.15, n); for (const j of w > 1.2 ? [-w / 6, w / 6] : [0]) f.panel(BAR, t + j - 0.05, t + j + 0.05, z0, z1 - w * 0.12, out + 0.19); for (let z = z0 + 1.1; z < z1 - w / 2; z += 1.1) f.panel(BAR, t - w / 2, t + w / 2, z - 0.04, z + 0.04, out + 0.19); };
  const cornice = (f, z, t0 = 0, t1 = f.long) => { for (let t = t0 + 0.4; t < t1; t += 0.95) f.box(SAND, t, 0.5, z - 1.7, z - 0.8, 0, 0.6); f.slab(SAND, t0 - 0.5, t1 + 0.5, z - 0.8, z - 0.3, 0, 0.85); f.slab(SAND, t0 - 0.9, t1 + 0.9, z - 0.3, z, 0, 1.25); };
  const wall = (f, z = EAVE) => { const L = f.long; f.panel(BRICK, 0, L, 3, z); f.slab(FOOT, 0, L, BASE, 3, 0, 0.4); for (let q = 3.7; q < 8.2; q += 0.95) f.slab("brick #7c4235", 0, L, q, q + 0.42, 0, 0.05); f.slab(SAND, 0, L, 8.8, 9.4, 0, 0.35); f.slab(SAND, 0, L, 14.6, 15, 0, 0.25); };
  const wing = (f, n) => { wall(f); cornice(f, EAVE); for (const t of spread(n, 0.7, f.long - 0.7)) { f.small(t, 0.7, 1.9, 1, 0.4); arched(f, t, 1.7, 4, 7.8); for (const j of [-0.72, 0.72]) arched(f, t + j, 0.95, 10.2, 13.6); arched(f, t, 1.8, 16.4, 22.8); } };
  const ring = turned([[-18.4, -13.8], [-7.7, -16.2], [6.6, -18.5], [25, -22.3], [25.9, -17.4], [24.7, -10.4], [5.2, -6.7], [7.9, 1.8], [10, 24.4], [5.4, 26.7], [-3.1, 29.4], [-8.5, 14.2], [-12.5, 2.3]]), FRONT = [[1, 0], [11, 12], [12, 11]];
  g.sides(ring, (f, i) => {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], face = m[0] < -4 && m[1] > -8, L = f.long;
    if (face && L > 14) wing(f, 4); else if (!face) { wall(f); cornice(f, EAVE); const n = Math.max(1, Math.floor(L / 4.4)); for (const t of spread(n, 0.8, L - 0.8)) { arched(f, t, 1.3, 4.2, 7.4); arched(f, t, 1.3, 10.4, 13.4); arched(f, t, 1.3, 17, 21.4); } } else wall(f);
  });
  g.roof(BLACK, ring, [[EAVE, -0.8], [EAVE + 0.2, -0.8], [EAVE + 2.6, 5]]);
  // The middle of the front, a little higher, with one great window.
  { const a = [-12.7, 2.4], b = [-8.3, 14.7], d = [(b[0] - a[0]) / hypot(b[0] - a[0], b[1] - a[1]), (b[1] - a[1]) / hypot(b[0] - a[0], b[1] - a[1])], n = [-d[1], d[0]], q = (p, o) => [p[0] + n[0] * o, p[1] + n[1] * o], r = turned([q(a, 1.5), q(b, 1.5), q(b, -9), q(a, -9)]), HIGH = 28.8;
    g.sides(r, (f) => { const L = f.long, m = L / 2, m0 = f.at(m, 0, 0), main = m0[0] ** 2 + m0[2] ** 2 > 0 && hypot(...[0, 2].map((j) => m0[j] - P((q(a, 1.5)[0] + q(b, 1.5)[0]) / 2, (q(a, 1.5)[1] + q(b, 1.5)[1]) / 2, 0)[j])) < 0.1; wall(f, HIGH); cornice(f, HIGH); f.slab(SAND, -0.7, L + 0.7, HIGH, HIGH + 0.5, 0, 1); for (let t = 0; t <= L; t += 1.3) f.box(SAND, Math.max(0.3, min(L - 0.3, t)), 0.75, HIGH + 0.5, HIGH + 1.5, 0.35, 0.9);
      if (!main) return; f.slab(SAND, m - 2.6, m + 2.6, 0, 3, 0.2, 0.75); f.arch(SAND, m, 4.4, 0, 6.6, 0.75, 12); f.arch("brick #7c4235", m, 3.6, 0, 6.1, 0.8, 12); f.arch(SAND, m, 2.9, 0, 5.7, 0.84, 12); f.arch("paint #4a3022", m, 2.1, 0, 5.2, 0.9, 12); for (const j of [-2.4, -1.2, 0, 1.2, 2.4]) arched(f, m + j, 0.6, 7, 8.6); for (const j of [-1.8, -0.6, 0.6, 1.8]) arched(f, m + j, 0.85, 10.2, 13.6);
      f.arch(SAND, m, 6.4, 15.8, 25.4, 0.12, 18); f.arch(BRICK, m, 5.5, 15.9, 24.9, 0.2, 18); f.arch(SAND, m, 5.1, 15.9, 24.7, 0.24, 18); f.arch(GLASS, m, 4.6, 16.1, 24.4, 0.28, 18); for (const j of [-1.15, 0, 1.15]) f.slab(SAND, m + j - 0.14, m + j + 0.14, 16.1, 21.6, 0.28, 0.42); f.slab(SAND, m - 2.3, m + 2.3, 21.5, 21.75, 0.28, 0.42); for (const [j, z, w] of [[0, 23.1, 0.95], [-1.25, 22.4, 0.5], [1.25, 22.4, 0.5]]) { const c = Array.from({ length: 13 }, (_, i) => [m + j + w * cos((i / 12) * 2 * PI), z + w * sin((i / 12) * 2 * PI)]); f.band(SAND, c, 0.1, 0.28, 0.42); } });
    g.roof(BLACK, r, [[HIGH + 0.3, 0], [HIGH + 1.8, 4]]); const c = q([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], -3.7); s.bar("paint #e9e6de", P(...c, HIGH + 1.6), P(...c, HIGH + 9), 0.14); }
  stack(x, IRON, 2, -13, EAVE + 1.8, EAVE + 5.4, 1, 1.6); stack(x, IRON, 16, -15, EAVE + 1.8, EAVE + 5);
  await k.save({ id: "old-national-archives", name: "Old National Archives", building: "w23841396", source: SELF, credit: CREDIT, notes: `${NOTE} Architect: Axel Fredrik Nyström, 1890.` });
}

// ---------------------------------------------------------------- the Old Parliament House: ocher toward the water, with two copper domes
async function parliament() {
  const OCHER = "paint #dc9a57", BEIGE = "paint #d3b184", TRIM = "stone #cbbd9d", FOOT = "ashlar #b7ab92", BASE = -7, EAVE = 20.6, DOME = "copper #6b9a86";
  const k = kit({ o: [-377, -224], u: [0.9913, 0.1315], trim: TRIM, pane: "glass #6a7e8a", bars: "paint #e6e1d5" }), { s, P, front } = k, x = more(k), g = plan(k);
  const ring = turned([[-22.8, 25.7], [-22.9, 0], [-23.1, -29.7], [26.3, -29.7], [25.3, 0], [24.8, 15.9], [26.9, 16.1], [26.4, 27.8]]), courts = [[[-11.8, 1.6], [13.2, 1.6], [13.2, 12.4], [-11.8, 12.4]], [[-13, -18.8], [18, -18.8], [18, -8], [-13, -8]]];
  g.sides(ring, (f, i) => {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]], south = (a[1] + b[1]) / 2 < -1, L = f.long, n = Math.max(1, Math.round(L / 3.9)), WALL = south ? OCHER : BEIGE, m = L / 2, list = spread(n, 0.8, L - 0.8), water = a[1] < -29 && b[1] < -29, square = a[1] > 25 && b[1] > 25;
    f.panel(WALL, 0, L, 3.4, EAVE); f.slab(FOOT, -0.25, L + 0.25, BASE, 3.4, 0, 0.25); for (let z = -3.4; z < 3.2; z += 0.9) f.slab(FOOT, 0, L, z, z + 0.62, 0.25, 0.33); f.slab(TRIM, 0, L, 3.4, 3.9, 0, 0.5); f.slab(TRIM, 0, L, 16.8, 17.2, 0, 0.2); f.slab(TRIM, -0.4, L + 0.4, EAVE - 0.8, EAVE - 0.3, 0, 0.6); f.slab(TRIM, -0.8, L + 0.8, EAVE - 0.3, EAVE, 0, 1);
    list.forEach((t) => { f.window(t, 0.2, 2, { w: 1.2, out: 0.33, top: null }); for (const [z0, z1] of [[5, 7.5], [9, 11.4], [13, 15.3]]) f.window(t, z0, z1, { w: 1.35, top: square && z0 < 10 ? "hood" : null }); f.small(t, 17.7, 19.1, 1.2); dormer(f, t, EAVE + 1.7, { w: 1.2, h: 1.6, back: 0.9 }); });
    if (water) {
      // The front on the water: a doorway of stone and a bowed gable over the middle.
      f.slab(TRIM, m - 2.2, m + 2.2, BASE, 3.4, 0.3, 0.75); f.arch(HOLE, m, 2, BASE, -0.4, 0.8); f.arch("paint #a5642f", m, 1.8, BASE, -0.6, 0.84); f.slab(TRIM, m - 1.7, m + 1.7, 3.4, 8, 0, 0.45); f.window(m, 4.9, 7.3, { w: 1.2, out: 0.45, top: "bow" });
      const c = [[m - 5.2, EAVE], [m + 5.2, EAVE], ...Array.from({ length: 13 }, (_, j) => [m + 4.6 * cos((j / 12) * PI), EAVE + 0.6 + 3.2 * sin((j / 12) * PI)])]; f.fan(OCHER, c, 0.3); f.band(TRIM, [c[1], ...c.slice(2), c[0]], 0.32, -1.6, 0.75); x.disc(f, TRIM, m, EAVE + 1.9, 1, 0.4); x.disc(f, "glass #6a7e8a", m, EAVE + 1.9, 0.7, 0.45); for (const j of [-2, 2]) f.lathe(TRIM, m + j, 0.35, [[EAVE + 0.8, 0.5], [EAVE + 1.8, 0.7], [EAVE + 2.6, 0.2]], 8);
    } else if (square) {
      const w = 6.4; f.slab(BEIGE, m - w, m + w, 3.9, EAVE - 0.8, 0, 0.4); for (const j of [-w, -w / 3, w / 3, w]) f.slab(TRIM, m + j - 0.4, m + j + 0.4, 3.9, EAVE - 0.8, 0.4, 0.65); for (const t of spread(3, m - w, m + w)) { for (const [z0, z1] of [[5, 7.5], [9, 11.4], [13, 15.3]]) f.window(t, z0, z1, { w: 1.35, out: 0.4, top: z0 > 8 && z0 < 10 ? "gable" : null }); f.small(t, 17.7, 19.1, 1.2, 0.4); } x.gable(f, BEIGE, m - w - 0.4, m + w + 0.4, EAVE, EAVE + 3.4, -2, 0.7); f.band(TRIM, [[m - w - 0.6, EAVE + 0.1], [m, EAVE + 3.6], [m + w + 0.6, EAVE + 0.1]], 0.25, 0.6, 1.1); f.lathe(TRIM, m, 0.7, [[EAVE + 0.6, 0.6], [EAVE + 1.6, 0.9], [EAVE + 2.4, 0.2]], 8); f.slab(TRIM, m - 1.8, m + 1.8, BASE, 3.4, 0.4, 1); f.arch(HOLE, m, 1.8, -1, 2.9, 1.05);
    }
  });
  const roof = [[EAVE, -0.6], [EAVE + 0.2, -0.6], [EAVE + 3.4, 1.9], [EAVE + 5.6, 7.4]]; g.roof(BLACK, ring, roof, { holes: courts });
  for (const c of courts) g.court(c, 0, EAVE + 5.6, "paint #b9654a", (f) => { for (const t of spread(Math.floor(f.long / 3.6), 0.6, f.long - 0.6)) for (const [z0, z1] of [[5, 7], [9, 11], [13, 15], [17.4, 19]]) f.small(t, z0, z1, 1.2); });
  for (const [u, v] of [[-17, 16], [20, 20], [2, 18.5], [-17.5, -4], [21.6, -4], [2, -3.2], [12, -23.5], [-8, -23.5]]) stack(x, IRON, u, v, EAVE + 5, EAVE + 7.8);
  // The two corner towers on the water.
  for (const u of [-19.4, 22.6]) {
    const v = -26, q = 3.8, body = [u - q, u + q, v - q, v + q]; for (const f of Object.values(x.box4(...body))) { f.panel(OCHER, 0, f.long, EAVE, 24.2); f.slab(TRIM, -0.3, f.long + 0.3, 24.2, 25, 0, 0.7); for (const t of [0.5, f.long - 0.5]) f.slab(TRIM, t - 0.5, t + 0.5, EAVE, 24.2, 0, 0.15); for (const j of [-1.1, 1.1]) f.small(f.long / 2 + j, 21.6, 23.6, 1.1); x.disc(f, DOME, f.long / 2, 26.7, 1.25, 0.35); x.disc(f, "glass #6a7e8a", f.long / 2, 26.7, 0.85, 0.4); f.box(DOME, f.long / 2, 2.5, 25.1, 26.6, -2, 0.33); }
    x.tiers(DOME, body, [[25, -0.5], [25.6, -0.2], [27, 0], [28.4, 0.7], [29.4, 1.8], [29.8, 2.5]]); x.turned(DOME, u, v, [[29.7, 1.5], [30.3, 1.3], [31.8, 1.1], [32, 1.7], [32.4, 1.6], [33, 0.8], [33.8, 0.5], [34.2, 0.75], [34.9, 0.5], [35.6, 0.12]], 10); s.bar(IRON, P(u, v, 35.4), P(u, v, 38.2), 0.1); s.bar(GOLD, P(u - 0.8, v, 37), P(u + 0.5, v, 37), 0.07, 0.5);
  }
  await k.save({ id: "old-parliament-house", name: "Old Parliament House", building: "r139295", source: SELF, credit: CREDIT, notes: `${NOTE} The ground floors of the courtyards are plain. Architects of the front on the water: Aron Johansson, 1911.` });
}

const DRAW = { wrangel, norstedts, archives, parliament }, asked = process.argv.slice(2);
for (const [name, draw] of Object.entries(DRAW)) if (!asked.length || asked.includes(name)) await draw();
