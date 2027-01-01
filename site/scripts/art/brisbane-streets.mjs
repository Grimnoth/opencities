// Brisbane only. Run after the road pass, before fitting the models to the
// ground. Check each sample against both the scan and the corrected grade.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOF } from "../../../packages/opencities/src/engine/parts.ts";
import { overTracks } from "./brisbane-railways.mjs";

const folder = process.argv[2] ?? "places/au/brisbane";
const read = name => JSON.parse(readFileSync(join(folder, name + ".json"), "utf8"));
if (read("place").center.join() !== "-27.469,153.029") throw Error("Check the Brisbane origin");
const scene = read("scene");

// Macrossan Street, OSM way 35422748, has no recorded width. The footpath
// centres at crossing 1195521044 are about 14 m apart. Allow room for the
// two turn lanes, the uphill lane and the kerbs seen in street photos.
const street = scene.roads.find(r => r.join() === "6,598,1408,608,1398,634,1382,709,1341,731,1333");
if (street) street[0] = 10.5;

// The 25 m grid dips into the lot north of the street and back up again.
// Estimate a continuous grade from Adelaide Street to the bend at Howard
// Street. Only change the three samples that pull down the road. Steps are
// differences in decimetres, so cancel each change at the following sample.
const { half, across, steps, fine } = scene.hills;
const cell = 2 * half / (across - 1);
function grade(east, north, before, after) {
  if (cell !== 25 || fine) throw Error("Check the Brisbane ground grid");
  const at = (half - north) / cell * across + (half + east) / cell;
  let h = 0;
  for (let i=0; i<=at; i++) h += steps[i];
  if (h === after) return;
  if (h !== before) throw Error(`Check the ground at ${east}, ${north}: got ${h}, expected ${before} or ${after}`);
  steps[at] += after - before;
  steps[at+1] -= after - before;
}
// The first bend passes over one corner of the triangle to the north.
grade(325,725,23,166);
grade(325,700,53,146);
grade(350,700,82,127);

// The scan caught three excavations. Continue the street grades across
// the lots from the undisturbed ground on either side.
// Adelaide Street at Soleil
grade(350,750,36,174);
grade(350,725,1,147);
// Charlotte Street
grade(-225,-150,78,95);
grade(-200,-150,71,92);
grade(-175,-150,81,93);
grade(-250,-175,67,98);
grade(-225,-175,0,95);
grade(-200,-175,0,93);
grade(-175,-175,67,93);
grade(-250,-200,64,96);
grade(-225,-200,0,92);
grade(-200,-200,23,90);
// Mary and Margaret streets
grade(-50,-250,1,96);
grade(-25,-250,52,98);
grade(-75,-275,25,91);
grade(-50,-275,0,93);
grade(-25,-275,0,94);
grade(0,-275,37,93);
grade(-75,-300,0,89);
grade(-50,-300,0,90);
grade(-25,-300,0,90);
grade(0,-300,0,91);
grade(-75,-325,76,86);
grade(-50,-325,0,87);
grade(-25,-325,0,86);
grade(-50,-350,61,84);
grade(-25,-350,21,85);

// Photos show open ground between Waterfront Place and the river
// walk. Drop only these two old, unlabelled footprints on the cleared site.
// Like addToScene, keep the original numbers for the colours of nearby roofs.
const gone = new Set(scene.gone);
const cleared = new Set(["346,-116,327,-111,333,-139,353,-135", "269,-39,284,-39,290,-9,264,-19"]);
// Both Adelaide Street shelters at King George Square have open sides.
// On the first build they are plain boxes. On the next, the builder keeps
// their group numbers and puts them straight into the list of sections.
const shelters = new Map([
  ["w482580487", [[-956,20],[-950,14],[-935,26],[-946,34],[-961,41],[-967,37]]],
  ["w482580489", [[-905,82],[-893,68],[-869,81],[-884,99]]],
]);
let nth = -1;
scene.buildings = scene.buildings.filter(([id, height, ...outline]) => {
  do nth++; while (gone.has(nth));
  if (shelters.has(id)) {
    scene.parts.push([height, 0, 0, 0, 0, 0, "", "", 300000 + nth, id, ...outline]);
    gone.add(nth);
    return false;
  }
  if (id || !cleared.has(outline.join())) return true;
  gone.add(nth);
  return false;
});
if (gone.size) scene.gone = [...gone].sort((a, b) => a - b);
// The road pass draws a raised path as a narrow street with asphalt. These are
// concrete walks over the river and two footbridges. Name them by their ends,
// in half metres. Where people walk and ride side by side, half the deck is
// grey. The widths are estimates. The Botanic Gardens Riverwalk has two paths,
// three metres apart, which would overlap as streets.
const walks = [
  ["New Farm Riverwalk", "shared", 6, 1912,1111, 2305,-448],
  ["City Reach Boardwalk", "walk", 5, 488,819, 450,732],
  ["City Botanic Gardens Riverwalk, the bikes", "cycle", 3, 424,-676, 408,-973],
  ["City Botanic Gardens Riverwalk, the walk", "walk", 3, 424,-676, 409,-979],
  ["Mangrove Walk", "walk", 5, -719,-1581, -210,-2194],
  ["Ferrymans Bridge", "shared", 5, 1632,-802, 1633,-870],
  ["Fern Gully Bridge", "walk", 5, -2225,1534, -2410,1537],
];
scene.deckPaths ??= {};
scene.deckColors ??= scene.decks.map(() => "");
for (const [name, kind, width, ...ends] of walks) {
  const n = scene.decks.findIndex((d) => [d[1], d[2], d.at(-3), d.at(-2)].join() === ends.join());
  if (n < 0) throw Error("Check the path " + name);
  const d = scene.decks[n], spots = new Set();
  d[0] = width;
  scene.deckPaths[n] = kind;
  scene.deckColors[n] = "#d9d7ca";
  // Where the path is low, the road pass also drew the street under it.
  for (let i = 1; i < d.length; i += 3) spots.add(d[i] + "," + d[i + 1]);
  const keep = scene.roads.map(([wide, ...r]) => wide > 5 || r.some((_, i) => i % 2 === 0 && !spots.has(r[i] + "," + r[i + 1])));
  let next = 0;
  const to = keep.map((k) => (k ? next++ : -1));
  scene.roads = scene.roads.filter((_, i) => keep[i]);
  scene.oneWay.roads = scene.oneWay.roads.map((i) => to[i]).filter((i) => i >= 0);
}
overTracks(scene, read("rails"));
for (const [id, posts] of shelters) {
  const roof = scene.parts.find((p) => p[9] === id);
  if (!roof) throw Error("Check the shelter at King George Square, " + id);
  if (roof[1] === 7 && roof[2] === ROOF.arcade) continue;
  roof.splice(0, 8, 8, 7, ROOF.arcade, 0, 0, 3, "#697377", "#9ba4a7");
  for (const [x, y] of posts) {
    scene.parts.push([7, 0, 0, 0, 0, 3, "#797f83", "", roof[8], id, x-0.5,y-0.5, x+0.5,y-0.5, x+0.5,y+0.5, x-0.5,y+0.5]);
  }
}
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));

// The shop at 62 Queen Street is on the lower ground floor. A surface
// shopfront here would instead land on the next building along the mall.
const { shops, ...about } = read("street");
const lower = shops.find((s) => s.id === "n10594245853");
if (lower && !lower.level) {
  lower.level = "-1";
  writeFileSync(join(folder, "street.json"), `${JSON.stringify(about).slice(0, -1)},"shops":[\n${shops.map((s) => JSON.stringify(s)).join(",\n")}\n]}\n`);
}
