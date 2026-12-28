// Writes the shape of Titanic Belfast: four plain wings around a taller hall. It opened in 2012, so it gets only its main forms at the right height, with plain upright walls and flat roofs. The corners and roofs come from Northern Ireland's laser scan of the coast in 2021. Run it with `node site/scripts/art/titanic-belfast.mjs`.
import { mkdirSync, writeFileSync } from "node:fs";

const at = [54.60813, -5.90993], GROUND = 4.13, KY = 111320, KX = KY * Math.cos((at[0] * Math.PI) / 180), SILVER = "#c6ccd0";
const spot = ([x, y]) => [at[0] + y / KY, at[1] + x / KX].map((v) => Math.round(v * 1e7) / 1e7), round = (v) => Math.round(v * 100) / 100;
/** Corners in meters east and north of the middle, with the roof's height above the sea. */
const WINGS = [
  [[-24.6, 42, 36.7], [2.7, 28.4, 33.5], [1.4, 19.3, 32.6], [-19.3, 6.6, 32.7], [-27.1, 9.3, 33.5]],
  [[17.2, 22.8, 33.5], [42.1, 18.3, 36.3], [24.4, -6.3, 33.3], [18.8, -5.4, 32.7], [13.3, 15.7, 32.8]],
  [[22, -13.3, 33.9], [15.5, -42.2, 35.7], [-7.1, -26.7, 33.3], [6.1, -17.7, 33.4], [18, -11.5, 33.5]],
  [[-21.6, -1, 35], [-38.3, -25.3, 36.4], [-14.1, -29, 32.9], [-11.4, -22, 32.8], [-19.3, -2.5, 34.6]],
];
const sections = WINGS.map((wing) => ({ outline: wing.map(spot), top: round(wing.reduce((s, [, , h]) => s + h, 0) / wing.length - GROUND), wall: SILVER, roofColor: "#a9b0b5", windows: "none" }));
sections.push({ outline: [[9.3, 24.9], [20.2, -11.5], [-9.3, -27.1], [-22.2, 4.4]].map(spot), top: 38.5, wall: "#5d7480", roofColor: "#7d8a92", windows: "none" });

const folder = new URL("../../../places/gb/belfast/buildings/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("w399604756.json", folder), `${JSON.stringify({
  id: "w399604756", name: "Titanic Belfast", by: "jasoncartwright",
  facts: { height: { value: 38.5, source: "https://en.wikipedia.org/wiki/Titanic_Belfast", checked: "2026-12-27" } },
  shapeSources: ["https://www.arcgis.com/home/item.html?id=a8cc7cc1603443139e41b9c6ef5b67f1"],
  notes: "The corners and the heights of the roofs come from the 2021 NI 3D Coastal Survey, and the hall is as high as the building's published height. The building is from 2012, so it is a simple shape with upright walls and flat roofs. The colors are estimated.",
  sections,
}, null, 1).replace(/\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]/g, "[$1, $2]")}\n`);
console.log(`${sections.length} sections`);
