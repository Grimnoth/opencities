// Landmarks of Nong Bua Lamphu as light 3D models: the King Naresuan Shrine, Wat Si Khun Mueang and the City Pillar Shrine, all as simple shapes, because they are modern or have no known date.
// Outlines are from OpenStreetMap and Overture. Heights are estimates, and each file says from what.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/nong-bua-lamphu.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/nong-bua-lamphu/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/nong-bua-lamphu.mjs. ${notes}` }) + "\n");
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

// The King Naresuan Shrine: a plain pavilion on a terrace by the lake. The statue of the king is left out. Please keep it plain.
{
  const m = model([17.205158, 102.442422]), a = axis(m, [0, 0], deg(-27.3)), Z = 1.2;
  a.box(-5.6, 5.6, -3.6, 3.6, -2, Z, SHADE); for (const s of [1, -1]) steps(a, s * 5.5, s * 7.5, 2.2, 0, Z, SHADE, 4); a.box(-4.2, 4.2, -2.4, 2.4, Z, 5, WHITE);
  a.skirt(-5.8, 5.8, -3.9, 3.9, 5, 6.6, 1.4, TILE, WHITE); a.gable(-4.2, 4.2, 0, 2.4, 6.5, 9.2, TILE, WHITE);
  m.save("n13245532262", "King Naresuan the Great Shrine", `A simple shape, because no date was found for the shrine and its design may still be protected. The statue is not drawn. The outline is from Overture, beside OpenStreetMap's spot for the shrine. No open photo was found, so the roofs, the height of about 9 m and the colors are typical ones for the region.`);
}

// Wat Si Khun Mueang: a simple shape of the tall, narrow hall with its porch. The carved gable and the window frames are left out.
{
  const m = model([17.213037, 102.441175]), a = axis(m, [0, 0], deg(-10.8)), Z = 1.6;
  a.box(-10.1, 10.1, -4.6, 4.6, -2, Z, WHITE, SHADE); for (const s of [1, -1]) steps(a, s * 10, s * 12.4, 1.6, 0, Z, SHADE, 5); a.box(-7.4, 7.4, -3.4, 3.4, Z, 9.4, "#d9c19a");
  for (const s of [1, -1]) for (const v of [-3.3, -1.5, 1.5, 3.3]) a.box(s * 9 - 0.3, s * 9 + 0.3, v - 0.3, v + 0.3, Z, 9.2, "#d9c19a");
  for (const [l, w, e, r] of [[10.3, 5.2, 7.6, 14.6], [7.2, 4.2, 9.8, 16]]) a.gable(-l, l, 0, w, e, r, RED, "#c9a877");
  m.save("n12248944787", "Wat Si Khun Mueang", `A simple shape, because no date was found for the hall and its design may still be protected: the carvings, doors and windows are left out. The outline is from Overture, and OpenStreetMap's spot for the temple is on it. The roofs, the height of about 16 m and the colors are estimated from "วัดศรีคูณเมือง จังหวัดหนองบัวลำภู 01.jpg" and "Solar corona. Wat Si Khun Mueang, Nong Bua Lam Phu, Thailand.jpg" on Wikimedia Commons, with the outline as the scale.`);
}

// The City Pillar Shrine, opened in 1976: a simple shape of the open pavilion with its crossed red roofs and thin spire. The reliefs and gilding are left out.
{
  const m = model([17.210501, 102.438666]), a = axis(m, [0, 0], deg(-3)), b = axis(m, [0, 0], deg(87)), Z = 0.8;
  a.box(-2.7, 2.7, -2.7, 2.7, -2, Z, WHITE); for (const u of [-2.3, -1, 1, 2.3]) for (const v of [-2.3, 2.3]) a.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, Z, 4.4, WHITE);
  for (const u of [-2.3, 2.3]) for (const v of [-1, 1]) a.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, Z, 4.4, WHITE);
  a.skirt(-4.4, 4.4, -4.4, 4.4, 4.4, 5.3, 1.8, RED, "#a8332c"); for (const k of [a, b]) { k.gable(-2.9, 2.9, 0, 2.2, 5.2, 7.6, RED, WHITE); k.gable(-2.1, 2.1, 0, 1.7, 6, 8.4, RED, WHITE); }
  tower(m, [0, 0], 8, 0, [[7.8, 0.45, GOLD], [8.8, 0.22, GOLD], [10.2, 0.03, GOLD]]);
  m.save("w1443447025", "Nong Bua Lamphu City Pillar Shrine", `A simple shape, because the shrine is from 1976 and its design may still be protected: the reliefs, gilding and figures are left out. The outline is from OpenStreetMap. The roofs, the height of about 10 m and the colors are estimated from "NongbuaLamphu SanLakMueang091223a.jpg" on Wikimedia Commons, with the outline as the scale for the columns.`, { open: true });
}
