// The landmarks of La Plata in simple shapes: the cathedral, the Palacio Municipal, the La Plata Museum, the Pasaje Dardo Rocha and the Casa de Gobierno, and every open sports ground that the map calls a stadium in the same plain way.
//   node site/scripts/art/la-plata.mjs places/ar/la-plata
// Run it again after the place is built again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { drawGrounds } from "./football-grounds.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-29";
if (!folder) throw new Error("Say which place: node site/scripts/art/la-plata.mjs places/ar/la-plata");
const { cos, sin, PI } = Math, six = (n) => Math.round(n * 1e6) / 1e6, commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_"))}`;
/** Spots in meters along a building's own two sides, as [latitude, longitude]. `turn` says how many degrees its first side points away from east, toward north. */
const frame = ([lat, lon], turn) => { const a = cos((turn * PI) / 180), b = sin((turn * PI) / 180); return (u, v) => [six(lat + (u * b + v * a) / METERS), six(lon + (u * a - v * b) / (METERS * cos((lat * PI) / 180)))]; };
const box = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const square = (at, u, v, half) => box(at, u - half, u + half, v - half, v + half);
const circle = (at, u, v, r, n = 8) => Array.from({ length: n }, (_, i) => at(u + r * cos(((i + 0.5) / n) * 2 * PI), v + r * sin(((i + 0.5) / n) * 2 * PI)));
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };
const plain = (wall, roofColor = wall) => ({ wall, roofColor, windows: "none" });
/** A steep French roof as a few steps that go in, with a flat top. */
const mansard = (at, u0, u1, v0, v1, base, rise, look, deep = 2.4, steps = 4) => Array.from({ length: steps }, (_, i) => { const d = (deep * (i + 0.5)) / steps; return { outline: box(at, u0 + d, u1 - d, v0 + d, v1 - d), base: base + (rise * i) / steps, top: base + (rise * (i + 1)) / steps, ...look }; });

