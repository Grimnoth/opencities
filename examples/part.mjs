// Builds a second map of a city that is wider than one map holds, such as San Francisco's west end. "part" in its place.json names the city.
// The build.mjs in each of these folders calls it, and the photos come from a computer that reaches the photo service.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { addAbout } from "../packages/opencities/src/builder/about.mjs";
import { addFurniture } from "../packages/opencities/src/builder/furniture.mjs";
import { addGardens } from "../packages/opencities/src/builder/gardens.mjs";
import { project, simplify } from "../packages/opencities/src/builder/geo.mjs";
import { hillsFor } from "../packages/opencities/src/builder/ground.mjs";
import { measure } from "../packages/opencities/src/builder/measure.mjs";
import { addPostboxes } from "../packages/opencities/src/builder/postboxes.mjs";
import { addRecords } from "../packages/opencities/src/builder/records.mjs";
import { refreshRoads } from "../packages/opencities/src/builder/refresh.mjs";
import { addRoadFacts } from "../packages/opencities/src/builder/road-facts.mjs";
import { buildScene, halfOf, readMap } from "../packages/opencities/src/builder/scene.mjs";
import { addSigns } from "../packages/opencities/src/builder/signs.mjs";
import { addStreet } from "../packages/opencities/src/builder/street.mjs";
import { roadsIn } from "../packages/opencities/src/builder/streets.mjs";
import { addTrains } from "../packages/opencities/src/builder/trains.mjs";
import { shapeTrees } from "../packages/opencities/src/builder/tree-shapes.mjs";

const say = console.log;

/** Builds the map in `folder` from a file of OpenStreetMap. `data` may hold treetops.png and street-trees.json.gz. `records` adds the houses that the map lacks, from the city's own file in builder/cities. */
export async function buildPart({ folder, extract, data, grid = 24, records = false }) {
  if (!extract) throw new Error("Say which map file to read, a .osm.pbf that holds the whole square.");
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
  const dLat = half / 111320, dLon = dLat / Math.cos((center[0] * Math.PI) / 180), more = records ? await addRecords(map.buildings, center, [center[0] - dLat, center[1] - dLon, center[0] + dLat, center[1] + dLon], "us", say, map.parts, map.ground) : null;
  const { hills, relief } = await hillsFor(center, half, grid, { keep: true, say });
  // Every house fits, so each keeps its own outline.
  const { scene, facts, trees, counts } = buildScene({ center, reach, kind: "city", map, hills, models, canopy: await treetops(), planted, most: 44_200, more: more?.houses });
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
}
