// Sights of Doi Inthanon National Park, in Thailand, as light 3D models: the King's and Queen's pagodas, the waterfalls Wachirathan and Mae Ya, and the shrine at the country's highest point.
// Outlines, stairs and streams are from OpenStreetMap. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file.
// Run after "npm run new", because the stairs and waterfalls rest on the map's ground: node site/scripts/art/doi-inthanon.mjs GITHUB_USERNAME
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/doi-inthanon/", import.meta.url), out = new URL("buildings/", place);
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320, wiki = (name) => `"${name}" on Wikimedia Commons`;

/** The same chance every time, so a new run changes nothing. */
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const { hills } = JSON.parse(readFileSync(new URL("scene.json", place))), { center } = JSON.parse(readFileSync(new URL("place.json", place)));
let sum = 0; const heights = hills.steps.map((s) => hills.low + (sum += s) / 10);
/** The map's ground at a place, in meters. */
function ground([lat, lon]) {
  const cell = (2 * hills.half) / (hills.across - 1), x = ((lon - center[1]) * KY * cos((center[0] * PI) / 180) + hills.half) / cell, y = (hills.half - (lat - center[0]) * KY) / cell, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (a, b) => heights[b * hills.across + a];
  return f(i, j) * (1 - u) * (1 - v) + f(i + 1, j) * u * (1 - v) + f(i, j + 1) * (1 - u) * v + f(i + 1, j + 1) * u * v;
}

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. */
function model([lat, lon]) {
  const corners = [], faces = new Map(), kx = KY * cos((lat * PI) / 180), of = (color) => faces.get(color) ?? faces.set(color, []).get(color);
  const put = ([e, n], up) => corners.push([e, up, n].map((v) => Math.round(v * 10))) - 1;
  const m = {
    /** A place on the map in meters east and north. */
    spot: ([a, b]) => [(b - lon) * kx, (a - lat) * KY],
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    circle: ([e, n], r, k = 12) => Array.from({ length: k }, (_, i) => [e + r * cos((i * 2 * PI) / k), n + r * sin((i * 2 * PI) / k)]),
    /** A box along a line, with its width to both sides. */
    along: ([x0, y0], [x1, y1], half) => { const l = Math.hypot(x1 - x0, y1 - y0), px = (-(y1 - y0) / l) * half, py = ((x1 - x0) / l) * half; return [[x0 - px, y0 - py], [x1 - px, y1 - py], [x1 + px, y1 + py], [x0 + px, y0 + py]]; },
    save(id, name, notes, replaces = []) {
      const models = new URL("../models/", out); mkdirSync(models, { recursive: true });
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces, notes }) + "\n");
      console.log(name, corners.length, "corners");
    },
  };
  return m;
}


const STONE = ["#77736b", "#7f7a70", "#706c65", "#88826f"], LEAF = ["#4c6b34", "#557539", "#446230", "#5f7f41"], WOOD = "#8a5433", PLANK = "#a08d74", POST = "#6f675b";
const pick = (list, r) => list[Math.floor(r() * list.length)];
/** A bush or tree crown: a lump with six sides. */
const bush = (m, r, [e, n], up, size) => { const c = pick(LEAF, r), low = m.circle([e, n], size * 0.55, 6), mid = m.circle([e, n], size, 6), top = m.circle([e, n], size * 0.45, 6); m.solid(low, up - size * 0.7, mid, up, c); m.solid(mid, up, top, up + size * 0.75, c); };

