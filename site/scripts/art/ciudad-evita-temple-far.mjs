// The gray stone of the temple in Ciudad Evita from far away. Up close it is a smooth stone that stands in white light after dark, and `npm run landmark` turns that into a dim warm glow in the light shape. This gives that shape the same stone, in floodlight.
//   node site/scripts/art/ciudad-evita-temple-far.mjs   after `npm run landmark`
import { readFileSync, writeFileSync } from "node:fs";
const DAY = { "#a9abab": "#d4d6d6", "#c4c8c9": "#eff2f2" };
const file = new URL("../../../places/ar/ciudad-evita/models/buenos-aires-argentina-temple.json", import.meta.url), m = JSON.parse(readFileSync(file, "utf8")); let n = 0;
for (const f of m.faces) if (f[1] === "lit" && DAY[f[0]]) { f[0] = DAY[f[0]]; f[1] = "flood"; n++; }
writeFileSync(file, JSON.stringify(m)); console.log(`${n} colors of stone stand in floodlight from far away.`);
