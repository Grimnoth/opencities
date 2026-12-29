// The landmarks of Rosario: the cathedral and the Palacio de los Leones in simple shapes, plain ones for the National Flag Memorial, the MACRO museum and the page of the Rosario-Victoria Bridge, and every open sports ground that the map calls a stadium in the same plain way.
//   node site/scripts/art/rosario.mjs places/ar/rosario
// Run it again after the place is built again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { drawGrounds } from "./football-grounds.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-28";
if (!folder) throw new Error("Say which place: node site/scripts/art/rosario.mjs places/ar/rosario");
const { cos, sin, PI, hypot } = Math, six = (n) => Math.round(n * 1e6) / 1e6, commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_"))}`;
/** Spots in meters along a building's own two sides, as [latitude, longitude]. `east` and `north` say where its first side points. */
const frame = ([lat, lon], east, north) => { const l = hypot(east, north), [a, b] = [east / l, north / l]; return (u, v) => [six(lat + (u * b + v * a) / METERS), six(lon + (u * a - v * b) / (METERS * cos((lat * PI) / 180)))]; };
const box = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const square = (at, u, v, half) => box(at, u - half, u + half, v - half, v + half);
const circle = (at, u, v, r, n = 16) => Array.from({ length: n }, (_, i) => at(u + r * cos(((i + 0.5) / n) * 2 * PI), v + r * sin(((i + 0.5) / n) * 2 * PI)));
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };

// The front looks west, over Plaza 25 de Mayo. The first side runs from the front to the back.
const cathedral = frame([-32.947425, -60.63233], 54.7, -11.8), CREAM = "#cbbda3", LEAD = "#4c4d55", ZINC = "#8d9499", MID = -7.1, pale = { wall: CREAM, roofColor: "#b5aa96", windows: "none" };
save({
  id: "w185914322", name: "Catedral de Rosario", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/185914322", commons("Basílica Catedral de Nuestra Señora del Rosario 2018.jpg"), commons("Catedral de la ciudad de Rosario.JPG"), commons('Iglesia Catedral y Basílica Menor "Nuestra Señora del Rosario" vista trasera.JPG')],
  notes: "The outline is the map's. No source we could open gives a height, so every height, the towers and the dome are estimated from photos.",
  sections: [
    { outline: box(cathedral, -20.2, 35.7, -15.7, 1.5), top: 13, ...pale, windows: "separate" },
    { outline: box(cathedral, 9, 35.7, 1.5, 5), top: 12, ...pale },
    { outline: circle(cathedral, 16.5, 5, 6.4, 12), top: 11, roof: "dome", roofHeight: 2, ...pale },
    { outline: box(cathedral, -5.9, 6, 1.5, 11.2), top: 8, ...pale, windows: "separate" },
    { outline: box(cathedral, -14, 12, MID - 4.6, MID + 4.6), base: 13, top: 17, roof: "gable", roofHeight: 2, ...pale },
    { outline: box(cathedral, -23.4, -20.2, MID - 5, MID + 5), base: 9.6, top: 15.4, roof: "gable", roofHeight: 3, ridge: "long", ...pale },
    ...[-4.4, -2.8, 2.8, 4.4].map((v) => ({ outline: circle(cathedral, -22.6, MID + v, 0.55, 8), top: 9.6, ...pale })),
    ...[-6.1, 6.1].flatMap((v) => [
      { outline: square(cathedral, -17.6, MID + v, 2.5), base: 13, top: 14.6, ...pale },
      { outline: square(cathedral, -17.6, MID + v, 2.1), base: 14.6, top: 21.6, ...pale, windows: "separate" },
      { outline: square(cathedral, -17.6, MID + v, 2.5), base: 21.6, top: 22.4, ...pale },
      { outline: circle(cathedral, -17.6, MID + v, 1.9, 8), base: 22.4, top: 27.2, ...pale, windows: "separate" },
      { outline: circle(cathedral, -17.6, MID + v, 2.2, 8), base: 27.2, top: 27.9, ...pale },
      { outline: circle(cathedral, -17.6, MID + v, 1.6, 8), base: 27.9, top: 31.6, roof: "dome", roofHeight: 3, wall: CREAM, roofColor: ZINC, windows: "none" },
      { outline: circle(cathedral, -17.6, MID + v, 0.25, 6), base: 31.4, top: 34.4, roof: "pointed", roofHeight: 1.6, ...pale },
    ]),
    { outline: square(cathedral, 21, MID, 7.4), base: 13, top: 16.4, ...pale },
    { outline: circle(cathedral, 21, MID, 6.4), base: 16.4, top: 23.4, ...pale, windows: "separate" },
    { outline: circle(cathedral, 21, MID, 6.8), base: 23.4, top: 24.2, ...pale },
    { outline: circle(cathedral, 21, MID, 6.1), base: 24.2, top: 30.6, roof: "dome", roofHeight: 6, wall: CREAM, roofColor: LEAD, windows: "none" },
    { outline: circle(cathedral, 21, MID, 1.9, 8), base: 30, top: 35.4, ...pale, windows: "separate" },
    { outline: circle(cathedral, 21, MID, 1.7, 8), base: 35.4, top: 39, roof: "pointed", roofHeight: 3.4, wall: CREAM, roofColor: ZINC, windows: "none" },
  ],
});

