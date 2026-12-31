// Lets people walk on the terraces, steps and walks around the McAllen Texas Temple, which lie up to 1.3 m over the map's own ground, and on the drives and parking, which lie a hand over it. It writes `floors` in scene.json: strips from west to east, 2.4 m apart, over the whole block.
// Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node --experimental-strip-types site/scripts/art/mcallen-temple-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { LIFT, SPOT, back, levelAt } from "./mcallen-temple-plan.mjs";

const at = (f) => new URL(`../../../places/us/mcallen/${f}`, import.meta.url), json = (f) => JSON.parse(readFileSync(at(f), "utf8")), scene = json("scene.json"), { center } = json("place.json"), { abs, cos, round, PI } = Math, up = groundOf(scene.hills), floors = [];
const E = (SPOT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), N = (SPOT[0] - center[0]) * 111320, zero = up(E, -N), PAVING = 0.12;
/** The block between the streets and the neighbors, square to the temple. */
const BLOCK = [[-146, 14], [-118, -5], [-104, -24], [-60, -64], [-22, -95], [1.6, -111], [23, -89], [52, -58], [78, -27], [121, 17], [137, 31], [110, 64], [84, 88], [62.4, 111], [49, 121.6], [35.4, 122], [35.4, 137], [10, 158], [-6, 158], [-34.4, 136], [-34.4, 122], [-48, 121.4], [-61.6, 111], [-76, 87], [-76, 64], [-103, 61], [-130, 33]];
const inside = ([x, y]) => BLOCK.reduce((t, [ax, ay], i) => { const [bx, by] = BLOCK[(i + 1) % BLOCK.length]; return ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay) ? !t : t; }, false);
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, k = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, k] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, k + 1)).slice(0, -1), ...thin(line.slice(k))] : [a, b]; };
for (let y = -140; y < 150; y += 2.4) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((E + x) * 2), round((N + y) * 2), round(z * 20) / 10])]); line = []; };
  for (let x = -150; x <= 150; x += 0.5) { const q = back([x, y]), f = levelAt(q), g = up(E + x, -(N + y)), z = f !== null ? Math.max(zero + f + LIFT, g + 0.1) : inside(q) ? g + 0.14 : null; if (z !== null) line.push([x, z + PAVING]); else end(); }
  end();
}
writeFileSync(at("scene.json"), JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
