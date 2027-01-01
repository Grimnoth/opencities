// Lets people walk on the fountain plaza of the Jordan River Utah Temple and on the terrace of the Oquirrh Mountain Utah Temple. Both lie higher than the map's own ground, so without this people would sink under the paving.
// It writes `floors` in scene.json, strips from west to east. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/south-jordan-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { site, within } from "./south-jordan-parts.mjs";

const file = new URL("../../../places/us/south-jordan/scene.json", import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), place = JSON.parse(readFileSync(new URL("place.json", file), "utf8")), { cos, min, PI, round } = Math, up = groundOf(scene.hills), floors = [], WIDE = 1.2;
/** `spots` gives the height of the paving over the model's own zero, or null where the map's ground is right. */
function lay(at, plan, [x0, x1, y0, y1], spots) {
  const { from } = JSON.parse(readFileSync(new URL(plan, import.meta.url), "utf8")), p = site({ place: "us/south-jordan", at, from }), [ax, ay] = p.middle, k = 111320 * cos((place.center[0] * PI) / 180), E = (at[1] - place.center[1]) * k - ax, N = (at[0] - place.center[0]) * 111320 - ay, zero = up(E + ax, -(N + ay));
  for (let y = y0 + WIDE / 2; y < y1; y += WIDE) {
    let line = []; const end = () => { if (line.length > 1) floors.push([round(WIDE * 20) / 10, ...line.filter((q, i, l) => !i || i === l.length - 1 || Math.abs(q[1] - (l[i - 1][1] + l[i + 1][1]) / 2) > 0.01).flatMap(([x, z]) => [round((E + x) * 2), round((N + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
    for (let x = x0; x <= x1 + 1e-6; x += 0.5) { const z = spots(x, y, p.ground); if (z === null) end(); else line.push([x, z]); } end();
  }
}
// The plaza around the fountain, and the six steps east of it.
const HIGH = 0.5, PLAZA = [[60.4, -21.6], [61, -23.3], [62.2, -24.7], [65, -25.7], [66.9, -27.1], [70.4, -28.8], [72.1, -29.1], [72.8, -27.4], [72.9, -25], [71.6, -24.4], [71.6, -16.2], [72.9, -15.6], [72.8, -13.2], [71.8, -11.5], [69.5, -11.9], [67.7, -12.5], [66.4, -13.4], [65.6, -14.6], [63.5, -15.1], [61.5, -16.1], [60.2, -19.2]];
lay([40.56617, -111.931427], "jordan-river-temple-grounds.json", [59, 74, -29.5, -11], (x, y) => (within([x, y], PLAZA) ? HIGH + 0.1 : x >= 71.5 && x <= 73.9 && y > -24.2 && y < -16.4 ? HIGH + 0.1 - (min(2.22, x - 71.5) / 2.22) * 0.72 : null));
// The terrace and its two flights of stairs.
const box = (x, y, a, b, c, d) => x >= a && x <= b && y >= c && y <= d;
lay([40.551153, -111.987571], "oquirrh-temple-grounds.json", [-32, 6, 9.9, 57.8], (x, y, ground) => box(x, y, -32, -8, 20.7, 49.1) || box(x, y, -26.2, -18.9, 9.9, 57.8) ? 0.22 : box(x, y, -8, -6.2, 29.7, 40.8) ? 0.22 - ((x + 8) / 1.8) * 0.84 : box(x, y, -6.2, -1.2, 29.6, 40.9) ? -0.62 : box(x, y, -1.2, 4, 29.6, 40.9) && ground(4, 35) + 0.14 < -0.62 - ((x + 1.2) / 0.42) * 0.15 ? -0.62 - ((x + 1.2) / 0.42) * 0.15 : null);
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
