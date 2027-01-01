// Christ Church in Alexandria, Virginia, by James Wren (1767 to 1773), with its tower of 1818.
// The National Historic Landmark file and the Historic American Buildings Survey (VA-479) give the plan, the walls and the tower's width. Shapes and colors are from the open photos in SOURCES.md.
// `x` runs from the tower in the west to the altar window in the east and `y` to the north, in meters around the middle of the map's outline.
//   node site/scripts/art/alexandria-christ-church.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(); if (!out) throw new Error("Say where to save it.");
const BRICK = "brick #6f463a", TOWER = "brick #98553f", STONE = "stone #ece9e1", WHITE = "paint #f3f1ea", SLATE = "slate #454d55", GREEN = "paint #26352f", DARK = "stone #20262a", GLASS = "glass #4a5862", RED = "metal #a03a3c", ARCH = "brick #a5614a";
// Heights in meters from the laser scan, except the last two, which follow the photos: the walls, the roof's ridge, the square tower, its brick octagon, two white stages and the dome.
const WALL = 8.7, RIDGE = 14.1, SQUARE = 17.2, BRICKTOP = 22, FIRST = 25.9, SECOND = 28.6, DOME = 29.8;
const A = (-9.2 * Math.PI) / 180, P = ([x, y]) => [x * Math.cos(A) - y * Math.sin(A), x * Math.sin(A) + y * Math.cos(A)], V = (x, y, z) => [...P([x, y]), z];
const square = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], box = (m, x0, x1, y0, y1, z0, z1) => k.prism(m, square(x0, x1, y0, y1).map(P), z0, z1, { base: z0 > 0.05 });
const W = -6.4, E = 12.1, S = -7.75, N = 7.75, T0 = -12.2, TS = 2.5;

const key = (w, u, z, out = 0.1) => w.block(STONE, u - 0.14, u + 0.14, z - 0.05, z + 0.5, out);
const lower = (w, u) => { w.window(u, 1.5, 4, 1.25, { deep: 0.25, glass: GLASS, frame: WHITE, bars: 3, rows: 5, sill: 0.12 }); w.block(ARCH, u - 0.85, u + 0.85, 4, 4.32, 0.03); key(w, u, 4); }, upper = (w, u) => { w.window(u, 5.3, 7, 1.25, { arch: "round", deep: 0.25, glass: GLASS, frame: WHITE, bars: 3, rows: 4, hood: 0.03, hoodOf: ARCH, sill: 0.12 }); key(w, u, 7.62); };
const quoins = (w, u, side) => { for (let i = 0; i < 17; i++) { const z = 0.3 + i * 0.46, long = i % 2 ? 0.42 : 0.72; w.block(STONE, side > 0 ? u - long : u, side > 0 ? u : u + long, z, z + 0.42, 0.06); } };
// Long sides with five windows in two rows. The north side has a door in the middle.
for (const [a, b, north] of [[[W, S], [E, S], false], [[E, N], [W, N], true]]) { const w = k.wall(BRICK, P(a), P(b), -1, WALL); for (let i = 0; i < 5; i++) { const u = w.long * (0.1 + 0.2 * i); if (north && i === 2) { w.window(u, 0.2, 2.7, 1.4, { deep: 0.2, glass: GREEN, frame: WHITE, bars: 2 }); w.block(WHITE, u - 1.1, u + 1.1, 2.9, 3.3, 0.2); } else lower(w, u); upper(w, u); } quoins(w, 0, -1); quoins(w, w.long, 1); w.done(); }
// The east end with its tall window in three parts, under a broken gable.
{ const w = k.wall(BRICK, P([E, S]), P([E, N]), -1, WALL), m = w.long / 2; for (const u of [m - 4.9, m + 4.9]) { lower(w, u); upper(w, u); } quoins(w, 0, -1); quoins(w, w.long, 1);
  w.window(m, 2.1, 5.9, 1.25, { arch: "round", deep: 0.2, glass: DARK, frame: WHITE, bars: 1 }); for (const q of [-1, 1]) { w.window(m + q * 1.5, 2.1, 5.1, 0.75, { deep: 0.2, glass: DARK, frame: WHITE, bars: 1 }); for (const d of [0.92, 2.1]) w.block(WHITE, m + q * d - 0.17, m + q * d + 0.17, 2, 5.2, 0.16); w.block(WHITE, m + q * 1.52 - 0.9, m + q * 1.52 + 0.9, 5.2, 5.65, 0.22); k.bar(WHITE, w.p(m + q * 2.5, 5.75, 0.15), w.p(m + q * 0.75, 6.75, 0.15), 0.3, 0.22); }
  w.block(WHITE, m - 2.5, m + 2.5, 1.7, 2, 0.24); w.done(); }
