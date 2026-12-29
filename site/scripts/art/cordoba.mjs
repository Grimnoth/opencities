// The landmarks of Córdoba: the cathedral, the Capuchin Church and the Church of the Society of Jesus in simple shapes, plain models of the Faro del Bicentenario and the Arco de Córdoba, and every football ground in the same plain way.
//   node site/scripts/art/cordoba.mjs places/ar/cordoba
// Run it again after the place is built again.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { drawGrounds } from "./football-grounds.mjs";
import { glb, round, shape } from "./tools.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-28", OURS = "https://github.com/william-wei-zhu/opencities";
if (!folder) throw new Error("Say which place: node site/scripts/art/cordoba.mjs places/ar/cordoba");
const { cos, sin, PI, hypot } = Math, six = (n) => Math.round(n * 1e6) / 1e6, commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_"))}`;
/** Spots in meters along a building's own two sides, as [latitude, longitude]. `east` and `north` say where its first side points. */
const frame = ([lat, lon], east, north) => { const l = hypot(east, north), [a, b] = [east / l, north / l]; return (u, v) => [six(lat + (u * b + v * a) / METERS), six(lon + (u * a - v * b) / (METERS * cos((lat * PI) / 180)))]; };
const box = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const square = (at, u, v, half) => box(at, u - half, u + half, v - half, v + half);
const circle = (at, u, v, r, n = 16) => Array.from({ length: n }, (_, i) => at(u + r * cos(((i + 0.5) / n) * 2 * PI), v + r * sin(((i + 0.5) / n) * 2 * PI)));
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };

// The front looks east, over Plaza San Martín. The first side runs from the back to the front.
const cathedral = frame([-31.416674, -64.184673], 67.8, -24.6), CREAM = "#dcc4a6", CLAY = "#a5674c", RUBBLE = "#a98a70", MID = -8.8, PALE = { wall: CREAM, roofColor: "#d3ba9b", windows: "none" };
save({
  id: "w1149552632", name: "Catedral de Córdoba", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/1149552632", commons("535 B catedral de la ciudad de cordoba.JPG"), commons("2011.10.19.191943 Catedral Córdoba Argentina.jpg")],
  notes: "The outline is the map's. No source we could open gives a height, so every height, the towers and the dome are estimated from photos.",
  sections: [
    { outline: [[-48.4, -11.7], [19.4, -36.3], [30.7, -2.4], [16.8, 2.6], [19.5, 10], [14.1, 11.9], [11.4, 4.4], [8.9, 5.3], [7.1, 0.3], [-5, 4.7], [-0.4, 17.4], [-6.4, 19.5], [-9.5, 11], [-12.4, 12.1], [-9.4, 20.2], [-33.6, 29]].map(([x, y]) => [six(-31.416674 + y / METERS), six(-64.184673 + x / (METERS * cos((31.416674 * PI) / 180)))]), top: 7, wall: CREAM, roofColor: CLAY, windows: "separate" },
    { outline: box(cathedral, -41, 24, MID - 7.5, MID + 7.5), top: 17, roof: "gable", roofHeight: 4, wall: RUBBLE, roofColor: CLAY, windows: "none" },
    { outline: box(cathedral, -22, -8, MID - 15, MID + 15), top: 17, roof: "gable", roofHeight: 4, wall: RUBBLE, roofColor: CLAY, windows: "none" },
    { outline: box(cathedral, 22.5, 30, MID - 11.4, MID + 11.4), top: 13, ...PALE },
    { outline: box(cathedral, 22.5, 30.4, MID - 4.4, MID + 4.4), top: 17.5, roof: "gable", roofHeight: 3.5, ridge: "short", ...PALE },
    ...[-7.8, 7.8].flatMap((d) => [
      { outline: square(cathedral, 26.2, MID + d, 3.7), top: 16.5, ...PALE },
      { outline: square(cathedral, 26.2, MID + d, 4.1), base: 16.5, top: 17.2, ...PALE },
      { outline: square(cathedral, 26.2, MID + d, 3.2), base: 17.2, top: 23, ...PALE, windows: "separate" },
      { outline: square(cathedral, 26.2, MID + d, 3.6), base: 23, top: 23.7, ...PALE },
      { outline: circle(cathedral, 26.2, MID + d, 3.2, 8), base: 23.7, top: 27, roof: "dome", roofHeight: 3, ...PALE },
      { outline: circle(cathedral, 26.2, MID + d, 1, 8), base: 26.6, top: 31, roof: "pointed", roofHeight: 1.4, ...PALE },
    ]),
    { outline: square(cathedral, -15, MID, 7.6), top: 19, ...PALE },
    { outline: circle(cathedral, -15, MID, 7, 8), base: 19, top: 23, ...PALE, windows: "separate" },
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ outline: circle(cathedral, -15 + i * 6, MID + j * 6, 1.3, 8), base: 19, top: 26, roof: "dome", roofHeight: 1.2, ...PALE })),
    { outline: circle(cathedral, -15, MID, 6.7), base: 23, top: 30.5, roof: "dome", roofHeight: 6.5, ...PALE },
    { outline: circle(cathedral, -15, MID, 1.9, 8), base: 29.8, top: 34, roof: "dome", roofHeight: 1.6, ...PALE },
    { outline: circle(cathedral, -15, MID, 0.4, 6), base: 33.6, top: 36.5, roof: "pointed", roofHeight: 2, ...PALE },
  ],
});