/** A tower with equal sides, from [height, radius, color] rings: each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { const ring = (r) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [c[0] + r * cos(a), c[1] + r * sin(a)]; }); for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ring(rings[i][1]), rings[i][0], ring(rings[i + 1][1]), rings[i + 1][0], rings[i][2]); };
/** An upright slab that faces out from the middle: a frame drawn as [sideways, up] corners, with a panel in it. */
function slab(m, c, angle, far, deep, shape, frame, panel, inset = 0.76) {
  const x = cos(angle), y = sin(angle), at = (r, u, z) => [c[0] + x * r - y * u, c[1] + y * r + x * u, z], n = shape.length, low = Math.min(...shape.map((p) => p[1])), mid = low + (Math.max(...shape.map((p) => p[1])) - low) * 0.42;
  m.face(shape.map(([u, z]) => at(far + deep, u, z)), frame);
  for (let i = 0; i < n; i++) { const [a, b] = [shape[i], shape[(i + 1) % n]]; m.face([at(far, ...a), at(far, ...b), at(far + deep, ...b), at(far + deep, ...a)], frame); }
  m.face(shape.map(([u, z]) => at(far, u, z)).reverse(), frame);
  if (panel) m.face(shape.map(([u, z]) => at(far + deep + 0.06, u * inset, mid + (z - mid) * inset)), panel);
}
/** A ball with eight sides. */
const ball = (m, c, up, r, color) => { const R = [[-1, 0.3], [-0.6, 0.8], [0, 1], [0.6, 0.8], [1, 0.3]]; for (let i = 0; i < 4; i++) m.solid(m.circle(c, r * R[i][1], 8), up + r * R[i][0], m.circle(c, r * R[i + 1][1], 8), up + r * R[i + 1][0], color); };
/** Stairs between two spots, with a wall and a ball on both sides. `zero` is the height of the model's spot. */
function stairs(m, AT, from, to, half, top, zero) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), kx = KY * cos((AT[0] * PI) / 180), earth = (q) => ground([AT[0] + q[1] / KY, AT[1] + q[0] / kx]) - zero, at = (t, off) => { const x = (to[0] - from[0]) / l, y = (to[1] - from[1]) / l; return [from[0] + x * t * l - y * off, from[1] + y * t * l + x * off]; }, foot = earth(from) + 0.2, n = Math.max(6, Math.round((top - foot) / 0.5));
  const up = (t) => foot + (top - foot) * t;
  for (let i = 0; i < n; i++) { const q = m.along(at(i / n, 0), at((i + 1) / n, 0), half); m.solid(q, Math.min(up(i / n), earth(at(i / n, 0))) - 2.5, q, up((i + 1) / n), i % 2 ? "#cdc6ba" : "#d8d2c7"); }
  for (const s of [-1, 1]) {
    const w = 0.35, a = at(0, s * (half + w)), b = at(1, s * (half + w)), q = m.along(a, b, w), z0 = up(0) + 1.3, z1 = up(1) + 1.3, low = foot - 4, [p0, p1, p2, p3] = q;
    m.face([[...p0, low], [...p1, low], [...p1, z1], [...p0, z0]], "#bdb8b0"); m.face([[...p2, low], [...p3, low], [...p3, z0], [...p2, z1]], "#bdb8b0"); m.face([[...p0, z0], [...p1, z1], [...p2, z1], [...p3, z0]], "#d8d2c7"); m.face([[...p3, low], [...p0, low], [...p0, z0], [...p3, z0]], "#bdb8b0");
    for (const t of [0, 0.5, 1]) { const c = at(t, s * (half + w)), post = m.circle(c, 0.75, 4); m.solid(post, up(t) - 1, post, up(t) + 1.9, "#c9c4bb"); ball(m, c, up(t) + 2.6, 0.75, "#aaa8a4"); }
  }
}
/** The silver umbrella on top: thin tiers that get smaller. */
const umbrella = (m, c, from, to, r) => { const n = 6; for (let i = 0; i < n; i++) { const y = from + ((to - from) * 0.8 * i) / n, k = r * (1 - i / (n + 0.6)); m.solid(m.circle(c, k, 8), y, m.circle(c, k * 0.55, 8), y + (to - from) * 0.09, "#c9ccd0"); } m.solid(m.circle(c, 0.16, 4), from, m.circle(c, 0.04, 4), to, "#d6d8da"); };

