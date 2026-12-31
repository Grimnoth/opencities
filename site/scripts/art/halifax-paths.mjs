// The bare parade of the Halifax Citadel, the road around the hill and the road and parking in the west ditch.
// The builder draws no service roads, and it drew the parade as a lawn with paths. A photo from the air shows gravel without paths, and the road all around the fort.
//   node site/scripts/art/halifax-paths.mjs places/ca/halifax
// Run it last, after "npm run roads", because that command writes all roads again. Running it twice changes nothing.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { fingerprint } from "../../../packages/opencities/src/engine/road-facts.ts";
import { CITADEL, folder, WALLS } from "./halifax-kit.mjs";

const file = (f) => join(folder, f), json = (f) => JSON.parse(readFileSync(file(f), "utf8")), { center } = json("place.json"), scene = json("scene.json"), facts = json("road-facts.json");
const kx = METERS * Math.cos((center[0] * Math.PI) / 180), [east, north] = [(CITADEL[1] - center[1]) * kx, (CITADEL[0] - center[0]) * METERS];
/** Meters from the Citadel's middle to the map's half meters from the center. */
const flat = (points) => points.flatMap(([x, y]) => [Math.round((x + east) * 2), Math.round((y + north) * 2)]);

const parade = WALLS.citadel.find((w) => w.name === "parade").points;
// From OpenStreetMap: ways 3489269, 1493482330, 1493482329 and 1493482331 around the hill, 133763650 and 133763651 down to Rainnie Drive, 4791883 and 599379178 toward Sackville Street, 133763663 over the ditch, and 133763664 in it.
const RING = [[-172, 79.4], [-170.4, 73.6], [-167.2, 61.4], [-163.9, 49.1], [-163.5, 41.8], [-164, 34.7], [-167, 26], [-170.9, 20.3], [-176.9, 11.1], [-181.1, 2.5], [-182.2, -1.9], [-182, -7.8], [-180.3, -12.8], [-177.4, -17.5], [-172.4, -22.5], [-165.9, -27], [-153, -32.6], [-144, -35.5], [-122.4, -46.1], [-103.7, -54.7], [-97.6, -57.6], [-94, -67.4], [-92.8, -74], [-92, -89.2], [-91.4, -101], [-90.7, -105.3], [-89.2, -109.7], [-86.5, -113.5], [-82.9, -117.4], [-76.1, -121], [-69.6, -122.7], [-63.2, -122], [-36, -118.8], [-30.6, -119.1], [-24.8, -120.4], [-18.4, -123.4], [-11.6, -128.2], [2, -143], [33.8, -174.7], [36.6, -176.5], [40, -177.4], [45.7, -177.9], [49.4, -176.8], [54.3, -174.8], [57.9, -172.3], [65.7, -162.4], [70.7, -157.3], [75.2, -154.7], [79.3, -153.1], [83.9, -152.3], [89.5, -152.3], [97.9, -154.7], [117.1, -161.7], [127, -165.1], [137.4, -167.2], [142.3, -167], [148, -165.1], [151.6, -163.2], [154.8, -160.6], [158.1, -156.8], [160.4, -152.5], [178.6, -108.3], [183.6, -97.9],
  [188.1, -87.4], [196, -71.6], [198.6, -62.8], [196.7, -57.6], [193.7, -52.6], [189.7, -46.8], [185.7, -42.7], [178.9, -37.3], [164.7, -30.4], [136.7, -16.4], [119.8, -7], [116.8, -3.8], [96, 18.3], [83.8, 32.5], [76.7, 42.9], [74.7, 49.5], [71.5, 59.6], [69.4, 64.6], [66.5, 68.8], [63.3, 72.3], [59.4, 75], [54.6, 77.1], [49.7, 78.1], [40.9, 77.3], [15.3, 74.4], [5.2, 74.9], [-3.6, 76.4], [-12.9, 79.3], [-22, 83.6], [-32.7, 90.4], [-76, 126.3], [-82.6, 130.3], [-89.3, 131.1], [-96.4, 129.4], [-103.1, 124.2], [-108.8, 117.8], [-116, 111.8], [-124.1, 107], [-135.4, 103.4], [-153.9, 99.3], [-159.7, 98], [-165.5, 96.1], [-169, 87], [-172, 79.4]];
const ROADS = [
  [6, RING],
  [5, [[-172, 79.4], [-177.3, 91.2], [-185.2, 100.4]]], [5, [[-165.5, 96.1], [-175.4, 97.3], [-185.2, 100.4]]],
  [5, [[183.6, -97.9], [188.3, -95.5], [192.5, -93.7], [197.9, -93.3], [201.2, -94], [204.6, -95.7], [209.3, -98.9], [213.4, -103.4]]], [5, [[213.4, -103.4], [211.9, -94.7], [198.6, -62.8]]],
  [5, [[-39.2, -57.8], [-42.8, -61.1], [-47.6, -62.7], [-53.5, -60.6], [-83.2, -45.5], [-87.8, -44.5], [-90.7, -46.5], [-97.6, -57.6]]],
  // The parking (133763670 and 133763667) lies along this one, so it is drawn as wide as the paved ground there.
  [8, [[28.9, -136.3], [-20.4, -82.2], [-35, -66.2], [-39.2, -57.8], [-46.7, -50.6], [-57.8, -45], [-92.1, -34.5], [-133, -14]]],
].map(([width, points]) => [width, ...flat(points)]);

// The parade's paths go, and the numbers of the one-way roads and the facts move along.
const ring = flat(parade), corners = Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]]), known = new Set(ROADS.map((r) => r.join()));
const onParade = ([, ...l]) => { let n = 0; for (let i = 0; i < l.length; i += 2) n += inside([l[i], l[i + 1]], corners) ? 1 : 0; return n >= l.length / 4; };
const keep = scene.roads.map((r) => !(r[0] <= 5 && onParade(r)) && !known.has(r.join())), to = []; let next = 0;
keep.forEach((k, i) => { to[i] = k ? next++ : -1; });
const gone = keep.filter((k) => !k).length;
scene.roads = [...scene.roads.filter((_, i) => keep[i]), ...ROADS];
if (scene.oneWay) scene.oneWay.roads = scene.oneWay.roads.map((i) => to[i]).filter((i) => i >= 0);
for (const k of ["name", "kind"]) facts.roads[k] = [...facts.roads[k].filter((_, i) => keep[i]), ...ROADS.map(() => 0)];
facts.fits = fingerprint(scene);
// `piers` is the layer of paved ground without grass, painted over the lawn.
const bare = ring.join();
scene.piers = [...scene.piers.filter((r) => r.join() !== bare), ring];
writeFileSync(file("scene.json"), JSON.stringify(scene));
writeFileSync(file("road-facts.json"), `${JSON.stringify(facts)}\n`);
console.log(`Took out ${gone} lines on the parade or drawn before, and drew ${ROADS.length} roads and the parade.`);
