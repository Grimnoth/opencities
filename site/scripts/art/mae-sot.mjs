// Draws the landmarks of Mae Sot as light 3D models. Run: node site/scripts/art/mae-sot.mjs <github-username>
// Outlines and places are from OpenStreetMap and Overture. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each model's notes.
// Modern landmarks, and those without a known date, are plain shapes in plain colors, and modern statues aren't drawn. Keep them so: LESSONS.md in the place's folder says why.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/mae-sot/", import.meta.url), out = new URL("buildings/", place);
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320;

/** The same chance every time, so a new run changes nothing. */
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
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
    save(id, name, notes, replaces = [], { from: [fe, fn, fu] = [0, 0, 0], ...more } = {}) {
      const put = corners.map(([e, up, n]) => [e - Math.round(fe * 10), up - Math.round(fu * 10), n - Math.round(fn * 10)]);
      const models = new URL("../models/", out); mkdirSync(models, { recursive: true });
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: id, by, at: [Math.round((lat + fn / KY) * 1e6) / 1e6, Math.round((lon + fe / kx) * 1e6) / 1e6], corners: put.flatMap((c, i) => c.map((n, k) => n - (put[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces, ...more, notes }) + "\n");
      console.log(name, corners.length, "corners");
    },
  };
  return m;
}

/** A tower with equal sides, from [height, radius, color] rings: each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { const ring = (r) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [c[0] + r * cos(a), c[1] + r * sin(a)]; }); for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ring(rings[i][1]), rings[i][0], ring(rings[i + 1][1]), rings[i + 1][0], rings[i][2]); };
/** A ball with eight sides. */
const ball = (m, c, up, r, color) => { const R = [[-1, 0.3], [-0.6, 0.8], [0, 1], [0.6, 0.8], [1, 0.3]]; for (let i = 0; i < 4; i++) m.solid(m.circle(c, r * R[i][1], 8), up + r * R[i][0], m.circle(c, r * R[i + 1][1], 8), up + r * R[i + 1][0], color); };

const GOLD = "#d2a22c", BRIGHT = "#e2b843", DEEP = "#b58722", WHITE = "#ece9e2", SHADE = "#d6d2c9";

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

/** A hall with its long side along the axis and roofs that step down toward both ends. */
function hall(a, { half, w, wall, steps, base, tile, trim, horn, white, front, door, pillars }) {
  a.box(-half - 1.4, half + 1.4, -w - 0.9, w + 0.9, -4, base, SHADE); a.box(-half, half, -w * 0.8, w * 0.8, base, steps[0][2] + (steps[0][1] - steps[0][2]) * 0.05, white);
  for (const [h, ridge, eave] of steps) a.roof({ u0: -h, u1: h, w, ridge, eave, tile, trim, horn });
  const [, ridge, eave] = steps[0];
  for (const d of [1, -1]) { a.gable(d * (half + 0.02), d, w * 0.97, ridge, eave, front); a.panel(d * (half + 0.08), d, [[-1.1, base], [1.1, base], [1.1, base + 3.3], [0, base + 4.3], [-1.1, base + 3.3]], door); for (let i = 0; i < 4; i++) a.box(Math.min(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), Math.max(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), -2, 2, -3, base - 0.25 - i * 0.28, "#b9aea2"); if (pillars) for (const v of [-0.7, -0.25, 0.25, 0.7]) { const p = m0(a, d * (half + 0.9), v * w); a.m.solid(p, base, p, eave + (ridge - eave) * 0.2, pillars); } }
  for (let u = -half + 2.6; u <= half - 2.4; u += 3.6) for (const s of [1, -1]) a.window(u, s * (w * 0.8 + 0.05), s, 0.55, base + 1.2, base + 3.2, "#6a3a28");
}
const m0 = (a, u, v) => a.m.circle(a.at(u, v).slice(0, 2), 0.38, 8);

/** Rounded shapes along an axis, from [height, middle along, middle across, half length, half width] rings. */
const round = (m, a, rings, color, n = 14) => { const ring = ([, u, v, ru, rv]) => Array.from({ length: n }, (_, i) => a.at(u + ru * cos((i * 2 * PI) / n), v + rv * sin((i * 2 * PI) / n)).slice(0, 2)); for (let i = 0; i + 1 < rings.length; i++) m.solid(ring(rings[i]), rings[i][0], ring(rings[i + 1]), rings[i + 1][0], color); };
const spot2 = (a, u, v) => a.at(u, v).slice(0, 2);

const sq = (h) => h * Math.SQRT2, rad = (deg) => (deg * PI) / 180;
/** Four sides of a square, each as an axis that points away from the middle. */
const sides = (m, c, T) => [0, 1, 2, 3].map((i) => axis(m, c, T + (i * PI) / 2));

