// Landmarks of Suphan Buri, in Thailand, as light 3D models: Wat Phra Si Rattana Mahathat, Wat Pa Lelai, Wat Phra Rup and the plain shape of Banharn-Jamsai Tower.
// Spots and outlines are from OpenStreetMap where it has them. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file and in SOURCES.md.
// Buildings from about 1940 on, or without a known date, keep plain shapes, and modern statues aren't drawn. Keep it so: LESSONS.md in the place's folder says why.
// Run after "npm run new": node site/scripts/art/suphan-buri.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/suphan-buri/", import.meta.url), out = new URL("buildings/", place);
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
const Q = Math.SQRT2, GOLD = "#d2a22c", STUCCO = "#eceae4", SHADE = "#d6d2c9", AGED = "#cdc6b8", WORN = "#a39b8d", GRIME = "#7f776b", ORANGE = "#b9593a";

/** A ring with stepped corners, as Thai towers have: 20 corners around `c`. */
const stepped = (c, r, turn) => { const q = [[1, -0.58], [1, 0.58], [0.8, 0.58], [0.8, 0.8], [0.58, 0.8]], x = cos(turn), y = sin(turn); return [0, 1, 2, 3].flatMap((k) => q.map(([e, n]) => { for (let i = 0; i < k; i++) [e, n] = [-n, e]; return [c[0] + r * (e * x - n * y), c[1] + r * (e * y + n * x)]; })); };
/** Rings of [height, radius, color] with stepped corners. The flat tops are fans from the middle, because the ring isn't convex. */
const steps = (m, c, turn, rings) => { for (let i = 0; i + 1 < rings.length; i++) { const [z0, r0, color] = rings[i], [z1, r1] = rings[i + 1], p = stepped(c, r0, turn), q = stepped(c, r1, turn); for (let k = 0; k < 20; k++) { const j = (k + 1) % 20, face = [[...p[k], z0], [...p[j], z0], [...q[j], z1], [...q[k], z1]]; if (z1 > z0) m.face(face, color); else if (r1 < r0) m.face(face, color); } } const [z, r, color] = rings.at(-1); if (r > 0.1) { const p = stepped(c, r, turn); for (let k = 0; k < 20; k++) m.face([[...c, z], [...p[k], z], [...p[(k + 1) % 20], z]], color); } };

