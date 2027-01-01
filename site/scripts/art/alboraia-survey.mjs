// Apply one reviewed set of heights after the earlier survey pass documented in LESSONS.md.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL(import.meta.url.replace(/\.mjs$/, ".json"))));
const folder = new URL("../../../places/" + data.id + "/", import.meta.url);
const file = new URL("scene.json", folder), manifest = new URL("place.json", folder);
const scene = JSON.parse(readFileSync(file)), original = readFileSync(manifest, "utf8");
const place = JSON.parse(original);
const facts = JSON.parse(readFileSync(new URL("facts.json", folder)));
const landmarks = new Set(place.landmarks.flatMap(item => [item.id, ...(item.also ?? [])]));
const input = [place.center, scene.reach, scene.joinedFrom, scene.buildings, scene.parts];
const digest = createHash("sha256").update(JSON.stringify(input)).digest("hex");
if (place.id !== data.id || place.counts.guessed !== data.guessed || digest !== data.scene) {
  throw Error("The building survey needs the original scene and height counts. Review the changed map first.");
}

const rows = new Map();
let group = 0;
for (const [table, key, top] of [[scene.buildings, 0, 1], [scene.parts, 9, 0]]) {
  for (const row of table) {
    if (key === 9) group = Math.max(group, row[8]);
    const id = row[key];
    if (id) rows.set(id, rows.has(id) ? null : { row, top });
  }
}
function half(meters) {
  if (!Number.isFinite(meters) || meters < 3 || meters > 60 || !Number.isInteger(2 * meters)) throw Error("Invalid roof height");
  return 2 * meters;
}
function take(id) {
  const match = rows.get(id);
  if (!match || !/^w\d+$/.test(id)) throw Error("Expected one building for " + id);
  if (facts[id]?.height != null || facts[id]?.floors != null || landmarks.has(id) ||
      existsSync(new URL("buildings/" + id + ".json", folder))) {
    throw Error("Preserve the mapped building " + id);
  }
  rows.delete(id);
  return match;
}
const replacements = new Set(data.replaces2009);
let measured = 0;
for (const source of [data.pnoa2023, data.pnoa2015, data.catastro]) {
  for (const [id, value] of Object.entries(source)) {
    const { row, top } = take(id);
    if (source === data.catastro) {
      if (!Number.isInteger(value) || value <= 0 || value > 12) throw Error("Invalid floor count");
      row[top] = Math.round(2 * (3.4 * value + 0.6));
    } else {
      row[top] = half(value);
      if (!replacements.delete(id)) measured++;
    }
  }
}
if (replacements.size) throw Error("Missing replacement for a 2009 measurement");

// Upper sections start at the terrace elevation and inherit any mapped wall and roof colours.
const remove = new Set();
for (const [id, [height, ...sections]] of Object.entries(data.steps)) {
  const { row, top } = take(id);
  const low = half(height), finish = top ? [0, "", ""] : row.slice(5, 8);
  const number = top ? ++group : row[8];
  if (top) {
    remove.add(row);
    scene.parts.push([low, 0, 0, 0, 0, ...finish, number, id, ...row.slice(2)]);
  } else row[0] = low;
  for (const [meters, ...ring] of sections) {
    const high = half(meters);
    if (high <= low || ring.length < 6 || ring.length % 2 || !ring.every(Number.isInteger)) {
      throw Error("Invalid roof section for " + id);
    }
    scene.parts.push([high, low, 0, 0, 0, ...finish, number, id, ...ring]);
  }
  measured++;
}
scene.buildings = scene.buildings.filter(row => !remove.has(row));
if (scene.joinedFrom != null) scene.joinedFrom -= remove.size;
const floors = Object.keys(data.catastro).length;
place.counts.recorded += measured;
place.counts.floors += floors;
place.counts.guessed -= measured + floors;
place.counts.sections = scene.parts.length;
if (place.counts.guessed < 0) throw Error("Inconsistent source counts");
place.heights = data.heights;
for (const source of data.sources) {
  const existing = place.sources.find(s => s.url === source.url);
  if (existing) {
    if (existing.license !== source.license) throw Error("Source license changed");
    if (!existing.used.includes(source.used)) existing.used = existing.used.replace(/[. ]+$/, "") + ". " + source.used;
  }
  else place.sources.push(source);
}
// Keep the map's original compact lists and all unrelated fields byte-for-byte.
let text = original;
for (const key of ["counts", "heights", "sources"]) {
  const pattern = new RegExp('^  "' + key + '": [\\s\\S]*?(?=,?\\n(?:  "|}))', "m");
  const block = JSON.stringify({ [key]: place[key] }, null, 2).slice(2, -2);
  text = text.replace(pattern, () => block);
}
if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(place)) throw Error("Check place.json formatting");
writeFileSync(file, JSON.stringify(scene));
writeFileSync(manifest, text);
