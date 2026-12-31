// Landmarks of Saraburi as light 3D models: the two-spired hall and the hilltop shrine of Wat Phra Phutthachai, the city pillar shrine, the railway station and the ordination hall of Wat Khao Khuba.
// Only the two of Wat Phra Phutthachai have a source for a date before 1940. The rest are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/saraburi.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/saraburi/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", SHADE = "#d3d0c8", GOLD = "#c9a23c", DARK = "#43342f";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/saraburi.mjs. ${notes}` }) + "\n");
      console.log(name, corners.length, "corners", Math.max(...corners.map((c) => c[1])) / 10, "m");
    },
  };
}
const ringOf = ([x, y], r, n, turn) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [x + r * cos(a), y + r * sin(a)]; });
/** A tower with equal sides, from [height, radius, color] rings. Each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ringOf(c, rings[i][1], n, turn), rings[i][0], ringOf(c, rings[i + 1][1], n, turn), rings[i + 1][0], rings[i][2], rings[i + 1][2] ?? rings[i][2]); };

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
/** A flat shape on a wall that faces along `u`. */
const panel = (a, u, shape, color) => a.m.face(shape.map((p) => a.at(u, ...p)), color);
/** A plain rectangle on a wall that faces along `u`. */
const pane = (a, u, v, w, low, high, color) => panel(a, u, [[v - w, low], [v + w, low], [v + w, high], [v - w, high]], color);

// Wat Phra Phutthachai: the hall with two spires on a terrace under the cliff, given to the reign of Rama V (1868 to 1910) by https://th.wikipedia.org/wiki/%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9E%E0%B8%B8%E0%B8%97%E0%B8%98%E0%B8%89%E0%B8%B2%E0%B8%A2.
{
  const m = model([14.45989, 100.949026]), a = axis(m, [0, 0], 0), T = 3.4, R = "#a8322b", W = "#e9e6df", S = "#b9b3a6", G = "#c79a35";
  // The terrace with its low wall, and the cliff that leans over it.
  a.box(-19, 20, -7.4, 6, -9, T, S, "#a39c90"); a.box(-19, 20, -7.4, -7.1, T, T + 0.9, W); for (const [u0, u1] of [[-19, -18.7], [19.7, 20]]) a.box(u0, u1, -7.1, 1, T, T + 0.9, W);
  const rock = [[-2, 0, 15, 23, 9.5], [T + 2, 0, 14.5, 23.5, 9.6], [T + 8, 1, 13, 23, 10.4], [T + 13, 2, 11.6, 21, 9.8], [T + 17, 3, 12.6, 16.5, 7.6], [T + 19.5, 4, 14, 9, 4]].map(([z, x, y, rx, ry], k) => [z, Array.from({ length: 14 }, (_, i) => { const t = (i * 2 * PI) / 14, j = 1 + 0.07 * sin(i * 2.4 + k * 1.7); return [x + rx * j * cos(t), y + ry * j * sin(t)]; })]);
  for (let i = 0; i + 1 < rock.length; i++) m.solid(rock[i][1], rock[i][0], rock[i + 1][1], rock[i + 1][0], i % 2 ? "#776a5b" : "#7f7263", "#837868");
  // The low hall between the two spired ones.
  a.box(-9, 9, -2.8, 2.8, T, T + 0.9, W); a.box(-9, 9, -2.4, 2.4, T, T + 4.6, W); a.box(-9, 9, -2.9, 2.9, T + 4.2, T + 4.6, R); a.gable(-9, 9, 0, 3, T + 4.6, T + 7.1, G, W);
  const s = axis(m, [0, 0], -PI / 2), n = axis(m, [0, 0], PI / 2); for (let i = 0; i < 5; i++) pane(s, 2.52, -5.4 + 2.7 * i, 0.4, T + 1.7, T + 3.1, R); pane(n, 2.52, 0, 1.6, T + 0.1, T + 3, DARK);
  for (const x of [-11.5, 11.5]) {
    const c = [x, 0]; for (let i = 0; i < 4; i++) {
      const b = axis(m, c, (i * PI) / 2), r = (u, w) => [b.flat(-u, -w), b.flat(u, -w), b.flat(u, w), b.flat(-u, w)];
      if (i < 2) { m.solid(r(4.1, 2.5), T, r(3.8, 2.3), T + 1.2, W); m.solid(r(3.4, 2), T + 1.2, r(3, 1.8), T + 6.2, W); b.box(-3.5, 3.5, -2.2, 2.2, T + 6, T + 6.4, R); b.gable(-3.7, 3.7, 0, 2.5, T + 6.4, T + 8.9, G, R); b.box(-3, 3, -1.9, 1.9, T + 7.2, T + 7.4, R); b.gable(-2.8, 2.8, 0, 2, T + 7.4, T + 9.7, G, R); }
      if (x > 0 ? i !== 2 : i !== 0) pane(b, 3.36, 0, 0.45, T + 1.4, T + 3.3, R);
    }
    m.solid(ringOf(c, 3.3, 4, 0), T + 1.2, ringOf(c, 3, 4, 0), T + 7, W);
    tower(m, c, 4, 0, [[T + 8.4, 1.9, G], [T + 9.6, 1.6, G], [T + 9.6, 1.3, G], [T + 10.4, 1.1, G], [T + 10.4, 0.85, G], [T + 11.2, 0.7, G], [T + 11.2, 0.45, G], [T + 12.4, 0.22, G], [T + 14.6, 0.04, G]]);
  }
  m.save("n4625489767", "Wat Phra Phutthachai", "The hall is given to the reign of Rama V by https://th.wikipedia.org/wiki/%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9E%E0%B8%B8%E0%B8%97%E0%B8%98%E0%B8%89%E0%B8%B2%E0%B8%A2. The spot is from where photographers put it on Wikimedia Commons. That it looks south, the terrace, the cliff, the colors and the sizes are estimated from open photos listed in SOURCES.md, with the spires about 15 m above the terrace, and fitted to the map's ground, which is smoother than the real cliff. The statues, the carving and the finials are left out.");
}

