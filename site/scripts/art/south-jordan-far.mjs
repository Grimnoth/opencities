// The white stone of the Jordan River Utah Temple from far away. Up close it is a smooth white that stands in white light after dark, and `npm run landmark` turns that into a dim warm glow in the light shape. This gives that shape the same white, in floodlight.
//   node site/scripts/art/south-jordan-far.mjs   after `npm run landmark`
import { readFileSync, writeFileSync } from "node:fs";
const DAY = { "#c3baa8": "#edeae2", "#c8bfad": "#f3f0e8", "#ada38f": "#d3cec2", "#a99f8c": "#cfcac0" };
const file = new URL("../../../places/us/south-jordan/models/jordan-river-utah-temple.json", import.meta.url), m = JSON.parse(readFileSync(file, "utf8")); let n = 0;
for (const f of m.faces) if (f[1] === "lit" && DAY[f[0]]) { f[0] = DAY[f[0]]; f[1] = "flood"; n++; }
writeFileSync(file, JSON.stringify(m)); console.log(`${n} colors of stone stand in floodlight from far away.`);
