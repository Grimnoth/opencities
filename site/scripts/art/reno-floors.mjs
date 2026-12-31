// Lets people walk on the entrance court, the stairs and the walks of the Reno Nevada Temple, which lie a little over the map's own ground.
// It writes `floors` in scene.json: strips from west to east. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/reno-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { RENO, lift, terraces } from "./reno.mjs";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL(`../../../places/${RENO[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), plan = JSON.parse(readFileSync(new URL("./reno-temple-grounds.json", import.meta.url), "utf8")), { abs, min, round } = Math;
const k = grounds(...RENO, { land: terraces(plan) }), [east, north] = k.center, up = groundOf(scene.hills), zero = up(east, -north), UP = lift(), floors = [];
const HIGH = [[-17.4, -21.6], [-13, -21.6], [-11.6, 6.3], [-17.4, 6.3], [-17.4, -4.9], [-20.2, -4.9], [-21.9, -7.6], [-21.4, -10], [-20.2, -11.9], [-17.4, -11.9]], LOW = [[-31.8, -18.5], [-28, -21.7], [-19.4, -21.7], [-19.4, 6.1], [-27.9, 6.1], [-31.8, 1.7]], flight = (y) => (y > -2.85 && y < 2.42) || (y > -19.25 && y < -13.95);
/** The height of what people stand on, or null where the map's own ground is right. */
function top(x, y) { if (inside([x, y], HIGH)) return UP + 0.02; if (x >= -19.5 && x <= -17.3 && flight(y)) return UP - 0.92 + (min(1.99, x + 19.4) / 2) * 0.94; if (inside([x, y], LOW)) return UP - 0.92; if (x > -11.7 && x < 11.7 && y > -23 && y < 22.8) return null; const z = k.ground(x, y) + 0.12; return z - k.bare(x, y) > 0.16 ? z : null; }
/** Leaves out the points that lie on the line between the two around them, within 6 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.06 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
const WIDE = 2; for (let y = -43; y < 38; y += WIDE) { let line = []; const end = () => { if (line.length > 1) floors.push([WIDE, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; }; for (let x = -42; x <= 22; x += 0.5) { const z = top(x, y); if (z === null) end(); else line.push([x, z]); } end(); }
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