// The King's pagoda, Naphamethanidon: eight sides, brown tiles, three garlands and a golden lotus bud. It is 60 m high from the ground.
{
  const AT = [18.552101, 98.479828], m = model(AT), zero = ground(AT), c = [0, 0], N = 8, T = 0.2, BROWN = "#8a6250", DARK = "#66483b", LIGHT = "#9c725d", EARTH = "#b0643f";
  tower(m, c, N, T, [[-9, 25, DARK], [3.6, 24.6, LIGHT], [4.2, 25, LIGHT], [4.3, 25, DARK]]); tower(m, c, N, T, [[4.2, 18.6, DARK], [7.6, 18.2, LIGHT], [8.2, 18.6, LIGHT], [8.3, 18.6, DARK]]);
  tower(m, c, N, T, [[8.2, 10.4, BROWN], [12.6, 10.2, DARK], [13.4, 13, DARK], [14.6, 13.2, LIGHT], [15.4, 11.4, BROWN], [20.2, 9.1, LIGHT], [20.9, 9.9, DARK], [21.9, 9.2, BROWN], [26, 7.5, LIGHT], [26.7, 8.2, DARK], [27.6, 7.5, BROWN], [31, 6.1, LIGHT], [31.7, 6.7, DARK], [32.5, 6, BROWN], [36, 4.7, DARK], [37, 5.5, LIGHT], [39.4, 5.1, BROWN], [40.6, 3.6, BROWN]]);
  tower(m, c, N, T, [[40, 2.2, "#c99a2a"], [41.2, 2.9, "#d9aa32"], [43.5, 2.7, "#e0b23a"], [48, 1.7, "#d9aa32"], [54.4, 0.45, "#d9aa32"]]); umbrella(m, c, 53.8, 60, 1.25);
  // Lotus petals around the foot of the gold.
  for (let i = 0; i < N; i++) slab(m, c, T + (i * 2 * PI) / N, 3.9, 0.9, [[-1.6, 37.2], [1.6, 37.2], [1.7, 39.6], [0, 42], [-1.7, 39.6]], BROWN);
  const arch = (w, low, high) => [[-w, low], [w, low], [w, high - w * 0.75], [w * 0.62, high - w * 0.2], [0, high], [-w * 0.62, high - w * 0.2], [-w, high - w * 0.75]];
  // Terracotta scenes in arched frames stand around both walls. The stairs come up in the north.
  for (let i = 0; i < 16; i++) { const a = T + ((i + 0.5) * PI) / 8, north = Math.abs(((a - PI / 2 + 3 * PI) % (2 * PI)) - PI); if (north > 0.3) slab(m, c, a, 22.9, 2, arch(3.3, -2.5, 6.6), DARK, EARTH); }
  for (let i = 0; i < 8; i++) { const a = T + ((i + 0.5) * PI) / 4, north = Math.abs(((a - PI / 2 + 3 * PI) % (2 * PI)) - PI); if (north > 0.3) slab(m, c, a, 16.6, 1.8, arch(2.7, 4.3, 10.4), DARK, EARTH); }
  for (let i = 0; i < 4; i++) slab(m, c, T + (i * PI) / 2 , 9.6, 3.2, [[-2.8, 8.2], [2.8, 8.2], [2.8, 13], [0, 16.6], [-2.8, 13]], LIGHT, "#c39a45", 0.6);
  stairs(m, AT, m.spot([18.552619, 98.479667]), [-8, 22.6], 1.9, 8.2, zero);
  m.save("w192575495", "King's Pagoda", `Drawn in code by site/scripts/art/doi-inthanon.mjs. The outline and the stairs are from OpenStreetMap. The page in the height's source gives eight sides, three garlands and 60 m from the ground. The parts between, the terraces and the colors are estimated from "Chang Khoeng, Mae Chaem District, Chiang Mai 50270, Thailand - panoramio (1).jpg" and "Doi Inthanon NP3.JPG" on Wikimedia Commons.`, ["w334614090"]);
}

