// node site/scripts/art/santiago-rails.mjs .cache/Santiago.osm.pbf
import { readFileSync, writeFileSync } from "node:fs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { ASKED, layRails } from "../../../packages/opencities/src/builder/trains.mjs";

const folder = "places/cl/santiago";
const [place, scene] = ["place", "scene"].map((name) => JSON.parse(readFileSync(`${folder}/${name}.json`, "utf8")));
const { center: [lat, lon], reach } = place, d = reach * 1.1 / METERS, e = d / Math.cos(lat * Math.PI / 180);
const elements = readExtract(process.argv[2], [...ASKED, ['way["aerialway"="gondola"]', 'node["aerialway"="station"]', 'node["aerialway"="pylon"]']], [lat - d, lon - e, lat + d, lon + e]);
const lifts = elements.pop(), rails = layRails(elements, place, scene), { to } = project(place.center);
const key = (p) => `${p.lat},${p.lon}`;
const stops = new Map(lifts.filter((p) => p.type === "node").map((p) => [key(p), p.tags.aerialway]));
// The northern end of Bicentenario is outside this map. Keep only mapped
// supports and stations, never make a support out of a bend in the way.
rails.gondolas = [90045540, 1352261427, 1290509258].map((id) => {
  const way = lifts.find((p) => p.type === "way" && p.id === id);
  if (!way) throw new Error(`Missing OpenStreetMap way ${id}`);
  const points = way.geometry.flatMap((p) => {
    const [x, y] = to(p), kind = stops.get(key(p));
    if (!kind || Math.max(Math.abs(x), Math.abs(y)) > 2 * reach) return [];
    return [[x / 2, y / 2, kind === "station" ? 1 : 0]];
  });
  if (points.length < 2) throw new Error(`Missing supports on ${id}`);
  return { id, points };
});
writeFileSync(`${folder}/rails.json`, JSON.stringify(rails) + "\n");
