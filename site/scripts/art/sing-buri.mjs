// Landmarks of Sing Buri as light 3D models: the old provincial hall and its courthouse, the city pillar shrine, Wat Phrom Sakhon, Wat Pho Kaeo Nopphakhun and Wat Sawang Arom.
// Outlines are from OpenStreetMap and Overture. The old hall and courthouse are from 1911 and 1910, so they are drawn with detail. The others are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/sing-buri.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/sing-buri/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/sing-buri.mjs. ${notes}` }) + "\n");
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
    at, flat, turn, m, c,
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


/** A wall along `u` from `v0` to its front at `v1`, with round-arched openings as [middle, half width], and a band of `trim` around each arch. */
function arcade(a, u0, u1, v0, v1, low, spring, top, openings, color, trim) {
  const { m, at } = a, N = 8; let u = u0;
  for (const [c, r] of openings) {
    a.box(u, c - r, v0, v1, low, top, color); u = c + r;
    const p = Array.from({ length: N + 1 }, (_, i) => { const t = PI - (i * PI) / N; return [c + r * cos(t), spring + r * sin(t)]; }), o = p.map(([x, z]) => [c + (x - c) * 1.14, spring + (z - spring) * 1.14]);
    for (let i = 0; i < N; i++) {
      const [p0, z0] = p[i], [p1, z1] = p[i + 1], [q0, y0] = o[i], [q1, y1] = o[i + 1];
      m.face([at(p0, v1, z0), at(p0, v1, top), at(p1, v1, top), at(p1, v1, z1)], color); m.face([at(p1, v0, z1), at(p1, v0, top), at(p0, v0, top), at(p0, v0, z0)], color);
      m.face([at(p0, v0, z0), at(p0, v1, z0), at(p1, v1, z1), at(p1, v0, z1)], color); m.face([at(p0, v1 + 0.1, z0), at(q0, v1 + 0.1, y0), at(q1, v1 + 0.1, y1), at(p1, v1 + 0.1, z1)], trim);
    }
    m.face([at(c - r, v0, top), at(c + r, v0, top), at(c + r, v1, top), at(c - r, v1, top)], color);
  }
  a.box(u, u1, v0, v1, low, top, color);
}
/** A flat upright shape facing `v`, as [u, up] corners counterclockwise from its middle at the bottom, seen from the front with `u` to the left. */
const upright = (a, shape, v0, v1, color) => axis(a.m, a.c, a.turn + PI / 2).prism(shape.map(([u, z]) => [-u, z]), v0, v1, color);
/** Both halves of a shape that is the same on each side. `half` runs from the outer bottom corner up to the top. */
const mirrored = (half, low) => [[0, low], ...half.map(([u, z]) => [-u, z]), ...[...half].reverse().map(([u, z]) => [u, z])];
/** A low railing with posts. */
const rail = (a, u0, u1, v0, v1, z, color) => { a.box(u0, u1, v0, v1, z, z + 0.14, color); a.box(u0, u1, v0, v1, z + 0.7, z + 0.86, color); const l = u1 - u0, n = Math.max(2, Math.round(l / 0.55)); for (let i = 0; i <= n; i++) { const u = u0 + 0.08 + ((l - 0.16) * i) / n; a.box(u - 0.08, u + 0.08, v0 + 0.04, v1 - 0.04, z + 0.14, z + 0.7, color); } };
/** A plain shield on a round plate. */
const shield = (a, c, v, r, plate, color) => { const n = 14; if (plate) upright(a, [[0, c - r], ...Array.from({ length: n - 1 }, (_, i) => { const t = -PI / 2 - ((i + 1) * 2 * PI) / n; return [r * cos(t), c + r * sin(t)]; })], v, v + 0.06, plate); upright(a, mirrored([[r * 0.3, c - r * 0.5], [r * 0.46, c - r * 0.1], [r * 0.46, c + r * 0.45], [0.02, c + r * 0.6]], c - r * 0.62), v + 0.06, v + 0.14, color); };
const SALMON = "#dc9b80", PALE = "#f0ebe2", ROOFRED = "#9c4a3d", SHUTTER = "#6f8a86";

