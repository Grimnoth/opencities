// Six landmarks of Samarkand: the three madrasas of the Registan, Bibi-Khanym Mosque, Gur-e-Amir and a tomb of Shah-i-Zinda.
// Outlines come from OpenStreetMap. Heights are named in places/uz/samarkand/buildings or on OpenStreetMap, and the rest is read from openly licensed photos, so smaller parts are estimated.
// Run with: node site/scripts/art/samarkand-landmarks.mjs places/uz/samarkand [id ...]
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

const BRICK = "brick #b3925f", TILE = "paint #5f86a0", DEEP = "paint #3f6488", ROOF = "concrete #a89470", TURQ = "paint #3f9d9f", DARK = "paint #2f7f87", PALE = "paint #8f9484";
/** A minaret of the Registan: a plain shaft with bands of tiles and a wide honeycomb cap. */
const minaret = (k, c, r, top, foot = LOW) => { const at = (z) => mix(r, r * 0.8, z / top); k.tower(c, [[foot, r + 0.3, BRICK], [2, r + 0.3, BRICK], [2, r, BRICK], ...range(5).flatMap((i) => { const z = 5 + (i * (top - 10)) / 5; return [[z, at(z), TILE], [z + 0.7, at(z + 0.7), PALE], [z + (top - 10) / 5 - 0.7, at(z + (top - 10) / 5 - 0.7), BRICK]]; }), [top - 3.4, at(top - 3.4), DEEP], [top - 2.6, at(top) + 0.05, BRICK], [top - 1.2, r * 1.3, TILE], [top, r * 1.45, BRICK]], 20); };
/** The low wings of a madrasa around its courtyard, with arches in two rows and a small portal on each side of the yard. */
function wings(k, outer, inner, h, rows = 2) {
  const c = middle(outer), mid = middle(inner); k.court(BRICK, ROOF, outer, inner, LOW, h);
  for (const [a, b] of sides(outer)) { k.arches(a, b, c, 7, 3.2, 1, h - 3, PALE, TILE); const l = len(a, b) / 2; k.panel(a, b, c, -l, l, h - 1.3, h - 0.5, TILE); }
  for (const [a, b] of sides(inner)) { const f = across(a, b, mid), z = (h - 0.8) / rows; for (const i of range(rows)) k.arches(a, b, f, 4.2, 2.8, 0.3 + i * z, (i + 1) * z - 0.5, "plain #6d5f4b", TILE, 0.3); }
}
const drum = (k, c, r, z0, z1, top, ribs = 0) => { k.tower(c, [[z0, r, BRICK], [mix(z0, z1, 0.25), r, TILE], [mix(z0, z1, 0.8), r, DEEP], [z1, r * 1.04, BRICK]], 32); k.bulb(TURQ, c, r, z1, top, { ribs, dark: DARK }); };

