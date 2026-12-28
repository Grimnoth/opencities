// Landmarks of Lampang, in Thailand, as light 3D models: Wat Phra Kaeo Don Tao, the twenty chedis of Wat Phra Chedi Sao Lang, Ratsadaphisek Bridge, Wat Si Rong Mueang and Baan Sao Nak.
// Spots and outlines are from OpenStreetMap where it has them. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file.
// Buildings from about 1940 on, or without a known date, keep the map's plain blocks, and modern statues aren't drawn. Keep it so: LESSONS.md in the place's folder says why.
// Run after "npm run new": node site/scripts/art/lampang.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/lampang/", import.meta.url), out = new URL("buildings/", place);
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

/** A hall with its long side along the axis and roofs that step down toward both ends. */
function hall(a, { half, w, wall, steps, base, tile, trim, horn, white, front, door, pillars }) {
  a.box(-half - 1.4, half + 1.4, -w - 0.9, w + 0.9, -4, base, SHADE); a.box(-half, half, -w * 0.8, w * 0.8, base, steps[0][2] + (steps[0][1] - steps[0][2]) * 0.05, white);
  for (const [h, ridge, eave] of steps) a.roof({ u0: -h, u1: h, w, ridge, eave, tile, trim, horn });
  const [, ridge, eave] = steps[0];
  for (const d of [1, -1]) { a.gable(d * (half + 0.02), d, w * 0.97, ridge, eave, front); a.panel(d * (half + 0.08), d, [[-1.1, base], [1.1, base], [1.1, base + 3.3], [0, base + 4.3], [-1.1, base + 3.3]], door); for (let i = 0; i < 4; i++) a.box(Math.min(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), Math.max(d * (half + 1.4 + i * 0.45), d * (half + 1.85 + i * 0.45)), -2, 2, -3, base - 0.25 - i * 0.28, "#b9aea2"); if (pillars) for (const v of [-0.7, -0.25, 0.25, 0.7]) { const p = m0(a, d * (half + 0.9), v * w); a.m.solid(p, base, p, eave + (ridge - eave) * 0.2, pillars); } }
  for (let u = -half + 2.6; u <= half - 2.4; u += 3.6) for (const s of [1, -1]) a.window(u, s * (w * 0.8 + 0.05), s, 0.55, base + 1.2, base + 3.2, "#6a3a28");
}
const m0 = (a, u, v) => a.m.circle(a.at(u, v).slice(0, 2), 0.38, 8);


const Q = Math.SQRT2, STUCCO = "#eceae4", RED = "#a8452f", GREEN = "#7a4a2c";
const LEAF = ["#5c7c39", "#66873f", "#547334", "#6f9147"];
const chances = chance(29);
/** A larger tree, made of two rounded steps. */
const shade = (m, c, k) => { const t = m.circle(c, 0.25, 4), color = pick(LEAF, chances); m.solid(t, -1, t, k, "#5b4a35"); m.solid(m.circle(c, k * 0.75, 7), k * 0.8, m.circle(c, k, 7), k * 1.4, color); m.solid(m.circle(c, k, 7), k * 1.4, m.circle(c, k * 0.45, 7), k * 2.2, color); };
/** A low wall along a line of spots. */
const wall = (m, spots, half, high, color, low = -1) => { for (let i = 0; i + 1 < spots.length; i++) { const q = m.along(spots[i], spots[i + 1], half); m.solid(q, low, q, high, color); } };

