// Temples of Nan, in Thailand, as light 3D models: Wat Phumin, Wat Phra That Chae Haeng, Wat Phra That Chang Kham, Wat Ming Muang, and the walking Buddha of Wat Phra That Khao Noi.
// Spots and outlines are from OpenStreetMap where it has them. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file.
// Run after "npm run new", because the models rest on the map's ground: node site/scripts/art/nan.mjs GITHUB_USERNAME
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/nan/", import.meta.url), out = new URL("buildings/", place);
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320;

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
    /** `from` is another spot to measure from, as meters east, north and up. The builder presses whatever is lower than its spot onto the ground, so a model on a slope starts at the foot. */
    save(id, name, notes, replaces = [], [fe, fn, fu] = [0, 0, 0]) {
      const put = corners.map(([e, up, n]) => [e - Math.round(fe * 10), up - Math.round(fu * 10), n - Math.round(fn * 10)]);
      const models = new URL("../models/", out); mkdirSync(models, { recursive: true });
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: id, by, at: [Math.round((lat + fn / KY) * 1e6) / 1e6, Math.round((lon + fe / kx) * 1e6) / 1e6], corners: put.flatMap((c, i) => c.map((n, k) => n - (put[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces, notes }) + "\n");
      console.log(name, corners.length, "corners");
    },
  };
  return m;
}

/** A tower with equal sides, from [height, radius, color] rings: each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { const ring = (r) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [c[0] + r * cos(a), c[1] + r * sin(a)]; }); for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ring(rings[i][1]), rings[i][0], ring(rings[i + 1][1]), rings[i + 1][0], rings[i][2]); };
/** A ball with eight sides. */
const ball = (m, c, up, r, color) => { const R = [[-1, 0.3], [-0.6, 0.8], [0, 1], [0.6, 0.8], [1, 0.3]]; for (let i = 0; i < 4; i++) m.solid(m.circle(c, r * R[i][1], 8), up + r * R[i][0], m.circle(c, r * R[i + 1][1], 8), up + r * R[i + 1][0], color); };

const GOLD = "#d2a22c", BRIGHT = "#e2b843", DEEP = "#b58722", WHITE = "#ece9e2", SHADE = "#d6d2c9", TILE = "#b5633a", DARK = "#7c3f28";

/** Things drawn along an axis: `u` runs along it, `v` to its left. */
function axis(m, c, turn) {
  const x = cos(turn), y = sin(turn), at = (u, v, z) => [c[0] + x * u - y * v, c[1] + y * u + x * v, z];
  const a = {
    at,
    /** A shape seen from the end, as [v, up] corners counterclockwise, pulled along the axis. */
    prism(shape, u0, u1, color, end = color) { const n = shape.length; for (let i = 0; i < n; i++) { const p = shape[i], q = shape[(i + 1) % n]; m.face([at(u1, ...p), at(u0, ...p), at(u0, ...q), at(u1, ...q)], color); } m.face(shape.map((p) => at(u1, ...p)), end); m.face(shape.map((p) => at(u0, ...p)).reverse(), end); },
    box: (u0, u1, v0, v1, low, high, color, topColor = color) => m.solid([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(u, v).slice(0, 2)), low, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(u, v).slice(0, 2)), high, color, topColor),
    /** A thin horn that leans out from a roof's corner. */
    horn(u, v, z, du, dv, high, color) { const w = 0.16, p = [[-w, -w], [w, -w], [w, w], [-w, w]], ring = (k, s) => p.map(([e, n]) => at(u + du * k + e * s, v + dv * k + n * s).slice(0, 2)); m.solid(ring(0, 1.5), z - 0.3, ring(1, 1), z + high * 0.45, color); m.solid(ring(1, 1), z + high * 0.45, ring(0.6, 0.2), z + high, color); },
    /** A roof in two steps on each side, with trimmed ends and horns. `half` is its half length, `w` how far the eaves reach. */
    roof({ u0, u1, w, ridge, eave, tile, trim, horn = trim, out = [1, 1] }) {
      const k = ridge - eave, mid = [w * 0.56, ridge - k * 0.66], low = [w, eave], start = [w * 0.5, ridge - k * 0.68];
      const sheet = ([v0, z0], [v1, z1], t, s) => { const q = [[v0, z0], [v0, z0 - t], [v1, z1 - t], [v1, z1]]; return s > 0 ? q : q.map(([v, z]) => [-v, z]).reverse(); };
      for (const s of [1, -1]) {
        a.prism(sheet([0, ridge], mid, 0.3, s), u0, u1, tile); a.prism(sheet(start, low, 0.3, s), u0, u1, tile);
        for (const [u, o] of [[u0, out[0]], [u1, out[1]]]) if (o) { a.prism(sheet([0, ridge + 0.22], [mid[0], mid[1] + 0.2], 0.62, s), u - 0.24, u + 0.24, trim); a.prism(sheet([start[0], start[1] + 0.2], [low[0], low[1] + 0.2], 0.55, s), u - 0.24, u + 0.24, trim); const d = u === u0 ? -1 : 1; a.horn(u, s * low[0], low[1], d * 0.1, s * 0.5, 1.1, horn); a.horn(u, s * mid[0], mid[1], d * 0.1, s * 0.4, 0.9, horn); }
      }
      a.prism([[-0.2, ridge - 0.1], [0.2, ridge - 0.1], [0.2, ridge + 0.3], [-0.2, ridge + 0.3]], u0, u1, trim);
      for (const [u, d, o] of [[u0, -1, out[0]], [u1, 1, out[1]]]) if (o) a.horn(u, 0, ridge + 0.2, d * 0.7, 0, 2, horn);
    },
    /** The wall under a gable, up to its roof. */
    gable(u, d, w, ridge, eave, color) { const k = ridge - eave, z = ridge - 0.35, p = [[-w * 0.8, eave + k * 0.12], [w * 0.8, eave + k * 0.12], [w * 0.54, z - k * 0.64], [0, z], [-w * 0.54, z - k * 0.64]], q = p.map(([v, h]) => at(u, v, h)); m.face(d > 0 ? q : q.reverse(), color); },
    /** A flat picture on an end wall, such as a door, as [v, up] corners. */
    panel(u, d, shape, color) { const q = shape.map(([v, h]) => at(u, v, h)); m.face(d > 0 ? q : q.reverse(), color); },
    /** A window on a long wall. */
    window(u, v, s, half, low, high, color) { const q = [at(u + half, v, low), at(u - half, v, low), at(u - half, v, high), at(u + half, v, high)]; m.face(s > 0 ? q : q.reverse(), color); },
  };
  return a;
}
const pick = (list, r) => list[Math.floor(r() * list.length)];
const tree = (m, c, r, up, color = "#4f7038") => { const p = m.circle(c, 0.12, 4); m.solid(p, up - 1.6, p, up, "#6a5238"); ball(m, c, up + r * 0.6, r, color); };

