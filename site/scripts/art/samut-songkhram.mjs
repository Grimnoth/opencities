// Landmarks of Samut Songkhram and Amphawa, in Thailand, as light 3D models: Wat Bang Kung under its banyan roots, Wat Amphawan Chetiyaram, Wat Bang Khae Yai and the old hall of Wat Bang Kaphom.
// Spots are from OpenStreetMap, and outlines from there or from Overture. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file and in SOURCES.md.
// Buildings from about 1940 on, or without a known date, keep plain shapes, and modern statues aren't drawn. Keep it so: LESSONS.md in the place's folder says why.
// Run after "npm run new": node site/scripts/art/samut-songkhram.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/samut-songkhram/", import.meta.url), out = new URL("buildings/", place);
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
const SOURCE = "Drawn in code by site/scripts/art/samut-songkhram.mjs.";

const TILE = "#a2452f", MAROON = "#6e2a26", STONE = "#cfc7b6", WOOD = "#6f5a48";
/** Pointed frames with dark leaves, in a row on both long walls. */
const windows = (a, spots, v, low, high, frame, leaf = "#3d2b22") => { for (const s of [1, -1]) for (const u of spots) { const at = (w, z0, z1, tip, off) => { const q = [[u - w, z0], [u + w, z0], [u + w, z1], [u, tip], [u - w, z1]].map(([x, z]) => a.at(x, s * (v + off), z)); return s > 0 ? q.reverse() : q; }; a.box(u - 0.95, u + 0.95, s > 0 ? v : -v - 0.12, s > 0 ? v + 0.12 : -v, low - 0.35, low, frame); a.m.face(at(0.85, low, high, high + 1.3, 0.12), frame); a.m.face(at(0.5, low + 0.1, high - 0.1, high + 0.35, 0.26), leaf); } };
/** A low wall with posts around a yard, open in the middle of the end that `gap` names. */
function yard(a, u0, u1, v, high, color, gap = 1) { for (const s of [1, -1]) a.box(u0, u1, s * v - 0.2, s * v + 0.2, -1, high, color); for (const [u, d] of [[u0, -1], [u1, 1]]) for (const [p, q] of d === gap ? [[-v, -1.5], [1.5, v]] : [[-v, v]]) a.box(u - 0.2, u + 0.2, p, q, -1, high - 0.02, color);
  for (const u of [u0, u1]) for (const v0 of [-v, v]) tower(a.m, a.at(u, v0).slice(0, 2), 4, a.turn, [[-1, 0.75, color], [high + 0.35, 0.75, color], [high + 0.36, 0.5, color], [high + 1.1, 0.06, color]]); }
/** A thin, tall chedi with stepped corners. */
const chedi = (m, c, turn, r, high, light, dark) => { const z = (k) => high * k; steps(m, c, turn, [[-1, r, light], [z(0.09), r, dark], [z(0.1), r * 0.86, light], [z(0.17), r * 0.82, dark], [z(0.18), r * 0.7, light], [z(0.26), r * 0.64, dark], [z(0.27), r * 0.54, light], [z(0.35), r * 0.47, dark], [z(0.36), r * 0.4, light], [z(0.44), r * 0.33, dark]]); tower(m, c, 10, turn, [[z(0.44), r * 0.34, light], [z(0.56), r * 0.24, dark], [z(0.57), r * 0.28, light], [z(0.6), r * 0.25, dark], [z(0.61), r * 0.17, light], [z(0.82), r * 0.08, dark], [z(1), 0.03, light]]); };
const drawn = (m, c, turn) => Object.assign(axis(m, c, turn), { m, turn });