// Wat Phra Kaeo Don Tao: a great white chedi with a golden bell, and a Burmese pavilion of dark carved wood under seven small roofs beside it.
{
  const m = model([18.301467, 99.50904]), T = (-17.3 * PI) / 180, c = [0, 0];
  // The chedi is 50 m high in a thesis of Silpakorn University. Its parts are spaced as in the photos: each pair is a height below and the real one in meters.
  const LEVELS = [[-2, -2], [0, 0], [6.9, 9.3], [12.4, 15.5], [15.9, 21.5], [21.8, 30.5], [27.2, 36.8], [30.6, 44.5], [33, 50]];
  const up = (z) => { const i = Math.max(1, LEVELS.findIndex(([a]) => z <= a)), [a, b] = LEVELS[i - 1], [d, e] = LEVELS[i]; return b + ((z - a) / (d - a)) * (e - b); };
  const rise = (n, rings) => tower(m, c, n, T, rings.map(([z, r, color]) => [up(z), r, color])), sq = (rings) => rise(4, rings.map(([z, r, color]) => [z, r * Q, color]));
  sq([[-2, 13.9, STUCCO], [1.7, 13.9, SHADE], [1.8, 12.4, STUCCO], [3, 12.4, SHADE], [3.1, 11.2, STUCCO], [4.3, 11.2, SHADE], [4.4, 10.1, STUCCO], [5.6, 10.1, SHADE], [5.7, 9, STUCCO], [6.8, 9, SHADE], [6.9, 8.3, STUCCO], [7.4, 7.6, STUCCO], [11.6, 7.6, SHADE], [11.9, 8.1, STUCCO], [12.4, 8.1, SHADE], [12.5, 7.2, SHADE], [12.6, 7, SHADE]]);
  // The middle block has stepped corners, and an orange cloth around its foot.
  for (const k of [0, 1]) { const a = axis(m, c, T + (k * PI) / 2); a.box(-8.4, 8.4, -5.4, 5.4, up(6.8), up(12.1), STUCCO, SHADE); a.box(-8.7, 8.7, -5.7, 5.7, up(7), up(7.7), "#dd9a35"); }
  rise(20, [[12.3, 7.1, STUCCO], [13, 6.9, SHADE], [13.1, 6.7, STUCCO], [14, 6.4, SHADE], [14.1, 6.2, STUCCO], [15, 5.9, SHADE], [15.1, 5.7, STUCCO], [15.9, 5.5, DEEP], [16.2, 5.6, GOLD], [17.4, 5, BRIGHT], [19, 4.4, GOLD], [20.8, 3.5, BRIGHT], [21.8, 2.7, DEEP], [22, 3.2, GOLD], [22.5, 3.2, DEEP]]);
  for (let i = 0; i < 8; i++) rise(14, [[22.4 + i * 0.62, 2.5 - i * 0.22, i % 2 ? GOLD : DEEP], [22.95 + i * 0.62, 2.3 - i * 0.22, BRIGHT], [23.05 + i * 0.62, 2.1 - i * 0.22, BRIGHT]]);
  rise(8, [[27.2, 0.75, GOLD], [30.6, 0.25, GOLD], [30.7, 0.6, BRIGHT], [31, 0.4, BRIGHT], [31.7, 0.22, GOLD], [33, 0.03, GOLD]]);
  // A low white wall with small round caps, and a small shrine on each side.
  const w = axis(m, c, T); for (const k of [0, 1, 2, 3]) { const a = axis(m, c, T + (k * PI) / 2); if (k !== 2) { a.box(15.4, 15.8, -15.8, 15.8, -1, 1, STUCCO); for (let v = -15; v <= 15; v += 1.5) a.box(15.35, 15.85, v - 0.45, v + 0.45, 1, 1.4, SHADE); } const p = a.at(14.4, 0).slice(0, 2); tower(m, p, 4, T, [[0, 1.5, STUCCO], [2.6, 1.5, SHADE], [2.8, 1.1, STUCCO], [3.8, 0.8, STUCCO], [4, 0.6, SHADE], [6, 0.05, SHADE]]); a.panel(15.6, 1, [[-0.5, 0.6], [0.5, 0.6], [0.5, 2], [0, 2.4], [-0.5, 2]], "#5a4a3c"); }
  // The pavilion: posts of gold, a wide roof with a gable on each side, and seven roofs that grow smaller up to a golden tip.
  const WOOD = "#7b5b46", TIN = "#94776b", CARVED = "#b48a35", n = axis(m, [-23.9, 6.2], T + PI / 2); n.m = m;
  n.box(-9.6, 9.6, -7.2, 7.2, -2, 0.8, SHADE, "#a56a4a"); n.box(-3.2, 3.2, -3, 3, 0.8, 5, "#6a2e24");
  for (const u of [-9, -5.4, -1.9, 1.9, 5.4, 9]) for (const v of [-6.6, -2.2, 2.2, 6.6]) { const p = n.at(u, v).slice(0, 2); m.solid(m.circle(p, 0.3, 8), 0.8, m.circle(p, 0.26, 8), 5, GOLD); }
  n.roof({ u0: -10.4, u1: 10.4, w: 5.2, ridge: 8.2, eave: 4.6, tile: TIN, trim: CARVED }); for (const d of [1, -1]) n.gable(d * 10.1, d, 5, 8.2, 4.6, CARVED);
  const x = axis(m, [-23.9, 6.2], T); x.roof({ u0: -8.2, u1: 8.2, w: 5.2, ridge: 8.2, eave: 4.6, tile: TIN, trim: CARVED }); for (const d of [1, -1]) x.gable(d * 7.9, d, 5, 8.2, 4.6, CARVED);
  for (let i = 0; i < 7; i++) { const z = 7.4 + i * 1.75, r = 4.6 - i * 0.6; tower(m, [-23.9, 6.2], 4, T, [[z - 0.6, r * 0.8 * Q, WOOD], [z, r * 0.8 * Q, CARVED], [z + 0.05, r * 1.12 * Q, CARVED], [z + 0.3, r * 1.08 * Q, TIN], [z + 1.15, r * 0.66 * Q, TIN]]); for (let k = 0; k < 4; k++) { const a = axis(m, [-23.9, 6.2], T + (k * PI) / 2), g = r * 0.42; a.prism([[-g, z + 0.2], [g, z + 0.2], [0, z + 0.2 + g * 1.5]], r * 0.5, r * 1.12, CARVED); a.horn(r * 1.05, r * 1.05, z + 0.25, 0.3, 0.3, 1, GOLD); } }
  tower(m, [-23.9, 6.2], 8, T, [[19, 0.6, CARVED], [20, 0.5, GOLD], [20.1, 0.75, GOLD], [20.4, 0.4, GOLD], [23.6, 0.03, GOLD]]);
  // The temple's red-roofed halls in the east of the courtyard. The two in the south are modern or have no known date, so the map's plain blocks stand there.
  const lanna = { tile: RED, trim: "#8a5a2c", horn: GOLD, white: STUCCO, front: "#8d6326", door: "#5a2620" };
  for (const [at, half, w] of [[[45, -14], 21.5, 9.2], [[62.7, 4], 7.4, 4.8]]) { const a = axis(m, at, T); a.m = m; hall(a, { ...lanna, half, w, base: 0.8, steps: half > 15 ? [[half + 1.2, 10.4, 3.8], [half - 3, 11.8, 4.8], [half - 8, 13.2, 5.8]] : [[half + 1, w + 3, 3.3], [half - 2.2, w + 4.1, 4]] }); }
  for (const p of [[-42, 22], [30, 30], [-46, 6], [-40, -8], [-22, -26], [36, 24], [40, 14], [-10, -32], [48, -40], [70, -16]]) shade(m, p, 2.8 + chances() * 1.6);
  m.save("w1341477708", "Wat Phra Kaeo Don Tao", `Drawn in code by site/scripts/art/lampang.mjs. The outlines are from OpenStreetMap. The chedi is 50 m high: http://ithesis-ir.su.ac.th/dspace/bitstream/123456789/2351/1/57056960.pdf, page 436, checked on 2026-12-27. How its parts share that height, the pavilion's 24 m, the roofs and the colors are estimated from "วัดพระแก้วดอนเต้าสุชาดาราม ลำปาง.jpg", "วัดพระแก้วดอนเต้าสุชาดาราม Ritthichai 01.jpg" and "Wat Phra Kaew Don Tao Suchada Ram 01.jpg" on Wikimedia Commons. The two halls are in the temple's style. Where each tree stands is made up.`, ["w672397096", "w672396601", "w672397373"]);
}

