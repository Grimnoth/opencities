// Where the Red Cliffs Utah Temple stands, and the land inside its fence. The grounds and the floors that people walk on both read this, so they always meet.
const { abs, cos, max, min, PI, sin } = Math;
export const RED_CLIFFS = ["us/st-george", [37.08233, -113.51956]];
/** The temple's middle from the model's spot, its turn in degrees, and its floor over the land there. */
export const AT = [-3.9, -2.8], TURN = 1.33, F = 1;
/** The heights of the north court and of the south court. */
export const P = 0.4, S = 0.5, SIDE = 40.6, NORTH = 79.3, SOUTH = -50.5;
const A = (TURN * PI) / 180, CA = cos(A), SA = sin(A);
/** From the temple's own square to the map, and back. Everything inside the fence is given in the temple's square. */
export const L = (x, y) => [x * CA - y * SA + AT[0], x * SA + y * CA + AT[1]], back = (x, y) => { const [a, b] = [x - AT[0], y - AT[1]]; return [a * CA + b * SA, -a * SA + b * CA]; }, R = (list) => list.map(([x, y]) => L(x, y)), box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const mix = (a, b, t) => a + (b - a) * max(0, min(1, t)), smoothly = (t) => { const q = max(0, min(1, t)); return q * q * (3 - 2 * q); };
/** The land inside the fence: terrace, courts, and slopes down to the map's land at the sides. */
export function land(z, wx, wy) {
  const [x, y] = back(wx, wy), u = abs(x); if (u > SIDE || y > NORTH || y < SOUTH) return z;
  const level = y > 41.4 ? mix(F, P, (y - 41.4) / 2.4) : y > -39.2 ? F : mix(F, S, (-39.2 - y) / 3.4), from = y > 41 ? 31.5 : y > -39 ? 27 : 21;
  return max(z, mix(level, z, smoothly((u - from) / (SIDE - from))));
}