// The front looks northeast, over Plaza Moreno. The first side runs along the front, to the southeast, and the second one points to the plaza.
const cathedral = frame([-34.922806, -57.956083], -42.3), BRICK = "#a8644c", STONE = "#cbb99e", brick = { wall: BRICK, roofColor: "#7f7f7c", windows: "none" }, stone = plain(STONE), SPIRE = plain("#8a7261"), DARK = plain("#3d3d42"), AXIS = -0.3;
const pair = (draw) => [-1, 1].flatMap(draw);
/** The rose window as a stack of strips: its foot, width and height. */
const rose = Array.from({ length: 6 }, (_, i) => { const z = -4.5 + i * 1.5; return [31 + z, 2 * Math.sqrt(4.7 ** 2 - (z + 0.75) ** 2), 1.5]; });
save({
  id: "w119950663", name: "Catedral de La Plata", by: BY,
  facts: { height: { value: 111.7, source: "https://sedici.unlp.edu.ar/handle/10915/200933", checked: CHECKED } },
  shapeSources: ["https://www.openstreetmap.org/way/119950663", commons("Catedral Ciudad de La Plata.JPG"), commons("Catedral de la Ciudad de La Plata.jpg")],
  notes: "The outline is the map's. The two towers rise 111.7 m above the square, as a record of the National University of La Plata says. Every other height is estimated, from the map's own estimates and photos. The pinnacles, windows and doors are plain pieces, and there are fewer of them.",
  sections: [
    { outline: box(cathedral, -21.3, 20.7, -50, 37), top: 27, ...brick },
    { outline: circle(cathedral, AXIS, -50.3, 14.6, 14), top: 24, roof: "pointed", roofHeight: 4, ...brick },
    ...pair((s) => [[15.3], [22.8], [30.3], [-42.2], [-50.5]].map(([v]) => ({ outline: square(cathedral, AXIS + s * 21.4, v, 1.4), top: 33, roof: "pointed", roofHeight: 6, ...plain(BRICK, STONE) }))),
    ...pair((s) => [15.3, 22.8, 30.3].map((v) => ({ outline: box(cathedral, AXIS + s * 21.05 - 0.12, AXIS + s * 21.05 + 0.12, v + 2.4, v + 5.1), base: 8, top: 22, ...DARK }))),
    { outline: box(cathedral, -9.3, 8.7, -50.4, 46), top: 50, roof: "gable", roofHeight: 10, ...brick },
    // Tall narrow windows, high on the nave.
    ...pair((s) => [-45, -38, -31, 1, 8, 15, 22, 29].map((v) => ({ outline: box(cathedral, AXIS + s * 9.05 - 0.15, AXIS + s * 9.05 + 0.15, v - 1.1, v + 1.1), base: 29, top: 38, ...DARK }))),
    { outline: circle(cathedral, AXIS, -50.4, 8.9, 12), top: 50, roof: "pointed", roofHeight: 10, ...brick },
    { outline: box(cathedral, -28.8, 28.2, -22.3, -4.3), top: 50, roof: "gable", roofHeight: 10, ...brick },
    ...pair((s) => [
      { outline: circle(cathedral, AXIS + s * 27, -13.3, 8.7, 12), top: 42, roof: "pointed", roofHeight: 7, ...brick },
      // The four chapels where the arms of the cross meet the nave.
      ...[4.4, -30.9].map((v) => ({ outline: circle(cathedral, AXIS + s * 22.8, v, 4.6), top: 42, roof: "pointed", roofHeight: 12, ...brick })),
    ]),
    // The tower where the nave and the arms cross.
    { outline: circle(cathedral, AXIS, -13.3, 9), base: 38, top: 56, ...brick },
    { outline: circle(cathedral, AXIS, -13.3, 5.8), base: 56, top: 66, ...stone, windows: "separate" },
    { outline: circle(cathedral, AXIS, -13.3, 5), base: 66, top: 90, roof: "pointed", roofHeight: 24, ...SPIRE },
    ...Array.from({ length: 8 }, (_, i) => ({ outline: circle(cathedral, AXIS + 7.6 * cos((i * PI) / 4), -13.3 + 7.6 * sin((i * PI) / 4), 0.9, 6), base: 56, top: 66, roof: "pointed", roofHeight: 5, ...stone })),
    // The front between the towers: a gallery, a gable and three doors.
    { outline: box(cathedral, -14, 13.4, 36.2, 48.2), top: 46, ...brick },
    { outline: box(cathedral, -14, 13.4, 47.4, 48.6), base: 45, top: 50, ...stone },
    { outline: box(cathedral, -7.1, 6.5, 44, 48.4), base: 50, top: 62, roof: "gable", roofHeight: 12, ridge: "short", ...stone },
    ...[-7.4, 6.8].map((u) => ({ outline: square(cathedral, u, 47.6, 1.1), top: 58, roof: "pointed", roofHeight: 8, ...stone })),
    ...rose.map(([z, wide, tall]) => ({ outline: box(cathedral, AXIS - wide / 2, AXIS + wide / 2, 48.2, 48.5), base: z, top: z + tall, ...plain("#6d5d57") })),
    ...pair((s) => ({ outline: box(cathedral, AXIS + s * 10.6 - 1.3, AXIS + s * 10.6 + 1.3, 48.2, 48.5), base: 22, top: 38, ...DARK })),
    { outline: box(cathedral, -6.8, 6.2, 48.2, 50.6), top: 21, roof: "gable", roofHeight: 10, ridge: "short", ...stone },
    { outline: box(cathedral, -2.8, 2.2, 50.6, 50.8), top: 9.5, ...DARK },
    ...pair((s) => [
      { outline: box(cathedral, AXIS + s * 10.6 - 2.7, AXIS + s * 10.6 + 2.7, 48.2, 49.8), top: 14, roof: "gable", roofHeight: 6, ridge: "short", ...stone },
      { outline: box(cathedral, AXIS + s * 10.6 - 1.4, AXIS + s * 10.6 + 1.4, 49.8, 50), top: 6.5, ...DARK },
    ]),
    // The two towers.
    ...pair((s) => { const u = AXIS + s * 19.5, v = 43.2; return [
      { outline: square(cathedral, u, v, 5.4), top: 45, ...brick },
      ...[[2, 9, 14], [21, 40, 11]].flatMap(([a, b, w]) => [[0, 1], [s, 0]].map(([x, y]) => ({ outline: box(cathedral, u + x * 5.4 - (x ? 0.2 : w / 10), u + x * 5.4 + (x ? 0.2 : w / 10), v + y * 5.4 - (y ? 0.2 : w / 10), v + y * 5.4 + (y ? 0.2 : w / 10)), base: a, top: b, ...DARK }))),
      ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [
        { outline: circle(cathedral, u + x * 4.9, v + y * 4.9, 2.1), top: 48, ...brick },
        { outline: circle(cathedral, u + x * 4.9, v + y * 4.9, 1.7), base: 48, top: 63, roof: "pointed", roofHeight: 9, ...stone },
        { outline: circle(cathedral, u + x * 3.3, v + y * 3.3, 1, 6), base: 68, top: 84, roof: "pointed", roofHeight: 8, ...stone },
      ])),
      { outline: square(cathedral, u, v, 5.7), base: 45, top: 47, ...stone },
      { outline: square(cathedral, u, v, 4.3), base: 47, top: 69, ...stone },
      { outline: circle(cathedral, u, v, 4), base: 69, top: 83, ...stone },
      // Two tall openings on every side, and one above them.
      ...[[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([x, y]) => [[-1.6, 49, 65, 4.3], [1.6, 49, 65, 4.3], [0, 71, 80, 3.75]].map(([d, base, top, far]) => ({ outline: box(cathedral, u + x * far + y * d - (x ? 0.15 : 0.8), u + x * far + y * d + (x ? 0.15 : 0.8), v + y * far + x * d - (y ? 0.15 : 0.8), v + y * far + x * d + (y ? 0.15 : 0.8)), base, top, ...DARK }))),
      { outline: circle(cathedral, u, v, 3.7), base: 83, top: 111.7, roof: "pointed", roofHeight: 28.7, ...SPIRE },
    ]; }),
  ],
});

