// Apply the reviewed survey snapshot after building es/alboraia. See the place's SOURCES.md.
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import data from "./alboraia-heights.json" with { type: "json" };

const folder = new URL("../../../places/es/alboraia/", import.meta.url);
const sceneFile = new URL("scene.json", folder), placeFile = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(sceneFile)), place = JSON.parse(readFileSync(placeFile));
const hash = createHash("sha256");
for await (const chunk of createReadStream(process.argv[2] ?? "valencia.osm.pbf")) hash.update(chunk);
if (hash.digest("hex") !== data.extract) throw Error("The extract changed. Review new height, floor and construction tags first.");

const tops = new Map();
for (const group of [data.pnoa2023, data.pnoa2009, data.catastro]) {
  for (const [id, value] of Object.entries(group)) {
    if (tops.has(id) || !(value > 0)) throw Error("Invalid survey entry for " + id);
    const meters = group === data.catastro ? 3.4 * value + 0.6 : value;
    tops.set(id, Math.round(2 * meters));
  }
}
// Match complete baseline rows, including the estimated top and exact outline, across both tables.
const rows = new Map();
for (const [table, key, top] of [[scene.buildings, 0, 1], [scene.parts, 9, 0]]) {
  for (const row of table) {
    const id = row[key];
    if (!tops.has(id)) continue;
    if (rows.has(id)) throw Error("Ambiguous building " + id);
    rows.set(id, { row, top });
  }
}
const baseline = [...tops.keys()].sort().map(id => rows.get(id)?.row);
const digest = createHash("sha256").update(JSON.stringify(baseline)).digest("hex");
if (place.id !== "es/alboraia" || place.counts.guessed !== 6392 || digest !== data.outlines) {
  throw Error("Expected the original Alboraia build. Recheck changed or missing roofs before applying heights.");
}
for (const [id, { row, top }] of rows) row[top] = tops.get(id);
const floors = Object.keys(data.catastro).length;
place.counts.recorded += tops.size - floors;
place.counts.floors += floors;
place.counts.guessed -= tops.size;
place.heights = data.heights;
const [recent, older, catastro] = data.sources;
place.sources = [recent, older, ...place.sources.filter(s => !data.sources.some(d => d.name === s.name)), catastro];
writeFileSync(sceneFile, JSON.stringify(scene) + "\n");
writeFileSync(placeFile, JSON.stringify(place, null, 2) + "\n");