// The west end: a door with a small gable on each side of the tower, and arched windows above.
for (const [y0, y1] of [[N, TS], [-TS, S]]) { const w = k.wall(BRICK, P([W, y0]), P([W, y1]), -1, WALL), m = w.long / 2; w.window(m, 0.2, 2.8, 1.35, { deep: 0.25, glass: GREEN, frame: WHITE, bars: 2, rows: 3 }); for (const q of [-1, 1]) w.block(STONE, m + q * 0.95 - 0.2, m + q * 0.95 + 0.2, 0, 3, 0.15); w.block(STONE, m - 1.3, m + 1.3, 3, 3.35, 0.2); k.bar(STONE, w.p(m - 1.35, 3.4, 0.1), w.p(m, 4.1, 0.1), 0.24, 0.2); k.bar(STONE, w.p(m, 4.1, 0.1), w.p(m + 1.35, 3.4, 0.1), 0.24, 0.2); upper(w, m); quoins(w, y0 === N ? 0 : w.long, y0 === N ? -1 : 1); w.done(); }

// The cornice with its small blocks, and the slate roof with four slopes.
const ring = square(W, E, S, N).map(P); k.molding(WHITE, ring, [[0, WALL - 0.55], [0.1, WALL - 0.5], [0.1, WALL - 0.25], [0.5, WALL - 0.1], [0.55, WALL + 0.15], [0, WALL + 0.2]]);
for (const [x0, y0, x1, y1] of [[W, S, E, S], [W, N, E, N], [E, S, E, N], [W, TS, W, N], [W, S, W, -TS]]) { const long = Math.hypot(x1 - x0, y1 - y0), n = Math.round(long / 0.6); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, [ox, oy] = y0 === y1 ? [0, Math.sign(y0) * 0.25] : [x0 === E ? 0.25 : -0.25, 0]; box(WHITE, x + ox - 0.14, x + ox + 0.14, y + oy - 0.14, y + oy + 0.14, WALL - 0.32, WALL - 0.1); } }
{ const o = 0.62, z = WALL + 0.17, a = V(W - o, S - o, z), b = V(E + o, S - o, z), c = V(E + o, N + o, z), d = V(W - o, N + o, z), r0 = V(W + 6.6, 0, RIDGE), r1 = V(E - 6.6, 0, RIDGE); k.quad(SLATE, a, b, r1, r0); k.quad(SLATE, c, d, r0, r1); k.tri(SLATE, b, c, r1); k.tri(SLATE, d, a, r0); k.bar(SLATE, r0, r1, 0.3, 0.14); }

// The square tower of 1818, in lighter brick, with green shutters.
const t = square(T0, W + 0.4, -TS, TS);
for (let s = 0; s < 4; s++) { if (s === 1) { const w = k.wall(TOWER, P(t[1]), P(t[2]), WALL - 1, SQUARE); w.done(); continue; } const w = k.wall(TOWER, P(t[s]), P(t[(s + 1) % 4]), -1, SQUARE), m = s === 3 ? w.long / 2 : s === 0 ? w.long / 2 - 0.3 : w.long / 2 + 0.3, shut = (z0, z1) => { for (const q of [-1, 1]) w.block(GREEN, m + q * 0.86 - 0.24, m + q * 0.86 + 0.24, z0, z1, 0.08); };
  if (s === 3) { w.window(m, 1.8, 4.1, 1.15, { deep: 0.2, glass: GLASS, frame: WHITE, bars: 3, rows: 5, sill: 0.12 }); shut(1.8, 4.1); w.window(m, 6.8, 8.6, 1.15, { arch: "round", deep: 0.2, glass: GLASS, frame: WHITE, bars: 3, rows: 4, sill: 0.12 }); shut(6.8, 8.8); w.window(m, 12, 13.8, 1.15, { deep: 0.2, glass: GLASS, frame: WHITE, bars: 3, rows: 4, sill: 0.12 }); shut(12, 13.8); } else w.rose(m, 12.4, 0.6, { deep: 0.15, glass: GREEN, frame: GREEN, spokes: 2, hood: 0.05 });
  w.done(); }