// The front looks southwest, over Plaza Moreno toward the cathedral. The first side runs along the front, to the southeast, and the second one points away from the square.
const hall = frame([-34.92005, -57.953064], -42.7), WHITE = "#e4e4e2", SLATE = "#45474d", white = { wall: WHITE, roofColor: "#a9aaa8", windows: "separate" }, trim = plain("#efefec"), slate = plain(SLATE);
save({
  id: "r11309986", name: "Palacio Municipal", by: BY,
  shapeSources: ["https://www.openstreetmap.org/relation/11309986", commons("Municipalidad de La Plata VII - Plano general.JPG"), commons("Muni tras.jpg"), commons("Municipio y Plaza Moreno de La Plata Argentina visto desde la torre de la Catedral.jpg")],
  notes: "The outline is the map's. No source we could open gives a height, so every height is estimated from photos, with the width of the front as the measure. The map's own 8 m is less than two of its floors.",
  sections: [
    ...pair((s) => [
      // A link, a pavilion at each corner, and a wing toward the back.
      { outline: box(hall, s * 24.8 - 12, s * 24.8 + 12, -20, -7.5), top: 14, ...white },
      { outline: box(hall, s * 34.8 - 10, s * 34.8 + 10, -11.5, 12), top: 14, ...white },
      { outline: box(hall, s * 41 - 4.8, s * 41 + 4.8, -21, -11.5), top: 16, ...white },
      { outline: box(hall, s * 34.8 - 11, s * 34.8 + 11, 12, 21), top: 15, ...white },
      { outline: box(hall, s * 41 - 5, s * 41 + 5, -21.2, -11.3), base: 16, top: 16.8, ...trim },
      { outline: box(hall, s * 41 - 4, s * 41 + 4, -20.2, -12.3), base: 16.8, top: 20, roof: "pointed", roofHeight: 3, ...slate },
      { outline: circle(hall, s * 41, -16.3, 0.2, 6), base: 19, top: 25, ...slate },
      { outline: box(hall, s * 34.8 - 9, s * 34.8 + 9, 13, 20), base: 15, top: 18, roof: "gable", roofHeight: 3, ...slate },
    ]),
    // The middle, with the Golden Hall in a half circle toward the garden.
    { outline: box(hall, -13.3, 13.2, -27, 7), top: 18, ...white },
    { outline: box(hall, -13.6, 13.5, -27.3, -20), base: 18, top: 19, ...trim },
    { outline: box(hall, -12.4, 12.4, -26, 3), base: 18, top: 22.5, roof: "gable", roofHeight: 4.5, ...slate },
    { outline: circle(hall, 0, 8, 13.4, 20), top: 7, ...white },
    { outline: circle(hall, 0, 7.5, 9.6, 20), base: 7, top: 19, ...white },
    { outline: circle(hall, 0, 7.5, 8.8, 20), base: 19, top: 22, roof: "pointed", roofHeight: 3, ...slate },
    ...pair((s) => ({ outline: box(hall, s * 8.8 - 1.3, s * 8.8 + 1.3, -27.15, -27), base: 1, top: 5, ...DARK })),
    // The clock tower.
    { outline: box(hall, -4.5, 4.5, -36, -27), top: 19, ...white },
    { outline: box(hall, -4.8, 4.8, -36.3, -27), base: 19, top: 20, ...trim },
    { outline: box(hall, -1.6, 1.6, -36.15, -36), base: 0.5, top: 5, ...DARK },
    { outline: box(hall, -1.7, 1.7, -36.15, -36), base: 8, top: 15.5, ...DARK },
    { outline: square(hall, 0, -31.2, 3.7), base: 20, top: 38, ...white, windows: "none" },
    ...[-1.7, 0, 1.7].map((u) => ({ outline: box(hall, u - 0.45, u + 0.45, -35.05, -34.9), base: 27, top: 30, ...DARK })),
    { outline: square(hall, 0, -31.2, 4.1), base: 31.5, top: 32.2, ...trim },
    ...[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => ({ outline: box(hall, x * 3.75 - (x ? 0.1 : 1.3), x * 3.75 + (x ? 0.1 : 1.3), -31.2 + y * 3.75 - (y ? 0.1 : 1.3), -31.2 + y * 3.75 + (y ? 0.1 : 1.3)), base: 33.4, top: 36, ...plain("#7f97a3") })),
    { outline: square(hall, 0, -31.2, 4.2), base: 38, top: 39, ...trim },
    { outline: circle(hall, 0, -31.2, 3.5), base: 39, top: 45, roof: "dome", roofHeight: 5, ...slate },
    { outline: circle(hall, 0, -31.2, 1), base: 44.5, top: 49, roof: "pointed", roofHeight: 2, ...slate },
    { outline: circle(hall, 0, -31.2, 0.18, 6), base: 48, top: 55, ...slate },
  ],
});

