// Lets people walk on the terraces around the Rexburg Idaho Temple. They lie up to a few meters over the map's own ground, whose squares are 32 m wide, so without this people would sink under the paving.
// It writes `floors` in scene.json: strips from west to east, 2.4 m apart, wherever the gardens are higher than the map. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/rexburg-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { EDGE, REXBURG, terraces } from "./rexburg.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL(`../../../places/${REXBURG[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, round } = Math;
const k = grounds(...REXBURG, { land: terraces() }), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), PAVING = 0.12, floors = [];
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
for (let y = EDGE[2] + 1; y < EDGE[3]; y += 2.4) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = EDGE[0]; x <= EDGE[1]; x += 1) { const z = k.ground(x, y); if (z - k.bare(x, y) > 0.04) line.push([x, z + PAVING]); else end(); }
  end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
