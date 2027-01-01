// Landmarks of Phatthalung as light 3D models: the pavilion of Phra Si Mum Mueang and the city pillar shrine.
// Both are from after 1940, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/phatthalung.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/phatthalung/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/phatthalung.mjs. ${notes}` }) + "\n");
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

/** Two crossing gabled roofs, each in two steps, over a skirt of roof on all four sides. `r` is half the width of the walls. */
const crossed = (m, c, turn, r, eave, tile, wall) => {
  const a = axis(m, c, turn), e = r + 1.3;
  a.skirt(-e, e, -e, e, eave, eave + 1.2, 1.5, tile, WHITE); a.box(1 - r, r - 1, 1 - r, r - 1, eave, eave + 1.25, tile);
  for (let i = 0; i < 4; i++) { const b = axis(m, c, turn + (i * PI) / 2); b.gable(0, r + 0.3, 0, r * 0.7, eave + 1.2, eave + 4.6, tile, wall); b.gable(0, r - 0.9, 0, r * 0.5, eave + 2.7, eave + 5.4, tile, wall); }
};

// The pavilion of Phra Si Mum Mueang, whose Buddha was given to the province in 1968. A simple shape without its statue, please keep it plain.
{
  const m = model([7.616715, 100.07407]), t = deg(-80), c = [0, 0], a = axis(m, c, t), R = "#b5532f", S = "#d9c9ab", P = "#e4dfd4";
  // u runs to the front, about south.
  a.box(-10.4, 10.4, -10.4, 10.4, -2, 3, WHITE, P); steps(a, 10.4, 15.2, 5.6, 0, 3, S, 9); for (const v of [-6.1, 5.6]) a.box(10.4, 15.4, v, v + 0.5, -1, 2.2, S);
  for (let i = 0; i < 4; i++) { const b = axis(m, c, t + (i * PI) / 2), gap = i === 0 ? 1.8 : 0; for (const [p, q] of gap ? [[-10.3, -gap], [gap, 10.3]] : [[-10.3, 10.3]]) b.box(10, 10.3, p, q, 3, 4, WHITE); }
  a.box(-5.4, 5.4, -5.4, 5.4, 3, 7.6, WHITE);
  for (let i = 0; i < 4; i++) { const b = axis(m, c, t + (i * PI) / 2); b.box(5.4, 5.48, -1.2, 1.2, 3, 6.4, DARK); for (const v of [-3.9, 2.7]) b.box(5.4, 5.48, v, v + 1.2, 4.2, 6.2, DARK); }
  crossed(m, c, t, 5.4, 7.5, R, WHITE);
  m.save("n12133912376", "Phra Si Mum Mueang", "A simple shape, because the pavilion is from after 1968. The spot is from OpenStreetMap and the size of the terrace from Overture. The walls, the red roofs, the terrace, the stairs and the height of about 13 m are estimated from the photo at https://www.phatthalungcity.go.th/travel_top/detail/3/data.html. The Buddha inside, the gilded gables and the ridge ends are left out. That it faces about south is worked out from the hills in the same photo.");
}

// Phatthalung City Pillar Shrine, begun in 2010 on its own hill. A simple shape, please keep it plain.
{
  const m = model([7.5997, 100.06047]), t = deg(-34), c = [0, 0], a = axis(m, c, t), G = "#d8d9da", R = "#a8482f", S = "#b5b0a6";
  // u runs to the front, southeast, where the stairs come up.
  a.box(-12, 13, -14.5, 14.5, -5, 1, WHITE, S); steps(a, 13, 20, 4.5, -3.5, 1, S, 9); for (const v of [-5.1, 4.5]) a.box(13, 20.2, v, v + 0.6, -5, -0.6, WHITE);
  a.box(-7, 7, -7, 7, 1, 2.6, WHITE, S); steps(a, 7, 9.6, 1.6, 1, 2.6, S, 6);
  a.box(-4.2, 4.2, -4.2, 4.2, 2.6, 7.4, WHITE);
  for (let i = 0; i < 4; i++) { const b = axis(m, c, t + (i * PI) / 2); b.box(4.2, 5.4, -1.9, 1.9, 2.6, 7.4, WHITE); b.box(5.4, 5.48, -0.9, 0.9, 2.6, 6.2, DARK); }
  crossed(m, c, t, 4.6, 7.3, G, WHITE);
  tower(m, c, 8, t, [[11.5, 2.3, GOLD], [13.4, 1.7, GOLD], [15.4, 0.9, GOLD], [17, 0.35, GOLD], [18.4, 0.04, GOLD]]);
  // Two open pavilions on the terrace.
  for (const v of [-11.2, 11.2]) { const p = axis(m, a.flat(8, v), t); for (const x of [-1.9, 1.6]) for (const y of [-1.9, 1.6]) p.box(x, x + 0.3, y, y + 0.3, 1, 4, WHITE); p.skirt(-2.8, 2.8, -2.8, 2.8, 4, 4.7, 1, R, WHITE); p.gable(-1.9, 1.9, 0, 1.8, 4.7, 7, R, WHITE); }
  m.save("n14377459566", "Phatthalung City Pillar Shrine", "A simple shape, because the shrine is from after 2010. The spot is from OpenStreetMap, and the size and direction of the terrace from Overture. The four porches, the gray roofs, the gilded spire, the two pavilions, the stairs and the height of about 18 m are estimated from the photos at https://smartdastaapp.dasta.or.th/place/1722. The decoration of the gables and the four faces on the spire are left out.");
}