// The old provincial hall of 1911: one long floor behind verandas, with an arched porch and a curved gable in the middle.
{
  const m = model([14.888694, 100.404735]), a = axis(m, [0, 0], deg(-52.7)), Z = 1, E = 5;
  a.box(-23.4, 23.4, -6.4, 6.4, -1, Z, SALMON, SHADE); a.box(-23.4, 23.4, -4, 3.6, Z, E, SALMON);
  // Closed rooms at both ends, and open verandas between them, at the front and the back.
  for (const s of [1, -1]) {
    const o = (x, y) => (s > 0 ? [x, y] : [-y, -x]);
    a.box(...o(16.4, 23.4), -6.4, 6.4, Z, E, SALMON); a.box(...o(16.3, 23.5), -6.5, 6.5, Z, Z + 0.3, PALE);
    for (const u of [18.3, 21.5]) { a.box(...o(u - 0.75, u + 0.75), -6.46, 6.46, Z + 0.6, Z + 2.8, SHUTTER); a.box(...o(u - 0.75, u + 0.75), -6.48, 6.48, Z + 3.1, Z + 3.45, PALE); }
    a.box(...o(23.4, 23.46), -4.2, -2.6, Z + 0.6, Z + 2.8, SHUTTER); a.box(...o(23.4, 23.46), 2.6, 4.2, Z + 0.6, Z + 2.8, SHUTTER);
    for (const u of [5.9, 9.4, 12.9, 16.2]) for (const f of [1, -1]) { a.box(...o(u - 0.24, u + 0.24), f * 6.1 - 0.24, f * 6.1 + 0.24, Z, E, SALMON); a.box(...o(u - 0.34, u + 0.34), f * 6.1 - 0.34, f * 6.1 + 0.34, E - 0.9, E - 0.7, PALE); }
    for (const [p, q] of [[9.7, 12.6], [13.2, 16]]) for (const f of [1, -1]) rail(a, ...o(p, q), f * 6.1 - 0.12, f * 6.1 + 0.12, Z, PALE);
    for (const u of [7.6, 11.1, 14.5]) a.box(...o(u - 0.6, u + 0.6), -4.06, 3.66, Z, Z + 2.8, DARK);
    // Stairs beside the porch.
    for (let i = 0; i < 5; i++) a.box(...o(6.2, 9.1), 6.4, 8.4 - i * 0.4, -1, 0.2 + i * 0.2, STONE);
  }
  // The long hipped roof, and the wider one over the middle.
  const cover = (l, w0, w1, eave, ridge, r) => { a.box(-l, l, w0, w1, eave - 0.25, eave, PALE); const c = (w0 + w1) / 2; m.solid([a.flat(-l, w0), a.flat(l, w0), a.flat(l, w1), a.flat(-l, w1)], eave, [a.flat(-r, c - 0.05), a.flat(r, c - 0.05), a.flat(r, c + 0.05), a.flat(-r, c + 0.05)], ridge, ROOFRED); };
  cover(24.4, -7.3, 7.3, E + 0.1, 9.2, 16.5); cover(9.6, -7.9, 8.2, E + 0.2, 9.7, 1.6);
  // The porch: three arches, a balustrade and the curved gable with its shield.
  const f = 10.4; a.box(-5, 5, 6.4, f, -1, Z, SALMON, SHADE);
  arcade(a, -5, 5, f - 0.7, f, Z, 3.3, 5.4, [[-3, 1.05], [0, 1.05], [3, 1.05]], SALMON, PALE); for (const s of [1, -1]) a.box(s > 0 ? 4.4 : -5, s > 0 ? 5 : -4.4, 6.4, f - 0.7, 4.4, 5.4, SALMON);
  a.box(-5, 5, 6.4, f, 5.4, 6.3, SALMON); for (const [z, d] of [[5.3, 0.14], [6.2, 0.3], [3.15, 0.08]]) for (const [p, q] of z < 4 ? [[-5.1, -4.05], [-1.95, -1.05], [1.05, 1.95], [4.05, 5.1]] : [[-5 - d, 5 + d]]) a.box(p, q, f - 0.7, f + d, z, z + 0.18, PALE);
  for (const [p, q] of [[-4.05, -1.95], [-1.05, 1.05], [1.95, 4.05]]) rail(a, p, q, f - 0.4, f - 0.15, Z, PALE);
  for (const s of [1, -1]) { rail(a, s > 0 ? 2 : -4.7, s > 0 ? 4.7 : -2, f - 0.35, f - 0.1, 6.38, SALMON); a.box(s * 4.8 - 0.25, s * 4.8 + 0.25, f - 0.5, f, 6.38, 7.5, SALMON); a.box(s * 4.8 - 0.32, s * 4.8 + 0.32, f - 0.57, f + 0.07, 7.5, 7.66, PALE); a.box(s * 4.8 - 0.14, s * 4.8 + 0.14, f - 0.4, f - 0.1, 7.66, 8.1, PALE);
    upright(a, (s > 0 ? [[1.7, 7.2], [1.7, 8.9], [2.2, 8.6], [2.5, 8.1], [3.1, 7.8], [3.6, 7.5], [3.7, 7.2]] : [[-1.7, 7.2], [-3.7, 7.2], [-3.6, 7.5], [-3.1, 7.8], [-2.5, 8.1], [-2.2, 8.6], [-1.7, 8.9]]).slice().reverse(), f - 0.4, f - 0.12, PALE);
  }
  const arch = (w, z, r) => [[w, 6.38], [w, z], ...Array.from({ length: 5 }, (_, i) => { const t = ((i + 0.5) * PI) / 11; return [r * cos(t), z + 0.15 + r * sin(t)]; })];
  upright(a, mirrored(arch(1.9, 8.6, 1.75), 6.38), f - 0.5, f, SALMON); upright(a, mirrored(arch(1.4, 8.6, 1.3), 6.7), f, f + 0.06, PALE); shield(a, 8.4, f + 0.06, 0.95, null, GOLD);
  for (let i = 0; i < 10; i++) { const t = (i * PI) / 10, q = ((i + 1) * PI) / 10, z = 8.75, p = (r, x) => [r * cos(x), z + r * sin(x)]; upright(a, [p(1.75, q), p(1.75, t), p(2.02, t), p(2.02, q)].reverse(), f - 0.6, f + 0.16, PALE); }
  for (const s of [1, -1]) a.box(s * 1.75 - 0.3, s * 1.75 + 0.3, f - 0.6, f + 0.12, 8.55, 8.75, PALE); a.box(-0.28, 0.28, f - 0.45, f + 0.1, 10.7, 11.2, PALE); a.box(-0.14, 0.14, f - 0.35, f, 11.2, 11.5, PALE);

  // The old courthouse of 1910 beside it: five arches under a tall curved gable.
  {
  const a = axis(m, [-28.7, 44.4], deg(-52.7)), Z = 0.9, f = 9.6;
  a.box(-8.6, 8.6, -9.6, f, -1, Z, SALMON, SHADE); a.box(-7.4, 7.4, -9.4, 5.6, Z, 5.4, SALMON); a.box(-7.46, 7.46, -9.46, 5.4, Z, Z + 0.3, PALE);
  for (const v of [-7.6, -4.4, -1.2, 2]) a.box(-7.46, 7.46, v - 0.6, v + 0.6, Z + 0.9, Z + 3, SHUTTER); for (const u of [-3.4, 0, 3.4]) a.box(u - 0.7, u + 0.7, 5.6, 5.66, Z, Z + 3, DARK);
  a.box(-8.3, 8.3, -10.2, 8.9, 5.4, 5.6, PALE); m.solid([a.flat(-8.3, -10.2), a.flat(8.3, -10.2), a.flat(8.3, 8.9), a.flat(-8.3, 8.9)], 5.6, [a.flat(-0.1, -3), a.flat(0.1, -3), a.flat(0.1, 2), a.flat(-0.1, 2)], 8.6, ROOFRED);
  const open = [[-6.9, 1.2], [-3.45, 1.25], [0, 1.25], [3.45, 1.25], [6.9, 1.2]]; arcade(a, -8.6, 8.6, f - 0.8, f, Z, 3.6, 6.1, open, SALMON, PALE);
  for (const s of [1, -1]) { a.box(s > 0 ? 7.9 : -8.6, s > 0 ? 8.6 : -7.9, 5.6, f - 0.8, 4.9, 6.1, SALMON); upright(a, [[s * 6.9, 3.6], ...Array.from({ length: 9 }, (_, i) => { const t = PI - (i * PI) / 8; return [s * 6.9 + 1.18 * cos(t), 3.6 + 1.18 * sin(t)]; })], f - 0.5, f - 0.2, PALE); }
  // Pilasters, moldings and the panels beside the arches.
  for (const u of [-8.35, -5.2, -1.72, 1.72, 5.2, 8.35]) { a.box(u - 0.28, u + 0.28, f, f + 0.14, Z, 6.1, SALMON); a.box(u - 0.4, u + 0.4, f - 0.8, f + 0.2, 3.45, 3.62, PALE); a.box(u - 0.09, u + 0.09, f + 0.14, f + 0.2, 4.7, 5.6, PALE); }
  for (const [c, r] of open) { for (const s of [1, -1]) upright(a, (s > 0 ? [[c + r * 1.12, 5.35], [c + r * 1.12, 4.55], [c + r * 0.55, 5.35]] : [[c - r * 1.12, 5.35], [c - r * 0.55, 5.35], [c - r * 1.12, 4.55]]).slice().reverse(), f, f + 0.06, PALE); a.box(c - 0.13, c + 0.13, f, f + 0.2, 3.6 + r, 3.95 + r, PALE); }
  a.box(-8.6, 8.6, f - 0.8, f, 6.1, 6.7, SALMON); for (const [z, d, w] of [[5.55, 0.16, 8.7], [6.6, 0.32, 8.9], [6.86, 0.12, 5.6]]) a.box(-w, w, f - 0.8, f + d, z, z + 0.17, PALE);
  a.box(-5.5, 5.5, f - 0.7, f, 6.7, 7.7, SALMON); a.box(-5.7, 5.7, f - 0.8, f + 0.2, 7.7, 7.88, PALE);
  // The gable: curves on both sides, a tall middle with a shield, and a small pediment.
  upright(a, mirrored([[5.3, 7.88], [4.3, 8.15], [3.6, 8.4], [3.1, 8.9], [2.7, 9.6], [2, 10.4], [1.95, 10.5]], 7.88), f - 0.55, f - 0.15, SALMON);
  for (const s of [1, -1]) { const c = [[5.3, 7.88], [4.3, 8.15], [3.6, 8.4], [3.1, 8.9], [2.7, 9.6], [2, 10.4]]; for (let i = 0; i + 1 < c.length; i++) { const [p, z] = c[i], [q, y] = c[i + 1], k = [[p, z], [q, y], [q + 0.2, y + 0.2], [p + 0.2, z + 0.2]].map(([u, h]) => [s * u, h]); upright(a, s > 0 ? k.reverse() : k, f - 0.65, f - 0.02, PALE); } tower(m, a.flat(s * 3.35, f - 0.1), 8, 0, [[8.02, 0.34, PALE], [8.5, 0.34, PALE]]); }
  a.box(-1.9, 1.9, f - 0.7, f, 7.88, 11, SALMON); for (const s of [1, -1]) { a.box(s * 1.65 - 0.25, s * 1.65 + 0.25, f, f + 0.12, 7.88, 11, SALMON); a.box(s * 1.65 - 0.32, s * 1.65 + 0.32, f - 0.7, f + 0.2, 10.4, 10.55, PALE); }
  shield(a, 9.3, f, 1.15, PALE, SALMON); a.box(-2.1, 2.1, f - 0.8, f + 0.26, 11, 11.18, PALE); upright(a, [[0, 11.18], [-2.1, 11.18], [0, 12.1], [2.1, 11.18]], f - 0.7, f + 0.2, PALE); upright(a, [[0, 11.3], [-1.4, 11.3], [0, 11.9], [1.4, 11.3]], f + 0.2, f + 0.24, SALMON); a.box(-0.22, 0.22, f - 0.5, f, 12, 12.7, PALE);
  for (const s of [1, -1]) for (const [u, z] of [[5.45, 7.88], [8.4, 6.77]]) tower(m, a.flat(s * u, f - 0.35), 8, 0, [[z, 0.26, PALE], [z + 0.3, 0.12, PALE], [z + 0.6, 0.28, PALE], [z + 1.1, 0.2, PALE], [z + 1.45, 0.04, PALE]]);
  for (const [p, q] of [[-8, -5.7], [-4.7, -2.2], [2.2, 4.7], [5.7, 8]]) rail(a, p, q, f - 0.5, f - 0.25, Z, PALE); for (let i = 0; i < 4; i++) a.box(-1.3, 1.3, f, f + 1.4 - i * 0.35, -1, 0.15 + i * 0.2, STONE);
  }
  m.save("n11212240102", "Old Sing Buri Provincial Hall", `The provincial court opened in 1910 and the hall in 1911, according to https://snbjc.coj.go.th/th/content/page/index/id/366797. Both stand on Overture Maps outlines, and which is which is our reading. The heights of about 11.5 and 12.7 m, the fronts, roofs and colors are estimated from "ศาลากลางและศาลจังหวัดสิงห์บุรี 01.JPG", "02.JPG" and "05.JPG" on Wikimedia Commons. The backs are guesses, and the coats of arms are plain shields.`, { source: "https://docs.overturemaps.org/attribution/" });
}

