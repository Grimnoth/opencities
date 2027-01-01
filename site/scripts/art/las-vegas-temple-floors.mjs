// Lets people walk on the lawns, walks and paving around the Las Vegas Nevada Temple, which lie a little over the map's own ground.
// It writes `floors` in scene.json: strips from west to east, 2.4 m apart. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/las-vegas-temple-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const place = "us/sunrise-manor", file = new URL(`../../../places/${place}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, round } = Math;
const k = grounds(place, [36.174609, -115.019989]), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), OVER = 0.41, floors = [];
/** Everything the grounds cover, up to the sidewalks. */
const SITE = [[-115, -61], [70, -61.8], [76.3, -59], [76.3, 22], [73, 30], [73, 156], [-32, 178], [-72, 150], [-91, 109], [-114, 111]];
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
for (let y = -61; y < 178; y += 2.4) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = -116; x <= 78; x += 1) if (inside([x, y], SITE)) line.push([x, k.bare(x, y) + OVER]); else end();
  end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
