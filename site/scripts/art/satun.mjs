// Landmarks of Satun as light 3D models: Kuden Mansion, the central mosque, the ordination hall of Wat Chanathip Chaloem and the clock tower.
// The mosque is from the 1970s and the clock tower is a new copy, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/satun.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/satun/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/satun.mjs. ${notes}` }) + "\n");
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


// Kuden Mansion, about 120 years old and now the national museum: two floors, a porch in the middle and a gallery below.
{
  const m = model([6.61759, 100.06619]), a = axis(m, [0, 0], deg(-6.3)), f = axis(m, [0, 0], deg(-96.3)), W = "#f1f0ec", G = "#a9d3c1", T = "#6b655c", D = "#3f6f66", K = "#c7c4bc";
  // f looks out of the front, toward the south: its u runs outward and its v toward the east.
  a.box(-13.1, 12.9, -8.4, 11.4, -1, 0.9, SHADE); a.box(-12.7, 12.5, -5.4, 11, 0.9, 4.9, K); a.box(-12.8, 12.6, -8.1, 11.1, 4.9, 9, W); a.box(-13, 12.8, -8.3, 11.3, 4.8, 5.1, W); a.box(-13, 12.8, -8.3, 11.3, 8.7, 9, W);
  a.box(-13.9, 13.7, -9.2, 12.2, 9, 9.25, G); m.solid([a.flat(-13.9, -9.2), a.flat(13.7, -9.2), a.flat(13.7, 12.2), a.flat(-13.9, 12.2)], 9.25, [a.flat(-3.8, 1.3), a.flat(3.6, 1.3), a.flat(3.6, 1.7), a.flat(-3.8, 1.7)], 12.6, T);
  for (const u of [-12.4, -8, 7.8, 12.2]) a.box(u - 0.4, u + 0.4, -8.1, -7.3, 0.9, 4.8, W); for (const [u0, u1] of [[-12, -8.4], [-7.6, -3.6], [3.4, 7.4], [8.2, 11.8]]) a.box(u0, u1, -7.8, -7.65, 1, 1.9, D);
  // Shutters with a round top, in pairs above and doors below.
  const shut = (s, u, v, w, z0, z1) => arched(s, u, v, w, z0, z1 + 0.3, D, G);
  for (const v of [-11.3, -9.3, -6.5, -4.6, 4.4, 6.3, 9.1, 11.1]) { shut(f, 8.1, v, 0.6, 5.6, 7.9); shut(f, 5.4, v, 0.6, 1, 3.5); }
  const e = axis(m, [0, 0], deg(-6.3)), w = axis(m, [0, 0], deg(173.7)), n = axis(m, [0, 0], deg(83.7));
  for (const v of [-6, -2.4, 1.2, 4.8, 8.4]) { shut(e, 12.6, v, 0.6, 5.6, 7.9); shut(w, 12.8, -v, 0.6, 5.6, 7.9); if (v > -5) { shut(e, 12.5, v, 0.6, 1.8, 3.7); shut(w, 12.7, -v, 0.6, 1.8, 3.7); } }
  for (const v of [-10.5, -7, -3.5, 0, 3.5, 7, 10.5]) { shut(n, 11.1, v, 0.6, 5.6, 7.9); shut(n, 11, v, 0.6, 1.8, 3.7); }
  // The porch: an arch below, three windows above and a gable.
  const p0 = 7.5, p1 = 11.7, L = -3.7, R = 3.6, M = (L + R) / 2; f.box(p0, p1, L, R, 4.9, 9.9, W); f.box(p0, p1 + 0.15, L - 0.15, R + 0.15, 5, 5.3, W); f.box(p0, p1 + 0.15, L - 0.15, R + 0.15, 9.6, 9.9, W);
  for (const v of [L + 0.45, R - 0.45]) for (const u of [p1 - 0.45]) { f.box(u - 0.45, u + 0.45, v - 0.45, v + 0.45, 0, 4.9, W); f.box(u - 0.6, u + 0.6, v - 0.6, v + 0.6, -0.6, 1, W); }
  over(f, p1 - 0.7, p1 - 0.1, M, 2.75, 3, 1.3, 4.9, W); f.box(p0, p1 - 0.4, M - 2.4, M + 2.4, -0.5, 0.35, "#b0674f"); f.box(p0, p1 - 1.6, M - 2.4, M + 2.4, 0.35, 0.86, "#b0674f"); f.box(5.4, 5.65, M - 0.9, M + 0.9, 0.9, 3.8, D);
  f.gable(1, p1 + 0.7, M, 4.6, 9.9, 12.3, T, W); for (const v of [M - 2.1, M, M + 2.1]) shut(f, p1, v, 0.75, 5.7, 8.7); boards(f, p1 + 0.7, 4.6, 9.9, 12.3, G, 0); f.box(p1 + 0.7, p1 + 0.9, M - 0.3, M + 0.3, 10.7, 11.3, "#2f4a8a");
  m.save("w1022907133", "Kuden Mansion", "Built around the decade from 1897 (B.E. 2440s), according to https://wikicommunity.sac.or.th/community/1805. The outline is from OpenStreetMap. The height of about 13 m, the windows and the colors are estimated from \"Museum satun.jpg\" and \"Kuden Mansion.jpg\" on Wikimedia Commons.");
}

