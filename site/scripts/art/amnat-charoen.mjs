// Landmarks of Amnat Charoen as light 3D models: the base of the Phra Mongkhon Ming Mueang Buddha, the clock tower, the city pillar shrine and a hall each of Wat Samran Niwet and Wat Si Bun Yuen.
// All five are simple shapes in plain colors, without figures or patterns.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/amnat-charoen.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/amnat-charoen/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#f1efe9", STONE = "#cfcabd", CREAM = "#e8d9a8", GOLD = "#c99a35", TILE = "#a5402f", RED = "#8f3527", GLASS = "#64808a", DARK = "#33302c", ORANGE = "#b9683a", BROWN = "#7d5140";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/amnat-charoen.mjs. ${notes}` }) + "\n");
      console.log(name, corners.length, "corners", Math.max(...corners.map((c) => c[1])) / 10, "m");
    },
  };
}

/** Things drawn along an axis: `u` runs along it, `v` to its left. */
function axis(m, c, turn) {
  const x = cos(turn), y = sin(turn), at = (u, v, z) => [c[0] + x * u - y * v, c[1] + y * u + x * v, z], flat = (u, v) => at(u, v).slice(0, 2);
  const rect = (u0, u1, v0, v1) => [flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)];
  return {
    at, flat, turn,
    box: (u0, u1, v0, v1, low, high, color, top = color) => m.solid(rect(u0, u1, v0, v1), low, rect(u0, u1, v0, v1), high, color, top),
    /** A gabled roof along the axis, with plain ends. */
    gable(u0, u1, w, eave, ridge, tile, wall) { const p = [[-w, eave], [w, eave], [0, ridge]]; for (let i = 0; i < 3; i++) { const a = p[i], b = p[(i + 1) % 3]; m.face([at(u1, ...a), at(u0, ...a), at(u0, ...b), at(u1, ...b)], tile); } m.face(p.map((q) => at(u1, ...q)), wall); m.face(p.map((q) => at(u0, ...q)).reverse(), wall); },
  };
}

const NO_PICTURE = "No open picture of it was found, so the height, the roof and the colors are guesses.", OVERTURE = { source: "https://docs.overturemaps.org/attribution/" };

// The base of the great Buddha, without the statue.
{
  const m = model([15.891532, 104.621924]), a = axis(m, [0, 0], deg(-3.2));
  a.box(-6.6, 6.6, -8.5, 8.5, -1.5, 0.8, STONE); a.box(-5.4, 5.4, -7.3, 7.3, 0.8, 3.6, STONE); a.box(-5.6, 5.6, -7.5, 7.5, 3.6, 4, WHITE);
  m.save("n13001795506", "Phra Mongkhon Ming Mueang", "Only a plain base. The Buddha on it, 20 m high, got its present shape in 1965, according to https://travel.trueid.net/detail/mKax5bk52lyM, so the statue is left out. The base stands on the Overture Maps outline at the spot on OpenStreetMap, and its height of about 4 m is a guess.", OVERTURE);
}

// The clock tower, a plain square tower with a clock face on each side.
{
  const m = model([15.863592, 104.627624]), a = axis(m, [0, 0], deg(59.5));
  a.box(-3, 3, -3, 3, -1, 0.8, STONE); a.box(-1.6, 1.6, -1.6, 1.6, 0.8, 9, WHITE); a.box(-2, 2, -2, 2, 9, 12.2, CREAM);
  a.box(-2.06, 2.06, -1.1, 1.1, 9.5, 11.7, DARK); a.box(-1.1, 1.1, -2.06, 2.06, 9.5, 11.7, DARK);
  m.solid([a.flat(-2.4, -2.4), a.flat(2.4, -2.4), a.flat(2.4, 2.4), a.flat(-2.4, 2.4)], 12.2, [a.flat(-0.1, -0.1), a.flat(0.1, -0.1), a.flat(0.1, 0.1), a.flat(-0.1, 0.1)], 15, TILE);
  m.save("w1585414965", "Amnat Charoen Clock Tower", `A simple shape, because no page gives the year of this tower. The outline is from OpenStreetMap. The height is about 15 m. ${NO_PICTURE}`);
}

// The city pillar shrine, in the shape of a cross.
{
  const m = model([15.868831, 104.623806]), a = axis(m, [0, 0], deg(19.2)), b = axis(m, [0, 0], deg(109.2)), square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map((p) => a.flat(...p));
  a.box(-8.2, 8.2, -3.3, 3.3, -1, 1, STONE); a.box(-3.3, 3.3, -7.9, 7.9, -1, 1.02, STONE);
  a.box(-4.6, 4.6, -2.6, 2.6, 1, 5, WHITE); a.box(-2.6, 2.6, -4.6, 4.6, 1, 5.02, WHITE); a.box(-4.66, 4.66, -1, 1, 1, 3.8, DARK); a.box(-1, 1, -4.66, 4.66, 1, 3.8, DARK);
  for (const u of [-7.4, 7.4]) for (const v of [-2.6, 2.6]) { a.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 1, 4.8, WHITE); b.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 1, 4.8, WHITE); }
  a.gable(-8.2, 8.2, 3.4, 4.8, 7.6, TILE, WHITE); b.gable(-7.9, 7.9, 3.4, 4.8, 7.6, TILE, WHITE);
  m.solid(square(1.8), 7, square(1.4), 9.4, WHITE); m.solid(square(1.7), 9.4, square(0.1), 14, GOLD);
  m.save("w707281256", "Amnat Charoen City Pillar Shrine", `A simple shape, because no page gives the year of this shrine. The outline is from OpenStreetMap. The height is about 14 m. ${NO_PICTURE}`);
}

/** A plain temple hall with a red roof in two steps, `l` and `w` half its length and width. */
function hall(at, turn, l, w, top) {
  const m = model(at), a = axis(m, [0, 0], deg(turn));
  a.box(-l, l, -w, w, -1, 1, STONE); a.box(-l + 1.5, l - 1.5, -w + 1.4, w - 1.4, 1, 6.4, WHITE);
  for (let u = -l + 4; u <= l - 4; u += (2 * l - 8) / 5) a.box(u - 0.7, u + 0.7, -w + 1.34, w - 1.34, 2.4, 5, GOLD);
  a.box(-l + 1.44, l - 1.44, -1.1, 1.1, 1, 4.6, DARK);
  a.gable(-l, l, w, 6.2, top - 3.4, TILE, WHITE); a.gable(-l + 4, l - 4, w * 0.62, top - 5.6, top, TILE, WHITE);
  return m;
}
hall([15.869074, 104.627069], 19.9, 17.2, 7.5, 15).save("w484304649", "Wat Samran Niwet", `A simple shape, because no page gives the year of this hall. It stands on a long Overture Maps outline in the middle of the temple, so it may not be the main hall. The height is about 15 m. ${NO_PICTURE}`, OVERTURE);
hall([15.859717, 104.643352], 79.1, 14.8, 8.3, 15).save("w856639540", "Wat Si Bun Yuen", `A simple shape, because no page gives the year of this hall. The outline is from OpenStreetMap. The height is about 15 m. ${NO_PICTURE}`);
