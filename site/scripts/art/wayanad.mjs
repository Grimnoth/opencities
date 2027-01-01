// Two landmarks of Wayanad, and its trees off the streets. The heart-shaped lake on Chembra Peak has OpenStreetMap's outline, and lies on ground that the city's file makes level. The gates of Karapuzha Dam are a simple shape, drawn from openly licensed photos listed in SOURCES.md.
// Run it again after places/in/wayanad is built again: node site/scripts/art/wayanad.mjs
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { onRoads } from "../../../packages/opencities/src/builder/standing.mjs";
import { glb, shape } from "./tools.mjs";

const folder = "places/in/wayanad";
const AT = [11.547293, 76.082766];
/** OpenStreetMap's way 1149213707, in meters east and north of that spot, counterclockwise. */
const LAKE = [[-31, -12], [-30, -21], [-21, -25], [-5, -26], [4, -25], [18, -22], [28, -20], [32, -17], [34, -10], [33, -2], [29, 2], [24, 8], [18, 12], [10, 13], [1, 11], [0, 14], [0, 22], [-4, 26], [-11, 27], [-17, 28], [-25, 24], [-28, 13], [-29, 2]];
const WATER = "glass #4f6f78";

const ring = (high) => LAKE.map(([x, y]) => [x, high, -y]);
const s = shape();
s.skin(WATER, [ring(0.3), ring(0.4)]);

const out = mkdtempSync(join(tmpdir(), "wayanad-")), common = { by: "rajivjc", open: true, terrainFit: true, source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/wayanad.mjs", license: "MIT" };
const add = async (id, s, o) => { const file = join(out, `${id}.glb`); writeFileSync(file, glb(s)); await addLandmark(folder, file, { ...common, ...o }, console.log); };

await add("heart-lake", s, {
  building: "w1149213707", name: "Chembra Peak Heart Lake", at: AT, land: true,
  notes: "The outline is OpenStreetMap's (w1149213707), and so is the height of its water, 1,380 m. The ground under it was made level.",
});

/** Three curved gates between four piers, under a bridge and a yellow hoist. East along the dam, up from the sill under the gates, and south toward the lake.
 * Proportions are from the photo taken straight on (panoramio). The scale and the place on the line are from the outlines that Overture has of the hoist and the tower, 50 m from end to end. The railing on the hoist in the other photo (Wayanad7), taken as 1.1 m high, gives the same within a tenth. How deep the parts are from front to back is by eye. */
function gates() {
  const d = shape(), CONCRETE = "concrete #a39f95", STEEL = "paint #33373a", YELLOW = "paint #d3a532", BAY = 10.8, PIER = 2.7, STEP = BAY + PIER, LOW = -9, WALL = 11.7, END = 35, MID = 2.6;
  const piers = [-1.5, -0.5, 0.5, 1.5].map((i) => MID + i * STEP), west = piers[0] - PIER / 2, east = piers[3] + PIER / 2;
  d.box(CONCRETE, MID, 0, east - west, 7, LOW, 0);
  for (const x of piers) { d.box(CONCRETE, x, 0, PIER, 13, LOW, 9.7); d.box(CONCRETE, x, -2.5, PIER, 3, 9.7, 13); }
  for (const i of [-1, 0, 1]) {
    // A gate bulges toward the lake.
    const side = Array.from({ length: 9 }, (_, k) => { const y = (k / 8) * 7.6; return [Math.sqrt(81 - (y - 4) ** 2) - 9, y]; }), l = MID + i * STEP - BAY / 2, r = l + BAY;
    for (let k = 0; k < 8; k++) {
      const [z0, y0] = side[k], [z1, y1] = side[k + 1];
      d.quad(STEEL, [l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1]);
      d.quad(STEEL, [r, y0, z0 - 0.4], [l, y0, z0 - 0.4], [l, y1, z1 - 0.4], [r, y1, z1 - 0.4]);
    }
  }
  d.box(CONCRETE, MID, 3.2, east - west, 6, 9.7, 12.5);
  d.box(YELLOW, MID, -2.5, east - west - 2, 2, 13, 14.1);
  d.box(CONCRETE, east + 3.3, 2.4, 6.6, 8, LOW, 16.9);
  d.box(CONCRETE, (east + 6.6 + END) / 2, 2.4, END - east - 6.6, 3.4, LOW, WALL);
  d.box(CONCRETE, (west - END) / 2, 2.4, west + END, 3.4, LOW, WALL);
  return d.turn(17.7);
}
await add("karapuzha", gates(), {
  building: "w810414624", name: "Karapuzha Dam", at: [11.61812, 76.174],
  notes: "The dam's gates as a simple shape. Their line and its length are OpenStreetMap's (w810414624). The gates, piers, bridge, hoist and tower are what openly licensed photos show, listed in SOURCES.md. Widths and heights were measured in two of those photos and set to scale with the hoist's and tower's outlines from Overture, good to about a tenth. How deep the parts are is an estimate. The earth dam beside them is the map's own ground.",
});

/** Some treetops hang over a street. Those go. Each tree is three numbers in trees.bin: east and north in half meters, and its height. */
function clearStreets() {
  const file = join(folder, "trees.bin"), bytes = readFileSync(file), all = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), { roads, decks = [] } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  const lines = (list, step) => list.map(([w, ...l]) => [w + 1, Array.from({ length: l.length / step }, (_, i) => l.slice(i * step, i * step + 2))]);
  const street = onRoads([...lines(roads, 2), ...lines(decks, 3)]), kept = [];
  for (let i = 0; i < all.length; i += 3) if (!street([all[i], all[i + 1]])) kept.push(all[i], all[i + 1], all[i + 2]);
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
  console.log(`Took ${(all.length - kept.length) / 3} trees off the streets.`);
}
clearStreets();
