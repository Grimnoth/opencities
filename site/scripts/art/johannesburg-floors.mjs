// Lets people walk on the terrace around the Johannesburg South Africa Temple, which lies up to a few meters over the map's own ground.
// It writes `floors` in scene.json: strips from west to east, 2 m apart, wherever the gardens are higher than the map. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node --experimental-strip-types site/scripts/art/johannesburg-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { SPOT, terrace } from "./johannesburg.mjs";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL("../../../places/za/johannesburg/scene.json", import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, round } = Math, PLOT = [[39.2, -29], [9.5, 61.8], [-31.8, 22.6], [-32.9, 15.6], [-9, -46.8]];
const k = grounds("za/johannesburg", SPOT, { land: terrace }), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), PAVING = 0.12, floors = [];
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
for (let y = -46; y < 61; y += 2) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = -33; x <= 39; x += 1) { const z = k.ground(x, y); if (inside([x, y], PLOT) && z - k.bare(x, y) > 0.04) line.push([x, z + PAVING]); else end(); }
  end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
