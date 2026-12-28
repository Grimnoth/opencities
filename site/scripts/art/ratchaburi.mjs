// Landmarks of Ratchaburi, in Thailand, as light 3D models: the towers of Wat Mahathat, Wat Si Suriyawong, the old town hall that is now the National Museum, Wat Aranyikawat and Chulalongkorn Bridge.
// Spots and outlines are from OpenStreetMap where it has them. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file and in SOURCES.md.
// Buildings from about 1940 on, or without a known date, keep plain shapes, and modern statues aren't drawn. Keep it so: LESSONS.md in the place's folder says why.
// Run after "npm run new": node site/scripts/art/ratchaburi.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/ratchaburi/", import.meta.url), out = new URL("buildings/", place);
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
    for (const [a, b] of open ? [[-along, -open], [open, along]] : [[-along, along]]) { y.box(a, b, -d / 2, -d / 2 + 0.3, -1, eave + 0.1, wall); y.box(a, b, -d / 2 + 0.1, d / 2, -1, 0.35, "#b7a08d"); }
    y.prism([[-d / 2 - 0.6, eave], [d / 2 + 0.6, eave], [0, ridge]], -along - 0.3, along + 0.3, tile, wall);
    for (let s = -along + d; s <= along - d + 0.1; s += (2 * (along - d)) / Math.round((2 * (along - d)) / 3.4)) y.box(s - 0.18, s + 0.18, d / 2 - 0.4, d / 2 - 0.05, 0.3, eave + 0.1, wall); }
}
/** A roof that slopes to all four sides, from an eave of half size `u` by `v`. */
const hipped = (m, a, [u0, u1, v0, v1], eave, ridge, color, inset = (v1 - v0) / 2) => { const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => a.at(u, v, eave)), mid = (v0 + v1) / 2, s = a.at(u0 + inset, mid, ridge), t = a.at(u1 - inset, mid, ridge); m.face([p[0], p[1], t, s], color); m.face([p[1], p[2], t], color); m.face([p[2], p[3], s, t], color); m.face([p[3], p[0], s], color); m.face([p[3], p[2], p[1], p[0]], SHADE); };
const SOURCE = "Drawn in code by site/scripts/art/ratchaburi.mjs.";

// Wat Mahathat: a great prang with three smaller ones on the same white foot, inside a square gallery.
{
  const m = model([13.54649, 99.81399]), T = (7.8 * PI) / 180, c = [-5.2, 3.2], a = axis(m, c, T), low = 4.6;
  // The shared foot has an arm to each side, and the porch with its stairs is on the arm in the east.
  for (const [grow, z0, z1] of [[1.1, -1, 1.3], [0.6, 1.3, 2.9], [0.1, 2.9, low]]) { a.box(-13.4 - grow, 14 + grow, -4 - grow, 4 + grow, z0, z1, STUCCO, WORN); a.box(-4 - grow, 4 + grow, -13.4 - grow, 13.4 + grow, z0, z1, STUCCO, WORN); a.box(-7 - grow, 7 + grow, -7 - grow, 7 + grow, z0, z1, STUCCO, WORN); }
  prang(m, c, T, { low: low - 0.5, foot: 7.6, room: 12.2, top: 22.6, r: 3.5 });
  for (const [u, v] of [[-9.8, 0], [0, 9.8], [0, -9.8]]) prang(m, a.at(u, v).slice(0, 2), T, { low: low - 0.5, foot: 6.4, room: 9.4, top: 16.4, r: 2.05, trident: 1.4 });
  a.box(3, 11, -2.3, 2.3, low, 8, AGED, WORN); for (const [u0, u1, z] of [[3, 9.6, 11], [8.6, 11.6, 10.2]]) { a.prism([[-2.9, z - 3], [2.9, z - 3], [0, z]], u0, u1, WORN, STUCCO); a.horn(u1, 0, z - 0.1, 0.3, 0, 1, STUCCO); }
  a.panel(11.06, 1, [[-0.8, low], [0.8, low], [0.8, 7], [0, 7.8], [-0.8, 7]], GRIME); for (let i = 0; i < 9; i++) a.box(14 + i * 0.42, 15.4 + i * 0.42, -1.5, 1.5, -1, low - (i + 1) * 0.5, AGED);
  // Low brick remains stand in the corners of the yard.
  for (const [u, v] of [[-11, -10.6], [-11, 10.6]]) { a.box(u - 2.6, u + 2.6, v - 2.6, v + 2.6, -1, 0.9, "#9a5f47"); a.box(u - 1.5, u + 1.5, v - 1.5, v + 1.5, 0.9, 1.7, "#8b533e"); }
  gallery(m, a.at(1.2, 0.6).slice(0, 2), T, { u: 26.4, v: 21.8, d: 5.6, eave: 3.1, ridge: 5.2, tile: ORANGE, gap: 0 });
  m.save("n2578808283", "Wat Mahathat Worawihan", `${SOURCE} OpenStreetMap has the great tower's spot and its height of 24 m, which agrees with the 12 wa in Thai Wikipedia's article on the temple. The gallery's square follows the outlines that Google Open Buildings found, from the Overture Maps Foundation. The three smaller towers' size and height, the foot, the porch and the colors are estimated from "Wat Mahathat Worawihan Ratchaburi.jpg", "วัดมหาธาตุวรวิหาร (จังหวัดราชบุรี).jpg", "WatMaHaTadWorRaWiHarn1.JPG" and "WatMaHaTadWorRaWiHarn10.JPG" on Wikimedia Commons.`);
}