/** A prang, a tower like a corn cob: a stepped foot, a room with a gabled niche on each side, seven rows of small leaves and a metal trident. `r` is the room's half width. */
function prang(m, c, turn, { foot, room, top, low = -1, r, light = AGED, dark = WORN, trident = 1.6 }) {
  const h = room - foot, k = (top - room) / 7, curve = [1, 0.985, 0.95, 0.88, 0.78, 0.64, 0.46, 0.2];
  steps(m, c, turn, [[low, r * 1.62, light], [foot * 0.3, r * 1.62, dark], [foot * 0.32, r * 1.5, light], [foot * 0.62, r * 1.46, dark], [foot * 0.64, r * 1.34, light], [foot * 0.9, r * 1.24, dark], [foot * 0.92, r * 1.14, light], [foot, r * 1.1, dark], [foot + 0.05, r, light], [room - h * 0.12, r * 0.97, dark], [room - h * 0.1, r * 1.07, light], [room, r * 1.07, dark]]);
  for (let i = 0; i < 7; i++) { const z = room + i * k, a = r * curve[i], b = r * curve[i + 1]; steps(m, c, turn, [[z, a * 0.97, light], [z + k * 0.62, (a * 0.45 + b * 0.55) * 0.98, dark], [z + k * 0.66, (a * 0.35 + b * 0.65) * 1.05, i % 2 ? light : dark], [z + k, b * 0.99, dark]]);
    for (let s = 0; s < 4; s++) { const x = axis(m, c, turn + (s * PI) / 2), w = a * 0.2; x.panel(a * 0.97 + 0.04, 1, [[-w, z + k * 0.08], [w, z + k * 0.08], [w, z + k * 0.4], [0, z + k * 0.72], [-w, z + k * 0.4]], i % 2 ? dark : GRIME); } }
  for (let s = 0; s < 4; s++) { const x = axis(m, c, turn + (s * PI) / 2), w = r * 0.46, z = foot + h * 0.62; x.box(r * 0.8, r * 1.26, -w, w, foot * 0.9, z, light, dark); x.prism([[-w * 1.15, z], [w * 1.15, z], [0, z + h * 0.42]], r * 0.8, r * 1.3, dark, light); x.panel(r * 1.26 + 0.05, 1, [[-w * 0.5, foot + 0.1], [w * 0.5, foot + 0.1], [w * 0.5, z - h * 0.12], [0, z + h * 0.06], [-w * 0.5, z - h * 0.12]], GRIME); }
  if (trident) { m.solid(m.circle(c, 0.12, 5), top - 0.2, m.circle(c, 0.05, 5), top + trident, GOLD); for (const [z, w] of [[0.35, 0.62], [0.6, 0.42]]) for (const t of [0, PI / 2]) { const x = axis(m, c, turn + t); x.box(-trident * w * 0.6, trident * w * 0.6, -0.05, 0.05, top + trident * z, top + trident * z + 0.1, GOLD); for (const s of [1, -1]) x.box(s * trident * w * 0.6 - 0.05, s * trident * w * 0.6 + 0.05, -0.05, 0.05, top + trident * z, top + trident * (z + 0.22), GOLD); } }
}
/** A roofed gallery around a yard: a white wall outside, posts inside, tiles above. `u` and `v` are its outer half sizes and `d` its depth. */
function gallery(m, c, turn, { u, v, d, eave, ridge, tile, wall = STUCCO, gap = null }) {
  for (let k = 0; k < 4; k++) { const x = axis(m, c, turn + (k * PI) / 2), [along, out] = k % 2 ? [u, v] : [v, u], y = axis(m, x.at(out - d / 2, 0).slice(0, 2), turn + (k * PI) / 2 + PI / 2), open = gap === k ? 1.6 : 0;
    for (const [a, b] of open ? [[-along, -open], [open, along]] : [[-along, along]]) { y.box(a, b, -d / 2, -d / 2 + 0.3, -1, eave + 0.1, wall); y.box(Math.max(a, -along + 0.4), Math.min(b, along - 0.4), -d / 2 + 0.1, d / 2, -1, 0.35, "#b7a08d"); }
    y.prism([[-d / 2 - 0.6, eave], [d / 2 + 0.6, eave], [0, ridge]], -along - 0.3, along + 0.3, tile, wall);
    for (let s = -along + d; s <= along - d + 0.1; s += (2 * (along - d)) / Math.round((2 * (along - d)) / 3.4)) y.box(s - 0.18, s + 0.18, d / 2 - 0.4, d / 2 - 0.05, 0.3, eave + 0.1, wall); }
}
/** A roof that slopes to all four sides, from an eave of half size `u` by `v`. */
const hipped = (m, a, [u0, u1, v0, v1], eave, ridge, color, inset = (v1 - v0) / 2) => { const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => a.at(u, v, eave)), mid = (v0 + v1) / 2, s = a.at(u0 + inset, mid, ridge), t = a.at(u1 - inset, mid, ridge); m.face([p[0], p[1], t, s], color); m.face([p[1], p[2], t], color); m.face([p[2], p[3], s, t], color); m.face([p[3], p[0], s], color); m.face([p[3], p[2], p[1], p[0]], SHADE); };
const SOURCE = "Drawn in code by site/scripts/art/suphan-buri.mjs.";
/** An axis that remembers its model and its direction. */
const drawn = (m, c, turn) => Object.assign(axis(m, c, turn), { m, turn });
const BRICK = "#a5583e", EMBER = "#86432f", CLAY = "#b9694b", PLASTER = "#b7a48f", WHITE = "#efece5", TILE = "#b5522f";

