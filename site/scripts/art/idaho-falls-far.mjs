// The temple's white stone from far away. Up close it is a smooth white that stands in white light after dark, and `npm run landmark` turns that into a dim warm glow in the light shape. This gives that shape the same white, in floodlight.
//   node site/scripts/art/idaho-falls-far.mjs   after `npm run landmark`
import { readFileSync, writeFileSync } from "node:fs";
const line = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), back = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const day = (hex) => `#${[1, 3, 5].map((i) => Math.round(255 * back(Math.min(1, line(parseInt(hex.slice(i, i + 2), 16) / 255) * 1.65))).toString(16).padStart(2, "0")).join("")}`;
const STONE = ["#bdbbb5", "#c5c3bd", "#b3b0a9", "#96897a", "#7d7a74"];
for (const name of ["idaho-falls-idaho-temple"]) {
  const file = new URL(`../../../places/us/idaho-falls/models/${name}.json`, import.meta.url), m = JSON.parse(readFileSync(file, "utf8")); let n = 0;
  for (const f of m.faces) if (f[1] === "lit" && STONE.includes(f[0])) { f[0] = day(f[0]); f[1] = "flood"; n++; }
  writeFileSync(file, JSON.stringify(m)); console.log(`${name}: ${n} colors of stone stand in floodlight from far away.`);
}