// Wat Phra Chedi Sao Lang, "the temple of twenty chedis": white chedis with golden tops in a walled square, with the way in under the tallest one in the northeast.
{
  const m = model([18.321868, 99.514782]), T = (-44.7 * PI) / 180, a = axis(m, [0, 0], T);
  const yard = [[-15.6, -15.2], [15.6, -15.2], [15.6, 15.2], [-15.6, 15.2]].map(([u, v]) => a.at(u, v).slice(0, 2)); m.solid(yard, -1, yard, 0.5, "#cfc8bb");
  /** A chedi: a stepped white foot, a round white bell and a ringed golden top. `k` is its size, 1 for the small ones. */
  const chedi = (u, v, k, z = 0.3) => {
    const c = a.at(u, v).slice(0, 2), up = (n) => z + n * k;
    tower(m, c, 4, T, [[0, 1.75 * k * Q, STUCCO], [up(0.7), 1.75 * k * Q, SHADE], [up(0.75), 1.5 * k * Q, STUCCO], [up(1.9), 1.4 * k * Q, SHADE], [up(1.95), 1.6 * k * Q, STUCCO], [up(2.2), 1.6 * k * Q, SHADE], [up(2.25), 1.3 * k * Q, STUCCO], [up(2.6), 1.25 * k * Q, SHADE], [up(2.65), 1.1 * k * Q, SHADE]]);
    tower(m, c, 12, T, [[up(2.6), 1.25 * k, STUCCO], [up(3), 1.15 * k, SHADE], [up(3.05), 1.05 * k, STUCCO], [up(3.9), 0.86 * k, DEEP], [up(3.95), 0.98 * k, GOLD], [up(4.6), 0.8 * k, BRIGHT], [up(5.1), 0.52 * k, DEEP], [up(5.15), 0.6 * k, GOLD], [up(5.6), 0.42 * k, DEEP], [up(5.65), 0.48 * k, GOLD], [up(6.1), 0.3 * k, DEEP], [up(6.15), 0.34 * k, BRIGHT], [up(7), 0.14 * k, GOLD], [up(7.05), 0.24 * k, GOLD], [up(7.25), 0.12 * k, GOLD], [up(8.1), 0.02, GOLD]]);
  };
  for (let i = 0; i < 5; i++) chedi(-12.6 + i * 6.3, -12.1, i % 2 ? 1 : 1.12);
  for (let i = 1; i < 5; i++) { chedi(-12.6, -12.1 + i * 6.05, i % 2 ? 1 : 1.12); chedi(12.6, -12.1 + i * 6.05, i % 2 ? 1 : 1.12); }
  // Seven more stand in the photos, but not on the map: the gate, one on each side of it, and four within.
  for (const u of [-6.8, 6.8]) chedi(u, 12.1, 1.1); chedi(0, -1.5, 1.45); for (const [u, v] of [[-5.6, 3], [5.6, 3], [0, -7]]) chedi(u, v, 1.05);
  for (const s of [1, -1]) a.box(s * 2.6 - 1.2, s * 2.6 + 1.2, 11.4, 15.2, -1, 4.2, STUCCO, SHADE); a.box(-3.8, 3.8, 11.4, 15.2, 3.4, 4.3, STUCCO, SHADE); a.box(-4.1, 4.1, 11.1, 15.5, 4.3, 4.7, SHADE); chedi(0, 13.3, 1.15, 3.6);
  // The wall, with a row of small round arches along its top.
  for (const [p, q] of [[[-15.4, -15], [15.4, -15]], [[15.4, -15], [15.4, 15]], [[-15.4, 15], [-15.4, -15]], [[-15.4, 15], [-3.8, 15]], [[3.8, 15], [15.4, 15]]]) { const P = a.at(...p).slice(0, 2), W = a.at(...q).slice(0, 2), l = Math.hypot(W[0] - P[0], W[1] - P[1]); wall(m, [P, W], 0.25, 1.1, STUCCO); for (let s = 0.8; s < l; s += 1.55) { const c = [P[0] + ((W[0] - P[0]) * s) / l, P[1] + ((W[1] - P[1]) * s) / l], b = m.along([c[0] - (W[0] - P[0]) * 0.55 / l, c[1] - (W[1] - P[1]) * 0.55 / l], [c[0] + (W[0] - P[0]) * 0.55 / l, c[1] + (W[1] - P[1]) * 0.55 / l], 0.24), t = m.along([c[0] - (W[0] - P[0]) * 0.28 / l, c[1] - (W[1] - P[1]) * 0.28 / l], [c[0] + (W[0] - P[0]) * 0.28 / l, c[1] + (W[1] - P[1]) * 0.28 / l], 0.24); m.solid(b, 1.1, t, 1.75, SHADE); } }
  // Hedges around the wall. The hall across the road is modern, so the map's plain block stands there, and the lions at the gate aren't drawn.
  for (const [u0, u1, v0, v1] of [[-15, -5, 17, 18.4], [5, 15, 17, 18.4], [17, 18.2, -14, 14], [-18.2, -17, -14, 14]]) a.box(u0, u1, v0, v1, -1, 0.9, "#5f8a3f");
  for (const [u, v] of [[-22, -20], [-8, -21], [8, -22], [22, -18], [23, 2], [-24, 0], [-22, 19], [24, 20], [17, 34], [-26, 34]]) shade(m, a.at(u, v).slice(0, 2), 2.8 + chances() * 1.8);
  m.save("n1397568188", "Wat Phra Chedi Sao Lang", `Drawn in code by site/scripts/art/lampang.mjs. OpenStreetMap has the spots of 13 of the 20 chedis. The other seven stand where photos show them, and only roughly. The heights, 8 to 13 m, the shapes and the colors are estimated from "Wat Chedi Sao Lang (29337580294).jpg", "Wat Chedi Sao Lang (29671130530).jpg" and "วัดพระเจดีย์ซาวหลัง Ritthichai 01.jpg" on Wikimedia Commons. Where each tree stands is made up.`, [...Array.from({ length: 13 }, (_, i) => `w${1418612126 + i}`)]);
}