// Wat Chumphon Khiri: the tall golden chedi on its white terrace, the ring of small chedis, and the hall behind it.
{
  const m = model([16.71643, 98.56615]), c = [0, 0], T = rad(-3), H = m.spot([16.716705, 98.566325]);
  tower(m, c, 4, T, [[-1, sq(13.3), SHADE], [2.4, sq(13.3), "#cfc8ba"], [2.41, sq(13), WHITE], [3, sq(13), "#cfc8ba"]]);
  for (const s of sides(m, c, T)) { s.box(12.9, 13.3, -13.3, 13.3, 2.4, 3.5, WHITE); for (const v of [-11.6, -8.7, -5.8, -2.9, 0, 2.9, 5.8, 8.7]) { const p = spot2(s, 11.6, v), k = v === -11.6 ? 1.75 : 1; tower(m, p, 8, 0, [[2.9, 1.15 * k, DEEP], [2.9 + 0.8 * k, 1.05 * k, GOLD], [2.9 + 1.2 * k, 0.8 * k, GOLD], [2.9 + 2.3 * k, 0.38 * k, DEEP], [2.9 + 3.5 * k, 0.14 * k, BRIGHT], [2.9 + 3.9 * k, 0.2 * k, BRIGHT], [2.9 + 4.6 * k, 0.03, GOLD], [2.9 + 4.61 * k, 0.03, GOLD]]); } }
  // The foot rises in eight-sided steps, with a face pushed out on each of the four sides.
  const steps = [[3, 9.8], [4, 9], [5, 8.2], [6, 7.5], [7, 6.8], [8, 6.2], [9, 5.7]];
  tower(m, c, 8, 0, steps.flatMap(([z, r], i) => [[z, r * 1.08, i % 2 ? GOLD : DEEP], [z + 0.85, r * 1.05, BRIGHT], [z + 0.99, r, GOLD]]).concat([[10, 5.4, GOLD]]));
  for (const s of sides(m, c, T)) for (const [z, r] of steps.slice(0, 5)) s.box(r * 0.8, r * 1.06, -r * 0.3, r * 0.3, z, z + 0.9, GOLD);
  tower(m, c, 18, 0, [[9.99, 5.5, BRIGHT], [10.5, 5.2, GOLD], [11.6, 4.75, GOLD], [13, 4.2, BRIGHT], [13.3, 4.25, GOLD], [14.6, 3.5, GOLD], [15.8, 3.05, DEEP], [16, 3.2, BRIGHT], [16.4, 2.9, GOLD], [17.2, 2.6, DEEP], [17.4, 2.7, BRIGHT], [18, 2.3, DEEP], [18.2, 2.4, BRIGHT], [18.8, 2.05, DEEP], [19, 2.15, BRIGHT], [19.6, 1.8, DEEP], [19.8, 1.9, BRIGHT], [20.4, 1.55, DEEP], [20.6, 1.65, BRIGHT], [21.2, 1.35, GOLD], [22, 1.2, DEEP], [22.3, 1.45, BRIGHT], [23, 1.3, GOLD], [23.8, 1, DEEP], [24, 1.1, BRIGHT], [25.2, 1, GOLD], [26.8, 0.45, "#b9a98a"], [27, 0.75, BRIGHT], [27.6, 0.5, GOLD], [28.6, 0.12, GOLD], [30, 0.03, GOLD], [30.01, 0.03, GOLD]]);
  const h = axis(m, H, rad(-5)); h.m = m;
  hall(h, { half: 10.4, w: 6.8, wall: 0, steps: [[12.3, 10, 5], [9, 11.4, 6.4]], base: 1.2, tile: "#a4573a", trim: "#c79a3c", horn: "#b98a2c", white: "#ece6da", front: "#d9d7d2", door: "#8a2f28", pillars: "#c08a32" });
  m.save("w301651245", "Wat Chumphon Khiri", "The chedi and the hall have OpenStreetMap's outlines. The heights, about 30 m for the chedi and 11 m for the hall, the steps, the small chedis and the colors are estimated from the open photos Maesot2.jpg and (02f) Wat Chumphon Khiri (NgnL)-09363, 09365, 09371 and 09373.jpg on Wikimedia Commons. The number of small chedis, and that this hall has the gable in the photos, are guesses.", ["w301651226"]);
}

// Wat Mani Phraison: Chedi Wihan Samphutthe, as plain square steps with a point.
{
  const m = model([16.71607, 98.57383]), c = [0, 0], T = rad(-6.4), GRAY = "#8b877e", WALLS = "#dcd7cb";
  tower(m, c, 4, T, [[-1, sq(9.3), WALLS], [4.2, sq(9.3), WALLS]]); for (const [r, z, top] of [[8.8, 4.2, 5.9], [7.5, 5.9, 7.2], [6.3, 7.2, 8.4], [5.1, 8.4, 9.5], [4, 9.5, 10.5]]) tower(m, c, 4, T, [[z, sq(r), GRAY], [top, sq(r), GRAY]]);
  tower(m, c, 14, 0, [[10.4, 3.1, GRAY], [15, 1.3, GRAY], [21.4, 0.03, GRAY], [21.41, 0.03, GRAY]]);
  m.save("w548042728", "Wat Mani Phraison", "The outline of Chedi Wihan Samphutthe is OpenStreetMap's. The height, about 21 m, the steps and the colors are estimated from the open photos Mae Sot temple01.JPG and Mae Sot temple02.JPG on Wikimedia Commons, which show the upper part from one side. The building is from 1986, so it is only a plain shape, without its many small pagodas and figures. The temple's halls keep their plain blocks.");
}

