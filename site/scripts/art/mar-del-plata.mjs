// The landmarks of Mar del Plata in simple shapes: the cathedral, the Torreón del Monje, the Torre Tanque, the Hotel Provincial with the casino beside it, and the Punta Mogotes Lighthouse, and every open sports ground that the map calls a stadium in the same plain way.
//   node site/scripts/art/mar-del-plata.mjs places/ar/mar-del-plata
// Run it again after the place is built again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { drawGrounds } from "./football-grounds.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-29";
if (!folder) throw new Error("Say which place: node site/scripts/art/mar-del-plata.mjs places/ar/mar-del-plata");
const { cos, sin, PI, hypot } = Math, six = (n) => Math.round(n * 1e6) / 1e6, commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_"))}`, way = (id) => `https://www.openstreetmap.org/way/${id}`;
/** Spots in meters along a building's own two sides, as [latitude, longitude]. `turn` says how many degrees its first side points away from east, toward north. */
const frame = ([lat, lon], turn) => { const a = cos((turn * PI) / 180), b = sin((turn * PI) / 180); return (u, v) => [six(lat + (u * b + v * a) / METERS), six(lon + (u * a - v * b) / (METERS * cos((lat * PI) / 180)))]; };
const box = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const square = (at, u, v, half) => box(at, u - half, u + half, v - half, v + half);
const circle = (at, u, v, r, n = 8) => Array.from({ length: n }, (_, i) => at(u + r * cos(((i + 0.5) / n) * 2 * PI), v + r * sin(((i + 0.5) / n) * 2 * PI)));
/** A square with its corners cut off. */
const cut = (at, u, v, half, off) => [[-half + off, -half], [half - off, -half], [half, -half + off], [half, half - off], [half - off, half], [-half + off, half], [-half, half - off], [-half, -half + off]].map(([a, b]) => at(u + a, v + b));
/** Rounding can make a roof a hair taller than its section, so it is cut to fit. */
const fits = (q) => (q.roofHeight ? { ...q, roofHeight: Math.min(q.roofHeight, Math.floor((q.top - (q.base ?? 0)) * 100) / 100) } : q);
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify({ ...b, sections: b.sections.map(fits) }, null, 1) + "\n"); };
const plain = (wall, roofColor = wall) => ({ wall, roofColor, windows: "none" });
const pair = (draw) => [-1, 1].flatMap(draw), DARK = plain("#3d3f45");
const round = (at, u, v, list, look, n = 16) => list.map(([base, top, r]) => ({ outline: circle(at, u, v, r, n), base, top, ...look }));