// The Queen's pagoda, Naphaphonphumisiri: twelve sides, violet tiles and four garlands. It is 55 m high from the lower terrace.
{
  const AT = [18.553389, 98.479365], m = model(AT), zero = ground(AT), c = [0, 0], N = 12, T = 0.1, VIOLET = "#9d97b0", DARK = "#5d5870", LIGHT = "#b4afc2", WALL = "#a8a2b4", EARTH = "#b8663d";
  tower(m, c, N, T, [[-9, 20, WALL], [3.3, 19.7, LIGHT], [4, 20.2, LIGHT], [4.1, 20.2, "#d5d0ca"]]); tower(m, c, N, T, [[4, 15, WALL], [6.6, 14.8, LIGHT], [7.2, 15.2, LIGHT], [7.3, 15.2, "#d5d0ca"]]);
  tower(m, c, N, T, [[7.2, 9.9, WALL], [11.4, 9.7, DARK], [12, 12.6, DARK], [13.2, 12.8, VIOLET], [14.4, 11, VIOLET], [19, 8.1, DARK], [19.8, 9, DARK], [20.6, 7.9, VIOLET], [22.6, 7.3, DARK], [23.3, 8.1, DARK], [24, 7.1, VIOLET], [26, 6.5, DARK], [26.7, 7.2, DARK], [27.3, 6.3, VIOLET], [29.2, 5.8, DARK], [29.9, 6.4, DARK], [30.5, 5.5, VIOLET], [39.6, 3.4, DARK], [40.4, 3.8, DARK], [41.2, 3, DARK], [41.6, 2.2, DARK]]);
  tower(m, c, N, T, [[41.2, 1.9, "#d3a52f"], [42.4, 2.6, "#dfb03a"], [44, 2.5, "#e4b840"], [47, 1.4, "#dfb03a"], [50.4, 0.4, "#dfb03a"]]); umbrella(m, c, 49.9, 55, 1.15);
  const gable = (w, low, high) => [[-w * 0.55, low], [w * 0.55, low], [w, low + (high - low) * 0.42], [0, high], [-w, low + (high - low) * 0.42]];
  // Terracotta scenes in pointed frames. The stairs come up from the square in the southeast.
  const STAIR = Math.atan2(-31, 14), far = (a) => Math.abs(((a - STAIR + 5 * PI) % (2 * PI)) - PI);
  for (let i = 0; i < 12; i++) { const a = T + (i * PI) / 6; if (far(a) > 0.3) slab(m, c, a, 18.2, 1.9, gable(3.7, -2, 6.2), LIGHT, EARTH, 0.74); }
  for (let i = 0; i < 12; i++) { const a = T + ((i + 0.5) * PI) / 6; if (far(a) > 0.3) slab(m, c, a, 13.4, 1.6, gable(2.8, 4, 9), LIGHT, EARTH, 0.74); }
  for (let i = 0; i < 4; i++) slab(m, c, STAIR + (i * PI) / 2, 9.2, 3.4, [[-2.7, 7.2], [2.7, 7.2], [2.7, 11.6], [0, 15], [-2.7, 11.6]], VIOLET, "#c9a24a", 0.6);
  stairs(m, AT, m.spot([18.552799, 98.479638]), [8.6, -17.9], 3.2, 7.2, zero);
  m.save("w24253060", "Queen's Pagoda", `Drawn in code by site/scripts/art/doi-inthanon.mjs. The outline and the stairs are from OpenStreetMap. The page in the height's source gives twelve sides, four garlands and 55 m from the lower terrace. The parts between, the terraces and the colors are estimated from "DoiIthanonChedi.jpg" and "Chedi Doi Inthanon Chiang Mai Thailand.jpg" on Wikimedia Commons.`, ["w334614091"]);
}