// Wat Phumin: a hall in the shape of a cross, with a door on each side and a gold spire in the middle. Two nagas run under it from north to south, with their heads at the main door in the north.
{
  const m = model([18.774571, 100.771613]), T = (93.5 * PI) / 180, long = axis(m, [0, 0], T), wide = axis(m, [0, 0], T - PI / 2), EDGE = "#e6e2da", HORN = "#c89a35", GILT = "#b8953f";
  long.box(-19, 19, -18, 18, -3, 0.5, SHADE, "#a9705a"); long.box(-14.2, 14.2, -7.4, 7.4, 0.4, 1.7, WHITE); wide.box(-14.2, 14.2, -7.4, 7.4, 0.4, 1.7, WHITE);
  for (const a of [long, wide]) {
    a.box(-12.6, 12.6, -5.7, 5.7, 1.6, 5.45, WHITE);
    for (const [half, w, ridge, eave] of [[13.4, 7.3, 12, 4.9], [9.6, 7.3, 13, 5.5], [5.6, 7.3, 14, 6.1]]) a.roof({ u0: -half, u1: half, w, ridge, eave, tile: TILE, trim: EDGE, horn: HORN });
    for (const d of [1, -1]) {
      a.gable(d * 12.62, d, 7.1, 12, 4.9, WHITE); a.panel(d * 12.7, d, [[-3.1, 8.3], [3.1, 8.3], [0, 11.6]], GILT);
      for (const v of [-2.6, 2.6]) a.panel(d * 12.7, d, [[v - 0.35, 1.7], [v + 0.35, 1.7], [v + 0.35, 8.3], [v - 0.35, 8.3]], GILT);
      // The porch over each door, stacked like a crown.
      const u = d * 13.3, c = a.at(u, 0).slice(0, 2), sq = [[0, 1.75], [0, 1.75], [0, 0]]; a.box(Math.min(d * 12.5, d * 14.2), Math.max(d * 12.5, d * 14.2), -1.75, 1.75, 0.5, 4.6, WHITE); a.panel(d * 14.25, d, [[-0.85, 0.9], [0.85, 0.9], [0.85, 3.9], [-0.85, 3.9]], "#5b2a22");
      for (let i = 0; i < 6; i++) { const h = 2.15 - i * 0.33; a.box(u - h * 0.55, u + h * 0.55, -h, h, 4.5 + i * 0.52, 4.86 + i * 0.52, i % 2 ? GILT : "#8d6b34"); } tower(m, c, 4, T, [[7.6, 0.35, GOLD], [9, 0.04, GOLD]]);
      for (let i = 0; i < 5; i++) a.box(Math.min(d * (14.2 + i * 0.5), d * (14.7 + i * 0.5)), Math.max(d * (14.2 + i * 0.5), d * (14.7 + i * 0.5)), -1.6, 1.6, -1, 1.5 - i * 0.24, "#b08a78");
      for (const u2 of [7.6, 10.6]) for (const s of [1, -1]) a.window(d * u2, s * 5.75, s, 0.4, 3, 4.3, "#5a4636");
    }
  }
  tower(m, [0, 0], 8, T, [[13.6, 1, WHITE], [14.6, 0.8, GOLD], [15.4, 0.95, GOLD], [15.8, 0.45, GOLD], [17, 0.3, BRIGHT], [19.4, 0.04, GOLD]]); for (const [z, k] of [[16.6, 0.75], [17.4, 0.55], [18.1, 0.38]]) tower(m, [0, 0], 8, T, [[z, k, BRIGHT], [z + 0.25, k * 0.6, BRIGHT]]);
  // The nagas: bodies in waves, heads up in the north and tails up in the south.
  for (const s of [1, -1]) {
    const v = s * 2.5, wave = (u) => 1.5 + 0.55 * sin(u * 1.5); for (let u = 14.4; u < 22; u += 0.6) for (const d of [1, -1]) long.box(Math.min(d * u, d * (u + 0.6)), Math.max(d * u, d * (u + 0.6)), v - 0.4, v + 0.4, -1, wave(u) - (u - 14) * 0.06, u % 1.2 < 0.6 ? WHITE : "#cfc6b5");
    long.box(21.6, 22.6, v - 0.45, v + 0.45, -1, 3.2, "#57564f"); long.horn(22.3, v, 3, 0.7, 0, 2, "#8a7a50"); long.box(22, 23.2, v - 0.35, v + 0.35, 2.4, 3.3, "#6b6a60"); for (let i = 0; i < 3; i++) long.horn(-22 - i * 0.7, v, 1 + i * 0.3, -0.9, 0, 1.9, WHITE);
    // White lions guard the main door.
    const l = long.at(20.4, s * 5).slice(0, 2); m.solid(m.circle(l, 1.1, 4), -1, m.circle(l, 1.1, 4), 1.5, WHITE); m.solid(m.circle(l, 0.85, 8), 1.5, m.circle(l, 0.5, 8), 3.6, WHITE); ball(m, l, 4.1, 0.65, WHITE);
  }
  for (const [u, v] of [[24, 9], [24, -9], [25, 13], [25, -13], [-23, 9], [-23, -9], [10, 21], [10, -21]]) tree(m, long.at(u, v).slice(0, 2), 1.2, 1.9);
  m.save("w246657153", "Wat Phumin", `Drawn in code by site/scripts/art/nan.mjs. OpenStreetMap has the temple's wall and paths, but not the hall. The hall stands between the mapped paths, where geotagged photos show it. Its size (about 27 m long each way, 14 m to the ridge) and colors are estimated from "2013 Wat Phumin Nan.jpg", "Wat Phumin, Nan.jpg" and "Wat Phumin 2018-07-30 (01).jpg" on Wikimedia Commons.`);
}