// The front looks west too, next to the cathedral.
const palace = frame([-32.947129, -60.6322], 54, -14.8), ROSE = "#a5544f", TRIM = "#b0645c", rose = { wall: ROSE, roofColor: "#8f8a84", windows: "separate" };
save({
  id: "r5623942", name: "Palacio de los Leones", by: BY,
  shapeSources: ["https://www.openstreetmap.org/relation/5623942", commons("Palacio de los Leones 5.jpg"), commons("Edificio de la municipalidad de Rosario.jpg")],
  notes: "The outline is the map's. No source we could open gives a height, so every height, the middle of the front and the clock are estimated from photos.",
  sections: [
    { outline: box(palace, -28, 27.4, -12.7, 12.4), top: 19, ...rose },
    { outline: box(palace, -28.6, 28, -13.3, 13), base: 19, top: 20, wall: TRIM, roofColor: "#8f8a84", windows: "none" },
    { outline: box(palace, -29.2, -24, -7.6, 7.3), top: 21.6, ...rose },
    { outline: box(palace, -29.6, -28.9, -7.6, 7.3), base: 6.6, top: 8, wall: TRIM, roofColor: TRIM, windows: "none" },
    ...[-6.6, -2.8, 2.5, 6.3].map((v) => ({ outline: circle(palace, -30, v, 0.55, 8), top: 6.6, wall: TRIM, roofColor: TRIM, windows: "none" })),
    { outline: box(palace, -30.7, -28.9, -7.6, 7.3), base: 6.6, top: 7.8, wall: TRIM, roofColor: TRIM, windows: "none" },
    { outline: box(palace, -29.2, -27, -2.6, 2.3), base: 21.6, top: 25, roof: "gable", roofHeight: 1.2, wall: TRIM, roofColor: TRIM, windows: "none" },
  ],
});

// A plain tower on a plain base only, without the sculptures, because the work of its architects and sculptors is protected.
const memorial = frame([-32.94783, -60.629785], 54, -14.8), PLAIN = { wall: "#d3cdbb", roofColor: "#c6c0ae", windows: "none" };
save({
  id: "w318264532", name: "Monumento Nacional a la Bandera", by: BY,
  facts: { height: { value: 75, source: "https://www.argentina.gob.ar/node/418067", checked: CHECKED } },
  shapeSources: ["https://www.openstreetmap.org/way/318264532", "https://www.openstreetmap.org/way/238911534", "https://www.openstreetmap.org/way/238911535"],
  notes: "A plain tower on a plain base. The outlines are the map's, and the national government's page gives 75 m for the tower. Its sculptures and carved shapes are left out, because the work of its architects and sculptors is protected. The map says 70 m.",
  sections: [
    { outline: [[-32.947954, -60.629667], [-32.947896, -60.630078], [-32.947844, -60.630062], [-32.947879, -60.62991], [-32.947737, -60.629864], [-32.947704, -60.630009], [-32.947646, -60.62999], [-32.9477, -60.629755], [-32.947733, -60.629765], [-32.947823, -60.629602], [-32.947954, -60.629667]].slice(0, -1), top: 7, ...PLAIN },
    { outline: [[-32.947758, -60.629838], [-32.947789, -60.629699], [-32.947901, -60.629735], [-32.94787, -60.629874]], top: 12, ...PLAIN },
    { outline: [[-32.947791, -60.629815], [-32.947809, -60.629739], [-32.947868, -60.629758], [-32.94785, -60.629834]], base: 12, top: 72, ...PLAIN },
    { outline: [[-32.947799, -60.629805], [-32.947813, -60.629748], [-32.94786, -60.629763], [-32.947846, -60.62982]], base: 72, top: 75, ...PLAIN },
  ],
});