// The summit: a small shrine with the ashes of King Inthawichayanon, two mossy elephants, a white platform and a stone fence among tall trees.
{
  const AT = [18.5886208, 98.4873114], m = model(AT), r = chance(5), GRAY = "#8b887e", MOSS = "#7a7d5e", TILE = "#dfe3e2";
  // It faces the clearing in the southeast.
  const F = (-20 * PI) / 180, at = (f, s) => [f * cos(F) - s * sin(F), f * sin(F) + s * cos(F)], box = (f0, s0, f1, s1) => [at(f0, s0), at(f1, s0), at(f1, s1), at(f0, s1)], put = (q, a, b, color, top) => m.solid(q, a, q, b, color, top);
  put(box(-3, -4.6, 5.6, 4.6), -1.5, 0.45, "#c9cdcc", TILE); put(box(-3, -3.6, 3.2, 3.6), 0.4, 0.95, "#c9cdcc", TILE);
  const sq = (w) => box(-w, -w, w, w);
  for (const [a, w, b, v, color] of [[0.9, 1.25, 1.35, 1.25, MOSS], [1.35, 1.05, 1.8, 0.95, GRAY], [1.8, 0.75, 3.6, 0.72, GRAY], [3.6, 0.98, 3.8, 0.98, MOSS], [3.8, 0.85, 4.3, 0.66, GRAY], [4.3, 0.72, 4.45, 0.72, MOSS], [4.45, 0.6, 5.4, 0.3, GRAY], [5.4, 0.24, 6.5, 0.04, GRAY]]) m.solid(sq(w), a, sq(v), b, color);
  put(box(0.7, -0.45, 0.82, 0.45), 1.9, 3.3, "#d08a2e"); put(box(0.82, -0.25, 0.95, 0.25), 1.9, 2.9, "#b8433a");
  for (const s of [-1, 1]) { const S = s * 2.7; for (const f of [0.5, 1.6]) for (const o of [-0.35, 0.35]) put(box(f - 0.2, S + o - 0.2, f + 0.2, S + o + 0.2), 0.9, 1.7, MOSS); m.solid(box(0.1, S - 0.65, 2, S + 0.65), 1.6, box(0.3, S - 0.45, 1.8, S + 0.45), 2.7, MOSS); m.solid(box(1.8, S - 0.42, 2.6, S + 0.42), 1.9, box(1.9, S - 0.3, 2.5, S + 0.3), 2.9, MOSS); put(box(2.5, S - 0.14, 2.75, S + 0.14), 0.9, 2.3, MOSS); put(box(2.0, S - 0.7, 2.2, S + 0.7), 2, 2.65, "#6d7053"); }
  for (let i = 0; i < 7; i++) { const q = m.circle(at(2.7, (i - 3) * 0.42), 0.13, 5); m.solid(q, 0.95, q, 1.5 + r() * 0.25, pick(["#efece4", "#8a6a48", "#c9b48a"], r)); }
  for (const s of [-0.7, 0, 0.7]) { const q = m.circle(at(4.4, s), 0.28, 8); m.solid(q, 0.45, q, 0.85, "#4b4640"); }
  // The stone fence, open at the front.
  const posts = [[6.6, 2], [6.6, 5.6], [2, 5.6], [-3.6, 5.6], [-3.6, 0], [-3.6, -5.6], [2, -5.6], [6.6, -5.6], [6.6, -2]].map(([f, s]) => at(f, s));
  posts.forEach((p, i) => { const q = m.circle(p, 0.28, 4), t = m.circle(p, 0.05, 4); m.solid(q, -1, q, 1.3, GRAY); m.solid(m.circle(p, 0.36, 4), 1.3, t, 1.75, GRAY); if (i) for (const [a, b] of [[0.95, 1.1], [0.25, 0.4]]) { const l = m.along(posts[i - 1], p, 0.1); m.solid(l, a, l, b, GRAY); } });
  // Tall mossy trees behind and beside it. The front stays open, so the shrine shows.
  for (let i = 0; i < 26; i++) { const a = F + PI + (i / 25 - 0.5) * 4.1 + (r() - 0.5) * 0.12, d = 8.5 + r() * 9, p = [d * cos(a), d * sin(a)], high = 10 + r() * 6, t = 0.3 + r() * 0.25; m.solid(m.circle(p, t * 1.4, 6), -2, m.circle(p, t, 6), high * 0.7, pick(["#5b4a35", "#6b5a3e", "#57502f"], r)); for (let k = 0; k < 3; k++) bush(m, r, [p[0] + (r() - 0.5) * 3, p[1] + (r() - 0.5) * 3], high * (0.62 + 0.16 * k), 2.3 + r() * 1.2); }
  m.save("n2685095263", "Doi Inthanon Summit Shrine", `Drawn in code by site/scripts/art/doi-inthanon.mjs. The spot is from OpenStreetMap. The shrine of about 5.5 m, the elephants, the platform, the fence and the colors are estimated from the 2019 photos "Stupa of Inthawichayanon on Doi Inthanon ... IMG 05.jpg" and "IMG 01.jpg" on Wikimedia Commons. Its direction and the place of each tree are made up.`);
}

