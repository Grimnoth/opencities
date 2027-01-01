// Seven landmarks of Bukhara: Kalyan Minaret and Mosque, Mir-i-Arab, the gate of the Ark, the Samanid Mausoleum, Chor Minor and Nadir Divan-Begi Madrasa.
// Outlines come from OpenStreetMap. Heights are named in places/uz/bukhara/buildings or on OpenStreetMap, and the rest is read from openly licensed photos, so smaller parts are estimated.
// Run with: node site/scripts/art/bukhara-landmarks.mjs places/uz/bukhara [id ...]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { UP } from "./football-ground.mjs";
import { glb, mix } from "./tools.mjs";
import { kit } from "./walls-and-domes.mjs";

// Spots are [east, north, up] in meters from each model's own spot.
const { PI, cos, sin, hypot, abs, floor, min } = Math, TAU = 2 * PI, LOW = -2;
const range = (n) => Array.from({ length: n }, (_, i) => i), sides = (r) => r.map((a, i) => [a, r[(i + 1) % r.length]]);
const middle = (r) => [0, 1].map((i) => r.reduce((t, p) => t + p[i], 0) / r.length), len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
/** The side of the wall from `a` to `b` that faces away from `c`. */
const away = (a, b, c) => { const n = [b[1] - a[1], a[0] - b[0]], l = hypot(...n), s = n[0] * ((a[0] + b[0]) / 2 - c[0]) + n[1] * ((a[1] + b[1]) / 2 - c[1]) < 0 ? -1 : 1; return [(s * n[0]) / l, (s * n[1]) / l]; };
/** The point on the other side of a wall, so that `away` faces into a courtyard. */
const across = (a, b, c) => [a[0] + b[0] - c[0], a[1] + b[1] - c[1]];
/** A pointed arch from the left foot over the top to the right foot, as [along, up]. */
const pointed = (w, z0, z1) => { const h = w / 2, rise = min(h * 1.25, (z1 - z0) * 0.6); return [[-h, z0], ...range(17).map((i) => { const x = i / 8 - 1; return [x * h, z1 - rise + rise * (1 - abs(x) ** 1.7) ** 0.75]; }), [h, z0]]; };