// The front looks northeast, over the end of San Martín street. The first side runs along the front, to the southeast, and the second one points to the front.
const church = frame([-37.999031, -57.549018], -32.2), GRAY = "#a89f8f", SLATE = "#5f6d6a", wall = plain(GRAY, SLATE), trim = plain("#bdb5a5"), spire = plain("#7f8786"), dark = plain("#4a5560"), C = 1.4;
save({
  id: "w120229573", name: "Catedral de los Santos Pedro y Cecilia", by: BY,
  shapeSources: [way(120229573), way(1387121065), commons("Catedral de los Santos Pedro y Cecilia.jpg"), commons("Catedral Mar del Plata.jpg"), commons("CatedralMDP-dec2014.jpg")],
  notes: "The outline is the map's. No source we could open gives the height of the tower, so every height is estimated from photos of the front, with its width as the measure. The low houses behind the church are a guess.",
  sections: [
    // The low houses behind, the aisles, the nave and the arms of the cross.
    { outline: box(church, -12.4, 14.7, -30, -20), top: 8, ...plain(GRAY, "#8d8a84") },
    { outline: box(church, -11.6, 14.7, -20, 33.6), top: 12, ...wall },
    ...pair((s) => [0, 1, 2].map((i) => ({ outline: box(church, C + s * (7 + 1.5 - i * 1.5) - 4.6, C + s * (7 + 1.5 - i * 1.5) + 4.6, 2, 33.4), base: 12 + i * 1.3, top: 13.3 + i * 1.3, ...plain(SLATE) }))),
    { outline: box(church, -2.9, 5.3, -20, 31.4), top: 21.5, roof: "gable", roofHeight: 4.5, ...wall },
    { outline: circle(church, C, -19.6, 4.1, 10), top: 21, roof: "pointed", roofHeight: 4.5, ...wall },
    { outline: box(church, -11.4, 15.4, -6.4, 2), top: 21.5, roof: "gable", roofHeight: 4.5, ...wall },
    ...pair((s) => [10, 15.5, 21, 26.5].map((v) => ({ outline: box(church, C + s * 13.05 - 0.15, C + s * 13.05 + 0.15, v - 0.9, v + 0.9), base: 3, top: 9, ...DARK }))),
    ...pair((s) => [6, 12, 18, 24].map((v) => ({ outline: box(church, C + s * 4.1 - 0.12, C + s * 4.1 + 0.12, v - 0.7, v + 0.7), base: 16.2, top: 17, ...DARK }))),
    // The front: a wall with a gallery of small windows between two corner turrets, and three doors under gables.
    { outline: box(church, -11.7, 14.6, 33.4, 36.7), top: 15, ...plain(GRAY) },
    { outline: box(church, -11.9, 14.8, 33.3, 36.9), base: 14.6, top: 15.2, ...trim },
    ...pair((s) => [0, 1, 2, 3].map((i) => ({ outline: box(church, C + s * (5.4 + i * 1.5) - 0.45, C + s * (5.4 + i * 1.5) + 0.45, 36.65, 36.8), base: 12.2, top: 14, ...DARK }))),
    ...pair((s) => [
      { outline: box(church, C + s * 8 - 2, C + s * 8 + 2, 36.7, 37.5), top: 10.5, roof: "gable", roofHeight: 5, ridge: "short", ...trim },
      { outline: box(church, C + s * 8 - 0.9, C + s * 8 + 0.9, 37.5, 37.65), top: 5, ...DARK },
      { outline: circle(church, C + s * 13.6, 35.7, 2.6), top: 16.5, ...plain(GRAY) },
      { outline: circle(church, C + s * 13.6, 35.7, 2.8), base: 16.5, top: 17.1, ...trim },
      { outline: circle(church, C + s * 13.6, 35.7, 2.3), base: 17.1, top: 27.5, roof: "pointed", roofHeight: 10.4, ...dark },
      ...[-1.9, 1.9].map((d) => ({ outline: square(church, C + s * 11.2, 35.6 + d, 0.45), base: 15, top: 20.5, roof: "pointed", roofHeight: 3, ...trim })),
    ]),
    // The tower over the main door.
    { outline: box(church, C - 3.6, C + 3.6, 30.6, 37.8), top: 23.6, ...plain(GRAY) },
    ...pair((s) => [
      { outline: square(church, C + s * 3.5, 37.7, 0.8), top: 17, ...plain(GRAY) },
      { outline: square(church, C + s * 3.5, 37.7, 0.6), base: 17, top: 23.5, roof: "pointed", roofHeight: 3, ...trim },
    ]),
    { outline: box(church, C - 3, C + 3, 37.8, 39), top: 14, roof: "gable", roofHeight: 7, ridge: "short", ...trim },
    { outline: box(church, C - 1.6, C + 1.6, 39, 39.15), top: 6.6, ...DARK },
    { outline: box(church, C - 1.5, C + 1.5, 37.8, 37.95), base: 17.4, top: 21, ...plain("#6d6a66") },
    { outline: box(church, C - 3.8, C + 3.8, 30.4, 38), base: 23.6, top: 24.3, ...trim },
    { outline: box(church, C - 3, C + 3, 31.2, 37.2), base: 24.3, top: 37, ...plain(GRAY) },
    ...[[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([x, y]) => pair((s) => [[25.2, 27.2], [28.6, 34]].map(([base, top]) => ({ outline: box(church, C + x * 3.05 + y * s * 1.05 - (x ? 0.1 : 0.6), C + x * 3.05 + y * s * 1.05 + (x ? 0.1 : 0.6), 34.2 + y * 3.05 + x * s * 1.05 - (y ? 0.1 : 0.6), 34.2 + y * 3.05 + x * s * 1.05 + (y ? 0.1 : 0.6)), base, top, ...DARK })))),
    { outline: box(church, C - 3.3, C + 3.3, 30.9, 37.5), base: 36.4, top: 37.2, ...trim },
    ...[-1, 1].flatMap((x) => [-1, 1].map((y) => ({ outline: square(church, C + x * 2.8, 34.2 + y * 2.8, 0.4), base: 37.2, top: 41.5, roof: "pointed", roofHeight: 2.5, ...trim }))),
    { outline: box(church, C - 2.7, C + 2.7, 31.1, 37.3), base: 37.2, top: 42.5, roof: "gable", roofHeight: 5.3, ridge: "short", ...plain(GRAY) },
    { outline: box(church, C - 3.1, C + 3.1, 31.5, 36.9), base: 37.2, top: 42.5, roof: "gable", roofHeight: 5.3, ridge: "long", ...plain(GRAY) },
    { outline: circle(church, C, 34.2, 2.3), base: 38, top: 55, roof: "pointed", roofHeight: 17, ...spire },
  ],
});

// It stands on a point over the sea. The first side runs along the shore, to the southeast, and the second one points to the sea.
const keep = frame([-38.00801, -57.533328], -27), STONE = "#a39b8c", TILE = "#c8623c", stone = plain(STONE, "#9a958b"), tile = plain(TILE), WHITE = plain("#e6e2d6", TILE);
/** Teeth along the top of a round tower. */
const teeth = (at, u, v, r, base, n = 8) => Array.from({ length: n }, (_, i) => ({ outline: square(at, u + r * cos((i * 2 * PI) / n), v + r * sin((i * 2 * PI) / n), 0.35), base, top: base + 0.9, ...stone }));
save({
  id: "w156359179", name: "Torreón del Monje", by: BY,
  shapeSources: [way(156359179), way(1338991089), commons("TorreondelMonje-MDP-ene2015.jpg"), commons("TorreondelMonje-MDP-ene2025.jpg"), commons("Torreón del Monje, Mar del Plata.JPG")],
  notes: "The outline is the map's. No source we could open gives a height, so every height is estimated from photos, and so is the spot of the tower with the red dome. The footbridge over the road is left out.",
  sections: [
    { outline: [[-10.4, 7.9], [-6.1, 7.9], [-6.1, -5.3], [-4.5, -5.3], [-2.8, -5.3], [-2.8, -7.3], [1.6, -7.5], [1.6, -9.3], [4.9, -9.3], [4.9, -12.3], [13, -12.4], [13, -11.6], [15.4, -11.6], [15.4, 1.8], [16.1, 9.4], [3.2, 9.6], [3.2, 7.8]].map((p) => keep(...p)), top: 6, ...stone },
    { outline: box(keep, 5, 15.3, -11.5, -4.5), base: 6, top: 6.9, ...stone },
    // The hall toward the sea, white under a wide red roof.
    { outline: box(keep, -19.8, -3.6, 1.6, 10.9), top: 4.2, ...WHITE, windows: "separate" },
    { outline: box(keep, -20.3, -3.2, 1.1, 11.3), base: 4.2, top: 9.4, roof: "pointed", roofHeight: 5.2, ...tile },
    { outline: box(keep, -13.5, -6.2, -9.6, -3.6), top: 4.2, ...WHITE },
    { outline: box(keep, -13.8, -5.9, -10, -3.2), base: 4.2, top: 8.2, roof: "pointed", roofHeight: 4, ...tile },
    // The porch with three arches.
    { outline: box(keep, -19.8, -12, -5.2, 1.6), top: 5, ...stone },
    { outline: box(keep, -20, -11.8, -5.4, 1.8), base: 5, top: 5.6, ...plain("#8f6a55") },
    ...[-4, -1.8, 0.4].map((v) => ({ outline: box(keep, -19.95, -19.8, v - 0.8, v + 0.8), base: 0.2, top: 3.5, ...DARK })),
    // The tower with the red dome.
    { outline: circle(keep, -13.2, -1.2, 3.4), top: 11.4, ...stone },
    { outline: circle(keep, -13.2, -1.2, 3.7), base: 11.4, top: 12.2, ...stone },
    { outline: box(keep, -16.45, -16.25, -2.1, -0.3), base: 6.4, top: 9.6, ...DARK },
    ...round(keep, -13.2, -1.2, [[12.2, 13.6, 3.2], [13.6, 14.8, 2.9], [14.8, 15.8, 2.4], [15.8, 16.6, 1.6]], tile, 8),
    { outline: circle(keep, -13.2, -1.2, 0.5, 6), base: 16.6, top: 18, roof: "pointed", roofHeight: 0.9, ...stone },
    // The stone house with a gable at each end.
    { outline: box(keep, -5.8, 3, -4.9, 5.8), top: 14.2, roof: "gable", roofHeight: 4, ...plain(STONE, TILE) },
    { outline: box(keep, -6.1, -5.8, -0.7, 1.6), base: 7.4, top: 9.8, ...DARK },
    // The round lookout by the sea.
    { outline: circle(keep, 13.6, -2.8, 2, 12), top: 14.4, ...stone },
    { outline: circle(keep, 13.6, -2.8, 2.35, 12), base: 14.4, top: 15.4, ...stone },
    ...teeth(keep, 13.6, -2.8, 2, 15.4),
    ...[[-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ outline: box(keep, 13.6 + x * 1.95 - (x ? 0.1 : 0.4), 13.6 + x * 1.95 + (x ? 0.1 : 0.4), -2.8 + y * 1.95 - (y ? 0.1 : 0.4), -2.8 + y * 1.95 + (y ? 0.1 : 0.4)), base: 10.6, top: 12.6, ...DARK })),
    { outline: circle(keep, 8.6, -8, 1.3), base: 6.9, top: 10.4, roof: "dome", roofHeight: 1.5, ...plain("#aab0b2") },
  ],
});

