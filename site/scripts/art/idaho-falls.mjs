// Where the Idaho Falls Idaho Temple stands, and the land around it. The temple, its grounds and the floors that people walk on all read this, so they always meet.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { cos, floor, max, min, PI, sin } = Math;
/** The building and its garden are turned this many degrees, counterclockwise from above. */
export const TURN = 13.98;
export const IDAHO_FALLS = ["us/idaho-falls", [43.49994, -112.04143]];
const A = (TURN * PI) / 180, C = cos(A), S = sin(A);
/** From the garden's own east and north to the map's, and back. */
export const out = ([u, v]) => [u * C - v * S, u * S + v * C], back = ([x, y]) => [x * C + y * S, -x * S + y * C];
/** The height over the sea that the measurements from the public laser scan count from, in meters. */
export const SCAN_ZERO = 1436.3;
/** The models count from the land under their own spot. This is what to add to a height from the scan. */
export function lift() {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/${IDAHO_FALLS[0]}/${f}`, import.meta.url), "utf8")), { center } = read("place.json"), { hills } = read("scene.json"), [lat, lon] = IDAHO_FALLS[1];
  return SCAN_ZERO - (hills.low ?? 0) - groundOf(hills)((lon - center[1]) * 111320 * cos((center[0] * PI) / 180), -(lat - center[0]) * 111320);
}
/** The block that the gardens cover, as west, east, south and north in the garden's own directions. */
export const EDGE = [-66, 74, -93, 184];
const plan = JSON.parse(readFileSync(new URL("./idaho-falls-temple-grounds.json", import.meta.url), "utf8"));
const mix = (a, b, t) => a + (b - a) * max(0, min(1, t));
/** The entrance stairs, the plaza before them and the terrace at the doors, as heights over the scan's zero. */
function built(u, v) {
  if (v < -25 || v > 1.4 || u < 25.4 || u > 65.8) return null;
  const lane = (v > -4.6 && v < 1.4) || (v < -20.3 && v > -25);
  if (u >= 44.3) return u <= 58.2 ? 1.1 : v > -15.8 && v < -9.2 ? 1.0 : null;
  if (lane) return u > 41.7 ? mix(2.08, 1.1, (u - 41.7) / 2.6) : u > 38.4 ? 2.08 : u > 35.2 ? mix(3.36, 2.08, (u - 35.2) / 3.2) : u > 31.2 ? 3.36 : null;
  return u > 41.6 ? 1.1 : u > 39.8 ? 3.3 : null;
}
/** The gardens lie on the scan's bare ground, and never under the map's, which has wider squares. At their outer edge the two meet. Give this to `grounds`. */
export function terraces() {
  const scan = plan.ground, up = lift(), [x0, y0] = scan.from, step = scan.step, rows = scan.dm.length, across = scan.dm[0].length;
  const real = (x, y) => { const a = (x - x0) / step, b = (y0 - y) / step; if (a < 0 || b < 0 || a > across - 1 || b > rows - 1) return -99; const i = min(across - 2, floor(a)), j = min(rows - 2, floor(b)), f = a - i, g = b - j, at = (p, q) => scan.dm[q][p] / 10; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };
  const fade = (u, v) => max(0, min(1, min(u - EDGE[0], EDGE[1] - u, v - EDGE[2], EDGE[3] - v) / 5));
  return (z, x, y) => { const [u, v] = back([x, y]), h = built(u, v); return z + 0.2 + fade(u, v) * max(0, (h ?? real(x, y)) + up - z - 0.2); };
}