// Ratsadaphisek Bridge, "the White Bridge": four white concrete arches on each side of the road over the Wang River.
{
  const N = [18.293795, 99.500531], E = [18.292686, 99.500997], at = [(N[0] + E[0]) / 2, (N[1] + E[1]) / 2], m = model(at), [P, W] = [m.spot(N), m.spot(E)], L = Math.hypot(W[0] - P[0], W[1] - P[1]), T = Math.atan2(W[1] - P[1], W[0] - P[0]), a = axis(m, [0, 0], T), WALL = "#f1f0ec";
  const span = 31, side = 4.1, first = (-4 * span) / 2, high = (k) => 0.4 + 5.6 * sin(PI * k) ** 0.8;
  a.box(-L / 2, L / 2, -6, 6, -1.1, -0.15, SHADE, "#c9c5bc");
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const u0 = first + i * span, steps = 14;
      for (let k = 0; k < steps; k++) { const [p, q] = [k / steps, (k + 1) / steps], x0 = u0 + p * span, x1 = u0 + q * span, [z0, z1] = [high(p), high(q)], v0 = s * side - 0.32, v1 = s * side + 0.32, g = (u, v, z) => a.at(u, v, z), t = 0.75;
        m.face([g(x0, v0, z0 - t), g(x1, v0, z1 - t), g(x1, v0, z1), g(x0, v0, z0)], WALL); m.face([g(x1, v1, z1 - t), g(x0, v1, z0 - t), g(x0, v1, z0), g(x1, v1, z1)], WALL); m.face([g(x0, v0, z0), g(x1, v0, z1), g(x1, v1, z1), g(x0, v1, z0)], WALL); m.face([g(x0, v1, z0 - t), g(x1, v1, z1 - t), g(x1, v0, z1 - t), g(x0, v0, z0 - t)], SHADE); }
      for (let k = 2; k < steps - 1; k++) a.box(u0 + (k * span) / steps - 0.16, u0 + (k * span) / steps + 0.16, s * side - 0.16, s * side + 0.16, -0.2, high(k / steps) - 0.5, WALL);
    }
    a.box(first, -first, s * side - 0.35, s * side + 0.35, -1.2, 0.35, WALL);
    // The rail along the walkway outside the arches.
    a.box(-L / 2, L / 2, s * 5.85 - 0.08, s * 5.85 + 0.08, 0.8, 0.98, WALL); for (let u = -L / 2; u <= L / 2; u += 2.2) a.box(u - 0.1, u + 0.1, s * 5.85 - 0.1, s * 5.85 + 0.1, -0.2, 0.9, WALL);
    // The posts at both ends of the bridge, with the white rooster of Lampang.
    for (const u of [-L / 2 + 1, L / 2 - 1]) { const p = a.at(u, s * 5.4).slice(0, 2); tower(m, p, 4, T, [[-3, 0.75 * Q, WALL], [3, 0.7 * Q, SHADE], [3.1, 0.9 * Q, WALL], [3.4, 0.9 * Q, SHADE], [3.5, 0.5 * Q, WALL], [3.9, 0.45 * Q, WALL]]); const r = axis(m, p, T); r.prism([[-0.55, 4.2], [-0.2, 3.9], [0.25, 3.9], [0.4, 4.6], [0.55, 5.1], [0.25, 5.2], [0.1, 4.6], [-0.4, 5]], -0.14, 0.14, "#ffffff"); }
  }
  for (let i = 0; i < 5; i++) { const u = first + i * span; a.box(u - 1, u + 1, -4.9, 4.9, -7, -1, "#d8d4ca"); }
  m.save("w126029839", "Ratsadaphisek Bridge", `Drawn in code by site/scripts/art/lampang.mjs. The bridge's line and length are from OpenStreetMap. The four arches and the white color are from "Phap Mueang Thai (1943, p 061).jpg" and "Wang River in Amphoe Mueang Lampang.jpg" on Wikimedia Commons. The arches' rise of about 6 m, the width and the road's height over the river are estimated. The roosters on the posts are drawn simply.`, [], { road: { height: 19.4, width: 7.5, ends: [N, E] } });
}

