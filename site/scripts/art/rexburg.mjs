// Where the Rexburg Idaho Temple stands, and the land around it. The temple, its grounds and the floors that people walk on all read this, so they always meet.
import { readFileSync } from "node:fs";
import { floorOf } from "./wasatch-grounds.mjs";

const { floor, max, min } = Math;
export const REXBURG = ["us/rexburg", [43.81091, -111.77909]];
/** The public laser scan counts from the middle height of the block, and the map from the land under the model's own spot. The walk before the east doors lies 3.95 m over the scan's zero, and this is what to add to a height from the scan. */
export const lift = () => floorOf(...REXBURG, [[38, -5], [41, -5], [41, 0], [41, 5], [44, -4], [47, 0], [44, 4]]) - 3.95;
/** The block that the gardens cover, as west, east, south and north of the temple's middle. */
export const EDGE = [-150, 72.5, -62, 50];
/** The gardens lie on the scan's bare ground, and never under the map's, which has wider squares. At their outer edge the two meet. Give this to `grounds`. */
export function terraces() {
  const scan = JSON.parse(readFileSync(new URL("./rexburg-temple-grounds.json", import.meta.url), "utf8")), up = lift(), [x0, y0] = scan.from, step = scan.step, rows = scan.dm.length, across = scan.dm[0].length;
  const real = (x, y) => { const u = max(0, min(across - 1.001, (x - x0) / step)), v = max(0, min(rows - 1.001, (y0 - y) / step)), i = floor(u), j = floor(v), f = u - i, g = v - j, at = (a, b) => scan.dm[b][a] / 10; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g + up; };
  const fade = (x, y) => max(0, min(1, min(x - EDGE[0], EDGE[1] - x, y - EDGE[2], EDGE[3] - y) / 7));
  return (z, x, y) => z + fade(x, y) * max(0, real(x, y) - z);
}
