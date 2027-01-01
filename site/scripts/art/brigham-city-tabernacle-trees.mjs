// Keeps the walk up to the Box Elder Tabernacle's door open, as openly licensed photos show it: takes out the filled-in trees that stood in front of the building, close beside it and inside it. Only trees.bin changes.
// Run it again after the map is built or measured again: node site/scripts/art/brigham-city-tabernacle-trees.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = new URL("../../../places/us/brigham-city/", import.meta.url), read = (f) => readFileSync(new URL(f, folder));
const p = project(JSON.parse(read("place.json")).center), bytes = read("trees.bin");
const trees = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const [east, north] = p.to({ lat: 41.5054166, lon: -112.0148947 }), turn = (2.4 * Math.PI) / 180;
const kept = [];
for (let i = 0; i < trees.length; i += 3) {
  const x = (trees[i] - east) / 2, y = (trees[i + 1] - north) / 2;  // the map counts in half meters
  // Along and across the building, which lies 2.4 degrees off east.
  const u = x * Math.cos(turn) - y * Math.sin(turn), v = x * Math.sin(turn) + y * Math.cos(turn);
  if (!((u > -48 && u < 20 && Math.abs(v) < 14) || (u > -50 && u < 8 && v > -34 && v < 8))) kept.push(trees[i], trees[i + 1], trees[i + 2]);
}
writeFileSync(new URL("trees.bin", folder), Buffer.from(Int16Array.from(kept).buffer));
console.log(`${(trees.length - kept.length) / 3} trees taken out, ${kept.length / 3} left.`);