/** The minarets are 33 m high (Wikipedia). The portal is 31.5 m on OpenStreetMap. */
function ulughBeg() {
  const k = drawing(), outer = [[-45, 18.5], [35, 34], [45.4, -20], [-34.7, -35]], inner = [[-15, 13.9], [16.3, 19.9], [22.8, -13.6], [-8.5, -19.7]], c = middle(outer);
  wings(k, outer, inner, 12);
  k.portal([41, 21.7], [46.5, -7.1], c, 9, 31.5, { m: BRICK, tile: TILE, spandrel: PALE, w: 16, h: 25 });
  k.portal([33.1, 14.6], [36.2, -3.4], [60, 10], 3, 20, { m: BRICK, tile: TILE, w: 8, h: 15 });
  k.portal([-9.3, -8.8], [-12.7, 8.2], [-40, -2], 4, 17, { m: BRICK, tile: TILE, w: 8, h: 13 }); k.portal([-1, 16.7], [8.4, 18.5], [0, 40], 3, 15, { m: BRICK, tile: TILE, w: 6, h: 11.5 }); k.portal([-0.6, -18.2], [8.4, -16.4], [8, -40], 3, 15, { m: BRICK, tile: TILE, w: 6, h: 11.5 });
  for (const d of [[39.1, -14.9], [30.9, 26.9]]) { k.tower(d, [[12, 4.6, BRICK], [15, 4.6, TILE], [15.8, 4.7, BRICK]], 28); k.bulb("brick #b39a72", d, 4.6, 15.8, 20, { swell: 1 }); }
  for (const m of [[45.9, -20], [35.6, 34.1], [-45.2, 18.8], [-35, -35.2]]) minaret(k, m, 2.2, 33);
  return k.g;
}
/** Portal 32 m, minarets 31 m and domes 24 m on OpenStreetMap. The two ribbed domes stand behind the front. */
function sherdor() {
  const k = drawing(), outer = [[-38.5, 22], [27, 35.5], [38, -21.5], [-27.5, -34.5]], inner = [[-19, 16.7], [18.1, 24.2], [25.8, -14.1], [-11.4, -21.5]], c = middle(outer);
  wings(k, outer, inner, 12);
  k.portal([-39, 7.3], [-33, -21.4], c, 9, 32, { m: BRICK, tile: TILE, spandrel: "paint #c08a45", w: 16, h: 25.5 });
  k.portal([-13.8, -9.6], [-16.6, 4.6], [-40, -4], 3, 17, { m: BRICK, tile: TILE, w: 8, h: 13 }); k.portal([23.4, -2], [20.6, 11.6], [60, 5], 3, 17, { m: BRICK, tile: TILE, w: 8, h: 13 });
  for (const d of [[-32.9, 15.5], [-24.3, -27.2]]) drum(k, d, 4.3, 12, 17.6, 25, 24);
  for (const m of [[-38.7, 22], [-27.4, -34.5]]) minaret(k, m, 2.1, 31);
  for (const m of [[26.9, 35.7], [37.9, -21.3]]) k.tower(m, [[LOW, 1.9, BRICK], [12, 1.8, TILE], [13, 1.9, BRICK], [14, 2.1, BRICK]], 16);
  return k.g;
}
/** Portal 30 m, dome 32 m and corner towers 20 m on OpenStreetMap. */
function tillaKori() {
  const k = drawing(), outer = [[-25.3, -40], [42.8, -26.8], [28.5, 42.5], [-39.7, 29.9], [-32.7, -5], [-32.7, -33.8], [-26.7, -32.6]], inner = [[-18.3, -23.6], [27.8, -14.4], [18.7, 31], [-27.4, 21.8]], c = middle(inner);
  const front = [outer[0], outer[1]]; k.court(BRICK, ROOF, outer, inner, LOW, 13);
  for (const z of [0.8, 6.8]) k.arches(...front, c, 5.6, 3.8, z, z + 4.8, "plain #7a6a52", TILE); for (const [a, b] of sides(outer).slice(1, 3)) k.arches(a, b, c, 7, 3.2, 1, 9, PALE, TILE);
  for (const [a, b] of sides(inner)) { k.arches(a, b, across(a, b, c), 4.6, 3, 0.3, 5.6, "plain #6d5f4b", TILE, 0.3); const l = len(a, b) / 2; k.panel(a, b, across(a, b, c), -l, l, 11.6, 12.5, TILE); }
  k.portal([-7.7, -38.7], [20.2, -32.9], c, 11, 30, { m: BRICK, tile: TILE, w: 13, h: 23 });
  const hall = [[-20.1, -9.5], [-36.8, -12.8], [-38.9, -10.9], [-41.5, 2.1], [-40.2, 4.7], [-23.6, 7.9]]; k.solid(BRICK, hall, LOW, 15, ROOF);
  k.portal([-20.4, -8.4], [-23, 6.4], [-40, -3], 5, 21, { m: BRICK, tile: TILE, w: 8.5, h: 16 });
  k.solid(BRICK, k.ring([-31, -2.5], 7.6, 8), 15, 17.5, ROOF); drum(k, [-31, -2.5], 6.4, 17.5, 23.5, 32);
  for (const m of [[42.9, -26.8], [-24.9, -40]]) { k.tower(m, [[LOW, 2, BRICK], [13, 1.8, TILE], [14, 1.8, BRICK], [16.4, 1.7, TILE], [17, 2.1, BRICK]], 18); k.bulb(TURQ, m, 1.8, 17, 20, { n: 20, rows: 8 }); }
  return k.g;
}
/** The dome is 40 m high and the entrance 35 m (Wikipedia). */
function bibi() {
  const k = drawing(), outer = [[-71.6, 43.6], [52.2, 59.1], [66.4, -43.4], [-61.2, -58.5]], inner = [[-68.2, 40.9], [49.6, 55.8], [62.9, -40.6], [-58.1, -55]], c = middle(outer);
  k.court(BRICK, ROOF, outer, inner, LOW, 9); for (const [a, b] of sides(outer)) k.arches(a, b, c, 7, 3.4, 1, 6.4, "brick #9f8154", PALE); for (const [a, b] of sides(inner)) k.arches(a, b, across(a, b, c), 7, 3.4, 0.6, 6.4, "brick #9f8154", PALE);
  k.portal([64.2, 24.5], [68.4, -6.7], c, 14, 35, { m: BRICK, tile: PALE, spandrel: TILE, niche: "brick #a98a5c", w: 18, h: 28, deep: 9 });
  for (const m of [[63.4, 27.2], [68.3, -9.5]]) k.tower(m, [[LOW, 3.6, BRICK], [3, 3.2, PALE], [12, 3, BRICK], [13, 3, PALE], [24, 2.8, BRICK], [25, 2.8, PALE], [36, 2.6, BRICK]], 12);
  k.solid(BRICK, [[-64.7, 7], [-67.9, 6.7], [-65.1, -19.7], [-41.7, -17.1], [-43.9, 9.3]], LOW, 18, ROOF); k.solid(BRICK, k.ring([-53, -5.2], 11, 8), 18, 21, ROOF);
  k.portal([-28.6, -17.8], [-31.6, 12], [-53, -5], 12, 37, { m: BRICK, tile: PALE, spandrel: TILE, niche: "brick #a98a5c", w: 17, h: 29, deep: 8 });
  for (const m of [[-31.1, 15.4], [-28, -21.1]]) k.tower(m, [[LOW, 3.7, BRICK], [4, 3.4, PALE], [16, 3.2, BRICK], [17, 3.2, PALE], [29, 3, BRICK], [30, 3, PALE], [38, 2.8, BRICK]], 12);
  k.tower([-53, -5.2], [[21, 9.4, BRICK], [23, 9.4, TILE], [28, 9.4, DEEP], [29, 9.7, BRICK]], 40); k.bulb(TURQ, [-53, -5.2], 9.2, 29, 40, { ribs: 36, dark: DARK, swell: 1.03 });
  for (const [q, d, a, b] of [[[[-9.5, 48.3], [-7.8, 34.8], [5.4, 36.4], [3.7, 50]], [-2, 42.4], [-7.8, 34.8], [5.4, 36.4]], [[[16.7, -31.3], [1.4, -33.1], [3.1, -47.7], [18.4, -45.9]], [9.9, -39.5], [1.4, -33.1], [16.7, -31.3]]]) { k.solid(BRICK, q, LOW, 13, ROOF); k.portal(a, b, d, 4, 17, { m: BRICK, tile: TILE, w: 6.5, h: 12.5 }); drum(k, d, 5, 13, 18.5, 26, 24); }
  return k.g;
}
/** 31 m high on OpenStreetMap. The ribbed dome is 15 m wide and 12.5 m high (Wikipedia). */
function gurAmir() {
  const k = drawing(), WALL = [[-24.9, 23.9], [8, 33.5], [17.7, 0.2], [-15.2, -9.4]], d = [9.3, -21.2];
  for (const [a, b] of sides(WALL).slice(0, 2).concat([[WALL[3], WALL[0]]])) { const n = away(a, b, middle(WALL)), q = [a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; k.solid(BRICK, q, LOW, 4.5); }
  k.portal([-14.7, 32.6], [-5.4, 35.2], [0, 10], 5.4, 15, { m: BRICK, tile: DEEP, w: 5.4, h: 11, deep: 3 });
  const hall = [[17.7, 0.2], [-15.2, -9.4], [-8, -36.4], [6, -32.3], [25.4, -21.9]]; k.solid(BRICK, hall, LOW, 9, ROOF); for (const [a, b] of sides(hall)) k.arches(a, b, middle(hall), 6, 3, 1, 6.4, "brick #9f8154", PALE);
  k.solid(BRICK, k.ring(d, 10.6, 8, 5), 9, 13, ROOF); k.portal([-2.7, -5], [7.5, -1.9], d, 5, 15, { m: BRICK, tile: DEEP, w: 6, h: 11.5 }); k.portal([7.6, -2.4], [17.5, 0.4], d, 5, 11, { m: BRICK, tile: PALE, w: 6, h: 8.5 });
  k.tower(d, [[13, 7, BRICK], [14, 7, PALE], [15.4, 7, DEEP], [18, 7, TILE], [18.5, 7.2, BRICK]], 40); k.bulb("paint #2f8fa3", d, 7, 18.5, 31, { ribs: 32, dark: "paint #226f86", rows: 18 });
  for (const m of [[-15.1, -12.7], [19.8, -2.9]]) minaret(k, m, 2, 26);
  return k.g;
}
/** Two domed tombs that stand together above the stairs, seen in most pictures of Shah-i-Zinda. */
function shahi() {
  const k = drawing(), q = [[-10.2, 4.6], [5.1, 9.9], [10.3, -5.3], [-5, -10.6]], c = middle(q), S = "brick #b99a68", lay = (u, v) => [c[0] + u * 0.945 + v * 0.326, c[1] + u * 0.327 - v * 0.945].map((x) => x);
  k.solid(S, q, -4, 7, ROOF); for (const [a, b] of sides(q)) k.arches(a, b, c, 5.2, 3, 0.8, 5.6, "brick #a58758", S);
  k.portal(q[0], q[3], c, 4, 10.5, { m: S, tile: "brick #ab8d5e", niche: "brick #a58758", w: 5, h: 8 });
  for (const [d, r, z0, z1, top] of [[lay(-0.5, 0.5), 3.9, 8.6, 13, 19.5], [lay(5.6, 3), 2.7, 7, 12.2, 16.6]]) { k.solid(S, k.ring(d, r + 0.7, 8), 7, z0, ROOF); k.tower(d, [[z0, r, S], [z0 + 0.6, r, DEEP], [mix(z0, z1, 0.6), r, PALE], [z1 - 0.5, r, DEEP], [z1, r * 1.02, S]], 32); k.bulb("paint #6fb9ae", d, r, z1, top, { swell: 1.03 }); }
  return k.g;
}

const OSM = "https://www.openstreetmap.org/copyright", own = { by: "Nuruddinjr", source: OSM, license: "ODbL-1.0", credit: "OpenStreetMap contributors" }, drawn = "Drawn in site/scripts/art/samarkand-landmarks.mjs from the outline on OpenStreetMap and open photos. Tile patterns are simplified.";
const LANDMARKS = {
  "ulugh-beg-madrasa": [ulughBeg, { name: "Ulugh Beg Madrasa", building: "r2437665", at: [39.65465, 66.97489], notes: `${drawn} The portal has the height on OpenStreetMap. The portals in the yard are estimated.` }],
  "sherdor-madrasa": [sherdor, { name: "Sherdor Madrasa", building: "r2437666", at: [39.65492, 66.97653], notes: `${drawn} Heights are those on OpenStreetMap. The animals on the portal are left out.` }],
  "tilla-kori-madrasa": [tillaKori, { name: "Tilla-Kori Madrasa", building: "r2437664", at: [39.65555, 66.97553], notes: `${drawn} Heights are those on OpenStreetMap.` }],
  "bibi-khanym-mosque": [bibi, { name: "Bibi-Khanym Mosque", building: "r17797143", at: [39.66069, 66.98001], notes: `${drawn} The two smaller domes are estimated. A slender minaret near a corner of the yard is left out, because no source says where it stands.` }],
  "gur-e-amir": [gurAmir, { name: "Gur-e-Amir", building: "r17849587", at: [39.64861, 66.96912], notes: `${drawn} The minarets are scaled to the dome in a photo, because OpenStreetMap has 17 m, which is too low.` }],
  "shah-i-zinda": [shahi, { name: "Shah-i-Zinda", building: "w167462759", at: [39.66197, 66.98771], notes: `${drawn} It shows one tomb with two domes. Its heights are scaled to its width in photos.` }],
};

const [folder, ...only] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "landmarks-"));
for (const [id, [draw, o]] of Object.entries(LANDMARKS)) {
  if (only.length && !only.includes(id)) continue;
  const file = join(dir, `${id}.glb`);
  writeFileSync(file, glb(draw()));
  await addLandmark(folder, file, { ...own, ...o, id }, console.log);
}
rmSync(dir, { recursive: true });
