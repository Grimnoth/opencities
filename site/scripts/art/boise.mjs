// Where the Boise Idaho Temple stands, and the land around it. The temple, its grounds and the floors that people walk on all read this, so they always meet.
import { readFileSync } from "node:fs";
import { floorOf } from "./wasatch-grounds.mjs";

const { floor, max, min } = Math;
export const BOISE = ["us/boise", [43.59355, -116.27528]];
/** The public laser scan counts from the middle height of the block, and the map from the land under the model's own spot. The round plaza at the east spire lies 2.15 m over the scan's zero, and this is what to add to a height from the scan. */
export const lift = () => floorOf(...BOISE, [[56, 1], [59, -2], [60, -5], [58, -8], [54, -9], [62, 0], [62, -8]]) - 2.15;
/** The block that the gardens cover, as west, east, south and north of the temple's middle. */
export const EDGE = [-92, 76, -34, 42];
/** The gardens lie on the scan's bare ground, and never under the map's, which has wider squares. At their outer edge the two meet. Give this to `grounds`. */
export function terraces() {
  const scan = JSON.parse(readFileSync(new URL("./boise-temple-grounds.json", import.meta.url), "utf8")).ground, up = lift(), [x0, y0] = scan.from, step = scan.step, rows = scan.dm.length, across = scan.dm[0].length;
  const real = (x, y) => { const u = max(0, min(across - 1.001, (x - x0) / step)), v = max(0, min(rows - 1.001, (y0 - y) / step)), i = floor(u), j = floor(v), f = u - i, g = v - j, at = (a, b) => scan.dm[b][a] / 10; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g + up; };
  const fade = (x, y) => max(0, min(1, min(x - EDGE[0], EDGE[1] - x, y - EDGE[2], EDGE[3] - y) / 5));
  return (z, x, y) => z + fade(x, y) * max(0, real(x, y) - z);
}