// The satellite reads the terrace over the beach from the sand below, as a block of 14 m that hides the tower. In the photos its floor is about as high as the road.
const DECK = [[-30.6, 13.1], [-16.2, 12.5], [-16.3, 11.2], [-10.3, 11], [-10.4, 8.1], [3.2, 7.8], [3.2, 9.7], [25.5, 9.3], [25.5, 11.8], [22.1, 11.9], [22.8, 43.6], [21.3, 50.6], [18.1, 55.6], [12.5, 59], [5.5, 61.3], [-3.5, 62], [-11.1, 62], [-18.7, 60.4], [-25.2, 56.6], [-28.3, 52.5], [-29.5, 43.6]];
save({
  id: "w858749015", name: "Terrace of the Torreón del Monje", by: BY,
  shapeSources: [way(858749015), way(1341430858), commons("VistadelTorreondelMonje.jpg"), commons("TorreondelMonje-MDP-ene2015.jpg")],
  notes: "The outline is the map's. The terrace is about as high as the road in the photos, and the pavilion on it has one floor. Both heights are estimated.",
  sections: [
    { outline: DECK.map((p) => keep(...p)), top: 3.5, wall: "#d9d4c8", roofColor: "#b9b4a8", windows: "separate" },
    { outline: [[-11.2, 45.9], [-11.6, 28.2], [4.7, 27.8], [5.2, 45.5]].map((p) => keep(...p)), base: 3.5, top: 7, wall: "#e6e2d6", roofColor: "#a99c8c", windows: "separate" },
  ],
});

