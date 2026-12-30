// Downloads what Ocean Beach's map needs from services that cloud machines can't reach: aerial photos, treetops and the city's street trees.
//
//   node examples/ocean-beach/fetch.mjs OUT_FOLDER
//
// The photos belong in map/ and the rest in data/. README.md says more.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { canopyFor } from "../../packages/opencities/src/builder/canopy.mjs";
import { photosFor } from "../../packages/opencities/src/builder/ground.mjs";
import { cityTrees } from "../../packages/opencities/src/builder/records.mjs";
import { halfOf } from "../../packages/opencities/src/builder/scene.mjs";

const out = process.argv[2];
if (!out) throw new Error("Say where to write: node examples/ocean-beach/fetch.mjs OUT_FOLDER");
const { center, reach, photoSpots = {} } = JSON.parse(readFileSync(new URL("map/place.json", import.meta.url), "utf8")), half = halfOf(reach);
mkdirSync(out, { recursive: true });

console.log("Photo half-widths in meters:", await photosFor(center, reach, out, { country: "us", at: photoSpots }));

const treetop = await canopyFor(center, half, [[-half * 2, -half * 2, half * 2, half * 2]], { country: "us" }), n = Math.ceil(half), dots = Buffer.alloc(n * n);
// One pixel for every 2 meters, from the northwest.
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (treetop([(c * 2 + 1 - half) * 2, (half - r * 2 - 1) * 2])) dots[r * n + c] = 255;
await sharp(dots, { raw: { width: n, height: n, channels: 1 } }).png({ palette: true, colours: 2 }).toFile(join(out, "treetops.png"));
console.log("Treetops cover", Math.round((dots.filter(Boolean).length / dots.length) * 100), "% of the square");

const dLat = half / 111320, dLon = dLat / Math.cos((center[0] * Math.PI) / 180), own = await cityTrees(center, [center[0] - dLat, center[1] - dLon, center[0] + dLat, center[1] + dLon], false, console.log);
writeFileSync(join(out, "street-trees.json.gz"), gzipSync(JSON.stringify(own?.list ?? [])));
console.log((own?.list ?? []).length, "street trees");
