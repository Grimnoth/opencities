// Landmarks of Chai Nat as light 3D models: Wat Phra Borommathat, the bird park, Wat Pathommathetsana and the city pillar shrine.
// Outlines are from OpenStreetMap and Overture. The relic tower is from the early Ayutthaya period and drawn with detail. The others are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/chai-nat.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/chai-nat/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI, SQRT2: Q } = Math, KY = 111320, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", CREAM = "#ebe4cf", SHADE = "#d3d0c8", GOLD = "#cf9f2e", BRIGHT = "#e3ba48", RED = "#98402f", TILE = "#8b4735", EDGE = "#5b6259", STONE = "#a89a86", CONCRETE = "#bab6ac", STEEL = "#a9afb1", DARK = "#5a3b32";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/chai-nat.mjs. ${notes}` }) + "\n");
      console.log(name, corners.length, "corners", Math.max(...corners.map((c) => c[1])) / 10, "m");
    },
  };
}
const ringOf = ([x, y], r, n, turn) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [x + r * cos(a), y + r * sin(a)]; });
/** A tower with equal sides, from [height, radius, color] rings. Each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ringOf(c, rings[i][1], n, turn), rings[i][0], ringOf(c, rings[i + 1][1], n, turn), rings[i + 1][0], rings[i][2]); };

/** Things drawn along an axis: `u` runs along it, `v` to its left. */
function axis(m, c, turn) {
  const x = cos(turn), y = sin(turn), at = (u, v, z) => [c[0] + x * u - y * v, c[1] + y * u + x * v, z], flat = (u, v) => at(u, v).slice(0, 2);
  const rect = (u0, u1, v0, v1) => [flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)];
  const a = {
    at, flat, turn, m,
    box: (u0, u1, v0, v1, low, high, color, top = color) => m.solid(rect(u0, u1, v0, v1), low, rect(u0, u1, v0, v1), high, color, top),
    /** A sloped skirt of roof with four sides, and a trimmed edge. `s` is how far it draws in. */
    skirt(u0, u1, v0, v1, low, high, s, tile, trim) { a.box(u0 - 0.12, u1 + 0.12, v0 - 0.12, v1 + 0.12, low - 0.4, low, trim); m.solid(rect(u0, u1, v0, v1), low, rect(u0 + s, u1 - s, v0 + s, v1 - s), high, tile); },
    /** A shape seen from the end, as [v, up] corners counterclockwise, pulled along the axis. */
    prism(shape, u0, u1, color, end = color) { const n = shape.length; for (let i = 0; i < n; i++) { const p = shape[i], q = shape[(i + 1) % n]; m.face([at(u1, ...p), at(u0, ...p), at(u0, ...q), at(u1, ...q)], color); } m.face(shape.map((p) => at(u1, ...p)), end); m.face(shape.map((p) => at(u0, ...p)).reverse(), end); },
    /** A plain gabled roof along the axis. */
    gable: (u0, u1, v, w, eave, ridge, tile, wall) => a.prism([[v - w, eave], [v + w, eave], [v, ridge]], u0, u1, tile, wall),
  };
  return a;
}
/** Broad steps going down from `u0` outward to `u1`, between the heights `low` and `high`. */
const steps = (a, u0, u1, w, low, high, color, n = 6) => { for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 1)) / n; a.box(Math.min(u0, u), Math.max(u0, u), -w, w, low - 1, high - ((high - low) * (i + 0.5)) / n, color); } };

/** A straight bar between two spots given as [u, v, up], for parts that rise. */
const bar = (a, p, q, r, color) => { const ring = ([u, v]) => [a.flat(u - r, v - r), a.flat(u + r, v - r), a.flat(u + r, v + r), a.flat(u - r, v + r)]; a.m.solid(ring(p), p[2], ring(q), q[2], color); };
/** One level of a tower with stepped corners, from the half width `w` at `z0` to `w1` at `z1`. */
const notched = (a, w, z0, z1, color, w1 = w) => { for (const [p, q] of [[1, 0.62], [0.82, 0.82], [0.62, 1]]) { const r = (k) => [a.flat(-k * p, -k * q), a.flat(k * p, -k * q), a.flat(k * p, k * q), a.flat(-k * p, k * q)]; a.m.solid(r(w), z0, r(w1), z1, color); } };