// The shrine over the Buddha's footprint on top of the hill, an old one from the time of Ayutthaya (before 1767) by the same page.
{
  const m = model([14.46121, 100.94951]), S = "#a19c90", D = "#8b867b", q = Math.SQRT2;
  tower(m, [0, 0], 4, 0, [[-1.5, 3.9 * q, D], [0.6, 3.9 * q, D], [0.6, 3.6 * q, S], [1.4, 3.3 * q, S], [1.4, 3 * q, S], [4.6, 2.9 * q, S], [4.6, 3.3 * q, D], [5, 3.3 * q, D], [5, 2.6 * q, S], [5.8, 2.5 * q, S], [5.8, 2.8 * q, D], [6.1, 2.8 * q, D], [6.1, 2 * q, S], [6.9, 1.9 * q, S], [6.9, 2.1 * q, D], [7.2, 2.1 * q, D], [7.2, 1.3 * q, S], [9, 0.9 * q, S], [9, 0.6 * q, S], [10.2, 0.45 * q, S], [13.4, 0.05, S]]);
  for (let i = 0; i < 4; i++) { const b = axis(m, [0, 0], (i * PI) / 2); b.box(2.6, 3.7, -1.4, 1.4, 0, 4, S); b.gable(2.2, 3.8, 0, 1.7, 4, 6.2, D, S); pane(b, 3.85, 0, 0.75, 0.7, 3.2, i ? D : DARK); }
  m.save("n14104500656", "Wat Phra Phutthachai", "The shrine over the footprint on the hilltop, an old one from the time of Ayutthaya by https://th.wikipedia.org/wiki/%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9E%E0%B8%B8%E0%B8%97%E0%B8%98%E0%B8%89%E0%B8%B2%E0%B8%A2. The spot is from where the photographer put https://commons.wikimedia.org/wiki/File:Phraputthabard_Wat_pharaputthachay_-_panoramio.jpg. The steps of the roof, the spire, the gray color and the height of about 13 m are estimated from that photo, against the canopy in front. The small spires at its corners and the carving are left out.");
}

// Saraburi City Pillar Shrine, rebuilt in 1976 and opened in 1977. A simple shape, please keep it plain.
{
  const m = model([14.528874, 100.909022]), t = deg(-9.7), a = axis(m, [0, 0], t), B = "#a9532f", D = "#8f4427", F = "#8d8f90", q = Math.SQRT2, o = 1.1;
  a.box(-13, 13, -12.4, 12.4, -1, 0.35, "#a7a8a6"); a.box(-6, 6, -6.4, 6.4, 0, o, F); steps(a, 6, 7.4, 2, 0.35, o, F, 3);
  a.box(-2.7, 2.7, -2.7, 2.7, o, 5.6, B);
  for (let i = 0; i < 4; i++) { const b = axis(m, [0, 0], t + (i * PI) / 2), r = i % 2 ? 4.8 : 4; b.box(2, r, -1.7, 1.7, o, 5, B); b.box(2, r + 0.1, -1.85, 1.85, 4.6, 5, D); b.gable(0, r + 0.2, 0, 2.1, 5, 7.6, D, B); if (i !== 2) pane(b, r + 0.12, 0, 0.85, o, 4, DARK); }
  tower(m, [0, 0], 4, t, [[5.6, 2.3 * q, B], [8, 1.9 * q, B], [8, 1.6 * q, D], [8.6, 1.5 * q, D], [8.6, 1.2 * q, B], [9.6, 1.05 * q, B], [9.6, 0.85 * q, B], [12.4, 0.6 * q, B], [13, 0.25 * q, B], [13.9, 0.04, GOLD]]);
  m.save("n5589680721", "Saraburi City Pillar Shrine", "A simple shape, because the shrine was rebuilt in 1976 and opened in 1977, by http://xn--12cm1foaqwt7ag5d0f.blogspot.com/2016/04/saraburi-city-pillar-shrine.html. The spot is from OpenStreetMap and the terrace from Overture Maps. The shrine's size, the four gables, the tower, the brick red and the height of about 14 m are estimated from the open photo https://commons.wikimedia.org/wiki/File:Lak_Mueang_Saraburi.jpg. The carving, the gilding and the writing are left out.");
}

