// Run from the repository root after building Barcelona. See its SOURCES.md.
// Six Carrer de Salvà footprints omitted by the city-wide size cut.
// OpenStreetMap contributors, ODbL. Map id, levels and half-metre pairs
// relative to Barcelona's centre, in the same grid as the scene builder.
import { readFileSync, writeFileSync } from "node:fs";
import { outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { area, tidy } from "../../../packages/opencities/src/builder/geo.mjs";
import { heightOf } from "../../../packages/opencities/src/builder/sections.mjs";

const houses = [
  ["r17519377", 4, -598, -2849.3, -591.5, -2852.5, -595.1, -2859.7, -593, -2860.7, -589.4, -2853.5, -556.6, -2869.6, -567.7, -2892.5, -608.7, -2870.6],
  ["w1276474469", 7, -818.6, -3457.1, -821.8, -3468.5, -849.9, -3460.5, -846.9, -3449.1],
  ["w1276474501", 1, -858.1, -3555.2, -873.9, -3550.7, -867.9, -3528.2, -852.3, -3532.6, -852.7, -3534.3, -856.9, -3533.4, -858.6, -3539.6, -854.4, -3540.7, -855.8, -3546.3, -860.1, -3545.3, -861.9, -3551.6, -857.5, -3552.9],
  ["w1276474502", 6, -852.9, -3471.6, -849.9, -3460.5, -825.2, -3467.5, -828.3, -3479],
  ["w1278066409", 7, -882.5, -3508.2, -885.6, -3519.5, -900.3, -3515.5, -899.2, -3510.8, -908.2, -3508.4, -909.4, -3512.9, -924.3, -3508.8, -921.1, -3497.5],
  ["w1278066418", 7, -901.5, -3520.2, -900.3, -3515.5, -885.6, -3519.5, -888.6, -3531, -927.5, -3520.2, -924.3, -3508.8, -909.4, -3512.9, -910.8, -3517.6],
];

const folder = "places/es/barcelona/";
const place = JSON.parse(readFileSync(folder + "place.json", "utf8"));
if (place.center[0] !== 41.387 || place.center[1] !== 2.1701) throw new Error("Reproject the outlines for the new centre first.");
const scene = JSON.parse(readFileSync(folder + "scene.json", "utf8"));
const present = outlinesOf(scene);
let added = 0;
for (const [id, levels, ...xy] of houses) {
  // A later extract can already have drawn the house, including as parts.
  if (present.has(id)) continue;
  const ring = tidy(Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(i * 2, i * 2 + 2).map(Math.round)));
  if (!ring || area(ring) < 12) throw new Error("Check the outline of " + id);
  const [height] = heightOf({ "building:levels": String(levels) }, 0);
  // Append so that the numbers that choose other houses' looks stay put.
  scene.buildings.push([id, Math.round(height * 2), ...ring.flat()]);
  added++;
}
if (added) {
  place.counts.drawn += added;
  place.counts.floors += added;
  writeFileSync(folder + "scene.json", JSON.stringify(scene));
  // Keep the five translated landmark entries on one line each.
  const data = JSON.stringify(place, null, 2);
  const rows = place.landmarks.map((l) => "    " + JSON.stringify(l)).join(",\n");
  writeFileSync(folder + "place.json", data.replace(/"landmarks": \[\n[\s\S]*?\n  \]/, '"landmarks": [\n' + rows + "\n  ]"));
}
console.log("Restored " + added + " buildings on Carrer de Salvà.");
