// Landmarks of Chumphon as light 3D models: the city pillar shrine, the National Museum and the former train station.
// All three are from after 1940, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/chumphon.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/chumphon/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", SHADE = "#d3d0c8", GOLD = "#cf9f2e", DARK = "#43342f";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/chumphon.mjs. ${notes}` }) + "\n");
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

/** A roof with four slopes and a trimmed edge, from its eave up to a short ridge or a point. `r` is half the length left at the top. */
const hip = (a, u0, u1, v0, v1, low, high, tile, trim, r = 0.05) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; a.box(u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, low - 0.3, low, trim); a.m.solid([a.flat(u0, v0), a.flat(u1, v0), a.flat(u1, v1), a.flat(u0, v1)], low, [a.flat(u - r, v - 0.05), a.flat(u + r, v - 0.05), a.flat(u + r, v + 0.05), a.flat(u - r, v + 0.05)], high, tile); };


// Chumphon City Pillar Shrine, from 1992. A simple shape, please keep it plain.
{
  const m = model([10.49343, 99.17972]), P = "#dcb999", R = "#8f3b33", t0 = deg(-25), c = [0, 0];
  tower(m, c, 4, t0, [[-2, 10, P], [1.2, 10, P]]); tower(m, c, 4, t0, [[1.2, 6.6, P], [1.7, 6.6, P]]);
  for (let i = 0; i < 4; i++) {
    const a = axis(m, c, t0 + (i * PI) / 2);
    steps(a, 7, 10.4, 2, 0, 1.2, SHADE, 5); a.box(7, 10.6, 2, 2.4, -2, 1.9, P); a.box(7, 10.6, -2.4, -2, -2, 1.9, P);
    a.box(3.4, 3.62, -0.85, 0.85, 1.7, 4.6, DARK);
    a.gable(0, 3.9, 0, 2.5, 7.1, 10, R, WHITE); a.gable(0, 3, 0, 2, 8.6, 11.2, R, WHITE);
  }
  const a = axis(m, c, t0); a.box(-3.4, 3.4, -3.4, 3.4, 1.7, 6.2, P); a.skirt(-4.7, 4.7, -4.7, 4.7, 6, 7.1, 1, R, WHITE); a.box(-3.6, 3.6, -3.6, 3.6, 6.9, 7.2, WHITE);
  a.box(-2, 2, -2, 2, 8, 11.5, WHITE); tower(m, c, 12, t0, [[11.5, 1.55, WHITE], [13.4, 1.4, WHITE], [15.2, 0.95, WHITE], [16, 0.35, GOLD], [17, 0.04, GOLD]]);
  m.save("n10934090706", "Chumphon City Pillar Shrine", "A simple shape, because the shrine is from 1992. The spot is from OpenStreetMap. The body with four doors, the red roofs, the white tower and the stairs are estimated from \"Lak Mueang Chumphon1.jpg\" on Wikimedia Commons, and so is the height of about 17 m, from the people in the photo. The gables and the tower are left without their decoration. The direction it faces follows the street in front of it.");
}

// Chumphon National Museum, from the 1990s: three blocks under broad, pale metal roofs. A simple shape, please keep it plain.
{
  const m = model([10.52358, 99.19349]), a = axis(m, [0, 0], deg(94)), W = "#e3dccd", T = "#cfcbbd", E = "#aca698", G = "#4c5356";
  // u runs north and v west.
  const block = (u0, u1, v0, v1, eave, top, r) => { a.box(u0 + 1.4, u1 - 1.4, v0 + 1.4, v1 - 1.4, -2, eave, W); for (const z of [1.1, 4.6]) if (z + 1.6 < eave) { a.box(u0 + 3, u1 - 3, v0 + 1.32, v0 + 1.4, z, z + 1.6, G); a.box(u0 + 3, u1 - 3, v1 - 1.4, v1 - 1.32, z, z + 1.6, G); } };
  const roof = (u0, u1, v0, v1, low, high) => { const w = (v1 - v0) / 2, v = (v0 + v1) / 2, long = u1 - u0 > v1 - v0; a.box(u0, u1, v0, v1, low - 0.35, low, E); m.solid([a.flat(u0, v0), a.flat(u1, v0), a.flat(u1, v1), a.flat(u0, v1)], low, long ? [a.flat(u0 + w, v - 0.1), a.flat(u1 - w, v - 0.1), a.flat(u1 - w, v + 0.1), a.flat(u0 + w, v + 0.1)] : [a.flat(u0 + 8, v0 + 8), a.flat(u1 - 8, v0 + 8), a.flat(u1 - 8, v1 - 8), a.flat(u0 + 8, v1 - 8)], high, T); };
  block(-4.6, 29.6, -17.4, 15.1, 7.6); roof(-4.6, 29.6, -17.4, 15.1, 7.6, 14);
  block(28, 45.8, -6.1, 10.9, 5.6); roof(28.4, 45.8, -6.1, 10.9, 5.6, 11.6);
  block(-46.4, -3, -8.8, 5.9, 5.6); roof(-46.4, -3.6, -8.8, 5.9, 5.6, 11);
  // The tall white posts along the east side.
  for (let i = 0; i < 8; i++) { const u = -3.4 + (i * 31.8) / 7; a.box(u - 0.35, u + 0.35, -17.2, -16.5, -2, 7.4, WHITE); }
  m.save("w1158901795", "Chumphon National Museum", "A simple shape, because the museum is from the 1990s. The outline is from OpenStreetMap, and the two floors are from https://www.chppao.go.th/travel/detail/126. The pale metal roofs, the tall posts, the colors and all heights are estimated from \"Nationalmuseum Chumphon.jpg\" on Wikimedia Commons. That photo doesn't say which side it shows, so the side of the posts is a guess.");
}

