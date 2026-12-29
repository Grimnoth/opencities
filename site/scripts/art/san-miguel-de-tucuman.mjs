// Three buildings of San Miguel de Tucumán in simple shapes: the grounds of its two big football clubs, both with the same plain stands, and the Teatro San Martín.
// It also corrects blocks around Plaza Independencia that the satellites got wrong.
//   node site/scripts/art/san-miguel-de-tucuman.mjs places/ar/san-miguel-de-tucuman
// Run it again after the place is built again. Doing it twice changes nothing.
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { drawGrounds } from "./football-grounds.mjs";

const folder = process.argv[2], BY = "gonzalolebron", STADIUM = "w615748755", THEATER = "w97329684", CATHEDRAL = "w98348068";
if (!folder) throw new Error("Say which place: node site/scripts/art/san-miguel-de-tucuman.mjs places/ar/san-miguel-de-tucuman");
const { cos, sin, PI, hypot } = Math, six = (n) => Math.round(n * 1e6) / 1e6, commons = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_"))}`;
const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };
/** Spots in meters from corner `a`: `u` toward corner `b`, and `v` to the left of that. */
const frame = (a, b) => {
  const k = METERS * cos((a[0] * PI) / 180), x = (b[1] - a[1]) * k, y = (b[0] - a[0]) * METERS, wide = hypot(x, y), [e, n] = [x / wide, y / wide];
  return { wide, at: (u, v) => [six(a[0] + (u * n + v * e) / METERS), six(a[1] + (u * e - v * n) / k)] };
};
const box = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const ring = (at, u, v, r, n = 12) => Array.from({ length: n }, (_, i) => at(u + r * cos(((i + 0.5) / n) * 2 * PI), v + r * sin(((i + 0.5) / n) * 2 * PI)));

