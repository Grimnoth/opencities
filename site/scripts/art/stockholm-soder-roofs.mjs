// Puts the typical roofs and plaster colors of builder/stockholm.mjs on Södermalm's houses in a finished map, the way npm run new does, without building all of Stockholm again.
// Run with: node site/scripts/art/stockholm-soder-roofs.mjs. A house that already has sections, a file in buildings/ or a model stays as it is.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { area, boxOf, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { sharedWalls } from "../../../packages/opencities/src/builder/mansard.mjs";
import { overpass } from "../../../packages/opencities/src/builder/net.mjs";
import { takesRoof, typicalRow } from "../../../packages/opencities/src/builder/scene.mjs";
import { sodermalmRoofs } from "../../../packages/opencities/src/builder/stockholm.mjs";

const folder = fileURLToPath(new URL("../../../places/se/stockholm/", import.meta.url)), json = (f) => JSON.parse(readFileSync(folder + f, "utf8")), scene = json("scene.json"), { from } = project(json("place.json").center);
const BOX = "59.3035,18.028,59.3225,18.107", elements = await overpass(`[out:json][timeout:90];(way[building](${BOX});relation[building](${BOX}););out tags;`), tags = new Map(elements.map((e) => [`${e.type[0]}${e.id}`, e.tags]));
const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]), old = new Set(scene.gone ?? []); let at = -1;
const all = scene.buildings.map(([id, h, ...r]) => { do at++; while (old.has(at)); const ring = pairs(r); return { id, n: Number(`${id}`.slice(1)) || 0, number: at, t: tags.get(id), ring, height: h / 2, size: area(ring), box: boxOf(ring) }; });
// A house with sections needs a number that no other house with sections has.
const joined = sharedWalls(all), rows = [], roofed = new Set(); let next = scene.parts.reduce((n, p) => Math.max(n, p[8]), 0);
for (const b of all) {
  if (!b.t || existsSync(`${folder}buildings/${b.id}.json`)) continue;
  b.clay = sodermalmRoofs(b.t, b.ring.map((p) => { const q = from(p); return [q.lon, q.lat]; }), b.n); if (!takesRoof(b)) continue;
  rows.push([...typicalRow(b, joined), ++next, b.id, ...b.ring.flat()]); roofed.add(b);
}
writeFileSync(`${folder}scene.json`, JSON.stringify({ ...scene, buildings: scene.buildings.filter((_, i) => !roofed.has(all[i])), parts: [...scene.parts, ...rows], gone: [...old, ...[...roofed].map((b) => b.number)].sort((a, b) => a - b) }));
console.log(`${rows.length} houses on Södermalm have a typical roof now.`);