// The former Chumphon Train Station, rebuilt in 1948. A simple shape, please keep it plain.
{
  const m = model([10.5029735, 99.1759085]), a = axis(m, [0, 0], deg(45.2)), P = "#d9b3a4", C = "#e6dcc3", B = "#5e3a31", T = "#7c4338", G = "#6d7f80";
  // u runs northeast along the tracks. The front, toward the town, is on the side of -v.
  const w = 5.6, v0 = -5.6, v1 = 5.6;
  a.box(-26.2, 26.2, v0, v1, -2, 3.6, P); a.box(-26.2, 26.2, v0 - 0.05, v1 + 0.05, 3.6, 3.9, B); a.box(-26.2, 26.2, v0, v1, 3.9, 7, C);
  for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
    const u = -24 + i * 4.8, f = (p, q, z0, z1, color, d) => a.box(p, q, Math.min(side * w, side * (w + d)), Math.max(side * w, side * (w + d)), z0, z1, color);
    f(u - 1.2, u + 1.2, 4.6, 6.3, G, 0.08); f(u + 2.25, u + 2.55, 3.9, 7, B, 0.1); if (side > 0 || u < -7 || u > 9) f(u - 0.9, u + 0.9, 1.1, 2.7, G, 0.08);
  }
  // Two roofs with sloping ends, the southern one higher.
  const roof = (p, q, low, high, s0, s1) => { a.box(p, q, -6.9, 6.9, low - 0.25, low, B); m.solid([a.flat(p, -6.9), a.flat(q, -6.9), a.flat(q, 6.9), a.flat(p, 6.9)], low, [a.flat(p + s0, -0.1), a.flat(q - s1, -0.1), a.flat(q - s1, 0.1), a.flat(p + s0, 0.1)], high, T); };
  roof(-27.4, 10, 7, 10.8, 4, 0.1); roof(9.6, 27.4, 6.8, 10, 0.1, 4);
  // The cross gable at the front and the porch over the entrance.
  const g = axis(m, a.flat(-11.5, 0), a.turn - PI / 2); g.box(5, 6.6, -2.9, 2.9, -2, 7, P); g.gable(0, 7.3, 0, 3.7, 6.9, 10.4, T, P); g.box(6.6, 6.68, -1.2, 1.2, 4.6, 6.4, G);
  a.box(-6, 8, -13, -5.6, 3.5, 3.9, WHITE); for (const u of [-5.6, -1, 3.4, 7.6]) a.box(u - 0.2, u + 0.2, -12.8, -12.4, -2, 3.5, WHITE); a.box(-3.4, 5.4, -5.72, -5.6, 0.2, 3.2, DARK); a.box(-6, 8, -13, -5.6, -2, 0.15, SHADE);
  m.save("w955239741", "Former Chumphon Train Station", "A simple shape, because the station was rebuilt in 1948. The outline is from OpenStreetMap. The two floors, the two roofs, the cross gable, the porch, the colors and the height of about 11 m are estimated from \"Chumphon Station.JPG\" and \"Chumphon station old building.jpg\" on Wikimedia Commons. Of the brown timber only the main posts are drawn.");
}
