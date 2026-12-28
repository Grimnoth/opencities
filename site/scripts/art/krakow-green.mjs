// Lawns that people look for in Kraków and the builder leaves out: Błonia, which OpenStreetMap calls a village green, the grassland around Krakus Mound, and the lawns on and around Plac Centralny in Nowa Huta. Some of the last are mapped as relations, and the others are small and far from the middle of the map, where the builder drops small lawns to keep big maps light.
// Those rules are shared by every place, so the lawns are added here, to Kraków's data alone. Running it again changes nothing.
//   node site/scripts/art/krakow-green.mjs .cache/Cracow.osm.pbf
import { readFileSync, writeFileSync } from "node:fs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { area, simplify, tidy } from "../../../packages/opencities/src/builder/geo.mjs";

const [pbf] = process.argv.slice(2), url = (f) => new URL(`../../../places/pl/krakow/${f}`, import.meta.url), scene = JSON.parse(readFileSync(url("scene.json"), "utf8")), { center: [lat, lon] } = JSON.parse(readFileSync(url("place.json"), "utf8"));
// [what to ask for, the box to look in, the least size in square meters, how far a corner may move in half meters]
const LAWNS = [[['way["landuse"="village_green"]["name"="Błonia Krakowskie"]'], [50.055, 19.895, 50.065, 19.92], 1e5, 4], [['way["landuse"="grass"]', 'relation["landuse"="grass"]'], [50.0705, 20.0345, 50.0762, 20.0412], 90, 2], [['way["natural"="grassland"]'], [50.0355, 19.9545, 50.0405, 19.9635], 2000, 3]];
const seen = new Set(scene.green.map((r) => JSON.stringify(r))), before = scene.green.length;
for (const [ask, box, least, off] of LAWNS) for (const e of readExtract(pbf, [ask], box)[0]) for (const line of e.type === "way" ? [e.geometry] : e.members.filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry)) {
  // Half meters from the middle of the map, as in the file.
  const whole = line.map((p) => [Math.round((p.lon - lon) * 222640 * Math.cos((lat * Math.PI) / 180)), Math.round((p.lat - lat) * 222640)]); // An outline may run either way around, and `area` is below zero for one of them.
  if (Math.abs(area(whole)) < least) continue;
  const ring = (tidy(simplify(whole, off)) ?? []).flat(), key = JSON.stringify(ring); if (ring.length < 6 || seen.has(key)) continue;
  seen.add(key); scene.green.push(ring);
}
writeFileSync(url("scene.json"), JSON.stringify(scene)); console.log(`${scene.green.length - before} lawns added, ${scene.green.length} in all`);