/** A flat wall with a sloping top beside a stair, from `u0` high up to `u1` at the foot. */
const ramp = (m, c, turn, u0, u1, v, half, high, low, color) => axis(m, axis(m, c, turn).at(0, v).slice(0, 2), turn + PI / 2).prism([[-u1, -1], [-u0, -1], [-u0, high], [-u0 - 1, high], [-u1, low]], -half, half, color);

// Wat Phra Si Rattana Mahathat: a great brick prang with a steep stair, low walls of its old gallery, twin halls and a tall chedi.
{
  const m = model([14.480503, 100.113399]), T = (-5 * PI) / 180, c = [0, 0], a = axis(m, c, T);
  a.box(-13, 21, -13, 13, -1, 0.25, "#a9705a");
  steps(m, c, T, [[-1, 7.9, BRICK], [1.3, 7.9, EMBER], [1.4, 7.4, BRICK], [3.3, 7.2, EMBER], [3.5, 6.8, CLAY], [5.3, 6.5, EMBER], [5.5, 6.1, BRICK], [7.6, 5.8, EMBER], [7.8, 5.4, CLAY], [9.9, 5.1, EMBER], [10.1, 4.8, BRICK], [11.9, 4.6, EMBER], [12, 4.3, BRICK], [17.2, 3.95, EMBER], [17.4, 4.25, PLASTER], [18.2, 4.2, EMBER], [18.3, 3.8, PLASTER]]);
  // Seven rows of leaves draw in to a round top.
  const curve = [1, 0.985, 0.95, 0.88, 0.78, 0.63, 0.44, 0.16], k = (27.2 - 18.3) / 7;
  for (let i = 0; i < 7; i++) { const z = 18.3 + i * k, p = 3.8 * curve[i], q = 3.8 * curve[i + 1]; steps(m, c, T, [[z, p * 0.97, PLASTER], [z + k * 0.6, (p * 0.45 + q * 0.55) * 0.98, EMBER], [z + k * 0.66, (p * 0.35 + q * 0.65) * 1.05, i % 2 ? CLAY : PLASTER], [z + k, q * 0.99, EMBER]]);
    for (let s = 0; s < 4; s++) { const w = p * 0.2; axis(m, c, T + (s * PI) / 2).panel(p * 0.97 + 0.12, 1, [[-w, z + k * 0.08], [w, z + k * 0.08], [w, z + k * 0.4], [0, z + k * 0.72], [-w, z + k * 0.4]], EMBER); } }
  // A doorway in the east, and a closed niche on each other side.
  for (let s = 0; s < 4; s++) { const x = axis(m, c, T + (s * PI) / 2); x.box(3.4, 5, -1.7, 1.7, 11.5, 15.9, BRICK, EMBER); x.prism([[-1.9, 15.9], [1.9, 15.9], [0, 18]], 3.4, 5.1, EMBER, PLASTER); x.panel(5.12, 1, [[-0.85, 12.3], [0.85, 12.3], [0.85, 15.5], [-0.85, 15.5]], s ? EMBER : "#2b211c"); }
  m.solid(m.circle(c, 0.14, 5), 27, m.circle(c, 0.05, 5), 29.4, "#4b4a44"); for (const [z, w] of [[27.9, 0.75], [28.5, 0.5]]) for (const t of [0, PI / 2]) { const x = axis(m, c, T + t); x.box(-w, w, -0.06, 0.06, z, z + 0.12, "#4b4a44"); for (const s of [1, -1]) x.box(s * w - 0.06, s * w + 0.06, -0.06, 0.06, z, z + 0.5, "#4b4a44"); }
  // The stair, between two worn white walls.
  for (let i = 0; i < 20; i++) a.box(4.8 + i * 0.6, 5.5 + i * 0.6, -1.25, 1.25, -1, 12.2 - i * 0.61, "#a59a8b"); for (const v of [-1.6, 1.6]) { ramp(m, c, T, 4.8, 17.6, v, 0.35, 13.2, 1.4, "#cfc6b6"); a.box(17.4, 18.5, v - 0.55, v + 0.55, -1, 2.1, "#cfc6b6"); }
  // Fallen brick on both sides, where smaller towers stood.
  for (const s of [1, -1]) for (const [u, v, w, d, z] of [[1.5, 11, 3.2, 2.9, 1.8], [0.8, 11.3, 2.3, 2, 3.4], [0.4, 11.5, 1.2, 1.1, 4.3]]) a.box(u - w, u + w, s * v - d, s * v + d, -1, z, z > 2 ? BRICK : EMBER, EMBER);
  // What is left of the square gallery: a low wall on a brick foot, with small worn chedis.
  { const g = axis(m, a.at(2.4, -0.4).slice(0, 2), T); for (const s of [1, -1]) { for (const [w, z, color] of [[0.9, 0.55, BRICK], [0.45, 1.5, "#c9c1b3"]]) { g.box(-29, 29, s * 25 - w, s * 25 + w, -1, z, color); for (const [p, q] of [[-25, -2.2], [2.2, 25]]) g.box(s * 29 - w, s * 29 + w, p, q, -1, z - 0.02, color); }
      for (const [u, v] of [[-23, 21.4], [-11.5, 21.4], [11.5, 21.4], [23, 21.4], [-25.2, 9], [25.2, 9]]) tower(m, g.at(u, s * v).slice(0, 2), 8, T, [[-1, 1.7, BRICK], [0.9, 1.7, EMBER], [0.95, 1.3, "#d5cec1"], [1.9, 1.25, PLASTER], [2, 0.95, "#d5cec1"], [3, 0.8, PLASTER], [3.1, 0.6, "#d5cec1"], [4.4, 0.12, PLASTER]]); } }
  // Two small halls that meet at a corner, with a door in each front.
  { const K = [55.8, 27.4], F = (250 * PI) / 180, B = (52 * PI) / 180, W = 2.1, L = 5.6; for (const s of [1, -1]) { const d = F + PI + s * B, p = d + s * (PI / 2), o = [K[0] + W * cos(p), K[1] + W * sin(p)], h = drawn(m, o, d); h.box(-0.1, L + 0.3, -W - 0.3, W + 0.3, -1, 0.9, "#d8d2c6"); h.box(0, L, -W, W, 0.9, 3.7, WHITE); h.roof({ u0: -0.5, u1: L + 0.5, w: W + 0.7, ridge: 6, eave: 3.4, tile: "#c8683c", trim: "#d9d5cc", horn: "#d9d5cc", out: [1, 1] }); h.gable(-0.12, -1, W + 0.6, 6, 3.4, "#c79a55"); h.gable(L + 0.12, 1, W + 0.6, 6, 3.4, WHITE); h.panel(-0.24, -1, [[-0.55, 0.9], [0.55, 0.9], [0.55, 3], [-0.55, 3]], "#5a2320"); for (const t of [1, -1]) for (const u of [2.4, 2.8, 3.2]) h.window(u, t * (W + 0.12), t, 0.12, 1.8, 3, "#5b5148"); }
    tower(m, K, 8, 0, [[3.5, 0.5, "#d9d5cc"], [6.2, 0.5, "#d9d5cc"], [6.3, 0.35, GRIME], [7.2, 0.3, GRIME], [7.3, 0.12, GOLD], [9.2, 0.03, GOLD]]); }
  // The tall chedi: a brick foot, worn plaster and a ringed spire.
  { const o = [60.4, 14.6], P = "#c5bcaa", D = "#968b7c"; tower(m, o, 8, T, [[-1, 4.1, EMBER], [1.2, 3.9, BRICK], [1.3, 3.4, P], [3.6, 3.1, D], [3.7, 3.3, P], [4, 3.3, D], [4.1, 2.9, P], [6.2, 2.6, D], [6.3, 2.8, P], [6.6, 2.7, D], [6.7, 2.3, P], [8.3, 2, D], [8.4, 2.2, P], [8.7, 2, D]]); tower(m, o, 12, T, [[8.7, 1.6, BRICK], [10.8, 1.15, D], [10.9, 1.25, P], [11.2, 1.1, D], ...[0, 1, 2, 3, 4].flatMap((i) => [[11.2 + i * 0.5, 0.85 - i * 0.1, BRICK], [11.55 + i * 0.5, 0.6 - i * 0.06, D]]), [13.7, 0.36, BRICK], [16, 0.08, D], [16.3, 0.05, D]]); }
  m.save("w905357564", "Wat Phra Si Rattana Mahathat", `${SOURCE} The tower's circle and the gallery's square are from OpenStreetMap. The tower is from the early time of Ayutthaya (Thai Wikipedia). Its height of about 27 m, the stair in the east, the chedi's 16 m and the colors are estimated from "Wat Phra Si Rattana Mahathat Suphanburi 1.jpg" to "4.jpg" and "Suphanburi Wat Phra Sri Rattana Mahathat.jpg" on Wikimedia Commons. The spots of the twin halls and the chedi are worked out from the fourth photo.`, ["w905357563"]);
}

