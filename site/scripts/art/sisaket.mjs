// Landmarks of Sisaket as light 3D models: the main hall of Wat Maha Phuttharam, the railway station, the Khun Amphai Building, the city pillar shrine and the aquarium.
// Only the Khun Amphai Building is known to be old, but no open picture of it was found, so all five are simple shapes in plain colors, without figures or patterns.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/sisaket.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/sisaket/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#f1efe9", STONE = "#cfcabd", CREAM = "#e8d9a8", GOLD = "#c99a35", TILE = "#a5402f", RED = "#8f3527", GLASS = "#64808a", DARK = "#33302c", BLUE = "#7fa3b5";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/sisaket.mjs. ${notes}` }) + "\n");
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

const NO_PICTURE = "No open picture of it was found, so the height, the roof and the colors are guesses.";

// The main hall of Wat Maha Phuttharam, with a roof in two steps.
{
  const m = model([15.117717, 104.328744]), a = axis(m, [0, 0], deg(-2.2));
  a.box(-19.1, 19.1, -8.4, 8.4, -1, 1, STONE); a.box(-18, 18, -7.4, 7.4, 1, 8, WHITE);
  for (let u = -15; u <= 15; u += 5) a.box(u - 0.8, u + 0.8, -7.46, 7.46, 2.6, 6, GOLD);
  for (const v of [-4.4, 0, 4.4]) a.box(-18.06, 18.06, v - 0.9, v + 0.9, 1, 5, GOLD);
  a.gable(-19.4, 19.4, 8.6, 7.8, 13.4, TILE, RED); a.box(-14.6, 14.6, -4.6, 4.6, 10, 12.4, GOLD); a.gable(-15.4, 15.4, 5.6, 12.2, 17.6, TILE, RED);
  m.save("w394399757", "Wat Maha Phuttharam", "A simple shape, because no page gives the year of this hall. The outline is from OpenStreetMap. The white walls and the red roof in two steps follow https://commons.wikimedia.org/wiki/File:อุโบสถวัดมหาพุทธาราม.jpg by Thirathibodi, CC BY-SA 4.0, and its figures and patterns are left out. The height of about 18 m is estimated from that photo.");
}

// The railway station: a raised middle with a row of high windows, and a low wing on each side.
{
  const m = model([15.11648, 104.327344]), a = axis(m, [0, 0], deg(-3.8));
  a.box(-26.9, 26.7, -4.5, 4.5, -1, 0.5, STONE);
  for (const [u0, u1] of [[-26.7, -7.5], [7.5, 26.5]]) { a.box(u0, u1, -4.1, 4.1, 0.5, 4.2, CREAM); a.box(u0 + 1, u1 - 1, -4.16, 4.16, 1.8, 3.4, GLASS); a.gable(u0 - 0.2, u1 + 0.2, 4.7, 4.2, 5.8, TILE, CREAM); }
  for (const u of [-7, -2.4, 2.4, 7]) for (const v of [-4, 0, 4]) a.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0.5, 4, CREAM);
  a.box(-7.5, 7.5, -4.4, 4.4, 4, 5, CREAM); a.box(-7.3, 7.3, -4.1, 4.1, 5, 6.8, GLASS); a.gable(-7.7, 7.7, 4.8, 6.8, 8.6, TILE, CREAM);
  m.save("w560273583", "Sisaket railway station", "A simple shape, because no page gives the year of this building. The outline is from OpenStreetMap. The raised middle with its row of windows and the low wings follow https://commons.wikimedia.org/wiki/File:Sisaket_railway_station_2024.jpg by Reversemos.sapanaht and https://commons.wikimedia.org/wiki/File:Sisaket_Trainstation_(MGK08072).jpg by Markus G. Klötzer, both CC BY-SA 4.0. The height of about 9 m is estimated from them. The signs are left out.");
}

// The Khun Amphai Building, a white shop house of two floors.
{
  const m = model([15.114455, 104.33248]), a = axis(m, [0, 0], deg(-3.2));
  a.box(-11.8, 11.8, -6.9, 6.9, -1, 8.4, WHITE);
  for (let u = -9.6; u <= 9.6; u += 3.84) { a.box(u - 1.1, u + 1.1, -6.96, 6.96, 0.2, 3.2, DARK); a.box(u - 0.7, u + 0.7, -6.96, 6.96, 5, 7.2, GLASS); }
  a.gable(-12.1, 12.1, 7.4, 8.4, 11.4, TILE, WHITE);
  m.save("w1126003302", "Khun Amphai Building", `This white shop house of two floors is from 1925, according to https://travel.trueid.net/detail/0GKMDMX4ezwo. The outline is from OpenStreetMap. It is a simple shape about 11 m high, and the stucco and carved wood that the page tells of are left out. ${NO_PICTURE}`);
}

// The city pillar shrine: a square middle with a spire, and a porch on its north and south.
{
  const m = model([15.118959, 104.323281]), a = axis(m, [0, 0], deg(8.5)), square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map((p) => a.flat(...p)), b = axis(m, [0, 0], deg(98.5));
  a.box(-5.6, 5.6, -5, 5, -1, 1, STONE); a.box(-2.8, 2.8, -11.6, 9.4, -1, 0.9, STONE);
  a.box(-4, 4, -4, 4, 1, 5, WHITE); a.box(-1, 1, -4.06, 4.06, 1, 3.8, DARK); a.box(-4.06, 4.06, -1, 1, 1, 3.8, DARK);
  for (const v of [-11, -7.4, 7.4]) for (const u of [-2.3, 2.3]) a.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0.9, 4.6, WHITE);
  b.gable(-11.6, 9.4, 3, 4.6, 7.2, TILE, WHITE);
  m.solid(square(5.2), 5, square(2.2), 7.8, TILE); m.solid(square(2.2), 7.8, square(1.6), 9.6, WHITE); m.solid(square(1.9), 9.6, square(0.1), 14.6, GOLD);
  m.save("n5428300948", "Sisaket City Pillar Shrine", `A simple shape, because the shrine was built again in 1986, according to https://travel.trueid.net/detail/beBLdVq9aXK2. It stands on the Overture Maps outline beside the spot on OpenStreetMap. The height is about 15 m. ${NO_PICTURE}`, { source: "https://docs.overturemaps.org/attribution/" });
}

// The aquarium, a low modern hall.
{
  const m = model([15.090647, 104.326798]), a = axis(m, [0, 0], deg(-39.2));
  a.box(-33, 33, -16.8, 16.8, -1, 7, WHITE); a.box(-31, 31, -16.86, 16.86, 1, 4.4, GLASS); a.box(-33.06, 33.06, -14.8, 14.8, 1, 4.4, GLASS);
  a.box(-20, 20, -10, 10, 7, 9.6, BLUE);
  m.save("w176281383", "Sisaket Aquarium", `A simple shape, because the aquarium opened in 2011, according to https://www.lovethailand.org/travel/en/51-Si-Sa-Ket/3376-Sisaket-Aquarium.html. The outline is from OpenStreetMap. The height is about 10 m. ${NO_PICTURE}`);
}
