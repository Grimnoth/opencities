// Landmarks of Sa Kaeo as light 3D models: the city pillar shrine, the ordination hall of Wat Sa Kaeo and the railway station.
// Outlines are from OpenStreetMap and Overture. All three are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/sa-kaeo.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/sa-kaeo/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/sa-kaeo.mjs. ${notes}` }) + "\n");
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

// The city pillar shrine: a tall prang with four porches, and four small ones on the same terrace. Please keep it plain.
{
  const m = model([13.80242, 102.11761]), W = "#efede6", a = axis(m, [0, 0], -PI / 2), sides = [0, 1, 2, 3].map((i) => axis(m, [0, 0], -PI / 2 + (i * PI) / 2));
  a.box(-13, 13, -13, 13, -1, 1, STONE); a.box(-10.5, 10.5, -10.5, 10.5, 1, 1.9, SHADE); a.box(-5.4, 5.4, -5.4, 5.4, 1.9, 2.6, W);
  // Low walls around the terrace, open at the four stairs.
  for (const s of sides) { for (const v of [1, -1]) s.box(12.7, 12.95, Math.min(v * 2.4, v * 12.95), Math.max(v * 2.4, v * 12.95), 1, 1.9, W); steps(s, 13, 15.4, 2.2, 0, 1, STONE, 4); steps(s, 10.5, 11.7, 1.8, 1, 1.9, SHADE, 3); }
  const prang = (x, k, z, top) => { const h = top - z, at = (f) => z + h * f; for (const [w, f0, f1, w1] of [[1, 0, 0.05, 1], [0.86, 0.05, 0.3, 0.86], [1, 0.3, 0.34, 1], [0.8, 0.34, 0.42, 0.78], [0.84, 0.42, 0.44, 0.84], [0.72, 0.44, 0.53, 0.7], [0.76, 0.53, 0.55, 0.76], [0.62, 0.55, 0.64, 0.59], [0.65, 0.64, 0.66, 0.65], [0.5, 0.66, 0.75, 0.44], [0.4, 0.75, 0.83, 0.22]]) notched(x, k * w, at(f0), at(f1), W, k * w1); };
  prang(a, 3.3, 2.6, 19.1); tower(m, [0, 0], 6, 0, [[16.2, 0.55, W], [17.2, 0.3, GOLD], [19.1, 0.03, GOLD]]);
  for (const s of sides) { s.box(2.7, 4.5, -1.5, 1.5, 2.6, 6.4, W); s.box(4.46, 4.56, -0.75, 0.75, 2.6, 5.2, DARK); s.gable(2.2, 4.8, 0, 2, 6.4, 9.6, W, W); steps(s, 5.4, 6.8, 1.4, 1.9, 2.6, SHADE, 3); }
  for (const [u, v] of [[8, 8], [8, -8], [-8, 8], [-8, -8]]) { const x = axis(m, a.flat(u, v), -PI / 2); prang(x, 1.3, 1.9, 9); tower(m, a.flat(u, v), 6, 0, [[7.7, 0.22, GOLD], [9, 0.02, GOLD]]); }
  m.save("n6884909393", "Sa Kaeo City Pillar Shrine", "A simple shape, because the shrine was built from 1995 (B.E. 2538), according to https://culturalenvi.onep.go.th/site/detail/6375. The same page says that the large prang has a base of 6.60 m and is 19.10 m high. The spot is from OpenStreetMap. The small towers, the terrace, the direction and the colors are estimated from the pictures on that page. All figures and animals are left out.");
}