/** Rock and falling water as a sheet of quads. `columns` hold [east, north, up] corners from the pool to the top, and go from south to north. */
const sheet = (m, columns, color) => { for (let i = 0; i + 1 < columns.length; i++) for (let k = 0; k + 1 < columns[i].length; k++) m.face([columns[i][k], columns[i + 1][k], columns[i + 1][k + 1], columns[i][k + 1]], color(i, k)); };
const WATER = ["#f1f6f7", "#e3edf0", "#f8fbfb", "#d9e6ea"], BOULDER = ["#7a7168", "#8a7f73", "#6b645d", "#94877a"];
const boulder = (m, r, p, up, size) => { const n = 7, k = Array.from({ length: n }, () => 0.75 + r() * 0.4), ring = (f) => k.map((w, i) => [p[0] + size * f * w * cos((i * 2 * PI) / n), p[1] + size * f * w * sin((i * 2 * PI) / n)]), c = pick(BOULDER, r); m.solid(ring(0.85), up - size, ring(1), up + size * 0.1, c); m.solid(ring(1), up + size * 0.1, ring(0.5), up + size * 0.6, c); };

// Wachirathan: one wide white fall over a dark cliff, with thinner ones beside it in the north. The stream flows east.
{
  const AT = [18.542047, 98.598361], m = model(AT), r = chance(21), kx = KY * cos((AT[0] * PI) / 180), zero = ground(AT), earth = (e, n) => ground([AT[0] + n / KY, AT[1] + e / kx]) - zero, ROCK = ["#4e4a46", "#5b554f", "#45423f", "#676057"], MOSS = ["#5d7a35", "#6b8a3e", "#4f6b2f"];
  const across = Array.from({ length: 35 }, (_, i) => -34 + i * 2), high = (n) => (n < -8 ? 41 - (-8 - n) * 0.55 : n < 6 ? 36 : 36 - (n - 6) * 0.95), side = (n) => Math.max(0, (Math.abs(n) - 24) / 10);
  const columns = across.map((n) => {
    const H = high(n), front = -2 - 0.012 * n * n + (n > 6 ? -(n - 6) * 0.25 : 0), wob = () => (r() - 0.5) * 1.5, rows = [[5, -3], [2.5, 1], [1.4, 0.16], [0.6, 0.32], [-0.4, 0.48], [-1, 0.64], [-2, 0.8], [-3.4, 0.93], [-5.5, 1], [-12, 1.03], [-21, 1.05], [-31, 1]];
    return rows.map(([f, t], k) => { const e = front + f * (n > 8 ? 1.7 : 1) + (k > 1 && k < 9 ? wob() : 0), z = k === 0 ? -4 : k === 1 ? 0.3 : t * H + (k < 9 ? wob() * 0.8 : 0), g = earth(e, n), s = side(n); return [e, n, k > 9 ? Math.max(g - 2.5, z * (1 - s) + (g - 1.5) * s) : z * (1 - s) + Math.min(z, g + 1) * s]; });
  });
  sheet(m, columns, (i, k) => { const n = across[i] + 1; if (k > 7) return pick(LEAF, r); const wet = n > -6 - (8 - k) * 0.1 && n < 5 + (8 - k) * 0.35; if (wet) return pick(WATER, r); return k > 0 && r() < (n > 6 ? 0.42 : 0.14) ? pick(MOSS, r) : pick(ROCK, r); });
  // The thin falls: ribbons just in front of the rock.
  for (const [n, top, low, w] of [[-13, 7, 2, 0.5], [9, 7, 3, 0.6], [15, 6, 1, 0.9], [21, 6, 1, 0.8]]) { const i = across.findIndex((x) => x >= n), c = columns[i]; for (let k = low; k < top; k++) { const [a, b] = [c[k], c[k + 1]]; m.face([[a[0] + 1.1, a[1] - w, a[2]], [a[0] + 1.1, a[1] + w, a[2]], [b[0] + 1.1, b[1] + w * 0.8, b[2]], [b[0] + 1.1, b[1] - w * 0.8, b[2]]], pick(WATER, r)); } }
  // The pool, the spray and the boulders at its foot.
  { const q = Array.from({ length: 16 }, (_, i) => { const a = (i * 2 * PI) / 16; return [9 + 12 * cos(a), 1 + 13 * sin(a)]; }); m.solid(q, -8, q, 0.5, BOULDER[2], "#8fa8a4"); }
  for (let i = 0; i < 26; i++) { const a = -2 + (4 * i) / 25, d = 1 + r() * 0.35, p = [9 + 12.5 * d * cos(a), 1 + 13.5 * d * sin(a)]; boulder(m, r, p, Math.max(0.4, earth(...p) + 0.4), 1 + r() * 1.7); }
  // The stream runs on over boulders, between bushes.
  for (let i = 0; i < 44; i++) { const e = 20 + r() * 32, n = (r() - 0.5) * 22 + 6; boulder(m, r, [e, n], earth(e, n) + 0.3, 0.8 + r() * 1.6); }
  for (let i = 0; i < 36; i++) { const e = 8 + r() * 46, n = i % 2 ? 24 + r() * 14 : -20 - r() * 16, size = 1.6 + r() * 1.5; bush(m, r, [e, n], earth(e, n) + size * 0.7, size); }
  // Forest above and beside the cliff.
  for (let i = 0; i < 90; i++) { const n = -38 + r() * 76, e = Math.abs(n) > 27 ? -24 + r() * 30 : -10 - r() * 18, k = Math.max(0, Math.min(34, Math.round((n + 34) / 2))), c = columns[k], z = Math.abs(n) > 33 ? earth(e, n) : c.reduce((b, q) => (Math.abs(q[0] - e) < Math.abs(b[0] - e) ? q : b))[2], size = 2.4 + r() * 2; bush(m, r, [e, n], z + size * 0.9, size); }
  m.save("n1268227488", "Wachirathan Waterfall", `Drawn in code by site/scripts/art/doi-inthanon.mjs. The spot and the way the stream flows are from OpenStreetMap. The main drop of about 36 m, the width, the side falls, the rock and the colors are estimated from "Wachirathan Falls, Doi Inthanon.jpg", "Wachirathan Falls 2026.jpg" and "Chiang Mai - Wachirathan Falls (Tat Khong Yong) (2019) - IMG 04.jpg" on Wikimedia Commons. Published heights differ, up to 80 m for all of its parts together. Where each tree and boulder stands is made up.`);
}