// Wat Phra Borommathat: the old relic tower, with detail, and the two halls behind it, which are simple shapes.
{
  const m = model([15.15948, 100.15227]), a = axis(m, [0, 0], deg(4)), W = "#f0eee8", b = axis(m, [0, 0], deg(94));
  a.box(-4.4, 4.4, -4.4, 4.4, -1, 0.35, STONE);
  for (const [w, z0, z1, w1] of [[4, 0.3, 0.9], [3.7, 0.9, 1.3], [3.55, 1.3, 1.9, 3.2], [3.2, 1.9, 2.7], [3.35, 2.7, 2.95], [3.5, 2.95, 3.25], [3, 3.25, 3.9, 2.65], [2.65, 3.9, 4.4], [2.8, 4.4, 4.6], [2.95, 4.6, 4.85], [2.35, 4.85, 5.3, 2.05], [2.05, 5.3, 6.6], [2.2, 6.6, 6.8], [2.35, 6.8, 7], [2.5, 7, 7.25], [1.85, 7.25, 8]]) notched(a, w, z0, z1, W, w1);
  // A bay on each side with an empty niche and a pointed gable.
  for (const x of [a, b, axis(m, [0, 0], deg(184)), axis(m, [0, 0], deg(274))]) {
    x.box(2, 2.75, -1, 1, 4.85, 6.7, W); x.box(2.7, 2.79, -0.48, 0.48, 5.15, 6.45, DARK); x.box(2, 2.95, -1.15, 1.15, 6.7, 6.95, W);
    x.prism([[-1.15, 6.95], [1.15, 6.95], [0.55, 7.7], [0, 8.5], [-0.55, 7.7]], 2, 2.7, W); x.prism([[-0.75, 7.02], [0.75, 7.02], [0, 7.95]], 2.7, 2.78, SHADE);
    x.prism([[-0.7, 8], [0.7, 8], [0, 9]], 1.3, 1.95, W);
    // Small spires around the bell.
    for (const [u, v] of [[1.75, -1.75], [1.85, -1.15], [1.95, -0.55], [1.95, 0.55], [1.85, 1.15]]) tower(m, x.flat(u, v), 6, 0, [[7.2, 0.24, W], [8.05, 0.24, W], [8.06, 0.31, W], [8.2, 0.31, W], [8.21, 0.2, W], [8.6, 0.1, W], [9.1, 0.01, W]]);
  }
  tower(m, [0, 0], 16, 0, [[7.9, 1.62, W], [8.6, 1.66, W], [9.1, 1.55, W], [9.5, 1.28, W], [9.8, 0.85, W], [9.81, 0.72, W], [9.95, 0.98, W], [10.25, 1, W], [10.6, 0.78, W], [10.75, 0.55, W], [10.76, 0.5, W], [12.4, 0.16, W], [12.8, 0.08, GOLD], [14, 0.02, GOLD]]);
  // The hanging ring of gilded metal near the tip.
  for (let i = 0; i < 12; i++) { const p = (r, j) => [r * cos((j * PI) / 6), r * sin((j * PI) / 6)]; m.solid([p(0.44, i), p(0.52, i), p(0.52, i + 1), p(0.44, i + 1)], 12.2, [p(0.44, i), p(0.52, i), p(0.52, i + 1), p(0.44, i + 1)], 12.42, GOLD); }
  for (const [u0, u1, v0, v1] of [[-0.48, 0.48, -0.03, 0.03], [-0.03, 0.03, -0.48, 0.48]]) a.box(u0, u1, v0, v1, 12.28, 12.34, GOLD);
  // The two halls to the east. Please keep them plain.
  for (const [c, turn, l, w] of [[[21.9, 3.6], 183.6, 16.3, 6.4], [[26.2, -24.6], 190.9, 15.4, 6.6]]) {
    const h = axis(m, c, deg(turn)), T = "#a34a30", G = "#4c6a50";
    h.box(-l + 0.6, l - 0.4, -w + 1, w - 1, -1, 0.7, STONE); h.box(-l + 1, l - 5, -w + 1.5, w - 1.5, 0.7, 5.6, WHITE); h.box(l - 5.06, l - 4.95, -0.9, 0.9, 0.7, 3.6, DARK);
    for (let i = 0; i < 6; i++) { const u = -l + 3.4 + i * (2 * l - 9.4) / 5; h.box(u - 0.5, u + 0.5, -w + 1.45, w - 1.45, 1.8, 3.4, DARK); }
    for (const s of [1, -1]) { h.box(l - 1.2, l - 0.6, s * 2.2 - 0.3, s * 2.2 + 0.3, 0.7, 6.4, WHITE); h.box(l - 1.2, l - 0.6, s * (w - 1.3) - 0.35, s * (w - 1.3) + 0.35, 0.7, 3.5, WHITE); }
    // Three steps of roof toward the front, each with an upper and a lower slope.
    for (const [u0, u1, d] of [[-l + 2.6, l - 6.4, 0], [-l + 1.2, l - 3, 0.55], [-l, l, 1.1]]) {
      for (const s of [1, -1]) { const p = s > 0 ? [[2.7, 5.2 - d], [w, 3.5 - d * 0.35], [w, 3.72 - d * 0.35], [2.7, 5.5 - d]] : [[-2.7, 5.5 - d], [-w, 3.72 - d * 0.35], [-w, 3.5 - d * 0.35], [-2.7, 5.2 - d]]; h.prism(p, u0, u1, T, WHITE); }
      h.gable(u0, u1, 0, 3.5, 5.7 - d, 9.9 - d, T, WHITE); h.box(u0 - 0.1, u1 + 0.1, -0.16, 0.16, 9.7 - d, 10 - d, G);
    }
  }
  m.save("w1530757211", "Wat Phra Borommathat Worawihan", `The relic tower is from the early Ayutthaya period and 7 wa (14 m) high, according to https://th.wikipedia.org/wiki/วัดพระบรมธาตุวรวิหาร. Its shape is estimated from "Wat Phra Borommathat Worawihan Chainat Thailand.jpg" on Wikimedia Commons, and its niches are left empty. The two halls beside it have no year that we found, so they are simple shapes on Overture Maps outlines, with estimated heights.`, { source: "https://docs.overturemaps.org/attribution/" });
}

