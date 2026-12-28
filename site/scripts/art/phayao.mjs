// Draws the landmarks of Phayao as light 3D models. Run: node site/scripts/art/phayao.mjs <github-username>
// Outlines and places are from OpenStreetMap and Overture. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each model's notes.
// Modern landmarks, and those without a known date, are plain shapes in plain colors, and modern statues aren't drawn. Keep them so: LESSONS.md in the place's folder says why.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/phayao/", import.meta.url), out = new URL("buildings/", place);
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
const pick = (list, r) => list[Math.floor(r() * list.length)];

/** A hall with its long side along the axis and roofs that step down toward both ends. */
function hall(a, { half, w, wall, steps, base, tile, trim, horn, white, front, door, pillars }) {
  a.box(-half - 1.4, half + 1.4, -w - 0.9, w + 0.9, -4, base, SHADE); a.box(-half, half, -w * 0.8, w * 0.8, base, steps[0][2] + (steps[0][1] - steps[0][2]) * 0.05, white);
  for (const [h, ridge, eave] of steps) a.roof({ u0: -h, u1: h, w, ridge, eave, tile, trim, horn });
  const [, ridge, eave] = steps[0];
  for (const d of [1, -1]) { a.gable(d * (half + 0.02), d, w * 0.97, ridge, eave, front); a.panel(d * (half + 0.08), d, [[-1.1, base], [1.1, base], [1.1, base + 3.3], [0, base + 4.3], [-1.1, base + 3.3]], door); for (let i = 0; i < 4; i++) a.box(Math.min(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), Math.max(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), -2, 2, -3, base - 0.25 - i * 0.28, "#b9aea2"); if (pillars) for (const v of [-0.7, -0.25, 0.25, 0.7]) { const p = m0(a, d * (half + 0.9), v * w); a.m.solid(p, base, p, eave + (ridge - eave) * 0.2, pillars); } }
  for (let u = -half + 2.6; u <= half - 2.4; u += 3.6) for (const s of [1, -1]) a.window(u, s * (w * 0.8 + 0.05), s, 0.55, base + 1.2, base + 3.2, "#6a3a28");
}
const m0 = (a, u, v) => a.m.circle(a.at(u, v).slice(0, 2), 0.38, 8);

const LEAF = ["#5c7c39", "#66873f", "#547334", "#6f9147"], chances = chance(29);
/** A larger tree, made of two rounded steps. */
const shade = (m, c, k) => { const t = m.circle(c, 0.25, 4), color = pick(LEAF, chances); m.solid(t, -1, t, k, "#5b4a35"); m.solid(m.circle(c, k * 0.75, 7), k * 0.8, m.circle(c, k, 7), k * 1.4, color); m.solid(m.circle(c, k, 7), k * 1.4, m.circle(c, k * 0.45, 7), k * 2.2, color); };
/** Rounded shapes along an axis, from [height, middle along, middle across, half length, half width] rings. */
const round = (m, a, rings, color, n = 14) => { const ring = ([, u, v, ru, rv]) => Array.from({ length: n }, (_, i) => a.at(u + ru * cos((i * 2 * PI) / n), v + rv * sin((i * 2 * PI) / n)).slice(0, 2)); for (let i = 0; i + 1 < rings.length; i++) m.solid(ring(rings[i]), rings[i][0], ring(rings[i + 1]), rings[i + 1][0], color); };
const spot2 = (a, u, v) => a.at(u, v).slice(0, 2);

const sq = (h) => h * Math.SQRT2, rad = (deg) => (deg * PI) / 180;
/** Four sides of a square, each as an axis that points away from the middle. */
const sides = (m, c, T) => [0, 1, 2, 3].map((i) => axis(m, c, T + (i * PI) / 2));

/** A bent tube, such as a naga's body, through [along, across, up, radius] points of an axis. */
const tube = (m, a, points, color, n = 6) => {
  const rings = points.map(([u, v, z, r], i) => { const p = points[Math.max(0, i - 1)], q = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, du = -(q[2] - p[2]) / l, dz = (q[0] - p[0]) / l; return Array.from({ length: n }, (_, k) => { const t = (k * 2 * PI) / n; return a.at(u + du * r * sin(t), v + r * cos(t), z + dz * r * sin(t)); }); });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.face([rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]].reverse(), color); m.face([rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]], color); }
};
/** A sitting Buddha about 1.9 `k` high. */
const sitting = (m, a, z, k, skin, robe = skin, hair = skin) => { const R = (list, color) => round(m, a, list.map(([h, u, v, ru, rv]) => [z + h * k, u * k, v * k, ru * k, rv * k]), color, 10); R([[0, 0.1, 0, 0.55, 0.95], [0.25, 0.1, 0, 0.5, 0.9], [0.4, 0, 0, 0.35, 0.6]], robe); R([[0.4, 0, 0, 0.32, 0.45], [1, 0, 0, 0.3, 0.52], [1.18, 0, 0, 0.2, 0.3], [1.25, 0, 0, 0.13, 0.13]], robe); R([[1.2, 0, 0, 0.15, 0.15], [1.4, 0.02, 0, 0.21, 0.19], [1.58, 0, 0, 0.18, 0.17]], skin); R([[1.55, 0, 0, 0.19, 0.18], [1.7, 0, 0, 0.09, 0.09], [1.95, 0, 0, 0.02, 0.02]], hair); };
/** A parasol on a pole. */
const parasol = (m, p, foot, top, r, color = DEEP, under = BRIGHT) => tower(m, p, 12, 0, [[foot, 0.14, DEEP], [top - 1.4, 0.13, DEEP], [top - 1.399, r, color], [top - 0.7, r * 0.96, under], [top - 0.2, 0.15, GOLD], [top + 0.8, 0.03, GOLD], [top + 0.81, 0.03, GOLD]]);