const low = t.map(P), crown = (z, big) => [[0, z - 0.6 * big], [0.12 * big, z - 0.55 * big], [0.12 * big, z - 0.3 * big], [0.42 * big, z - 0.1 * big], [0.45 * big, z + 0.1 * big], [0, z + 0.25 * big]];
k.molding(WHITE, low, crown(SQUARE, 1)); k.flat(SLATE, low, SQUARE + 0.24);
// Three eight-sided stages: brick with arched and round openings, then two of white wood, and a red dome.
const cx = (T0 + W + 0.4) / 2, oct = (r) => Array.from({ length: 8 }, (_, i) => P([cx + (r / Math.cos(Math.PI / 8)) * Math.cos(((i + 0.5) * Math.PI) / 4), (r / Math.cos(Math.PI / 8)) * Math.sin(((i + 0.5) * Math.PI) / 4)]));
const stage = (m, r, z0, z1, draw, big) => { const c = oct(r); for (let i = 0; i < 8; i++) { const w = k.wall(m, c[i], c[(i + 1) % 8], z0, z1); draw(w, w.long / 2); w.done(); } k.molding(WHITE, c, crown(z1, big)); return c; };
const a = stage(TOWER, 2.25, SQUARE + 0.2, BRICKTOP, (w, u) => { w.window(u, SQUARE + 0.6, SQUARE + 2.3, 0.9, { arch: "round", deep: 0.2, glass: GREEN, frame: WHITE, bars: 1, rows: 5, hood: 0.06, hoodOf: ARCH }); w.rose(u, BRICKTOP - 1.25, 0.36, { deep: 0.12, glass: GREEN, frame: ARCH, spokes: 2, hood: 0.06 }); for (const q of [0.12, w.long - 0.12]) w.block(TOWER, q - 0.12, q + 0.12, SQUARE + 0.2, BRICKTOP - 0.6, 0.08); }, 0.9); k.flat(RED, a, BRICKTOP + 0.22);
const b = stage(WHITE, 1.5, BRICKTOP + 0.2, FIRST, (w, u) => w.window(u, BRICKTOP + 0.5, BRICKTOP + 2.5, 0.72, { arch: "round", deep: 0.2, glass: GREEN, frame: WHITE, bars: 1, rows: 6 }), 0.75); k.skin(RED, [[oct(1.5), FIRST + 0.18], [oct(1.2), FIRST + 0.45]]);
const c = stage(WHITE, 1.15, FIRST + 0.2, SECOND, (w, u) => w.window(u, FIRST + 0.6, FIRST + 1.7, 0.5, { arch: "round", deep: 0.15, glass: GREEN, frame: WHITE, bars: 1, rows: 4 }), 0.6);
{ const n = 7, r = 1.28, h = DOME - SECOND; k.skin(RED, Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * (Math.PI / 2); return [oct(Math.max(0.02, r * Math.cos(q))), SECOND + 0.14 + (h - 0.14) * Math.sin(q)]; })); const [x, y] = P([cx, 0]); k.lathe("gold #c9a24a", x, y, [[0.05, DOME - 0.05], [0.2, DOME + 0.12], [0.22, DOME + 0.25], [0.05, DOME + 0.42]], 10); k.bar(DARK, [x, y, DOME + 0.4], [x, y, DOME + 1.4], 0.06, 0.06); k.bar(DARK, V(cx - 0.5, 0, DOME + 1.1), V(cx + 0.5, 0, DOME + 1.1), 0.05, 0.12); }
// The small white porch between the tower and the south door.
box(WHITE, W - 4.2, W, S + 1.2, -TS, -1, 0.35); for (const [x, y] of [[W - 4, S + 1.4], [W - 4, -TS - 0.3], [W - 2.1, S + 1.4]]) box(WHITE, x - 0.14, x + 0.14, y - 0.14, y + 0.14, 0.3, 3.1); box(WHITE, W - 4.4, W, S + 1, -TS, 3.1, 3.5); box(SLATE, W - 4.3, W, S + 1.1, -TS, 3.5, 3.62);
k.save(out);