// Saraburi railway station. No source says how old it is, so please keep it plain.
{
  const m = model([14.527641, 100.917289]), t = deg(5.6), a = axis(m, [0, 0], t), Y = "#e3bd35", R = "#a83a33", C = "#a9a9a4", K = "#3a3f42", L = 17.9;
  a.box(-L, L, -2.8, 2.8, -1, 1.3, R); a.box(-L, L, -2.8, 2.8, 1.3, 4.2, Y, C); a.box(-L - 0.2, L + 0.2, -3, 3, 4.2, 4.5, "#b8574b", C);
  // The roof over the platform, which rises toward the tracks on yellow beams.
  const roof = [[-8.2, 5.2], [-8.2, 5.45], [-2.4, 4.4], [-2.4, 4.15]].reverse(); a.prism(roof, -L - 0.4, L + 0.4, C, C); a.box(-L - 0.4, L + 0.4, -8.4, -8.2, 5.1, 5.6, "#b8574b");
  const s = axis(m, [0, 0], t - PI / 2); for (let i = 0; i < 8; i++) { const u = -L + 0.6 + i * ((2 * L - 1.2) / 7); a.prism([[-7.9, 4.95], [-2.7, 3.2], [-2.7, 4.2], [-7.9, 5.25]], u - 0.2, u + 0.2, Y); if (i < 7) pane(s, 2.92, u + (L - 0.6) / 7, 1.4, i % 3 ? 1.3 : 0.1, 3, K); }
  // The white front on the street side, with a flat roof over the way in.
  const n = axis(m, [0, 0], t + PI / 2); n.box(2.8, 2.95, -L, L, -1, 4.2, WHITE); n.box(2.8, 9, -6, 6, 3.3, 4.1, WHITE); for (const v of [-5.4, -1.8, 1.8, 5.4]) n.box(8.1, 8.5, v - 0.2, v + 0.2, -0.5, 3.3, WHITE); pane(n, 3.08, 0, 4.6, 0, 3, K); for (const v of [-15, -11.5, -8, 8, 11.5, 15]) pane(n, 3.08, v, 0.9, 1.5, 2.9, K);
  m.save("w906232407", "Saraburi Railway Station", "A simple shape, because no source says how old the station is. The outline is from OpenStreetMap. The yellow and red walls, the roof that rises toward the tracks, the white front, the colors and the height of about 5 m are estimated from the open photos in https://commons.wikimedia.org/wiki/Category:Saraburi_Railway_Station. The signs and the pictures are left out.");
}

// The ordination hall of Wat Khao Khuba. No source says how old it is, so please keep it plain.
{
  const m = model([14.528016, 100.92735]), t = deg(180 - 6.2), a = axis(m, [0, 0], t), R = "#a5472f", D = "#8c3b28", K = "#7c2f2a", o = 1.3;
  a.box(-11.2, 11.2, -5.1, 5.1, -1, 0.7, SHADE); a.box(-10.4, 10.4, -4.3, 4.3, 0.7, o, WHITE); a.box(-8.4, 7, -3.3, 3.3, o, 6.4, WHITE);
  for (const [r, u] of [[a, 9.6], [axis(m, [0, 0], t + PI), 9.6]]) for (const v of [-3.4, -1.2, 1.2, 3.4]) r.box(u - 0.4, u, v - 0.2, v + 0.2, o, 6, WHITE);
  // Roofs in two steps, each with a lower slope on both sides.
  for (const [u0, u1, z] of [[-10.2, 10.2, 0], [-6.4, 6.4, 1.1]]) { a.prism([[-4.9, 5.4 + z], [4.9, 5.4 + z], [3, 7.2 + z], [-3, 7.2 + z]], u0, u1, D, WHITE); a.prism([[-3.4, 7.3 + z], [3.4, 7.3 + z], [0, 11.6 + z]], u0, u1, R, WHITE); a.box(u0, u1, -0.15, 0.15, 11.4 + z, 11.8 + z, WHITE); }
  for (const s of [-1, 1]) { const b = axis(m, [0, 0], t + (s * PI) / 2); for (let i = 0; i < 5; i++) pane(b, 3.42, -5.6 + 2.8 * i, 0.5, o + 0.9, o + 3.5, K); }
  for (const v of [-1.7, 1.7]) pane(a, 7.12, v, 0.65, o, o + 3.3, K); steps(a, 11.2, 13, 1.6, 0, 0.7, SHADE, 3);
  m.save("w1536434901", "Wat Khao Khuba", "A simple shape, because no source says how old the hall is. Its size and spot are from Overture Maps. The walls, the roofs and the height of about 13 m are estimated from the open photo https://commons.wikimedia.org/wiki/File:%E0%B8%AD%E0%B8%B8%E0%B9%82%E0%B8%9A%E0%B8%AA%E0%B8%96%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B9%80%E0%B8%82%E0%B8%B2%E0%B8%84%E0%B8%B9%E0%B8%9A%E0%B8%B2.jpg. That this is the ordination hall, and that it looks west to the open yard, are guesses. The carving and the finials are left out.");
}
