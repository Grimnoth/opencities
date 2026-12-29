// Landmarks of Prachinburi as light 3D models: the Chao Phraya Abhaibhubejhr Building, the ordination hall of Wat Kaeo Phichit, the city pillar shrine and the railway station.
// Outlines are from OpenStreetMap and Overture. The shrine is from 1971 and the station has no year, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/prachinburi.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/prachinburi/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", CREAM = "#ebe4cf", SHADE = "#d3d0c8", GOLD = "#cf9f2e", RED = "#98402f", STONE = "#a89a86", WORN = "#a9a69c", OLD = "#7d7b74", DARK = "#43342f", WOOD = "#5a3a30", BRICK = "#a26f55", TEAL = "#7f8f82";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/prachinburi.mjs. ${notes}` }) + "\n");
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

/** One level of a tower with stepped corners, from the half width `w` at `z0` to `w1` at `z1`. */
const notched = (a, w, z0, z1, color, w1 = w) => { for (const [p, q] of [[1, 0.62], [0.82, 0.82], [0.62, 1]]) { const r = (k) => [a.flat(-k * p, -k * q), a.flat(k * p, -k * q), a.flat(k * p, k * q), a.flat(-k * p, k * q)]; a.m.solid(r(w), z0, r(w1), z1, color); } };

/** Boards along the two slopes at a gable's end, with a thin finial at the top. */
function boards(a, u, w, eave, ridge, color, tip = 1.2) {
  for (const s of [1, -1]) { const p = [[s * w, eave - 0.1], [s * w, eave + 0.3], [0, ridge + 0.35], [0, ridge - 0.1]]; a.prism(s > 0 ? p : p.reverse(), u - 0.12, u + 0.12, color); }
  if (tip) tower(a.m, a.flat(u, 0), 4, 0, [[ridge, 0.14, color], [ridge + tip * 0.6, 0.07, color], [ridge + tip, 0.02, color]]);
}
/** The two lower slopes beside a gabled roof, from [v, up] outside to [v, up] inside. */
const wings = (a, u, [v0, z0], [v1, z1], tile, end) => { for (const s of [1, -1]) { const p = [[s * v0, z0 - 0.2], [s * v0, z0], [s * v1, z1], [s * v1, z1 - 0.2]]; a.prism(s > 0 ? p : p.reverse(), -u, u, tile, end); } };
/** A small shrine for a boundary stone: a square house with a stepped, pointed top. */
const stone = (m, c, h, color, base = STONE) => tower(m, c, 4, 0, [[-0.5, h * 0.42, base], [h * 0.2, h * 0.34, color], [h * 0.52, h * 0.42, color], [h * 0.6, h * 0.3, color], [h * 0.74, h * 0.16, color], [h, 0.03, color]]);

/** A window or door with a round top on the side of a house: a pale frame with a colored panel in it. `u` is the wall, looking outward. */
function arched(a, u, v, w, z0, z1, frame, color, out = 0.2) {
  const shape = (r, low, spring) => [[v - r, low], [v + r, low], ...Array.from({ length: 7 }, (_, i) => [v + r * cos((i * PI) / 6), spring + r * 0.8 * sin((i * PI) / 6)])];
  a.prism(shape(w + 0.22, z0 - 0.2, z1 - w * 0.8), u - 0.05, u + out, frame); a.prism(shape(w, z0, z1 - w * 0.8), u, u + out + 0.12, color);
}
/** An arch between two piers: the part above the opening, as wide as 2 * r. */
const over = (a, u0, u1, v, r, spring, rise, top, color) => { for (let i = 0; i < 6; i++) { const p = (k) => [v + r * cos((k * PI) / 6), spring + rise * sin((k * PI) / 6)], [v1, z1] = p(i), [v0, z0] = p(i + 1); a.prism([[v0, z0], [v1, z1], [v1, top], [v0, top]], u0, u1, color); } };

