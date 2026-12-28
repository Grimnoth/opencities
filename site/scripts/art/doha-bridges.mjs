// The two bridges that join the Museum of Islamic Art in Doha to the shore, as plain decks with low walls.
// OpenStreetMap has their outlines (ways 769755406 and 769768754). They have no names there, so the builder leaves them out.
// How high the decks stand and how they slope are estimates. The museum is recent, so nothing of its ornament is drawn.
// Run with: node site/scripts/art/doha-bridges.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";

const FOLDER = "places/qa/doha", LAT = 25.29549, LON = 51.539029, KY = 111320, KX = KY * Math.cos((LAT * Math.PI) / 180);
// Whatever is under 0.4 m sinks into the ground and lies in its own shadow, so each deck gets to that height within a meter of the shore.
const DECK = "#cfc4ae", WALL = "#ddd3bd", THICK = 0.5, TALL = 0.9;

/** Each bridge is a row of cuts across it, from the shore to the museum: its left edge, its right edge and its height, in meters east, north and up. */
const BRIDGES = [
  { id: "museum-of-islamic-art-entrance-bridge", name: "Museum of Islamic Art entrance bridge", way: 769755406, walls: 2, cuts: [
    [[17, -113], [38, -113], 0.1], [[17, -112], [38, -112], 0.4], [[17, -97], [38, -97], 0.6], [[17, -65], [38, -65], 1.5], [[17, -40.1], [38, -31], 1.5],
  ] },
  { id: "museum-of-islamic-art-footbridge", name: "Museum of Islamic Art footbridge", way: 769768754, walls: 2, cuts: [
    [[134.3, -72.5], [140.3, -69.5], 0.1], [[133.9, -71.6], [139.9, -68.6], 0.4], [[132, -66.5], [138, -63.5], 0.6], [[125.3, -49.2], [131.3, -46.4], 1.2], [[107, -2.2], [113.1, 0.3], 1.2],
  ] },
];

/** Joins cuts of the same four corners into one closed shape. */
function strip(cuts, color, points, faces) {
  const first = points.length, group = [color, "plain"], quad = (a, b, c, d) => group.push(first + a, first + b, first + c, first + a, first + c, first + d);
  for (const [[ax, ay], [bx, by], low, high] of cuts) points.push([ax, low, ay], [bx, low, by], [bx, high, by], [ax, high, ay]);
  for (let i = 0; i + 1 < cuts.length; i++) { const a = i * 4, b = a + 4; quad(a + 3, a + 2, b + 2, b + 3); quad(a + 1, b + 1, b + 2, a + 2); quad(b, a, a + 3, b + 3); }
  const end = (cuts.length - 1) * 4;
  quad(0, 1, 2, 3); quad(end + 1, end, end + 3, end + 2);
  faces.push(group);
}

const toward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
const json = (f) => JSON.parse(readFileSync(`${FOLDER}/${f}`, "utf8"));

let scene = json("scene.json");
const place = json("place.json"), facts = json("facts.json");
if (!existsSync(`${FOLDER}/models`)) mkdirSync(`${FOLDER}/models`);
for (const { id, name, way, walls, cuts } of BRIDGES) {
  const points = [], faces = [], source = `https://www.openstreetmap.org/way/${way}`;
  strip(cuts.map(([l, r, up]) => [l, r, 0, up]), DECK, points, faces);
  // The low walls begin where the deck leaves the shore, so people can step on from the sides before that.
  const over = cuts.slice(walls);
  strip(over.map(([l, r, up]) => [l, toward(l, r, THICK), up - 0.1, up + TALL]), WALL, points, faces);
  strip(over.map(([l, r, up]) => [toward(r, l, THICK), r, up - 0.1, up + TALL]), WALL, points, faces);
  // The model's own spot is the middle of its first cut and its last.
  const [a, b] = [cuts[0], cuts.at(-1)], mid = [0, 1].map((k) => (a[0][k] + a[1][k] + b[0][k] + b[1][k]) / 4), last = [0, 0, 0];
  const corners = points.flatMap(([x, up, y]) => [x - mid[0], up, y - mid[1]].map((v, j) => { const n = Math.round(v * 10), d = n - last[j]; last[j] = n; return d; }));
  const model = {
    id, name, building: `w${way}`, by: "vamsi736", at: [+(LAT + mid[1] / KY).toFixed(6), +(LON + mid[0] / KX).toFixed(6)], source, license: "ODbL-1.0", replaces: [],
    notes: "Drawn in code by site/scripts/art/doha-bridges.mjs. The outline is from OpenStreetMap. The height of the deck, its slope, the low walls and the colors are estimated. Only simple shapes, because the museum is recent.", corners, faces,
  };
  saveModel(FOLDER, model);
  scene = addToScene(scene, model, place.center);
  facts[model.building] = { ...facts[model.building], name };
  if (!place.sources.some((s) => s.url === source)) place.sources.push({ name: "OpenStreetMap contributors", license: "ODbL-1.0", url: source, used: `Shape of ${name}` });
}
writeFileSync(`${FOLDER}/scene.json`, JSON.stringify(scene));
writeFileSync(`${FOLDER}/facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
writeFileSync(`${FOLDER}/place.json`, `${JSON.stringify(place, null, 2)}\n`);
console.log("Both bridges are on the map.");