// Wat Si Suriyawong: a hall of dark stone with white arches in a western style, finished in 1879, and its golden chedi.
{
  const m = model([13.540464, 99.815726]), T = (-20.6 * PI) / 180, a = axis(m, [0, 0], T), WALL = "#8b8a8c", ROOF = "#a5673f", U = 9.6, V = 5.9, eave = 5.5;
  a.box(-U - 0.7, U + 0.7, -V - 0.7, V + 0.7, -1, 0.7, STUCCO, "#c9c2b4"); a.box(-U + 2.2, U - 2.2, -V + 2, V - 2, 0.7, eave, "#c08a3e");
  /** One bay of the arcade between two spots along an edge: an open arch, or a closed one with a round window. */
  const bay = (at, s0, s1, closed) => { const mid = (s0 + s1) / 2, w = (s1 - s0) / 2, face = (list, color) => m.face(list.map(([s, z]) => at(s, z)), color), arch = Array.from({ length: 9 }, (_, i) => [mid + w * 0.8 * cos((i * PI) / 8), 3.2 + w * 0.8 * sin((i * PI) / 8)]);
    if (closed) face([[s0, 0.7], [s1, 0.7], [s1, eave], [s0, eave]], WALL); else { face([[s0, 0.7], [s0 + w * 0.2, 0.7], [s0 + w * 0.2, 3.2], [s0, 3.2]], WALL); face([[s1 - w * 0.2, 0.7], [s1, 0.7], [s1, 3.2], [s1 - w * 0.2, 3.2]], WALL); face([[s1, 3.2], [s1, eave], [mid, eave], ...arch.slice(0, 5).reverse()], WALL); face([[mid, eave], [s0, eave], [s0, 3.2], ...arch.slice(4).reverse()], WALL); }
    const over = (s, z) => { const [e, n, u] = at(s, z), [e0, n0] = a.at(0, 0), d = Math.hypot(e - e0, n - n0); return [e + ((e - e0) / d) * 0.08, n + ((n - n0) / d) * 0.08, u]; };
    for (let i = 0; i < 8; i++) { const [p, q] = [arch[i], arch[i + 1]], o = ([s, z]) => [mid + (s - mid) * 1.17, 3.2 + (z - 3.2) * 1.17]; m.face([over(...p), over(...o(p)), over(...o(q)), over(...q)], STUCCO); }
    if (closed) { const ring = (r) => Array.from({ length: 10 }, (_, i) => over(mid + r * cos((i * PI) / 5), 3.3 + r * sin((i * PI) / 5))); m.face(ring(0.72), STUCCO); m.face(ring(0.5).map(([e, n, u]) => { const d = Math.hypot(e, n); return [e + (e / d) * 0.05, n + (n / d) * 0.05, u]; }), "#4b4640"); } };
  for (const s of [1, -1]) { const long = (k, z) => a.at(-s * k, s * V, z), end = (k, z) => a.at(s * U, s * k, z);
    for (let i = 0; i < 7; i++) bay(long, -U + (i * 2 * U) / 7, -U + ((i + 1) * 2 * U) / 7, i === 0 || i === 6); for (const [p, q, closed] of [[-V, -V + 2.9, 1], [-V + 2.9, 0, 0], [0, V - 2.9, 0], [V - 2.9, V, 1]]) bay(end, p, q, closed); }
  a.box(-U - 0.5, U + 0.5, -V - 0.5, V + 0.5, eave, eave + 0.45, STUCCO);
  // A skirt of tiles, and a steep roof with white gables above it.
  { const p = [[-U - 0.7, -V - 0.7], [U + 0.7, -V - 0.7], [U + 0.7, V + 0.7], [-U - 0.7, V + 0.7]], q = [[-U + 1.6, -V + 1.7], [U - 1.6, -V + 1.7], [U - 1.6, V - 1.7], [-U + 1.6, V - 1.7]], at = (l) => l.map(([u, v]) => a.at(u, v).slice(0, 2)); m.solid(at(p), eave + 0.45, at(q), eave + 2.1, ROOF); }
  const z = eave + 2; a.prism([[-V + 1.5, z], [V - 1.5, z], [0, z + 4.6]], -U + 1.9, U - 1.9, ROOF, STUCCO); for (const d of [1, -1]) for (const s of [1, -1]) { const w = V - 1.3, band = [[s * w, z], [s * (w - 0.75), z], [0, z + 4.2], [0, z + 4.95]]; a.prism(s > 0 ? band.reverse() : band, d * (U - 1.9) - 0.2, d * (U - 1.9) + 0.2, "#fbfaf6"); }
  for (const d of [1, -1]) for (const [v, h] of [[0, 1.7], [-1, 1], [1, 1]]) a.panel(d * (U - 1.62), d, [[v - 0.28, z + 0.5], [v + 0.28, z + 0.5], [v, z + 0.5 + h]], GOLD);
  for (let i = 0; i < 4; i++) a.box(U + 0.7 + i * 0.4, U + 1.1 + i * 0.4, -2.4, 2.4, -1, 0.55 - i * 0.18, SHADE);
  // The low wall in front, and the golden chedi behind.
  for (const v0 of [-9, 1.8]) { a.box(U + 7, U + 7.5, v0, v0 + 7.2, -1, 1, STUCCO); a.box(U + 6.8, U + 7.7, v0 + (v0 < 0 ? 6.4 : 0), v0 + (v0 < 0 ? 7.2 : 0.8), -1, 1.5, STUCCO); }
  tower(m, [-19.4, 6.9], 14, T, [[-1, 4.6, STUCCO], [1, 4.6, SHADE], [1.1, 4, STUCCO], [2.2, 3.9, SHADE], [2.3, 3.4, GOLD], [3.4, 3.1, GOLD], [4.8, 2.5, GOLD], [5.9, 1.4, "#b58722"], [6, 1.6, GOLD], [6.6, 1.5, "#b58722"], [6.7, 1.1, GOLD], [9.4, 0.4, GOLD], [9.5, 0.5, GOLD], [12.4, 0.04, GOLD]]);
  m.save("w934122642", "Wat Si Suriyawong", `${SOURCE} The outlines of the hall and the chedi are from OpenStreetMap, and the year, 1879, is from Thai Wikipedia's article on the temple. The heights, about 12 m for both, the arches, the roofs and the colors are estimated from "WatSriSuRiYa WongSaRam.JPG", "WatSriSuRiYa WongSaRam1.JPG" and "WatSriSuRiYa WongSaRam3.JPG" on Wikimedia Commons. They show the front and one side, so the other sides are made up in the same style.`, ["w934122652"]);
}

