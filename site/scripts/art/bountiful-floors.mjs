// Lets people walk on the terraces of the Bountiful Utah Temple, on the patio over its garage, down to the overlook, and up the steps on the east side. They lie higher than the map's own ground, so without this people would sink under the paving.
// It writes `floors` in scene.json, strips from west to east. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/bountiful-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { AT } from "./bountiful.mjs";
import { park } from "./bountiful-parts.mjs";
import { inside } from "./temple-kit.mjs";

const file = new URL("../../../places/us/bountiful/scene.json", import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL("place.json", file), "utf8")), { cos, max, min, PI, round } = Math, WIDE = 1.2, floors = [];
const E = (AT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), N = (AT[0] - center[0]) * 111320, zero = groundOf(scene.hills)(E, -N), Z = park(AT).level, box = (x, y, a, b, c, d) => x >= a && x <= b && y >= c && y <= d;
const TERRACE = [[-41, 27.4], [-41, 9], [-39.3, 9], [-39.3, -38.5], [-9.6, -38.5], [-9.6, -42.9], [7.2, -42.9], [7.2, -38.5], [34.2, -38.5], [34.2, -34.8], [22.8, -34.8], [22.8, -31.2], [-23.6, -31.2], [-23.6, 34], [-15.6, 34], [-15.6, 39.4], [-19, 46], [-28.2, 40.2], [-29.4, 36.6], [-41, 36.6]];
const COURT = [[-59.4, 50.4], [-51, 50.2], [-46.6, 49.2], [-43.6, 46.4], [-42.2, 42.6], [-41.8, 36.9], [-29.6, 36.9], [-28.9, 41], [-29.2, 47], [-31, 51.4], [-34.6, 54.8], [-39.4, 57], [-48, 58.6], [-59, 60]];
/** The height of the paving over the temple's own entrance, or null where the map's ground is right. */
function level(x, y) {
  if (box(x, y, -43.6, -35.2, -2.6, 3.8)) return x < -37.9 ? -1.08 : -1.1 + 0.98 * min(1, (Math.floor((x + 37.9) / 0.36) + 1) / 7);
  if (box(x, y, -43.7, -39.3, -8.4, 8.8)) return 0.06; if (box(x, y, -47, -43.7, -8.6, 9)) return -1.1;
  if (inside([x, y], TERRACE)) return 0.07; if (inside([x, y], COURT)) return -5.95 - max(0, min(1, (-30 - x) / 29)) * 1.85;
  if (box(x, y, 24.2, 29.4, -3.2, 3.2)) return 5.18; if (box(x, y, 29.4, 33.4, -3.2, 3.2)) return 5.18 - ((x - 29.4) / 4) * 2; if (box(x, y, 33.4, 56.6, -9.9, 11.6)) return 3.18;
  return null;
}
for (let y = -43 + WIDE / 2; y < 61; y += WIDE) {
  let line = []; const end = () => { if (line.length > 1) floors.push([round(WIDE * 20) / 10, ...line.filter((q, i, l) => !i || i === l.length - 1 || Math.abs(q[1] - (l[i - 1][1] + l[i + 1][1]) / 2) > 0.012).flatMap(([x, z]) => [round((E + x) * 2), round((N + y) * 2), round((zero + Z(z)) * 20) / 10])]); line = []; };
  let last = null; for (let x = -60; x <= 57; x += 0.5) { const v = level(x, y); if (v === null || (last !== null && Math.abs(v - last) > 0.5)) end(); if (v !== null) line.push([x, v]); last = v; } end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