/** A plain hall along the axis: a base, a body and one straight roof. */
const simple = (a, { half, w, base, eave, ridge, wall, tile }) => { a.box(-half - 1.2, half + 1.2, -w - 0.6, w + 0.6, -4, base, SHADE); a.box(-half, half, -w * 0.8, w * 0.8, base, eave + 0.6, wall); a.prism([[-w, eave], [w, eave], [0, ridge]], -half - 1, half + 1, tile, wall); };

// Wat Si Khom Kham: the plain shape of the ordination hall in the lake, with its terrace and the way across the water.
{
  const m = model([19.175803, 99.88915]), a = axis(m, [0, 0], rad(18.7));
  a.box(-18, 18, -11, 11, -2, 1.2, WHITE, "#c9b8a6"); a.box(-12.4, 12.4, -4, 4, 1.2, 5.4, "#f1ece2"); a.prism([[-5.9, 4.3], [5.9, 4.3], [0, 14.2]], -14, 14, "#aeb2b8", "#f1ece2");
  // The map's water rises toward the shore, so the way across climbs faster and ends on land, and the whole model stands 0.7 m higher.
  const up = (u) => 1.25 + 2.05 * Math.min(1, (u - 18) / 24), TILE = "#b9775a";
  for (const [u0, u1] of [[18, 42], [42, 56]]) { const side = (v) => [a.at(u0, v, -2), a.at(u1, v, -2), a.at(u1, v, up(u1)), a.at(u0, v, up(u0))]; m.face(side(-3.2), SHADE); m.face(side(3.2).reverse(), SHADE); m.face([a.at(u0, -3.2, up(u0)), a.at(u1, -3.2, up(u1)), a.at(u1, 3.2, up(u1)), a.at(u0, 3.2, up(u0))], TILE); }
  m.face([a.at(56, -3.2, -2), a.at(56, 3.2, -2), a.at(56, 3.2, up(56)), a.at(56, -3.2, up(56))], SHADE);
  m.save("w534387042", "Wat Si Khom Kham", "The outline is OpenStreetMap's. The ordination hall's height, about 14 m, the terrace, the way across the water and the colors are estimated from the open photo Phayao - Ubosot (ordination hall) at Wat Si Khom Kham Jan 2024.jpg on Wikimedia Commons, which shows the front. The hall is from 1985, so it is only a plain shape. The main hall with the great Buddha keeps its plain block, because the open photos show only its inside.", [], { from: [0, 0, -0.7] });
}

// Wat Phra That Chom Thong: the plain shape of the golden chedi on the hill, and its galleries.
{
  const m = model([19.184104, 99.888416]), c = [2.65, -2], T = rad(57.5);
  tower(m, c, 4, T, [[-4, sq(8.6), SHADE], [0.7, sq(8.6), "#cdc6b8"], [0.701, sq(5.9), GOLD], [1.8, sq(5.2), GOLD], [10.6, sq(5.2), GOLD]]); tower(m, c, 18, 0, [[10.6, 4.9, GOLD], [20.4, 1.1, GOLD], [28, 0.04, GOLD], [28.01, 0.04, GOLD]]);
  for (const line of [[[12, -42.2], [30.9, -12.1], [13.5, -0.5]], [[13, 4], [-2.7, 14], [-22.2, -14.4]]]) for (let i = 0; i < 2; i++) { const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, g = axis(m, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], Math.atan2(q[1] - p[1], q[0] - p[0])); g.box(-l + (i ? 0 : 0.4), l, -2.2, 2.2, -4, 2.8, WHITE); g.prism([[-3.1, 2.5], [3.1, 2.5], [0, 5]], -l - 0.4, l + 0.4, "#a5482f", WHITE); }
  m.save("n11235911872", "Wat Phra That Chom Thong", "The chedi stands where OpenStreetMap marks it, with its size from Overture, and the galleries have OpenStreetMap's outlines. The heights, about 28 m for the chedi, and the colors are estimated from the open photos พระธาตุจอมทอง(1).JPG to (4).JPG, พระธาตุจอมทอง.JPG, พระธาตุจอมทองพะยาว.jpg and Jomthong23.jpg on Wikimedia Commons. No page was found that says how old it is, so it counts as modern and is only a plain shape.", ["w1212763476", "w1212763477"]);
}

