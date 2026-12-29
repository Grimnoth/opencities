// Where the Ogden Utah Temple stands, and the land around it. The temple, its grounds and the floors that people walk on all read this, so they always meet.
import { readFileSync } from "node:fs";
import { floorOf } from "./wasatch-grounds.mjs";

const { cos, floor, max, min, PI, sin } = Math;
export const OGDEN = ["us/ogden", [41.22759, -111.97153]];
/** The public laser scan counts from the middle height of the block, and the map from the land under the model's own spot. The paving before the east doors lies 1.45 m over the scan's zero. The map's wide squares hide the steps below it, so all of it stands 0.4 m higher. This is what to add to a height from the scan. */
export const lift = () => floorOf(...OGDEN, [[34, -1], [38, -1], [36, -4], [36, 2], [40, -1], [38, 4], [38, -6]]) - 1.05;
/** The temple stands 1 degree clockwise from north, around this spot. This turns a spot in the temple's own directions into one on the map. */
export const TURN = 1, MIDDLE = [3, -1];
export const turned = ([x, y]) => { const a = (TURN * PI) / 180; return [MIDDLE[0] + x * cos(a) + y * sin(a), MIDDLE[1] - x * sin(a) + y * cos(a)]; };
/** The block that the gardens cover, as west, east, south and north of the model's spot. */
export const EDGE = [-122, 82, -56, 148];
/** The gardens lie on the scan's bare ground, and never under the map's, which has wider squares. At their outer edge the two meet. Give this to `grounds`. */
export function terraces() {
  const scan = JSON.parse(readFileSync(new URL("./ogden-temple-grounds.json", import.meta.url), "utf8")).ground, up = lift(), [x0, y0] = scan.from, step = scan.step, rows = scan.dm.length, across = scan.dm[0].length;
  const real = (x, y) => { const u = max(0, min(across - 1.001, (x - x0) / step)), v = max(0, min(rows - 1.001, (y0 - y) / step)), i = floor(u), j = floor(v), f = u - i, g = v - j, at = (a, b) => scan.dm[b][a] / 10; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g + up; };
  // The paving before the east doors is level, and the plaza around the fountain lies five steps lower.
  const level = (x, y) => { const m = max(0, min(1, (9.6 - Math.abs(y + 1.2)) / 1.5)); if (x < 23 || x > 74 || !m) return null; const z = x < 42.6 ? 1.45 : x < 44.6 ? 1.45 - ((x - 42.6) / 2) * 0.8 : 0.65 - ((x - 44.6) / 29) * 0.25; return [z + up, m * min(1, (74 - x) / 4)]; };
  const shaped = (x, y) => { const r = real(x, y), l = level(x, y); return l ? r * (1 - l[1]) + l[0] * l[1] : r; };
  const fade = (x, y) => max(0, min(1, min(x - EDGE[0], EDGE[1] - x, y - EDGE[2], EDGE[3] - y) / 4));
  return (z, x, y) => { const g = z + 0.15; return g + fade(x, y) * max(0, shaped(x, y) - g); };
}