// Mae Ya: water that spreads out like a fan over many small steps. It lies on the map's own slope and flows east.
{
  const AT = [18.440581, 98.592463], m = model(AT), r = chance(31), kx = KY * cos((AT[0] * PI) / 180), zero = ground(AT), earth = (e, n) => ground([AT[0] + n / KY, AT[1] + e / kx]) - zero, ROCK = ["#6f665c", "#7f7467", "#5f5850", "#8c8072"];
  const STEPS = 20, TOP = -104, FOOT = 18, N = 36, half = (t) => 9 + 37 * t ** 0.85, mid = (t) => -3 * Math.sin(t * 3);
  const columns = Array.from({ length: N + 1 }, (_, i) => {
    const u = (i / N) * 2 - 1, c = [];
    for (let k = 0; k <= STEPS; k++) {
      const t = 1 - k / STEPS, e = TOP + (FOOT - TOP) * t + (Math.abs(u) > 0.99 ? 0 : 2 * sin(i * 0.55 + k * 1.7) + 1.1 * sin(i * 1.35 - k * 2.3)) + (r() - 0.5) * 0.9, n = mid(t) + u * half(t), bulge = (1 - u * u) * 4.5 + 0.3, z = earth(e, n) * (Math.abs(u) > 0.99 ? 1 : 0.7) + (Math.abs(u) > 0.99 ? -2 : earth(e, mid(t)) * 0.3 + bulge), next = TOP + (FOOT - TOP) * (1 - (k + 1) / STEPS);
      if (!k) c.push([e + 0.5, n, z - 6]);
      c.push([e, n, z + (r() - 0.5) * 0.5]);
      if (k < STEPS) { const g = earth(next, n) * 0.7 + earth(next, mid(t)) * 0.3 + bulge; c.push([e - 1.2 - r(), n, Math.abs(u) > 0.99 ? earth(e, n) - 1.5 : z + (g - z) * 0.88]); }
    }
    return c;
  });
  const patch = Array.from({ length: 40 }, () => Array.from({ length: 60 }, () => r()));
  sheet(m, columns, (i, k) => { const u = Math.abs(((i + 0.5) / N) * 2 - 1), dry = patch[i >> 1][k >> 1]; return u > 0.86 || dry < (u > 0.6 ? 0.5 : 0.17) ? (dry < 0.06 ? pick(LEAF, r) : pick(ROCK, r)) : pick(WATER, r); });
  // Boulders in the stream below, the tree that stands in the fall, and the forest on both sides.
  for (let i = 0; i < 46; i++) { const e = 20 + r() * 30, n = -4 - (e - 20) * 0.45 + (r() - 0.5) * 62; boulder(m, r, [e, n], earth(e, n) + 1.2, 1.2 + r() * 2.2); }
  { const p = [8, -13], z = earth(...p) + 3; m.solid(m.circle(p, 0.4, 6), z - 3, m.circle(p, 0.25, 6), z + 5, "#5b4a35"); for (const [x, y, h, w] of [[0, 0, 7, 3], [2, 1.5, 6, 2.2], [-1.8, -1.6, 6.2, 2.3]]) bush(m, r, [p[0] + x, p[1] + y], z + h, w); }
  for (let i = 0; i < 130; i++) { const t = r(), s = i % 2 ? 1 : -1, e = TOP - 6 + (FOOT - TOP + 6) * t, n = mid(t) + s * (half(t) + 2 + r() * 15), size = 2.6 + r() * 2.2; bush(m, r, [e, n], earth(e, n) + size, size); }
  m.save("n2262154851", "Mae Ya Waterfall", `Drawn in code by site/scripts/art/doi-inthanon.mjs. The spot and the way the stream flows are from OpenStreetMap, and the slope is the map's own ground: about 100 m from top to foot. The fan of steps, its width and the colors are estimated from "Mae Ya waterfall 09.22.jpg" and "Mae Ya Waterfall - 28 Feb 2026.jpg" on Wikimedia Commons. Published heights differ widely, from 40 to 260 m. Where each step, tree and boulder is, is made up.`);
}