// The nagas of Phayao Lake: only the stone edge they stand on, and the plain shape of the golden chedi in the water. The nagas have no known date, so they aren't drawn.
{
  const m = model([19.168497, 99.895281]), land = axis(m, [0, 0], rad(17)), shore = axis(m, spot2(land, 12, 0), rad(107));
  shore.box(-24, 24, -1.6, 1.6, -3, 0.5, "#bdb5a6");
  tower(m, [0, 0], 4, rad(17), [[-3, sq(3.1), WHITE], [1.6, sq(2.2), GOLD], [4.6, sq(1.5), GOLD]]); tower(m, [0, 0], 12, 0, [[4.6, 1.6, GOLD], [7.6, 0.5, GOLD], [10.4, 0.03, GOLD], [10.41, 0.03, GOLD]]);
  m.save("n6315215537", "Nagas of Phayao Lake", "The place is OpenStreetMap's. The height of the chedi, about 10 m, and the colors are estimated from the open photo Sunset at Kwan Phayao.jpg on Wikimedia Commons. No page was found that says how old the chedi and the two nagas are, so they count as modern: the chedi is only a plain shape, and the nagas are left out.");
}

// King Ngam Mueang's monument: only its plain stone platform with the steps. The monument is from 1984, so its statue and prang aren't drawn.
{
  const m = model([19.168766, 99.896075]), a = axis(m, [0, 0], rad(197)), STONE = "#b7a796";
  a.box(-7, 7.5, -8.5, 8.5, -1, 2, STONE); for (let i = 0; i < 7; i++) a.box(7.5 + i * 0.4, 8 + i * 0.4, -4.6, 4.6, -1, 1.8 - i * 0.27, STONE);
  m.save("n6315215536", "King Ngam Mueang Monument", "The place is OpenStreetMap's. The platform, about 2 m high, its steps and the color are estimated from the open photo King Ngam Mueang Monument in Phayao ลานพระบรมราชานุสาวรีย์ พญางำเมือง กว๊านพะเยา.jpg on Wikimedia Commons, which shows the front. The monument on it is a modern work, so it is left out.");
}

// Wat Si Umong Kham: the plain shape of the hall, and the golden chedi, which is centuries old.
{
  const m = model([19.16544, 99.900735]), T = rad(-1.5), h = axis(m, [0, 0], T);
  simple(h, { half: 12.4, w: 8.6, base: 2, eave: 5.6, ridge: 13.8, wall: "#efe6d2", tile: "#6b2f2a" }); for (let i = 0; i < 4; i++) h.box(13.6 + i * 0.9, 14.5 + i * 0.9, -2.4, 2.4, -2, 1.6 - i * 0.45, SHADE);
  const c = m.spot([19.165446, 99.900462]);
  tower(m, c, 4, T, [[-1, sq(5), DEEP], [1.2, sq(5), GOLD], [1.201, sq(4.2), DEEP], [2.4, sq(4.1), GOLD], [2.401, sq(3.4), DEEP], [3, sq(3.3), GOLD], [3.4, sq(2.7), DEEP], [7.4, sq(2.6), GOLD], [7.8, sq(3.1), BRIGHT], [8.4, sq(3.2), GOLD], [8.8, sq(2.2), DEEP], [9.8, sq(1.9), GOLD], [9.81, sq(1.9), GOLD]]);
  for (const s of sides(m, c, T)) { s.box(2.6, 3, -1.9, 1.9, 3.2, 7.6, GOLD); s.panel(3.03, 1, [[-0.6, 3.9], [0.6, 3.9], [0.6, 6.2], [0, 7], [-0.6, 6.2]], "#7a5a24"); s.box(3, 3.12, -0.28, 0.28, 3.9, 5.9, BRIGHT); s.prism([[-1.6, 8.4], [1.6, 8.4], [0, 10]], 2.2, 3, "#c98a3c"); }
  tower(m, c, 14, 0, [[9.6, 2.4, "#d9cfae"], [10.4, 2.1, GOLD], [10.8, 1.9, DEEP], [11, 2, BRIGHT], [11.6, 1.6, DEEP], [11.8, 1.7, BRIGHT], [12.4, 1.2, GOLD], [13.4, 0.8, DEEP], [13.6, 0.65, GOLD], [15.6, 0.2, GOLD], [15.8, 0.35, BRIGHT], [16.2, 0.2, GOLD], [17.4, 0.03, GOLD], [17.41, 0.03, GOLD]]);
  m.save("w1212763493", "Wat Si Umong Kham", "The hall's outline and the chedi's place are OpenStreetMap's. The heights, about 14 m for the hall and 17 m for the chedi, the chedi's width and the colors are estimated from the open photos วัดอุโมงค์คำ.JPG and วัดอุโมงค์คำ(1).JPG on Wikimedia Commons. The chedi is from the Chiang Saen period. No page was found that says how old the hall is, so it counts as modern: it is only a plain shape, without the two nagas in front. That its stairs are on the east side is a guess.");
}

