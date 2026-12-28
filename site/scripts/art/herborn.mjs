// Draws Herborn's five landmarks, the church of St. Peter, the station, the churches of Burg and Seelbach, the lookout tower, the Dillturm and the Hexenturm, and puts them on the map, each at its own height on the slope.
// Run with: node site/scripts/art/herborn.mjs places/de/herborn
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";

const folder = process.argv[2] ?? "places/de/herborn", here = (f) => fileURLToPath(new URL(f, import.meta.url)), json = (f) => JSON.parse(readFileSync(f, "utf8")), data = json(here("herborn.json")), out = mkdtempSync(join(tmpdir(), "herborn-"));
const p = project(json(join(folder, "place.json")).center), ground = groundFrom(json(join(folder, "scene.json")).hills);
const SOURCE = "https://hvbg.hessen.de/geoinformation/open-data";
const LIST = [
  { key: "schloss", script: "castle", name: "Herborn Castle", building: "w145793361", replaces: ["w145793872", "w145793319"], notes: "Walls, roofs and heights are measured. Windows, dormers and the slate and stone of each wall are drawn by eye from two photos, and so is the tower with four pinnacles, which the survey leaves out. The west wing's windows are estimated." },
  { key: "rathaus", script: "town-hall", name: "Herborn Town Hall", building: "w1197733826", notes: "Walls, roofs and heights are measured. The block on the market square is drawn by eye from a photo. Its coats of arms are only colors, and the windows of the long wings are estimated." },
  { key: "kirche", script: "church", name: "Herborn Town Church", building: "w145582141", notes: "Walls, roofs and heights are measured. Windows, buttresses, dormers and the clock stage are drawn by eye from two photos. The south windows behind the trees are estimated." },
  { key: "hoheschule", script: "high-school", name: "Hohe Schule", building: "w145465801", notes: "Walls, roofs and heights are measured. The yard side is drawn by eye from a photo, and the windows of the street sides are estimated." },
  { key: "leonhardsturm", script: "tower", name: "Leonhardsturm", building: "w1005279367", notes: "Outline and heights are measured. The arch, its timber framing and the ivy are drawn by eye from a photo. The foot of the arch, behind a tree there, and the two sides it doesn't show are estimated." },
  { key: "petrus", script: "petrus", name: "Pfarrkirche St. Petrus", building: "w145793313", notes: "A simple shape, because the church is from 1959 and its design may be protected. Outline, walls, roofs and heights are measured, and the colors are estimated from a photo. The windows, the bell openings, the cross and the works of art are left out." },
  { key: "bahnhof", script: "station", name: "Bahnhof Herborn", building: "w195713667", notes: "Outline, walls and the heights of the roofs are measured. The curved gable, the pavilion, the turret's dome and the windows of the front are drawn by eye from a photo, because the survey leaves them out. The ends and the platform side are estimated. The colored panes of the great window are plain glass." },
  { key: "burg", script: "burg", name: "Evangelische Kirche Burg", building: "w350326159", notes: "Outline and heights are measured. The tower's curved eaves, the slate gable, and the windows and doors of the west and south sides are drawn by eye from a photo. The windows of the north side and the round end, and the last ones on the south side, are estimated." },
  { key: "seelbach", script: "seelbach", name: "Evangelische Kirche Seelbach", building: "w804181548", notes: "A simple shape, because the hall, the top story of the tower and the spire are from 1952 and 1953 and their design may be protected. Outline, walls and heights are measured, and the colors are estimated from a photo. The windows, dormers, terrace, cornices and clocks are left out." },
  { key: "lookout", script: "lookout", name: "Aussichtsturm Dillblick", building: "w388023165", notes: "A simple shape, because the tower is from 2015 and its design may be protected. Its place and height are measured. The slats, the stairs and the bracing are left out." },
  { key: "dillturm", script: "dill-tower", name: "Dillturm", building: "w145582308", notes: "Its place and the height of the roof are measured. Its width, the top story on its brackets, the openings, doors and the stub of the town wall are drawn by eye from a photo. The sides it doesn't show are estimated." },
  { key: "hexenturm", script: "witch-tower", name: "Hexenturm", building: "w145465786", notes: "Its place, its width and the height of the roof are measured. The slate room with its windows, the openings and the stub of the town wall are drawn by eye from a photo. The sides it doesn't show are estimated." },
];
for (const { key, script, ...o } of LIST) {
  const file = join(out, `${script}.glb`), { at, ground: spots } = data[key], [x, y] = p.to({ lat: at[0], lon: at[1] }), up = (e, n) => ground([x + e * 2, y + n * 2]);
  // The map's own ground may lie a little higher or lower than the survey's, so the spots around the building decide.
  const off = spots.map(([e, n, h]) => up(e, n) - h).sort((a, b) => a - b), lift = (off[3] + off[4]) / 2 - up(0, 0);
  execFileSync(process.execPath, [here(`herborn-${script}.mjs`), file, String(lift)], { stdio: "inherit" });
  await addLandmark(folder, file, { ...o, by: "dnsm", at, source: SOURCE, license: "ODbL-1.0", credit: "Hesse's survey office (HVBG)" }, console.log);
}
