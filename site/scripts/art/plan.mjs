// Draws a building from its plan on the map: walls, roofs, round bodies and rows of windows. The scripts of Stockholm and Linköping use it.
import { shape } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math;

/** Drawing in plan: spots are the map's own half meters, east and north of its center, and heights are meters above the street at `o`. */
export function plan(o) {
  const s = shape(), at = ([x, y], z) => [(x - o[0]) / 2, z, (o[1] - y) / 2];
  const turning = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0), left = (r) => (turning(r) < 0 ? [...r].reverse() : r);
  const mid = (r) => [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length), blend = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const b = {
    s, at, blend, mid,
    /** Upright walls with a flat top. */
    block(m, ring, z0, z1, cap = m) { const r = left(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(m, at(p, z0), at(q, z0), at(q, z1), at(p, z1)); }); s.skin(cap, [r.map((p) => at(p, z1))]); },
    /** The same outline, larger or smaller around its middle, in meters. */
    grown(ring, by) { const c = mid(ring); return ring.map((p) => { const d = hypot(p[0] - c[0], p[1] - c[1]); return blend(c, p, (d + by * 2) / d); }); },
    /** A roof over four corners, with the ridge between the middles of its two short ends: 0-3 and 1-2. `hip` pulls each end of the ridge in, as a share of its length. */
    ridge(m, wall, [p, q, r, t], z0, z1, hip = [0, 0]) {
      if (turning([p, q, r, t]) < 0) [p, q, r, t] = [t, r, q, p];
      const a = blend(p, t, 0.5), c = blend(q, r, 0.5), e = blend(a, c, hip[0]), f = blend(c, a, hip[1]);
      s.quad(m, at(p, z0), at(q, z0), at(f, z1), at(e, z1)); s.quad(m, at(r, z0), at(t, z0), at(e, z1), at(f, z1));
      s.tri(hip[1] ? m : wall, at(q, z0), at(r, z0), at(f, z1)); s.tri(hip[0] ? m : wall, at(t, z0), at(p, z0), at(e, z1));
    },
    /** A round or many-sided body from [height, radius] pairs in meters. */
    lathe(m, c, list, n = 16, turn = 0) { s.skin(m, list.map(([z, r]) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return at([c[0] + 2 * r * cos(a), c[1] + 2 * r * sin(a)], z); }))); },
    bar(m, p, z0, q, z1, w) { s.bar(m, at(p, z0), at(q, z1), w); },
    /** A row of openings on the wall from p to q, which has its outside on the right. `inset` is the plain wall left at each end, in meters. */
    row(m, p, q, count, w, z0, z1, { arch = false, inset = 0, frame } = {}) {
      const long = hypot(q[0] - p[0], q[1] - p[1]) / 2, d = [(q[0] - p[0]) / long / 2, (q[1] - p[1]) / long / 2], out = [d[1], -d[0]], step = (long - inset * 2) / count;
      const spot = (u, z, by) => at([p[0] + (d[0] * u + out[0] * by) * 2, p[1] + (d[1] * u + out[1] * by) * 2], z);
      for (let i = 0; i < count; i++) {
        const u = inset + step * (i + 0.5), panel = (mat, half, low, high, by) => {
          const line = arch ? [[-half, low], [half, low], ...[0, 0.2, 0.4, 0.5, 0.6, 0.8, 1].map((t) => [half * cos(t * PI), high - half + half * sin(t * PI)])] : [[-half, low], [half, low], [half, high], [-half, high]];
          for (let k = 1; k + 1 < line.length; k++) s.tri(mat, spot(u + line[0][0], line[0][1], by), spot(u + line[k][0], line[k][1], by), spot(u + line[k + 1][0], line[k + 1][1], by));
        };
        if (frame) panel(frame, w / 2 + 0.22, z0 - 0.22, z1 + 0.22, 0.06);
        panel(m, w / 2, z0, z1, 0.12);
      }
    },
  };
  return b;
}
