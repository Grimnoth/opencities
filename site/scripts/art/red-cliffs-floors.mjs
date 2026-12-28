// Lets people walk on the terraces around the Red Cliffs Utah Temple. They lie up to a meter over the map's own ground, so without this people would sink under the paving.
// It writes `floors` in scene.json: strips from west to east, 2.2 m apart, wherever the gardens are higher than the map. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/red-cliffs-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { L, land, NORTH, RED_CLIFFS, SIDE, SOUTH } from "./red-cliffs.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const { abs, round } = Math, file = new URL(`../../../places/${RED_CLIFFS[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), k = grounds(...RED_CLIFFS, { land }), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), PAVING = 0.06, floors = [];
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([u, , , z], i) => { const d = abs(a[3] + ((b[3] - a[3]) * (u - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
for (let y = SOUTH + 0.6; y < NORTH; y += 2.2) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([, x, n, z]) => [round((east + x) * 2), round((north + n) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = -SIDE; x <= SIDE; x += 1) { const [a, b] = L(x, y), z = k.ground(a, b); if (z - k.bare(a, b) > 0.04) line.push([x, a, b, z + PAVING]); else end(); } end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
