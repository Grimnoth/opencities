// Lets people walk on the terrace, the steps and the lawns of the Bern temple, which lie a little over the map's own ground. Without this, people would sink into them.
// It writes `floors` in scene.json: strips from south to north. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/bern-temple-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { DROP, FLOOR, L, paving, PLACE, SPOT } from "./bern-temple-plan.mjs";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL(`../../../places/${PLACE}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, max, min, round, sqrt } = Math;
const k = grounds(PLACE, SPOT, { land: (z) => z + 0.15 }), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), PAVED = paving(), floors = [];
/** The edge of the grounds, in meters east and north. */
const SITE = [[-93, 8], [-92, 29], [-20, 65], [-13, 66], [28, 90], [40, 62], [54, 50], [44, 30], [52, 28], [50, -10], [66, -17], [80, -34], [6, -120], [-8, -120], [-20, -110], [-38, -82], [-86, -4]];
/** How high people stand at a spot on the building's own axes, or nothing inside the building and beyond the grounds. */
function at(u, v) {
  if (abs(u) < 13.3 && v > -24.4 && v < 24.4) return null;
  const p = L(u, v); if (!inside(p, SITE)) return null;
  const lawn = k.ground(...p) + 0.1, slope = (a, b, x0, x1) => a + (b - a) * min(1, max(0, (v - x0) / (x1 - x0)));
  if (abs(u) < 3.9 && v > -41 && v <= -24.4) return PAVED + (v < -36.9 ? slope(-DROP, 0, -40.7, -37) : slope(0, FLOOR, -29.4, -28.1));
  if (abs(u) < 13 && v > -36.9 && v < -36 + 0.92 * sqrt(max(0, 13.2 ** 2 - u * u))) return PAVED + (abs(u) < 5 && v > -26.6 ? FLOOR : 0);
  return lawn;
}
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, n = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([v, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, n] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, n + 1)).slice(0, -1), ...thin(line.slice(n))] : [a, b]; };
for (let u = -94.6; u < 96; u += 2.2) {
  let line = []; const end = () => { if (line.length > 2) floors.push([2, ...thin(line).flatMap(([v, z]) => { const [x, y] = L(u, v); return [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10]; })]); line = []; };
  for (let v = -124; v <= 92; v += 0.65) { const z = at(u, v); if (z === null) end(); else line.push([v, z]); } end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
