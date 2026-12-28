// What Osaka's drawing scripts share.
import { masonry as plain } from "./masonry.mjs";
import { cross, shape, sub, unit } from "./tools.mjs";

/** Gives a shape bars whose faces point outward, as in amsterdam.mjs. The shared ones point inward and catch the light on the wrong side. */
function bars(s) {
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(sub(b, a)), side = unit(cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return s;
}
export const solid = () => bars(shape());
export function masonry() { const k = plain(); bars(k.s); return k; }