// Chai Nat Bird Park: the steel gate and the long halls on both sides of it, simple shapes. Please keep them plain.
{
  const m = model([15.20665, 100.15304]), S = "#8b949c", R = "#b5613f", g = axis(m, [0, 0], deg(48));
  for (const [c, turn, l, w] of [[[-29, -23.8], 46.9, 31.5, 6.3], [[19.2, 31.4], 49.5, 31.5, 6.6]]) {
    const h = axis(m, c, deg(turn)); h.box(-l, l, -w, w, -1, 0.3, STONE); h.box(-l + 1.5, l - 1.5, -w + 2.4, w - 2.4, 0.3, 3.6, CREAM);
    for (let i = 0; i < 9; i++) { const u = -l + 1 + (i * (2 * l - 2)) / 8; for (const s of [1, -1]) h.box(u - 0.16, u + 0.16, s * (w - 0.7) - 0.16, s * (w - 0.7) + 0.16, 0.3, 3.2, WHITE); }
    h.skirt(-l - 0.5, l + 0.5, -w - 0.4, w + 0.4, 3.2, 4.5, 2.4, R, "#8f5a44"); h.gable(-l + 1.8, l - 1.8, 0, w - 1.9, 4.4, 9, R, CREAM);
  }
  // The gate frame, which narrows in four steps.
  const at = (z) => 4.4 - (z * 2.7) / 13;
  for (const s of [1, -1]) for (const v of [1.2, -1.2]) { bar(g, [s * 4.4, v, 0], [s * 1.7, v, 13], 0.14, S); bar(g, [s * 3, v, 0], [s * 1.2, v, 13], 0.12, S); }
  for (const z of [5.6, 7, 8.4, 9.6, 10.8, 12, 13]) { for (const v of [1.2, -1.2]) g.box(-at(z), at(z), v - 0.1, v + 0.1, z - 0.1, z + 0.1, S); for (const s of [1, -1]) g.box(s * at(z) - 0.1, s * at(z) + 0.1, -1.2, 1.2, z - 0.1, z + 0.1, S); }
  for (const s of [1, -1]) for (const [z, y] of [[8.4, 10], [9.6, 11.2], [10.8, 12.2]]) { bar(g, [s * (at(z) + 0.5), 1.2, z], [s * (at(z) + 0.45), 1.2, y], 0.09, S); g.box(Math.min(s * at(y), s * (at(z) + 0.5)), Math.max(s * at(y), s * (at(z) + 0.5)), 1.1, 1.3, y - 0.08, y + 0.08, S); }
  bar(g, [0, 0, 12.9], [0, 0, 14.4], 0.12, S); for (const s of [1, -1]) g.box(s * 4.9 - 0.3, s * 4.9 + 0.3, 1.9, 2.5, -1, 2.6, STONE);
  m.save("w1011733970", "Chai Nat Bird Park", `A simple shape of the gate and the halls beside it, because the park is from 1983. The halls stand on OpenStreetMap outlines. The gate's spot in the gap between them, its height of about 14 m, the halls' height of about 9 m and the colors are estimated from "Vogelpark Chainat Eingang.jpg" on Wikimedia Commons. The bird figures and signs are left out.`, { hollow: true, open: true, replaces: ["w1011733963", "w1011733964"] });
}

