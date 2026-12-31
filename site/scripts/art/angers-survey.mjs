// Run after angers-roofs.mjs. Measure the remaining blocks and the houses
// with typical mansards over the entire map, including the suburbs.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { area, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { withoutBuildings } from "../../../packages/opencities/src/engine/data.ts";
import { pitched } from "../../../packages/opencities/src/engine/parts.ts";
import { numbersOf } from "../../../packages/opencities/src/engine/squares.ts";
import { surveyor } from "./angers-lidar.mjs";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const outline = (xy) => Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(i * 2, i * 2 + 2));

export async function refine(scene, style, tags, edits, survey) {
  const { tiled } = pitched(scene.buildings, style.tiles, numbersOf(scene.buildings.length, scene.gone));
  const typical = new Map(tiled.map((row) => [row[9], row]));
  let group = 1 + scene.parts.reduce((n, p) => Math.max(n, p[8]), 0);
  const added = [], changed = new Map(), jobs = new Map(), counts = new Map();
  for (const p of scene.parts) counts.set(p[9], (counts.get(p[9]) ?? 0) + 1);
  function queue(id, ring, row, block) {
    const t = tags.get(id);
    if (!t || edits.has(id) || row[1] || counts.get(id) > 1 || t.religion || t["building:part"]) return;
    if (t.amenity === "place_of_worship" || /^(church|cathedral|chapel|ruins|stadium|greenhouse|roof|construction)$/.test(t.building)) return;
    const square = survey.square(ring);
    if (!jobs.has(square)) jobs.set(square, []);
    jobs.get(square).push({ id, ring, row, block, t });
  }
  for (const [id, height, ...xy] of scene.buildings) {
    // When only a colour is known, keep the same generated hipped roof
    // and window spacing. Never flatten a roof just to colour it.
    const row = typical.get(id) ?? [height, 0, 0, 0, 0, 4, "", "", null, id, ...xy];
    queue(id, outline(xy), row, true);
  }
  for (const row of scene.parts) queue(row[9], outline(row.slice(10)), row, false);

  for (const key of [...jobs.keys()].sort()) {
    for (const { id, ring, row, block, t } of jobs.get(key)) {
      const { roof, colour, height } = await survey.measure(ring);
      if (!height) continue;
      const eaves = row[0] - row[3], previous = row.slice(0, 8);
      // Keep recorded roofs, heights, materials and hand-drawn work. An
      // inferred mansard is replaceable, an existing measured gable is not.
      const specified = t.height || t["building:height"] || t.min_height || Object.keys(t).some((k) => k.startsWith("roof:"));
      if (!specified && (block || row[2] === 5) && roof && Math.abs(roof.top - roof.rise - eaves) <= 5 && roof.top > roof.rise + 3) {
        row.splice(0, 5, roof.top, 0, roof.shape, roof.rise, roof.turn);
      }
      // Large plain roofs get parapets and equipment from the renderer.
      // Keep these features even when the colour survey succeeded.
      if (block && !row[2] && row[0] > 14 && area(ring) >= 260) continue;
      if (colour && (block || !row[7]) && !t["roof:colour"] && !t["roof:color"] && !t["roof:material"] &&
          Math.abs(height - (row[0] - row[3] / 2) / 2) <= 3) row[7] = colour;
      if (previous.every((v, k) => v === row[k])) continue;
      if (block) {
        row[8] ??= group++;
        added.push(row);
      }
      changed.set(id, previous.slice(0, 5).some((v, k) => v !== row[k]) ? ["flat", "hipped", "", "gable", "slope"][row[2]] : "colour");
    }
  }
  const result = withoutBuildings(scene, new Set(added.map((p) => p[9])));
  result.parts.push(...added);
  // This sports hall is mapped as a stadium but is covered end to end.
  // The scan's 15 m contour separates the sloping roof from the lower wing.
  const hall = result.stadiums.findIndex(([, x, y]) => x === 1456 && y === 2018);
  if (hall >= 0) {
    const [[, ...xy]] = result.stadiums.splice(hall, 1), id = "w682265981";
    if (tags.get(id)?.building !== "stadium") throw Error("Recheck the sports hall outline");
    result.parts.push(
      [25, 0, 0, 0, 0, 0, "", "#818184", group, id, ...xy],
      [36, 25, 4, 5, 122, 3, "", "#ebe9e8", group, id, 1255, 1928, 1348, 1870, 1357, 1871, 1451, 2022, 1448, 2029, 1438, 2041,
        1383, 2074, 1375, 2073, 1324, 2043, 1314, 2037, 1252, 1939, 1252, 1933],
    );
    changed.set(id, "hall");
  }
  return { result, changed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [folder = "places/fr/angers", extract = ".cache/pdl.osm.pbf"] = process.argv.slice(2);
  const { center, reach } = read(join(folder, "place.json")), { from } = project(center);
  const k = reach * 2.2, a = from([-k, -k]), b = from([k, k]);
  const [buildings] = readExtract(extract, [['way["building"]', 'relation["building"]']], [a.lat, a.lon, b.lat, b.lon].map((n) => Number(n.toFixed(5))));
  const tags = new Map(buildings.map((b) => [b.type[0] + b.id, b.tags]));
  const edits = new Set(readdirSync(join(folder, "buildings")).map((s) => s.split(".")[0]));
  const scene = read(join(folder, "scene.json"));
  if (!scene.models) throw Error("Import the landmarks and run angers-roofs.mjs first");
  const { result, changed } = await refine(scene, read(join(folder, "style.json")), tags, edits, surveyor(center));
  writeFileSync(join(folder, "scene.json"), JSON.stringify(result));
  console.log("Changed", changed.size, "buildings.");
}