// Wat Bang Kung: a small brick hall from the time of Ayutthaya, held together by the roots of banyan trees that grew over it.
{
  const m = model([13.44611, 99.94108]), T = (9.5 * PI) / 180, a = drawn(m, [6.2, 1.8], T), ROOT = "#a08f78", BARK = "#857560", LEAF = ["#4f7a35", "#5d8a3c", "#3f6a2e", "#6b9645"], roll = chance(4711), U = 11.4, V = 4.5, wall = 5.4;
  a.box(-U, U, -V, V, -1, wall, "#b9ab97", BARK); a.prism([[-V, wall], [V, wall], [0, wall + 3.1]], -U, U, BARK, "#a4826a");
  // Doors at both ends and windows on the long sides, which the roots leave open.
  for (const d of [1, -1]) { a.panel(d * (U + 0.1), d, [[-1.25, 0], [1.25, 0], [1.25, 3.4], [-1.25, 3.4]], "#e0d6c3"); a.panel(d * (U + 0.24), d, [[-0.9, 0], [0.9, 0], [0.9, 3.05], [-0.9, 3.05]], "#3a2f26"); }
  for (const s of [1, -1]) for (const u of [-5.6, 0, 5.6]) { a.window(u, s * (V + 0.1), s, 0.75, 1.4, 3.5, "#d8cdb8"); a.window(u, s * (V + 0.24), s, 0.5, 1.6, 3.3, "#3a2f26"); }
  // Roots run down the walls from the crown, and spread at the foot.
  const root = (at, w, lean) => { const ring = (o, k, x) => [[-k, 0], [k, 0], [k, 1], [-k, 1]].map(([p, q]) => at(p + x, o + q * k * 1.2)); m.solid(ring(0.05, w * 1.9, lean), -1, ring(0.02, w, lean * 0.4), 2.2, ROOT, BARK); m.solid(ring(0.02, w, lean * 0.4), 2.2, ring(-0.35, w * 0.8, 0), wall + 1.2, BARK); };
  for (const s of [1, -1]) for (let u = -U + 0.4; u < U; u += 0.85 + roll() * 0.9) { const near = Math.min(...[-5.6, 0, 5.6].map((k) => Math.abs(u - k))), w = 0.13 + roll() * 0.24, lean = (roll() - 0.5) * 1.1; if (near > 0.95) root((p, o) => { const q = a.at(u + p * -s, s * (V + o)); return q.slice(0, 2); }, w, near > 1.7 ? lean : 0); }
  for (const d of [1, -1]) for (const v of [-4.1, -3.3, -2.4, -1.75, 1.75, 2.5, 3.2, 4]) root((p, o) => a.at(d * (U + o), v + p * d).slice(0, 2), 0.16 + roll() * 0.22, 0);
  // The crown: rounded clumps of leaves on top, and some that hang over the eaves.
  const clump = (u, v, z, r, k) => { const c = a.at(u, v).slice(0, 2), t = roll() * 6; tower(m, c, 7, t, [[z - r * 0.62, r * 0.45, LEAF[k % 4]], [z - r * 0.2, r * 0.98, LEAF[k % 4]], [z + r * 0.25, r * 0.92, LEAF[(k + 1) % 4]], [z + r * 0.62, r * 0.58, LEAF[(k + 1) % 4]], [z + r * 0.8, r * 0.2, LEAF[(k + 1) % 4]]]); };
  let k = 0; for (const [u, v, z, r] of [[-9.4, 0.4, 9, 3.4], [-5, -1.6, 10.6, 4], [-0.6, 1.4, 11.8, 4.5], [4.2, -1, 11, 4.2], [8.8, 0.6, 9.4, 3.5], [-7.4, 3.6, 7.4, 2.5], [-2.6, 4.5, 7.7, 2.6], [2.8, 4.6, 7.6, 2.5], [7.2, 3.9, 7.4, 2.4], [-8, -3.9, 7.4, 2.4], [-3, -4.7, 7.8, 2.6], [1.8, -4.6, 7.7, 2.6], [6.8, -4.1, 7.4, 2.5], [-11.4, -1.6, 7.2, 2.1], [11.2, -1.4, 7.4, 2.1], [11, 2.2, 7.2, 1.9]]) clump(u, v, z, r, k++);
  m.save("w1372919704", "Wat Bang Kung", `${SOURCE} The outline, about 25 m by 11 m, is from OpenStreetMap. The hall is from the time of Ayutthaya, and banyan roots cover it. Its height of about 8 m, the crown up to 15 m, the doors, windows, roots and colors are estimated from "Bang Khon Thi - Wat Bang Kung วัดบางกุ้ง (2022) - img 03.jpg", "Wat Bang Kung Ahoerstemeier 2.jpg" and other photos in SOURCES.md. They show parts of the hall, so where each root runs is made up.`);
}