// The National Museum: the town hall of 1922, one long floor of pink walls around two small courts, under red hipped roofs.
{
  const m = model([13.54108, 99.81768]), T = (-12.6 * PI) / 180, a = axis(m, [-2.6, -6.9], T), PINK = "#e0988a", RED = "#b04a3a", WHITE = "#f3eee6", BLUE = "#4aa9b0", eave = 5;
  const W = 29.6, D = 15.8, wings = [[-W, W, 2.2, D], [-W, W, -D, -6.4]], ends = [[-W, -20.2], [-5, 4.6], [18.9, W]];
  for (const [u0, u1, v0, v1] of wings) { a.box(u0, u1, v0, v1, -1, eave, PINK); hipped(m, a, [u0 - 0.9, u1 + 0.9, v0 - 0.8, v1 + 0.8], eave, eave + 4.2, RED); }
  for (const [u0, u1] of ends) { a.box(u0, u1, -7, 3, -1, eave, PINK); }
  for (const [u0, u1] of ends) { const x = axis(m, a.at((u0 + u1) / 2, -2).slice(0, 2), T + PI / 2), w = (u1 - u0) / 2 + 0.7; x.prism([[-w, eave], [w, eave], [0, eave + 3.7]], -8, 8, RED); }
  // The middle of the front has a taller roof, and the porch before it a round pediment.
  hipped(m, a, [-9.4, 9.4, 3, D + 2.2], eave + 0.15, eave + 5.6, RED, 7); a.box(-8.4, 8.4, D - 1, D + 1.1, -1, eave + 0.1, PINK);
  a.box(-9, 9, D + 1, D + 1.2, 4.3, 4.6, WHITE);
  const f = D + 1.1, p = (u, v, z) => a.at(u, v, z); a.box(-3.1, 3.1, f, f + 4.6, 3.3, 4.5, "#eeb0a4"); a.box(-3.4, 3.4, f - 0.1, f + 4.9, 4.5, 4.8, WHITE); a.box(-3.3, 3.3, f, f + 4.8, -1, 0.3, WHITE);
  for (const u of [-2.6, 2.6]) for (const v of [f + 0.6, f + 4]) a.box(u - 0.45, u + 0.45, v - 0.45, v + 0.45, 0.3, 3.4, "#eeb0a4"); for (const u of [-2.9, 2.9]) tower(m, p(u, f + 4.4).slice(0, 2), 8, 0, [[4.8, 0.42, WHITE], [5.5, 0.42, WHITE], [5.6, 0.3, WHITE], [6.1, 0.1, WHITE]]);
  { const arc = Array.from({ length: 11 }, (_, i) => [2.2 * cos((i * PI) / 10), 4.8 + 1.9 * sin((i * PI) / 10)]), x = axis(m, a.at(0, f + 4.4).slice(0, 2), T + PI / 2); x.prism(arc, -0.2, 0.3, WHITE, "#eeb0a4"); x.panel(0.36, 1, Array.from({ length: 8 }, (_, i) => [0.6 * cos((i * PI) / 4), 5.7 + 0.55 * sin((i * PI) / 4)]), GOLD); }
  // Tall windows with white shutters, and some turquoise ones, on all four outer walls.
  for (let i = 0; i < 16; i++) { const u = -27.6 + i * 3.68; for (const s of [1, -1]) { if (s > 0 && Math.abs(u) < 9) continue; const v = s * (D + 0.05); a.window(u, v, s, 1.05, 1.1, 3.5, i % 4 === 2 ? BLUE : WHITE); a.window(u, v + s * 0.05, s, 0.45, 1.2, 3.4, "#5f5650"); } }
  for (const u of [-6.4, 6.4]) { a.window(u, f + 0.05, 1, 1.05, 1.1, 3.5, WHITE); a.window(u, f + 0.1, 1, 0.45, 1.2, 3.4, "#5f5650"); }
  for (const s of [1, -1]) { const x = axis(m, [-2.6, -6.9], T + (s * PI) / 2); for (let i = 0; i < 8; i++) { const u = -13 + i * 3.7; x.window(u, -W - 0.05, -1, 0.95, 1.1, 3.5, WHITE); x.window(u, -W - 0.1, -1, 0.45, 1.2, 3.4, "#5f5650"); } }
  m.save("r12906115", "Ratchaburi National Museum", `${SOURCE} The outline with its two courts is from OpenStreetMap. Trueid Travel gives the year 1922: https://travel.trueid.net/detail/N4155empRpQ4. The heights, about 9 to 11 m, the roofs, the porch and the colors are estimated from "Ratchaburi National Museum.jpg", "NationalMuseumRatchaburi.JPG" and "NationalMuseumRatchaburi3.JPG" on Wikimedia Commons. They show the front only, so the other sides are made up in the same style.`);
}

