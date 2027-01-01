// The landmarks of Mendoza in simple shapes: the Monument to the Army of the Andes, the gates of the park, the Basilica of San Francisco, the Edificio Gómez and the ruins of San Francisco, and every open sports ground that the map calls a stadium in the same plain way.
//   node site/scripts/art/mendoza.mjs places/ar/mendoza
// Run it again after the place is built again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { drawGrounds, withGrounds } from "./football-grounds.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-29";
if (!folder) throw new Error("Say which place: node site/scripts/art/mendoza.mjs places/ar/mendoza");
const { cos, sin, PI, hypot } = Math, six = (n) => Math.round(n * 1e6) / 1e6, commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_"))}`;
/** Spots in meters along a building's own two sides, as [latitude, longitude]. `east` and `north` say where its first side points. */
const frame = ([lat, lon], east, north) => { const l = hypot(east, north), [a, b] = [east / l, north / l]; return (u, v) => [six(lat + (u * b + v * a) / METERS), six(lon + (u * a - v * b) / (METERS * cos((lat * PI) / 180)))]; };
const box = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const circle = (at, u, v, r, n = 16) => Array.from({ length: n }, (_, i) => at(u + r * cos(((i + 0.5) / n) * 2 * PI), v + r * sin(((i + 0.5) / n) * 2 * PI)));
/** A rock: a ring whose corners stand nearer or farther, always in the same way. */
const rock = (at, u, v, long, wide, turn) => Array.from({ length: 11 }, (_, i) => { const a = ((i + turn) / 11) * 2 * PI, r = 1 + 0.12 * sin(i * 2.7 + turn * 5); return at(u + long * r * cos(a), v + wide * r * sin(a)); });
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };
const plain = (wall, roofColor = wall) => ({ wall, roofColor, windows: "none" });

// The stairs climb from the north, a little east of it, and San Martín rides toward them. The first side points there.
const hill = frame([-32.88871, -68.891238], 6.8, 40.9), ROCK = plain("#b08d74", "#a5836b"), LIGHT = plain("#c2a48c"), BRONZE = plain("#3f4a44"), monument = "w189156309";
const monumentOutline = circle(hill, 0, 0, 13.5, 16);
save({
  id: monument, name: "Monumento al Ejército de los Andes", by: BY,
  facts: { height: { value: 16, source: "https://www.openstreetmap.org/way/189156309", checked: CHECKED } },
  shapeSources: ["https://www.openstreetmap.org/way/189156309", commons("Army of the Andes Monument, Mendoza 01.jpg"), commons("Cerro de la Gloria - Monumento en Mendoza, Argentina 2015.jpg")],
  notes: "The map gives 16 m, and the rest is estimated from photos. The rock is a few plain rings, and the bronze figures by Juan Manuel Ferrari, who died in 1916, are simple blocks. The friezes and the stairs in front are left out.",
  sections: [
    { outline: monumentOutline, top: 1.6, ...LIGHT },
    { outline: rock(hill, -0.5, 0, 7.2, 7, 0), top: 2.4, ...ROCK },
    { outline: rock(hill, -0.8, 0, 5.4, 5.2, 0.4), base: 2.4, top: 5, ...ROCK },
    { outline: rock(hill, -1, 0, 3.9, 3.7, 0.8), base: 5, top: 7.4, ...ROCK },
    { outline: rock(hill, -1.1, 0, 2.9, 2.8, 0.2), base: 7.4, top: 9.6, ...ROCK },
    { outline: box(hill, 4.6, 8, -1.4, 1.4), top: 3.4, ...LIGHT },
    // San Martín on his horse.
    { outline: box(hill, 5, 7.4, -0.35, 0.35), base: 4.2, top: 5.1, ...BRONZE },
    ...[5.2, 7].map((u) => ({ outline: box(hill, u, u + 0.3, -0.3, 0.3), base: 3.4, top: 4.2, ...BRONZE })),
    { outline: box(hill, 7.2, 7.8, -0.2, 0.2), base: 4.8, top: 5.9, ...BRONZE },
    { outline: circle(hill, 6.1, 0, 0.35, 6), base: 5.1, top: 6.5, ...BRONZE },
    // The mounted grenadiers on both sides.
    ...[-1, 1].flatMap((s) => [[1.6, 4.4], [3, 4.9]].flatMap(([u, v]) => [
      { outline: box(hill, u, u + 1.8, s * v - 0.3, s * v + 0.3), base: 2.4, top: 4, ...BRONZE },
      { outline: circle(hill, u + 0.8, s * v, 0.3, 6), base: 4, top: 5, ...BRONZE },
    ])),
    // The horses of the charge, and Liberty with her broken chains and wings.
    ...[-2, -1, 1, 2].map((v) => ({ outline: box(hill, -0.9, 1.2, v - 0.3, v + 0.3), base: 9.6, top: 11.4, ...BRONZE })),
    { outline: circle(hill, -1.2, 0, 0.75, 8), base: 9.6, top: 13.2, ...BRONZE },
    { outline: circle(hill, -1.2, 0, 0.45, 8), base: 13.2, top: 14.8, ...BRONZE },
    ...[-1, 1].flatMap((s) => [
      { outline: [hill(-1.4, s * 0.4), hill(-1.1, s * 0.4), hill(-1.1, s * 2.3), hill(-1.4, s * 2.3)], base: 13.2, top: 14.3, ...BRONZE },
      { outline: box(hill, -1.3, -1, s * 0.75 - 0.15, s * 0.75 + 0.15), base: 14.3, top: 16, ...BRONZE },
    ]),
  ],
});