/** A hall with its long side along the axis and roofs that step down toward both ends. */
function hall(a, { half, w, wall, steps, base, tile, trim, horn, white, front, door, pillars }) {
  a.box(-half - 1.4, half + 1.4, -w - 0.9, w + 0.9, -4, base, SHADE); a.box(-half, half, -w * 0.8, w * 0.8, base, steps[0][2] + (steps[0][1] - steps[0][2]) * 0.05, white);
  for (const [h, ridge, eave] of steps) a.roof({ u0: -h, u1: h, w, ridge, eave, tile, trim, horn });
  const [, ridge, eave] = steps[0];
  for (const d of [1, -1]) { a.gable(d * (half + 0.02), d, w * 0.97, ridge, eave, front); a.panel(d * (half + 0.08), d, [[-1.1, base], [1.1, base], [1.1, base + 3.3], [0, base + 4.3], [-1.1, base + 3.3]], door); for (let i = 0; i < 4; i++) a.box(Math.min(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), Math.max(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), -2, 2, -3, base - 0.25 - i * 0.28, "#b9aea2"); if (pillars) for (const v of [-0.7, -0.25, 0.25, 0.7]) { const p = m0(a, d * (half + 0.9), v * w); a.m.solid(p, base, p, eave + (ridge - eave) * 0.2, pillars); } }
  for (let u = -half + 2.6; u <= half - 2.4; u += 3.6) for (const s of [1, -1]) a.window(u, s * (w * 0.8 + 0.05), s, 0.55, base + 1.2, base + 3.2, "#6a3a28");
}
const m0 = (a, u, v) => a.m.circle(a.at(u, v).slice(0, 2), 0.38, 8);