/** A plain temple hall `2 l` long and `2 w` wide, with columns around it and two tiers of roof. */
function hall(m, a, l, w, Z, eave, { nu, nv, wall, column, tile, rise = 5 }) {
  a.box(-l - 0.6, l + 0.6, -w - 0.6, w + 0.6, -1, Z, WHITE, SHADE); a.box(-l + 2.4, l - 2.4, -w + 2.2, w - 2.2, Z, eave + 2, wall);
  const pu = (i) => -l + 0.4 + ((2 * l - 0.8) * i) / (nu - 1), pv = (i) => -w + 0.4 + ((2 * w - 0.8) * i) / (nv - 1), col = (u, v) => a.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, Z, eave, column);
  for (let i = 0; i < nu; i++) { col(pu(i), pv(0)); col(pu(i), pv(nv - 1)); } for (let i = 1; i + 1 < nv; i++) { col(pu(0), pv(i)); col(pu(nu - 1), pv(i)); }
  for (let i = 1; i + 2 < nu; i++) { const u = (pu(i) + pu(i + 1)) / 2; a.box(u - 0.55, u + 0.55, -w + 2.12, w - 2.12, Z + 1, Z + 2.9, DARK); }
  a.box(-l + 2.32, l - 2.32, -0.9, 0.9, Z, Z + 2.9, DARK);
  a.skirt(-l - 0.8, l + 0.8, -w - 0.8, w + 0.8, eave, eave + 1.7, 2.7, tile, WHITE); a.box(-l + 2, l - 2, -w + 1.9, w - 1.9, eave + 1.6, eave + 2.2, wall); a.gable(-l + 1.2, l - 1.2, 0, w - 1.1, eave + 2.1, eave + 2.1 + rise, tile, wall);
}

