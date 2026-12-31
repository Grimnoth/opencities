// Restore one map's reviewed heights after building the original scene. See LESSONS.md.
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, writeFileSync } from "node:fs";

const ledger = JSON.parse(readFileSync(new URL(import.meta.url.replace(/\.mjs$/, ".json"))));
const folder = new URL("../../../places/" + ledger.id + "/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const bytes = readFileSync(file), scene = JSON.parse(bytes), place = JSON.parse(readFileSync(manifest));
const hash = createHash("sha256");
for await (const chunk of createReadStream(process.argv[2] ?? "valencia.osm.pbf")) hash.update(chunk);
if (hash.digest("hex") !== ledger.extract || createHash("sha256").update(bytes).digest("hex") !== ledger.scene ||
    place.id !== ledger.id || place.counts.guessed !== ledger.guessed) {
  throw Error("Source or base build changed. Review outlines and survey eligibility before applying heights.");
}

// IGN-only buildings have ID zero. Their row numbers are valid only in this exact scene.
const rows = new Map();
for (const [table, key, top] of [[scene.buildings, 0, 1], [scene.parts, 9, 0]]) {
  for (const [i, row] of table.entries()) {
    const id = row[key] || (key === 0 && !place.counts.joined ? "ign:" + i : null);
    if (id) rows.set(id, rows.has(id) ? null : { row, top });
  }
}
let count = 0;
for (const survey of Object.values(ledger.meters)) for (const [id, meters] of Object.entries(survey)) {
  const match = rows.get(id);
  if (!match || !(meters > 0) || !Number.isInteger(2 * meters)) throw Error("Check survey entry " + id);
  match.row[match.top] = 2 * meters;
  rows.delete(id);
  count++;
}
place.counts.recorded += count;
place.counts.floors += ledger.ignFloors;
place.counts.guessed -= count + ledger.ignFloors;
place.counts.bridges = scene.decks.length;
place.heights = ledger.heights;
for (const source of ledger.sources) if (!place.sources.some(s => s.url === source.url)) place.sources.push(source);
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, JSON.stringify(place, null, 2) + "\n");