// The ordination hall of Wat Sa Kaeo, a simple shape. Please keep it plain.
{
  const m = model([13.81855, 102.06742]), a = axis(m, [-4, -0.25], deg(-28.4)), T = "#8e4436", R = "#a8402f";
  a.box(-13, 13, -5.6, 5.6, -1, 0.9, WHITE, STONE); a.box(-9.3, 8.2, -4, 4, 0.9, 5.4, WHITE);
  for (let i = 0; i < 5; i++) { const u = -7.2 + i * 3.3; a.box(u - 0.6, u + 0.6, -4.06, 4.06, 2, 4.2, DARK); }
  for (const v of [2.2, -2.2]) { a.box(8.16, 8.27, v - 0.7, v + 0.7, 0.9, 3.7, RED); steps(a, 13, 15, 1, 0, 0.9, STONE, 4); }
  for (const s of [1, -1]) for (const v of [-4, -1.5, 1.5, 4]) a.box(s * 12 - 0.28, s * 12 + 0.28, v - 0.28, v + 0.28, 0.9, 5.2, WHITE);
  // Three steps of roof toward each end, with an upper and a lower slope.
  for (const [u, d] of [[8.4, 0], [11.2, 0.5], [13.7, 1]]) {
    for (const s of [1, -1]) a.prism(s > 0 ? [[3, 6 - d], [6, 4.6 - d * 0.3], [6, 4.85 - d * 0.3], [3, 6.35 - d]] : [[-3, 6.35 - d], [-6, 4.85 - d * 0.3], [-6, 4.6 - d * 0.3], [-3, 6 - d]], -u, u, T, R);
    a.gable(-u, u, 0, 3.9, 6.1 - d, 11.8 - d, T, R);
  }
  m.save("n6799801357", "Wat Sa Kaeo", "A simple shape of the ordination hall. The temple's boundary was granted in 1972 (B.E. 2515), according to https://www.dhammathai.org/watthai/dbview.php?No=193, and we found no year for the building. Its look is estimated from the city's page, http://www.sakaeocity.go.th/UserFiles/File/travel%2008-06-63/003.pdf, without its ornament. No map says which building is the hall: this outline from Overture Maps is a guess, and so are its direction and its height of about 12 m.", { source: "https://docs.overturemaps.org/attribution/" });
}

// The railway station, a simple shape. Please keep it plain.
{
  const m = model([13.82717, 102.07511]), a = axis(m, [-0.45, -0.45], deg(137.1)), WOOD = "#5b382f", Y = "#dfc98f";
  a.box(-8.6, 8.6, -3.5, 3.5, -0.5, 0.35, STONE); a.box(-7.8, 1.6, -2.5, 2.5, 0.35, 3.4, Y); a.box(-7.85, 1.65, -2.55, 2.55, 0.35, 0.75, WOOD);
  for (const u of [-6, -3.6, -1.2]) a.box(u - 0.5, u + 0.5, -2.56, 2.56, 1.5, 2.7, DARK);
  for (const u of [3.4, 5.6, 7.8]) for (const v of [2.5, -2.5]) a.box(u - 0.11, u + 0.11, v - 0.11, v + 0.11, 0.35, 3.4, WOOD);
  for (const [u0, u1, v0, v1] of [[7.75, 7.85, -2.4, 2.4], [3.4, 7.8, -2.55, -2.45]]) a.box(u0, u1, v0, v1, 0.35, 1.2, Y);
  a.box(-8.7, 8.7, -3.6, 3.6, 3.15, 3.3, WOOD); m.solid([a.flat(-9, -3.9), a.flat(9, -3.9), a.flat(9, 3.9), a.flat(-9, 3.9)], 3.3, [a.flat(-7.6, -2.5), a.flat(7.6, -2.5), a.flat(7.6, 2.5), a.flat(-7.6, 2.5)], 4.2, "#83524a");
  a.gable(-7.6, 7.6, 0, 2.5, 4.2, 6, "#83524a", WOOD);
  m.save("w954347020", "Sa Kaeo Railway Station", 'A simple shape, because we found no year for the building. The railway here opened in 1926. The outline is from OpenStreetMap. The height of about 6 m, the open waiting hall and the colors are estimated from "Sa kaeo Station.JPG" on Wikimedia Commons. That the waiting hall is at the northwest end is a guess.', { open: true });
}