// Wat Aranyikawat: a dark prang of stone inside a white gallery, and the old hall of 1895 to the east.
{
  const m = model([13.56706, 99.79908]), T = (5.6 * PI) / 180, c = [-53.6, -2.2], a = axis(m, c, T), STONE = "#8d7c6c", MOSS = "#6d6055";
  a.box(-5.6, 5.6, -5.6, 5.6, -1, 1, STONE, MOSS); a.box(-4.9, 4.9, -4.9, 4.9, 1, 2.2, STONE, MOSS); prang(m, c, T, { low: 2, foot: 5, room: 9.2, top: 22, r: 2.9, light: STONE, dark: MOSS, trident: 1.6 });
  for (let i = 0; i < 9; i++) a.box(3.4 + i * 0.4, 5 + i * 0.4, -1.1, 1.1, -1, 4.9 - i * 0.52, "#a0958a"); prang(m, a.at(-4, 6.6).slice(0, 2), T, { foot: 1.8, room: 3.4, top: 7.6, r: 1.1, light: STONE, dark: MOSS, trident: 0 });
  gallery(m, c, T, { u: 14.2, v: 16.4, d: 4.6, eave: 2.9, ridge: 4.6, tile: "#c4683a", wall: "#efece6", gap: 0 });
  // The old hall: white walls inside rows of square posts, under two steps of brown tiles.
  const h = axis(m, [-14.4, -0.6], (4.6 * PI) / 180), WHITE = "#f0ede6", TILE = "#8f5440"; h.box(-10.9, 10.9, -6.6, 6.6, -1, 0.9, STUCCO, "#cfc8bb"); h.box(-8.4, 8.4, -3.9, 3.9, 0.9, 6.4, WHITE);
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const u = -9.6 + i * 3.2; h.box(u - 0.3, u + 0.3, s * 5.7 - 0.3, s * 5.7 + 0.3, 0.9, 5, WHITE); if (i < 6 && i > 0) { h.window(u - 1.6, s * 3.95, s, 0.6, 1.9, 4.2, "#6b3f31"); } } for (const d of [1, -1]) for (const v of [-2.2, 2.2]) h.box(d * 9.6 - 0.3, d * 9.6 + 0.3, v - 0.3, v + 0.3, 0.9, 5, WHITE);
  { const at = (l) => l.map(([u, v]) => h.at(u, v).slice(0, 2)); m.solid(at([[-10.6, -6.7], [10.6, -6.7], [10.6, 6.7], [-10.6, 6.7]]), 5, at([[-8.6, -3.9], [8.6, -3.9], [8.6, 3.9], [-8.6, 3.9]]), 7, TILE); } h.box(-8.7, 8.7, -4, 4, 6.9, 7.3, WHITE); h.prism([[-4.4, 7.3], [4.4, 7.3], [0, 11.4]], -8.9, 8.9, TILE, WHITE);
  for (const s of [1, -1]) { const v = s * 8.4; h.box(-13, 13, v - 0.15, v + 0.15, -1, 1.1, STUCCO); h.box(s * 13 - 0.15, s * 13 + 0.15, -8.4, 8.4, -1, 1.1, STUCCO); }
  m.save("n6222296485", "Wat Aranyikawat", `${SOURCE} The outlines of the gallery and the hall are from the Overture Maps Foundation. The tower was built around 1487 to 1492 (https://www.onep.go.th/?p=12352) and one of four small towers is left. The hall is from 1895 (Thai Wikipedia). Thai Wikipedia gives the tower 40 m, but it looks lower in photos. Its 23 m, the shapes and the colors are estimated from "Phra Prang Of The Temple.jpg", "026-Wat Aranyikawat.jpg", "Wat Arunyikawat Temple 1.jpg" and "วัดป่า..อรัญญิกาวาส.jpg" on Wikimedia Commons. The lying Buddha has a modern cover and isn't drawn.`);
}