// Wat Amphawan Chetiyaram: a white prang inside a gallery, and the ordination hall with its yard.
{
  const m = model([13.42606, 99.95358]), T = (-0.9 * PI) / 180, c = [-4.2, -3.2], WHITE = "#efede7", GREY = "#cfccc4", RED = "#8e3b2c";
  prang(m, c, T, { foot: 5.6, room: 9.6, top: 19.4, r: 2.9, light: WHITE, dark: GREY });
  gallery(m, c, T, { u: 18, v: 12.8, d: 4.6, eave: 3.4, ridge: 5.4, tile: RED, wall: WHITE, gap: 0 });
  // A row of slender chedis stands along the gallery's outer wall.
  { const a = axis(m, c, T); for (let i = 0; i < 6; i++) chedi(m, a.at(-14 + i * 5.6, -16).slice(0, 2), T, 1.25, 7, "#dcd8ce", "#a9a498"); }
  const a = drawn(m, [35.6, 16], T), V = 5.3, BLUE = "#2f7f96";
  a.box(-18.6, 18.6, -10.6, 10.6, -1, 0.12, "#b3705a"); yard(a, -19.4, 19.4, 11.2, 0.95, WHITE);
  a.box(-13.4, 14.4, -V - 0.9, V + 0.9, -1, 0.8, WHITE); a.box(-12.4, 9.2, -V, V, 0.8, 7.2, WHITE); windows(a, [-10.4, -7, -3.6, -0.2, 3.2, 6.6], V, 2.2, 4.2, GOLD);
  for (const d of [1, -1]) { const u = d > 0 ? 9.2 : -12.4; for (const v of [-2.9, 2.9]) { a.panel(u + d * 0.12, d, [[v - 1, 0.8], [v + 1, 0.8], [v + 1, 3.9], [v, 5.1], [v - 1, 3.9]], GOLD); a.panel(u + d * 0.26, d, [[v - 0.62, 0.8], [v + 0.62, 0.8], [v + 0.62, 3.7], [v - 0.62, 3.7]], "#33261f"); } }
  // Two roofs, the higher one behind, with gold trim and a blue gable with white flowers.
  for (const [u0, u1, ridge, eave, w, out] of [[-10.6, 6.6, 14.8, 6.7, 7.6, [1, 1]], [5.9, 10.6, 13.9, 6.5, 7.4, [0, 1]], [-13.4, -9.9, 13.9, 6.5, 7.4, [1, 0]]]) a.roof({ u0, u1, w, ridge, eave, tile: RED, trim: GOLD, horn: GOLD, out });
  for (const [u, d] of [[10, 1], [-12.8, -1]]) { a.gable(u, d, 7.4, 13.9, 6.5, WHITE); a.panel(u + d * 0.12, d, [[-2.9, 9.6], [2.9, 9.6], [0, 13.2]], GOLD); a.panel(u + d * 0.26, d, [[-2.35, 9.85], [2.35, 9.85], [0, 12.8]], BLUE); for (const [v, z] of [[-1.3, 10.2], [0, 10.2], [1.3, 10.2], [-0.65, 11], [0.65, 11], [0, 11.8]]) a.panel(u + d * 0.4, d, [[v - 0.2, z], [v, z - 0.2], [v + 0.2, z], [v, z + 0.2]], WHITE); }
  // The front porch has a sloping roof on white columns, and the back a smaller one.
  for (const [u, d, reach] of [[10.2, 1, 5.4], [-13, -1, 3]]) { const p = [[u, -6.9], [u + d * reach, -7.4], [u + d * reach, 7.4], [u, 6.9]], up = [7.4, 7.4 - reach * 0.52]; const q = [a.at(p[0][0], p[0][1], up[0]), a.at(p[1][0], p[1][1], up[1]), a.at(p[2][0], p[2][1], up[1]), a.at(p[3][0], p[3][1], up[0])]; m.face(d > 0 ? q : [...q].reverse(), RED); const under = q.map(([e, n, z]) => [e, n, z - 0.25]); m.face(d > 0 ? under.reverse() : under, SHADE); a.box(Math.min(u + d * reach, u + d * (reach + 0.15)), Math.max(u + d * reach, u + d * (reach + 0.15)), -7.4, 7.4, up[1] - 0.35, up[1] + 0.08, MAROON); }
  for (const v of [-5.6, -1.9, 1.9, 5.6]) { a.box(13.5, 14.2, v - 0.35, v + 0.35, 0.8, 5.1, WHITE); a.box(13.42, 14.28, v - 0.43, v + 0.43, 4.4, 4.75, GOLD); } for (const [p, q] of [[-5.6, -1.9], [1.9, 5.6]]) a.box(13.75, 13.95, p, q, 0.8, 1.7, WHITE); for (let i = 0; i < 3; i++) a.box(14.4 + i * 0.4, 14.8 + i * 0.4, -1.6, 1.6, -1, 0.6 - i * 0.2, WHITE);
  for (const u of [-16.6, 0, 16.6]) for (const s of [1, -1]) tower(m, a.at(u, s * 8.9).slice(0, 2), 4, T, [[-1, 1.1, WHITE], [0.7, 1.1, GREY], [0.72, 0.75, WHITE], [1.6, 0.7, WHITE], [1.7, 0.5, WHITE], [2.6, 0.08, WHITE]]);
  m.save("n1571940335", "Wat Amphawan Chetiyaram", `${SOURCE} OpenStreetMap has only the temple's spot. The gallery and the hall's yard follow outlines that Microsoft found, from the Overture Maps Foundation. Which outline is which, the heights of about 21 m and 15 m, and the colors are estimated from "Wat Amphawan Chetiyaram (2022-06) - img 13.jpg", "img 14.jpg" and "วัดอัมพวันเจติยารามIMG 3720.jpg" on Wikimedia Commons, with others in SOURCES.md. The number of chedis is estimated too. The statue of King Rama II is modern and left out.`);
}

