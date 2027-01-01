// Gives the buildings around Arroios in Lisbon the heights that the national laser scan measured, in place of estimates.
//   node site/scripts/art/lisbon-heights.mjs
// Run it again after `npm run new` or `npm run houses` for Lisbon. It changes only heights in scene.json.
// Where the heights come from is in places/pt/lisbon/SOURCES.md. Heights that the map or a contributor records stay.
import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")), file = "../../../places/pt/lisbon/scene.json";
const { heights } = read("./lisbon-heights.json"), scene = read(file);
// The scan has no roof for this one. It shares a wall with the low building behind it, so it gets the same height.
heights.w98735356 = heights.w98735204;
let changed = 0;
for (const b of scene.buildings) {
  const high = b[0] && heights[b[0]];
  if (!high || b[1] === high * 2) continue;
  b[1] = high * 2; // The map counts in half meters.
  changed++;
}
writeFileSync(new URL(file, import.meta.url), JSON.stringify(scene));
console.log(`${changed} of ${Object.keys(heights).length} buildings have a new height.`);
