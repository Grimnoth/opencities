// The canal runs all the way around Malmö's old town, so the map holds the town as an island, and the viewer paints islands in the color of parks. This gives the canal's water a real hole instead, so streets, squares and parks inside it keep their own colors.
// Run with: node site/scripts/art/malmo-ground.mjs, after npm run new and before the trees. It changes only `water` and `islands` in scene.json, and does nothing the second time.
import { writeFileSync } from "node:fs";
import { boxOf, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { folder, read } from "./malmo-kit.mjs";
import { pairs } from "./stockholm-shore.mjs";

const scene = read("scene.json"), area = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) / 2;
const town = scene.islands.findIndex((r) => Math.abs(area(pairs(r))) / 4 > 300000);
if (town < 0) console.log("The old town is no island any more.");
else {
  const hole = pairs(scene.islands[town]), [x0, y0, x1, y1] = boxOf(hole);
  const canal = scene.water.findIndex((r) => { const [a, b, c, d] = boxOf(pairs(r)); return a <= x0 && b <= y0 && c >= x1 && d >= y1 && inside(hole[0], pairs(r)); });
  if (canal < 0) throw new Error("No water goes around the old town.");
  const outer = pairs(scene.water[canal]); let best = [Infinity];
  outer.forEach((p, i) => hole.forEach((q, j) => { const far = Math.hypot(p[0] - q[0], p[1] - q[1]); if (far < best[0]) best = [far, i, j]; }));
  // One outline that goes around the outside, crosses at the narrowest spot, goes around the hole the other way and crosses back.
  const [, i, j] = best, back = area(outer) > 0 === area(hole) > 0 ? [...hole].reverse() : hole, k = back.indexOf(hole[j]);
  scene.water[canal] = [...outer.slice(0, i + 1), ...back.slice(k), ...back.slice(0, k + 1), ...outer.slice(i)].flat(); scene.islands.splice(town, 1);
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene)); console.log(`The canal has a hole of ${Math.round(Math.abs(area(hole)) / 40000)} hectares, joined where it is ${(best[0] / 2).toFixed(1)} m wide.`);
}