// The Friendship Bridge: a long concrete road bridge over the Moei River, on pairs of round piers.
{
  const E = [16.691757, 98.518842], W = [16.689684, 98.51427], at = [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2], m = model(at), [P, Q] = [m.spot(E), m.spot(W)], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), a = axis(m, [0, 0], Math.atan2(Q[1] - P[1], Q[0] - P[0])), ROAD = 22, GRAY = "#b9b5aa", LIGHT = "#cbc7bc", RAIL = "#d8d6cf", POLE = "#a9adb0";
  // The road's height above the map's zero, from the bank to the middle of the river and down again.
  const line = [[0, 20.1], [0.12, 21.2], [0.28, 22.5], [0.45, 23], [0.62, 22.6], [0.8, 19.8], [1, 14.6]], up = (t) => { const i = Math.min(line.length - 2, line.findIndex(([q], k) => t <= (line[k + 1]?.[0] ?? 1))), [[p, x], [q, y]] = [line[i], line[i + 1]]; return x + ((t - p) / (q - p)) * (y - x) - ROAD; }, U = (t) => (t - 0.5) * L;
  /** A beam that follows the road, from `v0` to `v1` across and `z0` to `z1` above it. */
  const beam = (t0, t1, v0, v1, z0, z1, color, top = color) => { const g = (t, v, z) => a.at(U(t), v, up(t) + z); m.face([g(t0, v0, z0), g(t1, v0, z0), g(t1, v0, z1), g(t0, v0, z1)], color); m.face([g(t1, v1, z0), g(t0, v1, z0), g(t0, v1, z1), g(t1, v1, z1)], color); m.face([g(t0, v0, z1), g(t1, v0, z1), g(t1, v1, z1), g(t0, v1, z1)], top); m.face([g(t0, v1, z0), g(t1, v1, z0), g(t1, v0, z0), g(t0, v0, z0)], color); };
  const n = 30; for (let i = 0; i < n; i++) { const [p, q] = [i / n, (i + 1) / n]; beam(p, q, -6.1, 6.1, -0.45, -0.05, GRAY, "#a8a499"); for (const s of [1, -1]) { beam(p, q, s > 0 ? 4 : -5, s > 0 ? 5 : -4, -1.7, -0.45, GRAY); beam(p, q, s > 0 ? 5.8 : -6.1, s > 0 ? 6.1 : -5.8, -0.05, 0.55, LIGHT); beam(p, q, s > 0 ? 5.9 : -6, s > 0 ? 6 : -5.9, 0.95, 1.08, RAIL); const t = (p + q) / 2; for (const x of [p, t]) a.box(U(x) - 0.08, U(x) + 0.08, s * 5.95 - 0.08, s * 5.95 + 0.08, up(x) + 0.5, up(x) + 1, RAIL); } beam(p, q, -1, 1, -1.6, -0.45, GRAY); }
  for (let i = 2; i < 15; i++) { const t = i / 16, z = up(t), low = -13; a.box(U(t) - 0.8, U(t) + 0.8, -5.6, 5.6, z - 2.7, z - 1.65, LIGHT); for (const v of [-3.3, 3.3]) { const p = spot2(a, U(t), v); tower(m, p, 10, 0, [[low, 0.85, GRAY], [z - 2.7, 0.85, GRAY], [z - 2.69, 0.85, GRAY]]); } }
  for (let i = 1; i < 12; i++) { const t = i / 12, s = i % 2 ? 1 : -1, z = up(t), p = spot2(a, U(t), s * 5.95); tower(m, p, 6, 0, [[z, 0.12, POLE], [z + 8, 0.07, POLE], [z + 8.01, 0.07, POLE]]); a.box(U(t) - 0.07, U(t) + 0.07, Math.min(s * 5.95, s * 4), Math.max(s * 5.95, s * 4), z + 7.9, z + 8.05, POLE); a.box(U(t) - 0.2, U(t) + 0.2, Math.min(s * 4.4, s * 3.6), Math.max(s * 4.4, s * 3.6), z + 7.8, z + 7.95, "#e6e4da"); }
  const spotAt = (t) => [E[0] + (W[0] - E[0]) * t, E[1] + (W[1] - E[1]) * t].map((v) => Math.round(v * 1e6) / 1e6);
  m.save("w1560879036", "Friendship Bridge", "The bridge's line, length and width are OpenStreetMap's. The road's height, about 12 m above the river, the piers, the rails, the lamps and the colors are estimated from the open photos Thai-Myanmar friendship bridge.jpg, Thai-Myanmar Friendship Bridge 0830.jpg, Friendshipbridge.jpg and Thai-Myanmar Friendship Bridge at Mae Sot, Thailand.jpg on Wikimedia Commons. The number of piers is a guess.", [], { road: { height: ROAD, width: 9, ends: [E, W], along: line.map(([t, z]) => [...spotAt(t), z]) } });
}