// The Chao Phraya Abhaibhubejhr Building, begun in 1909: two floors, a porch for carriages and a scrolled gable. It faces east-northeast.
{
  const m = model([14.05423, 101.39484]), sides = [0, 1, 2, 3].map((i) => axis(m, [0.3, -0.5], deg(24.6) + (i * PI) / 2)), a = sides[0];
  const Y = "#dba03f", W = "#f1ead8", G = "#3f7d5a", T = "#6e4a3c", D = "#4b4240", U0 = -9.6, U1 = 4.6, V = 19.2, E = 10;
  a.box(U0 - 0.25, U1 + 0.25, -V - 0.25, V + 0.25, -1, 0.7, SHADE); a.box(U0, U1, -V, V, 0.7, E, Y); a.box(U1, 5.7, -6, 6, -1, 11.2, Y);
  // Pale bands, corner strips and the brackets below the eaves.
  a.box(U0 - 0.1, U1 + 0.1, -V - 0.1, V + 0.1, 5.35, 5.65, W); a.box(U0 - 0.16, U1 + 0.16, -V - 0.16, V + 0.16, 9.55, E, W);
  for (const [s, u, list] of [[a, U1, [6.6, 10.25, 14.35, 18.5, -6.6, -10.25, -14.35, -18.5]], [sides[2], -U0, [2.05, 6.15, 10.25, 14.35, 18.5, -2.05, -6.15, -10.25, -14.35, -18.5]], [sides[1], V, [9, 4.6, 0.4, -4]], [sides[3], V, [-9, -4.6, -0.4, 4]]]) for (const v of list) for (const [z0, z1] of [[7.9, 9.6], [4, 5.4]]) for (const d of [-0.28, 0.28]) s.box(u, u + 0.32, v + d - 0.17, v + d + 0.17, z0, z1, W);
  const pair = (s, u, v) => { arched(s, u, v, 0.78, 1.8, 4.65, W, G); arched(s, u, v, 0.78, 6.7, 9.35, W, G); s.box(u, u + 0.1, v - 0.8, v + 0.8, 0.95, 1.5, W); s.box(u, u + 0.1, v - 0.8, v + 0.8, 5.8, 6.35, W); };
  for (const v of [8.3, 12.3, 16.4]) for (const s of [1, -1]) { pair(a, U1, s * v); pair(sides[2], -U0, s * v); } for (const v of [0, 4.1, -4.1]) pair(sides[2], -U0, v);
  for (const v of [6.8, 2.5, -1.8]) { pair(sides[1], V, v); pair(sides[3], V, -v); }
  // The middle: three tall windows on the balcony, three doors below it.
  for (const v of [-3.5, 0, 3.5]) { arched(a, 5.7, v, v ? 0.8 : 1.1, 6, 9.2, W, G); arched(a, 5.7, v, 1, 0.7, 4.3, W, DARK); }
  for (const v of [-5.7, -1.75, 1.75, 5.7]) a.box(5.7, 5.85, v - 0.22, v + 0.22, 5.7, 10.2, W); a.box(U1, 5.95, -6.2, 6.2, 10.2, 10.5, W); a.box(U1, 6.05, -6.3, 6.3, 11.2, 11.6, W);
  const half = [[4.9, 11.6], [4.9, 12.2], [3.9, 12.6], [3.5, 13.3], [3.3, 14.2], [2.6, 15.1], [1.5, 15.75], [0, 16]], gable = (k, z) => [...half.map(([v, y]) => [v * k, 11.6 + (y - 11.6) * z]), ...half.slice(0, -1).reverse().map(([v, y]) => [-v * k, 11.6 + (y - 11.6) * z])];
  a.prism(gable(1, 1), 5, 5.7, W); a.prism(gable(0.82, 0.86), 5.6, 5.78, "#e6c987"); a.prism(gable(0.36, 0.7).map(([v, z]) => [v, z + 0.6]), 5.7, 5.9, W);
  for (const v of [5.6, -5.6]) tower(m, a.flat(5.35, v), 8, 0, [[11.6, 0.42, W], [12.4, 0.42, W], [12.5, 0.24, W], [13, 0.44, W], [13.6, 0.36, W], [13.9, 0.14, W], [14.7, 0.05, W]]);
  // The porch: piers, wide arches and a balcony with a balustrade.
  const P0 = 5.7, P1 = 10.4; for (const v of [-6, -2.1, 2.1, 6]) { a.box(P1 - 0.9, P1, v - 0.5, v + 0.5, -0.5, 4.6, Y); a.box(P1 - 0.95, P1 + 0.08, v - 0.56, v + 0.56, 3.1, 3.35, W); }
  for (const v of [-4.05, 0, 4.05]) over(a, P1 - 0.8, P1 - 0.05, v, v ? 1.45 : 1.6, 3.35, 0.95, 4.6, Y); for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const f = (k) => { const g = (k * PI) / 6; return [(P0 + P1 - 0.9) / 2 + 1.9 * cos(g), 3.35 + 0.95 * sin(g)]; }, [p, z] = f(i), [q, y] = f(i + 1), at = [[q, y], [p, z], [p, 4.6], [q, 4.6]], o = s * 6.4, n = s * 5.7, big = Math.max(o, n), small = Math.min(o, n); m.face(at.map(([u, h]) => a.at(u, big, h)).reverse(), Y); m.face(at.map(([u, h]) => a.at(u, small, h)), Y); m.face([a.at(q, small, y), a.at(p, small, z), a.at(p, big, z), a.at(q, big, y)].reverse(), Y); }
  a.box(P0, P1 + 0.15, -6.65, 6.65, 4.6, 5.3, Y, W); a.box(P0, P1 + 0.3, -6.8, 6.8, 5.3, 5.55, W);
  for (const v of [-6.4, -2.1, 2.1, 6.4]) a.box(P1 - 0.4, P1 + 0.2, v - 0.3, v + 0.3, 5.55, 6.6, Y, W); a.box(P1 - 0.2, P1, -6.4, 6.4, 5.65, 6.35, W); for (const s of [1, -1]) a.box(P0, P1, s * 6.4 - 0.12, s * 6.4 + 0.12, 5.65, 6.35, W);
  a.box(5.7, P1, -5.5, 5.5, -0.5, 0.35, SHADE); steps(a, P1, P1 + 1.6, 1.7, 0, 0.35, SHADE, 2);
  // Hipped roofs of dark tiles, with a low dark dome in the middle.
  a.skirt(U0 - 1, U1 + 1, -V - 1, V + 1, E + 0.2, 14.2, 7.7, T, "#7d3f33"); for (const v of [12.4, -12.4]) tower(m, a.flat((U0 + U1) / 2, v), 4, 0, [[14.1, 0.2, "#a24a35"], [15.2, 0.03, "#a24a35"]]);
  { const r = (w) => [a.flat(-1.4 - w, -w), a.flat(-1.4 + w, -w), a.flat(-1.4 + w, w), a.flat(-1.4 - w, w)]; for (const [w, z, w1, z1] of [[5.6, 11, 5.4, 12.6], [5.4, 12.6, 4.6, 13.9], [4.6, 13.9, 3.2, 14.9], [3.2, 14.9, 1.4, 15.5], [1.4, 15.5, 0.2, 15.7]]) m.solid(r(w), z, r(w1), z1, D); }
  tower(m, a.flat(-1.4, 0), 4, 0, [[15.6, 0.08, D], [17.6, 0.03, D]]);
  m.save("w242744876", "Chao Phraya Abhaibhubejhr Building", "Construction began in 1909, according to Wikipedia. The outline is from OpenStreetMap, and we took the porch to be inside it. The height of about 16 m to the top of the gable, the depth of the porch, the roofs and the colors are estimated from \"Abhaibhubejhr 01.jpg\", \"Abhaibhubejhr 03.jpg\" and \"ตึกเจ้าพระยาอภัยภูเบศรDSC 0129.jpg\" on Wikimedia Commons. That it faces east comes from the evening sky behind it in the first one. The stucco is simplified, and the statue in front is left out.");
}

