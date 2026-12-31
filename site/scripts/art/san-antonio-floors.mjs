// Lets people walk on the terraces around the San Antonio Texas Temple. They lie up to a few meters over the map's own ground, whose squares are 35 m wide, so without this people would sink under the paving.
// It writes `floors` in scene.json: strips from west to east, 2.4 m apart, wherever the gardens are higher than the map. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/san-antonio-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { levels, lift, SAN_ANTONIO, SITE, turn } from "./san-antonio.mjs";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const file = new URL(`../../../places/${SAN_ANTONIO[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, max, min, round } = Math;
const k = grounds(...SAN_ANTONIO), [east, north] = k.center, zero = groundOf(scene.hills)(east, -north), L = lift(), { land } = levels(k.bare), floors = [];
const ring = (list) => list.map(turn), COURT = ring([[36, -21.6], [47.6, -21], [50.2, -16], [50.6, -11.4], [50.2, -6.6], [48, -1.4], [40, 0.6], [35.6, -1.4]]), WATER = ring([[34.2, -17.3], [38.2, -17.3], [38.2, -5.5], [34.2, -5.5]]);
/** The curved stairs: their middle line on the building's plan, and the height at each of its corners. */
const STAIRS = [[[45.6, -0.6], [42.6, 2.2], [38.4, 4], [33.6, 4.6]], [[45, -21.6], [42, -24.4], [38.6, -26.2], [34.2, -26.8]]].map(ring), RISE = [0.28, 1.1, 1.88, 2.7];
const onStairs = (x, y) => { for (const p of STAIRS) for (let i = 0; i < 3; i++) { const [a, b] = [p[i], p[i + 1]], q = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / q)); if (Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y) < 1.5) return RISE[i] + (RISE[i + 1] - RISE[i]) * t + L; } return null; };
const height = (x, y) => onStairs(x, y) ?? (inside([x, y], WATER) ? null : inside([x, y], COURT) ? 0.28 + L : land(k.bare(x, y), x, y) + 0.07);
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
const xs = SITE.map((p) => p[0]), ys = SITE.map((p) => p[1]);
for (let y = min(...ys) + 1; y < max(...ys); y += 2.4) {
  let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; };
  for (let x = min(...xs); x <= max(...xs); x += 1) { const z = inside([x, y], SITE) ? height(x, y) : null; if (z !== null && z - k.bare(x, y) > 0.1 && !(line.length && abs(line.at(-1)[1] - z) > 0.9)) line.push([x, z]); else end(); }
  end();
}
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
