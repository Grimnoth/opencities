// Lays paving over a whole square of any outline, for the scripts that use paving.mjs. ribbon.mjs does it along a street.
import { ShapeUtils, Vector2 } from "three";

/** The part of a convex shape on the side of a line where `f` is 0 or more. */
export const cut = (P, f) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], a = f(p), b = f(q), out = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out; });
export const area = (P) => P.reduce((sum, [x, y], i) => { const [a, b] = P[(i + 1) % P.length]; return sum + x * b - a * y; }, 0) / 2;

/** An outline moved `by` meters inward, or outward if it is less than 0. For outlines without sharp corners. */
export function inset(outline, by) {
  const P = area(outline) > 0 ? outline : [...outline].reverse(), n = P.length, out = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return P.map((p, i) => { const a = out(P[(i + n - 1) % n], p), b = out(p, P[(i + 1) % n]), l = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] + (by * (a[0] + b[0])) / l, p[1] + (by * (a[1] + b[1])) / l]; });
}

/** How far a line across the square stays inside its outline, as `[from, to]` pieces along `line` at `u` meters to its right. */
export function inside(outline, holes, line, u, step = 0.5) {
  const holds = ([x, y], P) => P.reduce((is, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return (b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a ? !is : is; }, false), out = [];
  for (let s = 0; s <= line.long; s += step) { const p = line.at(s, u); if (!holds(p, outline) || holes.some((h) => holds(p, h))) continue; if (out.length && s - out.at(-1)[1] <= step + 1e-6) out.at(-1)[1] = s; else out.push([s, s]); }
  return out;
}

/**
 * Lays a picture from ribbon.mjs over an outline in meters east and north, without its `holes`. The picture repeats both ways, so it has to be at most 1024 pixels high.
 * It lies along `line`, whose start is the picture's corner. It follows the ground every `step` meters.
 * `edge` paints its sides down to the ground. Without it there are none, for a part of something larger.
 */
export function fill({ near, far, pictures, put }, outline, holes, look, line, { up, edge, plain, step = 2 }) {
  if (look.bands.length > 1) throw new Error("A picture that repeats both ways has to be one band, at most 1024 pixels high.");
  const o = line.at(0, 0), a = line.at(1, 0), e = [a[0] - o[0], a[1] - o[1]], flat = ([x, y]) => [(x - o[0]) * e[0] + (y - o[1]) * e[1], (x - o[0]) * e[1] - (y - o[1]) * e[0]], at = ([s, u], h) => put(o[0] + s * e[0] + u * e[1], o[1] + s * e[1] - u * e[0], h);
  // Seen from above, `s` along the line and `u` to its right make a mirrored pair, so shapes that turn left here turn right on the ground.
  const rings = [outline, ...holes].map((ring, i) => { const P = ring.map(flat); return area(P) > 0 === (i === 0) ? P : P.reverse(); }), all = rings.flat(), [first, ...rest] = rings.map((ring) => ring.map(([x, y]) => new Vector2(x, y)));
  const whole = ShapeUtils.triangulateShape(first, rest).map((t) => { const P = t.map((i) => all[i]); return area(P) > 0 ? P : P.reverse(); });
  const lay = (size, h, add) => {
    for (const T of whole) {
      const [x, y] = [0, 1].map((k) => T.map((p) => p[k]));
      for (let i = Math.floor(Math.min(...x) / size); i * size < Math.max(...x); i++) for (let j = Math.floor(Math.min(...y) / size); j * size < Math.max(...y); j++) {
        const P = [(p) => p[0] - i * size, (p) => (i + 1) * size - p[0], (p) => p[1] - j * size, (p) => (j + 1) * size - p[1]].reduce((shape, f) => (shape.length ? cut(shape, f) : shape), T);
        for (let k = 2; k < P.length; k++) { const t = [P[0], P[k], P[k - 1]]; if (Math.abs(area(t)) > 1e-4) add(t.map((p) => at(p, h)), t); }
      }
    }
  };
  let one = pictures.find((p) => p.look === look);
  if (!one) pictures.push(one = { ...look.bands[0], look, position: [], uv: [] });
  lay(step, up, (p, t) => { one.position.push(...p.flat()); one.uv.push(...t.flatMap(([s, u]) => [s / look.long, u / look.wide])); });
  lay(12, up + 0.08, (p) => far.tri(plain, ...p));
  if (edge) for (const ring of rings) ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)), spot = (k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
    for (let k = 0; k < n; k++) { const [c, d] = [spot(k), spot(k + 1)], [w, x, y, z] = [at(c, up), at(d, up), at(d, -0.05), at(c, -0.05)]; near.tri(edge, w, x, y); near.tri(edge, w, y, z); }
  });
}
