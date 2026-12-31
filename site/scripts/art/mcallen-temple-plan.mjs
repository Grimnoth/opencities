// Where everything around the McAllen Texas Temple lies, for its scripts. Spots are [x, y] in meters, square to the temple: x runs along its front to the northeast, y from the front to the back, and the whole block is turned 35 degrees.
// The lines follow the public aerial survey of November 15, 2024 (USDA, National Agriculture Imagery Program). The levels are the bare ground of the public laser scan of 2022 (US Geological Survey 3DEP).
export const SPOT = [26.267915, -98.211011], TURN = 35, MIDDLE = [0.4, -1];
/** The land the map draws under the block, in meters above the sea, and how far the temple's floor stands over it. */
export const LAND = 32.85, FLOOR = 34.1, LIFT = FLOOR - LAND;
const { cos, sin, PI, abs, hypot, max, min } = Math, C = cos((TURN * PI) / 180), S = sin((TURN * PI) / 180);
/** From square to the temple to east and north of its middle, and back. */
export const W = ([x, y]) => { const u = x - MIDDLE[0], v = y - MIDDLE[1]; return [u * C - v * S, u * S + v * C]; };
export const back = ([e, n]) => [e * C + n * S + MIDDLE[0], n * C - e * S + MIDDLE[1]];
export const latLon = (q) => { const [e, n] = W(q); return [SPOT[0] + n / 111320, SPOT[1] + e / (111320 * cos((SPOT[0] * PI) / 180))]; };
/** The same spot, or outline, on the other side of the middle. */
export const mirror = (q) => (Array.isArray(q[0]) ? q.map(mirror).reverse() : [2 * MIDDLE[0] - q[0], q[1]]);
export const both = (r) => [r, mirror(r)];
const soft = (t) => max(0, min(1, t));
/** The temple's outline: rectangles laid over each other. Each is [half its width, to the front, to the back] from its middle. */
const BLOCKS = [[11.5, 26.6, 26.6], [18.2, 18.9, 18.9], [24, 12.6, 12.6], [5.6, 30.3, 28.2]];
export const toTemple = ([x, y]) => min(...BLOCKS.map(([a, f, b]) => { const u = max(0, abs(x - MIDDLE[0]) - a), v = y - MIDDLE[1], w = max(0, v < 0 ? -v - f : v - b); return hypot(u, w); }));
/** The fence around the gardens. */
export const FENCE = [[3.9, -47.6], [29.4, -47.6], [29.4, -38.7], [48.6, -38.7], [53, -28], [53, 47.9], [3.2, 47.9]];
const within = (a, y) => a < 53 && y < 47.9 && y > -47.6 && !(y < -38.7 && a > 29.4) && !(y < -28 && a > 48.6 + ((y + 38.7) * 4.4) / 10.7);
/** How far below the temple's floor the finished ground lies at a spot in the gardens, or null outside them. */
export function levelAt([x, y]) {
  const a = abs(x - MIDDLE[0]);
  if (y <= -47.6 && y > -67 && a < 22.5) return -0.8 - 0.4 * soft((-47.6 - y) / 15);
  if (!within(a, y)) return null;
  if (y < -27.4 && a <= 10.7) return y > -39.4 ? 0 : y > -41.4 ? (0.72 * (y + 39.4)) / 2 : -0.72 - 0.08 * soft((-41.4 - y) / 6.2);
  if (y < -29.7 && y > -33.3 && a <= 34.2) return (-0.98 * (a - 10.7)) / 23.5;
  if (y <= -33.3 && y > -42.6 && a <= 26.4) return 0.02;
  if (y <= -33.3 && a > 26.4 && a <= 29.4) return max(-0.76, (-0.98 * (a - 10.7)) / 23.5);
  if (y <= -42.6) return -0.76;
  if (y > 26 && a <= 10.7) return -0.3 - 0.7 * soft((y - 28) / 8);
  if (y < -20.5 && a <= 26.4) return -0.06;
  return -0.06 - 0.92 * soft((toTemple([x, y]) - 1.4) / 7.6);
}
