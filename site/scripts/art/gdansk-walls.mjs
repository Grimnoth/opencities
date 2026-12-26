// Walls with openings of any outline, shared by the landmarks of Gdańsk. A point on a wall is meters from its left end, seen from outside, and meters up.
import { ShapeUtils, Vector2 } from "three";

const { PI, acos, cos, hypot, sin, sqrt } = Math;

export function walls(k) {
  const { s } = k;
  /** A wall from one corner of a plan to the next, counterclockwise. `at(x, y, d)` is x meters from its left end seen from outside, and d meters out. */
  const wall = ([a, b], [c, d]) => { const long = hypot(c - a, d - b), t = [(c - a) / long, (d - b) / long]; return { long, at: (x, y, o = 0) => [a + t[0] * x + t[1] * o, y, -(b + t[1] * x - t[0] * o)] }; };
  const flat = (m, f, ring, d, holes = []) => {
    const all = [ring, ...holes].map((r) => r.map((p) => new Vector2(...p))), pts = [ring, ...holes].flat();
    for (const t of ShapeUtils.triangulateShape(all[0], all.slice(1))) { const [a, b, c] = t.map((i) => pts[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; s.tri(m, ...(left ? [a, b, c] : [a, c, b]).map(([x, y]) => f.at(x, y, d))); }
  };
  const block = (m, f, x0, x1, y0, y1, d0, d1) => k.block(m, f, x0, x1, y0, y1, d0, d1);
  /** The outline of a pointed opening, counterclockwise from its lower left corner. `sharp` is the radius of its two arcs in widths. */
  const pointed = (x, w, y0, y1, sharp = 1.05, n = 7) => {
    const r = w * sharp, rise = sqrt(r * r - (r - w / 2) ** 2), y = y1 - rise, end = acos((r - w / 2) / r), arc = Array.from({ length: n }, (_, i) => { const a = (end * i) / (n - 1); return [r * cos(a) - (r - w / 2), r * sin(a)]; });
    return [[x - w / 2, y0], [x + w / 2, y0], ...arc.map(([a, b]) => [x + a, y + b]), ...arc.slice(0, -1).reverse().map(([a, b]) => [x - a, y + b])];
  };
  const oval = (x, y, a, b, n = 14) => Array.from({ length: n }, (_, i) => [x + a * cos((i / n) * 2 * PI), y + b * sin((i / n) * 2 * PI)]);
  /** The sides of an opening, from depth d inward to e. */
  const reveal = (m, f, ring, d, e) => ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; s.quad(m, f.at(...a, d), f.at(...a, e), f.at(...b, e), f.at(...b, d)); });
  /** A border around an opening. */
  const border = (m, f, x, w, y0, y1, wide, d) => { const inner = pointed(x, w, y0, y1), outer = pointed(x, w + wide * 2, y0, y1 + wide * 1.5); inner.slice(1).forEach((_, i) => { if (!i) return; const a = inner[i], b = inner[i + 1], c = outer[i + 1], e = outer[i]; if (b) s.quad(m, f.at(...a, d), f.at(...e, d), f.at(...c, d), f.at(...b, d)); }); const z = inner.length - 1; s.quad(m, f.at(...inner[z], d), f.at(...outer[z], d), f.at(...outer[0], d), f.at(...inner[0], d)); };
  return { wall, flat, block, pointed, oval, reveal, border };
}