// The tower stands at a corner, on the top of the hill. The first side runs to the southeast, along the house, and the second one to the northeast.
const tank = frame([-38.01324, -57.535151], -32.6), PIEDRA = "#ab9c84", rock = plain(PIEDRA), tiles = plain("#4d5358"), TU = -6.25, TV = 7.55;
save({
  id: "w381857412", name: "Torre Tanque", by: BY,
  facts: { height: { value: 47.65, source: "https://www.interpatagonia.com/mardelplata/torre-tanque-mirador-de-mar-del-plata.html", checked: CHECKED } },
  shapeSources: [way(381857411), way(381857412), commons("TorreTanqueMDP1-sep2018.jpg"), commons("Torre Tanque Mar del Plata.jpg")],
  notes: "The outline is the map's. The sidewalk lies 40.75 m above the sea, the lookout 74.75 m and the tip 88.40 m, so the lookout is 34 m up and the whole tower 47.65 m. The house at its foot is estimated from photos. Plain shapes on purpose, without the carved stone.",
  sections: [
    { outline: cut(tank, TU, TV, 4.7, 1.5), top: 32, ...rock },
    // Small windows that climb with the stairs.
    ...[[0, -1], [1, 0], [0, 1], [-1, 0]].flatMap(([x, y]) => [9, 14, 19, 24, 28].map((z) => ({ outline: box(tank, TU + x * 4.72 - (x ? 0.1 : 0.35), TU + x * 4.72 + (x ? 0.1 : 0.35), TV + y * 4.72 - (y ? 0.1 : 0.35), TV + y * 4.72 + (y ? 0.1 : 0.35)), base: z, top: z + 1.4, ...DARK }))),
    // The head stands out on brackets, with a turret at every corner.
    { outline: cut(tank, TU, TV, 5.1, 1.6), base: 32, top: 33, ...rock },
    { outline: cut(tank, TU, TV, 5.6, 1.7), base: 33, top: 38.6, ...rock },
    ...[[0, -1], [1, 0], [0, 1], [-1, 0]].flatMap(([x, y]) => [-2.4, 0, 2.4].map((d) => ({ outline: box(tank, TU + x * 5.62 + y * d - (x ? 0.1 : 0.55), TU + x * 5.62 + y * d + (x ? 0.1 : 0.55), TV + y * 5.62 + x * d - (y ? 0.1 : 0.55), TV + y * 5.62 + x * d + (y ? 0.1 : 0.55)), base: 35, top: 37, ...DARK }))),
    ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [
      { outline: circle(tank, TU + x * 4.8, TV + y * 4.8, 1.2), base: 30.5, top: 40, ...rock },
      { outline: circle(tank, TU + x * 4.8, TV + y * 4.8, 1.35), base: 40, top: 43, roof: "pointed", roofHeight: 3, ...tiles },
    ])),
    { outline: cut(tank, TU, TV, 5, 1.4), base: 38.6, top: 47.65, roof: "pointed", roofHeight: 9.05, ...tiles },
    // The house at its foot, and a small round tower on the other side.
    { outline: box(tank, -10.1, 9.4, -3.4, 2.9), top: 7.6, roof: "gable", roofHeight: 4.2, ...plain(PIEDRA, "#4d5358") },
    { outline: box(tank, 2, 7.4, -3.9, 4.5), top: 8.6, roof: "gable", roofHeight: 4, ...plain("#cfc6b2", "#4d5358") },
    { outline: box(tank, 3.6, 5.6, -4.05, -3.9), top: 2.8, ...plain("#7a4a30") },
    { outline: square(tank, -1.2, -3.2, 0.8), top: 9.6, ...rock },
    { outline: box(tank, -13.7, -9.5, 11, 15.1), top: 4.4, ...rock },
    { outline: circle(tank, -12.6, 13.9, 1.6), top: 6.4, ...rock },
    { outline: circle(tank, -12.6, 13.9, 1.8), base: 6.4, top: 9.6, roof: "pointed", roofHeight: 3.2, ...tiles },
  ],
});

