// Takes the windows off Long Beach's oil tanks, silos and refinery columns. The map counts them as buildings, so they would look like apartment towers.
//   node site/scripts/art/long-beach-plain.mjs places/us/long-beach
// Run it last, after every model. Their heights don't change. long-beach-plain.json lists them: what OpenStreetMap calls a tank, silo or cooling tower,
// and the unnamed, slim industrial buildings over 12 m west of the Los Angeles River.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { tank, steel } = JSON.parse(readFileSync(new URL("./long-beach-plain.json", import.meta.url), "utf8")), WALL = new Map([...tank.map((id) => [id, ["#dcdad2", "#e6e4dd"]]), ...steel.map((id) => [id, ["#b3b1aa", "#a3a19b"]])]);
const path = join(process.argv[2] ?? "places/us/long-beach", "scene.json"), scene = JSON.parse(readFileSync(path, "utf8")), old = new Set(scene.gone ?? []), gone = [...old], NONE = 3;
scene.parts ??= [];
for (const p of scene.parts) if (WALL.has(p[9])) [p[5], p[6], p[7]] = [NONE, ...WALL.get(p[9])];
let group = scene.parts.reduce((m, p) => Math.max(m, p[8]), 0), at = -1, count = 0;
const keep = [];
for (const b of scene.buildings) {
  // Remember where each one was, so every other building keeps its look.
  do at++; while (old.has(at));
  const colors = WALL.get(b[0]);
  if (!colors) { keep.push(b); continue; }
  scene.parts.push([b[1], 0, 0, 0, 0, NONE, ...colors, ++group, b[0], ...b.slice(2)]); gone.push(at); count++;
}
scene.buildings = keep;
if (gone.length) scene.gone = gone.sort((a, b) => a - b);
writeFileSync(path, JSON.stringify(scene));
console.log(`${count} tanks and columns lost their windows.`);