// Three gates in a row across the avenue into the park, 11 m apart, where the map has a point for each. The first side runs along them, to the north.
const gate = frame([-32.8865552, -68.8615461], 3.7, 22), gates = "n2179932702", IRON = plain("#23272b"), GOLD = plain("#8c7a45"), STONE = plain("#9a938b");
const gatesOutline = box(gate, -17, 17, -0.6, 0.6);
const arch = (u) => [-3.4, 3.4].flatMap((s) => [
  { outline: box(gate, u + s - 0.45, u + s + 0.45, -0.45, 0.45), top: 1.4, ...IRON },
  { outline: box(gate, u + s - 0.35, u + s + 0.35, -0.35, 0.35), base: 1.4, top: 7.4, ...IRON },
  { outline: box(gate, u + s - 0.45, u + s + 0.45, -0.45, 0.45), base: 7.4, top: 7.9, ...GOLD },
  { outline: circle(gate, u + s, 0, 0.12, 6), base: 7.9, top: 8.7, ...IRON },
  { outline: circle(gate, u + s, 0, 0.32, 6), base: 8.7, top: 9.7, roof: "pointed", roofHeight: 0.4, ...plain("#d9d3bd", "#23272b") },
  // The doors stand open.
  { outline: box(gate, u + s * 0.88 - 0.05, u + s * 0.88 + 0.05, 0.3, 2.9), base: 0.2, top: 5.4, ...plain("#343a3e") },
]).concat(Array.from({ length: 8 }, (_, i) => { const a = u - 3 + i * 0.75, rise = 6.3 + 1.5 * sin(((i + 0.5) / 8) * PI); return { outline: box(gate, a, a + 0.75, -0.12, 0.12), base: rise - 0.5, top: rise + 0.35, ...(i % 2 ? IRON : GOLD) }; }));
const fence = (from, to) => [
  { outline: box(gate, from, to, -0.35, 0.35), top: 0.9, ...STONE },
  { outline: box(gate, from, to, -0.05, 0.05), base: 0.9, top: 1.1, ...IRON },
  { outline: box(gate, from, to, -0.05, 0.05), base: 3.5, top: 3.7, ...GOLD },
  ...Array.from({ length: Math.floor((to - from) / 0.4) }, (_, i) => ({ outline: box(gate, from + 0.1 + i * 0.4, from + 0.3 + i * 0.4, -0.1, 0.1), base: 1.1, top: 3.5, ...IRON })),
];
save({
  id: gates, name: "Portones del Parque General San Martín", by: BY,
  shapeSources: ["https://www.openstreetmap.org/node/2179932702", "https://www.openstreetmap.org/node/2589628380", commons("Mendoza - Park gate.jpg")],
  notes: "Three iron gates made in Glasgow, where the map has a point for each. No source we could open gives a size, so the heights and widths are estimated from a photo. The scrolls are plain pieces, and the condor is a simple shape.",
  sections: [
    ...[-11, 0, 11].flatMap(arch), ...fence(-7.2, -3.8), ...fence(3.8, 7.2),
    { outline: circle(gate, 0, 0, 0.5, 8), base: 7.9, top: 9, ...GOLD },
    { outline: box(gate, -0.2, 0.2, -0.5, 0.6), base: 9, top: 9.6, ...IRON },
    ...[-1, 1].map((s) => ({ outline: [gate(s * 0.2, -0.25), gate(s * 0.2, 0.25), gate(s * 1.2, 0.35), gate(s * 1.2, 0.1)], base: 9.4, top: 9.9, ...IRON })),
  ],
});