// Chulalongkorn Bridge: the railway bridge over the Mae Klong. It was rebuilt in 1960, so only its plain outline is drawn: two sides and a floor.
{
  const S = [13.54052, 99.824184], N = [13.541935, 99.82421], at = [(S[0] + N[0]) / 2, (S[1] + N[1]) / 2], m = model(at), [p, q] = [m.spot(S), m.spot(N)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), T = Math.atan2(q[1] - p[1], q[0] - p[0]), a = axis(m, [0, 0], T), IRON = "#3f4448", UP = 8; // the track runs about 8 m above the river on this map
  for (const s of [1, -1]) a.box(-L / 2, L / 2, s * 2.5 - 0.25, s * 2.5 + 0.25, UP - 1.2, UP + 0.2, IRON);
  const spans = [[-L / 2 + 1, -L / 6 - 0.5], [-L / 6 + 0.5, L / 6 - 0.5], [L / 6 + 0.5, L / 2 - 1]];
  for (const [u0, u1] of spans) for (const s of [1, -1]) { const v0 = s * 2.5 - 0.15, v1 = s * 2.5 + 0.15, slope = 5; a.box(u0 + slope, u1 - slope, v0, v1, UP + 6.2, UP + 6.7, IRON); for (const [x, y] of [[u0, u0 + slope], [u1 - slope, u1]]) { const up = x === u0, low = up ? x : y, high = up ? y : x, line = [[low - 0.25, -0.3], [low + 0.25, -0.3], [high + 0.25, 6.7], [high - 0.25, 6.7]]; for (const v of [v0, v1]) { const f = line.map(([u, z]) => a.at(u, v, UP + z)); m.face(f, IRON); m.face([...f].reverse(), IRON); } }
    for (let u = u0 + slope; u <= u1 - slope + 0.1; u += (u1 - u0 - 2 * slope) / 6) a.box(u - 0.15, u + 0.15, v0, v1, UP - 0.3, UP + 6.3, IRON); if (s > 0) for (let i = 0; i < 4; i++) { const u = u0 + slope + (i * (u1 - u0 - 2 * slope)) / 3; a.box(u - 0.15, u + 0.15, -2.4, 2.4, UP + 6.3, UP + 6.6, IRON); } }
  m.save("w973495580", "Chulalongkorn Bridge", `${SOURCE} The bridge's line and length are from OpenStreetMap. It was rebuilt in 1960, so only a plain outline is drawn: https://en.wikipedia.org/wiki/Chulalongkorn_Bridge. The three spans, the height of about 7 m and the dark color are estimated from "Chulalongkorn Bridge side.jpg" and "Chulalongkorn Bridge old new.jpg" on Wikimedia Commons.`);
}
