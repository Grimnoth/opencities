// Where the Reno Nevada Temple stands, and the land around it. The temple, its grounds and the floors that people walk on all read this, so they always meet.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { cos, floor, max, min, PI } = Math;
export const RENO = ["us/reno", [39.53471, -119.89888]];
/** The paving at the temple's doors, in meters over the sea, from the public laser scan. The models count from it. */
export const SCAN_ZERO = 1584.2;
/** The land in the plan counts from this height over the sea. */
export const PLAN_ZERO = 1580;
/** The map puts a model on the land under its own spot. This is what to add to a height that counts from the paving, or from another `zero` over the sea at another spot. */
export function lift([lat, lon] = RENO[1], zero = SCAN_ZERO) {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/${RENO[0]}/${f}`, import.meta.url), "utf8")), { center } = read("place.json"), { hills } = read("scene.json");
  return zero - (hills.low ?? 0) - groundOf(hills)((lon - center[1]) * 111320 * cos((center[0] * PI) / 180), -(lat - center[0]) * 111320);
}
/** The block that the gardens cover, as west, east, south and north of the temple's middle. */
export const EDGE = [-86, 32, -98, 98];
/** The scan's bare ground in the plan, by meters east and north of the temple's middle. The scan lies 0.8 m south of the map's outlines here, so its land moves with them. */
export function scanned({ ground: { from: [x0, y0], step, dm } }) {
  const rows = dm.length, across = dm[0].length, at = (p, q) => dm[q][p] / 10;
  return (x, y) => { const a = max(0, min(across - 1.001, (x - x0) / step)), b = max(0, min(rows - 1.001, (y0 - y + 0.8) / step)), i = floor(a), j = floor(b), f = a - i, g = b - j; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };
}
/** The entrance court is built, not land: the lower plaza lies 0.92 m under the paving at the doors, and the terrace level with it. Gives its height over that paving, or null outside it. */
export const court = (x, y) => (y < -22.6 || y > 7 ? null : x > -20.6 && x < -10.5 ? 0 : x >= -31.4 && x <= -20.6 ? -0.92 : null);
/** The gardens lie on the scan's bare ground, and never under the map's, which has wider squares. At their outer edge the two meet. Give this to `grounds`. */
export function terraces(plan) {
  const land = scanned(plan), up = lift() + PLAN_ZERO - SCAN_ZERO, fade = (x, y) => max(0, min(1, min(x - EDGE[0], EDGE[1] - x, y - EDGE[2], EDGE[3] - y) / 5));
  return (z, x, y) => z + 0.1 + fade(x, y) * max(0, land(x, y) + up - z - 0.1);
}
