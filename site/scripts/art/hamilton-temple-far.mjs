// The temple's white walls from far away. Up close they are a smooth white that stands in white light after dark, and `npm run landmark` turns that into a dim warm glow in the light shape. This gives that shape the same white, in floodlight.
//   node site/scripts/art/hamilton-temple-far.mjs   after `npm run landmark`
import { readFileSync, writeFileSync } from "node:fs";
const line = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), back = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), WALLS = ["#bdb9ad", "#b3ac9c"];
const day = (hex) => `#${[1, 3, 5].map((i) => Math.round(255 * back(Math.min(1, line(parseInt(hex.slice(i, i + 2), 16) / 255) * 1.65))).toString(16).padStart(2, "0")).join("")}`;
const file = new URL("../../../places/nz/hamilton/models/hamilton-new-zealand-temple.json", import.meta.url), m = JSON.parse(readFileSync(file, "utf8")); let n = 0;
for (const f of m.faces) if (f[1] === "lit" && WALLS.includes(f[0])) { f[0] = day(f[0]); f[1] = "flood"; n++; }
writeFileSync(file, JSON.stringify(m)); console.log(`${n} colors of wall stand in floodlight from far away.`);
