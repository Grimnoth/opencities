// The landmarks of Buenos Aires: Teatro Colón, the Casa Rosada and Palacio Barolo from the volumes that the city publishes, the Obelisco from its published size, a simple Puente de la Mujer, and every football ground in the same plain way.
//   node site/scripts/art/buenos-aires.mjs places/ar/buenos-aires
// Run it again after the place is built again.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buenosAiresVolumes, VOLUMES } from "../../../packages/opencities/src/builder/buenos-aires.mjs";
import { inside, METERS, middle } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { fixBuenosAires } from "./buenos-aires-fixes.mjs";
import { drawGrounds } from "./buenos-aires-grounds.mjs";
import { glb, rect, round, shape } from "./tools.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-28";
if (!folder) throw new Error("Say which place: node site/scripts/art/buenos-aires.mjs places/ar/buenos-aires");
const { cos, sin, PI, hypot, atan2, max } = Math, six = (n) => Math.round(n * 1e6) / 1e6;
/** Spots in meters east and north of a point, as [latitude, longitude]. */
const from = ([lat, lon]) => (x, y) => [six(lat + y / METERS), six(lon + x / (METERS * cos((lat * PI) / 180)))];
const circle = (at, x, y, r, n = 16) => Array.from({ length: n }, (_, i) => at(x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)));
const square = (at, half) => [at(-half, -half), at(half, -half), at(half, half), at(-half, half)];
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };

/** A courtyard is cut out by going in to it from the nearest corner and back again. */
function opened({ ring, holes }) {
  let out = ring;
  for (const hole of holes) {
    let best = [Infinity, 0, 0];
    out.forEach((p, i) => hole.forEach((q, j) => { const d = hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, i, j]; }));
    const [, i, j] = best;
    out = [...out.slice(0, i + 1), ...hole.slice(j), ...hole.slice(0, j + 1), ...out.slice(i)];
  }
  return out.map(([lon, lat]) => [six(lat), six(lon)]);
}
const volumes = await buenosAiresVolumes([-34.615, -58.392, -34.598, -58.366], console.log);
const near = (parcel) => volumes.filter((q) => q.home === parcel).sort((a, b) => a.m - b.m);

const colon = near("05-056A-0000"), CREAM = "#d8c7a0";
save({
  id: "w23633911", name: "Teatro Colón", by: BY, shapeSources: [VOLUMES.url],
  notes: "Every volume and its height is the city's own, measured in aerial photos. The roof colors are estimated. The scene house is 32.5 m high there and 37 m on OpenStreetMap, which counts its gable.",
  sections: colon.map((q) => ({ outline: opened(q), top: q.m, wall: CREAM, roofColor: q.m > 30 ? "#8d8f8e" : "#a59f92", windows: q.m > 30 || q.m < 10 ? "none" : "separate" })),
});

const rosada = near("02-062-0000"), PINK = "#d5a798";
save({
  id: "r2337969", name: "Casa Rosada", by: BY, shapeSources: [VOLUMES.url],
  notes: "Every volume and its height is the city's own, nearly all measured in aerial photos. The pink is the color on OpenStreetMap.",
  sections: rosada.map((q) => ({ outline: opened(q), top: q.m, wall: PINK, roofColor: "#a98f84", windows: "separate" })),
});

const LOT = [[-58.3860683, -34.6094948], [-58.3854177, -34.6094437], [-58.3853912, -34.6098302], [-58.3860328, -34.6098758]], barolo = from([-34.60966, -58.38573]), STONE = "#b8ae9c", COPPER = "#6f8f7f";
save({
  id: "w1386044833", name: "Palacio Barolo", by: BY,
  facts: { height: { value: 100, source: "https://turismo.buenosaires.gob.ar/es/atractivo/palacio-barolo", checked: CHECKED } },
  shapeSources: [VOLUMES.url, "https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Monserrat_-_Palacio_Barolo.JPG"],
  notes: "The city's tourism office says almost 100 m. The body follows the city's volumes, whose heights come from floors. The tower stands where those volumes are highest. Its width, the steps of its crown and its lighthouse are estimated from photos.",
  sections: [
    ...volumes.filter((q) => inside(middle(q.ring), LOT)).sort((a, b) => a.m - b.m).map((q) => ({ outline: opened(q), top: q.m, wall: STONE, roofColor: q.m > 38 && q.m < 53 ? COPPER : "#99958c", windows: "separate" })),
    { outline: circle(barolo, -7, 12, 6.6, 8), top: 74, wall: STONE, windows: "separate" },
    { outline: circle(barolo, -7, 12, 7.8), base: 74, top: 77, wall: "#c4baa8", windows: "none" },
    { outline: circle(barolo, -7, 12, 6.2), base: 77, top: 84, wall: STONE, windows: "none" },
    { outline: circle(barolo, -7, 12, 5.2), base: 84, top: 92, roof: "dome", roofHeight: 5, wall: STONE, roofColor: "#a89f8f", windows: "none" },
    { outline: circle(barolo, -7, 12, 1.5, 10), base: 91, top: 100, roof: "dome", roofHeight: 1.5, wall: "#cfd4d3", roofColor: "#8c9290", windows: "lit" },
  ],
});