// The front looks northwest. The first side runs from the front to the back, and the second one along the building.
const museum = frame([-34.909031, -57.935345], -43.9), CREAM = "#e0d6b8", cream = { wall: CREAM, roofColor: "#b9b2a0", windows: "separate" }, bare = plain(CREAM, "#c9c0a6"), M = -3.9;
save({
  id: "w23592480", name: "Museo de La Plata", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/23592480", commons("La Plata Museum Facade.JPG"), commons("Monumento Histórico Nacional Museo de Ciencias Naturales de La Plata.jpg"), commons("Museo Cs. Naturales.JPG"), commons("MLPatrás1.jpg")],
  notes: "The outline is the map's. No source we could open gives a height, so every height is estimated from photos. The roof behind the front is a guess, and the two saber-toothed cats on the stairs are simple blocks.",
  sections: [
    { outline: [[-25.9, 41.2], [-26.5, 13], [-25.9, -20.1], [-23, -46.1], [-18.1, -55.8], [-9.3, -63.5], [3.9, -65.8], [17.5, -56], [25.5, -39.4], [24.9, 38.7], [17, 56.9], [4, 64.1], [-8.7, 63.6], [-18.7, 54.9]].map((p) => museum(...p)), top: 11.5, ...cream },
    { outline: box(museum, -19, 18, -42, 40), base: 11.5, top: 15, ...cream },
    { outline: box(museum, -4, 4, -30, -14), base: 15, top: 16.6, roof: "gable", roofHeight: 1.4, ...plain("#aab7ba") },
    { outline: box(museum, -4, 4, 6, 28), base: 15, top: 16.6, roof: "gable", roofHeight: 1.4, ...plain("#aab7ba") },
    { outline: circle(museum, -13, M, 6.5, 16), base: 15, top: 19, roof: "dome", roofHeight: 2.5, ...plain(CREAM, "#aab7ba") },
    { outline: box(museum, 24, 27, -10.5, 7.5), top: 15.5, ...cream },
    // The stairs, wide at the foot.
    ...[0.6, 1.2, 1.8, 2.4].map((top, i) => ({ outline: box(museum, -43 + i * 1.3, -36, M - 11, M + 11), base: i ? top - 0.6 : 0, top, ...plain("#b3a79a") })),
    ...pair((s) => [
      { outline: box(museum, -43, -37, M + s * 12.4 - 1.5, M + s * 12.4 + 1.5), top: 3, ...plain("#d2c8ad") },
      { outline: box(museum, -42.4, -38.6, M + s * 12.4 - 0.55, M + s * 12.4 + 0.55), base: 3, top: 4.1, ...plain("#a8734f") },
      { outline: box(museum, -42.8, -41.6, M + s * 12.4 - 0.5, M + s * 12.4 + 0.5), base: 3, top: 5, ...plain("#a8734f") },
    ]),
    // The porch: six columns under a gable.
    { outline: box(museum, -37, -25, M - 11, M + 11), top: 2.4, ...bare },
    { outline: box(museum, -31.5, -25, M - 10.6, M + 10.6), base: 2.4, top: 14, ...bare },
    ...[-5, 0, 5].map((v) => ({ outline: box(museum, -31.65, -31.5, M + v - 1.4, M + v + 1.4), base: 2.4, top: 7, ...DARK })),
    ...Array.from({ length: 6 }, (_, i) => M - 9.75 + i * 3.9).flatMap((v) => [
      { outline: circle(museum, -35.6, v, 0.8), base: 2.4, top: 12.8, ...plain("#ebe2c8") },
      { outline: square(museum, -35.6, v, 1), base: 12.8, top: 14, ...plain("#ebe2c8") },
    ]),
    { outline: box(museum, -36.8, -25, M - 11, M + 11), base: 14, top: 16.4, ...bare },
    { outline: box(museum, -37.4, -25, M - 11.7, M + 11.7), base: 16.4, top: 21, roof: "gable", roofHeight: 4.2, ridge: "short", ...bare },
  ],
});

