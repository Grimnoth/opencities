// Keep typical trees off streets and out of houses in the dense groves. Run before heritage planting.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { within, onRoads } from "../../../packages/opencities/src/builder/standing.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { thinsAround } from "../../../packages/opencities/src/builder/greenery.mjs";
import { SUBURBS } from "../../../packages/opencities/src/builder/cities/au-brisbane.mjs";

const folder = process.argv[2] ?? "places/au/brisbane", file = join(folder, "trees.bin"), about = join(folder, "place.json"), text = readFileSync(about, "utf8"), { id, center } = JSON.parse(text);
if (id !== "au/brisbane") throw new Error("Expected the Brisbane map.");
const { exact } = project(center), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
const ring = (row, n) => Array.from({ length: (row.length - n) / 2 }, (_, i) => row.slice(n + 2 * i, n + 2 * i + 2));
const house = within([...scene.buildings.map((row) => ring(row, 2)), ...scene.parts.map((row) => ring(row, 10))]);
const street = onRoads(scene.roads.map((row) => [row[0], ring(row, 1)]));
const near = thinsAround(SUBURBS.map(([lat, lon, r]) => [...exact({ lat, lon }), r * 2]));

// Only a typical crown from buildScene has this exact grid position and height.
// Leave the mapped trees, landmarks and hand planting alone.
function guessed(x, y, height) {
  const i = Math.floor(x / 15), j = Math.floor(y / 15), n = (i * 7919 + j) % 100000;
  const roll = (salt) => { const a = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453; return a - Math.floor(a); };
  return x === Math.round((i + 0.15 + 0.7 * roll(3)) * 15) && y === Math.round((j + 0.15 + 0.7 * roll(4)) * 15) && [100, 130].some((h) => Math.round(h * (0.65 + 0.6 * roll(5))) === height);
}

const input = readFileSync(file), rows = [];
for (let i = 0; i < input.length; i += 6) {
  const x = input.readInt16LE(i), y = input.readInt16LE(i + 2), high = input.readInt16LE(i + 4);
  if (near([x, y]) < 1 && guessed(x, y, high) && (house([x, y]) || street([x, y]))) continue;
  rows.push(input.subarray(i, i + 6));
}
writeFileSync(file, Buffer.concat(rows));
writeFileSync(about, text.replace(/("trees": ?)\d+/, `$1${rows.length}`));
console.log(`Brisbane groves: ${input.length / 6 - rows.length} typical crowns on streets or in buildings removed.`);