// Old grain silos in plain concrete, without the colors, which are an artist's work. The tall end stands at the north.
const silos = frame([-32.93012, -60.65064], 5, -32), GRAY = { wall: "#c4c0b6", roofColor: "#b2aea4", windows: "none" };
save({
  id: "w187199201", name: "Museo de Arte Contemporáneo de Rosario", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/187199201", commons("Fachada macro.jpg")],
  notes: "Plain silos and a plain tower inside the map's outline. The map counts 10 floors. The heights are estimated from that and a photo. The colors of the silos are left out, because they are an artist's work.",
  sections: [
    { outline: box(silos, -13, 15, -5.6, 5.6), top: 26, ...GRAY },
    ...[-9, -2.4, 4.2, 10.8].flatMap((u) => [-4.2, 4.2].map((v) => ({ outline: circle(silos, u, v, 3.4, 12), top: 25, ...GRAY }))),
    { outline: box(silos, -13, 15, -4, 4), base: 26, top: 29, roof: "gable", roofHeight: 1.6, ...GRAY },
    { outline: [[-32.930041, -60.6507], [-32.930001, -60.650746], [-32.92994, -60.650732], [-32.929968, -60.65051], [-32.930113, -60.650544], [-32.930085, -60.650705]], top: 9, ...GRAY },
    { outline: box(silos, -19.4, -13, -4.6, 4.6), top: 38, ...GRAY, windows: "separate" },
  ],
});

// `npm run new` draws the bridge from bridges/rosario-victoria-bridge.json. Its page needs a name and its height here.
const NEWS = "https://www.lanacion.com.ar/arquitectura/union-el-puente-rosario-victoria-listo-nid497602/";
save({ id: "w368369459", name: "Puente Rosario-Victoria", by: BY, facts: { height: { value: 120, source: NEWS, checked: CHECKED } }, notes: "The height is that of its two towers above their footings. The towers and cables are the plain ones that the project draws for any cable-stayed bridge." });
const file = join(folder, "facts.json"), facts = JSON.parse(readFileSync(file, "utf8"));
facts.w368369459 = { name: "Puente Rosario-Victoria", use: "bridge", wikidata: "Q2385650" };
facts.r5623942 = { ...facts.r5623942, name: "Palacio de los Leones", use: "townhall", wikidata: "Q959586" };
facts.w318264532 = { ...facts.w318264532, name: "Monumento Nacional a la Bandera", use: "monument", wikidata: "Q798629" };
writeFileSync(file, JSON.stringify(facts));

drawGrounds(folder, save, "rosario-grounds.json", "Rosario");

// `npm run new` puts back the map's own count of people, so the one of the 2022 census goes in again.
const about = join(folder, "place.json"), people = 1348725;
writeFileSync(about, readFileSync(about, "utf8").replace(/"population": \d+/, `"population": ${people}`).replace(/"populationSource": "[^"]*"/, '"populationSource": "https://www.argentina.gob.ar/pais/poblacion/centros"').replace(/"qualifies": "[^"]*"/, `"qualifies": "The wider Rosario area has about ${people.toLocaleString("en-US")} people."`));
