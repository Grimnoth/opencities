// Draws the landmarks of Nakhon Sawan as light 3D models. Run: node site/scripts/art/nakhon-sawan.mjs <github-username>
// Outlines and places are from OpenStreetMap and Overture. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each model's notes.
// Modern landmarks, and those without a known date, are plain shapes in plain colors, and modern statues aren't drawn. Keep them so: LESSONS.md in the place's folder says why.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/nakhon-sawan/", import.meta.url), out = new URL("buildings/", place);
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320;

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

/** Rounded shapes along an axis, from [height, middle along, middle across, half length, half width] rings. */
const round = (m, a, rings, color, n = 14) => { const ring = ([, u, v, ru, rv]) => Array.from({ length: n }, (_, i) => a.at(u + ru * cos((i * 2 * PI) / n), v + rv * sin((i * 2 * PI) / n)).slice(0, 2)); for (let i = 0; i + 1 < rings.length; i++) m.solid(ring(rings[i]), rings[i][0], ring(rings[i + 1]), rings[i + 1][0], color); };
const spot2 = (a, u, v) => a.at(u, v).slice(0, 2);

const rad = (deg) => (deg * PI) / 180;
/** A bent tube, such as a naga's body, through [along, across, up, radius] points of an axis. */
const tube = (m, a, points, color, n = 6) => {
  const rings = points.map(([u, v, z, r], i) => { const p = points[Math.max(0, i - 1)], q = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, du = -(q[2] - p[2]) / l, dz = (q[0] - p[0]) / l; return Array.from({ length: n }, (_, k) => { const t = (k * 2 * PI) / n; return a.at(u + du * r * sin(t), v + r * cos(t), z + dz * r * sin(t)); }); });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.face([rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]].reverse(), color); m.face([rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]], color); }
};
/** A sitting Buddha about 1.9 `k` high. */
const sitting = (m, a, z, k, skin, robe = skin, hair = skin) => { const R = (list, color) => round(m, a, list.map(([h, u, v, ru, rv]) => [z + h * k, u * k, v * k, ru * k, rv * k]), color, 10); R([[0, 0.1, 0, 0.55, 0.95], [0.25, 0.1, 0, 0.5, 0.9], [0.4, 0, 0, 0.35, 0.6]], robe); R([[0.4, 0, 0, 0.32, 0.45], [1, 0, 0, 0.3, 0.52], [1.18, 0, 0, 0.2, 0.3], [1.25, 0, 0, 0.13, 0.13]], robe); R([[1.2, 0, 0, 0.15, 0.15], [1.4, 0.02, 0, 0.21, 0.19], [1.58, 0, 0, 0.18, 0.17]], skin); R([[1.55, 0, 0, 0.19, 0.18], [1.7, 0, 0, 0.09, 0.09], [1.95, 0, 0, 0.02, 0.02]], hair); };

/** A slim chedi `k` meters high: round steps, a bell, rings and a small parasol. */
const slim = (m, p, z, k, r) => tower(m, p, 12, 0, [[z, r * 1.15, DEEP], [z + k * 0.06, r, BRIGHT], [z + k * 0.12, r * 0.92, DEEP], [z + k * 0.18, r * 0.8, GOLD], [z + k * 0.24, r * 0.66, BRIGHT], [z + k * 0.42, r * 0.42, GOLD], [z + k * 0.45, r * 0.5, DEEP], [z + k * 0.48, r * 0.34, GOLD], [z + k * 0.88, r * 0.08, DEEP], [z + k * 0.885, r * 0.28, GOLD], [z + k, 0.03, GOLD], [z + k + 0.01, 0.03, GOLD]]);

// Wat Khiri Wong: Phra Chulamani Pagoda, as a plain golden building on the hilltop, with nine plain chedis.
{
  const m = model([15.71841, 100.125885]), T = rad(162.6), a = axis(m, [0, 0], T), U = 11.2, V = 9.3, p = (u, v) => spot2(a, u, v);
  // The square in front is about 2 m higher than the middle on the map's ground, so the whole model is raised.
  a.box(-U - 5.5, U + 6, -V - 6, V + 6, -4, 0.5, SHADE, "#c9a58a"); for (let i = 0; i < 7; i++) a.box(U + 6 + i * 1.2, U + 7.2 + i * 1.2, -4.2, 4.2, -6, 0.3 - i * 0.28, SHADE);
  a.box(-U, U, -V, V, 0.5, 9.9, GOLD); a.box(U - 0.6, U + 2.3, -2.8, 2.8, 0.5, 5.2, GOLD); a.prism([[-3.6, 4.8], [3.6, 4.8], [0, 10]], U - 0.6, U + 2.6, GOLD, GOLD); a.box(-5.4, 5.4, -4.8, 4.8, 9.9, 12.4, GOLD);
  const cone = (c, z, k, r) => tower(m, c, 12, 0, [[z, r, GOLD], [z + k * 0.45, r * 0.42, GOLD], [z + k, 0.03, GOLD], [z + k + 0.01, 0.03, GOLD]]);
  cone([0, 0], 12.4, 17.6, 3.6); for (const s of [1, -1]) for (const t of [1, -1]) { cone(p(s * (U - 2.6), t * (V - 2.2)), 9.9, 7.6, 1.5); cone(p(s * (U + 2.6), t * (V + 3)), 0.5, 9.4, 1.8); }
  m.save("w1477779826", "Wat Khiri Wong", "Phra Chulamani Pagoda has OpenStreetMap's outline. Its height, about 30 m, its main parts and the color are estimated from the open photos Wat nakhon sawan 3.jpg, Wat nakhon sawan.jpg and พระจุฬามณีเจดีย์ nakhon sawan.jpg on Wikimedia Commons, which show the front. It is from 2018, so it is only a plain shape. That the front looks west-northwest, toward the paved square on open Sentinel-2 pictures, is a guess.", [], { from: [0, 0, -2.2] });
}

