// Writes the ground of Kurlandzki Boulevard into the `pits` of Kraków's place.json: quay, walk, lawn, and the cobbled ramp between two walls. The map's own ground, with a corner only every 32 m, turns all of it into one slant.
//   node site/scripts/art/kurlandzki-ground.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { X, Y, height, lonLat } from "./kurlandzki-lines.mjs";

const spot = (x, y, z) => { const [lon, lat] = lonLat(x, y); return [Math.round(lat * 1e7) / 1e7, Math.round(lon * 1e7) / 1e7, ...(z === undefined ? [] : [Math.round(z * 100) / 100])]; }, floor = [], NAME = "Kurlandzki Boulevard";
for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => spot(X[p], Y[q], height(X[p], q))); floor.push([a, b, c], [a, c, d]); }
const pit = { name: NAME, edge: [[X[0], Y[0]], [X.at(-1), Y[0]], [X.at(-1), Y.at(-1)], [X[0], Y.at(-1)]].map((c) => spot(...c)), floor };
const url = new URL("../../../places/pl/krakow/place.json", import.meta.url), text = readFileSync(url, "utf8"), pits = JSON.parse(text).pits.filter((p) => p.name !== NAME);
writeFileSync(url, text.replace(/ {2}"pits": .*\n/, `  "pits": ${JSON.stringify([...pits, pit])},\n`));
console.log(`${floor.length} pieces, ${pit.edge.length} corners on the rim, ${(JSON.stringify(pit).length / 1000).toFixed(0)} KB`);