// Wat Phra That Chae Haeng: a golden chedi on square steps, with a long hall beside it in the south.
{
  const AT = [18.758281, 100.791697], m = model(AT), T = (-1.8 * PI) / 180, Q = Math.SQRT2;
  tower(m, [0, 0], 4, T, [[-4, 9.8 * Q, SHADE], [1.2, 9.8 * Q, GOLD], [5.2, 9.4 * Q, BRIGHT], [5.8, 9.7 * Q, GOLD], [6.4, 8.8 * Q, GOLD], [7.6, 8.2 * Q, BRIGHT], [8, 8.5 * Q, GOLD], [8.5, 7.2 * Q, GOLD], [9.8, 6.9 * Q, BRIGHT], [10.2, 7.1 * Q, GOLD], [10.6, 6 * Q, GOLD]]);
  tower(m, [0, 0], 8, T, [[10.4, 6.4, DEEP], [11.4, 6.1, BRIGHT], [11.8, 6.3, GOLD], [12.4, 5.4, DEEP], [13.4, 5.1, BRIGHT], [13.8, 5.3, GOLD], [14.4, 4.3, GOLD]]);
  tower(m, [0, 0], 16, T, [[14.2, 4.3, GOLD], [15.2, 4.2, BRIGHT], [15.7, 3.6, DEEP], [16.8, 4, GOLD], [17.6, 3.3, DEEP], [18.8, 3.6, GOLD], [19.6, 2.9, DEEP], [20.8, 3.2, GOLD], [21.6, 2.6, DEEP], [22.6, 2.85, GOLD], [23.4, 2.3, GOLD], [25.6, 1.9, BRIGHT], [26, 2.05, GOLD], [26.6, 1.4, GOLD]]);
  for (let i = 0; i < 9; i++) tower(m, [0, 0], 12, T, [[26.5 + i * 0.95, 1.4 - i * 0.12, i % 2 ? BRIGHT : GOLD], [27.45 + i * 0.95, 1.15 - i * 0.11, GOLD]]); tower(m, [0, 0], 8, T, [[35, 0.34, GOLD], [42.4, 0.1, GOLD], [42.6, 0.34, BRIGHT], [43, 0.2, BRIGHT], [45, 0.03, GOLD]]);
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = [8.7 * x, 8.7 * y]; tower(m, c, 8, T, [[6, 0.9, GOLD], [7.4, 0.7, BRIGHT], [8, 0.35, GOLD], [10.6, 0.03, GOLD]]); }
  // A low white wall with leaf-shaped tops.
  for (const [p, q] of [[[-13, 13], [13.2, 12.4]], [[13.2, 12.4], [12.4, -14]], [[-13, 13], [-13.9, -14.2]]]) { const w = m.along(p, q, 0.25); m.solid(w, -4, w, 1.7, WHITE); const l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], d = [((q[0] - p[0]) / l) * 0.7, ((q[1] - p[1]) / l) * 0.7]; m.solid(m.along([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], 0.2), 1.7, m.along([c[0] - d[0] * 0.1, c[1] - d[1] * 0.1], [c[0] + d[0] * 0.1, c[1] + d[1] * 0.1], 0.1), 2.7, WHITE); } }
  const a = axis(m, [6.7, -24.7], T); a.m = m; hall(a, { half: 16.6, w: 7, base: 1.2, steps: [[17.6, 10.6, 4.2], [12.6, 11.8, 4.8], [7.4, 13, 5.4]], tile: "#8a4a34", trim: "#e2ded6", horn: "#dcd7cc", white: WHITE, front: WHITE, door: "#7b3524" });
  for (const d of [1, -1]) a.panel(d * 16.72, d, [[-2.4, 6.2], [2.4, 6.2], [0, 9.4]], "#b98a72");
  // The low cloister around it, on the map's outlines.
  for (const [u0, u1, v0, v1] of [[-17.1, 6.8, 19.7, 24.6], [-21.7, -17.2, -0.1, 24.6], [14.2, 27.1, 14.6, 26.8]]) {
    const deep = v1 - v0 > u1 - u0, b = axis(m, [(u0 + u1) / 2, (v0 + v1) / 2], T + (deep ? PI / 2 : 0)), l = Math.max(u1 - u0, v1 - v0) / 2, w = Math.min(u1 - u0, v1 - v0) / 2;
    b.box(-l, l, -w * 0.85, w * 0.85, -4, 3, WHITE); b.roof({ u0: -l - 0.3, u1: l + 0.3, w: w + 0.5, ridge: 3.6 + w * 0.7, eave: 2.9, tile: "#8a4a34", trim: "#e2ded6", out: [1, 1] }); for (const d of [1, -1]) b.gable(d * (l + 0.02), d, w, 3.6 + w * 0.7, 2.9, WHITE);
  }
  m.save("w652907726", "Wat Phra That Chae Haeng", `Drawn in code by site/scripts/art/nan.mjs. The outlines of the chedi and the hall are from OpenStreetMap. The chedi's height of about 45 m is estimated from its outline and "Phra That Chae Haeng.jpg" on Wikimedia Commons. A travel page says 55.5 m, which doesn't fit the photos. The steps, the hall and the colors are estimated from "Wat Phra That Chae Haeng Nan 0589.jpg" too. The low cloister's heights are estimated.`, ["w652907727", "w652907724", "w652907723", "w652907725"]);
}

