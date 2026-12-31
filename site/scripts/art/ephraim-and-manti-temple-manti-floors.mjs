// Lets people walk on the terraces and stairs of the Manti Utah Temple, which stand higher than the map's own ground.
// It writes `floors` in scene.json: strips 2 m wide. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-manti-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { grounds } from "./wasatch-grounds.mjs";
import { SURVEY } from "./ephraim-and-manti-hill.mjs";

const place = "us/ephraim-and-manti", file = new URL(`../../../places/${place}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { round } = Math, SOUTH = 26.2;
const k = grounds(place, [SURVEY.at[0] - SOUTH / 111320, SURVEY.at[1]]), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north);
/** A strip from spot to spot, each [east, north, up] from the survey's spot and the model's level. */
const strip = (...line) => [2, ...line.flatMap(([x, y, z]) => [round((east + x) * 2), round((north + y + SOUTH) * 2), round((zero + z) * 20) / 10])], floors = [];
// The north terrace and the steps up to it.
for (let y = 37; y <= 41; y += 1.3) floors.push(strip([6.4, y, 0.02], [18.6, y, 0.02]));
for (const x of [11, 12.5, 14]) floors.push(strip([x, 45, k.ground(x, 45 + SOUTH) + 0.15], [x, 41.4, 0.02]));
// The west landing and its steps.
for (const y of [-27.8, -26.2, -24.6]) floors.push(strip([-31, y, k.ground(-31, y + SOUTH) + 0.15], [-26, y, 0.22], [-22.6, y, 0.22]));
// The long stair, the terrace behind the temple, and the steps to its two east doors.
for (const x of [29.6, 30.5, 31.4]) floors.push(strip([x, -57.8, 0.2], [x, -36.4, 12.08]));
for (let y = -36; y <= -14; y += 1.8) floors.push(strip([28.6, y, 12.08], [37.6, y, 12.08]));
for (const y of [-18.35, -34.05]) floors.push(strip([33.6, y, 12.1], [29.6, y, 14.88], [28.4, y, 14.88]));
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on.`);