// Wat Woranat Banphot: the plain shape of the golden chedi on the top of Khao Kop.
{
  const m = model([15.715228, 100.133532]), c = [0, 0];
  tower(m, c, 28, 0, [[-6, 9.5, SHADE], [0.25, 9.5, "#a8604a"], [0.26, 5, GOLD], [3.3, 3.45, GOLD]]); tower(m, c, 20, 0, [[3.3, 2.3, GOLD], [8.8, 1.08, GOLD], [15.2, 0.03, GOLD], [15.21, 0.03, GOLD]]);
  m.save("n3549062434", "Wat Woranat Banphot", "The golden chedi on the top of Khao Kop, which belongs to the temple at the foot of the hill. Its height, about 15 m, and its colors are estimated from the open photos Chedi Wat Khao Kob 1, 2 and 3.jpg on Wikimedia Commons. OpenStreetMap doesn't have the chedi, so its exact spot on the hilltop is estimated from open Sentinel-2 pictures. No page was found that says how old it is, so it counts as modern and is only a plain shape.");
}

// Phasan, where the Ping and the Nan become the Chao Phraya: a plain roof that rises from the ground and bends over the point of the island.
{
  const m = model([15.70133, 100.142691]), a = axis(m, [0, 0], rad(215.5)), TOP = "#e3e1da";
  /** A plain slab from one end to the other, through [along, up] points, 1 m thick. */
  const slab = (points, v0, v1) => { for (let i = 0; i + 1 < points.length; i++) { const [[u, z], [w, y]] = [points[i], points[i + 1]], g = (k, v, h) => a.at(k, v, h); m.face([g(u, v0, z), g(w, v0, y), g(w, v1, y), g(u, v1, z)], TOP); m.face([g(u, v1, z - 1), g(w, v1, y - 1), g(w, v0, y - 1), g(u, v0, z - 1)], TOP); m.face([g(u, v0, z - 1), g(w, v0, y - 1), g(w, v0, y), g(u, v0, z)], TOP); m.face([g(u, v1, z), g(w, v1, y), g(w, v1, y - 1), g(u, v1, z - 1)], TOP); } const [[u, z], [w, y]] = [points[0], points.at(-1)]; m.face([a.at(u, v1, z - 1), a.at(u, v0, z - 1), a.at(u, v0, z), a.at(u, v1, z)], TOP); m.face([a.at(w, v0, y - 1), a.at(w, v1, y - 1), a.at(w, v1, y), a.at(w, v0, y)], TOP); };
  slab([[-31, 0.6], [6, 13], [16, 14], [34, 8.6]], -3.4, 5); a.box(-8, 5, -3, 4.4, -5, 7, "#c9c6bd");
  for (const v of [-2, 3.6]) tower(m, spot2(a, 13, v), 8, 0, [[-7, 0.45, TOP], [12.6, 0.4, TOP], [12.61, 0.4, TOP]]);
  m.save("n11212239866", "Phasan", "The place and length come from an outline in Overture, because OpenStreetMap only has a point here. The height, about 14 m, and the line of the roof are estimated from one open photo, Pasan, the origin of Chao Phraya River, illuminated at night.jpg on Wikimedia Commons, which shows the lit roof from across the river. The color by day, and that the roof bends over the point of the island, are guesses. It is from 2018, so it is only a plain shape.");
}

// Sawan Park: only the round white terrace. The golden dragon on it has no known date, so it isn't drawn.
{
  const m = model([15.697587, 100.121876]); for (const [z, r] of [[0, 11], [1.3, 9.6], [2.6, 8]]) tower(m, [0, 0], 24, 0, [[z - (z ? 0 : 4), r, WHITE], [z + (z > 2 ? 0.5 : 1.3), r, WHITE]]);
  m.save("n4935897321", "Sawan Park", "The round terrace at the park's entrance, about 3 m high, estimated from the open photos Dragon of Sawan Park.jpg and A glimpse of Sawan Park at night.jpg on Wikimedia Commons. OpenStreetMap only has a point for the monument, so the terrace stands beside that point on an outline in Overture. The golden dragon on it is left out, because no page was found that says how old it is.");
}

// The map fills both hills with trees and doesn't know the paved squares or the terrace in the park, so the trees on those go. Each piece is [middle, turn, back, front, right, left] in meters. This needs the finished map, so run the script again after "npm run new".
if (existsSync(new URL("trees.bin", place))) {
  const { center } = JSON.parse(readFileSync(new URL("place.json", place))), file = new URL("trees.bin", place), b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [], KX = KY * cos((center[0] * PI) / 180);
  const CLEAR = [[[15.71841, 100.125885], 162.6, -26, 100, -22, 22], [[15.715228, 100.133532], 0, -50, 45, -28, 34], [[15.697587, 100.121876], 0, -13, 13, -13, 13]];
  for (let i = 0; i < list.length; i += 3) {
    const x = list[i] / 2, y = list[i + 1] / 2;
    if (!CLEAR.some(([[la, lo], deg, u0, u1, v0, v1]) => { const p = x - (lo - center[1]) * KX, q = y - (la - center[0]) * KY, t = rad(deg), u = p * cos(t) + q * sin(t), v = q * cos(t) - p * sin(t); return u > u0 && u < u1 && v > v0 && v < v1; })) kept.push(list[i], list[i + 1], list[i + 2]);
  }
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer)); console.log(`Trees: ${(list.length - kept.length) / 3} taken away, ${kept.length / 3} kept`);
}
