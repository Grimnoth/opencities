// Landmarks of Samut Sakhon as light 3D models: Wichian Chodok Fort, Maha Chai Railway Station, Wat Tuek Mahachayaram, Wat Krok Krak and Wat Suthiwat Wararam.
// Outlines are from OpenStreetMap and Overture. The fort is from 1828 and drawn with some detail. The others are modern or not surely dated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/samut-sakhon.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/samut-sakhon/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/samut-sakhon.mjs. ${notes}` }) + "\n");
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


const S = SHADE;

// Wichian Chodok Fort of 1828: thick whitewashed walls with gaps for cannons, and a round lookout at the corner.
{
  const m = model([13.544631, 100.273507]), a = axis(m, [0, 0], deg(16)), H = 3, low = 1;
  // A piece of thick wall between two points, with sloping sides. `t` is half its thickness at the foot.
  const wall = (p, q, t, top, color) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l], ring = (w) => [[p, -1], [q, -1], [q, 1], [p, 1]].map(([c, s]) => a.flat(c[0] + n[0] * w * s, c[1] + n[1] * w * s)); m.solid(ring(t), -1, ring(t * (top > 1 ? 0.8 : 1)), top, color); };
  const line = (p, q, gaps) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), at = (s) => [p[0] + (d[0] * s) / l, p[1] + (d[1] * s) / l], step = l / gaps; wall(p, q, 1.5, low, S);
    for (let i = 0; i < gaps; i++) { wall(at(i * step + 0.7), at((i + 1) * step - 0.7), 1.45, H, WHITE); if (i) { const c = at(i * step), n = [-d[1] / l, d[0] / l], g = axis(m, a.flat(...c), a.turn + Math.atan2(n[1], n[0])); g.box(-1, 1.1, -0.19, 0.19, low + 0.15, low + 0.5, "#33363a"); g.box(-0.9, 0.2, -0.3, 0.3, low, low + 0.15, S); } } };
  line([-14.2, -9.4], [45.5, -9.6], 11); line([-17.8, -6.4], [-29.4, 18], 5);
  // The lookout, with rounded steps under a low dome.
  const c = a.flat(-17, -9); tower(m, c, 20, 0, [[-1, 2.2, WHITE], [3.2, 2.2, WHITE], [3.21, 2.45, WHITE], [3.4, 2.55, WHITE], [3.55, 2.3, WHITE], [3.85, 1.7, WHITE], [4.3, 0.7, WHITE], [4.5, 0.25, WHITE], [4.6, 0.32, WHITE], [4.85, 0.08, WHITE]]);
  const door = axis(m, c, a.turn + deg(55)); door.box(2.05, 2.24, -0.4, 0.4, 0, 1.75, DARK);
  m.save("w1519446307", "Wichian Chodok Fort", `The line of the walls is from OpenStreetMap. The fort is from 1828 and about 6 sok, or 3 m, high, according to https://th.wikipedia.org/wiki/ป้อมวิเชียรโชฎก. The gaps, the cannons and the round lookout are estimated from "ป้อมวิเชียรโชฎก 03.jpg" and "Wichian Chodok Turret KAN 4344.jpg" on Wikimedia Commons. The lookout's spot and the number of gaps are guesses.`, { hollow: true });
}

// Maha Chai Railway Station: a simple shape, because no page gives the year of the building. Please keep it plain.
{
  const m = model([13.546071, 100.276448]), a = axis(m, [0, 0], deg(25)), ROOF = "#9c4a3c";
  a.box(-43.6, 6.2, -9.5, 5.2, -1, 7.2, CREAM); a.gable(-44.4, 7, -2.15, 8.2, 7.2, 10.4, ROOF, CREAM);
  for (let i = 0; i < 9; i++) { const u = -40.6 + i * 5.4; if (i === 4) { a.box(u - 2.6, u + 2.6, -9.6, -9.4, 0, 3.3, DARK); a.box(u - 1.8, u + 1.8, -9.6, -9.4, 4.4, 6.4, DARK); continue; } a.box(u - 1.6, u + 1.6, -9.56, 5.26, 4.4, 6.2, "#59646a"); a.box(u - 1.6, u + 1.6, -9.56, 5.26, 0.8, 2.6, "#59646a"); }
  a.box(-43.8, 6.4, -9.8, 5.4, 3.5, 3.8, WHITE);
  // The long platform roof, on posts.
  a.box(6.2, 81.9, 0.2, 13.6, -1, 0.9, CONCRETE); a.gable(6.2, 81.9, 6.9, 7.4, 4.4, 6, "#8d9396", WHITE); a.box(6.2, 81.9, 0.1, 13.7, 4.2, 4.4, WHITE);
  for (let u = 8; u < 82; u += 9.1) for (const v of [2.4, 11.4]) a.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 0.9, 4.2, WHITE);
  a.box(-77.6, -43.6, -9.9, -3.6, -1, 3.6, CREAM, "#8d9396");
  m.save("w870016908", "Maha Chai Railway Station", `A simple shape, because no page gives the year of the building. The outline and its two floors are from OpenStreetMap. The height of about 10 m, the platform roof and the colors are estimated from "Maha Chai Railway Station 20230325-1.jpg" and "Mahachai Station.jpg" on Wikimedia Commons. The signs, flags and portrait are left out.`);
}