// Wat Pa Lelai: a very tall, narrow hall around a sitting Buddha of 23 m, inside a wide gallery.
{
  const m = model([14.4744, 100.09425]), T = (-1.5 * PI) / 180, c = [-16.4, 26], a = drawn(m, c, T), g = drawn(m, [-19.4, 26.2], T), RED = "#b14a2c", U = 22.6, V = 8.4;
  gallery(m, [-19.4, 26.2], T, { u: 53.2, v: 37.4, d: 8.6, eave: 3.9, ridge: 7.2, tile: RED, wall: WHITE, gap: 0 });
  // Gates with crossed roofs stand in the middle of the gallery's east side and at its corners.
  for (const [v, w, z] of [[0, 5, 9.6], [-33, 4.4, 8.8], [33, 4.4, 8.8]]) { if (!v) { for (const s of [1, -1]) g.box(43.6, 54.6, s * 4 - 0.4, s * 4 + 0.4, -1, 5, WHITE); } g.roof({ u0: 42.6, u1: 55.8, w, ridge: z, eave: 4.7, tile: RED, trim: WHITE, horn: WHITE, out: [1, 1] }); for (const [u, d] of [[55.3, 1], [43.1, -1]]) g.gable(u, d, w, z, 4.7, "#8c2f22"); const x = axis(m, g.at(49, v).slice(0, 2), T + PI / 2); x.roof({ u0: -w - 1.6, u1: w + 1.6, w: 4.4, ridge: z - 0.9, eave: 4.6, tile: RED, trim: WHITE, horn: WHITE, out: [1, 1] }); for (const d of [1, -1]) x.gable(d * (w + 1.2), d, 4.4, z - 0.9, 4.6, "#8c2f22"); }
  a.box(-U - 1.4, U + 1.4, -V - 1, V + 1, -1, 0.8, WHITE, "#cfc8bb"); a.box(-U, U, -V, V, 0.8, 15.4, WHITE);
  a.roof({ u0: -U - 0.9, u1: U + 0.9, w: V + 1.7, ridge: 32, eave: 14.2, tile: "#a9562f", trim: "#e9e2d4", horn: "#e9e2d4" });
  // The gables are white, with the king's seal in gold.
  for (const d of [1, -1]) { a.gable(d * (U + 0.1), d, V + 1.7, 32, 14.2, WHITE); a.panel(d * (U + 0.26), d, [[-3.4, 21.4], [3.4, 21.4], [2, 25.6], [0, 29.4], [-2, 25.6]], "#c9a04a"); a.panel(d * (U + 0.42), d, [[-1.1, 22.6], [1.1, 22.6], [1.1, 25], [0, 26.6], [-1.1, 25]], WHITE); for (const v of [-5.4, 0, 5.4]) { const w = v ? 0.9 : 1.9, z = v ? 4.4 : 7.6; a.panel(d * (U + 0.14), d, [[v - w - 0.4, 0.8], [v + w + 0.4, 0.8], [v + w + 0.4, z + 0.4], [v, z + 2], [v - w - 0.4, z + 0.4]], GOLD); a.panel(d * (U + 0.3), d, [[v - w, 0.8], [v + w, 0.8], [v + w, z], [v - w, z]], "#5b2620"); } }
  for (const s of [1, -1]) for (const u of [-18, -10.8, -3.6, 3.6, 10.8, 18]) { a.window(u, s * (V + 0.12), s, 0.9, 6.4, 10.6, "#d9d3c7"); a.window(u, s * (V + 0.28), s, 0.55, 6.8, 10.2, "#4a3a30"); }
  // A low tiled roof shelters the front steps.
  { const q = [a.at(U, -6, 11.4), a.at(U + 5, -6.6, 8.6), a.at(U + 5, 6.6, 8.6), a.at(U, 6, 11.4)]; m.face(q, RED); m.face(q.map(([e, n, z]) => [e, n, z - 0.3]).reverse(), SHADE); for (const v of [-6, -2.4, 2.4, 6]) a.box(U + 4.2, U + 4.8, v - 0.3, v + 0.3, -1, 8.8, WHITE); for (let i = 0; i < 3; i++) a.box(U + 1.4 + i * 0.4, U + 1.8 + i * 0.4, -2.2, 2.2, -1, 0.6 - i * 0.2, SHADE); }
  m.save("w201375114", "Wat Pa Lelai", `${SOURCE} The outlines of the hall and the gallery are from OpenStreetMap. The hall holds a sitting Buddha of 23.46 m, was repaired under King Mongkut, whose seal is on its gables, and has been a listed monument since 1935 (Thai Wikipedia). The hall's height of about 32 m, the gates, windows and colors are estimated from "วัดป่าเลไลยก์วรวิหาร จ.สุพรรณบุรี (19).jpg" on Wikimedia Commons, a view from far away, and from photos of the inside. The large golden hall in the south is modern and plain.`, ["w201375133"]);
}