// Wat Bang Khae Yai: an ordination hall and a tall old chedi inside a gallery of sandstone Buddhas.
{
  const m = model([13.43017, 99.94668]), T = (-3.6 * PI) / 180, c = [-94.9, -31.5], a = drawn(m, c, T), CREAM = "#ddd3c0", BROWN = "#8f4a35", V = 4.4;
  gallery(m, c, T, { u: 21, v: 15.4, d: 4, eave: 3, ridge: 4.8, tile: BROWN, wall: CREAM, gap: 0 });
  a.box(-15.6, 5.2, -V - 2.2, V + 2.2, -1, 0.9, CREAM, "#b7a08d"); a.box(-14.4, 1.2, -V, V, 0.9, 6.6, CREAM); windows(a, [-12, -8.6, -5.2, -1.8], V, 2.2, 3.9, STONE);
  for (const v of [-2.3, 2.3]) { a.panel(1.32, 1, [[v - 0.9, 0.9], [v + 0.9, 0.9], [v + 0.9, 3.8], [v, 4.8], [v - 0.9, 3.8]], STONE); a.panel(1.46, 1, [[v - 0.55, 0.9], [v + 0.55, 0.9], [v + 0.55, 3.6], [v - 0.55, 3.6]], "#3b2c22"); }
  for (const v of [-V - 0.9, -1.8, 1.8, V + 0.9]) a.box(4, 4.6, v - 0.3, v + 0.3, 0.9, v * v < 9 ? 8.4 : 5.6, CREAM);
  for (const s of [1, -1]) for (const u of [-13.4, -9.6, -5.8, -2, 1.2]) a.box(u - 0.25, u + 0.25, s > 0 ? V + 1.4 : -V - 1.9, s > 0 ? V + 1.9 : -V - 1.4, 0.9, 5.4, CREAM);
  for (const [u0, u1, ridge, eave, out] of [[-12.4, 1.8, 13, 5.7, [1, 1]], [1.1, 5.4, 12.1, 5.5, [0, 1]], [-15.6, -11.7, 12.1, 5.5, [1, 0]]]) a.roof({ u0, u1, w: 7, ridge, eave, tile: BROWN, trim: WOOD, horn: "#4c4038", out });
  for (const [u, d] of [[4.9, 1], [-15.1, -1]]) { a.gable(u, d, 7, 12.1, 5.5, "#7d4a36"); a.panel(u + d * 0.12, d, [[-2.6, 8.4], [2.6, 8.4], [0, 11.4]], "#9b6a45"); }
  a.box(8.6, 15.4, -3.4, 3.4, -1, 1, "#c4baa6", "#8d8474"); chedi(m, a.at(12, 0).slice(0, 2), T, 2.9, 12.6, "#c9c0ae", "#6d665b"); for (const v of [-8.4, 8.4]) chedi(m, a.at(13.6, v).slice(0, 2), T, 1.1, 5.6, "#e4ddcd", "#b9b09d");
  m.save("w538394327", "Wat Bang Khae Yai", `${SOURCE} The gallery follows a building of about 43 m by 32 m on OpenStreetMap. Thai Wikipedia's article on the temple describes the gallery around the ordination hall, the chedi in front of it, and the date, 1814. That this outline is the gallery, that the hall faces the canal in the east, the heights of about 13 m, the back and the colors are estimated. The front and the chedi follow "เจดีย์เหลี่ยมย่อมุมสิบสอง.jpg" on Wikimedia Commons, with others in SOURCES.md.`);
}