// The golden chedi of Wat Tuek Mahachayaram, a plain bell. Wikipedia says it is thought to be from 1851 to 1868, but not that for sure, so please keep it plain.
{
  const m = model([13.543776, 100.277692]);
  tower(m, [0, 0], 8, 0, [[-1, 4.4, S], [1, 4.4, WHITE], [1.01, 4, WHITE], [1.4, 4, WHITE]]);
  tower(m, [0, 0], 20, 0, [[1.4, 3, GOLD], [2.6, 2.7, GOLD], [3.8, 2.2, GOLD], [4.6, 1.9, GOLD], [6.8, 1.65, GOLD], [7.8, 1.25, GOLD], [8.3, 0.8, GOLD], [8.31, 0.9, GOLD], [8.9, 0.9, GOLD], [8.91, 0.7, GOLD], [12.6, 0.22, GOLD], [16, 0.03, GOLD]]);
  m.save("w1559095878", "Wat Tuek Mahachayaram", `A simple shape of the golden chedi. https://th.wikipedia.org/wiki/วัดตึกมหาชยาราม says that the temple's round bell chedi is thought to be from the reign of 1851 to 1868, and that it is this one is our reading. The outline is from OpenStreetMap. The height of about 16 m and the color are estimated from "WadTukMhaChyaRam 01.jpg" and "WadTukMhaChyaRam 02.jpg" on Wikimedia Commons.`);
}

/** A plain temple hall with columns around it, a lower roof on four sides and a gable on top. */
function hall(m, a, l, w, Z, eave, { nu, nv, wall, column, tile, rise = 5 }) {
  a.box(-l - 0.6, l + 0.6, -w - 0.6, w + 0.6, -1, Z, WHITE, S); a.box(-l + 2.4, l - 2.4, -w + 2.2, w - 2.2, Z, eave + 2, wall);
  const pu = (i) => -l + 0.4 + ((2 * l - 0.8) * i) / (nu - 1), pv = (i) => -w + 0.4 + ((2 * w - 0.8) * i) / (nv - 1), col = (u, v) => a.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, Z, eave, column);
  for (let i = 0; i < nu; i++) { col(pu(i), pv(0)); col(pu(i), pv(nv - 1)); } for (let i = 1; i + 1 < nv; i++) { col(pu(0), pv(i)); col(pu(nu - 1), pv(i)); }
  for (let i = 1; i + 2 < nu; i++) { const u = (pu(i) + pu(i + 1)) / 2; a.box(u - 0.55, u + 0.55, -w + 2.12, w - 2.12, Z + 1, Z + 2.9, DARK); }
  a.box(-l + 2.32, l - 2.32, -0.9, 0.9, Z, Z + 2.9, DARK);
  a.skirt(-l - 0.8, l + 0.8, -w - 0.8, w + 0.8, eave, eave + 1.7, 2.7, tile, WHITE); a.box(-l + 2, l - 2, -w + 1.9, w - 1.9, eave + 1.6, eave + 2.2, wall); a.gable(-l + 1.2, l - 1.2, 0, w - 1.1, eave + 2.1, eave + 2.1 + rise, tile, wall);
}

// Wat Krok Krak: the hall with the wooden walls. The temple is from 1832, but the roof and gables look newer, so they stay plain.
{
  const m = model([13.531283, 100.274877]), a = axis(m, [0, 0], deg(20 + 85.3));
  hall(m, a, 23.4, 5.2, 0.6, 4.9, { nu: 13, nv: 4, wall: "#6b3a30", column: WHITE, tile: "#a5583f", rise: 4.8 });
  m.save("w1468606672", "Wat Krok Krak", `A simple shape. The temple is from 1832 according to https://th.wikipedia.org/wiki/วัดโกรกกราก, but no page gives the year of today's roof, so the gable carvings are left out. The outline is from Overture Maps, and that it belongs to this hall is our guess. The columns, the colors and the height of about 12 m are estimated from "วัดโกรกกราก อ.เมือง จ.สมุทรสาคร (8).jpg" on Wikimedia Commons.`, { hollow: true, source: "https://docs.overturemaps.org/attribution/" });
}

// Wat Suthiwat Wararam, by the river mouth: a simple shape, because no page gives the year of its hall. Please keep it plain.
{
  const m = model([13.530477, 100.263699]), a = axis(m, [0, 0], deg(-43.6));
  hall(m, a, 16.2, 6, 1.4, 6.6, { nu: 8, nv: 4, wall: WHITE, column: WHITE, tile: "#b8623a", rise: 5.4 });
  for (const s of [1, -1]) steps(a, s * 16.8, s * 19.6, 2, 0, 1.4, STONE, 4);
  m.save("w556171046", "Wat Suthiwat Wararam", `A simple shape of the temple's hall, because no page gives its year. The outline is from Overture Maps, and that it belongs to the hall is our guess. The roof and its color are estimated from "วัดช่องลม(วัดสุทธิวาตราราม) 05.JPG" on Wikimedia Commons, a view over the river. The height of about 14 m, the columns and the walls are guesses.`, { hollow: true, source: "https://docs.overturemaps.org/attribution/" });
}