/** A ring moved `d` meters inward, corner by corner. */
const inward = (ring, d) => {
  const way = Math.sign(ring.reduce((n, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return n + x * b - a * y; }, 0)), side = ([x, y], [a, b]) => { const l = hypot(a - x, b - y); return [(-(b - y) / l) * way, ((a - x) / l) * way]; };
  return ring.map((p, i) => { const m = side(ring.at(i - 1), p), n = side(p, ring[(i + 1) % ring.length]), k = d / Math.max(0.5, 1 + m[0] * n[0] + m[1] * n[1]); return [p[0] + (m[0] + n[0]) * k, p[1] + (m[1] + n[1]) * k]; });
};
const BRICK = "#a5604a", BASE = "#d6ccb6", ROOF = "#4b4f57";
/** The plain shape of the hotel and the casino: an arcade in pale stone, brick floors and a steep slate roof around a flat middle. */
const palace = (at, ring, middle) => [
  { outline: ring.map((p) => at(...p)), top: 5.5, wall: BASE, roofColor: BASE, windows: "separate" },
  { outline: inward(ring, 0.6).map((p) => at(...p)), base: 5.5, top: 16, wall: BRICK, roofColor: ROOF, windows: "separate" },
  { outline: inward(ring, 0.3).map((p) => at(...p)), base: 16, top: 16.6, ...plain(BASE) },
  ...[0, 1, 2, 3].map((i) => ({ outline: inward(ring, 0.9 + i * 0.8).map((p) => at(...p)), base: 16.6 + i * 1.1, top: 17.7 + i * 1.1, ...plain(ROOF) })),
  { outline: middle.map((p) => at(...p)), base: 21, top: 21.3, ...plain("#c9c7c0") },
];
// The hotel is a gentle curve along the shore. The first side points to the northeast, to the sea, and the second one runs along the building.
const hotel = frame([-38.006336, -57.541113], 43.2), LONG = [[-20.5, 105.9], [-7.5, 99.2], [-6.4, 101.3], [35.9, 79.7], [34.9, 77.6], [48.3, 70.8], [45.1, 57.6], [36.2, 58.6], [33.7, 45.5], [31.6, 24.7], [40, 24.2], [38.4, -2.1], [38.6, -31.4], [29.6, -32], [31.3, -57.2], [33.2, -66.9], [41.3, -65.2], [45, -79.8], [30.6, -83.5], [31.6, -86.8], [-3.1, -97.2], [-4.1, -94], [-18.8, -98.4], [-23, -84], [-16.7, -82.4], [-20.6, -62.8], [-25.5, -33.6], [-32.2, -34.8], [-35.4, -13.7], [-36.2, 7.1], [-36.2, 36], [-27.2, 35.3], [-24.9, 62.7], [-21.8, 76.9], [-17.9, 88], [-26.5, 91.6]];
save({
  id: "w26150351", name: "NH Gran Hotel Provincial", by: BY,
  shapeSources: [way(26150351), way(1340180612), commons("Hotel Provincial - Mar del Plata.jpg"), commons("Hotel Provincial y Casino, Plaza seca y la Plaza Colón. Vista panorámica desde el Palacio Edén.jpg")],
  notes: "The outline is the map's. The map gives four floors. No source we could open gives a height, so every height is estimated from photos. It stays in plain shapes on purpose, because the work of its architect, Alejandro Bustillo, who died in 1982, is protected. The terraces between its roofs are drawn as one flat roof.",
  sections: [
    ...palace(hotel, LONG, [[-16, 78], [22, 62], [18, 20], [18, -28], [16, -66], [-6, -74], [-14, -30], [-20, 0], [-16, 34]]),
    ...round(hotel, -1.6, 3.6, [[21.3, 23, 12.4], [23, 24.2, 10.5], [24.2, 25, 7.5], [25, 25.4, 4]], plain("#d8d7d2"), 20),
  ],
});
// Its twin across the square is the casino. It isn't on the tour, but the two were made as a pair, so it gets the same plain shape.
const casino = frame([-38.007281, -57.539424], -31.7);
save({
  id: "w1341138105", name: "Casino del Mar", by: BY,
  shapeSources: [way(1341138105), commons("Hotel Provincial y Casino, Plaza seca y la Plaza Colón. Vista panorámica desde el Palacio Edén.jpg")],
  notes: "The outline is the map's. It has the same plain shape as the hotel beside it, by the same architect, Alejandro Bustillo. Every height is estimated from a photo.",
  sections: palace(casino, [[-63.2, 31.7], [-62.5, -34.7], [-53.2, -34.7], [-53.3, -29.6], [-9.7, -29.3], [-9.7, -35.1], [19.5, -35.4], [19.6, -29.6], [65.3, -30.5], [64.9, 30.8]], [[-48, 18], [-48, -15], [50, -16], [50, 17]]),
});