// The front looks south. The first side runs from left to right as one faces it.
const capuchins = frame([-31.424289, -64.185713], 20, -6.5), BRICK = "#a9674f", STONE = "#b9a98d", SLATE = "#5d5a58", AXIS = -2.8, stone = { wall: STONE, roofColor: "#a39478", windows: "none" };
save({
  id: "w1356799523", name: "Iglesia de los Capuchinos", by: BY,
  facts: { height: { value: 70, source: "https://www.cronista.com/clase/break/cordoba-la-misteriosa-historia-de-la-iglesia-de-los-capuchinos-con-figuras-infernales-escondidas-en-las-cupulas", checked: CHECKED } },
  shapeSources: ["https://www.openstreetmap.org/way/1356799523", commons("Detalle de la fachada y torres.JPG"), commons("Convento Los Capuchinos desde calle Bs. As. esq. Ob. Oro - panoramio.jpg")],
  notes: "A newspaper gives 70 m for the tower with the spire and 40 m for the one without. The outline is the map's. The other heights, the steps of the towers and the colors are estimated from photos.",
  sections: [
    { outline: box(capuchins, AXIS - 10.4, AXIS + 10.4, -24, 20), top: 14, wall: BRICK, roofColor: SLATE, windows: "separate" },
    { outline: box(capuchins, AXIS - 5.6, AXIS + 5.6, -26, 22), top: 27, roof: "gable", roofHeight: 7, wall: BRICK, roofColor: SLATE, windows: "separate" },
    { outline: box(capuchins, AXIS - 14.6, AXIS + 15, -5, 5), top: 27, roof: "gable", roofHeight: 7, wall: BRICK, roofColor: SLATE, windows: "separate" },
    { outline: circle(capuchins, AXIS - 1, 22, 9, 10), top: 15, roof: "pointed", roofHeight: 4, wall: BRICK, roofColor: SLATE, windows: "separate" },
    { outline: circle(capuchins, AXIS, 21, 5.6, 8), top: 26, roof: "pointed", roofHeight: 6, wall: BRICK, roofColor: SLATE, windows: "separate" },
    { outline: box(capuchins, AXIS - 10.4, AXIS + 10.4, -30.4, -23.6), top: 16, ...stone },
    { outline: box(capuchins, AXIS - 4, AXIS + 4, -30.9, -24), top: 14, wall: BRICK, roofColor: STONE, windows: "none" },
    { outline: box(capuchins, AXIS - 4, AXIS + 4, -29, -23), top: 27, roof: "gable", roofHeight: 7, ridge: "short", wall: BRICK, roofColor: STONE, windows: "none" },
    ...[-7, 7].flatMap((d) => [
      { outline: square(capuchins, AXIS + d, -27, 3.4), base: 16, top: 24, wall: BRICK, roofColor: STONE, windows: "separate" },
      { outline: square(capuchins, AXIS + d, -27, 3.6), base: 24, top: 25, ...stone },
      { outline: square(capuchins, AXIS + d, -27, 2.9), base: 25, top: 33, ...stone, windows: "separate" },
      { outline: square(capuchins, AXIS + d, -27, 3.2), base: 33, top: 34, ...stone },
      { outline: square(capuchins, AXIS + d, -27, 2.5), base: 34, top: 40, ...stone, windows: "separate" },
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ outline: square(capuchins, AXIS + d + i * 3, -27 + j * 3, 0.6), base: 25, top: 30, roof: "pointed", roofHeight: 3, ...stone })),
    ]),
    { outline: circle(capuchins, AXIS + 7, -27, 2.4, 8), base: 40, top: 70, roof: "pointed", roofHeight: 29, ...stone },
    ...[-1, 1].flatMap((d) => [-4.6, 4.6].map((v) => ({ outline: square(capuchins, AXIS + d * 13.8, v, 0.7), top: 28, roof: "pointed", roofHeight: 4, ...stone }))),
  ],
});

