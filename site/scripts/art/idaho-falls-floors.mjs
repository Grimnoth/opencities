// Lets people walk on the terraces around the Idaho Falls Idaho Temple. They lie up to a few meters over the map's own ground, whose squares are 32 m wide, so without this people would sink under the paving.
// It writes `floors` in scene.json: strips from west to east, 2.4 m apart, wherever the gardens are higher than the map. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/idaho-falls-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { EDGE, IDAHO_FALLS, out, terraces } from "./idaho-falls.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL(`../../../places/${IDAHO_FALLS[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, ceil, floor, max, min, round } = Math;
const k = grounds(...IDAHO_FALLS, { land: terraces() }), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), PAVING = 0.08, floors = [];
const corners = [[EDGE[0], EDGE[2]], [EDGE[1], EDGE[2]], [EDGE[1], 62], [EDGE[0], 62]].map(out), xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
for (let y = floor(min(...ys)); y < max(...ys); y += 2.4) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = floor(min(...xs)); x <= ceil(max(...xs)); x += 1) { const z = k.ground(x, y); if (z - k.bare(x, y) > 0.12) line.push([x, z + PAVING]); else end(); }
  end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
