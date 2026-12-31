// The stone of the McAllen Texas Temple from far away. Up close it is a smooth stone that stands in light after dark, and `npm run landmark` turns that into a dim glow in the light shape. This gives that shape the same stone, in floodlight.
//   node site/scripts/art/mcallen-temple-far.mjs   after `npm run landmark`
import { readFileSync, writeFileSync } from "node:fs";
const DAY = { "#a4866a": "#dfc3a0", "#ae9076": "#e9cfaf", "#b09378": "#ebd2b2", "#8c7158": "#c6aa88", "#b99c82": "#f2dcbf" };
const file = new URL("../../../places/us/mcallen/models/mcallen-texas-temple.json", import.meta.url), m = JSON.parse(readFileSync(file, "utf8")); let n = 0;
for (const f of m.faces) if (f[1] === "lit" && DAY[f[0]]) { f[0] = DAY[f[0]]; f[1] = "flood"; n++; }
writeFileSync(file, JSON.stringify(m)); console.log(`${n} colors of stone stand in floodlight from far away.`);
