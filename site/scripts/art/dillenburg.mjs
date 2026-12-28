// Draws Dillenburg's landmarks and puts them on the map, each at its own height on the slope.
// Run with: node site/scripts/art/dillenburg.mjs places/de/dillenburg
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";

const folder = process.argv[2] ?? "places/de/dillenburg", here = (f) => fileURLToPath(new URL(f, import.meta.url)), json = (f) => JSON.parse(readFileSync(f, "utf8")), data = json(here("dillenburg.json")), out = mkdtempSync(join(tmpdir(), "dillenburg-"));
const p = project(json(join(folder, "place.json")).center), ground = groundFrom(json(join(folder, "scene.json")).hills);
const SOURCE = "https://hvbg.hessen.de/geoinformation/open-data";
const LIST = [
  { key: "wilhelmsturm", script: "tower", name: "Wilhelmsturm", building: "w26166672", notes: "The base's outline and height and the tower's width and heights are measured. Windows, battlements, turrets and dormers are drawn by eye from photos. The sides they don't show are estimated." },
  { key: "kirche", script: "church", name: "Dillenburg Town Church", building: "w209860406", notes: "Walls, roofs and heights are measured. Windows, the clock and the weathervane are drawn by eye from photos. The sides they don't show are estimated." },
  { key: "rathaus", script: "town-hall", name: "Old Town Hall", building: "w786147713", notes: "Walls, roofs and heights are measured. Windows, doors, timber framing, the gable and the turret are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "orangerie", script: "orangery", name: "Orangery", building: "w98492122", notes: "Walls, roofs and heights are measured. Windows, the door, the roof windows, the ivy and the turret are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "reithaus", script: "riding-hall", name: "Riding Hall", building: "w98492118", notes: "Walls, roofs and heights are measured. The front's windows, door, pediment, clock, roof windows and chimneys are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "forstdenkmal", script: "forest-memorial", name: "Forstdenkmal", building: "n6490963279", source: "https://commons.wikimedia.org/wiki/File:Dillenburg_Forstdenkmal.JPG", credit: "Useibert (photo)", notes: "Drawn by eye from a photo. The sizes and the way it faces are estimated." },
  { key: "bahnhof", script: "station", name: "Bahnhof Dillenburg", building: "w98326751", notes: "Walls, roofs and heights are measured. Windows, doors, the gable, the clock, the awnings and the chimneys are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "villa", script: "villa", name: "Villa Grün", building: "w27232015", notes: "Walls, roofs and heights are measured. The garden front's windows, columns, pediment, roof windows, chimneys, steps and ivy are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "haus18", script: "timber-houses", name: "Hauptstraße 18", building: "w1064629680", notes: "Walls, roofs and heights are measured. The front's timbering, windows, doors and dormers are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "haus20", script: "timber-houses", name: "Hauptstraße 20", building: "w1064629679", notes: "Walls, roofs and heights are measured. The front's timbering, windows, doors and dormers are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "archiv", script: "archive", name: "Old Archive Building", building: "w206542904", notes: "Walls, roof and heights are measured. The windows, pilasters, pediment, dormers and turret are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "forstamt", script: "forestry", name: "Hartighaus", building: "w786147712", notes: "Walls, roof and heights are measured. The timbering, windows, plaque, roof windows and chimney are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "bismarck", script: "bismarck", name: "Bismarcktempel", building: "n3055053853", source: "https://commons.wikimedia.org/wiki/File:Bismarcktempel_(Dillenburg)-01.jpg", credit: "Muck (photo)", notes: "Drawn by eye from a photo. The sizes and the way it faces are estimated." },
  { key: "schloss", script: "palace", name: "Stadtschloss", building: "w206543103", notes: "Walls, roofs and heights are measured. The windows, dormers, balcony and archway are drawn by eye from a photo. The sides it doesn't show are estimated." },
];
for (const { key, script, ...o } of LIST) {
  const file = join(out, `${script}.glb`), { at, ground: spots = [] } = data[key], [x, y] = p.to({ lat: at[0], lon: at[1] }), up = (e, n) => ground([x + e * 2, y + n * 2]);
  // The map's own ground may lie a little higher or lower than the survey's, so the spots around the building decide.
  const off = spots.map(([e, n, h]) => up(e, n) - h).sort((a, b) => a - b), lift = spots.length ? (off[3] + off[4]) / 2 - up(0, 0) : 0;
  execFileSync(process.execPath, [here(`dillenburg-${script}.mjs`), file, String(lift), key], { stdio: "inherit" });
  await addLandmark(folder, file, { by: "dnsm", at, source: SOURCE, license: "ODbL-1.0", credit: "Hesse's survey office (HVBG)", ...o }, console.log);
}

// The survey's forest hides the Bismarcktempel, which stands open above the town. A small clearing goes around it, and a little further downhill to the southwest, where it looks out. Trees are kept as x, y and height, in half meters.
const trees = join(folder, "trees.bin"), bytes = readFileSync(trees), list = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), kept = [];
const [tx, ty] = p.to({ lat: data.bismarck.at[0], lon: data.bismarck.at[1] });
const cleared = (x, y) => { const e = (x - tx) / 2, n = (y - ty) / 2, far = Math.hypot(e, n); return far < 15 || (far < 35 && -(e + n) / Math.SQRT2 > far * Math.cos((35 * Math.PI) / 180)); };
for (let i = 0; i < list.length; i += 3) if (!cleared(list[i], list[i + 1])) kept.push(list[i], list[i + 1], list[i + 2]);
if (kept.length < list.length) { writeFileSync(trees, Buffer.from(Int16Array.from(kept).buffer)); console.log(`Trees taken away around the Bismarcktempel: ${(list.length - kept.length) / 3}`); }