// The city pillar shrine, a simple white cross with a plain tower. Please keep it plain.
{
  const m = model([14.89659, 100.39554]), a = axis(m, [0, 0], 0), b = axis(m, [0, 0], PI / 2), R = "#7a4238";
  a.box(-7, 7, -7, 7, -1, 1.2, WHITE, SHADE);
  for (const x of [a, b]) { x.box(-4.2, 4.2, -2.3, 2.3, 1.2, 5.6, WHITE); x.box(-4.26, 4.26, -0.9, 0.9, 1.2, 4.4, GOLD); x.skirt(-5.4, 5.4, -3.4, 3.4, 5.9, 6.8, 1, R, "#a13a2e"); x.gable(-4.6, 4.6, 0, 2.5, 6.8, 9.8, R, GOLD); steps(x, 7, 8.6, 1.4, 0, 1.2, STONE, 4); }
  a.box(-3.3, 3.3, -3.3, 3.3, 1.2, 6, WHITE); tower(m, [0, 0], 4, 0, [[7.6, 2.6 * Q, R], [9.6, 1.5 * Q, "#7d8496"], [10, 0.95 * Q, "#7d8496"], [12.6, 0.85 * Q, "#7d8496"], [13.4, 0.4 * Q, GOLD], [15, 0.05, GOLD]]);
  m.save("n7518778785", "Sing Buri City Pillar Shrine", `A simple shape, because this shrine was finished in 1982 (B.E. 2525), according to http://xn--12cm1foaqwt7ag5d0f.blogspot.com/2016/03/sing-buri-city-pillar-shrine.html. Its spot is from OpenStreetMap, which has no outline. Its size, the height of about 15 m, the tower and the colors are estimated from "Sing Buri city pillar shrine-ศาลหลักเมืองสิงห์บุรี - panoramio.jpg" on Wikimedia Commons. The carvings are left out.`);
}