// A round iron tower in red and white bands. It comes to the middle a little with every band.
const light = frame([-38.091707, -57.544916], -32.2), RED = plain("#a92f34"), PALE = plain("#eeebe4"), DEEP = plain("#6f2029");
const band = (base, top, r0, r1, look) => round(light, 0, 0, [0, 1, 2].map((i) => [base + ((top - base) * i) / 3, base + ((top - base) * (i + 1)) / 3, r0 + ((r1 - r0) * (i + 0.5)) / 3]), look);
save({
  id: "w488587588", name: "Faro Punta Mogotes", by: BY,
  facts: { height: { value: 35.5, source: "https://www.interpatagonia.com/mardelplata/faro-punta-mogotes-historia-y-memoria.html", checked: CHECKED } },
  shapeSources: [way(488587588), commons("Faro Punta Mogotes 2020.jpg"), commons("FaroMDP-0005.jpg")],
  notes: "The outline is the map's. The tower is 35.5 m tall, as published. Where each band begins, and how wide the tower is there, is read from a photo.",
  sections: [
    ...band(0, 6.7, 4.7, 4.1, PALE), ...band(6.7, 11.6, 4, 3.3, RED), ...band(11.6, 16.7, 3.2, 2.9, PALE), ...band(16.7, 21.6, 2.8, 2.4, RED), ...band(21.6, 26.5, 2.35, 2, PALE),
    ...round(light, 0, 0, [[26.5, 27.6, 1.95], [27.6, 28.2, 2.6]], DEEP),
    { outline: circle(light, 0, 0, 1.9, 16), base: 28.2, top: 30.3, ...RED },
    { outline: circle(light, 0, 0, 1.95, 12), base: 30.3, top: 33.2, ...plain("#b9cdd2") },
    { outline: circle(light, 0, 0, 2, 16), base: 33.2, top: 34.6, roof: "dome", roofHeight: 1.3, ...plain("#b5563f") },
    { outline: circle(light, 0, 0, 0.35, 8), base: 34.5, top: 35.5, ...plain("#b5563f") },
  ],
});