// Both grounds get the same kind of stands and no club's colors or badges. Each list is in meters from the first corner of the pitch: `u` along its first side and `v` to the left of that.
const list = JSON.parse(readFileSync(new URL("san-miguel-de-tucuman-grounds.json", import.meta.url), "utf8")), osm = (id) => `https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`;
const STANDS = {
  // `u` runs south and `v` east.
  [STADIUM]: {
    around: [[-13.1, -19.2], [-21.7, -6.5], [-21.3, 76.3], [-11.4, 87.5], [112, 88.1], [122, 76.6], [119.9, -11.2], [107.7, -19.2]], field: [-5, 106, -5, 73.5], high: [29.1, 107.7, -39.9, -5], tall: 16,
    photos: ["Estadio José Fierro.png", "Estadio Monumental José Fierro 01.jpg"],
  },
  // `u` runs west and `v` south. The west stand ends where the satellites' outlines of it end, a few meters past the map's.
  r1325228: {
    around: [[77.5, 11.4], [73.4, 13.4], [22.6, 14], [-11.8, 12.7], [-17.4, 10.8], [-19.9, 4.6], [-20.4, -115.4], [-18, -120], [-12, -124.2], [-6.3, -124.6], [74.4, -123.9], [79.6, -121], [82.5, -113.2], [82.5, -1.5]], field: [-5, 75.4, -106.8, 5.4], high: [74, 95.6, -117.5, 0.8], tall: 18,
    photos: ["Estadio La Ciudadela.png", "Estadio La Ciudadela 02.jpg", "Estadio La Ciudadela 04.jpg"],
  },
};
for (const g of list.grounds) {
  const { at } = frame(g.pitch[0], g.pitch[1]), { around, field, high, tall } = STANDS[g.id];
  // Low stands go all the way around, and a high one stands on the west side.
  g.stands = [{ ring: around.map((p) => at(...p)), hole: box(at, ...field), m: 8 }, { ring: box(at, ...high), m: tall }];
}
const scratch = mkdtempSync(join(tmpdir(), "grounds-")), file = join(scratch, "grounds.json"), before = read("facts.json")[STADIUM];
writeFileSync(file, JSON.stringify(list));
drawGrounds(folder, (b) => save({
  ...b,
  shapeSources: [osm(b.id), ...STANDS[b.id].photos.map(commons)],
  notes: "Plain stands, drawn the same way for the city's two big football clubs, without colors or badges. The outline and the pitch are the map's. No source we could open gives a height, so the high west stand, the lower stands around the pitch and their steps are estimated from photos and satellite heights. The roofs, the columns, the lights and the walls on the street aren't drawn.",
}), pathToFileURL(file).href, "San Miguel de Tucumán");
rmSync(scratch, { recursive: true });
// Blocks the satellites got wrong. They have no id on the map, so each is found by its middle, `at`, in half meters from the center like everything in scene.json, heights too.
// A removed one leaves its slot in `gone`, so every other building keeps its look.
const scene = read("scene.json"), { center } = read("place.json"), gone = [...(scene.gone ?? [])], left = new Set(gone);
const half = ([lat, lon]) => [(lon - center[1]) * 2 * METERS * cos((center[0] * PI) / 180), (lat - center[0]) * 2 * METERS];
// Both towers are white. A block's walls get a color by chance, so these two become sections, which keep their own: `look` is how their windows go.
const WHITE = "#ebe7de", RIBBON = 2, PUNCHED = 4;
const FIXES = [
  // A strip 3 m wide behind the west stand of La Ciudadela, taken for a house about 20 m tall.
  { at: half([-26.836222, -65.230482]), near: 8, over: 30, gone: true },
  // Casa Padilla, beside the Casa de Gobierno, has one floor. It had the 61 m of the tower next to it, and the rooms behind it had 36 m.
  { at: [-171.8, 6], tall: 14 },
  { at: [-208, 18], tall: 14 },
  // That tower is one building, about 13 floors, but it was four blocks of 54 to 63 m.
  { at: [-172, -23], tall: 80, look: PUNCHED, ring: [-161, -36, -159, -12, -184, -10, -184, 1, -194, 3, -197, -2, -206, 0, -208, -8, -222, -9, -230, -7, -233, -17, -219, -20, -189, -28, -185, -34] },
  { at: [-187.2, -1.5], gone: true }, { at: [-204, -13.2], gone: true }, { at: [-227.2, -13], gone: true },
  // The white building on the southwest corner of the square is one too, about 11 floors, but it was two blocks of 30 and 41 m.
  { at: [-137, -154], tall: 74, look: RIBBON, ring: [-131, -165, -128, -145, -143, -143, -144, -142, -155, -142, -155, -154, -145, -154, -146, -163] },
  { at: [-149.5, -148], gone: true },
];
const mean = (flat, k) => flat.reduce((t, n, i) => (i % 2 === k ? t + n : t), 0) / (flat.length / 2);
let slot = -1;
scene.buildings = scene.buildings.flatMap((row) => {
  do slot++; while (left.has(slot));
  const [id, tall, ...flat] = row, fix = !id && FIXES.find((f) => tall > (f.over ?? 0) && hypot(mean(flat, 0) - f.at[0], mean(flat, 1) - f.at[1]) < (f.near ?? 0.5));
  if (!fix) return [row];
  if (fix.gone || fix.look) gone.push(slot);
  if (fix.look) scene.parts.push([fix.tall, 0, 0, 0, 0, fix.look, WHITE, "", 1 + scene.parts.reduce((n, p) => Math.max(n, p[8]), 0), 0, ...fix.ring]);
  if (fix.gone || fix.look) return [];
  return [[id, fix.tall, ...(fix.ring ?? flat)]];
});
if (gone.length) scene.gone = gone.sort((a, b) => a - b);
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
// One fact on each line, as the file had them. The cathedral has no name on OpenStreetMap, so the map would leave its panel empty.
const facts = { [CATHEDRAL]: { name: "Catedral de San Miguel de Tucumán", use: "church" }, ...read("facts.json"), [STADIUM]: { ...before, ...read("facts.json")[STADIUM] } };
writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(facts).map(([id, f]) => `${JSON.stringify(id)}:${JSON.stringify(f)}`).join(",\n")}\n}\n`);

// The theater. `u` runs east along its front on Avenida Sarmiento and `v` into the building, both from its southwest corner.
const { at, wide } = frame([-26.818032, -65.203528], [-26.818075, -65.203283]), deep = 54.5, mid = wide / 2;
const WALL = "#ddd8ca", TRIM = "#ebe7dc", ROOF = "#9d9a93", DOME = "#7d7f80", GLASS = "#4a4a48", DOOR = "#54483c";
const plain = { wall: WALL, roofColor: ROOF, windows: "none" }, trim = { wall: TRIM, roofColor: TRIM, windows: "none" };
const sections = [
  // The ground floor stands forward, with a terrace on top.
  { outline: box(at, 0, wide, 0, 8), top: 6.4, ...plain },
  { outline: box(at, 0, wide, 0, 0.4), base: 6.4, top: 7.4, ...trim },
  { outline: box(at, 0, 0.4, 0.4, 7), base: 6.4, top: 7.4, ...trim },
  { outline: box(at, wide - 0.4, wide, 0.4, 7), base: 6.4, top: 7.4, ...trim },
  // The middle of the front stands forward too, then come the cornice and a lower top floor.
  { outline: box(at, 0.6, wide - 0.6, 7, 40), top: 15, ...plain, windows: "separate" },
  { outline: box(at, 5, wide - 5, 4.5, 7), base: 6.4, top: 15, ...plain },
  { outline: box(at, 0.1, wide - 0.1, 6.5, 40), base: 15, top: 15.8, ...trim },
  { outline: box(at, 4.5, wide - 4.5, 4, 6.5), base: 15, top: 15.8, ...trim },
  { outline: box(at, 1.4, wide - 1.4, 7.8, 40), base: 15.8, top: 19.4, ...plain, windows: "separate" },
  { outline: box(at, 1.1, wide - 1.1, 7.5, 40), base: 19.4, top: 20, ...trim },
  { outline: box(at, mid - 3, mid + 3, 7.5, 8.3), base: 20, top: 21, ...trim },
  { outline: box(at, 2, wide - 2, 9, 40), base: 20, top: 22.6, ...plain, roof: "gable", roofHeight: 2.4 },
  // The stage behind is the highest part, with a small domed tower at each front corner.
  { outline: box(at, 0.3, wide - 0.3, 40, deep), top: 25, ...plain },
  { outline: box(at, 0, wide, 39.7, deep), base: 25, top: 25.6, ...trim },
];
for (const u of [2.6, wide - 2.6]) sections.push(
  { outline: box(at, u - 2.5, u + 2.5, 37.6, 42.6), base: 15, top: 28, ...plain },
  { outline: box(at, u - 2.8, u + 2.8, 37.3, 42.9), base: 28, top: 28.6, ...trim },
  { outline: ring(at, u, 40.1, 2.3), base: 28.6, top: 31, wall: DOME, roofColor: DOME, windows: "none", roof: "dome", roofHeight: 2.3 },
);
for (const u of [mid - 4.6, mid, mid + 4.6]) sections.push(
  { outline: box(at, u - 1.1, u + 1.1, 4.4, 4.5), base: 7.6, top: 12.8, wall: GLASS, windows: "none" },
  { outline: box(at, u - 1.3, u + 1.3, -0.1, 0), top: 4, wall: DOOR, windows: "none" },
);
for (const u of [2.9, wide - 2.9]) sections.push({ outline: box(at, u - 1, u + 1, 6.9, 7), base: 7.6, top: 12.4, wall: GLASS, windows: "none" });
save({
  id: THEATER, name: "Teatro San Martín", by: BY,
  shapeSources: ["https://www.openstreetmap.org/way/97329684", commons("Teatro San Martín desde plaza Urquiza.jpg"), commons("Teatro San Martín 2012-09-28 21-02-21.jpg")],
  notes: "The outline is the map's. OpenStreetMap gives 3 m for a building with four floors, and no source we could open gives the real height. Every height, the depth of the stage and the two small domes are estimated from photos against the people and cars in front.",
  sections,
});
