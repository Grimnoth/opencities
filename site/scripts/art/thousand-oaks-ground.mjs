// Corrects the ground of Thousand Oaks along the county line in the southeast. The terrain model has an older survey there, up to about 15 m off, so a hill that was cut away long ago buried a large office building.
// In the two patches below, the ground becomes the bare ground of the public laser scan of 2016. It changes only `hills` in scene.json, and does nothing when the ground already agrees.
//   node site/scripts/art/thousand-oaks-ground.mjs   after `npm run new`, and before `npm run roads` and `npm run trains`
import { readFileSync, writeFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { EMPTY, readScan } from "../../../packages/opencities/src/builder/scan.mjs";

const { PI, abs, cos, floor, hypot, max, round } = Math, folder = new URL("../../../places/us/thousand-oaks/", import.meta.url), file = new URL("scene.json", folder);
const scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL("place.json", folder), "utf8")), { half, across, low } = scene.hills, cell = (2 * half) / (across - 1);
const SCAN = "USGS_LPC_CA_LosAngeles_2016_LAS_2018";
/** The middle of each patch, and how far around it the ground is compared, in meters. */
const PATCHES = [{ at: [34.15614, -118.81117], reach: 620 }, { at: [34.1394, -118.8441], reach: 900 }];
/** Smaller differences than this are the two surveys' own. */
const SAME = 1;

let sum = 0;
const up = scene.hills.steps.map((s) => (sum += s)), old = [...up];
const rings = scene.buildings.map((b) => { const flat = b.slice(2).filter((v) => typeof v === "number"), ring = []; for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i] / 2, flat[i + 1] / 2]); return ring; }).filter((ring) => ring.length > 2);
for (const { at, reach } of PATCHES) {
  const east = (at[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), north = (at[0] - center[0]) * 111320;
  const scan = await readScan({ name: SCAN }, at, reach + 20, { say: console.log }), { n, ground } = scan;
  /** The scan's bare ground within 6 m of a spot, in meters above the sea, or null where it saw a roof or nothing. */
  const truth = (x, y) => {
    const c = floor(x + scan.half), r = floor(scan.half - y), found = [];
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const v = ground[(r + j) * n + c + i]; if (hypot(i, j) <= 6 && v !== EMPTY) found.push(v / 10); }
    return found.length < 12 ? null : found.sort((a, b) => a - b)[found.length >> 1];
  };
  const roofs = rings.filter((ring) => ring.some(([x, y]) => hypot(x - east, y - north) < reach)), under = [];
  for (let k = 0; k < up.length; k++) {
    const x = (k % across) * cell - half, y = half - floor(k / across) * cell;
    if (hypot(x - east, y - north) > reach) continue;
    const t = truth(x - east, y - north);
    if (t !== null) { if (abs(t - low - up[k] / 10) > SAME) up[k] = round((t - low) * 10); } else if (roofs.some((ring) => inside([x, y], ring))) under.push(k);
  }
  // The scan can't see the ground under a roof, so it becomes the average of what is around it, over and over, until nothing moves.
  for (let i = 0; i < 2000; i++) for (const k of under) up[k] = (up[k - 1] + up[k + 1] + up[k - across] + up[k + across]) / 4;
}
const moved = up.map((v, k) => abs(v - old[k]) / 10), most = moved.reduce((a, b) => max(a, b), 0);
if (most < 3) console.log("The ground already agrees with the scan. Nothing changed.");
else {
  let before = 0;
  scene.hills.steps = up.map((v) => { const s = round(v) - before; before = round(v); return s; });
  writeFileSync(file, JSON.stringify(scene));
  console.log(`Moved ${moved.filter((v) => v > 0.05).length} corners of the ground, by up to ${most.toFixed(1)} m.`);
}