// Wat Phra That Chang Kham: a golden chedi carried by stone elephants, with two halls in the south that face the street.
{
  const AT = [18.776405, 100.772054], m = model(AT), T = (98 * PI) / 180, Q = Math.SQRT2, STONE = "#8f8c84", OLD = "#6f6d67", chedi = axis(m, [0, 0], T);
  tower(m, [0, 0], 4, T, [[-3, 9.8 * Q, STONE], [1.4, 9.8 * Q, OLD], [1.5, 7.9 * Q, STONE], [5, 7.6 * Q, STONE], [5.4, 8 * Q, STONE], [6, 6.6 * Q, GOLD], [8, 6.2 * Q, BRIGHT], [8.4, 6.6 * Q, GOLD], [9, 5.2 * Q, GOLD]]);
  tower(m, [0, 0], 16, T, [[8.8, 5.7, GOLD], [9.8, 5.3, BRIGHT], [10.2, 5.5, GOLD], [10.8, 4.8, GOLD], [11.8, 4.5, BRIGHT], [12.2, 4.7, GOLD], [12.8, 3.9, GOLD], [13.6, 3.6, BRIGHT], [14, 3.8, GOLD], [14.6, 3, GOLD], [17.2, 2.5, GOLD], [20, 2.2, BRIGHT], [20.8, 2.3, GOLD], [21.4, 1.6, GOLD], [22.6, 1.5, BRIGHT], [23, 1.1, GOLD]]);
  for (let i = 0; i < 8; i++) tower(m, [0, 0], 12, T, [[23 + i * 0.8, 1.15 - i * 0.09, i % 2 ? BRIGHT : GOLD], [23.8 + i * 0.8, 0.95 - i * 0.085, GOLD]]); tower(m, [0, 0], 8, T, [[29.2, 0.28, GOLD], [32, 0.12, GOLD], [32.2, 0.4, BRIGHT], [35, 0.03, GOLD]]);
  // Elephants look out from the wall: six on each side, with a head, ears, tusks and a trunk.
  for (let k = 0; k < 4; k++) { const a = axis(m, [0, 0], T + (k * PI) / 2); for (let i = 0; i < 6; i++) { const v = -6.6 + i * 2.64; a.box(7.4, 9, v - 0.75, v + 0.75, 1.5, 3.9, STONE); const c = a.at(9.1, v).slice(0, 2); ball(m, c, 3.7, 0.85, OLD); a.box(9.5, 9.95, v - 0.22, v + 0.22, 1.5, 3.5, OLD); for (const s of [1, -1]) { a.box(8.7, 8.9, v + s * 0.95 - 0.3, v + s * 0.95 + 0.3, 3, 4.2, OLD); a.box(9.6, 10.4, v + s * 0.42 - 0.07, v + s * 0.42 + 0.07, 2.9, 3.1, WHITE); } a.box(8, 8.25, v - 0.8, v + 0.8, 3.7, 4, GOLD); } }
  const left = axis(m, [3.6, -28.5], T); left.m = m; hall(left, { half: 12.6, w: 7, base: 1.1, steps: [[13.8, 9.8, 4.2], [9.8, 10.8, 4.7], [5.6, 11.8, 5.2]], tile: "#b0532f", trim: "#8d6b34", horn: GOLD, white: WHITE, front: "#b8953f", door: "#6b2c20", pillars: WHITE });
  const right = axis(m, [27.5, -26], T); right.m = m; hall(right, { half: 13.2, w: 8, base: 1.6, steps: [[15, 14.4, 7.4], [10.6, 15.4, 8]], tile: "#a5492e", trim: "#8c5a44", horn: "#a99a80", white: "#e3dccd", front: "#c08a6c", door: "#5f2a20", pillars: GOLD });
  for (const [u, v] of [[-15.5, 12], [-15.5, 8], [-15.5, -10], [-15.5, -14]]) tree(m, left.at(u, v).slice(0, 2), 1.3, 2);
  m.save("w1489166430", "Wat Phra That Chang Kham", `Drawn in code by site/scripts/art/nan.mjs. The chedi's outline is from OpenStreetMap. Where the two halls stand is from the temple's own plan, in "Wat Phra That Chang Kham Woravihan - plattegrond P1020407.jpg". The sizes (the chedi about 35 m high), the elephants and the colors are estimated from "Wat Phra That Chang Kham.jpg", "Wat Phra That Chang Kham, bôt, chedi et viharn, Nan.jpg" and "Nan wat chang kham.jpg", all on Wikimedia Commons.`);
}