function drawing() {
  const k = kit({ turn: 0 }), { face, walls, solid, tube, ring } = k;
  /** A block with an open courtyard. */
  const court = (m, lid, outer, inner, z0, z1) => {
    walls([[m, z0, z1]], outer, { closed: true });
    for (const [a, b] of sides(inner)) { const n = away(a, b, middle(inner)); face(m, [[...a, z0], [...b, z0], [...b, z1], [...a, z1]], [-n[0], -n[1], 0]); }
    const all = [...outer, ...inner], v = (r) => r.map(([x, y]) => new Vector2(x, y));
    for (const t of ShapeUtils.triangulateShape(v(outer), [v(inner)])) face(lid, t.map((i) => [...all[i], z1]), UP);
  };
  /** Spots on the wall from `a` to `b`: meters along it from its middle, up, and out from it. */
  const on = (a, b, c) => { const n = away(a, b, c), l = len(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return { l, n, t, at: (s, z, o = 0) => [q[0] + t[0] * s + n[0] * o, q[1] + t[1] * s + n[1] * o, z] }; };
  /** A flat panel on a wall, from `s0` to `s1` meters from its middle. */
  const panel = (a, b, c, s0, s1, z0, z1, m, o = 0.08) => { const w = on(a, b, c); face(m, [w.at(s0, z0, o), w.at(s1, z0, o), w.at(s1, z1, o), w.at(s0, z1, o)], [...w.n, 0]); };
  /** A pointed arch drawn flat on a wall: a frame and a darker panel, `s` meters from its middle. */
  const arch = (a, b, c, s, w, z0, z1, m, frame, edge = 0.35) => { const f = on(a, b, c); for (const [mat, pts, o] of [[frame, pointed(w + edge * 2, z0, z1 + edge), 0.08], [m, pointed(w, z0, z1), 0.16]]) for (let i = 1; i + 1 < pts.length; i++) face(mat, [pts[0], pts[i], pts[i + 1]].map(([x, z]) => f.at(s + x, z, o)), [...f.n, 0]); };
  /** A row of arches along a wall. */
  const arches = (a, b, c, every, w, z0, z1, m, frame, edge) => { const l = len(a, b), n = floor(l / every); for (let i = 0; i < n; i++) arch(a, b, c, ((i + 0.5) / n - 0.5) * l, w, z0, z1, m, frame, edge); };
  /** A tall portal: a slab `thick` meters deep behind the wall from `a` to `b`, with a deep arched niche, a frame of tiles and a door. */
  const portal = (a, b, c, thick, top, { m, tile, niche = m, spandrel = tile, door = "plain #4d3a2a", w, h, deep = thick * 0.6, foot = 0.4, small = 0.45 }) => {
    const f = on(a, b, c), { l, n, t, at } = f, L = l / 2, back = [...n.map((x) => -x), 0], P = pointed(w, foot, h);
    for (const [s, d] of [[-L, -1], [L, 1]]) face(m, [at(s, LOW), at(s, LOW, -thick), at(s, top, -thick), at(s, top)], [t[0] * d, t[1] * d, 0]);
    face(m, [at(-L, LOW, -thick), at(L, LOW, -thick), at(L, top, -thick), at(-L, top, -thick)], back); face(m, [at(-L, top), at(L, top), at(L, top, -thick), at(-L, top, -thick)], UP);
    const front = (mat, q) => face(mat, q.map(([s, z]) => at(s, z)), [...n, 0]);
    front(m, [[-L, LOW], [L, LOW], [L, foot], [-L, foot]]); front(m, [[-L, foot], [-w / 2, foot], [-w / 2, top], [-L, top]]); front(m, [[w / 2, foot], [L, foot], [L, top], [w / 2, top]]);
    const crest = Math.max(...P.map((p) => p[1])), over = min(top - 0.6, crest + (top - crest) * 0.35);
    for (let i = 1; i + 2 < P.length; i++) front(spandrel, [P[i], P[i + 1], [P[i + 1][0], over], [P[i][0], over]]);
    front(m, [[-w / 2, over], [w / 2, over], [w / 2, top], [-w / 2, top]]);
    for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2 - h * 0.4; face(niche, [at(...p), at(...q), at(...q, -deep), at(...p, -deep)], [-t[0] * x, -t[1] * x, i === 0 || i + 2 === P.length ? 0 : -z]); }
    for (let i = 1; i + 1 < P.length; i++) face(niche, [P[0], P[i], P[i + 1]].map((p) => at(...p, -deep)), [...n, 0]);
    face(m, [at(-w / 2, foot), at(w / 2, foot), at(w / 2, foot, -deep), at(-w / 2, foot, -deep)], UP);
    const inner = [at(-w / 2, 0, -deep), at(w / 2, 0, -deep)].map((p) => p.slice(0, 2)); arch(...inner, c, 0, w * 0.32, foot, foot + (h - foot) * small, door, tile, 0.4);
    if (small < 0.5) arch(...inner, c, 0, w * 0.2, h * 0.58, h * 0.76, door, tile, 0.3);
    // Tiles in bands around the arch.
    const e = (L - w / 2) * 0.32; for (const d of [-1, 1]) panel(a, b, c, d * (L - e * 0.45), d * (w / 2 + e * 0.6), foot + 1, top - e * 0.8 - 0.3, tile); panel(a, b, c, -L + e * 0.45, L - e * 0.45, top - (top - over) * 0.75, top - 0.4, tile);
  };
  /** A dome that swells above its foot and closes in a point. `ribs` makes it fluted. */
  const bulb = (m, c, r, z0, z1, { ribs = 0, dark = m, n = ribs ? ribs * 4 : 40, rows = 14, swell = 1.07 } = {}) => {
    const R = (j) => { const u = j / rows; return r * (u < 0.22 ? mix(1, swell, sin((u / 0.22) * (PI / 2))) : swell * cos(((u - 0.22) / 0.78) * (PI / 2)) ** 0.72); }, Z = (j) => mix(z0, z1, (j / rows) ** 0.92);
    const p = (i, j) => { const a = (i / n) * TAU, q = R(j) * (ribs ? 1 - 0.075 * (1 + cos(ribs * a)) / 2 : 1); return [c[0] + q * cos(a), c[1] + q * sin(a), Z(j)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = ((i + 0.5) / n) * TAU, o = [cos(a), sin(a), j / rows], mat = ribs && (i % 4 === 0 || i % 4 === 3) ? dark : m; face(mat, [p(i, j), p(i + 1, j), p(i + 1, j + 1)], o); if (j + 1 < rows) face(mat, [p(i, j), p(i + 1, j + 1), p(i, j + 1)], o); }
    tube("gold #c9a548", [...c, z1 - 0.1], [...c, z1 + r * 0.22], 0.1, 0.04, 5);
  };
  /** A round tower from [height, radius, material] steps. Each material runs up to the next step. */
  const tower = (c, list, n = 24) => { for (let i = 0; i + 1 < list.length; i++) { const [z, r, m] = list[i], [y, s] = list[i + 1]; if (y - z > 0.01) tube(m, [...c, z], [...c, y], r, s, n); else if (r > s) solid(m, ring(c, r, n), z - 0.05, z); } const [z, r, m] = list.at(-1); solid(m, ring(c, r, n), z - 0.05, z); };
  return { ...k, court, on, panel, arch, arches, portal, bulb, tower };
}

const BRICK = "brick #b08e5c", SHADE = "brick #94764a", TILE = "paint #5a83a3", PALE = "brick #c4a878", ROOF = "concrete #a8906a", TURQ = "paint #3fa3a0", WOOD = "plain #5b4330", HOLE = "plain #6a5a45";
/** The low wings of a madrasa around its courtyard, with arches in two rows. */
function wings(k, outer, inner, h) {
  const c = middle(outer), mid = middle(inner); k.court(BRICK, ROOF, outer, inner, LOW, h);
  for (const [a, b] of sides(outer)) if (len(a, b) > 8) k.arches(a, b, c, 6, 3.2, 1, h - 2.4, SHADE, PALE);
  for (const [a, b] of sides(inner)) for (const z of [0.3, h / 2]) k.arches(a, b, across(a, b, mid), 4.2, 2.8, z, z + h / 2 - 1.1, HOLE, TILE, 0.3);
}

/** 45.6 m high and 48 m with its point. 9 m wide at the bottom and 6 m at the top (Wikipedia). */
function minaret() {
  const k = drawing(), c = [0, 0], neck = 35, at = (z) => mix(4.5, 3, z / neck), bands = range(12).flatMap((i) => { const z = 3 + i * 2.6; return [[z, at(z), i % 2 ? SHADE : BRICK], [z + 2.1, at(z + 2.1), PALE]]; });
  k.tower(c, [[LOW, 5, BRICK], [1, 5, BRICK], [1, 4.5, BRICK], ...bands, [34.2, at(34.2), TILE], [neck, 3, BRICK], [37.6, 3.9, PALE], [38, 3.9, BRICK]], 36);
  k.tower(c, [[38, 2.7, "plain #4b3f31"], [41.6, 2.7, BRICK]], 20); for (const i of range(16)) { const a = (i / 16) * TAU, q = [3.45 * cos(a), 3.45 * sin(a)]; k.tube(BRICK, [...q, 38], [...q, 41.6], 0.42, 0.42, 6); }
  k.tower(c, [[41.2, 3.8, BRICK], [42.2, 3.9, SHADE], [43, 4.1, BRICK], [44.6, 4.7, PALE], [45.6, 4.8, BRICK]], 36); k.tower(c, [[45.6, 1.3, BRICK], [47, 0.9, BRICK], [48, 0.15, BRICK]], 12);
  return k.g;
}
/** The blue dome is 30 m high (Wikipedia). Portals as on OpenStreetMap. */
function kalyan() {
  const k = drawing(), outer = [[-68.8, 33.6], [59.2, 48.4], [68, -32.1], [-59.4, -48]], inner = [[-42.4, 16.9], [35.9, 26.7], [41.1, -14.9], [-37.2, -24.7]], c = middle(inner);
  k.court(BRICK, ROOF, outer, inner, LOW, 9); for (const [a, b] of sides(outer)) k.arches(a, b, c, 7, 3.6, 0.8, 6.6, SHADE, PALE); for (const [a, b] of sides(inner)) k.arches(a, b, across(a, b, c), 5.4, 3.8, 0.2, 6.6, HOLE, TILE);
  // The galleries have a low dome over each bay.
  const u = [0.9927, 0.1206], v = [-0.1206, 0.9927], hall = [-49.5, -5.5];
  for (let i = -11; i <= 11; i++) for (let j = -7; j <= 7; j++) { const x = i * 5.4, y = j * 5.4, q = [x * u[0] + y * v[0], x * u[1] + y * v[1]], court = x > -42.5 && x < 42 && abs(y) < 23.5, west = hypot(q[0] - hall[0], q[1] - hall[1]) < 14.5; if (!court && !west && x < 60) k.dome(BRICK, q, 2.1, 9, 10.3, 10, 2); }
  k.portal([62.6, 16.5], [64.7, 0.2], c, 6, 20, { m: BRICK, tile: TILE, w: 8.5, h: 15.5 });
  k.portal([-37.1, -12.3], [-39.3, 5.1], hall, 5, 26, { m: BRICK, tile: TILE, w: 10, h: 20.5 }); k.portal([-7.5, 21.3], [2, 22.5], [0, 60], 3, 20, { m: BRICK, tile: TILE, w: 5.4, h: 15 }); k.portal([-2, -20.3], [7.6, -19.1], [0, -60], 3, 20, { m: BRICK, tile: TILE, w: 5.4, h: 15 }); k.portal([39.6, -0.6], [38, 12.2], [60, 6], 3, 20, { m: BRICK, tile: TILE, w: 6, h: 15 });
  k.solid(BRICK, [[-41.1, 3.7], [-39.2, -11.3], [-58.6, -13.9], [-60.5, 1]], LOW, 13, ROOF); k.solid(BRICK, k.ring(hall, 7.6, 8, 7), 13, 15.5, ROOF);
  k.tower(hall, [[15.5, 6.4, BRICK], [17.5, 6.4, TILE], [19.6, 6.4, BRICK], [20.4, 6.6, BRICK]], 40); k.bulb(TURQ, hall, 6.5, 20.4, 30, { swell: 1.04 });
  return k.g;
}
/** Portal and domes 24 m on OpenStreetMap. */
function mir() {
  const k = drawing(), outer = [[-37.2, 22], [32.5, 31], [37, -20.5], [-31.5, -30]], inner = [[-11.5, 14], [24, 17.5], [26, -14], [-8, -17.5]], c = middle(outer);
  wings(k, outer, inner, 12); for (const z of [0.8, 6.6]) { k.arches([-37.2, 22], [-35.6, 9], c, 4.2, 3, z, z + 4.6, HOLE, TILE); k.arches([-33.2, -12], [-31.5, -30], c, 4.4, 3, z, z + 4.6, HOLE, TILE); }
  k.portal([-39.8, 8.4], [-37.4, -10.7], c, 9, 24, { m: BRICK, tile: TILE, w: 10, h: 18.5 }); k.portal([24.6, 6.6], [25.4, -2.9], [60, 0], 3, 17, { m: BRICK, tile: TILE, w: 6, h: 13 });
  for (const d of [[-19.3, -19.9], [-22.2, 12.7]]) { k.solid(BRICK, k.ring(d, 5.6, 8), 12, 13, ROOF); k.tower(d, [[13, 4.4, BRICK], [14.4, 4.4, TILE], [17, 4.4, BRICK], [17.6, 4.5, BRICK]], 32); k.bulb(TURQ, d, 4.5, 17.6, 24); }
  for (const m of [[-31.2, -29.5], [-37.2, 22.4], [32.4, 30.5], [37, -20.2]]) k.tower(m, [[LOW, 2.7, BRICK], [11.6, 2.4, PALE], [12.6, 2.5, BRICK]], 18);
  return k.g;
}
/** The gate of the Ark: two round towers with a gallery between them. Heights as on OpenStreetMap. */
function ark() {
  const k = drawing(), WHITE = "paint #e6dfcf", a = [-136.4, 7.9], b = [-132.8, -6.7], back = [[-122.6, -4.5], [-126.3, 10.4]], c = middle([a, b, ...back]), f = k.on(a, b, c);
  k.portal(a, b, c, 10, 18, { m: BRICK, tile: WHITE, spandrel: WHITE, niche: WHITE, w: 5.6, h: 11, deep: 3, small: 0.62, foot: 3 }); k.panel(a, b, c, -5.4, 5.4, 11.8, 17.6, WHITE, 0.1);
  for (const i of range(6)) k.arch(a, b, c, -4.5 + i * 1.8, 1, 14, 16.4, "plain #7d6b55", WHITE, 0.1);
  // The wooden gallery on top.
  k.solid(BRICK, [f.at(-6, 0), f.at(6, 0), f.at(6, 0, -9.5), f.at(-6, 0, -9.5)].map((p) => p.slice(0, 2)), 18, 18.6, WOOD); k.solid(WHITE, [f.at(-5.6, 0, -4), f.at(5.6, 0, -4), f.at(5.6, 0, -9), f.at(-5.6, 0, -9)].map((p) => p.slice(0, 2)), 18.6, 23.6);
  for (const i of range(7)) { const p = f.at(-5.1 + i * 1.7, 0, -0.5).slice(0, 2); k.tube(WOOD, [...p, 18.6], [...p, 23.6], 0.14, 0.14, 5); } k.solid(WOOD, [f.at(-6.4, 0, 0.4), f.at(6.4, 0, 0.4), f.at(6.4, 0, -9.6), f.at(-6.4, 0, -9.6)].map((p) => p.slice(0, 2)), 23.6, 25);
  for (const s of [-7.1, 7.1]) { const p = f.at(s, 0, -0.6).slice(0, 2); k.tower(p, [[LOW, 2.6, BRICK], [9, 2.2, BRICK], [9.4, 2.35, PALE], [10, 2.2, BRICK], [20, 1.95, PALE], [20.6, 1.95, BRICK], [28, 1.8, PALE], [28.6, 2, BRICK], [32, 1.7, BRICK]], 24); k.bulb(BRICK, p, 1.6, 32, 34.4, { n: 20, rows: 6, swell: 1 }); for (const z of [11.5, 22]) for (const i of range(6)) { const t = (i / 6) * TAU, e = [p[0] + 2 * cos(t), p[1] + 2 * sin(t)], g = [-sin(t) * 0.55, cos(t) * 0.55]; k.arch([e[0] - g[0], e[1] - g[1]], [e[0] + g[0], e[1] + g[1]], p, 0, 0.8, z, z + 2.4, WHITE, PALE, 0.12); } }
  // The ramp up to the door.
  const R = [f.at(-3.4, 0), f.at(3.4, 0), f.at(3.4, 0, 20), f.at(-3.4, 0, 20)].map((p) => p.slice(0, 2)), h = [3, 3, 0.1, 0.1]; k.face("stone #b3a284", R.map((p, i) => [...p, h[i]]), UP); for (const [i, j] of [[0, 3], [1, 2]]) { const n = away(R[i], R[j], middle(R)); k.face(BRICK, [[...R[i], LOW], [...R[j], LOW], [...R[j], h[j] + 1], [...R[i], h[i] + 1]], [...n, 0]); k.face(BRICK, [[...R[i], h[i]], [...R[j], h[j]], [...R[j], h[j] + 1], [...R[i], h[i] + 1]], [-n[0], -n[1], 0]); }
  return k.g;
}
/** The dome is 7 m wide (Wikipedia). The height is scaled to the width in photos. */
function samanid() {
  const k = drawing(), q = [[-3.1, 6.9], [7.4, 2.8], [3.6, -7], [-6.9, -2.9]], c = middle(q), S = "brick #b08d58", D = "brick #8d7044", inset = (r, s) => r.map((p) => p.map((v, i) => c[i] + (v - c[i]) * s));
  k.solid(S, q, LOW, 0.9); const body = inset(q, 0.95); k.solid(S, body, 0.9, 7.6);
  for (const [a, b] of sides(body)) { const l = len(a, b); for (const i of range(10)) k.panel(a, b, c, -l / 2 + 0.6, l / 2 - 0.6, 1.3 + i * 0.45, 1.5 + i * 0.45, D, 0.03); k.arch(a, b, c, 0, 2.6, 0.9, 5, D, S, 0.55); k.arch(a, b, c, 0, 1.6, 0.9, 3.9, WOOD, D, 0.15); k.arches(a, b, c, 1.02, 0.55, 6.1, 7.2, HOLE, D, 0.1); k.panel(a, b, c, -l / 2, l / 2, 7.3, 7.6, D, 0.1); }
  for (const p of body) { k.tube(S, [...p, 0.9], [...p, 7.6], 0.55, 0.5, 12); const e = inset([p], 0.84)[0]; k.dome(S, e, 0.75, 7.6, 8.6, 12, 4); }
  k.tower(c, [[7.6, 3.7, S], [7.9, 3.7, S]], 32); k.dome(S, c, 3.6, 7.9, 10.8, 32, 9);
  return k.g;
}
/** The height is scaled to the width of the gatehouse in photos. */
function chor() {
  const k = drawing(), q = [[-4, -6.3], [4.7, -6.1], [4.4, 3.9], [-4.2, 3.8]], c = middle(q); k.solid(BRICK, q, LOW, 9, ROOF); k.dome(BRICK, c, 3.2, 9, 11, 20, 5); k.solid(BRICK, [[-1.9, 3.8], [2, 3.8], [1.9, 6.7], [-1.9, 6.6]], LOW, 5, ROOF);
  for (const [a, b] of sides(q)) { k.arch(a, b, c, 0, 3.6, 0.3, 7.2, SHADE, PALE); k.arch(a, b, c, 0, 1.7, 0.3, 3.2, WOOD, PALE, 0.2); }
  for (const p of q) { k.tower(p, [[LOW, 1.9, BRICK], [8, 1.7, BRICK], [12.4, 1.65, PALE], [12.8, 1.8, SHADE], [13.6, 1.75, PALE], [14.2, 1.85, TURQ], [14.6, 1.7, TURQ]], 24); k.dome(TURQ, p, 1.7, 14.6, 17, 24, 7); }
  return k.g;
}
/** The portal and its wings are scaled to their width in photos. */
function nadir() {
  const k = drawing(), outer = [[-23.4, 20.6], [-14, 25.6], [22.5, 26], [23.6, -12.2], [-20.4, -26.6], [-23.2, -23.4]], inner = [[-14, 16.5], [15.7, 17], [16, -11], [-13.8, -12]], c = middle(inner), FRONT = "brick #b0966a";
  k.court(BRICK, ROOF, outer, inner, LOW, 9.5); for (const [a, b] of [[outer[0], [-23.6, 4.4]], [[-23.4, -9.1], outer[5]]]) { const l = len(a, b) / 2; k.panel(a, b, c, -l, l, 0.6, 9.4, TILE); for (const z of [0.9, 5.2]) k.arches(a, b, c, 4.8, 3.5, z, z + 3.7, HOLE, FRONT, 0.3); }
  for (const [a, b] of sides(inner)) for (const z of [0.3, 4.8]) k.arches(a, b, across(a, b, c), 4.4, 3, z, z + 3.5, HOLE, PALE, 0.3); for (const [a, b] of sides(outer).slice(1, 4)) k.arches(a, b, c, 7, 3, 1, 7, SHADE, PALE);
  k.portal([-24.6, 4.4], [-24.4, -9.1], c, 10, 17.5, { m: FRONT, tile: "paint #4c6fa5", spandrel: "paint #35609c", w: 7.6, h: 12.8, deep: 5 });
  return k.g;
}

const OSM = "https://www.openstreetmap.org/copyright", own = { by: "Nuruddinjr", source: OSM, license: "ODbL-1.0", credit: "OpenStreetMap contributors" }, drawn = "Drawn in site/scripts/art/bukhara-landmarks.mjs from the outline on OpenStreetMap and open photos. Patterns in brick and tile are simplified.";
const LANDMARKS = {
  "kalyan-minaret": [minaret, { name: "Kalyan Minaret", building: "w544425748", replaces: ["w544425746", "w544425747", "w544425749", "w544425750", "w544425751", "w544425752"], at: [39.77568, 64.41501], notes: `${drawn} The heights of its bands and gallery are estimated.` }],
  "kalyan-mosque": [kalyan, { name: "Kalyan Mosque", building: "r5335620", replaces: ["w804744010"], at: [39.77589, 64.41414], notes: `${drawn} Portals as high as on OpenStreetMap, which gives the dome 38 m. Wikipedia says 30 m, which fits photos better.` }],
  "mir-i-arab-madrasa": [mir, { name: "Mir-i-Arab Madrasa", building: "r2002353", at: [39.77604, 64.41577], notes: `${drawn} Heights are those on OpenStreetMap.` }],
  "ark-gate": [ark, { name: "Gate of the Ark", building: "w904476707", replaces: ["w904476712"], at: [39.77781, 64.41094], notes: `${drawn} Heights are close to those on OpenStreetMap. The towers are wider than there, as in photos.` }],
  "samanid-mausoleum": [samanid, { name: "Samanid Mausoleum", building: "w187016871", at: [39.777, 64.40059], notes: `${drawn} No source we could open gives its height, so it is scaled to its width.` }],
  "chor-minor": [chor, { name: "Chor Minor", building: "w202146561", at: [39.77484, 64.42738], notes: `${drawn} No source we could open gives its height, so it is scaled to its width.` }],
  "nadir-divan-begi-madrasa": [nadir, { name: "Nadir Divan-Begi Madrasa", building: "r2022830", at: [39.77311, 64.42154], notes: `${drawn} Its height is scaled to its width. The birds on the portal are left out.` }],
};

const [folder, ...only] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "landmarks-"));
for (const [id, [draw, o]] of Object.entries(LANDMARKS)) {
  if (only.length && !only.includes(id)) continue;
  const file = join(dir, `${id}.glb`);
  writeFileSync(file, glb(draw()));
  await addLandmark(folder, file, { ...own, ...o, id }, console.log);
}
rmSync(dir, { recursive: true });