// The front looks east, over Obispo Trejo.
const jesuits = frame([-31.417896, -64.186839], 54, -18.7), ROCK = "#ab9478", LIME = "#c2a585", TILES = "#94614a", rock = { wall: ROCK, roofColor: TILES, windows: "none" };
save({
  id: "w219439829", name: "Iglesia de la Compañía de Jesús", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/219439829", commons("552 templo y colegio de la compañia de jesus.JPG"), commons("2011.10.19.194350 Iglesia de la Compañía de Jesús Córdoba Argentina.jpg")],
  notes: "The outline is the map's. No source we could open gives a height, so every height, and where the nave and the towers stand inside the outline, is estimated from photos.",
  sections: [
    { outline: box(jesuits, -22.8, 34.2, -10.6, 16), top: 7.5, ...rock },
    { outline: box(jesuits, -20, 31, -0.5, 11.5), top: 17, roof: "gable", roofHeight: 4.5, ...rock },
    { outline: box(jesuits, -10, 3, -5, 16), top: 16, roof: "gable", roofHeight: 4.5, ...rock },
    { outline: box(jesuits, -9, 2, 0, 11), top: 20, roof: "pointed", roofHeight: 3, ...rock },
    { outline: box(jesuits, 28, 34.4, -5, 16), top: 15, ...rock },
    ...[-1.8, 12.8].flatMap((v) => [
      { outline: square(jesuits, 31.2, v, 3.2), top: 16.5, ...rock },
      { outline: square(jesuits, 31.2, v, 3.6), base: 16.5, top: 17.2, wall: LIME, roofColor: TILES, windows: "none" },
      { outline: square(jesuits, 31.2, v, 3), base: 17.2, top: 22, wall: LIME, roofColor: TILES, windows: "separate" },
      { outline: square(jesuits, 31.2, v, 3.5), base: 22, top: 25.5, roof: "pointed", roofHeight: 2.9, wall: LIME, roofColor: TILES, windows: "none" },
    ]),
  ],
});

const scratch = mkdtempSync(join(tmpdir(), "cordoba-"));
async function model(id, name, at, s, height, notes, more = {}) {
  writeFileSync(join(scratch, `${id}.glb`), glb(s));
  await addLandmark(folder, join(scratch, `${id}.glb`), { building: id, name, by: BY, at, source: OURS, license: "MIT", notes, ...more });
  save({ id, name, by: BY, facts: { height: { value: height[0], source: height[1], checked: CHECKED } }, notes });
}
// A plain round column and a mast only, without its designer's turning shape, because his work is protected.
const faro = shape();
faro.skin("concrete #c9c6bf", [round(4.6, 0), round(4.1, 45), round(3.8, 87)]);
faro.skin("metal #aeb2b3", [round(3.8, 87), round(3.8, 90)]);
faro.skin("metal #b9bcbc", [round(0.35, 90, 10), round(0.15, 102, 10)]);
await model("w417139372", "Faro del Bicentenario", [-31.428425, -64.182053], faro, [102, "https://arqa.com/arquitectura/centro-cultural-cordoba-archivo-historico-de-la-provincia-auditorio-y-faro-del-bicentenario.html"], "A plain round column with a mast. Its real shape turns as it rises, and is left out because its designer's work is protected. The map says 80 m, and the architects' page 102 m with the mast.");