// Wat Ming Muang: a white hall covered in stucco, with the open shrine of the city pillar in front of it in the east.
{
  const AT = [18.774845, 100.769092], m = model(AT), STUCCO = "#dcdcd8", PALE = "#efefec", GRAY = "#b9bab8", a = axis(m, [-9.5, 0], 0); a.m = m;
  a.box(-16.4, 15, -8.4, 8.4, -3, 1.4, PALE); a.box(-12.6, 9.4, -5.8, 5.8, 1.3, 5.6, STUCCO);
  for (const [u0, u1, ridge, eave] of [[-13.6, 9.8, 14.2, 5], [-9.8, 6.6, 15.4, 5.6]]) a.roof({ u0, u1, w: 7.4, ridge, eave, tile: "#a5502f", trim: PALE, horn: PALE }); a.roof({ u0: 8.6, u1: 14.2, w: 5.8, ridge: 11.4, eave: 5, tile: "#a5502f", trim: PALE, horn: PALE, out: [0, 1] });
  a.gable(9.45, 1, 7.2, 14.2, 5, GRAY); a.gable(-12.65, -1, 7.2, 14.2, 5, GRAY); a.gable(13.4, 1, 5.6, 11.4, 5, STUCCO); a.panel(9.5, 1, [[-1.3, 1.4], [1.3, 1.4], [1.3, 4.6], [0, 5.8], [-1.3, 4.6]], "#4a4644");
  for (const u of [10.6, 13.4]) for (const v of [-4.2, -1.8, 1.8, 4.2]) { const p = a.at(u, v).slice(0, 2); m.solid(m.circle(p, 0.6, 8), 1.4, m.circle(p, 0.45, 8), 6, PALE); }
  for (let u = -11; u < 9; u += 3) for (const s of [1, -1]) { a.box(u - 0.35, u + 0.35, s > 0 ? 5.8 : -7, s > 0 ? 7 : -5.8, 1.3, 5.2, PALE); a.window(u + 1.5, s * 5.86, s, 0.5, 2.6, 4.6, "#6d6a68"); }
  for (let u = -8.6; u < 6; u += 2.4) a.horn(u, 0, 15.6, 0, 0, 1.5, PALE); for (let i = 0; i < 5; i++) a.box(15 + i * 0.4, 15.4 + i * 0.4, -2.4, 2.4, -2, 1.1 - i * 0.25, SHADE);
  // The city pillar's shrine: four open sides, and four faces on top.
  const c = [16.2, 0.2], s = axis(m, c, 0); tower(m, c, 4, 0, [[-2, 8, SHADE], [0.7, 8, PALE], [0.71, 6.7, PALE], [1.2, 6.7, SHADE]]); for (const x of [-3.7, -1.4, 1.4, 3.7]) for (const y of [-3.7, -1.4, 1.4, 3.7]) if (Math.abs(x) > 3 || Math.abs(y) > 3) { const p = [c[0] + x, c[1] + y]; m.solid(m.circle(p, 0.34, 8), 1.1, m.circle(p, 0.28, 8), 4.8, PALE); }
  m.solid(m.circle(c, 0.5, 8), 1.1, m.circle(c, 0.3, 8), 4.4, GOLD); s.box(-4.4, 4.4, -4.4, 4.4, 4.7, 5.5, STUCCO);
  for (let k = 0; k < 4; k++) { const f = axis(m, c, (k * PI) / 2); f.prism([[-2.6, 5.4], [2.6, 5.4], [2, 7.2], [0, 9], [-2, 7.2]], 2, 4.6, STUCCO, PALE); f.horn(4.4, 4.4, 5.5, 0.3, 0.3, 2.4, PALE); f.horn(4.5, 0, 9, 0.3, 0, 1.2, PALE); }
  tower(m, c, 4, 0, [[5.4, 5.2, STUCCO], [8, 3.4, PALE], [8.4, 3.7, STUCCO], [8.8, 2.8, STUCCO], [10.4, 2.3, PALE], [10.8, 2.6, STUCCO], [11.2, 1.8, STUCCO], [12.4, 1.5, PALE], [12.7, 1.7, STUCCO], [13, 1.05, STUCCO]]); tower(m, c, 8, 0, [[12.9, 0.9, PALE], [14.4, 1, STUCCO], [15, 0.6, PALE], [15.6, 0.45, PALE], [16.6, 0.03, PALE]]);
  m.save("w246657160", "Wat Ming Muang", `Drawn in code by site/scripts/art/nan.mjs. OpenStreetMap has the temple's wall and the spot of the city pillar's shrine, but not the hall. The hall stands west of the shrine and faces it, as geotagged photos show. The sizes (about 15 m to the hall's ridge), the stucco and the colors are estimated from "Wat Ming Mueang Nan 01.jpg", "Wat Ming Mueang Nan 02.jpg" and "Wat Ming Mueang Nan 03.jpg" on Wikimedia Commons.`);
}