// The long front looks southeast, over Plaza San Martín. The first side points to the square, and the second one runs along the front.
const passage = frame([-34.914064, -57.949588], -41.4), PLASTER = "#d3c8b4", old = { wall: PLASTER, roofColor: "#8f8c86", windows: "separate" }, light = plain("#ddd3c0"), blue = plain("#4a5160", "#6b6f78");
save({
  id: "w23102951", name: "Pasaje Dardo Rocha", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/23102951", commons("Pasaje dardo Rocha.jpg"), commons("Pasaje Dardo Rocha - La Plata.jpg")],
  notes: "The outline is the map's. No source we could open gives a height, so every height is estimated from two photos of the front. The glass roof of the hall inside is placed by estimate.",
  sections: [
    { outline: box(passage, -24.6, 24.5, -59.4, 58.8), top: 15, ...old },
    { outline: box(passage, -24.9, 24.9, -59.7, 59.1), base: 15, top: 15.8, ...light },
    ...mansard(passage, 10, 24.5, -59.4, 58.8, 15.8, 5, blue),
    ...mansard(passage, -24.6, -10, -59.4, 58.8, 15.8, 5, blue),
    ...[[-59.4, -46], [45.4, 58.8]].flatMap(([a, b]) => mansard(passage, -10.5, 10.5, a, b, 15.8, 5, blue)),
    { outline: box(passage, -7, 7, -42.5, 42.5), base: 15, top: 19, roof: "gable", roofHeight: 2.6, ...plain(PLASTER, "#a9b6b9") },
    // Windows in the roof, in light frames.
    ...Array.from({ length: 9 }, (_, i) => 15.2 + i * 4.8).flatMap((v) => pair((s) => ({ outline: box(passage, 21.6, 24.3, s * v - 0.8, s * v + 0.8), base: 15.8, top: 18.6, roof: "gable", roofHeight: 0.8, ridge: "long", ...light }))),
    // The middle stands forward, with columns and a taller roof.
    { outline: box(passage, 14, 27.6, -11, 10.3), top: 15.6, ...old },
    { outline: box(passage, 27.6, 28.8, -11, 10.3), top: 7.4, ...light },
    { outline: box(passage, 27.6, 29, -11.2, 10.5), base: 14, top: 16.4, ...light },
    ...Array.from({ length: 6 }, (_, i) => -10.1 + i * 3.9).map((v) => ({ outline: circle(passage, 28.3, v, 0.42), base: 7.4, top: 14, ...light })),
    ...Array.from({ length: 5 }, (_, i) => -8.15 + i * 3.9).map((v) => ({ outline: box(passage, 28.8, 28.95, v - 1.2, v + 1.2), top: 4.6, ...DARK })),
    { outline: box(passage, 28.8, 32.2, -11, 10.3), base: 5.3, top: 5.7, ...DARK },
    ...mansard(passage, 12.5, 28.6, -10.8, 10.1, 16.4, 8.5, blue, 3.4, 5),
    ...Array.from({ length: 5 }, (_, i) => -8.15 + i * 3.9).map((v) => ({ outline: box(passage, 25.2, 28.4, v - 1, v + 1), base: 16.4, top: 20.2, roof: "gable", roofHeight: 1, ridge: "long", ...light })),
  ],
});

