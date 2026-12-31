// The white walls of the Bountiful Utah Temple from far away. Up close they are a smooth white that stands in white light after dark, and `npm run landmark` turns that into a dim warm glow in the light shape. This gives that shape the same white, in floodlight.
//   node site/scripts/art/bountiful-far.mjs   after `npm run landmark`
import { readFileSync, writeFileSync } from "node:fs";
const DAY = { "#bebcb6": "#e9e7e1" }; let n = 0;
for (const name of ["", "-entrance"]) {
  const file = new URL(`../../../places/us/bountiful/models/bountiful-utah-temple${name}.json`, import.meta.url), m = JSON.parse(readFileSync(file, "utf8"));
  for (const f of m.faces) if (f[1] === "lit" && DAY[f[0]]) { f[0] = DAY[f[0]]; f[1] = "flood"; n++; }
  writeFileSync(file, JSON.stringify(m));
}
console.log(`${n} colors of stone stand in floodlight from far away.`);
