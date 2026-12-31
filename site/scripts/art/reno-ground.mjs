// Finer ground under the block of the Reno Nevada Temple. It stands on a terrace cut into a hillside, and the map's heights lie 20 m apart, which turns its walls and banks into one long slope.
// This cuts the squares there into pieces of 2.5 m (`hills.fine`), from the bare ground of the public domain USGS 3DEP laser scan that reno-temple-grounds.json holds. Run it after `npm run new` or `npm run measure`, before the models are placed.
//   node site/scripts/art/reno-ground.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { court, PLAN_ZERO, RENO, SCAN_ZERO, scanned } from "./reno.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = new URL(`../../../places/${RENO[0]}/scene.json`, import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { center } = read(`../../../places/${RENO[0]}/place.json`), plan = read("./reno-temple-grounds.json");
const { fine, ...hills } = scene.hills; void fine;
const land = scanned(plan), [x0, y0] = plan.ground.from, x1 = x0 + (plan.ground.dm[0].length - 1) * 2, y1 = y0 - (plan.ground.dm.length - 1) * 2;
// A little under the scan's land, so that lawns and paving always lie over the map's own ground.
// Under the entrance court it goes down to the level of the lower plaza, so the hill doesn't come up through its stairs.
const ground = (x, y) => { if (x < x0 || x > x1 || y > y0 || y < y1) return undefined; const z = land(x, y) + PLAN_ZERO - 0.12; return court(x, y) === null ? z : Math.min(z, SCAN_ZERO - 1.15); };
scene.hills = await finerGround(hills, center, [[...RENO[1], 88]], async () => ground, { rough: 0.12 });
writeFileSync(file, JSON.stringify(scene)); console.log(`${scene.hills.fine?.squares.length ?? 0} squares cut finer.`);