// The ordination hall of Wat Kaeo Phichit, 1917 to 1918, inside its pink wall.
{
  const m = model([14.05418, 101.38571]), sides = [0, 1, 2, 3].map((i) => axis(m, [3.3, 1], deg(20) + (i * PI) / 2)), a = sides[0], F = 1.6;
  const WALL = "#8f2c28", BASE = "#86332b", COL = "#e8bd90", PINK = "#cf8070", ROSE = "#bf6d5f", EDGE = "#c98478", TILE = "#42503f", ORANGE = "#cf7a30", BLUE = "#2f6d92", GILT = "#c9a04a";
  a.box(-11, 11, -8.2, 8.2, -1, F, BASE, "#b9a08c"); a.box(-7.1, 7.1, -4.7, 4.7, F, 8.6, WALL); a.box(-7.2, 7.2, -4.8, 4.8, F, F + 0.6, WHITE); a.box(-7.2, 7.2, -4.8, 4.8, 7.2, 8.6, "#c7bcb2");
  // The balustrade with four stairs through it, and slender columns.
  for (const [i, s] of sides.entries()) { const [u, v] = i % 2 ? [8.2, 11] : [11, 8.2]; for (const k of [1, -1]) { s.box(u - 0.45, u - 0.1, Math.min(k * 1.3, k * v), Math.max(k * 1.3, k * v), F, F + 0.95, WALL); s.box(u, u + 1.9, k * 1.3 - 0.15, k * 1.3 + 0.15, -0.5, 1.5, PINK); } steps(s, u, u + 1.9, 1.15, 0, F, "#b9a08c", 5); }
  const column = (u, v) => tower(m, a.flat(u, v), 8, 0, [[F, 0.48, COL], [F + 0.6, 0.34, COL], [7.4, 0.27, GILT], [7.8, 0.32, "#4f8a80"], [8.3, 0.5, GILT], [8.6, 0.5, GILT]]);
  for (const s of [1, -1]) { for (const u of [-9.9, -4.6, -1.55, 1.55, 4.6, 9.9]) column(u, s * 7.1); for (const v of [-4, -1.35, 1.35, 4]) column(s * 9.9, v); }
  // Pointed windows and doors in gilded frames. The painted and molded pictures are left out.
  const lancet = (s, u, v, door) => { const z = door ? F : 3; const p = (w, low, spring, tip) => [[v - w, low], [v + w, low], [v + w, spring], [v + w * 0.6, spring + 0.7], [v, tip], [v - w * 0.6, spring + 0.7], [v - w, spring]]; s.prism(p(0.95, z - 0.25, 5.3, 7), u, u + 0.15, GILT); s.prism(p(0.5, z, 5, 6), u + 0.05, u + 0.3, DARK); };
  for (const s of [1, 3]) for (const v of [-5.8, -3, 0, 3, 5.8]) lancet(sides[s], 4.7, v, v === 0); for (const s of [0, 2]) for (const v of [-3, 0, 3]) lancet(sides[s], 7.1, v, v === 0);
  // Roofs: one that runs all the way round, then two gabled ones, the middle one higher.
  a.box(-10.6, 10.6, -7.8, 7.8, 8.4, 8.6, "#e6dfd2"); a.skirt(-11.3, 11.3, -8.4, 8.4, 8.8, 10.1, 3.1, TILE, EDGE); a.box(-8.4, 8.4, -5.5, 5.5, 10, 10.35, EDGE); a.skirt(-8.2, 8.2, -5.3, 5.3, 10.35, 11.2, 1.4, TILE, EDGE);
  for (const [u, w, e, r] of [[6.6, 3.9, 11, 14.3], [3.5, 4, 11.2, 14.8]]) {
    a.gable(-u, u, 0, w, e, r, TILE, GILT);
    const on = (k, h, lift) => { for (const s of [1, -1]) { const q = (p, t) => a.at(p, s * w * (1 - t), e + (r - e) * t + lift), c = [q(-k, h), q(k, h), q(k, 1 - h), q(-k, 1 - h)]; m.face(s > 0 ? c.reverse() : c, lift > 0.2 ? BLUE : ORANGE); } };
    if (u < 4) { on(u - 0.5, 0.16, 0.15); on(u - 1, 0.28, 0.35); } else for (const c of [1, -1]) for (const [k, h, lift, color] of [[1, 0.16, 0.15, ORANGE], [0.6, 0.28, 0.35, BLUE]]) for (const s of [1, -1]) { const q = (p, t) => a.at(c * 5.05 + p, s * w * (1 - t), e + (r - e) * t + lift), f = [q(-k, h), q(k, h), q(k, 1 - h), q(-k, 1 - h)]; m.face(s > 0 ? f.reverse() : f, color); }
    a.box(-u, u, -0.15, 0.15, r - 0.05, r + 0.25, WHITE); for (const k of [1, -1]) { boards(a, k * (u + 0.1), w, e, r, EDGE, 0); tower(m, a.flat(k * (u + 0.1), 0), 4, 0, [[r, 0.2, GOLD], [r + 0.9, 0.1, GOLD], [r + 1.6, 0.02, GOLD]]); for (const v of [w, -w]) tower(m, a.flat(k * (u + 0.1), v), 4, 0, [[e, 0.18, EDGE], [e + 1, 0.03, EDGE]]); }
  }
  tower(m, a.flat(0, 0), 4, 0, [[14.8, 0.3, WHITE], [16, 0.03, WHITE]]); for (const [u, v, z] of [[11.3, 8.4, 8.8], [8.2, 5.3, 10.35]]) for (const p of [1, -1]) for (const q of [1, -1]) tower(m, a.flat(p * u, q * v), 4, 0, [[z, 0.2, EDGE], [z + 1.1, 0.03, "#5e7a78"]]);
  // Eight small shrines for the boundary stones, and the wall with a tall gate on each side.
  const U = 16.6, V = 13.6, shrine = (u, v) => { a.box(u - 0.95, u + 0.95, v - 0.95, v + 0.95, -0.5, 0.9, PINK); for (const p of [1, -1]) for (const q of [1, -1]) a.box(u + p * 0.65 - 0.17, u + p * 0.65 + 0.17, v + q * 0.65 - 0.17, v + q * 0.65 + 0.17, 0.9, 2.3, PINK); a.box(u - 0.95, u + 0.95, v - 0.95, v + 0.95, 2.3, 2.6, ROSE); tower(m, a.flat(u, v), 4, a.turn, [[0.9, 0.3, SHADE], [1.8, 0.05, SHADE]]); tower(m, a.flat(u, v), 4, a.turn, [[2.6, 1.15, PINK], [3.3, 0.55, ROSE], [3.6, 0.5, PINK], [4.1, 0.22, ROSE], [5.4, 0.02, ROSE]]); };
  for (const [u, v] of [[14.4, 11.4], [14.4, -11.4], [-14.4, 11.4], [-14.4, -11.4], [0, 11.7], [0, -11.7], [14.6, 0], [-14.6, 0]]) shrine(u, v);
  for (const [i, s] of sides.entries()) { const [u, v] = i % 2 ? [V, U] : [U, V]; for (const k of [1, -1]) { s.box(u - 0.15, u + 0.15, Math.min(k * 1.7, k * v), Math.max(k * 1.7, k * v), -0.5, 1.4, PINK, ROSE); s.box(u - 0.5, u + 0.5, Math.min(k * 0.85, k * 1.75), Math.max(k * 0.85, k * 1.75), -0.5, 3, PINK); for (const t of [0.4, 0.7, 1]) s.box(u - 0.27, u + 0.27, k * v * t - 0.27, k * v * t + 0.27, -0.5, 1.9, ROSE); } s.box(u - 0.65, u + 0.65, -1.95, 1.95, 3, 3.5, ROSE); for (const [w, z0, z1] of [[1.35, 3.5, 4.1], [0.95, 4.1, 4.7], [0.6, 4.7, 5.2]]) { s.box(u - w * 0.45, u + w * 0.45, -w, w, z0, z1 - 0.15, PINK); s.box(u - w * 0.5, u + w * 0.5, -w - 0.1, w + 0.1, z1 - 0.15, z1, ROSE); } tower(m, s.flat(u, 0), 4, 0, [[5.2, 0.3, PINK], [6.6, 0.02, ROSE]]); }
  m.save("n11954218326", "Wat Kaeo Phichit", "The ordination hall. The provincial office of Buddhism gives 1917 (B.E. 2460), https://pri.onab.go.th/th/content/category/detail/id/110/iid/646, and other pages 1918. The spot and size of the hall are from an Overture Maps outline. The height of about 16 m, the wall around it with its gates and small shrines, and the colors are estimated from \"Kaewpichit Temple 2.jpg\", 1 and 3 and \"วัดแก้วพิจิตร 1.jpg\" on Wikimedia Commons. The pictures on its walls and gables are left out.", { source: "https://docs.overturemaps.org/attribution/", open: true });
}