// Wat Phra Rup: an old brick chedi beside the walls of a roofless hall.
{
  const m = model([14.4702, 100.1126]), T = (-4.2 * PI) / 180, a = drawn(m, [-43.8, 30.3], T), U = 9.6, V = 4.4, OLD = "#d3cabb";
  // The hall's walls, open at the top and worn down to different heights.
  for (const s of [1, -1]) for (const [p, q, z] of [[-U, -6, 4.6], [-6, -2.6, 5.6], [-2.6, 1.6, 5.2], [1.6, 5.4, 6], [5.4, U, 6.6]]) { a.box(p, q, s * V - 0.4, s * V + 0.4, -1, z, OLD, BRICK); a.box(p, q, s * V - 0.55, s * V + 0.55, -1, 0.9, BRICK, EMBER); }
  for (const d of [1, -1]) { const u = d * U; for (const [p, q] of [[-V, -1], [1, V]]) a.box(u - 0.4, u + 0.4, p, q, -1, d > 0 ? 6.6 : 4.8, OLD, BRICK); a.box(u - 0.4, u + 0.4, -1, 1, 3.6, d > 0 ? 6.6 : 4.8, OLD, BRICK); for (const v of [-V, -1.5, 1.5, V]) a.box(d * U - 0.6, d * U + 0.6, v - 0.35, v + 0.35, -1, d > 0 ? 6.8 : 5, "#e1dacd", BRICK); }
  a.box(-U + 0.4, U - 0.4, -V + 0.4, V - 0.4, -1, 0.35, "#9a8168"); for (const s of [1, -1]) for (const u of [-4.3, 0, 4.3]) { a.window(u, s * (V + 0.52), s, 0.5, 2, 3.8, "#54483d"); a.window(u, s * (V - 0.52), -s, 0.5, 2, 3.8, "#54483d"); }
  // A tree has grown up inside it.
  { const o = a.at(-2.4, 0.2).slice(0, 2), LEAF = ["#567f3a", "#638f41", "#477034"]; tower(m, o, 6, 0, [[-1, 0.6, "#77695a"], [5.4, 0.4, "#77695a"], [7, 0.3, "#77695a"]]); [[0, 0, 9.2, 3.4], [-3.4, 0.8, 8, 2.6], [3.2, -0.6, 8.3, 2.7], [0.6, 2.6, 7.8, 2.3], [-0.8, -2.8, 7.9, 2.3]].forEach(([u, v, z, r], i) => { const q = a.at(-2.4 + u, 0.2 + v).slice(0, 2); tower(m, q, 7, i, [[z - r * 0.62, r * 0.45, LEAF[i % 3]], [z - r * 0.2, r * 0.98, LEAF[i % 3]], [z + r * 0.25, r * 0.92, LEAF[(i + 1) % 3]], [z + r * 0.62, r * 0.58, LEAF[(i + 1) % 3]], [z + r * 0.8, r * 0.2, LEAF[(i + 1) % 3]]]); }); }
  // The chedi: a square brick foot with stepped corners, and eight-sided rings up to a blunt top.
  { const o = [-25.2, 29.6], t = T; axis(m, o, t).box(-5.4, 5.4, -4.6, 4.6, -1, 0.5, EMBER, "#a0644c"); steps(m, o, t, [[-1, 3.7, BRICK], [0.8, 3.7, EMBER], [0.9, 3.4, BRICK], [1.4, 3.3, EMBER], [1.5, 2.9, CLAY], [5, 2.8, EMBER], [5.1, 3, CLAY], [5.5, 2.9, EMBER]]); tower(m, o, 8, t, [[5.5, 2.5, BRICK], [6, 2.4, EMBER], [6.1, 2.15, CLAY], [7.5, 1.95, EMBER], [7.6, 2.1, BRICK], [8, 1.95, EMBER], [8.1, 1.7, CLAY], [9.2, 1.5, EMBER], [9.3, 1.6, BRICK], [9.6, 1.35, EMBER], [9.7, 1.2, CLAY], [11.4, 0.75, EMBER], [11.5, 0.62, "#8d8173"], [12.6, 0.45, "#8d8173"], [13, 0.2, "#8d8173"]]);
    tower(m, [-28.4, 21.4], 8, t, [[-1, 2.1, EMBER], [0.7, 2, BRICK], [0.8, 1.6, "#8f7f70"], [2, 1.4, EMBER], [2.1, 1.5, "#8f7f70"], [2.6, 1.2, EMBER], [2.7, 1, "#8f7f70"], [4, 0.6, EMBER], [5, 0.3, EMBER]]); }
  m.save("w1328382472", "Wat Phra Rup", `${SOURCE} The outline of the old hall is from OpenStreetMap, which marks it as an archaeological site. Thai Wikipedia's article on the temple dates the chedi to about 1257 to 1357. No year was found for the hall. The chedi's spot follows an outline from the Overture Maps Foundation. Its height of about 13 m, the walls, the tree and the colors are estimated from "เจดีย์เก่าวัดพระรูป.jpg", "วัดพระรูป อ.เมือง จ.สุพรรณบุรี (1).jpg" and "(3).jpg" on Wikimedia Commons, which show the east end.`);
}

// Banharn-Jamsai Tower: modern, so only its plain outline is drawn: a shaft with two round decks and a mast.
{
  const m = model([14.470496, 100.11805]), GRAY = "#c9c8c4"; tower(m, [0, 0], 24, 0, [[-1, 17, GRAY], [5, 17, GRAY], [5.1, 4.8, GRAY], [40, 4.3, GRAY], [45, 10.5, GRAY], [52, 10.5, GRAY], [52.1, 4.2, GRAY], [72, 4, GRAY], [79, 9, GRAY], [85, 9, GRAY], [88, 12, GRAY], [97, 12, GRAY], [97.1, 3, GRAY], [108, 2, GRAY], [108.1, 0.8, GRAY], [123.2, 0.2, GRAY]]);
  m.save("w905335902", "Banharn-Jamsai Tower", `${SOURCE} The round foot is from OpenStreetMap and the height of 123.25 m from Wikidata: https://www.wikidata.org/wiki/Q13023408. The tower is modern, so only a plain outline is drawn. The size and height of the two decks are estimated from "Banharn-Jamsai Tower.jpg" on Wikimedia Commons.`);
}