// Wat Tilok Aram: the small island in the lake, with the old Buddha under a tall parasol on its square, and two open pavilions.
{
  const m = model([19.158517, 99.899646]), BRICKS = "#a5674a", TILE = "#6f625a", WOOD = "#7a5238";
  const SHORE = [[22.7, -2.2], [22.6, 1.2], [23, 13.7], [9, 18.1], [4.8, 18.7], [-6.2, 17.8], [-13.7, 11.8], [-15.8, 1.6], [-14.4, -10.9], [-4.7, -14.9], [6.2, -17.6], [21.2, -18.1]], inner = SHORE.map(([x, y]) => [3.5 + (x - 3.5) * 0.8, (y) * 0.8]);
  m.solid(SHORE, -3, SHORE, 0.9, "#a08a6c", "#7f9455"); m.solid(inner, 0.8, inner, 1, "#c08a68"); 
  for (const pier of [[[6.2, 29.9], [4.8, 18.7], [9, 18.1], [10.4, 29.4]], [[22.6, 1.2], [22.7, -2.2], [29.5, -2.5], [29.6, 0.9]]]) m.solid(pier, -1, pier, 0.8, WOOD, "#a98a68");
  const c = [6.2, -0.3], b = axis(m, c, rad(90)); tower(m, c, 4, 0, [[1, sq(2.7), "#cf9a78"], [1.25, sq(2.7), "#cf9a78"], [1.251, sq(1.5), BRICKS], [3.2, sq(1.15), "#cfc6ba"], [3.4, sq(1.2), "#cfc6ba"], [3.41, sq(1.2), "#cfc6ba"]]); sitting(m, b, 3.4, 1, "#7d766a", "#d9822b", "#6b655b");
  tower(m, spot2(b, -0.4, 0), 6, 0, [[3.4, 0.06, DEEP], [8.7, 0.05, DEEP], [8.71, 0.05, DEEP]]); [[5.5, 1.05], [6.2, 0.72], [6.8, 0.52], [7.3, 0.36], [7.7, 0.24]].forEach(([z, r]) => tower(m, spot2(b, -0.4, 0), 12, 0, [[z, r, "#8a2f3a"], [z + 0.12, r, BRIGHT], [z + 0.34, r * 0.92, GOLD], [z + 0.42, 0.06, GOLD], [z + 0.43, 0.06, GOLD]]));
  for (const [x, y, w, d] of [[14.6, 6.4, 3.6, 2.4], [12.4, -7.6, 4.2, 2.6]]) { for (const u of [-w + 0.4, 0, w - 0.4]) for (const v of [-d + 0.4, d - 0.4]) { const p = m.circle([x + u, y + v], 0.12, 4); m.solid(p, 0.9, p, 3.4, WOOD); } const g = axis(m, [x, y], 0); g.box(-w, w, -d, d, 0.9, 1.4, WOOD); g.prism([[-d - 0.7, 3.2], [d + 0.7, 3.2], [d * 0.5, 4.3], [-d * 0.5, 4.3]], -w - 0.7, w + 0.7, TILE, WOOD); g.prism([[-d * 0.55, 4.3], [d * 0.55, 4.3], [0, 5.9]], -w * 0.8, w * 0.8, TILE, WOOD); }
  for (const [x, y] of [[19.9, 7.9], [12.9, 14], [-4.8, 16.4], [-9.4, 13.8], [-12.6, 10.9], [-14.1, 0.6], [-13.3, -4.5], [-12.5, -9.1], [-2.7, -13.6], [6.7, -14.7], [18.1, -15.2]]) shade(m, [x, y], 1.7 + ((x * x + y * 7) % 5) * 0.09);
  m.save("n5230006780", "Wat Tilok Aram", "The island, its two piers, the row of trees and the square in the middle are OpenStreetMap's. One pavilion has an outline from Overture. The other pavilion's place, that the Buddha sits on the square, the heights and the colors are estimated from the open photos Wat Tilokaram Kwan Phayao.jpg and Wat Tilokaram Kwan Phayao 2.jpg on Wikimedia Commons.");
}