// Wat Phrom Sakhon: the ordination hall of 1974, a simple shape. Please keep it plain.
{
  const m = model([14.88256, 100.406736]), a = axis(m, [0, 0], deg(27.1)); a.box(-21.6, 21.6, -9.4, 9.4, -1, 0.5, STONE);
  hall(m, a, 15.4, 5.4, 1.4, 6.6, { nu: 9, nv: 4, wall: WHITE, column: WHITE, tile: "#a2512f" });
  m.save("w201274199", "Wat Phrom Sakhon", `A simple shape of the ordination hall. It was built in 1974 (B.E. 2517), 12 m wide and 32 m long, according to https://th.wikipedia.org/wiki/วัดพรหมสาคร. The outline of its yard is from OpenStreetMap, and that this one belongs to the ordination hall is our reading of its size. No open picture was found, so the height of about 14 m, the roof and the colors are guesses.`, { hollow: true, replaces: ["w756425313"] });
}

// Wat Pho Kaeo Nopphakhun, a simple shape, because no page gives the year of this hall. Please keep it plain.
{
  const m = model([14.891858, 100.400616]), a = axis(m, [0, 0], deg(40.6));
  hall(m, a, 12.6, 4.8, 1.2, 5.8, { nu: 7, nv: 4, wall: WHITE, column: "#d9c9a0", tile: "#4f7a5a", rise: 4.4 });
  m.save("w756425314", "Wat Pho Kaeo Nopphakhun", "A simple shape, because no page gives the year of this hall. The outline is from OpenStreetMap. No open picture was found, so the height of about 12 m, the roof and the colors are guesses.");
}