// The hilltop pagoda of Wat Pathommathetsana, a simple shape. Please keep it plain.
{
  const m = model([15.20691, 100.146535]), a = axis(m, [0, 0], PI / 4), Y = "#d8b964", B = "#a27d64", M = "#b9b4ae";
  a.box(-4.7, 4.7, -4.7, 4.7, -3, 3, M); for (const x of [a, axis(m, [0, 0], (3 * PI) / 4)]) for (const s of [1, -1]) { x.box(-4.7, 4.7, s * 4.55 - 0.12, s * 4.55 + 0.12, 3.75, 3.95, M); for (let i = 0; i < 9; i++) x.box(-4.6 + i * 1.15 - 0.12, -4.6 + i * 1.15 + 0.12, s * 4.55 - 0.1, s * 4.55 + 0.1, 3, 3.75, M); }
  for (const [w, z0, z1, w1] of [[2.9, 3, 4, 2.6], [2.6, 4, 4.8, 2.2], [2.2, 4.8, 6.6], [2.2, 6.6, 7.4, 2.6], [2.75, 7.4, 7.9], [2.1, 7.9, 8.3]]) notched(a, w, z0, z1, Y, w1);
  for (const s of [1, -1]) { a.box(s * 2.25 - 0.05, s * 2.25 + 0.05, -0.45, 0.45, 4.9, 6.3, DARK); a.box(-0.45, 0.45, s * 2.25 - 0.05, s * 2.25 + 0.05, 4.9, 6.3, DARK); }
  tower(m, [0, 0], 4, 0, [[8.3, 1.5 * Q, B], [8.7, 1.5 * Q, B]]); tower(m, [0, 0], 12, 0, [[8.7, 1, B], [9.6, 0.62, B], [9.7, 0.55, B], [11.4, 0.22, B], [13.6, 0.13, B], [13.7, 0.28, GOLD], [14.6, 0.03, GOLD]]);
  m.save("n13957840863", "Wat Pathommathetsana Aranyawasi", `A simple shape of the hilltop pagoda, because the temple was founded in 1973 (B.E. 2516), according to https://th.wikipedia.org/wiki/วัดปฐมเทศนาอรัญวาสี. The spot is from OpenStreetMap. The height of about 15 m with its terrace, and the colors, are estimated from "เขาพลอง ชัยนาท - panoramio.jpg" on Wikimedia Commons. The figure in the niche is left out.`);
}

// The city pillar shrine, a simple shape. Please keep it plain.
{
  const m = model([15.1844, 100.12286]), a = axis(m, [0, 0], deg(33)), b = axis(m, [0, 0], deg(123));
  a.box(-5.6, 5.6, -5.6, 5.6, -1, 0.9, STONE); a.box(-3.4, 3.4, -3.4, 3.4, 0.9, 5, WHITE);
  for (const x of [a, b]) { x.box(-3.46, 3.46, -0.8, 0.8, 0.9, 3.6, DARK); x.gable(-5, 5, 0, 2.6, 5.4, 8.2, RED, CREAM); for (const s of [1, -1]) { for (const v of [2.2, -2.2]) x.box(s * 4.6 - 0.2, s * 4.6 + 0.2, v - 0.2, v + 0.2, 0.9, 5.4, WHITE); steps(x, s * 5.6, s * 6.9, 1.4, 0, 0.9, STONE, 3); } }
  a.skirt(-4.4, 4.4, -4.4, 4.4, 4.9, 5.8, 1.3, RED, CREAM);
  tower(m, [0, 0], 4, deg(33), [[7.4, 1.6 * Q, CREAM], [8.8, 1.2 * Q, CREAM], [9.4, 0.7 * Q, GOLD], [12, 0.05, GOLD]]);
  m.save("n13957012305", "Chai Nat City Pillar Shrine", "A simple shape, because we found no page with the year of this shrine. Its spot is from OpenStreetMap, which has no outline. We found no open picture either, so the shape, the size, the height of about 12 m and the colors are all guesses.");
}