// It narrows toward the top, so it is drawn in short steps. The last one is the point.
const obelisco = from([-34.603709, -58.38163]), STEPS = 16, POINT = 63;
save({
  id: "w1332861812", name: "Obelisco", by: BY,
  facts: { height: { value: 67.5, source: "https://buenosaires.gob.ar/espacio-publico/paisaje-urbano/historia-del-obelisco", checked: CHECKED } },
  shapeSources: ["https://buenosaires.gob.ar/espacio-publico/paisaje-urbano/historia-del-obelisco"],
  notes: "The city gives 67.5 m, and 6.8 m for each side of the base. How much it narrows, and where its point begins, are estimated.",
  sections: [
    ...Array.from({ length: STEPS }, (_, i) => ({ outline: square(obelisco, 3.4 - (1.65 * i) / STEPS), base: (POINT * i) / STEPS, top: (POINT * (i + 1)) / STEPS, wall: "#e9e6dd", roofColor: "#e9e6dd", windows: "none" })),
    { outline: square(obelisco, 1.75), base: POINT, top: 67.5, roof: "pointed", roofHeight: 4.5, wall: "#e9e6dd", roofColor: "#e9e6dd", windows: "none" },
  ],
});

// A deck and one straight mast only, without cables, because its designer's work is protected. East is along the bridge until it is turned.
const ENDS = [[-34.6080874, -58.3660141], [-34.6079452, -58.364244]], mid = [0, 1].map((k) => (ENDS[0][k] + ENDS[1][k]) / 2), east = (ENDS[1][1] - ENDS[0][1]) * METERS * cos((mid[0] * PI) / 180), north = (ENDS[1][0] - ENDS[0][0]) * METERS, long = hypot(east, north);
const DECK = 6, WIDE = 6.2, WHITE = "paint #e8e8e4", foot = long / 2 - 62, tip = foot - 39, s = shape();
s.box("paint #d6d6d1", 0, 0, long, WIDE, DECK - 1, DECK);
for (const x of [foot, long / 2 - 29, long / 2 - 23, -long / 2 + 25]) s.skin("concrete #c9c8c2", [round(x === foot ? 3 : 1.6, -4, 16, x), round(x === foot ? 3.4 : 1.8, DECK - 1, 16, x)]);
const mast = (t) => { const x = foot + 1 + (tip - foot - 1) * t, y = DECK + 39 * t, w = 4.6 - 4.2 * t, d = 1.5 - 1.2 * t; return [[x - w / 2, y, d / 2 - WIDE / 2], [x + w / 2, y, d / 2 - WIDE / 2], [x + w / 2, y, -d / 2 - WIDE / 2], [x - w / 2, y, -d / 2 - WIDE / 2]]; };
s.skin(WHITE, [mast(0), mast(1)]);
for (const z of [-WIDE / 2, WIDE / 2]) s.bar("metal #b9bcbc", [-long / 2, DECK + 1.1, z], [long / 2, DECK + 1.1, z], 0.08);
s.turn((atan2(north, east) * 180) / PI);
const scratch = mkdtempSync(join(tmpdir(), "puente-"));
writeFileSync(join(scratch, "puente.glb"), glb(s));
const PAGE = "https://turismo.buenosaires.gob.ar/es/atractivo/puente-de-la-mujer";
await addLandmark(folder, join(scratch, "puente.glb"), { building: "w307155462", name: "Puente de la Mujer", by: BY, at: mid.map(six), source: "https://github.com/william-wei-zhu/opencities", license: "MIT", open: true, notes: "A plain deck and one straight mast, drawn for OpenCities. The mast is 39 m long, from the city's tourism office. The deck follows OpenStreetMap. Where the mast stands is measured in an openly licensed photo, and the rest is estimated." }, console.log);
rmSync(scratch, { recursive: true });
save({ id: "w307155462", name: "Puente de la Mujer", by: BY, facts: { height: { value: 39, source: PAGE, checked: CHECKED } }, notes: "The city's tourism office gives 39 m for the leaning mast alone." });
const facts = JSON.parse(readFileSync(join(folder, "facts.json"), "utf8"));
// The map says "yes;office", which the page would show as it is.
if (facts.w1386044833) facts.w1386044833.use = "office";
// Someone typed a joke as the name of this house.
if (facts.w1596724004) delete facts.w1596724004.name;
facts.w307155462 = { name: "Puente de la Mujer", use: "bridge", wikidata: "Q2336867" };
writeFileSync(join(folder, "facts.json"), JSON.stringify(facts));
drawGrounds(folder, save);
fixBuenosAires(folder);