// Wat Sawang Arom: the two-floor hall whose upper floor holds the shadow puppets, a simple shape. Please keep it plain.
{
  const m = model([14.871124, 100.406649]), a = axis(m, [0, 0], deg(1)), WOOD = "#b08a63";
  a.box(-19.4, 19.4, -9.4, 9.4, -1, 0.4, SHADE); a.box(-17.6, 17.6, -7.6, 7.6, 0.4, 3.4, WHITE); a.box(-18.8, 18.8, -8.8, 8.8, 3.4, 3.8, WHITE); a.box(-18.4, 18.4, -8.4, 8.4, 3.8, 7, WOOD);
  for (let i = 0; i < 9; i++) { const u = -16 + i * 4; a.box(u - 0.9, u + 0.9, -8.46, 8.46, 4.7, 6.2, DARK); a.box(u - 0.7, u + 0.7, -7.66, 7.66, 1.1, 2.7, DARK); for (const s of [1, -1]) a.box(u - 0.2, u + 0.2, s * 8.5 - 0.2, s * 8.5 + 0.2, 0.4, 3.4, WHITE); }
  a.skirt(-19.6, 19.6, -9.6, 9.6, 7.4, 9.2, 4, ROOFRED, WHITE); a.gable(-16, 16, 0, 5.8, 9.1, 13, ROOFRED, WHITE);
  m.save("n7505198639", "Wat Sawang Arom", "A simple shape of the hall whose upper floor has held the shadow puppets since 2002 (B.E. 2545), according to https://th.wikipedia.org/wiki/วัดสว่างอารมณ์_(อำเภอเมืองสิงห์บุรี). The outline is from Overture Maps, and that it is this hall is a guess. No open picture was found, so the height of about 13 m, the roof and the colors are guesses too.", { source: "https://docs.overturemaps.org/attribution/" });
}