// The front looks east, over Plaza San Martín. The first side runs from the front to the back.
/** The rose window as a stack of strips: middle, foot, width and height. */
const circlePieces = Array.from({ length: 6 }, (_, i) => { const z = -1.8 + i * 0.6; return [0.2, 12.2 + z, 2 * Math.sqrt(1.95 ** 2 - (z + 0.3) ** 2), 0.6]; });
const basilica = frame([-32.886679, -68.841255], -49.8, 11), ROSE = "#b5695a", STUCCO = "#cbb295", rose = { wall: ROSE, roofColor: "#8d8780", windows: "none" }, trim = plain(STUCCO);
save({
  id: "w1297761348", name: "Basílica de San Francisco", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/1297761348", commons("Basílica de San Francisco, Mendoza.jpg"), commons("Basílica de San Francisco-Mendoza-Arg.JPG")],
  notes: "The outline is the map's. No source we could open gives a height, so every height is estimated from two photos of the front, and the shape of the roofs is a guess.",
  sections: [
    { outline: box(basilica, 4, 68, -13.8, -7.5), top: 9.5, ...rose, windows: "separate" },
    { outline: box(basilica, 4, 68, 7.5, 14), top: 9.5, ...rose, windows: "separate" },
    { outline: box(basilica, 4, 68, -7.5, 7.5), top: 16, roof: "gable", roofHeight: 2.5, ...rose, windows: "separate" },
    // The front: a porch with three arches, and a floor with a rose window between two pairs of tall ones.
    { outline: box(basilica, 1.2, 4, -7.5, 7.9), top: 16.6, ...rose },
    { outline: box(basilica, -2, 1.2, -7.5, 7.9), base: 6.6, top: 16.6, ...rose },
    ...[-7.5, -3, 1.8, 6.3].map((v) => ({ outline: box(basilica, -2, 1.2, v, v + 1.6), top: 6.6, ...rose })),
    ...[-7.7, -3.2, 1.6, 6.1].flatMap((v) => [
      { outline: box(basilica, -2.4, -2, v, v + 2), top: 2.4, ...trim },
      { outline: box(basilica, -2.25, -2, v + 0.2, v + 1.8), base: 2.4, top: 6.6, ...trim },
    ]),
    ...[[6.6, 7.4], [9, 9.6], [15.6, 16.6]].map(([base, top]) => ({ outline: box(basilica, -2.5, -2, -7.8, 8.2), base, top, ...trim })),
    ...circlePieces.map(([v, z, wide, tall]) => ({ outline: box(basilica, -2.12, -2, v - wide / 2, v + wide / 2), base: z, top: z + tall, ...plain("#7a5a50") })),
    ...[-5.6, -4.4, 4.8, 6].map((v) => ({ outline: box(basilica, -2.12, -2, v - 0.4, v + 0.4), base: 10, top: 14, ...plain("#3a4149") })),
    { outline: box(basilica, 0.6, 4, -13.8, -7.5), top: 7, roof: "gable", roofHeight: 2, ridge: "short", ...rose },
  ],
});

// The corner tower stands where Avenida San Martín meets Garibaldi, at the northwest. Plain shapes only, because its architect's work is protected. The first side points west.
const gomez = frame([-32.8909, -68.8391], -10, 2.1), CONCRETE = "#c8c4ba", gray = { wall: CONCRETE, roofColor: "#a8a49b", windows: "separate" };
const gomezOutline = box(gomez, -10.1, 17.2, -6.2, 14.3);
save({
  id: "w1488472983", name: "Edificio Gómez", by: BY,
  facts: { height: { value: 54, source: "https://www.mendozapost.com/sociedad/edificio-gomez-historia-del-empire-state-mendocino-arquitectura/", checked: CHECKED } },
  shapeSources: ["https://www.openstreetmap.org/way/1488472983", "https://www.openstreetmap.org/way/1488472984", commons("Edificio Gómez, Mendoza.jpg")],
  notes: "Plain shapes, because the work of its architect, Manuel Civit, is protected. The height is 34 m for the building and 20 m for its antenna, as the newspaper says, and the map has 34 m too. Other pages say 60 m and 80 m, which doesn't fit its 12 floors. The heights of the wings and the crown are estimated from a photo.",
  sections: [
    { outline: [gomez(17.2, 5.2), gomez(17.2, 14.3), gomez(-10.1, 14.3), gomez(-10.1, -6.2), gomez(6.8, -6.2), gomez(6.8, 5.2)], top: 27, ...gray, windows: "bands" },
    { outline: box(gomez, 6.8, 17.2, -6.2, 5.2), top: 31, ...gray },
    { outline: box(gomez, 8.4, 15.6, -4.6, 3.6), base: 31, top: 34, ...gray },
    { outline: circle(gomez, 12, -0.5, 1.6, 8), base: 34, top: 38, roof: "pointed", roofHeight: 2, ...plain("#d6d2c8", "#8b8f94") },
    { outline: circle(gomez, 12, -0.5, 0.35, 6), base: 37, top: 54, ...plain("#a4564b") },
  ],
});

