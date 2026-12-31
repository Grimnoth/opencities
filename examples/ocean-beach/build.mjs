// Builds the west end of San Francisco: Ocean Beach, Golden Gate Park's west half, the Outer Richmond, the Outer Sunset and Lands End.
//
//   node examples/ocean-beach/build.mjs SanFrancisco.osm.pbf
//
// The photos, treetops and street trees come from data/, which fetch.mjs downloads. README.md says more.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { addAbout } from "../../packages/opencities/src/builder/about.mjs";
import { addFurniture } from "../../packages/opencities/src/builder/furniture.mjs";
import { addGardens } from "../../packages/opencities/src/builder/gardens.mjs";
import { project, simplify } from "../../packages/opencities/src/builder/geo.mjs";
import { hillsFor } from "../../packages/opencities/src/builder/ground.mjs";
import { measure } from "../../packages/opencities/src/builder/measure.mjs";
import { addPostboxes } from "../../packages/opencities/src/builder/postboxes.mjs";
import { refreshRoads } from "../../packages/opencities/src/builder/refresh.mjs";
import { addRoadFacts } from "../../packages/opencities/src/builder/road-facts.mjs";
import { buildScene, halfOf, readMap } from "../../packages/opencities/src/builder/scene.mjs";
import { addSigns } from "../../packages/opencities/src/builder/signs.mjs";
import { addStreet } from "../../packages/opencities/src/builder/street.mjs";
import { roadsIn } from "../../packages/opencities/src/builder/streets.mjs";
import { addTrains } from "../../packages/opencities/src/builder/trains.mjs";
import { shapeTrees } from "../../packages/opencities/src/builder/tree-shapes.mjs";

const extract = process.argv[2], folder = fileURLToPath(new URL("map", import.meta.url)), data = fileURLToPath(new URL("data", import.meta.url)), say = console.log;
if (!extract) throw new Error("Say which map file to read: node examples/ocean-beach/build.mjs SanFrancisco.osm.pbf");
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { center, reach } = place, half = halfOf(reach);
const save = (name, content) => writeFileSync(join(folder, name), content);

/** Where the aerial photo shows a treetop, by half meters from the center. */
async function treetops() {
  const file = join(data, "treetops.png");
  if (!existsSync(file)) return null;
  const { data: dots, info } = await sharp(file).toColourspace("b-w").extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  return ([x, y]) => dots[Math.floor((half - y / 2) / 2) * info.width + Math.floor((x / 2 + half) / 2)] > 127;
}
const planted = existsSync(join(data, "street-trees.json.gz")) ? JSON.parse(gunzipSync(readFileSync(join(data, "street-trees.json.gz")))) : [];

const models = existsSync(join(folder, "models")) ? readdirSync(join(folder, "models")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(folder, "models", f), "utf8"))) : [];
const map = await readMap(center, reach, "city", { trees: true, extract });
const { hills, relief } = await hillsFor(center, half, 24, { keep: true, say });
// Every house fits, so each keeps its own outline.
const { scene, facts, trees, counts } = buildScene({ center, reach, kind: "city", map, hills, models, canopy: await treetops(), planted, most: 44_200 });
// Jogs of less than 75 cm in a wall go. Without them this map, San Francisco's and Daly City's fit in the memory for maps drawn together (ROOM in engine/beside.ts).
scene.buildings = scene.buildings.map((b) => {
  const ring = Array.from({ length: (b.length - 2) / 2 }, (_, i) => [b[2 + i * 2], b[3 + i * 2]]), plain = simplify([...ring, ring[0]], 1.5).slice(0, -1);
  return plain.length > 3 ? [b[0], b[1], ...plain.flat()] : b;
});
Object.assign(place, { counts, relief: Math.round(relief), built: new Date().toISOString().slice(0, 10) });
delete place.measured;
place.sources = place.sources.filter((s) => !/laser scan/.test(s.used ?? ""));
save("place.json", JSON.stringify(place, null, 2) + "\n");
save("scene.json", JSON.stringify(scene));
save("trees.bin", trees);
save("facts.json", `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
say(counts);

const measured = await measure(folder, say, { canopyFor: treetops });
measured.save();
say(measured.counts, "probably newer than the scan:", measured.newer.length, "open ground in the scan:", measured.empty.length);
// The scan knows where the trees are, and the city's list says which kind they are.
const crowns = readFileSync(join(folder, "trees.bin")), p = project(center);
const shaped = shapeTrees(new Int16Array(crowns.buffer.slice(crowns.byteOffset, crowns.byteOffset + crowns.length)), planted.map((t) => [...p.to(t), t.shape ?? 0]));
save("trees.bin", Buffer.from(shaped.buffer));
await refreshRoads(folder, say, roadsIn(extract));

await addStreet(folder, say, { extract });
await addPostboxes(folder, say, { extract });
await addGardens(folder, say, { extract });
await addRoadFacts(folder, say, { extract });
await addTrains(folder, say, { extract });
await addFurniture(folder, say, true);
await addSigns(folder, say, true);
await addAbout(folder, say, { extract });