// Wat Phra That Khao Noi: the golden walking Buddha on a terrace that looks east over the town.
{
  const AT = [18.769871, 100.751068], m = model(AT), a = axis(m, [0, 0], (-28 * PI) / 180), body = (rings, color) => { const ring = ([, d, w, u = 0, v = 0]) => Array.from({ length: 12 }, (_, i) => a.at(u + d * cos((i * PI) / 6), v + w * sin((i * PI) / 6)).slice(0, 2)); for (let i = 0; i + 1 < rings.length; i++) m.solid(ring(rings[i]), rings[i][0], ring(rings[i + 1]), rings[i + 1][0], color); };
  a.box(-9, 8, -10, 10, -14, 0.4, SHADE, "#8fa09c"); for (const [u0, u1, v0, v1] of [[7.7, 8, -10, 10], [-9, 8, 9.7, 10], [-9, 8, -10, -9.7]]) a.box(u0, u1, v0, v1, 0.4, 1.2, WHITE); for (let v = -10; v <= 10; v += 2.5) { const p = a.at(7.85, v).slice(0, 2); m.solid(m.circle(p, 0.42, 4), 0.4, m.circle(p, 0.42, 4), 1.5, "#a5654c"); m.solid(m.circle(p, 0.42, 4), 1.5, m.circle(p, 0.03, 4), 2.2, "#a5654c"); }
  a.box(-3.4, 3.4, -3.4, 3.4, 0.4, 1.7, WHITE); a.box(-2.6, 2.6, -2.6, 2.6, 1.7, 2.3, "#a5654c", WHITE); body([[2.3, 1.9, 1.9], [2.7, 1.5, 1.5], [3.3, 1.5, 1.5], [3.7, 1.75, 1.75], [3.9, 1.7, 1.7]], DEEP);
  // One foot forward, the robe, the shoulders and arms, then the head with its flame.
  for (const [u, v] of [[0.55, 0.38], [-0.35, -0.38]]) { a.box(u - 0.5, u + 0.75, v - 0.26, v + 0.26, 3.9, 4.15, BRIGHT); body([[4.1, 0.27, 0.27, u, v], [5.2, 0.36, 0.34, u * 0.8, v]], GOLD); }
  body([[4.8, 0.85, 0.95, 0.1], [6, 0.7, 0.85, 0.05], [7.6, 0.72, 0.95], [8.6, 0.6, 0.78], [9.7, 0.66, 1.05], [10.4, 0.55, 1.15], [10.75, 0.3, 0.5], [11.1, 0.26, 0.28]], GOLD); body([[4.9, 0.12, 0.4, -0.7, 0.75], [7.4, 0.15, 0.3, -0.3, 0.95], [9, 0.18, 0.25, -0.05, 1]], DEEP);
  body([[7.1, 0.14, 0.13, 0.15, -1.3], [8.7, 0.2, 0.18, 0, -1.3], [10.4, 0.28, 0.26, 0, -1.02]], BRIGHT); body([[8.7, 0.2, 0.2, 0.1, 1.2], [10.4, 0.28, 0.26, 0, 1.02]], BRIGHT); a.box(0.1, 1.15, 0.85, 1.2, 8.7, 9.05, BRIGHT); a.box(0.95, 1.15, 0.8, 1.25, 8.9, 9.8, BRIGHT);
  body([[11, 0.34, 0.32], [11.4, 0.55, 0.48], [12, 0.6, 0.55], [12.5, 0.42, 0.4], [12.8, 0.25, 0.25], [13.6, 0.03, 0.03]], BRIGHT);
  m.save("n9976714290", "Wat Phra That Khao Noi", `Drawn in code by site/scripts/art/nan.mjs. The spot of the walking Buddha is from OpenStreetMap. The statue (about 9.5 m), its base, the terrace and the colors are estimated from "Wat Phra That Khao Noi.jpg", "Wat Phra That Khao Noi 2.jpg" and "Prathat khaonoi 03.jpg" on Wikimedia Commons. They show it from behind, so its front is made up, except for the raised hand.`, ["w1089037560"]);
}