// Wat Si Rong Mueang: a Burmese temple of teak, with a broad red roof and a crowd of small gables above it.
{
  const m = model([18.29054, 99.48077]), T = (-3.2 * PI) / 180, a = axis(m, [0, 0], T), TIN = "#b5452f", TRIM = "#c98a35", WOOD = "#7d3a2a";
  a.box(-21.6, 18.2, -10.5, 15.2, -1.5, 1.6, "#d9cfc0"); a.box(-19.8, 16.4, -8.8, 13.4, 1.6, 5.4, WOOD);
  for (let u = -18; u <= 15; u += 3.3) { a.window(u, -8.86, -1, 0.75, 2.4, 4.4, "#e6d6b0"); a.window(u, 13.46, 1, 0.75, 2.4, 4.4, "#e6d6b0"); }
  // The broad lower roof, sloping to all four sides.
  { const low = [[-22.6, -11.6], [19.2, -11.6], [19.2, 16.2], [-22.6, 16.2]].map(([u, v]) => a.at(u, v).slice(0, 2)), top = [[-16, -5], [12.6, -5], [12.6, 9.6], [-16, 9.6]].map(([u, v]) => a.at(u, v).slice(0, 2)); m.solid(low, 4.9, low, 5.2, TRIM); m.solid(low, 5.2, top, 8.2, TIN); }
  /** A gable that looks to the front and the back, with carved boards. */
  const gable = (u, w, v0, v1, eave, ridge) => { const g = axis(m, a.at(u, 0).slice(0, 2), T + PI / 2); g.m = m; g.box(v0 + 0.3, v1 - 0.3, -w * 0.8, w * 0.8, eave - 2, eave + 0.3, WOOD); g.roof({ u0: v0, u1: v1, w, ridge, eave, tile: TIN, trim: TRIM, horn: GOLD }); g.gable(v0 + 0.15, -1, w * 0.95, ridge, eave, "#8d3b2c"); g.gable(v1 - 0.15, 1, w * 0.95, ridge, eave, "#8d3b2c"); g.panel(v0 + 0.05, -1, [[-w * 0.3, eave + 0.6], [w * 0.3, eave + 0.6], [w * 0.2, eave + (ridge - eave) * 0.5], [-w * 0.2, eave + (ridge - eave) * 0.5]], "#eadfca"); };
  const mid = -1.7; for (const s of [1, -1]) { gable(mid + s * 14.2, 3.4, -4.6, 8.8, 7.4, 11.8); gable(mid + s * 14.2, 2.5, -2.6, 7, 9.2, 13.2); gable(mid + s * 5, 3.2, -5, 8.8, 7.6, 11.6); }
  a.box(mid - 5.2, mid + 5.2, -3, 7.2, 7.6, 11.4, "#8d3b2c"); for (const [w, d, z] of [[6, 5.8, 11.2], [4.4, 4.4, 13], [3, 3, 14.8]]) { const q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => a.at(mid + u, 2.1 + v).slice(0, 2)), t = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => a.at(mid + u * 0.72, 2.1 + v * 0.6).slice(0, 2)); m.solid(q, z - 0.25, q, z, TRIM); m.solid(q, z, t, z + 1.3, TIN); a.box(mid - w * 0.6, mid + w * 0.6, 2.1 - d * 0.5, 2.1 + d * 0.5, z + 1.2, z + 1.9, "#8d3b2c"); }
  a.box(mid - 1.9, mid + 1.9, 1.2, 3, 16.2, 16.9, TRIM); for (const u of [-1.9, 0, 1.9]) { const p = a.at(mid + u, 2.1).slice(0, 2); m.solid(m.circle(p, 0.16, 5), 16.8, m.circle(p, 0.03, 5), 18.6, GOLD); }
  // The porch with its stairs in the south, and the two small wings.
  const e = 2.1, g = axis(m, a.at(e, 0).slice(0, 2), T + PI / 2); g.roof({ u0: -24.8, u1: -9, w: 4.9, ridge: 8.8, eave: 4.6, tile: TIN, trim: GOLD, horn: GOLD }); g.gable(-24.5, -1, 4.7, 8.8, 4.6, "#c9962f"); for (const v of [-3.6, 3.6]) for (const u of [-24, -20, -16, -12]) { const p = g.at(u, v).slice(0, 2); m.solid(m.circle(p, 0.28, 8), -1, m.circle(p, 0.26, 8), 5.4, "#9c3a2b"); }
  for (let i = 0; i < 6; i++) g.box(-20 + i * 1.3, -10, -2.7, 2.7, -1, 0.3 + i * 0.26, "#b9aea2");
  const wing = axis(m, a.at(20.4, -11.5).slice(0, 2), T + PI / 2); wing.box(-4, 4, -2.4, 2.4, -1, 5, "#e2d6bf"); wing.roof({ u0: -4.8, u1: 4.8, w: 3.4, ridge: 7.6, eave: 4.6, tile: TIN, trim: TRIM, horn: GOLD }); for (const d of [1, -1]) wing.gable(d * 4.5, d, 3.2, 7.6, 4.6, "#8d3b2c");
  for (const p of [[-28, 0], [-29, 14], [26, 6], [27, 18], [-20, -24], [16, -28], [-12, -28], [-24, 22]]) shade(m, p, 2.6 + chances() * 1.4);
  m.save("w1540924277", "Wat Si Rong Mueang", `Drawn in code by site/scripts/art/lampang.mjs. The outline is from OpenStreetMap. The height of about 18 m, the roofs and the colors are estimated from "Wat Si Rong Mueang - Lampang - Thailand - 01 (34425499333).jpg" and "วัดศรีรองเมือง.jpg" on Wikimedia Commons. They show the front only, so the other sides are made up in the same style. So is where each tree stands.`);
}