// What the earthquake of 1861 left of a church. The first side points east.
const ruins = frame([-32.8787, -68.8299], 51, -2.8), brick = plain("#a5795f", "#8f6a55");
save({
  id: "w1296077756", name: "Ruinas de San Francisco", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/1296077756", commons("Ruinas san francisco mendoza.jpg"), commons("Ruinas del templo de San Francisco de Mendoza, Argentina 01.jpg")],
  notes: "Only the outline of the site is on the map. Broken pillars and low walls are placed and sized by estimate, after photos from about 1900. The tops of the pillars were taken down in 1981, so they are drawn lower than in the photos. Any cover over them today is left out.",
  sections: [
    { outline: box(ruins, -20, 28, 13, 14.2), top: 2.2, ...brick }, { outline: box(ruins, -20, 28, -14.2, -13), top: 1.6, ...brick }, { outline: box(ruins, 27, 28.2, -13, 13), top: 2.6, ...brick },
    ...[[-14, 6.2], [-4, 5.4], [6, 6.8], [16, 4.6]].flatMap(([u, top], i) => [-7, 7].flatMap((v) => { const t = v > 0 ? top : top * (i % 2 ? 0.5 : 0.85); return [
      { outline: rock(ruins, u, v, 1.7, 1.5, i * 0.3), top: t * 0.45, ...brick },
      { outline: rock(ruins, u, v, 1.3, 1.2, i * 0.3 + 0.2), base: t * 0.45, top: t * 0.8, ...brick },
      { outline: rock(ruins, u + 0.2, v, 0.8, 0.9, i * 0.3 + 0.5), base: t * 0.8, top: t, ...brick },
    ]; })),
    ...[-9, 1, 11].map((u) => ({ outline: box(ruins, u - 3.2, u + 3, 6.5, 7.5), top: 1.4 + (u + 9) * 0.06, ...brick })),
    { outline: box(ruins, 17.5, 26, 5.8, 7), top: 4.2, ...brick }, { outline: box(ruins, 17.5, 26, -7, -5.8), top: 3.4, ...brick },
  ],
});

// The builder leaves out the monument, the gates and the ruins, so they are put on the map, and a house that a satellite saw in their place goes.
const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const spot = (id, name, outline, top) => ({ id, name, outline, stands: [], sections: [{ outline, top }], lying: (p) => inside(p, outline), ringOf: (flat, [lat, lon]) => Array.from({ length: flat.length / 2 }, (_, i) => [lat + flat[i * 2 + 1] / (2 * METERS), lon + flat[i * 2] / (2 * METERS * cos((lat * PI) / 180))]) });
const spots = [
  spot(monument, "Monumento al Ejército de los Andes", monumentOutline, 16), spot(gates, "Portones del Parque General San Martín", gatesOutline, 10), spot("w1296077756", "Ruinas de San Francisco", box(ruins, -22, 30, -28, 20.8), 7),
  // The map draws the tower as a building of its own, inside the outline of the whole.
  { ...spot("w1488472983", "Edificio Gómez", gomezOutline, 34), also: ["w1488472984"] },
];
let scene = read("scene.json"), facts = read("facts.json");
// One at a time, so a spot that is new goes on a map that already has the others.
for (const s of spots) ({ scene, facts } = withGrounds(scene, facts, center, [s]));
facts[monument] = { name: "Monumento al Ejército de los Andes", use: "monument", wikidata: "Q6023207" };
facts[gates] = { name: "Portones del Parque General San Martín", use: "monument" };
facts.w1488472983 = { name: "Edificio Gómez", use: "offices", wikidata: "Q20983590" };
facts.w1296077756 = { name: "Ruinas de San Francisco", use: "ruins" };
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene)); writeFileSync(join(folder, "facts.json"), JSON.stringify(facts));

drawGrounds(folder, save, "mendoza-grounds.json", "Mendoza");

// `npm run new` puts back the map's own count of people, so the one of the 2022 census goes in again.
const about = join(folder, "place.json"), people = 1056893;
writeFileSync(about, readFileSync(about, "utf8").replace(/"population": \d+/, `"population": ${people}`).replace(/"populationSource": "[^"]*"/, '"populationSource": "https://citypopulation.de/en/argentina/granmendoza"').replace(/has about [\d,]+ people/, `has about ${people.toLocaleString("en-US")} people`));
