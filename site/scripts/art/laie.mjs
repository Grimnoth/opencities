// Where the Laie Hawaii Temple stands, and the land around it. The temple, its gardens and the ground under them all read this, so they always meet.
// Everything is measured along the temple's own axis: `u` runs from the middle of the tower toward the sea, and `v` to its left, toward the north. Heights are in meters above the sea, from the public 2020 laser scan.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { cos, floor, hypot, max, min, PI, sin } = Math;
export const LAIE = ["us/laie", [21.647228, -157.930694]], TURN = 13.92;
const C = cos((TURN * PI) / 180), S = sin((TURN * PI) / 180);
/** From the temple's axes to east and north, and back. */
export const en = ([u, v]) => [u * C - v * S, u * S + v * C], uv = ([x, y]) => [x * C + y * S, -x * S + y * C];

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
/** The height above the sea of the map's ground at the model's own spot, which is where the site puts a model's zero. */
export function zero() { const { hills } = read(`../../../places/${LAIE[0]}/scene.json`), { center } = read(`../../../places/${LAIE[0]}/place.json`); return (hills.low ?? 0) + groundOf(hills)((LAIE[1][1] - center[1]) * 111320 * cos((center[0] * PI) / 180), -(LAIE[1][0] - center[0]) * 111320); }

/** The gardens, as the corners of their outline along the temple's axes. */
export const GARDEN = [[-31, -46], [142, -46], [142, -26], [198, -26], [198, -41], [219, -41], [219, 41], [198, 41], [198, 24], [142, 24], [142, 52], [-31, 52]];
/** The half circle before the temple: its middle, and how far its wall is from there. */
export const ROUND = { u: 31.5, r: 20.5 }, TERRACE = 10.4;
export const onTerrace = (u, v, grow = 0) => u > 24 - grow && Math.abs(v) < ROUND.r + grow && (u < ROUND.u || hypot(u - ROUND.u, v) < ROUND.r + grow);
/** The four long pools, from the temple down: where each begins and ends, and the paving around it. */
export const POOLS = [{ from: 53.2, to: 71.2, up: 7.75 }, { from: 73, to: 90, up: 6.7 }, { from: 92, to: 109.2, up: 5.65 }, { from: 111.2, to: 129.4, up: 4.65 }];
export const COURT = 3.2;

const scan = read("./laie-temple-grounds.json"), [X0, Y0] = scan.from, rows = scan.dm.length, across = scan.dm[0].length;
const bare = (x, y) => { const a = max(0, min(across - 1.001, (x - X0) / scan.step)), b = max(0, min(rows - 1.001, (Y0 - y) / scan.step)), i = floor(a), j = floor(b), f = a - i, g = b - j, at = (c, r) => scan.dm[r][c] / 10; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };
/** The scan's bare ground, evened out over a few meters. */
export const lie = (u, v) => { let t = 0; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) t += bare(...en([u + a, v + b])); return t / 5; };
const mix = (a, b, t) => a + (b - a) * max(0, min(1, t));
/** The paving between the pools goes down in four levels, with a few steps from one to the next. */
export const level = (u) => { for (let i = 0; i < 4; i++) { const p = POOLS[i], next = POOLS[i + 1]; if (u < p.to || !next) return i < 3 || u < 130 ? p.up : mix(p.up, 3.75, (u - 130) / 3.4); if (u < next.from) return mix(p.up, next.up, (u - p.to) / (next.from - p.to)); } };
/** The height of the finished ground at a spot, above the sea. */
export function land(u, v) {
  const w = Math.abs(v), real = () => lie(u, v);
  if (onTerrace(u, v)) return TERRACE;
  if (u > 22 && u <= 24 && w < 21) return mix(10.8, TERRACE, (u - 22) / 2);
  if (u > 14 && u < 138 && w < 13 && u > 50) { const mid = u < 133.4 ? level(u) : mix(3.75, COURT, (u - 135) / 4); return w < 9.6 ? mid : mix(mid, real(), (w - 9.6) / 3.4); }
  if (u >= 138 && u < 204 && w < 25) return w < 22 ? COURT : mix(COURT, real(), (w - 22) / 3);
  // Under the half circle's wall the scan sees part of the wall itself.
  if (u > 28 && u < 58 && onTerrace(u, v, 3)) { const a = [u - ROUND.u, v], l = hypot(...a) || 1, far = u < ROUND.u ? lie(u, v < 0 ? -ROUND.r - 3.5 : ROUND.r + 3.5) : lie(ROUND.u + (a[0] / l) * (ROUND.r + 3.5), (a[1] / l) * (ROUND.r + 3.5)); return min(real(), far + 0.15); }
  return real();
}
