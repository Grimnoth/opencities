// Landmarks of Yasothon as light 3D models: the chedi Phra That Anon, the city pillar shrine, the toad museum, the naga museum and a hall of Wat Si Thammaram.
// All five are simple shapes in plain colors, without figures or patterns.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/yasothon.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/yasothon/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/yasothon.mjs. ${notes}` }) + "\n");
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

// Phra That Anon, the slim white chedi of Wat Mahathat.
{
  const m = model([15.793857, 104.142072]), t = deg(-7.2), ring = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([e, n]) => [cos(t) * e - sin(t) * n, sin(t) * e + cos(t) * n]), step = (r, a, s, b, color, top) => m.solid(ring(r), a, ring(s), b, color, top);
  step(5, -1, 5, 1, STONE); step(3.4, 1, 2.3, 4, WHITE); step(2.4, 4, 2.9, 5, WHITE); step(2.2, 5, 1.9, 7, WHITE); step(1.8, 7, 1.8, 10.8, WHITE);
  step(2.1, 10.8, 2.4, 11.4, GOLD, WHITE); step(1.8, 11.4, 1.6, 14.6, WHITE); step(1.6, 14.6, 0.5, 20.4, WHITE); step(0.5, 20.4, 0.04, 25.3, GOLD);
  m.save("w1564102767", "Phra That Anon", "A simple shape. The outline is from OpenStreetMap. The slim steps, the white walls and the gold tip follow https://commons.wikimedia.org/wiki/File:Wat_Mahathat,_Yasothon_(I).jpg by Supanut Arunoprayote, CC BY 4.0, and its carvings, small spires and figures are left out. The height of 25.3 m is from https://www.sanook.com/travel/921337/.");
}

// The city pillar shrine: a hall with an orange roof, and a smaller gable over the door.
{
  const m = model([15.791542, 104.143319]), a = axis(m, [0, 0], deg(65.6)), b = axis(m, [0, 0], deg(155.6));
  a.box(-9.2, 9.2, -4.6, 4.6, -1, 0.8, STONE); a.box(-6, 6, -2.8, 2.8, 0.8, 4.6, CREAM); a.box(-1.3, 1.3, -2.86, 2.86, 0.8, 3.6, DARK);
  for (const u of [-8.2, -4.9, -1.9, 1.9, 4.9, 8.2]) for (const v of [-3.6, 3.6]) a.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 0.8, 4.4, RED);
  a.gable(-9, 9, 4.6, 4.4, 8, ORANGE, CREAM); b.gable(-5, 5, 2.4, 4.6, 7.6, ORANGE, RED);
  m.solid([a.flat(-0.8, -0.8), a.flat(0.8, -0.8), a.flat(0.8, 0.8), a.flat(-0.8, 0.8)], 7.4, [a.flat(-0.05, -0.05), a.flat(0.05, -0.05), a.flat(0.05, 0.05), a.flat(-0.05, 0.05)], 11, GOLD);
  m.save("w1564102761", "Yasothon City Pillar Shrine", "A simple shape, because the shrine was built again in 1987, according to https://en.wikipedia.org/wiki/Yasothon. The outline is from OpenStreetMap. The orange roof with a smaller gable over the door follows https://commons.wikimedia.org/wiki/File:Yasothon_San_Chao_Po_Lak_Meuang_14.JPG by Pawyilee, CC BY-SA 3.0. Its dragons and patterns are left out. The height of about 11 m is estimated from that photo.");
}

// The toad museum, as a plain round tower without the figure.
{
  const m = model([15.79108, 104.155045]), ring = (r) => Array.from({ length: 16 }, (_, i) => [cos(i * PI / 8) * 10.4 * r, sin(i * PI / 8) * 8.9 * r]);
  m.solid(ring(1), -1, ring(1), 8, BROWN); m.solid(ring(1), 8, ring(0.9), 13, BROWN); m.solid(ring(0.82), 13, ring(0.82), 15.4, GLASS); m.solid(ring(0.9), 15.4, ring(0.78), 17.4, BROWN); m.solid(ring(0.78), 17.4, ring(0.4), 19, BROWN);
  m.save("w1352434096", "Phaya Khan Khak Museum", "The real museum has the shape of a giant toad and was built in 2015, according to https://thesmartlocal.com/thailand/frog-museum-thailand, so this is a plain round tower without the figure. The outline is from OpenStreetMap. The five floors and the height of 19 m are from https://www.thaiholidayguide.com/attraction/phaya-khan-khak-museum/, and the band of windows marks its lookout.");
}

// The naga museum, as a plain long hall in three steps without the figure.
{
  const m = model([15.793026, 104.15559]), a = axis(m, [0, 0], deg(65.5));
  a.box(-34, 36, -6.5, 6.5, -1, 0.6, STONE); a.box(-32, -14, -5.5, 5.5, 0.6, 6, CREAM); a.box(-14, 16, -6, 6, 0.6, 8, CREAM); a.box(16, 34, -5.5, 5.5, 0.6, 6, CREAM);
  for (const [u0, u1, w] of [[-30.5, -15.5, 5.56], [-12.5, 14.5, 6.06], [17.5, 32.5, 5.56]]) a.box(u0, u1, -w, w, 2, 4.4, GLASS);
  a.gable(-32.4, -14, 5.9, 6, 7.4, STONE, CREAM); a.gable(-14.4, 16.4, 6.4, 8, 9.6, STONE, CREAM); a.gable(16, 34.4, 5.9, 6, 7.4, STONE, CREAM);
  m.save("n13020850833", "Wiman Phaya Thaen", "The long building here is a museum in the shape of a naga, 29 m high, according to https://www.dailynews.co.th/news/4740996/. It is modern, so this is a plain long hall without the figure. It stands on the Overture Maps outline beside the spot on OpenStreetMap. The hall's height of about 10 m and its colors are guesses.", { source: "https://docs.overturemaps.org/attribution/" });
}

// The largest hall of Wat Si Thammaram.
{
  const m = model([15.78629, 104.141157]), a = axis(m, [0, 0], deg(137.6));
  a.box(-22.6, 22.6, -15.4, 15.4, -1, 0.8, STONE); a.box(-20, 20, -12, 12, 0.8, 6.4, WHITE);
  for (let u = -17; u <= 17; u += 4.25) a.box(u - 0.9, u + 0.9, -12.06, 12.06, 2, 5, GLASS);
  for (const v of [-6, 0, 6]) a.box(-20.06, 20.06, v - 1.1, v + 1.1, 0.8, 4.2, DARK);
  m.solid([a.flat(-22.4, -15), a.flat(22.4, -15), a.flat(22.4, 15), a.flat(-22.4, 15)], 6.2, [a.flat(-19, -7), a.flat(19, -7), a.flat(19, 7), a.flat(-19, 7)], 9, TILE); a.gable(-18.6, 18.6, 7, 9, 13.4, TILE, WHITE);
  m.save("n1818581340", "Wat Si Thammaram", "A simple shape, because no page gives the year of this hall. It stands on the largest Overture Maps outline beside the temple's spot on OpenStreetMap, so it may not be the main hall. The height is about 13 m. No open picture of it was found, so the height, the roof and the colors are guesses.", { source: "https://docs.overturemaps.org/attribution/" });
}