// The front looks southwest, over Plaza San Martín. The first side runs along the front, to the southeast, and the second one points to the back.
const house = frame([-34.914446, -57.946926], -42), BUFF = "#cdb8a2", buff = { wall: BUFF, roofColor: "#8f8a86", windows: "separate" }, pale = plain("#ddd3c2");
save({
  id: "r19835072", name: "Casa de Gobierno de la Provincia de Buenos Aires", by: BY,
  shapeSources: ["https://www.openstreetmap.org/relation/19835072", commons("Casa de Gobierno de Buenos Aires - frente.JPG"), commons("Casa Gob 1.jpg")],
  notes: "The outline is the map's. The map gives 20 m, but two photos, measured by the width of the front, suggest a little more, so the middle is 22.5 m with its roof. Every height is an estimate. The brick and stone stripes are one plain color.",
  sections: [
    // Three sides around the garden, and the middle toward the square.
    { outline: box(house, -36.5, 36.5, -27.5, -18.5), top: 12.5, ...buff },
    { outline: box(house, -43.5, 43.5, -11.5, -2.5), top: 12.5, ...buff },
    ...[-7.5, 7.5].map((u) => ({ outline: box(house, u - 2.5, u + 2.5, -18.5, -11.5), top: 12, ...buff })),
    ...pair((s) => [
      { outline: box(house, s * 35 - 8.5, s * 35 + 8.5, -20.5, -11.5), top: 12.5, ...buff },
      { outline: box(house, s * 30 - 6.5, s * 30 + 6.5, -2.5, 27.5), top: 12.5, ...buff },
      { outline: box(house, s * 40 - 3.5, s * 40 + 3.5, 13.5, 27.5), top: 12.5, ...buff },
      ...mansard(house, s * 24.2 - 11.8, s * 24.2 + 11.8, -27.3, -18.7, 12.5, 3, slate, 1.6, 3),
      ...mansard(house, s * 30 - 6.5, s * 30 + 6.5, -2.5, 27.5, 12.5, 3, slate, 1.6, 3),
      // A tower with a round roof at every corner.
      ...[-24, 23.9].flatMap((v) => [
        { outline: square(house, s * 40, v, 3.7), top: 16, ...buff },
        { outline: square(house, s * 40, v, 4), base: 16, top: 16.8, ...pale },
        { outline: circle(house, s * 40, v, 3.5, 12), base: 16.8, top: 21.5, roof: "dome", roofHeight: 4, ...slate },
        { outline: circle(house, s * 40, v, 0.3, 6), base: 21.2, top: 25, roof: "pointed", roofHeight: 1.5, ...slate },
      ]),
    ]),
    { outline: box(house, -12.5, 12.5, -33.5, -18.5), top: 17, ...buff },
    { outline: box(house, -12.9, 12.9, -33.9, -18.1), base: 17, top: 18, ...pale },
    ...mansard(house, -12.3, 12.3, -33.3, -18.7, 18, 4.5, slate, 3.2, 5),
    ...pair((s) => ({ outline: square(house, s * 11.8, -32.8, 0.7), base: 18, top: 23.5, ...pale })),
    // The porch: three arches, and columns above them under a low gable.
    { outline: box(house, -7.5, 7.5, -39, -33.5), top: 6.5, ...pale },
    ...[-4.5, 0, 4.5].map((u) => ({ outline: box(house, u - 1.1, u + 1.1, -39.15, -39), base: 0.4, top: 4.8, ...DARK })),
    ...[-6.7, -4.9, -2.2, 2.2, 4.9, 6.7].map((u) => ({ outline: circle(house, u, -38.2, 0.45), base: 6.5, top: 14, ...pale })),
    { outline: box(house, -7.7, 7.7, -39.1, -33.5), base: 14, top: 15.6, ...pale },
    { outline: box(house, -7.7, 7.7, -39.1, -33.5), base: 15.6, top: 18.6, roof: "gable", roofHeight: 2.8, ridge: "short", ...pale },
    { outline: circle(house, 0, -26, 0.15, 6), base: 22, top: 29, ...plain("#8c8f92") },
  ],
});

drawGrounds(folder, save, "la-plata-grounds.json", "La Plata");

// The map names the museum with a point inside it, so its building has no name of its own.
const known = join(folder, "facts.json"), facts = JSON.parse(readFileSync(known, "utf8"));
facts.w23592480 = { ...facts.w23592480, name: "Museo de La Plata", use: "museum", wikidata: "Q1798541" };
writeFileSync(known, JSON.stringify(facts));

// `npm run new` puts back the map's own count of people, which is of one part of the city, so the one of the 2022 census goes in again.
const about = join(folder, "place.json"), people = 768470;
writeFileSync(about, readFileSync(about, "utf8").replace(/"population": \d+/, `"population": ${people}`).replace(/"populationSource": "[^"]*"/, '"populationSource": "https://www.argentina.gob.ar/pais/poblacion/centros"').replace(/has about [\d,]+ people/, `has about ${people.toLocaleString("en-US")} people`));
