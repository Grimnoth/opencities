// node --experimental-strip-types site/scripts/art/seoul-amisan.mjs
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, rect, round, shape } from "./tools.mjs";

const folder = "places/kr/seoul", at = [37.580085, 126.976895];
const { center } = JSON.parse(readFileSync(`${folder}/place.json`));
const { hills } = JSON.parse(readFileSync(`${folder}/scene.json`));
const spot = project(center).exact({ lat: at[0], lon: at[1] });
const foot = Math.round(groundFrom(hills)(spot) * 10) / 10;
const ground = groundFrom(hills, true);
const grade = (x, z) => ground([spot[0] + 2 * x, spot[1] - 2 * z]) - foot;
const garden = shape();
function wall(x, z, width, depth, top) {
  const edge = rect(x, z, width, depth, top);
  garden.skin("ashlar #b7ab97", [edge.map(([u, , v]) => [u, grade(u, v) - 0.4, v]), edge], { cap: false });
}

// Central run between the returns of the rear wall, short of the chimney site.
// Keep the beds level: the ground already climbs about a metre across them.
const front = 5, base = grade(0, front);
const greens = ["planting #596e38", "planting #708344", "planting #475f32"];
for (const [row, rise] of [1, 1.5, 2, 2.45].entries()) {
  const z = front - 2.5 * row - 1.25, top = base + rise;
  garden.box("stone #c8baa4", 0, z, 17.8, 2.5, top - 0.22, top);
  garden.box("paint #77634b", 0, z - 0.1, 17.2, 2.1, top - 0.05, top + 0.06);

  // Uneven clumps leave soil visible, especially on the lowest step.
  for (let i = 0; i < 12; i++) {
    if (!row && (i === 2 || i === 7 || i === 8)) continue;
    const x = (i - 5.5) * 1.4, phase = i * 4.3 + row * 2.7;
    const middle = z - 0.1 + 0.22 * Math.sin(phase);
    const height = 0.36 + row * 0.07 + 0.14 * Math.cos(phase);
    const ring = (r, y) => round(r, top + y, 9, x, middle);
    garden.skin(greens[(i + row) % 3], [ring(0.6, 0), ring(0.81, height * 0.55), ring(0.47, height)]);
  }
  for (const side of [-1, 1]) wall(side * 8.75, z, 0.3, 2.5, top - 0.22);
  wall(0, z + 1.1, 17.2, 0.3, top - 0.22);
  if (row === 3) wall(0, z - 1.1, 17.2, 0.3, top - 0.22);
}
garden.turn(-1.3);

mkdirSync(".cache", { recursive: true });
const file = ".cache/seoul-amisan.glb";
writeFileSync(file, glb(garden), { flag: "wx" });
try {
  await addLandmark(folder, file, {
    building: "w446766413", name: "Amisan Garden Terraces", at, by: "andyszy",
    open: true, hollow: true, terrainFit: true,
    source: "https://www.openstreetmap.org/way/446766413", credit: "OpenStreetMap contributors", license: "ODbL-1.0",
    notes: "Central flower terraces only. Front from the mapped retaining wall, rear from way 446766417. Estimated setbacks, upper rises, colors and low planting from the Amisan references in SOURCES.md (2026-12-29). Original geometry in site/scripts/art/seoul-amisan.mjs.",
  }, console.log);
} finally {
  unlinkSync(file);
}