// The city pillar shrine from 1971, a simple shape. Please keep it plain.
{
  const m = model([14.05259, 101.37082]), sides = [0, 1, 2, 3].map((i) => axis(m, [3, -1.6], deg(14) + (i * PI) / 2)), a = sides[0], T = "#99402f", C = "#e8dfc4";
  a.box(-6.6, 6.6, -6.6, 6.6, -1, 1.2, SHADE); a.box(-3.6, 3.6, -3.6, 3.6, 1.2, 6, C);
  for (const s of sides) { s.box(0, 5.4, -2.6, 2.6, 1.2, 5, C); s.box(5.3, 5.5, -0.8, 0.8, 1.2, 3.8, DARK); for (const v of [2.4, -2.4]) s.box(5.9, 6.3, v - 0.2, v + 0.2, 1.2, 5, C); s.gable(0, 6.7, 0, 3.3, 5, 8.2, T, C); s.gable(0, 5, 0, 2.7, 6.2, 9.4, T, C); steps(s, 6.6, 8.4, 1.4, 0, 1.2, SHADE, 5); }
  a.box(-2.1, 2.1, -2.1, 2.1, 8, 9.8, WHITE); for (const [w, z0, z1, w1] of [[1.75, 9.8, 11, 1.6], [1.45, 11, 12.4, 1.3], [1.15, 12.4, 13.8, 1], [0.85, 13.8, 15, 0.7], [0.55, 15, 16.2, 0.25]]) notched(a, w, z0, z1, WHITE, w1);
  tower(m, a.flat(0, 0), 6, 0, [[16.2, 0.12, SHADE], [17.5, 0.02, SHADE]]);
  m.save("n6183136402", "City Pillar Shrine", "A simple shape, because the shrine was built anew in 1971 (B.E. 2514). Four gables and a tall white tower follow the description at http://xn--12cm1foaqwt7ag5d0f.blogspot.com/2016/09/prachin-buri-city-pillar-shrine.html. The spot and size are from an Overture Maps outline, and the height of about 17 m is a guess. Its ornament is left out.", { source: "https://docs.overturemaps.org/attribution/" });
}

