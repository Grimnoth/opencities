// Lets people walk on the terrace, the steps and the paving around the Mesa Arizona Temple wherever they lie over the map's own ground, such as along the terrace's walls.
// It writes `floors` in scene.json: strips from west to east. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/mesa-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { TEMPLE, land } from "./mesa.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL(`../../../places/${TEMPLE[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, round } = Math;
const k = grounds(...TEMPLE, { land: land() }), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), PAVING = 0.1, floors = [];
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
for (let y = -50; y < 128; y += 1.2) {
  let line = []; const end = () => { if (line.length > 1) floors.push([3, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = -40; x <= 56; x += 0.8) { const z = k.ground(x, y); if (z - k.bare(x, y) > 0.16) line.push([x, z + PAVING]); else end(); }
  end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