// The central mosque, built anew in the 1970s, a simple shape. Please keep it plain. A flat roof on arched posts, a dome over the south half and a tower at the north end.
{
  const m = model([6.61492, 100.06604]), a = axis(m, [0, 0], deg(-18.4)), W = "#efeeea", G = "#c9a24a", B = "#7a4a38", S = "#c3beb3";
  a.box(-11.8, 14, -22, 22.4, -1, 2, S); a.box(-15.6, -11.8, -15.4, 11, -1, 2, S); a.box(14, 18, -17, -2, -1, 2, S);
  a.box(-9.4, 11.4, -20, 8, 2, 9.6, W); a.box(-14.8, 17, -22.6, 22.8, 9.6, 11.2, W); a.box(-11, 13, -21, 21, 5.6, 6, W);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const v = -20.8 + i * 5.2, u = s < 0 ? -11.6 : 13.8; a.box(u - 0.35, u + 0.35, v - 0.45, v + 0.45, 2, 7.4, W); m.solid([a.flat(u - 0.35, v - 0.45), a.flat(u + 0.35, v - 0.45), a.flat(u + 0.35, v + 0.45), a.flat(u - 0.35, v + 0.45)], 7.4, [a.flat(u - 1.6, v - 2.2), a.flat(u + 1.6, v - 2.2), a.flat(u + 1.6, v + 2.2), a.flat(u - 1.6, v + 2.2)], 9.6, W); }
  for (const v of [-15.6, -10.4, -5.2, 0, 5.2]) { a.box(-9.7, -9.4, v - 0.9, v + 0.9, 2.4, 9, B); a.box(11.4, 11.7, v - 0.9, v + 0.9, 2.4, 9, B); }
  for (const u of [-4, 1, 6]) a.box(u - 0.9, u + 0.9, -20.3, -20, 2.4, 9, B);
  const d = a.flat(1, -8.5), t = a.flat(1, 15.5);
  tower(m, d, 16, a.turn, [[11.2, 4.4, DARK], [13, 5.2, G], [14.4, 5.3, G], [16, 4.7, G], [17.6, 3.3, G], [18.8, 1.4, G], [19.4, 0.2, G], [21, 0.05, G]]);
  tower(m, t, 8, a.turn, [[2, 1.95, W], [18.6, 1.95, W], [20, 3, W], [21.2, 3, W], [21.3, 1.7, DARK], [22.3, 2.1, G], [23.4, 2.1, G], [25, 1.5, G], [26.2, 0.5, G], [26.8, 0.12, W], [30.5, 0.05, W]]);
  for (let i = 0; i < 4; i++) { const x = axis(m, t, a.turn + (i * PI) / 2); x.box(1.75, 1.95, -0.45, 0.45, 6, 17.4, B); }
  m.save("w1024449237", "Mambang Mosque", "A simple shape, because the mosque was built anew in the 1970s. The outline is from OpenStreetMap. The height of about 30 m to the top of its tower, the places of the dome and the tower, and the colors are estimated from \"Satun Central Mosque or Mambang Mosque (Satun) (1) Wikimapia.jpg\" and \"(2)\" on Wikimedia Commons.");
}