// The railway station, a simple shape. Please keep it plain.
{
  const m = model([14.07086, 101.3737]), a = axis(m, [-3, -13], deg(-11.3)), W = "#ded6c4", T = "#8b867e", R = "#a8472f";
  a.box(-21.4, 21.4, -4.8, 4.8, -1, 0.3, SHADE); a.box(-20.6, 20.6, -4, 4, 0.3, 3.5, W);
  for (const s of [1, -1]) for (let i = -9; i <= 9; i++) if (Math.abs(i) > 1) a.box(i * 2.1 - 0.55, i * 2.1 + 0.55, Math.min(s * 3.95, s * 4.08), Math.max(s * 3.95, s * 4.08), 1.2, 2.6, WOOD);
  a.gable(-21.4, 21.4, 0, 5, 3.4, 5.6, T, W);
  const p = axis(m, a.flat(0, -4.8), deg(-101.3)); p.box(-1, 2.6, -2.8, 2.8, -0.5, 0.25, SHADE); for (const u of [0.2, 2.3]) for (const v of [2.4, -2.4]) p.box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, 0.25, 3.6, W); p.box(-1, -0.7, -1.4, 1.4, 0.3, 2.8, DARK); p.skirt(-0.6, 3.1, -3.3, 3.3, 3.8, 4.7, 1.2, R, WOOD); p.gable(-2, 2, 0, 2.1, 4.7, 6, R, WOOD);
  m.save("w949746121", "Prachin Buri Railway Station", "A simple shape, because we found no year for the building. The outline is from OpenStreetMap. The height of about 6 m, the porch on the town side and the colors are estimated from \"Prachin Buri Station.JPG\" on Wikimedia Commons.");
}