// Two round towers and a wall with a round arch between them. East is along the wall until it is turned.
const arco = shape(), ROUGH = "ashlar #b3aa9a", DARK = "stone #a0988a", APART = 13.9, R = 4.1, SPRING = 8.2, WALL = 1.6;
for (const x of [-APART / 2, APART / 2]) {
  arco.skin(ROUGH, [round(3.25, 0, 24, x), round(3.05, 6, 24, x)]);
  arco.skin(DARK, [round(3.05, 5.6, 24, x), round(3.8, 6.4, 24, x), round(3.8, 7.2, 24, x)]);
  arco.skin(ROUGH, [round(2.9, 7.2, 24, x), round(2.8, 14.6, 24, x)]);
  arco.skin(DARK, [round(3.1, 14.6, 24, x), round(3.1, 15.6, 24, x)]);
  arco.skin(DARK, Array.from({ length: 9 }, (_, i) => round(0.05 + 1.5 * sin((i / 8) * PI), 17.1 - 1.5 * cos((i / 8) * PI), 16, x)));
}
const N = 20, curve = Array.from({ length: N + 1 }, (_, i) => [-R * cos((i / N) * PI), SPRING + R * sin((i / N) * PI)]);
for (let i = 0; i < N; i++) {
  const [[a, p], [b, q]] = [curve[i], curve[i + 1]];
  arco.quad(ROUGH, [a, p, WALL], [b, q, WALL], [b, 14, WALL], [a, 14, WALL]);
  arco.quad(ROUGH, [b, q, -WALL], [a, p, -WALL], [a, 14, -WALL], [b, 14, -WALL]);
  arco.quad(DARK, [a, p, -WALL], [b, q, -WALL], [b, q, WALL], [a, p, WALL]);
  arco.quad(DARK, [a, 14, WALL], [b, 14, WALL], [b, 14, -WALL], [a, 14, -WALL]);
}
arco.box(DARK, 0, 0, 1.8, WALL * 2 + 0.4, 14, 15.2);
arco.turn(29.1);
await model("r13797670", "Arco de Córdoba", [-31.438234, -64.128512], arco, [18.6, "https://www.cadena3.com/noticia/viva-la-radio/el-arco-de-cordoba-cumple-77-anos_264687"], "The towers stand where the map has them. A radio station's page gives 18.6 m for their height and 6 m for their width. The arch, the balconies and the balls on top are estimated from photos.", { open: true });
rmSync(scratch, { recursive: true });

const file = join(folder, "facts.json"), facts = JSON.parse(readFileSync(file, "utf8"));
facts.w417139372 = { name: "Faro del Bicentenario", use: "tower", wikidata: "Q5856553" };
facts.r13797670 = { ...facts.r13797670, name: "Arco de Córdoba", use: "city_gate", wikidata: "Q5703135" };
writeFileSync(file, JSON.stringify(facts));
drawGrounds(folder, save, "cordoba-grounds.json", "Córdoba");

// `npm run new` puts back the map's own count of people, so the one of the 2022 census goes in again.
const about = join(folder, "place.json"), people = 1505250;
writeFileSync(about, readFileSync(about, "utf8").replace(/"population": \d+/, `"population": ${people}`).replace(/"populationSource": "[^"]*"/, '"populationSource": "https://www.argentina.gob.ar/pais/poblacion/centros"').replace(/has about [\d,]+ people/, `has about ${people.toLocaleString("en-US")} people`));