// The hilltop behind the Buddha: the white chedi in its wall, the hall beside it, and the forest on the slopes.
{
  const AT = [18.769618, 100.750622], m = model(AT), T = (-14 * PI) / 180, Q = Math.SQRT2, kx = KY * cos((AT[0] * PI) / 180), zero = ground(AT), earth = (e, n) => ground([AT[0] + n / KY, AT[1] + e / kx]) - zero, CREAM = "#e8e5de", r = chance(17);
  tower(m, [0, 0], 4, T, [[-4, 3.8 * Q, SHADE], [1, 3.8 * Q, CREAM], [2.6, 3.4 * Q, CREAM], [3, 3.6 * Q, CREAM], [3.4, 2.9 * Q, "#d9a02e"], [4.6, 2.8 * Q, CREAM], [5, 3 * Q, CREAM], [5.3, 2.5 * Q, CREAM]]);
  tower(m, [0, 0], 12, T, [[5.2, 2.6, CREAM], [6, 2.4, SHADE], [6.2, 2.2, CREAM], [7, 2, SHADE], [7.2, 1.8, CREAM], [8, 1.6, CREAM], [9.4, 1.2, SHADE], [9.7, 1.3, CREAM], [10, 0.8, CREAM], [13.6, 0.2, "#6b6358"], [16, 0.03, "#6b6358"]]); for (let i = 0; i < 4; i++) tower(m, [0, 0], 8, T, [[13.4 + i * 0.5, 0.55 - i * 0.1, "#8a7a55"], [13.6 + i * 0.5, 0.3 - i * 0.06, "#8a7a55"]]);
  const w = [[-6.1, 10.3], [10.6, 6], [6.2, -10.9], [-10.5, -6.6]]; for (let i = 0; i < 4; i++) { const q = m.along(w[i], w[(i + 1) % 4], 0.25); m.solid(q, -5, q, 1.5, CREAM); tower(m, w[i], 4, T, [[-4, 0.7, CREAM], [2.2, 0.6, CREAM], [3.4, 0.03, CREAM]]); }
  // Trees keep clear of what the map has on the hilltop.
  let foot = [0, 0, 0];
  for (let i = 0; i < 430; i++) { const a = r() * 2 * PI, d = 40 + r() * 120, e = 12 + d * cos(a) * 1.1, n = 4 + d * sin(a); if (Math.hypot(e - 47, n - 28) < 24 || (e > -22 && e < 65 && n > -46 && n < 42) || Math.abs(e + 40) < 12 && Math.abs(n + 11) < 12) continue; const z = earth(e, n); if (z < foot[2]) foot = [e, n, z]; const k = 2.2 + r() * 2, c = pick(["#66873f", "#6f9147", "#5c7c39", "#789a50"], r), trunk = m.circle([e, n], 0.25, 4); m.solid(trunk, z - 1, trunk, z + k, "#5b4a35"); const low = m.circle([e, n], k * 0.75, 6), mid = m.circle([e, n], k, 6), top = m.circle([e, n], k * 0.5, 6); m.solid(low, z + k * 0.7, mid, z + k * 1.2, c); m.solid(mid, z + k * 1.2, top, z + k * 2.1, c); }
  m.save("w1089032278", "Phra That Khao Noi", `Drawn in code by site/scripts/art/nan.mjs. The outlines of the chedi and its wall are from OpenStreetMap. The height of about 16 m and the colors are estimated from "วัดพระธาตุเขาน้อย เลขทะเบียน 5501-02-0005.JPG" on Wikimedia Commons. The photos show forest on the hill, and where each tree stands is made up.`, [], [foot[0], foot[1], foot[2]]);
}
{
  const m = model([18.76953, 100.750791]), a = axis(m, [0, 0], (73 * PI) / 180); a.m = m; hall(a, { half: 9.6, w: 6.4, base: 0.8, steps: [[10.6, 8.6, 3.8], [6.4, 9.6, 4.4]], tile: "#a5502f", trim: "#e2ded6", horn: GOLD, white: WHITE, front: WHITE, door: "#6b2c20" });
  m.save("w1089037554", "Viharn", `Drawn in code by site/scripts/art/nan.mjs. The spot and the rough size are from OpenStreetMap. The roof, the heights and the colors are made up in the style of the other temple halls in Nan, because no open photo of it was found.`);
}