// Baan Sao Nak, "the house of many pillars": dark teak houses on a forest of posts, around an open deck, with the rice barn beside them.
{
  const m = model([18.29414, 99.50804]), a = axis(m, [0, 0], (-2 * PI) / 180), TEAK = "#4a3b33", DARKER = "#3a2e28", TILES = "#8a5443", EDGE = "#4a3a32", FLOOR = 2.3;
  /** Posts under a floor. */
  const posts = (u0, u1, v0, v1, step, top) => { for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.max(1, Math.round((u1 - u0) / step))) for (let v = v0; v <= v1 + 0.01; v += (v1 - v0) / Math.max(1, Math.round((v1 - v0) / step))) { const p = a.at(u, v).slice(0, 2); m.solid(m.circle(p, 0.2, 6), -1, m.circle(p, 0.18, 6), top, "#5b4d43"); } };
  /** A teak house with a steep tiled roof and a lower skirt of roof around it. `long` is the direction of its ridge. */
  const house = (u, v, half, w, turn, z = FLOOR, porch = true) => { const h = axis(m, a.at(u, v).slice(0, 2), (-2 * PI) / 180 + turn); h.box(-half, half, -w, w, z - 0.35, z, TEAK); h.box(-half + (porch ? 1.2 : 0), half - 0.2, -w + (porch ? 1.4 : 0.1), w - 0.2, z, z + 2.9, DARKER); const low = [[-half - 0.7, -w - 0.7], [half + 0.7, -w - 0.7], [half + 0.7, w + 0.7], [-half - 0.7, w + 0.7]], top = [[-half + 0.8, -w + 1], [half - 0.8, -w + 1], [half - 0.8, w - 1], [-half + 0.8, w - 1]], f = (l) => l.map(([x, y]) => h.at(x, y).slice(0, 2)); m.solid(f(low), z + 2.4, f(low), z + 2.55, EDGE); m.solid(f(low), z + 2.55, f(top), z + 3.5, TILES); const r = z + 3.4 + w * 1.05; h.prism([[-w + 1, z + 3.4], [w - 1, z + 3.4], [0, r]], -half + 1, half - 1, TILES, TEAK); for (const d of [1, -1]) { const x = d * (half - 0.95); for (const s of [1, -1]) h.prism(s > 0 ? [[0, r + 0.15], [0, r - 0.25], [w - 0.8, z + 3.25], [w - 0.8, z + 3.6]] : [[0, r - 0.25], [0, r + 0.15], [-w + 0.8, z + 3.6], [-w + 0.8, z + 3.25]], x - 0.1, x + 0.1, EDGE); } };
  posts(1.6, 16, -21, -3.2, 2.5, FLOOR); a.box(1.2, 16.4, -21.4, -8.6, FLOOR - 0.35, FLOOR - 0.02, "#9c5236");
  house(12, -6, 4.6, 3.5, 0); house(4.2, -10.4, 4.4, 3.1, PI / 2); house(12.2, -17.4, 4.6, 3.8, 0); house(4, -18.4, 3, 2.9, PI / 2);
  // Railings along the front, and the red stairs up to the deck.
  for (const [u0, u1, v] of [[7.4, 16.6, -2.5], [1, 5, -6]]) { a.box(u0, u1, v - 0.06, v + 0.06, FLOOR + 0.85, FLOOR + 0.97, TEAK); for (let u = u0; u <= u1; u += 0.55) a.box(u - 0.04, u + 0.04, v - 0.04, v + 0.04, FLOOR - 0.1, FLOOR + 0.9, TEAK); }
  for (let i = 0; i < 9; i++) a.box(5.2, 7.2, -6.6 + i * 0.42, -6.2 + i * 0.42, -1, FLOOR - 0.1 - i * 0.26, "#b5583c");
  // The rice barn on its own posts, west of the house.
  posts(-12.4, -7.4, -13.4, -2, 2.6, 2.4); house(-9.9, -7.7, 6.2, 3, PI / 2, 2.5, false);
  for (const p of [[-6, 6], [-7, 15], [26, 4], [27, 15], [20, -12], [21, -20], [-16, -14], [9.8, 0.4], [-4, -14]]) shade(m, p, p[0] === 9.8 ? 1.2 : 2.2 + chances() * 1.4);
  m.save("n1482298381", "Baan Sao Nak", `Drawn in code by site/scripts/art/lampang.mjs. OpenStreetMap has only the spot. The size and place of the houses follow the outlines that Google Open Buildings and Microsoft found, from the Overture Maps Foundation. The shapes, the heights and the colors are estimated from "Ban Sao Nak (29850899532).jpg", "Ban Sao Nak (29338124533).jpg" and "Ban Sao Nak (29671084470).jpg" on Wikimedia Commons. Which way the front faces, the back and where each tree stands are made up.`);
}
