// Landmarks of Bueng Kan as light 3D models: two temples, a shrine and the market, all as simple shapes, because no date was found for any of them. The bridge is in places/th/bueng-kan/bridges.
// Outlines are from Overture and places from OpenStreetMap. Most heights are estimates, and each file says which.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/bueng-kan.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/bueng-kan/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/bueng-kan.mjs. ${notes}` }) + "\n");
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

// Wat Photharam: a simple shape of the hall at the temple's spot on OpenStreetMap. No open photo shows it, so its roofs and height are typical ones. Please keep it plain.
{
  const m = model([18.338603, 103.69257]), a = axis(m, [0, 0], deg(-4.8)), Z = 1.2;
  a.box(-12.8, 12.8, -6.3, 6.3, -2, Z, SHADE); for (const s of [1, -1]) steps(a, s * 12.7, s * 15, 3, 0, Z, SHADE, 4); a.box(-10.4, 10.4, -4.8, 4.8, Z, 7, CREAM);
  for (const u of [-12, 12]) for (const v of [-4.6, 4.6]) a.box(u - 0.35, u + 0.35, v - 0.35, v + 0.35, Z, 7, WHITE);
  for (const [l, w, e, r] of [[13.2, 6.6, 5.8, 12], [9, 5.2, 7.9, 13.6]]) a.gable(-l, l, 0, w, e, r, TILE, CREAM);
  m.save("n912503746", "Wat Photharam", `A simple shape, because no date was found for the hall and its design may still be protected. The outline is from Overture. That it is the temple's main hall is our best reading: OpenStreetMap's spot for the temple is on it. No open photo was found, so the roofs, the height of about 14 m and the colors are typical ones for the region. The Buddha image is not drawn.`);
}

// Wat Bupphapharat Samoson: a simple shape of the hall, with its two steep roofs toward the river. The ornaments on its gables are left out.
{
  const m = model([18.367573, 103.654701]), a = axis(m, [0, 0], deg(63.9)), Z = 1.5;
  a.box(-8.4, 8.4, -6.3, 6.3, -2, Z, SHADE); steps(a, 8.3, 11, 2.5, 0, Z, SHADE, 5); a.box(-7, 6.4, -4.4, 4.4, Z, 9.5, CREAM);
  for (const v of [-4, 4]) a.box(7.3, 8, v - 0.35, v + 0.35, Z, 9.5, WHITE);
  for (const [l, w, e, r] of [[8.7, 5.9, 8, 17.3], [5.6, 5, 10.5, 19.4]]) a.gable(-l, l, 0, w, e, r, "#a9522f", "#7d2a26");
  m.save("n11415718110", "Wat Bupphapharat Samoson", `A simple shape, because no date was found for the hall and its design may still be protected: the doors, windows and roof decorations are left out. The outline is from Overture. The two roofs, the height of about 19 m and the colors are estimated from "Wisit, Mueang Bueng Kan District, Bueng Kan 38000, Thailand - panoramio (7).jpg" on Wikimedia Commons, with the spot where it was taken. The photo shows only the upper part, so the walls are a guess.`);
}

// Chao Mae Song Nang Shrine: a small plain pavilion in the middle of its traffic circle. Its statues are left out.
{
  const m = model([18.36405, 103.65222]), a = axis(m, [0, 0], deg(40)), Z = 0.8;
  a.box(-3.4, 3.4, -3.4, 3.4, -2, Z, SHADE); for (const u of [-2.6, 2.6]) for (const v of [-2.6, 2.6]) a.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, Z, 4, WHITE);
  a.skirt(-3.3, 3.3, -3.3, 3.3, 4, 6.3, 3.2, TILE, WHITE);
  m.save("n13934931474", "Chao Mae Song Nang Shrine", `A simple shape that only marks the spot. OpenStreetMap has a point for the shrine, in the middle of a traffic circle. No open photo or outline was found, so the pavilion's size, height, roof and colors are made up. The two statues inside are not drawn.`, { open: true });
}

// Bueng Kan Fresh Market: a plain hall on the outline that Overture has, with two long roofs.
{
  const m = model([18.365453, 103.653198]), a = axis(m, [0, 0], deg(50.4));
  a.box(-25.7, 25.7, -17.3, 17.3, -2, 5, WHITE, SHADE); for (const v of [-8.7, 8.7]) a.gable(-26, 26, v, 8.9, 4.9, 7.6, "#9fb0b5", WHITE);
  m.save("w1528963987", "Bueng Kan Fresh Market", `A simple shape. The place is from OpenStreetMap and the hall's outline from Overture. No open photo was found, so the two roofs, the height of about 8 m and the colors are guesses.`);
}
