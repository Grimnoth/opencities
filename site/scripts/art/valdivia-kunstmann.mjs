// The giant barrel in front of the Kunstmann brewery in Valdivia, in code.
// node site/scripts/art/valdivia-kunstmann.mjs OUT_FOLDER [places/cl/valdivia]
// With the place's folder it also puts the barrel on the map.
// The shape and colors come from openly licensed photos, listed in places/cl/valdivia/SOURCES.md. The size is estimated.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, round, shape } from "./tools.mjs";

const [out, folder] = process.argv.slice(2);
if (!out) throw new Error("Usage: node site/scripts/art/valdivia-kunstmann.mjs OUT_FOLDER");
mkdirSync(out, { recursive: true });

const s = shape(), { PI, cos, sin } = Math, high = 6, staves = 40, woods = ["paint #b98a55", "paint #b08049", "paint #c19460"], iron = "metal #2f3033";
// How wide the barrel is at each height, from its foot to its top.
const belly = [[0, 1.72], [0.75, 1.92], [1.5, 2.06], [2.25, 2.14], [3, 2.17], [3.75, 2.14], [4.5, 2.06], [5.25, 1.92], [high, 1.72]];
const spot = (k, r, u) => { const a = (k / staves) * 2 * PI; return [r * cos(a), u, -r * sin(a)]; };
for (let k = 0; k < staves; k++) for (let i = 0; i + 1 < belly.length; i++) { const [[u, r], [v, q]] = [belly[i], belly[i + 1]]; s.quad(woods[(k * 7) % 5 % 3], spot(k, r, u), spot(k + 1, r, u), spot(k + 1, q, v), spot(k, q, v)); }
// The lid lies a little below the rim.
s.skin(woods[1], [round(1.6, high - 0.3, staves), round(1.6, high - 0.25, staves)]);
s.skin(iron, [round(1.6, high - 0.25, staves), round(1.6, high, staves)].map((r) => r.toReversed()), { cap: false });
s.skin(iron, [round(1.76, high, staves), round(1.6, high, staves)], { cap: false });
// Four iron hoops: at the rim, and one low, one in the middle and one high.
for (const u of [1.3, 2.85, 4.35, high - 0.22]) s.skin(iron, [[u, 0], [u, 0.05], [u + 0.22, 0.05], [u + 0.22, 0]].map(([h, more]) => round(along(belly, h) + more, h, staves)), { cap: false });
writeFileSync(`${out}/barrel.glb`, glb(s));
if (folder) await addLandmark(folder, `${out}/barrel.glb`, {
  id: "barril-kunstmann", building: "w499747520", partly: true, name: "Museo de la Cerveza", at: [-39.837425, -73.277858], by: "luisns", license: "MIT",
  source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/valdivia-kunstmann.mjs",
  notes: "Only the giant wooden barrel in front of the museum and brewery, beside the road and without its sign. The museum keeps its plain block, because no open photo of it was found. Its spot is read from the brewery's own visitor map and is good to about 5 m. Its height of 6 m is estimated from openly licensed photos.",
}, console.log);