// Wat Bang Kaphom: a small white hall with leaning walls and round doors, which holds four Buddha footprints.
{
  const m = model([13.41475, 99.96317]), T = (134.5 * PI) / 180, a = drawn(m, [30.5, 18.4], T), WHITE = "#f1eeea", ORANGE_TILE = "#c9742c", YELLOW = "#d8b25c", U = 6.25, V = 4;
  const ring = (u, v) => [[-u, -v], [u, -v], [u, v], [-u, v]].map((p) => a.at(...p).slice(0, 2));
  a.box(-10.8, 10.8, -7.6, 7.6, -1, 0.1, "#b7a08d"); yard(a, -11.4, 11.4, 8.2, 0.9, WHITE);
  m.solid(ring(U + 0.75, V + 0.75), -1, ring(U + 0.7, V + 0.7), 0.7, WHITE); m.solid(ring(U + 0.45, V + 0.45), 0.7, ring(U, V), 5.3, WHITE);
  // A skirt of tiles on all four sides, and a steep roof with stucco gables above it.
  m.solid(ring(U + 1, V + 1), 4.75, ring(U + 1, V + 1), 5, MAROON); m.solid(ring(U + 1, V + 1), 5, ring(U - 0.9, V - 1.2), 6.5, ORANGE_TILE); m.solid(ring(U - 0.8, V - 1.1), 6.5, ring(U - 0.8, V - 1.1), 6.8, WHITE);
  const top = [[-3.2, 6.6], [3.2, 6.6], [1.5, 8.1], [0, 10], [-1.5, 8.1]]; a.prism(top, -U + 1, U - 1, ORANGE_TILE, "#cfc4b2"); for (const d of [1, -1]) for (const s of [1, -1]) for (const [p, q] of [[[3.35, 6.6], [1.6, 8.1]], [[1.6, 8.1], [0, 10.15]]]) { const band = [[s * p[0], p[1]], [s * q[0], q[1]], [s * q[0], q[1] - 0.42], [s * (p[0] - 0.4), p[1]]]; a.prism(s > 0 ? band : band.reverse(), d * (U - 1) - 0.18, d * (U - 1) + 0.18, "#fbfaf6"); }
  for (const s of [1, -1]) for (const d of [1, -1]) { const p = a.at(d * (U + 1), s * (V + 1)).slice(0, 2), q = a.at(d * (U - 0.9), s * (V - 1.2)).slice(0, 2), low = m.along(p, q, 0.14); m.solid([low[0], low[1], low[2], low[3]], 4.95, m.along(a.at(d * (U - 0.8), s * (V - 1.1)).slice(0, 2), a.at(d * (U - 1), s * (V - 1.3)).slice(0, 2), 0.14), 6.72, "#fbfaf6"); }
  // At both ends an awning on two posts shelters a round door in a yellow frame.
  for (const d of [1, -1]) { const q = [[U + 0.1, -2.6, 4.5], [U + 3, -3.7, 3.25], [U + 3, 3.7, 3.25], [U + 0.1, 2.6, 4.5]].map(([u, v, z]) => a.at(d * u, d * v, z)); m.face(q, ORANGE_TILE); m.face(q.map(([e, n, z]) => [e, n, z - 0.18]).reverse(), MAROON); for (const s of [1, -1]) { const side = [a.at(d * (U + 0.1), s * 2.6, 4.5), a.at(d * (U + 3), s * 3.7, 3.25), a.at(d * (U + 0.1), s * 3.7, 3.25)]; m.face(s * d > 0 ? side.reverse() : side, ORANGE_TILE); a.box(Math.min(d * (U + 2.5), d * (U + 2.72)), Math.max(d * (U + 2.5), d * (U + 2.72)), s * 2.5 - 0.11, s * 2.5 + 0.11, -1, 3.2, MAROON); }
    a.box(d > 0 ? U + 2.95 : -U - 3.1, d > 0 ? U + 3.1 : -U - 2.95, -3.7, 3.7, 3, 3.3, MAROON);
    a.box(Math.min(d * U, d * (U + 0.62)), Math.max(d * U, d * (U + 0.62)), -1.55, 1.55, 0.1, 3, YELLOW); const disc = Array.from({ length: 14 }, (_, i) => [cos((i * PI) / 7), 1.45 + sin((i * PI) / 7)]); a.panel(d * (U + 0.76), d, disc.map(([v, z]) => [v * 1.16, 1.45 + (z - 1.45) * 1.16]), "#8c6a2f"); a.panel(d * (U + 0.92), d, disc, "#2c211b"); }
  for (const s of [1, -1]) { a.window(0, s * (V + 0.5), s, 0.6, 1.9, 3.5, YELLOW); a.window(0, s * (V + 0.66), s, 0.42, 2.05, 3.35, "#33261f"); }
  m.save("n1591714998", "Wat Bang Kaphom", `${SOURCE} The size of the hall, 11.49 m by 7.01 m inside with walls 50 cm thick, its doors and windows, and its date, after 1767, are from a thesis of 2024 at King Mongkut's Institute of Technology Ladkrabang, named in SOURCES.md. The spot follows the outline from the Overture Maps Foundation that fits this size, which is an estimate. The height of about 10 m, the wall around the yard and the colors are estimated from "วัดบางกะพ้อมจังหวัดสมุทรสงคราม 38.JPG" and "โบสถ์วัดบางกะพ้อมจังหวัดสมุทรสงคราม 02.JPG".`);
}