// The ordination hall of Wat Chanathip Chaloem, begun in 1930: brick below, wood above, and a balcony in front with stairs at both ends. It looks east.
{
  const m = model([6.611284, 100.064283]), a = axis(m, [0, 0], deg(-11.3)), Y = "#ecc96a", P = "#efd894", R = "#7d2a25", G = "#5d6b3c", T = "#b5532f", B = -10.7, F = 7.1, W = 5.15, Q = 4.3;
  a.box(B - 0.3, F + 0.3, -W - 0.3, W + 0.3, -1, 0.4, SHADE); a.box(B, F, -W, W, 0.4, Q, P); a.box(B - 0.15, F + 0.15, -W - 0.15, W + 0.15, Q - 0.15, Q + 0.2, R); a.box(B, F, -W, W, Q + 0.2, 8, Y); a.box(B - 0.1, F + 0.1, -W - 0.1, W + 0.1, 7.7, 8, R);
  // Five windows on each long side, with an opening below each.
  for (const s of [1, -1]) { const x = axis(m, [0, 0], deg(-11.3 + s * 90)); for (let i = 0; i < 5; i++) { const v = s * -(B + 1.9 + i * 3.5); x.box(W, W + 0.12, v - 0.8, v + 0.8, 5.1, 7.3, R); x.box(W, W + 0.2, v - 0.62, v + 0.62, 5.25, 7.15, G); x.box(W, W + 0.28, v - 0.46, v + 0.46, 5.4, 7, Y); x.box(W, W + 0.12, v - 0.7, v + 0.7, 1.4, 3.3, DARK); } }
  // The front: two doors and two windows on either side of them, a balcony on posts, and stairs at its left and right.
  for (const v of [-1.1, 1.1]) { a.box(F, F + 0.12, v - 0.85, v + 0.85, 4.5, 7.4, R); a.box(F, F + 0.22, v - 0.65, v + 0.65, 4.5, 7.2, G); }
  for (const v of [-4.35, -2.85, 2.85, 4.35]) { a.box(F, F + 0.12, v - 0.6, v + 0.6, 5.1, 7.3, R); a.box(F, F + 0.22, v - 0.44, v + 0.44, 5.25, 7.15, Y); }
  a.box(F, F + 2.4, -W, W, Q - 0.1, Q + 0.2, R); for (const v of [-4.9, -1.7, 1.7, 4.9]) { a.box(F + 2, F + 2.3, v - 0.17, v + 0.17, -0.5, Q, P); a.box(F + 2, F + 2.3, v - 0.12, v + 0.12, Q, 7.8, Y); }
  a.box(F + 2.1, F + 2.25, -3.3, 3.3, 5.1, 5.25, R); for (let v = -3.2; v <= 3.21; v += 0.8) a.box(F + 2.12, F + 2.22, v - 0.06, v + 0.06, Q + 0.2, 5.1, G); for (const s of [1, -1]) a.box(F, F + 2.3, s > 0 ? W - 0.15 : -W, s > 0 ? W : -W + 0.15, Q + 0.2, 5.2, Y);
  for (const s of [1, -1]) { const x = axis(m, a.flat(0, s * 4.15), a.turn); steps(x, F + 2.4, F + 5.4, 0.8, 0, Q + 0.2, SHADE, 14); }
  // A roof with a steep upper part and a flatter skirt around it.
  a.box(B - 1, F + 2.9, -W - 1, W + 1, 7.85, 8.05, R); a.skirt(B - 1, F + 2.9, -W - 1, W + 1, 8.05, 9.2, 1.9, T, G); a.gable(B + 0.6, F + 1.3, 0, 4.4, 9.1, 12.4, T, Y); for (const u of [B + 0.6, F + 1.3]) boards(a, u, 4.4, 9.1, 12.4, G, 0.9);
  m.save("n3098316345", "Wat Chanathip Chaloem", "The ordination hall, begun in 1930 (B.E. 2473). Its size, two floors, colors, doors, windows and balcony are from https://clib.psu.ac.th/southerninfo/content/1/d71d2e2c. No openly licensed photo was found, so the height of about 13 m and the roof are estimated, and the painted gables are left out. Its spot is the outline from Overture Maps that fits that size and looks east.");
}

// The clock tower, a new copy of the one from 1957. A simple shape, please keep it plain.
{
  const m = model([6.61517, 100.06558]), t = deg(10), W = "#efeeea", at = (r, z0, z1, c) => { const s = axis(m, [0, 0], t); s.box(-r, r, -r, r, z0, z1, c); };
  at(2.6, -1, 0.5, SHADE); at(1.8, 0.5, 4, W); at(2.1, 4, 4.3, W); at(1.4, 4.3, 9.6, W); at(1.7, 9.6, 9.9, W); tower(m, [0, 0], 4, t, [[9.9, 2.1, W], [11.6, 0.1, W]]);
  for (let i = 0; i < 4; i++) { const s = axis(m, [0, 0], t + (i * PI) / 2); s.box(1.8, 1.9, -0.6, 0.6, 0.5, 3, WOOD); s.prism(Array.from({ length: 12 }, (_, k) => [0.85 * cos((k * PI) / 6), 8.2 + 0.85 * sin((k * PI) / 6)]), 1.4, 1.5, DARK); s.prism(Array.from({ length: 12 }, (_, k) => [0.72 * cos((k * PI) / 6), 8.2 + 0.72 * sin((k * PI) / 6)]), 1.45, 1.56, "#fbfaf5"); }
  m.save("n9357239042", "Satun Clock Tower", "A simple shape, because the tower is a new copy of one from 1957. That it is white, with a door on each of its four sides, is from https://wikicommunity.sac.or.th/community/1805. No openly licensed photo was found, so its height of about 12 m and its form are estimated.");
}
