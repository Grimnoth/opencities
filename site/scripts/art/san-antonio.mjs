// Where the San Antonio Texas Temple stands, and the land around it. The temple, its grounds and the floors that people walk on all read this, so they always meet.
import { existsSync, readFileSync } from "node:fs";
import { inside } from "./temple-kit.mjs";
import { floorOf } from "./wasatch-grounds.mjs";

const { cos, floor, hypot, max, min, PI, sin } = Math, near = (f) => new URL(f, import.meta.url);
export const SAN_ANTONIO = ["us/san-antonio", [29.64155, -98.48877]];
/** The temple stands turned 9.5 degrees counterclockwise from the compass, with its middle line 3 m west of the model's own spot. `turn` takes a spot on the building's own plan, east and north of its middle line, to the map's. */
export const TURN = 9.5, C = cos((TURN * PI) / 180), S = sin((TURN * PI) / 180), turn = ([u, v]) => [(u - 3) * C - v * S, (u - 3) * S + v * C];
/** The paving around the temple, in the heights of the public laser scan, which count from the middle height of the block. */
export const PAVING = 2.65;
let up;
/** What to add to a height from the scan to get one over the map's own land under the model's spot, so that the paving never lies under the map's land. */
export const lift = () => (up ??= existsSync(near(`../../../places/${SAN_ANTONIO[0]}/scene.json`)) ? floorOf(...SAN_ANTONIO, [[-28, 0], [-26, 10], [0, 36], [10, 30], [-25, -20], [0, 0], [20, -20]]) + 0.17 - PAVING : 0);
/** The high terrace with the temple, inside its walls. */
export const TERRACE = [[-37, 38], [-37, 20], [-35.5, 2], [-34.6, -8], [-32.6, -17], [-30.6, -30], [-29.8, -46.4], [-14.6, -43.6], [-14, -40.8], [-5.6, -39.6], [-4.4, -45.6], [9.6, -43.2], [10.4, -39.2], [27.6, -36.4], [32.6, -37.2], [34.4, -30], [36.6, -22.4], [33.8, -17.6], [33.6, -12.6], [32, -1.6], [30.6, 4.4], [33.4, 9.6], [28.6, 13], [28.2, 20], [27.4, 28], [25.6, 34], [21.6, 40], [16.6, 44.6], [8, 47.8], [-10, 47.4], [-28, 43.6]];
/** The middle level, with the drive and the upper parking. Walls hold it to the east and south. */
export const MIDDLE = [[-42, 46], [-40, 10], [-38, -12], [-34.5, -38], [-30, -58], [-24, -66.6], [30, -66.6], [50.6, -66.4], [56.4, -60], [61.6, -53.4], [66.4, -48.6], [70.4, -42], [74, -34], [75.4, -26], [73.4, -16], [71.8, -8], [72.4, 4], [72.6, 14], [77, 22], [78.6, 34], [78, 48], [84, 54], [96, 52], [104, 43], [112, 40], [122, 44], [120, 66], [100, 67], [60, 62], [18, 55.4], [-30, 47.4]];
/** Everything that the gardens cover. At this line they meet the map's own land. */
export const SITE = [[-42.6, 46.6], [-40.6, 10], [-38.6, -12], [-35.2, -38], [-31, -58], [-25, -67.4], [30, -68], [29, -93], [58, -93], [88, -82], [102, -60], [104, -20], [108, 12], [122, 26], [124, 44], [121, 67], [100, 68], [60, 63], [18, 56.4], [-30, 48.6]];

/** How far a spot is from an outline, and the closest spot on it. */
function edge([x, y], ring) { let best = 1e9, at = ring[0]; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L)), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = hypot(q[0] - x, q[1] - y); if (d < best) [best, at] = [d, q]; }); return [best, at]; }
/** Moves a spot at least `far` meters away from an outline, to its inner or outer side, so that a wall's slope in the scan isn't read as land. */
function off(p, ring, far, inner) { const [d, q] = edge(p, ring), here = inside(p, ring); if (here === inner && d >= far) return p; const s = here === inner ? 1 : -1, n = d > 1e-3 ? [((p[0] - q[0]) / d) * s, ((p[1] - q[1]) / d) * s] : [0, 0]; return [q[0] + n[0] * far, q[1] + n[1] * far]; }

/** The land on each level, in heights over the map's land under the model's spot. `bare(x, y)` is the map's own height, and nothing here lies under it. */
export function levels(bare) {
  const scan = JSON.parse(readFileSync(near("./san-antonio-temple-grounds.json"), "utf8")), [x0, y0] = scan.from, rows = scan.dm.length, across = scan.dm[0].length, L = lift();
  const real = ([x, y]) => { const u = max(0, min(across - 1.001, (x - x0) / scan.step)), v = max(0, min(rows - 1.001, (y0 - y) / scan.step)), i = floor(u), j = floor(v), f = u - i, g = v - j, at = (a, b) => scan.dm[b][a] / 10; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g + L; };
  const meet = (x, y, z) => { const b = bare(x, y), t = inside([x, y], SITE) ? min(1, edge([x, y], SITE)[0] / 5) : 0; return b + max(0, z - b) * t; };
  const high = () => PAVING + L, mid = (x, y) => meet(x, y, real(off(off([x, y], TERRACE, 3, false), MIDDLE, 3, true))), low = (x, y) => meet(x, y, real(off([x, y], MIDDLE, 3.4, false)));
  return { high, mid, low, land: (z, x, y) => (inside([x, y], TERRACE) ? high() : inside([x, y], MIDDLE) ? mid(x, y) : inside([x, y], SITE) ? low(x, y) : z) };
}