// Pieces of these buildings that the map draws a second time. Remember where they were, so every other building keeps its look.
const own = new Set(["w1387121065", "w1387121066", "w1338991089", "w1341430858", "w381857411", "w1340594064", "w1340180612", "w1340180613"]), map = join(folder, "scene.json"), scene = JSON.parse(readFileSync(map, "utf8")), gone = [...(scene.gone ?? [])], left = new Set(gone);
let at = -1;
scene.buildings = scene.buildings.filter(([id]) => { do at++; while (left.has(at)); if (own.has(id)) gone.push(at); return !own.has(id); });
if (gone.length) scene.gone = gone.sort((a, b) => a - b);
scene.parts = scene.parts.filter((p) => !own.has(p[9]));
writeFileSync(map, JSON.stringify(scene));
drawGrounds(folder, save, "mar-del-plata-grounds.json", "Mar del Plata");

// The map has the tower's name on a part of the house, so the whole building gets it.
const known = join(folder, "facts.json"), facts = JSON.parse(readFileSync(known, "utf8"));
facts.w381857412 = { ...facts.w381857412, name: "Torre Tanque", use: "attraction", wikidata: "Q21059969" };
facts.w26150351 = { ...facts.w26150351, architect: "Alejandro Bustillo" };
writeFileSync(known, JSON.stringify(facts));

// `npm run new` puts back the map's own count of people, so the one of the 2022 census goes in again.
const about = join(folder, "place.json"), people = 667082;
writeFileSync(about, readFileSync(about, "utf8").replace(/"population": \d+/, `"population": ${people}`).replace(/"populationSource": "[^"]*"/, '"populationSource": "https://www.argentina.gob.ar/pais/poblacion/centros"').replace(/has about [\d,]+ people/, `has about ${people.toLocaleString("en-US")} people`));
